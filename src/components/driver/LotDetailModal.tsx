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
    setDriverTab
  } = useParking();
  const isPremier = premierSubscription?.status === 'active';
  const isFav = favoriteLotIds.includes(lot.id);
  const [favoritePrompt, setFavoritePrompt] = useState<string | null>(null);

  const [selectedLevel, setSelectedLevel] = useState<string>(lot.levels[0] || 'Level B1');
  const [selectedSpaceId, setSelectedSpaceId] = useState<string | null>(null);

  const handleToggleFav = (e: React.MouseEvent) => {
    e.stopPropagation();
    const res = toggleFavoriteLot(lot.id);
    if (!res.success && res.limitReached) {
      setFavoritePrompt(res.message);
    } else {
      setFavoritePrompt(null);
    }
  };

  // Filter spaces for this lot and level
  const lotSpaces = spaces.filter(
    (s) => s.lotId === lot.id && (s.level === selectedLevel || lot.levels.length === 1)
  );

  const selectedSpace = lotSpaces.find((s) => s.id === selectedSpaceId) || lotSpaces[0] || null;

  const formatPrice = (usdRate: number) => {
    if (currency === 'KHR') {
      return `${(usdRate * 4000).toLocaleString()} ៛`;
    }
    return `$${usdRate.toFixed(2)}`;
  };

  const getStatusBadge = (status: ParkingSpace['status']) => {
    switch (status) {
      case 'available':
        return (
          <span className="inline-flex items-center gap-1.5 text-[11px] font-bold text-[#35543D]">
            <span className="w-2 h-2 rounded-full bg-[#4A6B53]"></span>
            Available
          </span>
        );
      case 'occupied':
        return (
          <span className="inline-flex items-center gap-1.5 text-[11px] font-bold text-rose-600">
            <span className="w-2 h-2 rounded-full bg-rose-500"></span>
            Occupied
          </span>
        );
      case 'reserved':
        return (
          <span className="inline-flex items-center gap-1.5 text-[11px] font-bold text-amber-600">
            <span className="w-2 h-2 rounded-full bg-amber-500"></span>
            Reserved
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

            {/* Google Maps Verified Parking Area Badge */}
            <div className="absolute top-3.5 left-3.5 flex items-center gap-1.5 flex-wrap z-10">
              <span className="px-2.5 py-1 rounded-full bg-slate-950/85 backdrop-blur-md text-white text-[11px] font-extrabold flex items-center gap-1.5 border border-white/20 shadow-sm">
                <span className="w-2 h-2 rounded-full bg-blue-400 animate-pulse" />
                <span>Google Maps Parking Area</span>
              </span>
              <span className="px-2.5 py-1 rounded-full bg-emerald-700/90 backdrop-blur-md text-white text-[11px] font-bold shadow-sm">
                {lot.availableSpaces} spots free
              </span>
            </div>

            {/* View Mode Toggle: Parking Area vs Roadmap vs Satellite vs Street */}
            <div className="absolute top-3.5 right-3.5 flex items-center gap-1 bg-black/75 backdrop-blur-md p-1 rounded-full border border-white/20 z-10 shadow-lg">
              <button
                type="button"
                onClick={() => setPreviewMode('parking_area')}
                className={`px-2.5 py-1 rounded-full text-[10px] font-bold transition cursor-pointer flex items-center gap-1 ${
                  previewMode === 'parking_area'
                    ? 'bg-blue-600 text-white shadow-xs'
                    : 'text-white/75 hover:text-white'
                }`}
                title="Google Maps Parking Area (Hybrid)"
              >
                <Compass className="w-3 h-3" />
                <span>Parking</span>
              </button>
              <button
                type="button"
                onClick={() => setPreviewMode('roadmap')}
                className={`px-2.5 py-1 rounded-full text-[10px] font-bold transition cursor-pointer flex items-center gap-1 ${
                  previewMode === 'roadmap'
                    ? 'bg-emerald-600 text-white shadow-xs'
                    : 'text-white/75 hover:text-white'
                }`}
                title="Google Maps Roadmap View"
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
                title="Google Maps Satellite Aerial"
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
                title="Google Maps Street View"
              >
                <Camera className="w-3 h-3" />
                <span>Street</span>
              </button>
            </div>

            <div className="absolute bottom-3.5 left-4 right-4 text-white">
              <div className="flex items-center gap-1.5 text-xs font-bold text-amber-300">
                <Star className="w-4 h-4 fill-amber-400 text-amber-400" />
                <span>4.9 (128 Reviews)</span>
                <span className="text-white/60">·</span>
                <span className="text-emerald-300">0.8 km away</span>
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

          {/* Interactive Parking Space Grid Selector */}
          <div className="bg-white rounded-[26px] p-4 shadow-[0_4px_20px_rgba(0,0,0,0.03)] border border-[#E3ECE5] space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-xs font-extrabold text-[#1C2C21] uppercase tracking-wider flex items-center gap-1.5">
                <Layers className="w-3.5 h-3.5 text-[#4A6B53]" />
                Select Parking Space ({selectedLevel})
              </h3>
              <div className="flex gap-1">
                {lot.levels.map((lvl) => (
                  <button
                    key={lvl}
                    onClick={() => setSelectedLevel(lvl)}
                    className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold transition cursor-pointer ${
                      selectedLevel === lvl
                        ? 'bg-[#4A6B53] text-white'
                        : 'bg-[#F0F4F1] text-[#556D5C] hover:bg-[#E3EDE5]'
                    }`}
                  >
                    {lvl}
                  </button>
                ))}
              </div>
            </div>

            {/* Spaces Grid */}
            <div className="grid grid-cols-4 gap-2">
              {lotSpaces.map((space) => {
                const isSelected = selectedSpace?.id === space.id;
                const isAvail = space.status === 'available';

                return (
                  <button
                    key={space.id}
                    onClick={() => setSelectedSpaceId(space.id)}
                    disabled={!isAvail}
                    className={`p-2.5 rounded-2xl border text-center transition flex flex-col items-center justify-center gap-1 ${
                      isSelected
                        ? 'bg-[#EBF2EC] border-[#4A6B53] ring-2 ring-[#4A6B53]/30 shadow-sm'
                        : isAvail
                        ? 'bg-[#F9FAF8] border-[#E3ECE5] hover:bg-[#F0F5F1] cursor-pointer'
                        : 'bg-slate-100/70 border-slate-200 opacity-50 cursor-not-allowed'
                    }`}
                  >
                    <div className="flex items-center gap-1">
                      {getTypeIcon(space.type)}
                      <span className="text-xs font-black font-mono text-[#1C2C21]">{space.spaceNumber}</span>
                    </div>
                    <span className="text-[10px] font-bold text-[#556F5C]">
                      {space.status === 'available' ? `$${space.pricePerHour.toFixed(2)}` : space.status}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Bottom Sticky Action Bar */}
        <div className="bg-white border-t border-[#E3ECE5] p-4 sm:p-5 flex items-center gap-2.5 shrink-0 shadow-[0_-8px_24px_rgba(0,0,0,0.04)]">
          <button
            onClick={onStartNavigation}
            className="py-3 px-4 rounded-full bg-indigo-50 hover:bg-indigo-100 text-indigo-700 border border-indigo-200 transition cursor-pointer flex items-center gap-1.5 font-bold text-xs shrink-0 shadow-xs"
            title="Get Driving Directions"
          >
            <Navigation className="w-4 h-4 text-indigo-600" />
            <span>Directions</span>
          </button>

          {selectedSpace && selectedSpace.status === 'available' ? (
            <button
              onClick={() => onSelectSpaceForBooking(selectedSpace)}
              className="flex-1 py-3.5 px-6 rounded-full bg-[#4A6B53] hover:bg-[#3D5A45] text-white font-black text-sm shadow-md shadow-[#4A6B53]/25 transition flex items-center justify-center gap-2 cursor-pointer"
            >
              <span>Book Space ({selectedSpace.spaceNumber})</span>
              <ChevronRight className="w-4 h-4" />
            </button>
          ) : (
            <button
              onClick={() => {
                const avail = lotSpaces.find((s) => s.status === 'available');
                if (avail) onSelectSpaceForBooking(avail);
              }}
              className="flex-1 py-3.5 px-6 rounded-full bg-[#4A6B53] hover:bg-[#3D5A45] text-white font-black text-sm shadow-md transition flex items-center justify-center gap-2 cursor-pointer"
            >
              <span>Book Best Available Space</span>
              <ChevronRight className="w-4 h-4" />
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
