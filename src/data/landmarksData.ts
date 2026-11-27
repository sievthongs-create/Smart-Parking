import { DestinationPoint, ParkingLot } from '../types';

export const POPULAR_MAP_DESTINATIONS: DestinationPoint[] = [
  {
    id: 'dest-royal-palace',
    name: 'Royal Palace & Silver Pagoda',
    nameKh: 'ព្រះបរមរាជវាំង និងវត្តប្រាក់',
    lat: 11.56365,
    lng: 104.93081,
    type: 'landmark',
    address: 'Samdach Sothearos Blvd, Sangkat Chey Chumneas, Daun Penh',
    emoji: '👑'
  },
  {
    id: 'dest-indep-monument',
    name: 'Independence Monument',
    nameKh: 'វិមានឯករាជ្យ',
    lat: 11.5564,
    lng: 104.9282,
    type: 'landmark',
    address: 'Preah Sihanouk Blvd & Preah Norodom Blvd, Boeng Keng Kang',
    emoji: '🏛️'
  },
  {
    id: 'dest-wat-phnom',
    name: 'Wat Phnom Historical Sanctuary',
    nameKh: 'រមណីយដ្ឋានវត្តភ្នំ',
    lat: 11.5761,
    lng: 104.9231,
    type: 'landmark',
    address: 'Street 96, Sangkat Wat Phnom, Daun Penh',
    emoji: '⛩️'
  },
  {
    id: 'dest-central-market',
    name: 'Central Market (Phsar Thmey)',
    nameKh: 'ផ្សារធំថ្មី',
    lat: 11.56945,
    lng: 104.92111,
    type: 'landmark',
    address: 'Kampuchea Krom Blvd (St 128) & Street 130, Sangkat Phsar Thmey I, Daun Penh',
    emoji: '🛍️'
  },
  {
    id: 'dest-olympic-stadium',
    name: 'National Olympic Stadium',
    nameKh: 'ពហុកីឡដ្ឋានជាតិអូឡាំពិក',
    lat: 11.5583,
    lng: 104.9119,
    type: 'landmark',
    address: 'Charles de Gaulle Blvd (St 217), Sangkat Veal Vong, 7 Makara',
    emoji: '🏟️'
  },
  {
    id: 'dest-riverside',
    name: 'Riverside Sisowath Promenade',
    nameKh: 'មាត់ទន្លេស៊ីសុវត្ថិ',
    lat: 11.5681,
    lng: 104.9297,
    type: 'landmark',
    address: 'Preah Sisowath Quay, Daun Penh',
    emoji: '🌊'
  },
  {
    id: 'dest-koh-pich',
    name: 'Diamond Island (Koh Pich Convention Center)',
    nameKh: 'កោះពេជ្រ មជ្ឈមណ្ឌលសន្និបាត',
    lat: 11.5543,
    lng: 104.9412,
    type: 'landmark',
    address: 'Koh Pich St, Sangkat Tonle Bassac, Chamkarmon',
    emoji: '💎'
  },
  {
    id: 'dest-railway-station',
    name: 'Phnom Penh Royal Railway Station',
    nameKh: 'ស្ថានីយ៍រថភ្លើងភ្នំពេញ',
    lat: 11.5725,
    lng: 104.9167,
    type: 'landmark',
    address: 'Russian Federation Blvd (St 110), Sangkat Srah Chak, Daun Penh',
    emoji: '🚆'
  },
  {
    id: 'dest-russian-market',
    name: 'Russian Market (Phsar Toul Tompoung)',
    nameKh: 'ផ្សារទួលទំពូង (ផ្សាររុស្ស៊ី)',
    lat: 11.5434,
    lng: 104.9150,
    type: 'landmark',
    address: 'Street 440 & Street 163, Sangkat Tuol Tompoung I, Chamkarmon',
    emoji: '🏺'
  },
  {
    id: 'dest-airport-pnh',
    name: 'Phnom Penh International Airport (PNH)',
    nameKh: 'អាកាសយានដ្ឋានអន្តរជាតិភ្នំពេញ',
    lat: 11.5466,
    lng: 104.8440,
    type: 'landmark',
    address: 'Russian Federation Blvd, Sangkat Kakab, Pur Senchey',
    emoji: '✈️'
  },
  {
    id: 'dest-tuol-sleng',
    name: 'Tuol Sleng Genocide Museum (S-21)',
    nameKh: 'សារមន្ទីរប្រល័យពូជសាសន៍ទួលស្លែង',
    lat: 11.5494,
    lng: 104.9178,
    type: 'landmark',
    address: 'Street 113, Sangkat Boeng Keng Kang III, Boeng Keng Kang',
    emoji: '🕊️'
  },
  {
    id: 'dest-national-museum',
    name: 'National Museum of Cambodia',
    nameKh: 'សារមន្ទីរជាតិកម្ពុជា',
    lat: 11.5658,
    lng: 104.9290,
    type: 'landmark',
    address: 'Preah Ang Eng St (St 13) corner Street 178, Daun Penh',
    emoji: '🏛️'
  }
];

// Calculate Haversine distance in meters
export function calculateDistanceMeters(
  lat1: number,
  lon1: number,
  lat2: number,
  lon2: number
): number {
  const R = 6371e3; // Earth radius in meters
  const phi1 = (lat1 * Math.PI) / 180;
  const phi2 = (lat2 * Math.PI) / 180;
  const deltaPhi = ((lat2 - lat1) * Math.PI) / 180;
  const deltaLambda = ((lon2 - lon1) * Math.PI) / 180;

  const a =
    Math.sin(deltaPhi / 2) * Math.sin(deltaPhi / 2) +
    Math.cos(phi1) * Math.cos(phi2) * Math.sin(deltaLambda / 2) * Math.sin(deltaLambda / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));

  return Math.round(R * c);
}

// Find closest parking lot to a given destination point
export function findNearestParkingLot(
  dest: { lat: number; lng: number },
  lots: ParkingLot[]
): { lot: ParkingLot; distanceMeters: number } | null {
  if (!lots || lots.length === 0) return null;

  let closestLot = lots[0];
  let minDistance = calculateDistanceMeters(dest.lat, dest.lng, lots[0].lat, lots[0].lng);

  for (let i = 1; i < lots.length; i++) {
    const d = calculateDistanceMeters(dest.lat, dest.lng, lots[i].lat, lots[i].lng);
    if (d < minDistance) {
      minDistance = d;
      closestLot = lots[i];
    }
  }

  return { lot: closestLot, distanceMeters: minDistance };
}

// Helper to convert ParkingLot to DestinationPoint
export function parkingLotToDestinationPoint(lot: ParkingLot): DestinationPoint {
  return {
    id: `lot-dest-${lot.id}`,
    name: lot.name,
    nameKh: lot.nameKh,
    lat: lot.lat,
    lng: lot.lng,
    type: 'parking_lot',
    address: lot.address,
    lotId: lot.id,
    emoji: '🅿️'
  };
}
