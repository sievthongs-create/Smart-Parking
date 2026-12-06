import React from 'react';
import { ParkingLot } from '../../types';
import { useParking } from '../../context/ParkingContext';
import {
  MapPin,
  Clock,
  Zap,
  ShieldCheck,
  Navigation,
  CalendarCheck,
  Eye,
  Crown
} from 'lucide-react';
import { Badge } from '../ui/Badge';
import { Button } from '../ui/Button';

interface ParkingFacilityCardProps {
  lot: ParkingLot;
  distanceKm?: number;
  isSelected?: boolean;
  onViewDetails: (lot: ParkingLot) => void;
  onGetDirections: (lot: ParkingLot) => void;
  onReserve?: (lot: ParkingLot) => void;
  compact?: boolean;
}

export const ParkingFacilityCard: React.FC<ParkingFacilityCardProps> = ({
  lot,
  distanceKm,
  isSelected = false,
  onViewDetails,
  onGetDirections,
  onReserve,
  compact = false
}) => {
  const { lang, currency, premierSubscription } = useParking();
  const isPremier = premierSubscription?.status === 'active';

  const isFull = lot.availableSpaces <= 0;
  const isLimited = lot.availableSpaces > 0 && lot.availableSpaces < Math.max(1, lot.totalSpaces * 0.25);
  const isFreeLot = lot.isFreeParking || lot.hourlyRate === 0;
  const occupiedSpaces = Math.max(0, lot.totalSpaces - lot.availableSpaces);

  const formatRate = (usd: number) => {
    if (isFreeLot || usd === 0) {
      return lang === 'kh' ? 'ឥតគិតថ្លៃ' : 'FREE';
    }
    if (currency === 'KHR') {
      const khrRate = lot.hourlyRateKhr || Math.round(usd * 4000);
      return `${khrRate.toLocaleString()} ៛`;
    }
    return `$${usd.toFixed(2)}`;
  };

  const displayName = lang === 'kh' && lot.nameKh ? lot.nameKh : lot.name;
  const displayAddress = lang === 'kh' && lot.addressKh ? lot.addressKh : lot.address;

  return (
    <article
      className={`bg-white rounded-2xl border transition-all duration-200 flex flex-col justify-between overflow-hidden group ${
        isSelected
          ? 'border-[#0284C7] ring-2 ring-sky-500/20 shadow-sm'
          : 'border-slate-200/90 hover:border-slate-300 hover:shadow-sm shadow-2xs'
      }`}
    >
      <div>
        {/* Card Media Header */}
        <div className={`relative ${compact ? 'h-32' : 'h-40'} bg-slate-100 overflow-hidden`}>
          <img
            src={lot.imageUrl}
            alt={displayName}
            className="w-full h-full object-cover group-hover:scale-102 transition duration-500"
            onError={(e) => {
              (e.currentTarget as HTMLImageElement).src =
                '/assets/images/modern_parking_facility_1793253326759.jpg';
            }}
          />

          {/* Google Maps Parking Area Tag */}
          <div className="absolute bottom-2.5 left-2.5 bg-slate-950/85 backdrop-blur-md text-white px-2 py-0.5 rounded-md text-[10px] font-bold flex items-center gap-1.5 shadow-xs border border-white/20">
            <span className="w-1.5 h-1.5 rounded-full bg-blue-400 animate-pulse" />
            <span>Google Maps</span>
          </div>

          {/* Availability Status Badge (Green=Available, Orange=Reserved/Limited, Red=Occupied) */}
          <div className="absolute top-2.5 left-2.5 flex items-center gap-1.5">
            <span
              className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-bold shadow-xs backdrop-blur-md ${
                isFull
                  ? 'bg-[#DC2626]/95 text-white'
                  : isLimited
                  ? 'bg-[#F97316]/95 text-white'
                  : 'bg-[#16A34A]/95 text-white'
              }`}
            >
              <span className="w-1.5 h-1.5 rounded-full bg-white animate-pulse" />
              <span>
                {isFull
                  ? (lang === 'kh' ? 'ពេញ' : 'Occupied')
                  : isLimited
                  ? (lang === 'kh' ? `នៅសល់ ${lot.availableSpaces}` : `${lot.availableSpaces} Left`)
                  : (lang === 'kh' ? `ទំនេរ ${lot.availableSpaces}` : `${lot.availableSpaces} Available`)}
              </span>
            </span>
            {isFreeLot && (
              <span className="px-2 py-1 rounded-lg bg-[#0F2A4A]/95 text-white text-[10px] font-black uppercase shadow-xs">
                FREE
              </span>
            )}
          </div>

          {/* Distance Indicator */}
          {typeof distanceKm === 'number' && (
            <div className="absolute top-2.5 right-2.5 bg-slate-900/85 backdrop-blur-md text-white px-2.5 py-1 rounded-lg text-xs font-mono font-bold shadow-xs">
              {distanceKm < 1 ? `${Math.round(distanceKm * 1000)} m` : `${distanceKm.toFixed(1)} km`}
            </div>
          )}

          {/* Pricing Banner Overlay */}
          <div className={`absolute bottom-2.5 right-2.5 backdrop-blur-md px-2.5 py-1 rounded-lg text-xs font-mono font-black shadow-xs border ${isFreeLot ? 'bg-green-50/95 text-green-800 border-green-300' : 'bg-white/95 text-slate-900 border-slate-200/80'}`}>
            {isFreeLot ? (
              <span className="text-green-700">FREE · $0.00</span>
            ) : isPremier ? (
              <span className="flex items-center gap-1 text-[#0F2A4A]">
                <Crown className="w-3 h-3 text-amber-500 fill-amber-400" />
                <span>{formatRate(lot.hourlyRate * 0.85)}</span>
                <span className="line-through text-slate-400 text-[10px]">{formatRate(lot.hourlyRate)}</span>
                <span className="text-[10px] font-sans font-medium text-slate-500">
                  {lang === 'kh' ? '/ម៉ោង' : '/hr'}
                </span>
              </span>
            ) : (
              <>
                <span className="text-[#0F2A4A]">{formatRate(lot.hourlyRate)}</span>
                <span className="text-[10px] font-sans font-medium text-slate-500 ml-0.5">
                  {lang === 'kh' ? '/ម៉ោង' : '/hr'}
                </span>
              </>
            )}
          </div>
        </div>

        {/* Card Content Details */}
        <div className="p-4 space-y-2.5">
          {/* Title & Category */}
          <div>
            <div className="flex items-center gap-2 text-[11px] font-bold text-[#0284C7] uppercase tracking-wide">
              <span>{lot.category || 'Facility'}</span>
              {lot.isPromoted && (
                <span className="text-[9px] font-black uppercase tracking-wider text-amber-900 bg-amber-100 border border-amber-300 px-1.5 py-0.2 rounded-md">
                  {lang === 'kh' ? 'ដៃគូ' : 'Featured'}
                </span>
              )}
              <span className="text-slate-300">·</span>
              <span className="text-slate-500 font-medium normal-case">{lot.district || 'Phnom Penh'}</span>
            </div>
            <h3 className="font-extrabold text-base text-slate-900 group-hover:text-[#0F2A4A] transition leading-snug line-clamp-1 mt-0.5">
              {displayName}
            </h3>
            <p className="text-xs text-slate-500 mt-1 flex items-start gap-1 line-clamp-1">
              <MapPin className="w-3.5 h-3.5 text-slate-400 shrink-0 mt-0.5" />
              <span>{displayAddress}</span>
            </p>
          </div>

          {/* Capacity Metrics Row */}
          <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-100 flex items-center justify-between text-xs font-mono">
            <div>
              <span className="text-[10px] font-sans font-bold text-slate-400 uppercase tracking-wider block">
                {lang === 'kh' ? 'កន្លែងសរុប' : 'Total Bays'}
              </span>
              <span className="font-bold text-slate-800">{lot.totalSpaces} {lang === 'kh' ? 'កន្លែង' : 'spaces'}</span>
            </div>
            <div className="text-right">
              <span className="text-[10px] font-sans font-bold text-slate-400 uppercase tracking-wider block">
                {lang === 'kh' ? 'បានចត' : 'Occupied'}
              </span>
              <span className="font-bold text-slate-600">{occupiedSpaces} {lang === 'kh' ? 'កន្លែង' : 'bays'}</span>
            </div>
          </div>

          {/* Hours & Features Status */}
          <div className="flex items-center justify-between text-xs text-slate-500 pt-0.5">
            <span className="flex items-center gap-1.5 truncate max-w-[200px]">
              <Clock className="w-3.5 h-3.5 text-slate-400 shrink-0" />
              <span className="truncate text-[11px]">{lot.operatingHours || '24/7 Access'}</span>
            </span>

            <div className="flex items-center gap-2 shrink-0">
              {lot.features.includes('ev_charging') && (
                <span className="flex items-center gap-0.5 text-amber-700 text-[11px] font-bold" title="EV Fast Charging Available">
                  <Zap className="w-3.5 h-3.5 text-amber-500" />
                  <span>EV</span>
                </span>
              )}
              {lot.features.includes('covered') && (
                <span className="flex items-center gap-0.5 text-[#0F2A4A] text-[11px] font-bold" title="Covered Garage">
                  <ShieldCheck className="w-3.5 h-3.5 text-[#0284C7]" />
                  <span>{lang === 'kh' ? 'មានដំបូល' : 'Covered'}</span>
                </span>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Action Buttons Footer */}
      <div className="p-4 pt-0 border-t border-slate-100 mt-2 flex items-center gap-2">
        <button
          type="button"
          onClick={() => onViewDetails(lot)}
          className="flex-1 py-2 px-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-bold transition flex items-center justify-center gap-1 cursor-pointer min-h-[44px]"
          title="View lot layout and individual parking spots"
        >
          <Eye className="w-3.5 h-3.5 text-slate-600" />
          <span>{lang === 'kh' ? 'ព័ត៌មាន' : 'Details'}</span>
        </button>

        <button
          type="button"
          onClick={() => onGetDirections(lot)}
          className="flex-1 py-2 px-2.5 rounded-xl border border-sky-200 bg-sky-50 hover:bg-sky-100 text-[#0F2A4A] text-xs font-bold transition flex items-center justify-center gap-1 cursor-pointer min-h-[44px]"
          title="Get directions"
        >
          <Navigation className="w-3.5 h-3.5 text-[#0284C7]" />
          <span>{lang === 'kh' ? 'នាំផ្លូវ' : 'Directions'}</span>
        </button>

        <button
          type="button"
          onClick={() => (onReserve ? onReserve(lot) : onViewDetails(lot))}
          className="flex-1 py-2 px-2.5 rounded-xl bg-[#16A34A] hover:bg-[#15803D] text-white text-xs font-bold transition flex items-center justify-center gap-1 cursor-pointer shadow-xs min-h-[44px]"
          title="Select or reserve a spot at this facility"
        >
          <CalendarCheck className="w-3.5 h-3.5 text-emerald-100" />
          <span>{isFreeLot ? (lang === 'kh' ? 'ជ្រើសរើសឥតគិតថ្លៃ' : 'Select Free') : (lang === 'kh' ? 'កក់កន្លែង' : 'Reserve')}</span>
        </button>
      </div>
    </article>
  );
};
