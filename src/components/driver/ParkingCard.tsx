import React, { useState } from 'react';
import { ParkingLot } from '../../types';
import { useParking } from '../../context/ParkingContext';
import { calculateDistanceMeters } from '../../data/landmarksData';
import {
  Navigation,
  MapPin,
  Zap,
  ChevronRight,
  Camera,
  X,
  Clock,
  Crown,
  Heart
} from 'lucide-react';

interface ParkingCardProps {
  lot: ParkingLot;
  onViewSpaces: () => void;
  onNavigate: () => void;
  onClose: () => void;
  onOpenStreetView?: () => void;
}

export const ParkingCard: React.FC<ParkingCardProps> = ({
  lot,
  onViewSpaces,
  onNavigate,
  onClose,
  onOpenStreetView
}) => {
  const {
    lang,
    currency,
    t,
    userLocation,
    premierSubscription,
    favoriteLotIds,
    toggleFavoriteLot,
    setDriverTab
  } = useParking();
  const [favoritePrompt, setFavoritePrompt] = useState<string | null>(null);

  const isPremier = premierSubscription?.status === 'active';
  const isFav = favoriteLotIds.includes(lot.id);

  const handleToggleFav = (e: React.MouseEvent) => {
    e.stopPropagation();
    const res = toggleFavoriteLot(lot.id);
    if (!res.success && res.limitReached) {
      setFavoritePrompt(res.message);
    } else {
      setFavoritePrompt(null);
    }
  };

  const isFull = lot.availableSpaces <= 0;
  const isLimited = lot.availableSpaces > 0 && lot.availableSpaces < Math.max(1, lot.totalSpaces * 0.25);
  const isFreeLot = lot.isFreeParking || lot.hourlyRate === 0;
  const distMeters = calculateDistanceMeters(userLocation.lat, userLocation.lng, lot.lat, lot.lng);
  const distance = distMeters < 1000 ? `${distMeters} m` : `${(distMeters / 1000).toFixed(1)} km`;

  const formatPrice = (usdRate: number) => {
    if (isFreeLot || usdRate === 0) {
      return lang === 'kh' ? 'ឥតគិតថ្លៃ' : 'FREE';
    }
    if (currency === 'KHR') {
      const khrRate = lot.hourlyRateKhr || Math.round(usdRate * 4000);
      return `${khrRate.toLocaleString()} ៛`;
    }
    return `$${usdRate.toFixed(2)}`;
  };

  return (
    <div className="absolute inset-x-3 bottom-20 sm:bottom-6 sm:left-6 sm:w-[420px] z-30 animate-in slide-in-from-bottom duration-200">
      <div className="bg-white rounded-3xl p-4 sm:p-5 shadow-xl border border-slate-200/90 relative overflow-hidden backdrop-blur-md">
        {/* Top subtle close button */}
        <button
          onClick={onClose}
          className="absolute top-3.5 right-3.5 w-7 h-7 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-500 hover:text-slate-900 flex items-center justify-center transition cursor-pointer"
          aria-label="Close details"
        >
          <X className="w-4 h-4" />
        </button>

        <div
          onClick={onViewSpaces}
          className="flex gap-3.5 items-center cursor-pointer group"
          title="Click to view parking details and available spaces"
        >
          {/* Photo thumbnail with Google Maps parking area imagery */}
          <div className="relative w-22 h-22 sm:w-24 sm:h-24 rounded-2xl overflow-hidden shrink-0 shadow-2xs border border-slate-200 bg-slate-900">
            <img
              src={lot.imageUrl}
              alt={lot.name}
              referrerPolicy="no-referrer"
              className="w-full h-full object-cover group-hover:scale-105 transition duration-300"
              onError={(e) => {
                (e.target as HTMLImageElement).src = '/assets/images/modern_parking_facility_1793253326759.jpg';
              }}
            />
            <div className="absolute top-1.5 right-1.5 bg-slate-950/85 backdrop-blur-xs text-[8px] font-black text-white px-1.5 py-0.5 rounded-full flex items-center gap-1 shadow-2xs border border-white/20">
              <span className="w-1.5 h-1.5 rounded-full bg-blue-400 animate-pulse" />
              <span>Maps</span>
            </div>
            {lot.features.includes('ev_charging') && (
              <div className="absolute top-1.5 left-1.5 bg-amber-500 text-slate-950 p-1 rounded-lg shadow-2xs">
                <Zap className="w-3 h-3" />
              </div>
            )}
            {onOpenStreetView && (
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  onOpenStreetView();
                }}
                className="absolute bottom-1.5 right-1.5 bg-slate-950/80 hover:bg-slate-950 text-white px-1.5 py-0.5 rounded-full text-[9px] font-bold flex items-center gap-1 shadow-2xs cursor-pointer"
                title="Google Street View · Entrance"
              >
                <Camera className="w-2.5 h-2.5 text-emerald-300" />
                <span>360°</span>
              </button>
            )}
          </div>

          {/* Details */}
          <div className="flex-1 min-w-0 pr-4 space-y-1">
            <div className="flex items-center gap-2">
              <span className="px-2 py-0.5 rounded-md bg-sky-50 text-[#0F2A4A] border border-sky-200/80 text-[10px] font-bold tracking-wide capitalize">
                {lot.category}
              </span>
              {isFreeLot && (
                <span className="px-1.5 py-0.2 rounded-md bg-green-100 text-green-800 border border-green-300 text-[9px] font-black uppercase">
                  FREE
                </span>
              )}
              {lot.isPromoted && (
                <span className="text-[9px] font-black uppercase tracking-wider text-amber-900 bg-amber-100 border border-amber-300 px-1.5 py-0.2 rounded-md">
                  {lang === 'kh' ? 'ដៃគូ' : 'Featured'}
                </span>
              )}
              <span className="flex items-center gap-1 text-[11px] text-slate-500 font-medium">
                <MapPin className="w-3 h-3 text-slate-400" />
                {distance}
              </span>
            </div>

            <h3 className="font-extrabold text-slate-900 text-sm sm:text-base leading-snug truncate group-hover:text-[#0F2A4A] transition">
              {lang === 'kh' ? lot.nameKh : lot.name}
            </h3>

            <p className="text-[11px] text-slate-500 truncate">
              {lang === 'kh' ? lot.addressKh : lot.address}
            </p>

            {/* Price & availability */}
            <div className="flex items-center justify-between pt-0.5">
              <div className="flex items-center gap-1.5">
                <span
                  className={`w-2 h-2 rounded-full ${
                    isFull ? 'bg-[#DC2626]' : isLimited ? 'bg-[#F97316]' : 'bg-[#16A34A]'
                  }`}
                />
                <span
                  className={`text-xs font-bold tabular-nums ${
                    isFull ? 'text-red-600' : isLimited ? 'text-orange-700' : 'text-green-700'
                  }`}
                >
                  {isFull
                    ? (t.full || 'Occupied')
                    : `${lot.availableSpaces} ${t.openBaysCount || 'spaces'}`}
                </span>
                <span className="text-[11px] text-slate-400 tabular-nums">
                  {lang === 'kh' ? 'ទំនេរ' : 'open'}
                </span>
              </div>

              {isFreeLot ? (
                <div className="text-xs font-black text-green-700 font-mono">
                  FREE ($0.00)
                </div>
              ) : isPremier ? (
                <div className="flex items-center gap-1">
                  <div className="text-xs font-black text-[#0F2A4A] font-mono tabular-nums">
                    {formatPrice(lot.hourlyRate * 0.85)}
                    <span className="text-[10px] font-normal text-sky-700 font-sans ml-0.5">{t.perHour || '/hr'}</span>
                  </div>
                  <span className="text-[9px] font-black text-amber-800 bg-amber-100 px-1 py-0.5 rounded-sm">15% VIP</span>
                </div>
              ) : (
                <div className="text-xs font-bold text-slate-900 font-mono tabular-nums">
                  {formatPrice(lot.hourlyRate)}
                  <span className="text-[10px] font-normal text-slate-500 font-sans ml-0.5">{t.perHour || '/hr'}</span>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Action Buttons */}
        <div className="flex items-center gap-2 mt-3.5 pt-3 border-t border-slate-100">
          <button
            type="button"
            onClick={handleToggleFav}
            className={`p-2.5 rounded-xl border transition cursor-pointer flex items-center justify-center shrink-0 min-h-[44px] min-w-[44px] ${
              isFav
                ? 'bg-rose-50 border-rose-300 text-rose-600 shadow-2xs'
                : 'bg-slate-50 hover:bg-slate-100 border-slate-200 text-slate-600'
            }`}
            title={isFav ? 'Remove from favorites' : 'Save to favorite parking locations'}
          >
            <Heart className={`w-4 h-4 ${isFav ? 'fill-rose-500 text-rose-500' : ''}`} />
          </button>

          <a
            href={`https://www.google.com/maps/dir/?api=1&destination=${lot.lat},${lot.lng}&travelmode=driving`}
            target="_blank"
            rel="noopener noreferrer"
            className="p-2.5 rounded-xl bg-slate-50 hover:bg-slate-100 text-slate-700 border border-slate-200 transition cursor-pointer flex items-center justify-center shrink-0 min-h-[44px] min-w-[44px]"
            title={t.openInGoogleMaps || 'Open in Google Maps'}
          >
            <Navigation className="w-4 h-4 text-slate-600" />
          </a>

          <button
            onClick={onNavigate}
            className="flex-1 flex items-center justify-center gap-1.5 py-2.5 px-3 rounded-xl border border-sky-200 bg-sky-50 hover:bg-sky-100 text-[#0F2A4A] text-xs font-bold transition cursor-pointer min-h-[44px]"
          >
            <Navigation className="w-3.5 h-3.5 text-[#0284C7]" />
            <span>{t.directionsBtn || 'Directions'}</span>
          </button>

          <button
            onClick={onViewSpaces}
            className="flex-1 flex items-center justify-center gap-1.5 py-2.5 px-3 rounded-xl bg-[#0F2A4A] hover:bg-[#173A63] text-white text-xs font-bold shadow-xs transition cursor-pointer min-h-[44px]"
          >
            <span>{isFreeLot ? 'Select Free Space' : (t.reserveBtn || 'Select Space')}</span>
            <ChevronRight className="w-3.5 h-3.5" />
          </button>
        </div>

        {/* Upgrade Prompt */}
        {favoritePrompt && (
          <div className="mt-2.5 p-2.5 rounded-xl bg-amber-50 border border-amber-200 text-[11px] text-amber-900 flex items-center justify-between gap-2 animate-in fade-in">
            <span className="leading-tight">{favoritePrompt}</span>
            <button
              onClick={() => {
                setFavoritePrompt(null);
                setDriverTab('subscriptions');
              }}
              className="px-2.5 py-1 rounded-lg bg-amber-600 hover:bg-amber-700 text-white font-bold text-[10px] uppercase tracking-wider shrink-0 cursor-pointer shadow-2xs"
            >
              View Plans
            </button>
          </div>
        )}
      </div>
    </div>
  );
};
