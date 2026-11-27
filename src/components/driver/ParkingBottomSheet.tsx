import React, { useState } from 'react';
import { ParkingLot } from '../../types';
import { useParking } from '../../context/ParkingContext';
import { calculateDistanceMeters } from '../../data/landmarksData';
import {
  Navigation,
  MapPin,
  Clock,
  Shield,
  ChevronDown,
  ChevronUp,
  ArrowLeft,
  X,
  Zap,
  Car,
  Camera,
  ExternalLink,
  CheckCircle2
} from 'lucide-react';

interface ParkingBottomSheetProps {
  lot: ParkingLot;
  onViewSpaces: () => void;
  onNavigate: () => void;
  onClose: () => void;
  onOpenStreetView?: () => void;
}

export const ParkingBottomSheet: React.FC<ParkingBottomSheetProps> = ({
  lot,
  onViewSpaces,
  onNavigate,
  onClose,
  onOpenStreetView
}) => {
  const { lang, currency, t, userLocation } = useParking();
  const [isExpanded, setIsExpanded] = useState<boolean>(false);

  const isFull = lot.availableSpaces <= 0;
  const isLimited = lot.availableSpaces > 0 && lot.availableSpaces < Math.max(1, lot.totalSpaces * 0.25);
  
  const distMeters = calculateDistanceMeters(userLocation.lat, userLocation.lng, lot.lat, lot.lng);
  const distance = distMeters < 1000 ? `${distMeters} m` : `${(distMeters / 1000).toFixed(1)} km`;

  const formatPrice = (usdRate: number) => {
    if (currency === 'KHR') {
      const khrRate = lot.hourlyRateKhr || Math.round(usdRate * 4000);
      return `${khrRate.toLocaleString()} ៛`;
    }
    return `$${usdRate.toFixed(2)}`;
  };

  const statusColor = isFull 
    ? 'text-rose-600 dark:text-rose-400 bg-rose-50 border-rose-200' 
    : isLimited 
    ? 'text-amber-700 bg-amber-50 border-amber-200' 
    : 'text-[#0D6B4E] bg-emerald-50 border-emerald-200';

  const statusDot = isFull ? 'bg-rose-500' : isLimited ? 'bg-amber-500' : 'bg-[#0D6B4E]';

  const statusText = isFull
    ? (t.full || 'Full (0 Spaces)')
    : isLimited
    ? `${lot.availableSpaces} spaces left (Limited)`
    : `${lot.availableSpaces} spaces available`;

  return (
    <div 
      className="absolute inset-x-3 sm:inset-x-auto sm:left-4 sm:w-[410px] bottom-[72px] sm:bottom-4 z-30 transition-all duration-200 ease-out select-none animate-in slide-in-from-bottom-2 pointer-events-auto"
    >
      <div className="bg-white/98 backdrop-blur-md rounded-2xl shadow-xl border border-slate-200/90 overflow-hidden text-slate-800 max-h-[calc(100vh-160px)] flex flex-col">
        
        {/* Top Header: Obvious "Back to all parking" action */}
        <div className="px-3.5 pt-2.5 pb-1 flex items-center justify-between border-b border-slate-100 shrink-0">
          <button
            type="button"
            onClick={onClose}
            className="inline-flex items-center gap-1.5 py-1 px-2 -ml-1 text-xs font-bold text-slate-600 hover:text-slate-900 rounded-lg hover:bg-slate-100 transition cursor-pointer"
            aria-label="Back to all parking locations"
          >
            <ArrowLeft className="w-3.5 h-3.5 text-[#0D6B4E]" />
            <span>{lang === 'kh' ? 'ត្រឡប់ទៅចំណតទាំងអស់' : 'Back to all parking'}</span>
          </button>

          <button
            type="button"
            onClick={onClose}
            className="p-1 text-slate-400 hover:text-slate-700 rounded-md hover:bg-slate-100 transition cursor-pointer"
            aria-label="Close sheet"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Core Summary Card */}
        <div className="p-3.5 overflow-y-auto">
          {/* Title & Category */}
          <div className="flex items-start justify-between gap-2">
            <div className="min-w-0 flex-1">
              <h2 className="text-sm sm:text-base font-extrabold text-slate-900 leading-snug truncate">
                {lang === 'kh' && lot.nameKh ? lot.nameKh : lot.name}
              </h2>
              {lang === 'kh' && lot.name && lot.nameKh && (
                <p className="text-[11px] text-slate-500 truncate">{lot.name}</p>
              )}
              <div className="mt-1 flex items-center gap-2 text-[11px] text-slate-500">
                <span className="flex items-center gap-0.5 font-medium">
                  <MapPin className="w-3 h-3 text-slate-400" />
                  {distance}
                </span>
                <span aria-hidden="true" className="text-slate-300">·</span>
                <span className="truncate">{lot.district}, Phnom Penh</span>
              </div>
            </div>

            {/* Price Pill */}
            <div className="text-right shrink-0 bg-slate-50 px-2.5 py-1 rounded-xl border border-slate-200/80">
              <span className="text-xs font-extrabold font-mono text-slate-900 block leading-tight">
                {formatPrice(lot.hourlyRate)}
              </span>
              <span className="text-[9px] text-slate-400 uppercase tracking-wider block font-sans">
                per hour
              </span>
            </div>
          </div>

          {/* Availability Status Badge */}
          <div className="mt-2.5 flex items-center justify-between">
            <div className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg border text-xs font-bold ${statusColor}`}>
              <span className={`w-2 h-2 rounded-full ${statusDot} shrink-0`} />
              <span>{statusText}</span>
            </div>

            {/* Expand / Collapse toggle */}
            <button
              type="button"
              onClick={() => setIsExpanded(!isExpanded)}
              className="text-[11px] font-bold text-slate-500 hover:text-slate-800 flex items-center gap-0.5 cursor-pointer py-1"
            >
              <span>{isExpanded ? 'Less' : 'Details & rules'}</span>
              {isExpanded ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
            </button>
          </div>

          {/* Expanded Drawer: Amenities, Operating Rules, Gate Inspector */}
          {isExpanded && (
            <div className="mt-3 pt-3 border-t border-slate-100 space-y-2.5 text-xs text-slate-700 animate-in fade-in duration-150">
              {/* Address */}
              <div className="text-[11px] text-slate-600 bg-slate-50 p-2 rounded-lg border border-slate-100">
                <span className="font-semibold text-slate-800 block mb-0.5">Address:</span>
                {lot.address}
              </div>

              {/* Operating hours & security */}
              <div className="grid grid-cols-2 gap-2 text-[11px]">
                <div className="flex items-center gap-1.5 bg-slate-50 p-2 rounded-lg border border-slate-100">
                  <Clock className="w-3.5 h-3.5 text-slate-500 shrink-0" />
                  <div>
                    <span className="text-[9px] text-slate-400 block uppercase">Hours</span>
                    <span className="font-bold text-slate-800">{lot.operatingHours || '24/7 Access'}</span>
                  </div>
                </div>
                <div className="flex items-center gap-1.5 bg-slate-50 p-2 rounded-lg border border-slate-100">
                  <Shield className="w-3.5 h-3.5 text-[#0D6B4E] shrink-0" />
                  <div>
                    <span className="text-[9px] text-slate-400 block uppercase">Security</span>
                    <span className="font-bold text-slate-800">CCTV &amp; LPR</span>
                  </div>
                </div>
              </div>

              {/* Amenities */}
              <div className="flex flex-wrap gap-1 pt-0.5">
                {lot.features.map((feat) => (
                  <span
                    key={feat}
                    className="text-[10px] font-medium px-2 py-0.5 rounded-md bg-emerald-50 text-emerald-800 border border-emerald-200 capitalize"
                  >
                    ✓ {feat.replace('_', ' ')}
                  </span>
                ))}
              </div>

              {/* 360 Gate Inspector Button if available */}
              {onOpenStreetView && (
                <button
                  type="button"
                  onClick={onOpenStreetView}
                  className="w-full py-1.5 px-2 bg-amber-50 hover:bg-amber-100 text-amber-900 border border-amber-200 rounded-lg text-xs font-bold flex items-center justify-center gap-1.5 transition cursor-pointer"
                >
                  <Camera className="w-3.5 h-3.5 text-amber-700" />
                  <span>View 360° Entrance Gate</span>
                </button>
              )}
            </div>
          )}

          {/* Primary Action Buttons Bar */}
          <div className="mt-3.5 grid grid-cols-2 gap-2">
            {/* Secondary: Directions Button */}
            <button
              type="button"
              onClick={onNavigate}
              className="h-11 min-h-[44px] px-3 rounded-xl bg-slate-100 hover:bg-slate-200 active:bg-slate-300 text-slate-800 font-bold text-xs flex items-center justify-center gap-1.5 transition cursor-pointer border border-slate-200"
              title="Calculate route alternatives"
            >
              <Navigation className="w-4 h-4 text-[#0D6B4E] shrink-0" />
              <span>{lang === 'kh' ? 'ទិសដៅ' : 'Directions'}</span>
            </button>

            {/* Primary: Reserve Button */}
            <button
              type="button"
              disabled={isFull}
              onClick={onViewSpaces}
              className={`h-11 min-h-[44px] px-3 rounded-xl font-bold text-xs flex items-center justify-center gap-1.5 shadow-xs transition cursor-pointer ${
                isFull
                  ? 'bg-slate-200 text-slate-400 cursor-not-allowed border border-slate-300'
                  : 'bg-[#0D6B4E] hover:bg-[#0A5C43] active:bg-[#084834] text-white shadow-emerald-950/20'
              }`}
            >
              <span>{isFull ? 'Fully Booked' : (lang === 'kh' ? 'កក់កន្លែងឥឡូវ' : 'Reserve Space')}</span>
            </button>
          </div>

        </div>

      </div>
    </div>
  );
};
