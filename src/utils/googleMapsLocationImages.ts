/**
 * Utility for generating real Google Maps location imagery (Parking Area Satellite, Aerial, Roadmap & Street View)
 * based on precise latitude and longitude coordinates.
 */

// Source: Google Maps Platform Code Assist
export function getApiKey(): string {
  if (typeof import.meta !== 'undefined' && (import.meta as any).env?.VITE_GOOGLE_MAPS_API_KEY) {
    return (import.meta as any).env.VITE_GOOGLE_MAPS_API_KEY;
  }
  if (typeof process !== 'undefined') {
    if (process.env?.VITE_GOOGLE_MAPS_API_KEY) return process.env.VITE_GOOGLE_MAPS_API_KEY;
    if (process.env?.GOOGLE_MAPS_API_KEY) return process.env.GOOGLE_MAPS_API_KEY;
  }
  return '';
}

/**
 * Returns a high-resolution Google Maps Static image focused directly on the parking area.
 * Uses 'hybrid' satellite map with road overlays and a distinct Google Maps Parking marker (P).
 */
export function getGoogleMapParkingAreaUrl(
  lat: number,
  lng: number,
  width = 640,
  height = 420,
  zoom = 18,
  maptype: 'hybrid' | 'satellite' | 'roadmap' = 'hybrid'
): string {
  const key = getApiKey();
  if (!key || typeof lat !== 'number' || typeof lng !== 'number') return '';
  // Google Maps Static API with:
  // - scale=2 for crisp high-DPI display
  // - maptype=hybrid for real-world parking structure/surface bays with road network
  // - High-contrast blue marker with 'P' label to clearly highlight the parking facility on Google Maps
  return `https://maps.googleapis.com/maps/api/staticmap?center=${lat.toFixed(6)},${lng.toFixed(6)}&zoom=${zoom}&size=${width}x${height}&scale=2&maptype=${maptype}&markers=color:0x1E40AF%7Clabel:P%7C${lat.toFixed(6)},${lng.toFixed(6)}&key=${key}`;
}

/**
 * Returns a Google Maps Static Satellite image for the exact parking coordinates.
 * Renders the real satellite aerial photograph of the parking building and surrounding bays.
 */
export function getGoogleSatelliteMapUrl(
  lat: number,
  lng: number,
  width = 640,
  height = 420,
  zoom = 18
): string {
  const key = getApiKey();
  if (!key || typeof lat !== 'number' || typeof lng !== 'number') return '';
  return `https://maps.googleapis.com/maps/api/staticmap?center=${lat.toFixed(6)},${lng.toFixed(6)}&zoom=${zoom}&size=${width}x${height}&scale=2&maptype=satellite&markers=color:0x3B82F6%7Clabel:P%7C${lat.toFixed(6)},${lng.toFixed(6)}&key=${key}`;
}

/**
 * Returns a Google Maps Static Roadmap image showing roads and access entry to the parking facility.
 */
export function getGoogleRoadmapParkingUrl(
  lat: number,
  lng: number,
  width = 640,
  height = 420,
  zoom = 17
): string {
  const key = getApiKey();
  if (!key || typeof lat !== 'number' || typeof lng !== 'number') return '';
  return `https://maps.googleapis.com/maps/api/staticmap?center=${lat.toFixed(6)},${lng.toFixed(6)}&zoom=${zoom}&size=${width}x${height}&scale=2&maptype=roadmap&markers=color:0x0D6B4E%7Clabel:P%7C${lat.toFixed(6)},${lng.toFixed(6)}&key=${key}`;
}

/**
 * Returns a Google Maps Street View Static API URL for the exact location coordinates.
 * Renders the real-world street level building and entrance view.
 */
export function getGoogleStreetViewUrl(
  lat: number,
  lng: number,
  width = 640,
  height = 420,
  heading?: number,
  pitch = 5,
  fov = 85
): string {
  const key = getApiKey();
  if (!key || typeof lat !== 'number' || typeof lng !== 'number') return '';
  const headingParam = typeof heading === 'number' ? `&heading=${heading}` : '';
  return `https://maps.googleapis.com/maps/api/streetview?size=${width}x${height}&location=${lat.toFixed(6)},${lng.toFixed(6)}&fov=${fov}&pitch=${pitch}&source=outdoor${headingParam}&key=${key}`;
}

/**
 * Returns the fallback architectural image asset for a given facility.
 */
export function getFallbackBuildingImage(name = ''): string {
  const lower = name.toLowerCase();
  if (lower.includes('aeon') || lower.includes('mall') || lower.includes('market') || lower.includes('sorya')) {
    return '/src/assets/images/shopping_mall_parking_1793253327173.jpg';
  }
  if (
    lower.includes('vattanac') ||
    lower.includes('canadia') ||
    lower.includes('tower') ||
    lower.includes('square') ||
    lower.includes('bridge') ||
    lower.includes('peak') ||
    lower.includes('bank') ||
    lower.includes('nagaworld')
  ) {
    return '/src/assets/images/glass_tower_parking_1793253329398.jpg';
  }
  if (lower.includes('river') || lower.includes('waterfront') || lower.includes('quay') || lower.includes('pier')) {
    return '/src/assets/images/riverfront_plaza_parking_1793253327443.jpg';
  }
  if (lower.includes('garage') || lower.includes('city center') || lower.includes('central')) {
    return '/src/assets/images/city_center_garage_1793253328222.jpg';
  }
  return '/src/assets/images/modern_parking_facility_1793253326759.jpg';
}

/**
 * Helper to get the best Google Maps real location image URL for a parking facility.
 * Defaults to Google Maps Parking Area (hybrid satellite with parking 'P' marker).
 */
export function getLotRealLocationImageUrl(
  lot: { lat: number; lng: number; name?: string; imageUrl?: string },
  mode: 'parking_area' | 'satellite' | 'roadmap' | 'streetview' = 'parking_area',
  width = 640,
  height = 420
): string {
  if (lot.lat && lot.lng) {
    if (mode === 'streetview') {
      const sv = getGoogleStreetViewUrl(lot.lat, lot.lng, width, height);
      if (sv) return sv;
    }
    if (mode === 'roadmap') {
      return getGoogleRoadmapParkingUrl(lot.lat, lot.lng, width, height);
    }
    if (mode === 'satellite') {
      return getGoogleSatelliteMapUrl(lot.lat, lot.lng, width, height, 19);
    }
    // Default: 'parking_area' Google Maps hybrid satellite with parking marker
    return getGoogleMapParkingAreaUrl(lot.lat, lot.lng, width, height, 18, 'hybrid');
  }
  return lot.imageUrl || getFallbackBuildingImage(lot.name);
}
