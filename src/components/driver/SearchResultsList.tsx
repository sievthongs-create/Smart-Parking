import React, { useState, useMemo } from 'react';
import {
  Search,
  SlidersHorizontal,
  Bookmark,
  BookmarkCheck,
  MapPin,
  ChevronRight,
  Star,
  Zap,
  ArrowUpDown
} from 'lucide-react';
import { ParkingLot, SmartParkingSortOption } from '../../types';
import { useParking } from '../../context/ParkingContext';
import { calculateDistanceMeters } from '../../data/landmarksData';

interface SearchResultsListProps {
  lots: ParkingLot[];
  searchQuery: string;
  onSearchChange: (q: string) => void;
  onOpenFilters: () => void;
  onSelectLot: (lot: ParkingLot) => void;
  onOpenMap: () => void;
}

export const SearchResultsList: React.FC<SearchResultsListProps> = ({
  lots,
  searchQuery,
  onSearchChange,
  onOpenFilters,
  onSelectLot,
  onOpenMap
}) => {
  const { currency, userLocation } = useParking();
  const [bookmarkedIds, setBookmarkedIds] = useState<Set<string>>(new Set(['lot-vattanac', 'lot-aeon-1']));

  const toggleBookmark = (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    setBookmarkedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const formatPrice = (usd: number) => {
    if (currency === 'KHR') {
      return `${(usd * 4000).toLocaleString()} ៛`;
    }
    return `$${usd.toFixed(2)}`;
  };

  const [sortBy, setSortBy] = useState<SmartParkingSortOption>('nearest');

  const sortedLots = useMemo(() => {
    return [...lots].sort((a, b) => {
      const distA = calculateDistanceMeters(userLocation.lat, userLocation.lng, a.lat, a.lng);
      const distB = calculateDistanceMeters(userLocation.lat, userLocation.lng, b.lat, b.lng);
      const driveMinsA = Math.max(3, Math.round((distA / 1000 / 26) * 60) + (distA > 4000 ? 3 : 1));
      const driveMinsB = Math.max(3, Math.round((distB / 1000 / 26) * 60) + (distB > 4000 ? 3 : 1));

      if (sortBy === 'nearest') return distA - distB;
      if (sortBy === 'fastest') return driveMinsA - driveMinsB;
      if (sortBy === 'least_congested') {
        const congestionA = distA > 5000 ? 2 : 1;
        const congestionB = distB > 5000 ? 2 : 1;
        return congestionA - congestionB || distA - distB;
      }
      if (sortBy === 'price') return a.hourlyRate - b.hourlyRate;
      if (sortBy === 'availability') return b.availableSpaces - a.availableSpaces;
      return 0;
    });
  }, [lots, userLocation.lat, userLocation.lng, sortBy]);

  return (
    <div className="w-full h-full bg-[#F8FAFC] flex flex-col select-none overflow-y-auto pb-24">
      {/* Top Search Sticky Area */}
      <div className="sticky top-0 z-20 bg-white/95 backdrop-blur-md border-b border-slate-200 px-4 sm:px-6 py-3 space-y-2.5">
        {/* Search Bar Input */}
        <div className="bg-slate-100 rounded-full p-1.5 pl-4 flex items-center gap-2 border border-slate-200">
          <Search className="w-4 h-4 text-slate-400 shrink-0" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder="Search parking destinations..."
            className="w-full text-xs sm:text-sm bg-transparent border-none outline-none text-slate-900 placeholder:text-slate-400 font-medium"
          />
          {searchQuery && (
            <button
              onClick={() => onSearchChange('')}
              className="text-xs text-slate-400 hover:text-slate-600 px-1 cursor-pointer"
            >
              ✕
            </button>
          )}
          <button
            onClick={onOpenFilters}
            className="w-9 h-9 rounded-full bg-[#0F2A4A] text-white flex items-center justify-center shrink-0 shadow-sm cursor-pointer hover:bg-[#173A63]"
            title="Open Filters"
          >
            <SlidersHorizontal className="w-4 h-4" />
          </button>
        </div>

        {/* Smart Sorting Bar */}
        <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5 no-scrollbar text-[11px]">
          <span className="text-slate-400 font-bold shrink-0 flex items-center gap-1 pl-1">
            <ArrowUpDown className="w-3 h-3" />
            Sort:
          </span>
          {[
            { id: 'nearest' as SmartParkingSortOption, label: 'Nearest' },
            { id: 'fastest' as SmartParkingSortOption, label: '⚡ Fastest' },
            { id: 'least_congested' as SmartParkingSortOption, label: '🌿 Least Traffic' },
            { id: 'price' as SmartParkingSortOption, label: 'Free / Lowest Price' },
            { id: 'availability' as SmartParkingSortOption, label: 'Most Spaces' }
          ].map((item) => (
            <button
              key={item.id}
              onClick={() => setSortBy(item.id)}
              className={`px-2.5 py-1 rounded-full whitespace-nowrap transition cursor-pointer font-bold ${
                sortBy === item.id
                  ? 'bg-[#0F2A4A] text-white shadow-xs'
                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>

        {/* Results Header Count & Sort Bar */}
        <div className="flex items-center justify-between text-xs pt-1 border-t border-slate-100">
          <span className="font-extrabold text-slate-900">
            {sortedLots.length} Parking Locations
          </span>
          <button
            onClick={onOpenMap}
            className="font-bold text-[#0284C7] hover:underline flex items-center gap-1 cursor-pointer"
          >
            <span>View on Map</span>
            <ChevronRight className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Results List */}
      <div className="max-w-md mx-auto w-full px-4 sm:px-6 py-4 space-y-3">
        {sortedLots.length === 0 ? (
          <div className="text-center py-16 space-y-3">
            <div className="w-16 h-16 rounded-3xl bg-indigo-50 text-[#4338CA] flex items-center justify-center mx-auto">
              <Search className="w-8 h-8" />
            </div>
            <h3 className="font-bold text-sm text-slate-800">No Parking Found</h3>
            <p className="text-xs text-slate-400 max-w-xs mx-auto">
              We couldn't find parking matching "{searchQuery}". Try searching for another district or mall.
            </p>
          </div>
        ) : (
          sortedLots.map((lot: ParkingLot) => {
            const isBookmarked = bookmarkedIds.has(lot.id);
            const distMeters = calculateDistanceMeters(userLocation.lat, userLocation.lng, lot.lat, lot.lng);
            const dist = (distMeters / 1000).toFixed(1);
            const driveMins = Math.max(3, Math.round((distMeters / 1000 / 26) * 60) + (distMeters > 4000 ? 3 : 1));
            const isCongested = distMeters > 4500;

            return (
              <div
                key={lot.id}
                onClick={() => onSelectLot(lot)}
                className="bg-white rounded-3xl p-3 border border-slate-200/80 shadow-sm hover:shadow-md transition flex items-center gap-3 cursor-pointer group"
              >
                {/* Lot Thumbnail with Google Maps Parking Area imagery */}
                <div className="w-20 h-20 rounded-2xl overflow-hidden shrink-0 relative bg-slate-900">
                  <img
                    src={lot.imageUrl}
                    alt={lot.name}
                    className="w-full h-full object-cover group-hover:scale-105 transition duration-300"
                    onError={(e) => {
                      (e.target as HTMLImageElement).src = '/assets/images/modern_parking_facility_1793253326759.jpg';
                    }}
                  />
                  <div className="absolute bottom-1 right-1 bg-slate-950/85 backdrop-blur-xs text-[8px] font-black text-white px-1.5 py-0.5 rounded-full flex items-center gap-1 shadow-2xs border border-white/20">
                    <span className="w-1.5 h-1.5 rounded-full bg-blue-400 animate-pulse" />
                    <span>Maps</span>
                  </div>
                  {lot.features.includes('ev_charging') && (
                    <div className="absolute top-1 left-1 px-1.5 py-0.5 rounded-full bg-emerald-600 text-white text-[9px] font-bold flex items-center gap-0.5">
                      <Zap className="w-2.5 h-2.5" />
                    </div>
                  )}
                </div>

                {/* Details */}
                <div className="flex-1 min-w-0">
                  <div className="flex items-start justify-between gap-1">
                    <div className="flex items-center gap-1.5 truncate">
                      <h4 className="font-extrabold text-xs sm:text-sm text-slate-900 truncate">
                        {lot.name}
                      </h4>
                      {lot.isPromoted && (
                        <span className="px-1.5 py-0.2 rounded text-[9px] font-black uppercase tracking-wider bg-amber-100 text-amber-800 border border-amber-300 shrink-0">
                          Promoted
                        </span>
                      )}
                    </div>
                    <button
                      onClick={(e) => toggleBookmark(lot.id, e)}
                      className="text-slate-400 hover:text-[#0284C7] p-1 cursor-pointer shrink-0"
                    >
                      {isBookmarked ? (
                        <BookmarkCheck className="w-4 h-4 text-[#0284C7] fill-[#0284C7]" />
                      ) : (
                        <Bookmark className="w-4 h-4" />
                      )}
                    </button>
                  </div>

                  <p className="text-[11px] text-slate-500 truncate mt-0.5">{lot.address}</p>

                  <div className="flex items-center justify-between mt-2 pt-1 border-t border-slate-100 text-xs">
                    <div className="flex items-center gap-2 text-[11px] text-slate-500 font-medium">
                      <span className="flex items-center gap-0.5 text-[#0284C7] font-bold">
                        <MapPin className="w-3 h-3" />
                        {distMeters < 1000 ? `${distMeters} m` : `${dist} km`}
                      </span>
                      <span>·</span>
                      <span className="font-semibold text-slate-700">
                        {driveMins}m drive
                      </span>
                      <span>·</span>
                      <span className={`font-bold ${lot.availableSpaces <= 0 ? 'text-red-600' : 'text-green-700'}`}>
                        {lot.availableSpaces} spots
                      </span>
                    </div>

                    <div className="text-right">
                      {lot.isFreeParking || lot.hourlyRate === 0 ? (
                        <span className="px-2 py-0.5 rounded-full bg-green-100 text-green-800 border border-green-300 font-black text-[10px]">
                          FREE
                        </span>
                      ) : (
                        <>
                          <span className="font-extrabold text-xs text-[#0F2A4A]">
                            {formatPrice(lot.hourlyRate)}
                          </span>
                          <span className="text-[10px] text-slate-400 font-normal"> /hr</span>
                        </>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
};
