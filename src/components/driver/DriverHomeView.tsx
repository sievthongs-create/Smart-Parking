import React, { useState, useMemo } from 'react';
import { useParking } from '../../context/ParkingContext';
import { ParkingLot } from '../../types';
import { calculateDistanceMeters, POPULAR_MAP_DESTINATIONS } from '../../data/landmarksData';
import { ParkingFacilityCard } from './ParkingFacilityCard';
import { ParkingMap } from './ParkingMap';
import {
  Search,
  MapPin,
  Navigation,
  Compass,
  ArrowRight,
  ShieldCheck,
  Zap,
  CreditCard,
  Clock,
  Car,
  SlidersHorizontal,
  ChevronRight,
  CheckCircle2,
  Sparkles
} from 'lucide-react';
import { Button } from '../ui/Button';

interface DriverHomeViewProps {
  onSelectLot: (lot: ParkingLot) => void;
  onOpenMap: () => void;
  onOpenBookings: () => void;
  onOpenProfile: () => void;
  onOpenNotifications: () => void;
  onLaunchOnboarding: () => void;
  onSearchSubmit: (query: string) => void;
  onReserveLot?: (lot: ParkingLot) => void;
}

const POPULAR_QUICK_SUGGESTIONS = [
  { label: 'AEON Mall 1 & 2', query: 'AEON Mall' },
  { label: 'Vattanac Capital', query: 'Vattanac' },
  { label: 'Central Market', query: 'Central Market' },
  { label: 'Riverside / Sisowath', query: 'Riverside' },
  { label: 'BKK1 District', query: 'Chamkarmon' },
  { label: 'Olympic Stadium', query: 'Olympic' }
];

export const DriverHomeView: React.FC<DriverHomeViewProps> = ({
  onSelectLot,
  onOpenMap,
  onOpenBookings,
  onOpenProfile,
  onOpenNotifications,
  onLaunchOnboarding,
  onSearchSubmit,
  onReserveLot
}) => {
  const {
    lots,
    lang,
    currency,
    userLocation,
    detectCurrentLocationAuto,
    setIsLocationModalOpen,
    isLocatingUser,
    selectedLot,
    setSelectedLot,
    startNavigationToLot
  } = useParking();

  const [searchInput, setSearchInput] = useState('');
  const [locationNotice, setLocationNotice] = useState<string | null>(null);

  const handleSearchSubmit = (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (searchInput.trim()) {
      onSearchSubmit(searchInput.trim());
    } else {
      onSearchSubmit('');
    }
  };

  const handleSuggestionClick = (query: string) => {
    setSearchInput(query);
    onSearchSubmit(query);
  };

  const handleCurrentLocationClick = () => {
    setLocationNotice('Detecting your GPS location...');
    detectCurrentLocationAuto((loc) => {
      if (loc.isOutsidePhnomPenhFallback) {
        setLocationNotice(
          lang === 'kh'
            ? (loc.fallbackNoticeKh || 'ទីតាំង GPS ស្ថិតនៅក្រៅភ្នំពេញ។ បានកំណត់ទៅមជ្ឈមណ្ឌលរាជធានីភ្នំពេញ។')
            : (loc.fallbackNotice || 'GPS is outside Phnom Penh. Centered on Phnom Penh City Center.')
        );
        setTimeout(() => setLocationNotice(null), 6000);
      } else {
        setLocationNotice(`Detected: ${loc.name || `${loc.lat.toFixed(4)}, ${loc.lng.toFixed(4)}`}`);
        setTimeout(() => setLocationNotice(null), 4000);
      }
    }).catch(() => {
      setLocationNotice('Location access denied. Please set your location manually.');
      setIsLocationModalOpen(true);
      setTimeout(() => setLocationNotice(null), 5000);
    });
  };

  const formatRate = (usd: number) => {
    if (currency === 'KHR') {
      return `${(usd * 4000).toLocaleString()} ៛`;
    }
    return `$${usd.toFixed(2)}`;
  };

  const summaryMetrics = useMemo(() => {
    const totalFacilities = lots.length;
    const totalSpaces = lots.reduce((acc, l) => acc + (l.totalSpaces || 0), 0);
    const totalAvailable = lots.reduce((acc, l) => acc + (l.availableSpaces || 0), 0);
    const avgPriceUsd =
      totalFacilities > 0
        ? lots.reduce((acc, l) => acc + (l.hourlyRate || 0), 0) / totalFacilities
        : 0;

    const nearbyCount = lots.filter((lot) => {
      const dist = calculateDistanceMeters(
        userLocation?.lat || 11.5564,
        userLocation?.lng || 104.9282,
        lot.lat,
        lot.lng
      );
      return dist <= 3500;
    }).length;

    return {
      totalFacilities,
      totalSpaces,
      totalAvailable,
      avgPriceUsd,
      nearbyCount
    };
  }, [lots, userLocation?.lat, userLocation?.lng]);

  const nearbyCuratedLots = useMemo(() => {
    return lots
      .map((lot) => {
        const distMeters = calculateDistanceMeters(
          userLocation?.lat || 11.5564,
          userLocation?.lng || 104.9282,
          lot.lat,
          lot.lng
        );
        return {
          ...lot,
          distMeters,
          distKm: distMeters / 1000
        };
      })
      .sort((a, b) => a.distMeters - b.distMeters)
      .slice(0, 4);
  }, [lots, userLocation?.lat, userLocation?.lng]);

  return (
    <div className="w-full min-h-full bg-slate-50 text-slate-900 pb-24 font-sans">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 pt-6 sm:pt-10 space-y-10">
        
        {/* Welcome Greeting Header */}
        <div className="space-y-1">
          <div className="flex items-center gap-2 text-xs font-bold text-[#0D6B4E] uppercase tracking-wider">
            <span>Phnom Penh Mobility</span>
            <span className="text-slate-300">·</span>
            <span>Real-time Space Network</span>
          </div>
          <h1 className="text-3xl sm:text-4xl font-black text-slate-900 tracking-tight">
            {lang === 'kh' ? 'ស្វាគមន៍មកកាន់ ParkEase 👋' : 'Welcome to ParkEase 👋'}
          </h1>
          <p className="text-sm sm:text-base text-slate-600 font-medium max-w-2xl">
            {lang === 'kh'
              ? 'ស្វែងរកចំណតរថយន្តរបស់អ្នកនៅភ្នំពេញ បានលឿន និងងាយស្រួល។'
              : 'Find your parking space in Phnom Penh, quickly and easily.'}
          </p>
        </div>

        {/* Destination Search Hero */}
        <section className="bg-white rounded-3xl p-5 sm:p-7 border border-slate-200/90 shadow-sm space-y-4">
          <form onSubmit={handleSearchSubmit} className="space-y-3">
            <div className="flex flex-col sm:flex-row gap-2.5">
              <div className="relative flex-1">
                <Search className="w-5 h-5 text-slate-400 absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="text"
                  value={searchInput}
                  onChange={(e) => setSearchInput(e.target.value)}
                  placeholder={lang === 'kh' ? 'តើអ្នកចង់ចតនៅឯណា? (ឧ. AEON, Vattanac)...' : 'Where do you want to park? (e.g. AEON, Vattanac, BKK1)...'}
                  className="w-full bg-slate-50 hover:bg-slate-100/60 focus:bg-white border border-slate-200 focus:border-[#0D6B4E] rounded-2xl pl-12 pr-10 py-3.5 text-xs sm:text-base text-slate-900 outline-none transition font-medium placeholder:text-slate-400"
                />
                {searchInput && (
                  <button
                    type="button"
                    onClick={() => setSearchInput('')}
                    className="absolute right-3.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 text-xs p-1 cursor-pointer"
                  >
                    ✕
                  </button>
                )}
              </div>

              <button
                type="button"
                onClick={handleCurrentLocationClick}
                disabled={isLocatingUser}
                className="px-4 py-3.5 rounded-2xl border border-slate-200 hover:border-emerald-300 bg-slate-50 hover:bg-emerald-50 text-slate-700 hover:text-emerald-900 text-xs sm:text-sm font-bold transition flex items-center justify-center gap-2 cursor-pointer shrink-0 min-h-[44px]"
                title="Detect your device GPS position"
              >
                {isLocatingUser ? (
                  <div className="w-4 h-4 border-2 border-[#0D6B4E] border-t-transparent rounded-full animate-spin" />
                ) : (
                  <MapPin className="w-4 h-4 text-[#0D6B4E]" />
                )}
                <span>{lang === 'kh' ? 'ទីតាំងខ្ញុំ' : 'Current Location'}</span>
              </button>

              <button
                type="submit"
                className="px-6 py-3.5 rounded-2xl bg-[#0D6B4E] hover:bg-[#0A5C43] text-white text-xs sm:text-sm font-bold transition flex items-center justify-center gap-2 cursor-pointer shadow-xs shrink-0 min-h-[44px]"
              >
                <Search className="w-4 h-4" />
                <span>{lang === 'kh' ? 'ស្វែងរក' : 'Search'}</span>
              </button>
            </div>

            <div className="flex items-center gap-2 flex-wrap pt-1 text-xs">
              <span className="text-slate-400 font-bold shrink-0">Popular:</span>
              <div className="flex items-center gap-1.5 flex-wrap">
                {POPULAR_QUICK_SUGGESTIONS.map((sug) => (
                  <button
                    key={sug.label}
                    type="button"
                    onClick={() => handleSuggestionClick(sug.query)}
                    className="px-3 py-1 rounded-xl bg-slate-100 hover:bg-slate-200/80 text-slate-700 text-xs font-semibold transition cursor-pointer"
                  >
                    {sug.label}
                  </button>
                ))}
              </div>
            </div>

            {locationNotice && (
              <div className="p-3 bg-emerald-50 border border-emerald-100 rounded-xl text-xs text-emerald-900 font-medium flex items-center gap-2 animate-in fade-in">
                <MapPin className="w-4 h-4 text-[#0D6B4E] shrink-0" />
                <span>{locationNotice}</span>
              </div>
            )}
          </form>
        </section>

        {/* Compact Real Metrics Strip */}
        <section className="space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-bold text-slate-500 uppercase tracking-wider">
              {lang === 'kh' ? 'ទិន្នន័យចំណតរាជធានីភ្នំពេញ' : 'Phnom Penh Parking Overview'}
            </h2>
            <span className="text-xs font-mono text-slate-400 font-bold">
              {summaryMetrics.totalFacilities} Verified Facilities
            </span>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 sm:gap-4">
            <div className="bg-white p-4 rounded-2xl border border-slate-200/80 shadow-2xs">
              <span className="text-xs text-slate-500 font-medium block">Total Spaces</span>
              <span className="text-xl sm:text-2xl font-bold font-mono tabular-nums text-slate-900 mt-1 block">
                {summaryMetrics.totalSpaces}
              </span>
            </div>

            <div className="bg-white p-4 rounded-2xl border border-slate-200/80 shadow-2xs">
              <span className="text-xs text-[#0D6B4E] font-medium block">Available Now</span>
              <span className="text-xl sm:text-2xl font-bold font-mono tabular-nums text-[#0D6B4E] mt-1 block">
                {summaryMetrics.totalAvailable}
              </span>
            </div>

            <div className="bg-white p-4 rounded-2xl border border-slate-200/80 shadow-2xs">
              <span className="text-xs text-slate-500 font-medium block">Nearby (&lt;3.5 km)</span>
              <span className="text-xl sm:text-2xl font-bold font-mono tabular-nums text-slate-900 mt-1 block">
                {summaryMetrics.nearbyCount}
              </span>
            </div>

            <div className="bg-white p-4 rounded-2xl border border-slate-200/80 shadow-2xs">
              <span className="text-xs text-slate-500 font-medium block">Average Rate</span>
              <span className="text-xl sm:text-2xl font-bold font-mono tabular-nums text-slate-900 mt-1 block">
                {formatRate(summaryMetrics.avgPriceUsd)}/hr
              </span>
            </div>
          </div>
        </section>

        {/* Curated Nearest Facilities */}
        <section className="space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-lg sm:text-xl font-bold text-slate-900 tracking-tight">
                {lang === 'kh' ? 'ចំណតរថយន្តនៅជិតអ្នកបំផុត' : 'Recommended Parking Near You'}
              </h2>
              <p className="text-xs text-slate-500 font-medium">
                {lang === 'kh'
                  ? 'ចំណតរថយន្តដែលនៅជិតទីតាំងរបស់អ្នក ជាមួយនឹងតម្លៃច្បាស់លាស់'
                  : 'Closest verified facilities based on your current location'}
              </p>
            </div>
            <button
              onClick={onOpenMap}
              className="text-xs font-bold text-[#0D6B4E] hover:underline flex items-center gap-1 cursor-pointer"
            >
              <span>{lang === 'kh' ? 'មើលទាំងអស់' : 'View on Map'}</span>
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {nearbyCuratedLots.map((lot) => (
              <ParkingFacilityCard
                key={lot.id}
                lot={lot}
                distanceKm={lot.distKm}
                isSelected={selectedLot?.id === lot.id}
                onViewDetails={() => onSelectLot(lot)}
                onGetDirections={() => startNavigationToLot(lot)}
                onReserve={() => (onReserveLot ? onReserveLot(lot) : onSelectLot(lot))}
              />
            ))}
          </div>
        </section>

      </div>
    </div>
  );
};
