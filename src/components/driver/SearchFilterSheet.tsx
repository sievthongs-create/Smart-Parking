import React, { useState } from 'react';
import { X, SlidersHorizontal, ArrowUpDown, Check, RotateCcw, Building2 } from 'lucide-react';

export interface FilterOptions {
  sortBy: 'distance' | 'slots' | 'price';
  maxDistance: number; // in km (e.g. 0.5 to 25)
  valetParkingOnly: boolean;
  evChargingOnly: boolean;
  coveredOnly: boolean;
  freeOnly?: boolean;
  accessibleOnly?: boolean;
}

interface SearchFilterSheetProps {
  isOpen: boolean;
  onClose: () => void;
  filters: FilterOptions;
  onApplyFilters: (newFilters: FilterOptions) => void;
  onResetFilters: () => void;
  category?: string;
  onSelectCategory?: (category: string) => void;
}

const CATEGORIES = [
  { id: 'all', label: 'All Places' },
  { id: 'mall', label: 'Shopping Malls' },
  { id: 'office', label: 'Commercial Towers' },
  { id: 'hospital', label: 'Hospitals' },
  { id: 'university', label: 'Campuses' },
  { id: 'stadium', label: 'Stadiums' },
];

export const SearchFilterSheet: React.FC<SearchFilterSheetProps> = ({
  isOpen,
  onClose,
  filters,
  onApplyFilters,
  onResetFilters,
  category = 'all',
  onSelectCategory
}) => {
  const [localFilters, setLocalFilters] = useState<FilterOptions>(filters);
  const [localCategory, setLocalCategory] = useState<string>(category);

  if (!isOpen) return null;

  const handleApply = () => {
    onApplyFilters(localFilters);
    if (onSelectCategory) {
      onSelectCategory(localCategory);
    }
    onClose();
  };

  const handleReset = () => {
    const defaultF: FilterOptions = {
      sortBy: 'distance',
      maxDistance: 15,
      valetParkingOnly: false,
      evChargingOnly: false,
      coveredOnly: false,
      freeOnly: false,
      accessibleOnly: false
    };
    setLocalFilters(defaultF);
    setLocalCategory('all');
    if (onSelectCategory) {
      onSelectCategory('all');
    }
    onResetFilters();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/60 backdrop-blur-xs">
      <div className="w-full max-w-[420px] max-h-[85vh] overflow-y-auto bg-white rounded-t-3xl sm:rounded-3xl shadow-2xl p-5 sm:p-6 space-y-4 select-none animate-in slide-in-from-bottom duration-200">
        {/* Sheet Grab Handle */}
        <div className="w-10 h-1.5 bg-slate-300 rounded-full mx-auto -mt-1 mb-2 sm:hidden"></div>

        {/* Header */}
        <div className="flex items-center justify-between border-b border-slate-100 pb-3">
          <div className="flex items-center gap-2">
            <SlidersHorizontal className="w-4 h-4 text-[#0284C7]" />
            <h3 className="text-base font-black text-slate-900">Search & Parking Filters</h3>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-full text-slate-400 hover:text-slate-600 hover:bg-slate-100 transition cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* 1. Category Filter Selection */}
        <div className="space-y-2">
          <label className="text-xs font-bold text-slate-800 block">Facility Category</label>
          <div className="grid grid-cols-3 gap-1.5">
            {CATEGORIES.map((cat) => {
              const isSelected = localCategory === cat.id;
              return (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => setLocalCategory(cat.id)}
                  className={`py-2 px-2 rounded-xl text-xs font-bold transition text-center cursor-pointer border ${
                      isSelected
                      ? 'bg-[#0F2A4A] text-white border-[#0F2A4A] shadow-xs'
                      : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                  }`}
                >
                  <span className="truncate block">{cat.label}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* 2. Sort By */}
        <div className="space-y-2 pt-1">
          <label className="text-xs font-bold text-slate-800 block">Sort by</label>
          <div className="grid grid-cols-3 gap-1.5">
            {[
              { id: 'distance' as const, label: 'Distance' },
              { id: 'slots' as const, label: 'Slots Available' },
              { id: 'price' as const, label: 'Lowest Price' },
            ].map((option) => {
              const isSelected = localFilters.sortBy === option.id;
              return (
                <button
                  key={option.id}
                  type="button"
                  onClick={() => setLocalFilters((prev) => ({ ...prev, sortBy: option.id }))}
                  className={`py-2 px-2 rounded-xl text-xs font-bold transition text-center cursor-pointer border ${
                    isSelected
                      ? 'bg-[#0F2A4A] text-white border-[#0F2A4A] shadow-xs'
                      : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                  }`}
                >
                  {option.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* 3. Distance Range Slider */}
        <div className="space-y-2 pt-1">
          <div className="flex items-center justify-between">
            <label className="text-xs font-bold text-slate-800">Max Distance</label>
            <span className="text-xs font-bold text-[#0F2A4A] bg-sky-50 px-2.5 py-0.5 rounded-full border border-sky-200">
              Up to {localFilters.maxDistance} km
            </span>
          </div>

          <input
            type="range"
            min="1"
            max="25"
            step="1"
            value={localFilters.maxDistance}
            onChange={(e) =>
              setLocalFilters((prev) => ({ ...prev, maxDistance: parseInt(e.target.value) }))
            }
            className="w-full accent-[#0284C7] cursor-pointer"
          />
          <div className="flex justify-between text-[10px] text-slate-400 font-medium">
            <span>1 km</span>
            <span>12 km</span>
            <span>25 km</span>
          </div>
        </div>

        {/* 4. Amenities, Free & Accessible Parking Toggles */}
        <div className="space-y-2 pt-1">
          {/* Free Public Parking Toggle */}
          <div className="flex items-center justify-between p-2.5 rounded-xl bg-green-50/70 border border-green-200">
            <div>
              <p className="text-xs font-bold text-green-950">Free Public Parking ($0.00)</p>
              <p className="text-[10px] text-green-700">Show only free municipal &amp; community lots</p>
            </div>
            <button
              type="button"
              onClick={() =>
                setLocalFilters((prev) => ({ ...prev, freeOnly: !prev.freeOnly }))
              }
              className={`w-11 h-6 rounded-full transition-colors relative cursor-pointer p-0.5 ${
                localFilters.freeOnly ? 'bg-[#16A34A]' : 'bg-slate-300'
              }`}
            >
              <div
                className={`w-5 h-5 rounded-full bg-white transition-transform ${
                  localFilters.freeOnly ? 'translate-x-5' : 'translate-x-0'
                }`}
              />
            </button>
          </div>

          {/* Accessible / Step-Free Toggle */}
          <div className="flex items-center justify-between p-2.5 rounded-xl bg-sky-50/70 border border-sky-200">
            <div>
              <p className="text-xs font-bold text-[#0F2A4A]">♿ Accessible / Step-Free</p>
              <p className="text-[10px] text-slate-600">Prioritize step-free entrances &amp; wide bays</p>
            </div>
            <button
              type="button"
              onClick={() =>
                setLocalFilters((prev) => ({ ...prev, accessibleOnly: !prev.accessibleOnly }))
              }
              className={`w-11 h-6 rounded-full transition-colors relative cursor-pointer p-0.5 ${
                localFilters.accessibleOnly ? 'bg-[#0284C7]' : 'bg-slate-300'
              }`}
            >
              <div
                className={`w-5 h-5 rounded-full bg-white transition-transform ${
                  localFilters.accessibleOnly ? 'translate-x-5' : 'translate-x-0'
                }`}
              />
            </button>
          </div>

          {/* Valet Parking Toggle */}
          <div className="flex items-center justify-between p-2.5 rounded-xl bg-slate-50 border border-slate-200">
            <div>
              <p className="text-xs font-bold text-slate-900">Valet Parking</p>
              <p className="text-[10px] text-slate-500">Concierge vehicle drop-off service</p>
            </div>
            <button
              type="button"
              onClick={() =>
                setLocalFilters((prev) => ({ ...prev, valetParkingOnly: !prev.valetParkingOnly }))
              }
              className={`w-11 h-6 rounded-full transition-colors relative cursor-pointer p-0.5 ${
                localFilters.valetParkingOnly ? 'bg-[#0F2A4A]' : 'bg-slate-300'
              }`}
            >
              <div
                className={`w-5 h-5 rounded-full bg-white transition-transform ${
                  localFilters.valetParkingOnly ? 'translate-x-5' : 'translate-x-0'
                }`}
              />
            </button>
          </div>

          {/* EV Charging Toggle */}
          <div className="flex items-center justify-between p-2.5 rounded-xl bg-slate-50 border border-slate-200">
            <div>
              <p className="text-xs font-bold text-slate-900">EV Supercharger</p>
              <p className="text-[10px] text-slate-500">Dedicated electric charging bays</p>
            </div>
            <button
              type="button"
              onClick={() =>
                setLocalFilters((prev) => ({ ...prev, evChargingOnly: !prev.evChargingOnly }))
              }
              className={`w-11 h-6 rounded-full transition-colors relative cursor-pointer p-0.5 ${
                localFilters.evChargingOnly ? 'bg-[#0F2A4A]' : 'bg-slate-300'
              }`}
            >
              <div
                className={`w-5 h-5 rounded-full bg-white transition-transform ${
                  localFilters.evChargingOnly ? 'translate-x-5' : 'translate-x-0'
                }`}
              />
            </button>
          </div>

          {/* Covered Parking Toggle */}
          <div className="flex items-center justify-between p-2.5 rounded-xl bg-slate-50 border border-slate-200">
            <div>
              <p className="text-xs font-bold text-slate-900">Covered Parking</p>
              <p className="text-[10px] text-slate-500">Underground or multi-story roof</p>
            </div>
            <button
              type="button"
              onClick={() =>
                setLocalFilters((prev) => ({ ...prev, coveredOnly: !prev.coveredOnly }))
              }
              className={`w-11 h-6 rounded-full transition-colors relative cursor-pointer p-0.5 ${
                localFilters.coveredOnly ? 'bg-[#0F2A4A]' : 'bg-slate-300'
              }`}
            >
              <div
                className={`w-5 h-5 rounded-full bg-white transition-transform ${
                  localFilters.coveredOnly ? 'translate-x-5' : 'translate-x-0'
                }`}
              />
            </button>
          </div>
        </div>

        {/* Action Buttons */}
        <div className="grid grid-cols-2 gap-3 pt-2">
          <button
            type="button"
            onClick={handleReset}
            className="py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs flex items-center justify-center gap-1.5 transition cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Reset</span>
          </button>

          <button
            type="button"
            onClick={handleApply}
            className="py-2.5 rounded-xl bg-[#0F2A4A] hover:bg-[#173A63] text-white font-bold text-xs shadow-md transition cursor-pointer"
          >
            Apply Filters
          </button>
        </div>
      </div>
    </div>
  );
};
