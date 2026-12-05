import React, { useState, useMemo, useRef, useEffect } from 'react';
import { useParking } from '../../context/ParkingContext';
import { ParkingLot } from '../../types';
import { calculateDistanceMeters } from '../../data/landmarksData';
import { ParkingFacilityCard } from './ParkingFacilityCard';
import { ParkingMap } from './ParkingMap';
import {
  Search,
  MapPin,
  SlidersHorizontal,
  Navigation,
  Clock,
  Map as MapIcon,
  List,
  AlertCircle
} from 'lucide-react';
import { Badge } from '../ui/Badge';
import { Button } from '../ui/Button';

interface FindParkingViewProps {
  onSelectLot: (lot: ParkingLot) => void;
  onOpenMap: () => void;
  onReserveLot?: (lot: ParkingLot) => void;
  initialQuery?: string;
}

export const FindParkingView: React.FC<FindParkingViewProps> = ({
  onSelectLot,
  onOpenMap,
  onReserveLot,
  initialQuery = ''
}) => {
  const {
    lots,
    lang,
    currency,
    userLocation,
    selectedLot,
    setSelectedLot,
    startNavigationToLot
  } = useParking();

  const [query, setQuery] = useState(initialQuery);
  const [category, setCategory] = useState<string>('all');
  const [maxPrice, setMaxPrice] = useState<number>(5);
  const [availableOnly, setAvailableOnly] = useState<boolean>(false);
  const [freeOnly, setFreeOnly] = useState<boolean>(false);
  const [accessibleOnly, setAccessibleOnly] = useState<boolean>(false);
  const [evOnly, setEvOnly] = useState<boolean>(false);
  const [coveredOnly, setCoveredOnly] = useState<boolean>(false);
  const [sortBy, setSortBy] = useState<'distance' | 'price_asc' | 'availability' | 'name'>('distance');
  
  // Mobile view toggle: 'list' or 'map'
  const [mobileView, setMobileView] = useState<'list' | 'map'>('list');

  // Ref to container for scrolling card into view
  const cardRefs = useRef<Record<string, HTMLDivElement | null>>({});

  useEffect(() => {
    if (initialQuery) {
      setQuery(initialQuery);
    }
  }, [initialQuery]);

  // Scroll to selected lot card when marker is clicked on map
  useEffect(() => {
    if (selectedLot && cardRefs.current[selectedLot.id]) {
      cardRefs.current[selectedLot.id]?.scrollIntoView({
        behavior: 'smooth',
        block: 'nearest'
      });
    }
  }, [selectedLot]);

  const formatRate = (usd: number) => {
    if (currency === 'KHR') {
      return `${(usd * 4000).toLocaleString()} ៛`;
    }
    return `$${usd.toFixed(2)}`;
  };

  const processedLots = useMemo(() => {
    return lots
      .map((lot) => {
        const distMeters = calculateDistanceMeters(
          userLocation?.lat || 11.5564,
          userLocation?.lng || 104.9282,
          lot.lat,
          lot.lng
        );
        const occupied = Math.max(0, lot.totalSpaces - lot.availableSpaces);
        return {
          ...lot,
          distMeters,
          distKm: distMeters / 1000,
          occupiedSpaces: occupied
        };
      })
      .filter((lot) => {
        if (query.trim()) {
          const q = query.toLowerCase();
          const match =
            lot.name.toLowerCase().includes(q) ||
            lot.nameKh.includes(q) ||
            lot.address.toLowerCase().includes(q) ||
            lot.district.toLowerCase().includes(q);
          if (!match) return false;
        }

        if (category !== 'all' && lot.category !== category) {
          return false;
        }

        if (lot.hourlyRate > maxPrice) {
          return false;
        }

        if (availableOnly && lot.availableSpaces <= 0) {
          return false;
        }

        if (freeOnly && !lot.isFreeParking && lot.hourlyRate !== 0) {
          return false;
        }

        if (accessibleOnly && !lot.accessibleEntrance && !lot.features.includes('handicap')) {
          return false;
        }

        if (evOnly && !lot.features.includes('ev_charging')) {
          return false;
        }

        if (coveredOnly && !lot.features.includes('covered')) {
          return false;
        }

        return true;
      })
      .sort((a, b) => {
        if (sortBy === 'distance') return a.distMeters - b.distMeters;
        if (sortBy === 'price_asc') return a.hourlyRate - b.hourlyRate;
        if (sortBy === 'availability') return b.availableSpaces - a.availableSpaces;
        if (sortBy === 'name') return a.name.localeCompare(b.name);
        return 0;
      });
  }, [
    lots,
    userLocation?.lat,
    userLocation?.lng,
    query,
    category,
    maxPrice,
    availableOnly,
    freeOnly,
    accessibleOnly,
    evOnly,
    coveredOnly,
    sortBy
  ]);

  const handleLotSelect = (lot: ParkingLot | null) => {
    setSelectedLot(lot);
  };

  return (
    <div className="w-full h-full flex flex-col bg-slate-50 text-slate-900 overflow-hidden font-sans">
      
      {/* Top Filter Bar Header */}
      <div className="bg-white border-b border-slate-200/90 px-4 sm:px-6 py-3.5 shrink-0 z-20 shadow-2xs">
        <div className="max-w-7xl mx-auto flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
          
          {/* Search Input Box */}
          <div className="relative flex-1 max-w-lg">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={lang === 'kh' ? 'ស្វែងរកតាមឈ្មោះ ឬខណ្ឌ...' : 'Search parking by name, street, or district...'}
              className="w-full bg-slate-50 focus:bg-white border border-slate-200 focus:border-[#0284C7] rounded-xl pl-10 pr-8 py-2 text-xs sm:text-sm text-slate-900 outline-none transition font-medium"
            />
            {query && (
              <button
                type="button"
                onClick={() => setQuery('')}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 text-xs p-1 cursor-pointer"
              >
                ✕
              </button>
            )}
          </div>

          {/* Quick Category Chips */}
          <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5 no-scrollbar">
            {[
              { id: 'all', label: lang === 'kh' ? 'ទាំងអស់' : 'All' },
              { id: 'mall', label: lang === 'kh' ? 'ផ្សារទំនើប' : 'Malls' },
              { id: 'office', label: lang === 'kh' ? 'អគារពាណិជ្ជកម្ម' : 'Towers' },
              { id: 'hospital', label: lang === 'kh' ? 'មន្ទីរពេទ្យ' : 'Hospitals' },
              { id: 'university', label: lang === 'kh' ? 'សាកលវិទ្យាល័យ' : 'Campuses' },
              { id: 'market', label: lang === 'kh' ? 'ផ្សារ' : 'Markets' },
            ].map((cat) => (
              <button
                key={cat.id}
                type="button"
                onClick={() => setCategory(cat.id)}
                className={`px-3 py-1.5 rounded-xl text-xs font-semibold whitespace-nowrap transition cursor-pointer ${
                  category === cat.id
                    ? 'bg-[#0F2A4A] text-white shadow-xs'
                    : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                }`}
              >
                {cat.label}
              </button>
            ))}
          </div>

          {/* Mobile Map / List Toggle Button */}
          <div className="flex lg:hidden items-center justify-between pt-1 sm:pt-0">
            <span className="text-xs font-bold text-slate-500 font-mono">
              {processedLots.length} locations
            </span>
            <div className="flex items-center bg-slate-100 p-0.5 rounded-xl border border-slate-200 text-xs font-bold">
              <button
                type="button"
                onClick={() => setMobileView('list')}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg transition cursor-pointer ${
                  mobileView === 'list'
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-500 hover:text-slate-900'
                }`}
              >
                <List className="w-3.5 h-3.5" />
                <span>List</span>
              </button>
              <button
                type="button"
                onClick={() => setMobileView('map')}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg transition cursor-pointer ${
                  mobileView === 'map'
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-500 hover:text-slate-900'
                }`}
              >
                <MapIcon className="w-3.5 h-3.5" />
                <span>Map</span>
              </button>
            </div>
          </div>

        </div>

        {/* Secondary Filter & Sort Controls Row */}
        <div className="max-w-7xl mx-auto pt-2.5 mt-2 border-t border-slate-100 flex flex-wrap items-center justify-between gap-3 text-xs font-medium text-slate-600">
          <div className="flex items-center gap-3.5 flex-wrap">
            <label className="flex items-center gap-1.5 cursor-pointer font-bold text-green-800 bg-green-50 px-2 py-1 rounded-lg border border-green-200">
              <input
                type="checkbox"
                checked={freeOnly}
                onChange={(e) => setFreeOnly(e.target.checked)}
                className="rounded accent-[#16A34A]"
              />
              <span>{lang === 'kh' ? 'ឥតគិតថ្លៃ (FREE)' : 'Free Parking Only'}</span>
            </label>

            <label className="flex items-center gap-1.5 cursor-pointer font-bold text-[#0F2A4A] bg-sky-50 px-2 py-1 rounded-lg border border-sky-200">
              <input
                type="checkbox"
                checked={accessibleOnly}
                onChange={(e) => setAccessibleOnly(e.target.checked)}
                className="rounded accent-[#0284C7]"
              />
              <span>{lang === 'kh' ? '♿ ងាយស្រួលដើរ' : '♿ Step-Free'}</span>
            </label>

            <label className="flex items-center gap-1.5 cursor-pointer font-bold text-slate-700">
              <input
                type="checkbox"
                checked={availableOnly}
                onChange={(e) => setAvailableOnly(e.target.checked)}
                className="rounded accent-[#0F2A4A]"
              />
              <span>{lang === 'kh' ? 'កន្លែងទំនេរតែប៉ុណ្ណោះ' : 'Available Only'}</span>
            </label>

            <label className="flex items-center gap-1.5 cursor-pointer font-bold text-slate-700">
              <input
                type="checkbox"
                checked={evOnly}
                onChange={(e) => setEvOnly(e.target.checked)}
                className="rounded accent-[#0F2A4A]"
              />
              <span>{lang === 'kh' ? 'សាកភ្លើង EV' : 'EV'}</span>
            </label>

            <label className="flex items-center gap-1.5 cursor-pointer font-bold text-slate-700">
              <input
                type="checkbox"
                checked={coveredOnly}
                onChange={(e) => setCoveredOnly(e.target.checked)}
                className="rounded accent-[#0F2A4A]"
              />
              <span>{lang === 'kh' ? 'មានដំបូល' : 'Covered'}</span>
            </label>
          </div>

          <div className="flex items-center gap-3">
            <div className="flex items-center gap-1.5">
              <span className="text-slate-400 font-bold">Max:</span>
              <span className="font-mono text-[#0F2A4A] font-bold">{formatRate(maxPrice)}</span>
              <input
                type="range"
                min="0"
                max="5.0"
                step="0.25"
                value={maxPrice}
                onChange={(e) => setMaxPrice(parseFloat(e.target.value))}
                className="w-20 accent-[#0284C7] cursor-pointer"
              />
            </div>

            <div className="flex items-center gap-1">
              <span className="text-slate-400 font-bold">Sort:</span>
              <select
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value as any)}
                className="bg-slate-50 border border-slate-200 rounded-lg px-2 py-1 text-xs font-bold text-slate-700 outline-none cursor-pointer"
              >
                <option value="distance">{lang === 'kh' ? 'ចម្ងាយជិត' : 'Nearest'}</option>
                <option value="availability">{lang === 'kh' ? 'កន្លែងទំនេរច្រើន' : 'Most Available'}</option>
                <option value="price_asc">{lang === 'kh' ? 'តម្លៃទាប' : 'Lowest Price'}</option>
                <option value="name">{lang === 'kh' ? 'តាមតួអក្សរ' : 'Alphabetical'}</option>
              </select>
            </div>
          </div>
        </div>
      </div>

      {/* Two-Column Desktop Layout */}
      <div className="flex-1 flex overflow-hidden relative">
        
        {/* Left Column: Search Results & Parking Cards List */}
        <div
          className={`w-full lg:w-[48%] xl:w-[44%] h-full overflow-y-auto px-4 sm:px-6 py-4 space-y-4 ${
            mobileView === 'map' ? 'hidden lg:block' : 'block'
          }`}
        >
          <div className="flex items-center justify-between text-xs text-slate-500 font-medium">
            <span>
              Showing <strong className="text-slate-900 font-mono">{processedLots.length}</strong> of {lots.length} facilities
            </span>
            <span className="text-[11px] font-mono text-slate-400">
              Near {userLocation?.name || 'Phnom Penh'}
            </span>
          </div>

          {processedLots.length === 0 ? (
            <div className="bg-white rounded-3xl p-8 text-center border border-dashed border-slate-300 space-y-3">
              <AlertCircle className="w-8 h-8 text-slate-400 mx-auto" />
              <h3 className="text-sm font-bold text-slate-800">
                {lang === 'kh' ? 'រកមិនឃើញចំណតដែលត្រូវគ្នាទេ' : 'No Parking Locations Match Your Filters'}
              </h3>
              <p className="text-xs text-slate-500 max-w-xs mx-auto">
                {lang === 'kh'
                  ? 'សូមសាកល្បងពង្រីកកម្រិតតម្លៃ ឬសម្អាតតម្រងដើម្បីមើលចំណតនៅជិត។'
                  : 'Try widening your price range or resetting feature toggles to view nearby facilities.'}
              </p>
              <button
                type="button"
                onClick={() => {
                  setQuery('');
                  setCategory('all');
                  setMaxPrice(5);
                  setAvailableOnly(false);
                  setFreeOnly(false);
                  setAccessibleOnly(false);
                  setEvOnly(false);
                  setCoveredOnly(false);
                }}
                className="px-4 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-xs font-bold text-slate-700 transition cursor-pointer"
              >
                Reset All Filters
              </button>
            </div>
          ) : (
            <div className="space-y-4 pb-16">
              {processedLots.map((lot) => (
                <div
                  key={lot.id}
                  ref={(el) => {
                    cardRefs.current[lot.id] = el;
                  }}
                  onMouseEnter={() => setSelectedLot(lot)}
                >
                  <ParkingFacilityCard
                    lot={lot}
                    distanceKm={lot.distKm}
                    isSelected={selectedLot?.id === lot.id}
                    onViewDetails={() => onSelectLot(lot)}
                    onGetDirections={() => {
                      startNavigationToLot(lot);
                    }}
                    onReserve={() => {
                      if (onReserveLot) {
                        onReserveLot(lot);
                      } else {
                        onSelectLot(lot);
                      }
                    }}
                  />
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Right Column: Interactive Map */}
        <div
          className={`flex-1 h-full relative ${
            mobileView === 'list' ? 'hidden lg:block' : 'block'
          }`}
        >
          <ParkingMap
            lots={processedLots}
            selectedLot={selectedLot}
            onSelectLot={handleLotSelect}
          />
        </div>

      </div>

    </div>
  );
};
