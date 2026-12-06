import React, { useState } from 'react';
import { ParkingLot, ParkingSpace } from '../../types';
import { useParking } from '../../context/ParkingContext';
import {
  X,
  Layers,
  Sparkles,
  Zap,
  Accessibility,
  Crown,
  CheckCircle2,
  Clock,
  Navigation,
  Car,
  Star,
  MapPin,
  ShieldCheck,
  Phone,
  ChevronRight,
  Heart,
  Camera,
  Map as MapIcon,
  Compass
} from 'lucide-react';
import {
  getGoogleMapParkingAreaUrl,
  getGoogleSatelliteMapUrl,
  getGoogleRoadmapParkingUrl,
  getGoogleStreetViewUrl,
  getFallbackBuildingImage
} from '../../utils/googleMapsLocationImages';

interface LotDetailModalProps {
  lot: ParkingLot;
  onClose: () => void;
  onSelectSpaceForBooking: (space: ParkingSpace) => void;
  onStartNavigation: () => void;
}

export const LotDetailModal: React.FC<LotDetailModalProps> = ({
  lot,
  onClose,
  onSelectSpaceForBooking,
  onStartNavigation
}) => {
  const [previewMode, setPreviewMode] = useState<'parking_area' | 'satellite' | 'roadmap' | 'streetview'>('parking_area');
  const {
    spaces,
    lang,
    currency,
    t,
    premierSubscription,
    favoriteLotIds,
    toggleFavoriteLot,
    setDriverTab,
    userLocation,
    accessibilityPriority,
    confirmSpaceSelection
  } = useParking();
  const isPremier = premierSubscription?.status === 'active';
  const isFav = favoriteLotIds.includes(lot.id);
  const [favoritePrompt, setFavoritePrompt] = useState<string | null>(null);

  const [selectedLevel, setSelectedLevel] = useState<string>(lot.levels[0] || 'Level B1');
  const [selectedSpaceId, setSelectedSpaceId] = useState<string | null>(null);
  const [confirmPromptSpace, setConfirmPromptSpace] = useState<ParkingSpace | null>(null);
  const [confirmedBanner, setConfirmedBanner] = useState<string | null>(null);

  const isFreeLot = Boolean(lot.isFreeParking) || lot.hourlyRate === 0;

  // Haversine live distance calculation from current location
  const distanceMeters = (() => {
    const R = 6371000;
    const dLat = ((lot.lat - userLocation.lat) * Math.PI) / 180;
    const dLng = ((lot.lng - userLocation.lng) * Math.PI) / 180;
    const a =
      Math.sin(dLat / 2) ** 2 +
      Math.cos((userLocation.lat * Math.PI) / 180) *
        Math.cos((lot.lat * Math.PI) / 180) *
        Math.sin(dLng / 2) ** 2;
    return Math.round(R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a)));
  })();
  const distanceLabel =
    distanceMeters < 1000 ? `${distanceMeters} m` : `${(distanceMeters / 1000).toFixed(1)} km`;

  const handleToggleFav = (e: React.MouseEvent) => {
    e.stopPropagation();
    const res = toggleFavoriteLot(lot.id);
    if (!res.success && res.limitReached) {
      setFavoritePrompt(res.message);
    } else {
      setFavoritePrompt(null);
    }
  };

  // Filter spaces for this lot and level, prioritizing handicap bays when accessibilityPriority is enabled
  const lotSpaces = spaces
    .filter((s) => s.lotId === lot.id && (s.level === selectedLevel || lot.levels.length === 1))
    .sort((a, b) => {
      if (accessibilityPriority) {
        if (a.type === 'handicap' && b.type !== 'handicap') return -1;
        if (b.type === 'handicap' && a.type !== 'handicap') return 1;
      }
      return 0;
    });

  const selectedSpace = lotSpaces.find((s) => s.id === selectedSpaceId) || lotSpaces.find((s) => s.status === 'available') || lotSpaces[0] || null;

  const formatPrice = (usdRate: number) => {
    if (isFreeLot || usdRate === 0) {
      return lang === 'kh' ? 'ឥតគិតថ្លៃ ($0.00)' : 'FREE ($0.00)';
    }
    if (currency === 'KHR') {
      return `${(usdRate * 4000).toLocaleString()} ៛`;
    }
    return `$${usdRate.toFixed(2)}`;
  };

  const getStatusBadge = (status: ParkingSpace['status']) => {
    switch (status) {
      case 'available':
        return (
          <span className="inline-flex items-center gap-1.5 text-[11px] font-bold text-[#16A34A]">
            <span className="w-2.5 h-2.5 rounded-full bg-[#16A34A]"></span>
            {t.legendAvailable || 'Available'}
          </span>
        );
      case 'occupied':
        return (
          <span className="inline-flex items-center gap-1.5 text-[11px] font-bold text-[#DC2626]">
            <span className="w-2.5 h-2.5 rounded-full bg-[#DC2626]"></span>
            {t.legendOccupied || 'Occupied'}
          </span>
        );
      case 'reserved':
        return (
          <span className="inline-flex items-center gap-1.5 text-[11px] font-bold text-[#F97316]">
            <span className="w-2.5 h-2.5 rounded-full bg-[#F97316]"></span>
            {t.legendReserved || 'Reserved'}
          </span>
        );
    }
  };

  const getTypeIcon = (type: ParkingSpace['type']) => {
    switch (type) {
      case 'ev':
        return <Zap className="w-3.5 h-3.5 text-emerald-600" />;
      case 'handicap':
        return <Accessibility className="w-3.5 h-3.5 text-blue-600" />;
      case 'vip':
        return <Crown className="w-3.5 h-3.5 text-amber-500" />;
      default:
        return <Car className="w-3.5 h-3.5 text-[#5D7364]" />;
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-2 sm:p-4 bg-black/60 backdrop-blur-sm animate-in fade-in duration-200"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="bg-[#F5F7F3] rounded-[32px] shadow-[0_20px_60px_rgba(0,0,0,0.2)] border border-[#E0E6E1] w-full max-w-lg max-h-[92vh] flex flex-col overflow-hidden relative">
        {/* Top Floating Buttons */}
        <div className="absolute top-4 right-4 z-20 flex items-center gap-2">
          <button
            type="button"
            onClick={handleToggleFav}
            className={`w-9 h-9 rounded-full backdrop-blur-md flex items-center justify-center transition cursor-pointer shadow-sm ${
              isFav
                ? 'bg-rose-500/90 text-white hover:bg-rose-600'
                : 'bg-black/50 hover:bg-black/70 text-white'
            }`}
            title={isFav ? 'Remove from favorites' : 'Save to favorite parking locations'}
          >
            <Heart className={`w-4 h-4 ${isFav ? 'fill-white' : ''}`} />
          </button>

          <button
            onClick={onClose}
            className="w-9 h-9 rounded-full bg-black/50 hover:bg-black/70 backdrop-blur-md text-white flex items-center justify-center transition cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Friendly Upgrade Prompt Banner if non-subscriber or limit reached */}
        {favoritePrompt && (
          <div className="absolute top-16 inset-x-4 z-30 p-3 rounded-2xl bg-amber-50/95 backdrop-blur-md border border-amber-300 text-xs text-amber-950 flex items-center justify-between gap-3 shadow-lg animate-in slide-in-from-top-2">
            <span className="leading-tight font-medium">{favoritePrompt}</span>
            <div className="flex items-center gap-2 shrink-0">
              <button
                onClick={() => {
                  setFavoritePrompt(null);
                  onClose();
                  setDriverTab('subscriptions');
                }}
                className="px-3 py-1.5 rounded-xl bg-amber-600 hover:bg-amber-700 text-white font-bold text-[11px] uppercase tracking-wider cursor-pointer shadow-xs"
              >
                View Plans
              </button>
              <button
                onClick={() => setFavoritePrompt(null)}
                className="text-amber-800 hover:text-amber-950 font-bold px-1"
              >
                ✕
              </button>
            </div>
          </div>
        )}

        {/* Scrollable Content */}
        <div className="overflow-y-auto flex-1 p-4 sm:p-5 space-y-4">
          {/* Large Google Maps Parking Area Hero Container */}
          <div className="relative w-full h-56 sm:h-60 rounded-[26px] overflow-hidden shadow-md border border-[#DCE4DD] bg-slate-900">
            <img
              key={`${lot.id}-${previewMode}`}
              src={
                previewMode === 'parking_area'
                  ? getGoogleMapParkingAreaUrl(lot.lat, lot.lng, 640, 420, 18, 'hybrid') || lot.imageUrl
                  : previewMode === 'satellite'
                  ? getGoogleSatelliteMapUrl(lot.lat, lot.lng, 640, 420, 19) || lot.imageUrl
                  : previewMode === 'roadmap'
                  ? getGoogleRoadmapParkingUrl(lot.lat, lot.lng, 640, 420, 17) || lot.imageUrl
                  : getGoogleStreetViewUrl(lot.lat, lot.lng, 640, 420) || getGoogleMapParkingAreaUrl(lot.lat, lot.lng, 640, 420) || lot.imageUrl
              }
              alt={`${lot.name} (${previewMode})`}
              className="w-full h-full object-cover"
              onError={(e) => {
                (e.target as HTMLImageElement).src = getFallbackBuildingImage(lot.name);
              }}
            />
            <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/25 to-transparent pointer-events-none" />

            {/* Badges */}
            <div className="absolute top-3.5 left-3.5 flex items-center gap-1.5 flex-wrap z-10">
              {isFreeLot ? (
                <span className="px-3 py-1 rounded-full bg-[#16A34A] text-white text-[11px] font-black shadow-sm">
                  {t.freeParkingBadge || 'FREE PARKING'}
                </span>
              ) : (
                <span className="px-2.5 py-1 rounded-full bg-[#0F2A4A]/90 backdrop-blur-md text-white text-[11px] font-extrabold flex items-center gap-1.5 border border-white/20 shadow-sm">
                  <span className="w-2 h-2 rounded-full bg-sky-400 animate-pulse" />
                  <span>Phnom Penh Hub</span>
                </span>
              )}
              <span className="px-2.5 py-1 rounded-full bg-[#16A34A]/90 backdrop-blur-md text-white text-[11px] font-bold shadow-sm">
                {lot.availableSpaces} spots free
              </span>
            </div>

            {/* View Mode Toggle */}
            <div className="absolute top-3.5 right-3.5 flex items-center gap-1 bg-black/75 backdrop-blur-md p-1 rounded-full border border-white/20 z-10 shadow-lg">
              <button
                type="button"
                onClick={() => setPreviewMode('parking_area')}
                className={`px-2.5 py-1 rounded-full text-[10px] font-bold transition cursor-pointer flex items-center gap-1 ${
                  previewMode === 'parking_area'
                    ? 'bg-[#0284C7] text-white shadow-xs'
                    : 'text-white/75 hover:text-white'
                }`}
              >
                <Compass className="w-3 h-3" />
                <span>Parking</span>
              </button>
              <button
                type="button"
                onClick={() => setPreviewMode('roadmap')}
                className={`px-2.5 py-1 rounded-full text-[10px] font-bold transition cursor-pointer flex items-center gap-1 ${
                  previewMode === 'roadmap'
                    ? 'bg-[#0F2A4A] text-white shadow-xs'
                    : 'text-white/75 hover:text-white'
                }`}
              >
                <MapIcon className="w-3 h-3" />
                <span>Road</span>
              </button>
              <button
                type="button"
                onClick={() => setPreviewMode('satellite')}
                className={`px-2.5 py-1 rounded-full text-[10px] font-bold transition cursor-pointer flex items-center gap-1 ${
                  previewMode === 'satellite'
                    ? 'bg-amber-500 text-slate-950 shadow-xs'
                    : 'text-white/75 hover:text-white'
                }`}
              >
                <Layers className="w-3 h-3" />
                <span>Aerial</span>
              </button>
              <button
                type="button"
                onClick={() => setPreviewMode('streetview')}
                className={`px-2.5 py-1 rounded-full text-[10px] font-bold transition cursor-pointer flex items-center gap-1 ${
                  previewMode === 'streetview'
                    ? 'bg-rose-500 text-white shadow-xs'
                    : 'text-white/75 hover:text-white'
                }`}
              >
                <Camera className="w-3 h-3" />
                <span>Street</span>
              </button>
            </div>

            <div className="absolute bottom-3.5 left-4 right-4 text-white">
              <div className="flex items-center gap-1.5 text-xs font-bold text-amber-300">
                <Star className="w-4 h-4 fill-amber-400 text-amber-400" />
                <span>{lot.rating || 4.8}</span>
                <span className="text-white/60">·</span>
                <span className="text-sky-300 font-mono">{distanceLabel} away</span>
              </div>
              <h2 className="text-xl sm:text-2xl font-black text-white truncate drop-shadow-sm mt-0.5">
                {lang === 'kh' ? lot.nameKh : lot.name}
              </h2>
            </div>
          </div>

          {/* Quick Info Row: Address, Operating Hours, Rate */}
          <div className="bg-white rounded-[24px] p-4 shadow-[0_4px_20px_rgba(0,0,0,0.03)] border border-[#E3ECE5] space-y-2.5">
            <div className="flex items-start gap-2.5">
              <MapPin className="w-4 h-4 text-[#4A6B53] shrink-0 mt-0.5" />
              <div className="min-w-0">
                <p className="text-xs font-bold text-[#1C2C21] truncate">
                  {lang === 'kh' ? lot.addressKh : lot.address}
                </p>
                <p className="text-[11px] text-[#697E6E]">{lot.district}, Phnom Penh</p>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2 pt-2 border-t border-[#EDF2EE]">
              <div className="flex items-center gap-2">
                <div className="w-7 h-7 rounded-full bg-[#F0F5F1] flex items-center justify-center text-[#4A6B53]">
                  <Clock className="w-3.5 h-3.5" />
                </div>
                <div>
                  <span className="text-[10px] text-[#7A8E80] block font-semibold">Hours</span>
                  <span className="text-xs font-bold text-[#1C2C21]">{lot.operatingHours}</span>
                </div>
              </div>

              <div className="flex items-center gap-2">
                <div className="w-7 h-7 rounded-full bg-[#F0F5F1] flex items-center justify-center text-[#4A6B53]">
                  <ShieldCheck className="w-3.5 h-3.5" />
                </div>
                <div>
                  <span className="text-[10px] text-[#7A8E80] block font-semibold">Rate</span>
                  {isPremier ? (
                    <div className="flex items-center gap-1">
                      <span className="text-xs font-black text-amber-700">{formatPrice(lot.hourlyRate * 0.85)}/hr</span>
                      <span className="line-through text-slate-400 text-[10px]">{formatPrice(lot.hourlyRate)}</span>
                      <span className="text-[9px] font-black uppercase text-amber-700 bg-amber-100 px-1.5 py-0.2 rounded-full">VIP 15% OFF</span>
                    </div>
                  ) : (
                    <span className="text-xs font-black text-[#4A6B53]">{formatPrice(lot.hourlyRate)}/hr</span>
                  )}
                </div>
              </div>
            </div>
          </div>

          {/* Facility Features Pills */}
          <div className="flex flex-wrap gap-1.5">
            {lot.features.map((feat) => (
              <span
                key={feat}
                className="px-3 py-1 rounded-full bg-[#EBF2EC] text-[#33503C] text-[11px] font-bold capitalize flex items-center gap-1 border border-[#D5E3D7]"
              >
                {feat === 'ev_charging' && <Zap className="w-3 h-3 text-[#4A6B53]" />}
                {feat.replace(/_/g, ' ')}
              </span>
            ))}
            {/* Google Maps Live Traffic & Location Tag */}
            <a
              href={`https://www.google.com/maps/search/?api=1&query=${lot.lat},${lot.lng}`}
              target="_blank"
              rel="noopener noreferrer"
              className="px-3 py-1 rounded-full bg-blue-50 text-blue-700 hover:bg-blue-100 text-[11px] font-bold flex items-center gap-1 border border-blue-200 transition"
              title="Open location on Google Maps"
            >
              <Navigation className="w-3 h-3 text-blue-600" />
              <span>Google Maps Link</span>
            </a>
          </div>

          {/* Interactive Parking Space Grid Selector with Strict Semantic Colors */}
          <div className="bg-white rounded-[26px] p-4 shadow-[0_4px_20px_rgba(0,0,0,0.03)] border border-slate-200 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-xs font-extrabold text-[#0F2A4A] uppercase tracking-wider flex items-center gap-1.5">
                <Layers className="w-3.5 h-3.5 text-[#0284C7]" />
                {lang === 'kh' ? 'ជ្រើសរើសកន្លែងចត' : 'Select Parking Space'} ({selectedLevel})
              </h3>
              <div className="flex gap-1 flex-wrap">
                {lot.levels.map((lvl) => (
                  <button
                    key={lvl}
                    onClick={() => setSelectedLevel(lvl)}
                    className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold transition cursor-pointer ${
                      selectedLevel === lvl
                        ? 'bg-[#0F2A4A] text-white'
                        : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                    }`}
                  >
                    {lvl}
                  </button>
                ))}
              </div>
            </div>

            {/* Color Status Legend: Green = Available, Red = Occupied, Orange = Reserved */}
            <div className="flex flex-wrap items-center gap-3 px-2.5 py-2 rounded-xl bg-slate-50 border border-slate-200 text-[11px] font-bold">
              <span className="inline-flex items-center gap-1.5 text-[#16A34A]">
                <span className="w-2.5 h-2.5 rounded-full bg-[#16A34A]" />
                {t.legendAvailable || 'Available'}
              </span>
              <span className="inline-flex items-center gap-1.5 text-[#DC2626]">
                <span className="w-2.5 h-2.5 rounded-full bg-[#DC2626]" />
                {t.legendOccupied || 'Occupied'}
              </span>
              <span className="inline-flex items-center gap-1.5 text-[#F97316]">
                <span className="w-2.5 h-2.5 rounded-full bg-[#F97316]" />
                {t.legendReserved || 'Reserved'}
              </span>
              {accessibilityPriority && (
                <span className="ml-auto inline-flex items-center gap-1 text-[#0284C7]">
                  <Accessibility className="w-3.5 h-3.5" />
                  {lang === 'kh' ? 'អាទិភាពជនពិការ' : 'Accessible First'}
                </span>
              )}
            </div>

            {confirmedBanner && (
              <div className="p-3 rounded-2xl bg-green-50 border border-[#16A34A] text-green-900 text-xs font-bold flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-[#16A34A] shrink-0" />
                  <span>{confirmedBanner}</span>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    setDriverTab('navigation');
                  }}
                  className="px-3 py-1.5 rounded-lg bg-[#0F2A4A] text-white font-bold text-[11px] shrink-0 cursor-pointer"
                >
                  {t.startNavigationBtn || 'Navigate'}
                </button>
              </div>
            )}

            {/* Spaces Grid */}
            <div className="grid grid-cols-3 sm:grid-cols-4 gap-2">
              {lotSpaces.map((space) => {
                const isSelected = selectedSpace?.id === space.id;
                const isAvail = space.status === 'available';
                const isOccupied = space.status === 'occupied';
                const isSpaceFree = isFreeLot || Boolean(space.isFree) || space.pricePerHour === 0;

                const statusClasses = isAvail
                  ? isSelected
                    ? 'bg-green-100 border-[#16A34A] ring-2 ring-[#16A34A]/40 shadow-sm cursor-pointer'
                    : 'bg-green-50/90 border-green-300 hover:bg-green-100 text-green-950 cursor-pointer'
                  : isOccupied
                  ? 'bg-red-50 border-red-300 text-red-900 opacity-85 cursor-not-allowed'
                  : 'bg-orange-50 border-orange-300 text-orange-900 opacity-90 cursor-not-allowed';

                return (
                  <button
                    key={space.id}
                    type="button"
                    onClick={() => {
                      if (isAvail) {
                        setSelectedSpaceId(space.id);
                        setConfirmPromptSpace(space);
                      }
                    }}
                    disabled={!isAvail}
                    className={`p-2.5 rounded-2xl border-2 text-center transition flex flex-col items-center justify-center gap-1 ${statusClasses}`}
                  >
                    <div className="flex items-center gap-1">
                      {getTypeIcon(space.type)}
                      <span className="text-xs font-black font-mono">{space.spaceNumber}</span>
                    </div>
                    <span
                      className={`text-[10px] font-black px-1.5 py-0.5 rounded-full ${
                        isAvail
                          ? 'bg-[#16A34A] text-white'
                          : isOccupied
                          ? 'bg-[#DC2626] text-white'
                          : 'bg-[#F97316] text-white'
                      }`}
                    >
                      {isAvail ? (isSpaceFree ? 'FREE' : `$${space.pricePerHour.toFixed(2)}`) : space.status}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Explicit Step 5 Confirmation Dialog before finalizing space selection */}
        {confirmPromptSpace && (
          <div className="mx-4 mb-2 p-4 rounded-2xl bg-[#0F2A4A] text-white shadow-xl border border-sky-400/40 space-y-3 animate-in fade-in">
            <div className="flex items-start justify-between gap-2">
              <div>
                <div className="text-[11px] font-bold uppercase tracking-wider text-sky-300">
                  {t.confirmSpaceTitle || 'Confirm Selected Parking Space'}
                </div>
                <div className="text-sm font-black mt-0.5">
                  {lang === 'kh' ? lot.nameKh : lot.name} · Bay {confirmPromptSpace.spaceNumber}
                </div>
                <div className="text-xs text-sky-100 mt-0.5">
                  {confirmPromptSpace.level} · {distanceLabel} away ·{' '}
                  <span className="font-black text-green-300">
                    {isFreeLot || confirmPromptSpace.isFree || confirmPromptSpace.pricePerHour === 0
                      ? t.freePriceLabel || 'FREE ($0.00)'
                      : `$${confirmPromptSpace.pricePerHour.toFixed(2)}/hr`}
                  </span>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setConfirmPromptSpace(null)}
                className="text-sky-200 hover:text-white p-1 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={async () => {
                  const chosen = confirmPromptSpace;
                  setConfirmPromptSpace(null);
                  await confirmSpaceSelection(lot, chosen);
                  setConfirmedBanner(
                    lang === 'kh'
                      ? `បានបញ្ជាក់កន្លែងចត ${chosen.spaceNumber} (${distanceLabel})`
                      : `Confirmed bay ${chosen.spaceNumber} (${distanceLabel} away)`
                  );
                }}
                className="flex-1 py-2.5 px-4 rounded-xl bg-[#16A34A] hover:bg-green-500 text-white font-black text-xs cursor-pointer transition"
              >
                {t.confirmSpaceBtn || 'Confirm Selection'}
              </button>
              <button
                type="button"
                onClick={() => {
                  const chosen = confirmPromptSpace;
                  setConfirmPromptSpace(null);
                  onSelectSpaceForBooking(chosen);
                }}
                className="py-2.5 px-3 rounded-xl bg-white/15 hover:bg-white/25 text-white font-bold text-xs cursor-pointer transition"
              >
                {isFreeLot ? (lang === 'kh' ? 'កក់ម៉ោង' : 'Timed Pass') : (lang === 'kh' ? 'កក់ & បង់ប្រាក់' : 'Reserve')}
              </button>
            </div>
          </div>
        )}

        {/* Bottom Sticky Action Bar */}
        <div className="bg-white border-t border-slate-200 p-4 sm:p-5 flex items-center gap-2.5 shrink-0 shadow-[0_-8px_24px_rgba(0,0,0,0.04)]">
          <button
            onClick={onStartNavigation}
            className="py-3 px-4 rounded-full bg-sky-50 hover:bg-sky-100 text-[#0F2A4A] border border-sky-200 transition cursor-pointer flex items-center gap-1.5 font-bold text-xs shrink-0 shadow-xs"
            title="Get Directions"
          >
            <Navigation className="w-4 h-4 text-[#0284C7]" />
            <span>{lang === 'kh' ? 'នាំផ្លូវ' : 'Directions'}</span>
          </button>

          {selectedSpace && selectedSpace.status === 'available' ? (
            <button
              onClick={() => setConfirmPromptSpace(selectedSpace)}
              className="flex-1 py-3.5 px-6 rounded-full bg-[#16A34A] hover:bg-[#15803D] text-white font-black text-sm shadow-md transition flex items-center justify-center gap-2 cursor-pointer"
            >
              <span>
                {isFreeLot
                  ? `${lang === 'kh' ? 'ជ្រើសរើសកន្លែងឥតគិតថ្លៃ' : 'Select FREE Bay'} (${selectedSpace.spaceNumber})`
                  : `${lang === 'kh' ? 'ជ្រើសរើសកន្លែង' : 'Select Bay'} (${selectedSpace.spaceNumber})`}
              </span>
              <ChevronRight className="w-4 h-4" />
            </button>
          ) : (
            <button
              onClick={() => {
                const avail = lotSpaces.find((s) => s.status === 'available');
                if (avail) setConfirmPromptSpace(avail);
              }}
              className="flex-1 py-3.5 px-6 rounded-full bg-[#16A34A] hover:bg-[#15803D] text-white font-black text-sm shadow-md transition flex items-center justify-center gap-2 cursor-pointer"
            >
              <span>{lang === 'kh' ? 'ជ្រើសរើសកន្លែងទំនេរ' : 'Select Available Space'}</span>
              <ChevronRight className="w-4 h-4" />
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
