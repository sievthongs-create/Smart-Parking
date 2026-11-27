/**
 * Location Service for Real User Location Detection
 * Provides high-accuracy GPS detection with reverse geocoding
 * and graceful IP-based geolocation fallback.
 */

import { UserCurrentLocation, ParkingLot, ParkingSpace } from '../types';

export const PHNOM_PENH_CENTER = {
  lat: 11.5564,
  lng: 104.9282
};

export const PHNOM_PENH_BOUNDS = {
  north: 11.70,
  south: 11.45,
  west: 104.80,
  east: 105.05
};

export function isWithinPhnomPenhBounds(lat: number, lng: number): boolean {
  return (
    Number.isFinite(lat) &&
    Number.isFinite(lng) &&
    lat >= PHNOM_PENH_BOUNDS.south &&
    lat <= PHNOM_PENH_BOUNDS.north &&
    lng >= PHNOM_PENH_BOUNDS.west &&
    lng <= PHNOM_PENH_BOUNDS.east
  );
}

export const OUTSIDE_PHNOM_PENH_FALLBACK_MSG =
  'Your detected GPS location is outside Phnom Penh. Centered on Phnom Penh City Center.';
export const OUTSIDE_PHNOM_PENH_FALLBACK_MSG_KH =
  'ទីតាំង GPS របស់អ្នកស្ថិតនៅក្រៅរាជធានីភ្នំពេញ។ បានកំណត់ទៅមជ្ឈមណ្ឌលរាជធានីភ្នំពេញ។';

export function buildPhnomPenhFallbackLocation(
  method: 'gps' | 'ip' | 'preset' | 'custom' = 'preset',
  isOutsideFallback = false,
  accuracy = 100
): GeolocationResult {
  return {
    lat: PHNOM_PENH_CENTER.lat,
    lng: PHNOM_PENH_CENTER.lng,
    accuracy,
    isAutoDetected: isOutsideFallback,
    detectionMethod: method,
    name: 'Phnom Penh City Center (Independence Monument)',
    nameKh: 'មជ្ឈមណ្ឌលរាជធានីភ្នំពេញ (វិមានឯករាជ្យ)',
    city: 'Phnom Penh',
    country: 'Cambodia',
    ...(isOutsideFallback
      ? {
          isOutsidePhnomPenhFallback: true,
          fallbackNotice: OUTSIDE_PHNOM_PENH_FALLBACK_MSG,
          fallbackNoticeKh: OUTSIDE_PHNOM_PENH_FALLBACK_MSG_KH
        }
      : {})
  };
}

export interface GeolocationResult extends UserCurrentLocation {
  city?: string;
  region?: string;
  country?: string;
  countryCode?: string;
  detectionMethod: 'gps' | 'ip' | 'preset' | 'custom';
}

/**
 * Reverse geocode latitude and longitude to get human-friendly address & city
 */
export async function reverseGeocode(lat: number, lng: number): Promise<{
  formattedName: string;
  formattedNameKh?: string;
  city?: string;
  district?: string;
  road?: string;
  country?: string;
}> {
  // 1. Try Google Maps Geocoding REST API via server-side proxy (avoids legacy JS Geocoder & CORS)
  try {
    if (typeof fetch !== 'undefined') {
      const res = await fetch(`/api/maps/reverse-geocode?lat=${encodeURIComponent(String(lat))}&lng=${encodeURIComponent(String(lng))}`);
      if (res.status === 429) {
        if (typeof window !== 'undefined') {
          window.dispatchEvent(new CustomEvent('gmp-quota-exceeded'));
        }
      } else if (res.ok) {
        const data = await res.json();
        if (data?.status === 'OVER_QUERY_LIMIT' || data?.error?.status === 'RESOURCE_EXHAUSTED') {
          if (typeof window !== 'undefined') {
            window.dispatchEvent(new CustomEvent('gmp-quota-exceeded'));
          }
        } else if (data?.status === 'OK' && data?.results?.[0]) {
          const top = data.results[0];
          let city = '';
          let district = '';
          let road = '';
          let country = '';

          top.address_components?.forEach((c: any) => {
            if (c.types.includes('route')) road = c.long_name;
            if (c.types.includes('sublocality') || c.types.includes('administrative_area_level_2')) district = c.long_name;
            if (c.types.includes('locality')) city = c.long_name;
            if (c.types.includes('country')) country = c.long_name;
          });

          const parts = [road, district, city || country].filter(Boolean);
          const shortName = parts.length > 0 ? parts.join(', ') : top.formatted_address?.split(',').slice(0, 2).join(',');
          return {
            formattedName: shortName || top.formatted_address,
            city: city || district,
            district,
            road,
            country
          };
        }
      }
    }
  } catch {
    // Continue to external free reverse geocoder
  }

  // 2. Free reverse geocoder fallback (BigDataCloud client reverse geocode API)
  try {
    const res = await fetch(
      `https://api.bigdatacloud.net/data/reverse-geocode-client?latitude=${lat}&longitude=${lng}&localityLanguage=en`
    );
    if (res.ok) {
      const data = await res.json();
      const locality = data.locality || data.city || data.principalSubdivision || '';
      const country = data.countryName || '';
      const name = locality ? `${locality}, ${country}` : country || `Location (${lat.toFixed(4)}, ${lng.toFixed(4)})`;

      return {
        formattedName: name,
        city: locality,
        country
      };
    }
  } catch {
    // Continue
  }

  // 3. Fallback to OpenStreetMap Nominatim reverse geocode
  try {
    const res = await fetch(
      `https://nominatim.openstreetmap.org/reverse?lat=${lat}&lon=${lng}&format=json`,
      { headers: { 'Accept': 'application/json' } }
    );
    if (res.ok) {
      const data = await res.json();
      const addr = data.address || {};
      const road = addr.road || addr.pedestrian || '';
      const district = addr.suburb || addr.city_district || addr.neighbourhood || '';
      const city = addr.city || addr.town || addr.state || '';
      const parts = [road, district, city].filter(Boolean);
      if (parts.length > 0) {
        return {
          formattedName: parts.join(', '),
          city: city || district,
          district,
          road,
          country: addr.country || ''
        };
      }
    }
  } catch {
    // Continue
  }

  return {
    formattedName: `Location (${lat.toFixed(4)}, ${lng.toFixed(4)})`
  };
}

/**
 * Detect real location via IP lookup as fallback
 */
export async function detectLocationViaIP(): Promise<GeolocationResult | null> {
  // Try GeoJS
  try {
    const res = await fetch('https://get.geojs.io/v1/ip/geo.json', { cache: 'no-store' });
    if (res.ok) {
      const data = await res.json();
      const lat = parseFloat(data.latitude);
      const lng = parseFloat(data.longitude);
      if (!isNaN(lat) && !isNaN(lng)) {
        const city = data.city || '';
        const country = data.country || '';
        const name = city ? `${city}, ${country}` : `${country}`;

        return {
          lat: Number(lat.toFixed(6)),
          lng: Number(lng.toFixed(6)),
          accuracy: 5000,
          isAutoDetected: true,
          detectionMethod: 'ip',
          name: `${name} (Network Detected)`,
          nameKh: `${name} (តាមបណ្តាញអ៊ីនធឺណិត)`,
          city,
          country,
          countryCode: data.country_code
        };
      }
    }
  } catch {
    // Fallback to ipwho.is
  }

  // Try ipwho.is
  try {
    const res = await fetch('https://ipwho.is/', { cache: 'no-store' });
    if (res.ok) {
      const data = await res.json();
      if (data.success && data.latitude && data.longitude) {
        const lat = parseFloat(data.latitude);
        const lng = parseFloat(data.longitude);
        const city = data.city || '';
        const country = data.country || '';
        const name = city ? `${city}, ${country}` : `${country}`;

        return {
          lat: Number(lat.toFixed(6)),
          lng: Number(lng.toFixed(6)),
          accuracy: 5000,
          isAutoDetected: true,
          detectionMethod: 'ip',
          name: `${name} (Network Detected)`,
          nameKh: `${name} (តាមបណ្តាញអ៊ីនធឺណិត)`,
          city,
          country,
          countryCode: data.country_code
        };
      }
    }
  } catch {
    // IP detection unavailable
  }

  return null;
}

/**
 * Main real location detector:
 * 1. Tries high accuracy browser GPS (navigator.geolocation)
 * 2. If high accuracy times out/fails, tries standard browser geolocation
 * 3. If GPS fails or is denied, falls back to real IP Geolocation
 * 4. If detected coordinates are outside Phnom Penh bounds, gracefully falls back to Phnom Penh City Center
 */
export async function detectRealUserLocation(): Promise<GeolocationResult> {
  const hasGeo = typeof navigator !== 'undefined' && 'geolocation' in navigator;

  if (hasGeo) {
    try {
      const pos = await new Promise<GeolocationPosition>((resolve, reject) => {
        navigator.geolocation.getCurrentPosition(
          resolve,
          (err) => {
            // If high accuracy times out or is unsupported, retry with standard accuracy
            navigator.geolocation.getCurrentPosition(
              resolve,
              reject,
              {
                enableHighAccuracy: false,
                timeout: 5000,
                maximumAge: 30000
              }
            );
          },
          {
            enableHighAccuracy: true,
            timeout: 6000,
            maximumAge: 10000
          }
        );
      });

      const lat = Number(pos.coords.latitude.toFixed(6));
      const lng = Number(pos.coords.longitude.toFixed(6));
      const accuracy = Math.round(pos.coords.accuracy);

      if (!isWithinPhnomPenhBounds(lat, lng)) {
        return buildPhnomPenhFallbackLocation('gps', true, accuracy);
      }

      // Reverse geocode to get real place name
      const geoInfo = await reverseGeocode(lat, lng);

      return {
        lat,
        lng,
        accuracy,
        isAutoDetected: true,
        detectionMethod: 'gps',
        name: geoInfo.formattedName,
        nameKh: geoInfo.formattedNameKh || geoInfo.formattedName,
        city: geoInfo.city,
        country: geoInfo.country
      };
    } catch (err: any) {
      console.warn('Browser GPS detection note:', err?.message || err);
      // Gracefully fall through to IP detection
    }
  }

  // Fallback to IP geolocation
  const ipResult = await detectLocationViaIP();
  if (ipResult) {
    if (!isWithinPhnomPenhBounds(ipResult.lat, ipResult.lng)) {
      return buildPhnomPenhFallbackLocation('ip', true, ipResult.accuracy || 5000);
    }
    return ipResult;
  }

  // Fallback default if completely offline / blocked
  return buildPhnomPenhFallbackLocation('preset', false, 100);
}

/**
 * Generate nearby smart parking facilities around user's detected coordinates
 * if user is in another city/country (>80km from existing lots)
 */
export function generateLocalParkingLots(userLat: number, userLng: number, cityName: string = 'Local'): ParkingLot[] {
  const city = cityName || 'City';
  const offsets = [
    { name: `${city} Central Plaza Garage`, cat: 'mall' as const, dLat: 0.0025, dLng: 0.0035, spaces: 450, avail: 142, rate: 1.5 },
    { name: `${city} Metro Station Smart Park`, cat: 'office' as const, dLat: -0.0038, dLng: 0.0021, spaces: 320, avail: 89, rate: 1.0 },
    { name: `${city} Grand Galleria Parking`, cat: 'mall' as const, dLat: 0.0042, dLng: -0.0031, spaces: 580, avail: 215, rate: 1.5 },
    { name: `${city} Financial Tower Parking`, cat: 'office' as const, dLat: -0.0019, dLng: -0.0042, spaces: 280, avail: 64, rate: 2.0 },
    { name: `${city} Public Central Market Deck`, cat: 'market' as const, dLat: 0.0062, dLng: 0.0018, spaces: 200, avail: 95, rate: 0.8 },
  ];

  return offsets.map((o, idx) => ({
    id: `lot-local-${idx + 1}`,
    name: o.name,
    nameKh: o.name,
    category: o.cat,
    address: `Nearby ${city} Center`,
    addressKh: `ជិតកណ្តាល ${city}`,
    district: `${city} District`,
    lat: Number((userLat + o.dLat).toFixed(6)),
    lng: Number((userLng + o.dLng).toFixed(6)),
    totalSpaces: o.spaces,
    availableSpaces: o.avail,
    hourlyRate: o.rate,
    hourlyRateKhr: Math.round(o.rate * 4100),
    imageUrl: '/src/assets/images/modern_parking_facility_1793253326759.jpg',
    levels: ['Level B1', 'Level B2', 'Level 1'],
    features: ['ev_charging', 'covered', 'security_24_7', 'cctv_ai'],
    operatorId: 'op-local-smart',
    operatingHours: '24 Hours Open',
    contactPhone: '+1 800 555 0199'
  }));
}
