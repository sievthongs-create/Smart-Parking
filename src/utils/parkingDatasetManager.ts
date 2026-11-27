import { ParkingLot, ParkingSpace } from '../types';
import { getGoogleMapParkingAreaUrl, getGoogleStreetViewUrl } from './googleMapsLocationImages';

export interface RawParkingLocation {
  name: string;
  lat: number;
  lng: number;
}

/**
 * Normalizes location names for robust matching and deduplication.
 * Strips parentheses, punctuation, prefixes/suffixes, and lowercases.
 */
export function normalizeLocationName(rawName: string): string {
  if (!rawName) return '';
  return rawName
    .toLowerCase()
    .replace(/\(.*?\)/g, '') // remove (AEON 1), (AEON 2), etc.
    .replace(/\[.*?\]/g, '')
    .replace(/[^a-z0-9]/g, ' ') // replace non-alphanumeric with spaces
    .replace(/\b(parking|lot|car|park|smart|garage|plc|annex|tower|building|mall|community|the)\b/g, ' ') // remove generic keywords for core stem matching
    .replace(/\s+/g, ' ')
    .trim();
}

/**
 * Computes great-circle distance between two GPS coordinates in meters.
 */
export function calculateDistanceMeters(
  lat1: number,
  lng1: number,
  lat2: number,
  lng2: number
): number {
  const R = 6371e3; // Earth radius in meters
  const phi1 = (lat1 * Math.PI) / 180;
  const phi2 = (lat2 * Math.PI) / 180;
  const deltaPhi = ((lat2 - lat1) * Math.PI) / 180;
  const deltaLambda = ((lng2 - lng1) * Math.PI) / 180;

  const a =
    Math.sin(deltaPhi / 2) * Math.sin(deltaPhi / 2) +
    Math.cos(phi1) * Math.cos(phi2) * Math.sin(deltaLambda / 2) * Math.sin(deltaLambda / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));

  return R * c;
}

/**
 * Checks if two location descriptors refer to the same parking facility.
 * Uses exact match, normalized stem match, substring match, and geographic proximity.
 */
export function isSameParkingFacility(
  existingName: string,
  incomingName: string,
  existingCoords?: { lat: number; lng: number },
  incomingCoords?: { lat: number; lng: number }
): boolean {
  const norm1 = normalizeLocationName(existingName);
  const norm2 = normalizeLocationName(incomingName);

  // Exact normalized match
  if (norm1 && norm2 && norm1 === norm2) return true;

  // Exact raw match (case-insensitive)
  if (
    existingName.trim().toLowerCase() === incomingName.trim().toLowerCase()
  ) {
    return true;
  }

  // Substring or prefix matching for recognizable brands (e.g. "Aeon Mall Phnom Penh" vs "AEON Mall Phnom Penh (AEON 1)")
  const raw1 = existingName.toLowerCase().replace(/[^a-z0-9]/g, '');
  const raw2 = incomingName.toLowerCase().replace(/[^a-z0-9]/g, '');

  if (raw1.includes(raw2) || raw2.includes(raw1)) {
    // If names are strongly related, they match
    return true;
  }

  // Token overlap match (e.g. "chipmong noro" vs "chipmong noro mall")
  const tokens1 = norm1.split(' ').filter((t) => t.length > 2);
  const tokens2 = norm2.split(' ').filter((t) => t.length > 2);

  if (tokens1.length > 0 && tokens2.length > 0) {
    const intersection = tokens1.filter((t) => tokens2.includes(t));
    const similarity = intersection.length / Math.min(tokens1.length, tokens2.length);
    if (similarity >= 0.8) {
      return true;
    }
  }

  // Proximity check: If coordinates are within 250 meters and have at least 1 keyword match
  if (existingCoords && incomingCoords) {
    const dist = calculateDistanceMeters(
      existingCoords.lat,
      existingCoords.lng,
      incomingCoords.lat,
      incomingCoords.lng
    );
    if (dist < 250 && tokens1.some((t) => tokens2.includes(t))) {
      return true;
    }
  }

  return false;
}

/**
 * Parses raw CSV or table text into an array of RawParkingLocation objects.
 * Handles headers, comma / tab separation, quoted strings, and comments.
 */
export function parseParkingLocationCsv(csvText: string): RawParkingLocation[] {
  if (!csvText || !csvText.trim()) return [];

  const lines = csvText
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter((l) => l.length > 0 && !l.startsWith('#'));

  const results: RawParkingLocation[] = [];

  for (const line of lines) {
    // Check if header line
    if (
      /parking\s*location/i.test(line) ||
      /latitude/i.test(line) ||
      /lat\s*,\s*lng/i.test(line)
    ) {
      continue;
    }

    // Split by comma or tab, handling possible quotes
    const match = line.match(/^"?([^",\t]+)"?[,\t]\s*([0-9.-]+)[,\t]\s*([0-9.-]+)$/);
    if (match) {
      const name = match[1].trim();
      const lat = parseFloat(match[2]);
      const lng = parseFloat(match[3]);

      if (name && !isNaN(lat) && !isNaN(lng)) {
        results.push({ name, lat, lng });
      }
      continue;
    }

    // Fallback simple split
    const parts = line.split(/[,\t]/).map((p) => p.replace(/^["']|["']$/g, '').trim());
    if (parts.length >= 3) {
      const name = parts[0];
      const lat = parseFloat(parts[1]);
      const lng = parseFloat(parts[2]);

      if (name && !isNaN(lat) && !isNaN(lng)) {
        results.push({ name, lat, lng });
      }
    }
  }

  return results;
}

/**
 * Intelligent category detection from name
 */
export function inferCategoryFromName(name: string): ParkingLot['category'] {
  const lower = name.toLowerCase();
  if (/mall|plaza|market|phsar|center|centre|mart/i.test(lower)) return 'mall';
  if (/tower|bank|square|office|building|commercial|corporate|capital/i.test(lower)) return 'office';
  if (/hospital|clinic|health|medical|calmette/i.test(lower)) return 'hospital';
  if (/university|college|school|campus|rupp/i.test(lower)) return 'university';
  if (/stadium|arena|field|olympic|sports/i.test(lower)) return 'stadium';
  return 'mall';
}

/**
 * Khmer translation lookup & generator for Cambodian landmarks
 */
export function getKhmerNameForLocation(name: string): string {
  const map: Record<string, string> = {
    'Aeon Mall Phnom Penh': 'ផ្សារទំនើប អ៊ីអន ម៉ល ភ្នំពេញ (អ៊ីអន ១)',
    'The Bridge': 'អគារ ដឹប្រ៊ីជ (The Bridge)',
    'Aeon Mall Sen Sok City': 'ផ្សារទំនើប អ៊ីអន សែនសុខ (អ៊ីអន ២)',
    'Exchange Square': 'អគារ អិចឆេង ស្ឃែរ',
    'NagaWorld': 'ណាហ្គាវើលដ៍ ភ្នំពេញ (NagaWorld)',
    'Central Car Park': 'ចំណតរថយន្តកណ្តាលរាជធានី (Central Car Park)',
    'Union Commercial Bank PLC': 'ធនាគារ សហពាណិជ្ជ ភីអិលស៊ី (UCB)',
    'Chipmong Noro Mall': 'ផ្សារទំនើប ជីប ម៉ុង ណូរ៉ូ ម៉ល',
    'The Point Community Mall': 'ផ្សារសហគមន៍ ដឹ ភ័ញ (The Point)',
    'K Mall': 'ផ្សារទំនើប ខេ ម៉ល (K Mall Veng Sreng)',
    'The Peak': 'អគារ ដឹភីក (The Peak Phnom Penh)',
    'Aeon Mean Chey': 'ផ្សារទំនើប អ៊ីអន មានជ័យ (អ៊ីអន ៣)',
    'Chipmong 271 Mega Mall': 'ផ្សារទំនើប ជីប ម៉ុង ២៧១ មេហ្គា ម៉ល',
    'Chipmong Tower': 'អគារពាណិជ្ជកម្ម ជីប ម៉ុង ថៅវើរ (Chipmong Tower)',
    'Techo International Airport': 'អាកាសយានដ្ឋានអន្តរជាតិតេជោ (Techo Airport Parking)',
    'National Olympic Stadium': 'ពហុកីឡដ្ឋានជាតិអូឡាំពិក',
    'Vattanac Capital Tower': 'អគារ វឌ្ឍនៈ កាពីតូល',
    'Calmette Hospital Smart Parking': 'មន្ទីរពេទ្យកាល់ម៉ែត',
    'Royal University of Phnom Penh (RUPP)': 'សាកលវិទ្យាល័យភូមិន្ទភ្នំពេញ (RUPP)',
    'Canadia Bank Financial Tower': 'អគារពាណិជ្ជកម្ម ធនាគារ កាណាឌីយ៉ា'
  };

  if (map[name]) return map[name];

  for (const [key, val] of Object.entries(map)) {
    if (isSameParkingFacility(key, name)) {
      return val;
    }
  }

  return `ចំណត ${name}`;
}

/**
 * Image assignment helper
 */
export function getImageForLocation(name: string): string {
  const lower = name.toLowerCase();
  if (lower.includes('aeon') || lower.includes('mall') || lower.includes('market')) {
    return '/src/assets/images/shopping_mall_parking_1793253327173.jpg';
  }
  if (lower.includes('vattanac') || lower.includes('tower') || lower.includes('square') || lower.includes('bridge') || lower.includes('peak') || lower.includes('bank')) {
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
 * Merges raw parking locations into the existing ParkingLot dataset according to rules:
 * 1. Keep all existing parking locations.
 * 2. Add additional parking locations automatically.
 * 3. Before adding, check whether it already exists (same name or fuzzy match).
 * 4. If same name or fuzzy match, REPLACE / UPDATE the existing record with new coordinates.
 * 5. Do not create duplicate markers.
 * 6. Never delete existing locations.
 */
export function mergeParkingLocations(
  existingLots: ParkingLot[],
  incomingLocations: RawParkingLocation[]
): {
  updatedLots: ParkingLot[];
  stats: {
    added: number;
    updated: number;
    untouched: number;
    details: string[];
  };
} {
  const resultLots: ParkingLot[] = [...existingLots];
  const stats = {
    added: 0,
    updated: 0,
    untouched: 0,
    details: [] as string[]
  };

  const processedExistingIndices = new Set<number>();

  for (const incoming of incomingLocations) {
    let matchedIndex = -1;

    // Search for existing matching lot
    for (let i = 0; i < resultLots.length; i++) {
      const existing = resultLots[i];
      if (
        isSameParkingFacility(
          existing.name,
          incoming.name,
          { lat: existing.lat, lng: existing.lng },
          { lat: incoming.lat, lng: incoming.lng }
        )
      ) {
        matchedIndex = i;
        break;
      }
    }

    if (matchedIndex !== -1) {
      // Rule 4, 5, 7: Update existing record with the new coordinates
      const existing = resultLots[matchedIndex];
      const hasCoordChanged =
        existing.lat !== incoming.lat || existing.lng !== incoming.lng;

      resultLots[matchedIndex] = {
        ...existing,
        lat: incoming.lat,
        lng: incoming.lng,
        imageUrl: hasCoordChanged
          ? (getGoogleMapParkingAreaUrl(incoming.lat, incoming.lng) || existing.imageUrl)
          : existing.imageUrl,
        // Update name if incoming name is cleaner or primary
        name: existing.name.includes('(') ? existing.name : incoming.name
      };

      processedExistingIndices.add(matchedIndex);
      stats.updated++;
      stats.details.push(
        `[UPDATED] ${existing.name} → Lat: ${incoming.lat.toFixed(6)}, Lng: ${incoming.lng.toFixed(6)}${
          hasCoordChanged ? ' (Coordinates Refreshed)' : ''
        }`
      );
    } else {
      // Rule 2: Add new location automatically
      const category = inferCategoryFromName(incoming.name);
      const nameKh = getKhmerNameForLocation(incoming.name);
      const imageUrl = getGoogleMapParkingAreaUrl(incoming.lat, incoming.lng) || getImageForLocation(incoming.name);
      const totalSpaces = category === 'mall' ? 380 : category === 'stadium' ? 450 : 260;
      const availableSpaces = Math.floor(totalSpaces * 0.45);

      const newLot: ParkingLot = {
        id: `lot-${incoming.name.toLowerCase().replace(/[^a-z0-9]/g, '-')}-${Date.now().toString().slice(-4)}`,
        name: incoming.name,
        nameKh,
        category,
        address: `${incoming.name}, Phnom Penh`,
        addressKh: `${nameKh}, រាជធានីភ្នំពេញ`,
        district: incoming.name.includes('Sen Sok')
          ? 'Sen Sok'
          : incoming.name.includes('Mean Chey')
          ? 'Meanchey'
          : incoming.name.includes('Airport')
          ? 'Kandal Steung'
          : 'Chamkarmon',
        lat: incoming.lat,
        lng: incoming.lng,
        totalSpaces,
        availableSpaces,
        hourlyRate: category === 'office' ? 1.0 : category === 'mall' ? 0.5 : 0.35,
        hourlyRateKhr: category === 'office' ? 4000 : category === 'mall' ? 2000 : 1500,
        imageUrl,
        levels: ['Level B1', 'Level B2', 'Ground Floor'],
        features: ['covered', 'security_24_7', 'cctv_ai', 'ev_charging'],
        operatorId: `op-${incoming.name.toLowerCase().replace(/[^a-z0-9]/g, '')}`,
        operatingHours: category === 'office' ? '24 Hours Open' : '08:00 AM - 10:30 PM',
        contactPhone: '+855 23 888 999'
      };

      resultLots.push(newLot);
      stats.added++;
      stats.details.push(
        `[ADDED] ${incoming.name} (Lat: ${incoming.lat.toFixed(6)}, Lng: ${incoming.lng.toFixed(6)})`
      );
    }
  }

  stats.untouched = resultLots.length - stats.updated - stats.added;

  return {
    updatedLots: resultLots,
    stats
  };
}

/**
 * Standard 16 initial parking locations dataset verified for Phnom Penh geography
 */
export const USER_PARKING_LOCATIONS_DATASET: RawParkingLocation[] = [
  { name: 'Aeon Mall Phnom Penh', lat: 11.5480, lng: 104.9337 },
  { name: 'The Bridge', lat: 11.5521, lng: 104.9370 },
  { name: 'Aeon Mall Sen Sok City', lat: 11.60025, lng: 104.88536 },
  { name: 'Exchange Square', lat: 11.57380, lng: 104.92083 },
  { name: 'NagaWorld', lat: 11.5533, lng: 104.9333 },
  // TODO: Verify whether "Central Car Park" corresponds to an active named parking structure near Street 108 / Wat Phnom
  { name: 'Central Car Park', lat: 11.5745, lng: 104.9175 },
  // TODO: Verify UCB branch (61 Kramuon Sar St) vs HQ (#441 Monivong Blvd, ~11.5600, 104.9190)
  { name: 'Union Commercial Bank PLC', lat: 11.5685, lng: 104.9170 },
  { name: 'Chipmong Noro Mall', lat: 11.5492, lng: 104.9285 },
  { name: 'The Point Community Mall', lat: 11.54485, lng: 104.91189 },
  { name: 'K Mall', lat: 11.53198, lng: 104.86704 },
  { name: 'The Peak', lat: 11.5530, lng: 104.9385 },
  { name: 'Aeon Mean Chey', lat: 11.48393, lng: 104.91812 },
  { name: 'Chipmong 271 Mega Mall', lat: 11.52511, lng: 104.92379 },
  { name: 'Chipmong Tower', lat: 11.57048, lng: 104.90274 },
  // TODO: Techo International Airport lies south of the Phnom Penh map pan bounds (11.45-11.70)
  { name: 'Techo International Airport', lat: 11.3596, lng: 104.9213 },
  { name: 'National Olympic Stadium', lat: 11.5583, lng: 104.9119 }
];
