import React, { useState, useEffect, useMemo, useRef } from 'react';
import { useParking } from '../../context/ParkingContext';
import { ParkingLot } from '../../types';
import { calculateDistanceMeters, POPULAR_MAP_DESTINATIONS } from '../../data/landmarksData';
import {
  Search,
  MapPin,
  Clock,
  Car,
  ShieldCheck,
  Zap,
  ArrowRight,
  CheckCircle2,
  Calendar,
  Ticket,
  IdCard,
  Lock,
  ChevronRight,
  Navigation,
  Crosshair,
  SlidersHorizontal,
  Building2,
  Map as MapIcon,
  Sparkles,
  HelpCircle,
  MessageSquare,
  CreditCard,
  RotateCcw,
  QrCode,
  Heart,
  Compass,
  Phone,
  FileText,
  Shield,
  Layers,
  X,
  ExternalLink,
  Info,
  AlertOctagon,
  ChevronDown,
  ChevronUp
} from 'lucide-react';
import { Button } from '../ui/Button';
import { ActiveBookingCard } from './ActiveBookingCard';
import { authClient } from '../../services/authClient';
import { LeafletPhnomPenhMap } from './LeafletPhnomPenhMap';
import { navigateTo } from '../../services/router';
import {
  getGoogleMapParkingAreaUrl,
  getGoogleSatelliteMapUrl,
  getGoogleRoadmapParkingUrl,
  getGoogleStreetViewUrl,
  getPhnomPenhSatelliteUrl,
  getFallbackBuildingImage
} from '../../utils/googleMapsLocationImages';
import {
  Camera,
  Star,
  Award,
  Check
} from 'lucide-react';

interface ParkEaseHomeViewProps {
  onSelectLot: (lot: ParkingLot) => void;
  onOpenMap: () => void;
  onOpenBookings: () => void;
  onOpenProfile: () => void;
  onReserveLot: (lot: ParkingLot) => void;
  onOpenExtend?: (booking: any) => void;
}

export const ParkEaseHomeView: React.FC<ParkEaseHomeViewProps> = ({
  onSelectLot,
  onOpenMap,
  onOpenBookings,
  onOpenProfile,
  onReserveLot,
  onOpenExtend
}) => {
  const {
    lots,
    userLocation,
    selectedLot,
    setSelectedLot,
    activeBooking,
    currency,
    setCurrency,
    startNavigationToLot,
    requestUserGeolocation,
    isLocatingUser,
    setRole,
    setDriverTab,
    setIsLocationModalOpen,
    lang,
    setLang,
    t,
    favoriteLotIds = [],
    toggleFavoriteLot
  } = useParking();

  // Search & Filters State
  const [searchQuery, setSearchQuery] = useState('');
  const [vehicleFilter, setVehicleFilter] = useState<'all' | 'car' | 'motorcycle' | 'ev'>('all');
  const [arrivalSlot, setArrivalSlot] = useState<'now' | 'plus30' | 'plus60' | 'afternoon' | 'evening'>('now');
  const [durationHours, setDurationHours] = useState<number>(2);
  const [isPolicyModalOpen, setIsPolicyModalOpen] = useState<'terms' | 'privacy' | 'support' | null>(null);

  const searchInputRef = useRef<HTMLInputElement>(null);
  const [mapsAuthFailed, setMapsAuthFailed] = useState<boolean>(
    Boolean((window as any).__gmpMapsFailed)
  );

  useEffect(() => {
    const handleMapsFailure = () => setMapsAuthFailed(true);
    window.addEventListener('gmp-quota-exceeded', handleMapsFailure);
    return () => window.removeEventListener('gmp-quota-exceeded', handleMapsFailure);
  }, []);

  const rawGoogleMapsKey =
    (import.meta.env.VITE_GOOGLE_MAPS_API_KEY as string | undefined)?.trim() || '';
  const hasGoogleMapsApiKey =
    Boolean(rawGoogleMapsKey) &&
    rawGoogleMapsKey !== 'your_key_here' &&
    rawGoogleMapsKey !== 'your_google_maps_api_key_here' &&
    !mapsAuthFailed;

  // Overstay Enforcement & Unsettled Charge Banner
  const [driverUnpaidOverstay, setDriverUnpaidOverstay] = useState<any | null>(null);
  const [isOverstayCollapsed, setIsOverstayCollapsed] = useState<boolean>(false);
  const [isSettlingHomeCharge, setIsSettlingHomeCharge] = useState<boolean>(false);
  const [homeSettleSuccess, setHomeSettleSuccess] = useState<string | null>(null);
  const [homeSettleError, setHomeSettleError] = useState<string | null>(null);
  const [showFullActiveCard, setShowFullActiveCard] = useState<boolean>(true);
  const [showSearchOptions, setShowSearchOptions] = useState<boolean>(false);
  const [heroViewMode, setHeroViewMode] = useState<'parking_area' | 'satellite' | 'roadmap' | 'streetview'>('parking_area');
  const [activeHeroLotId, setActiveHeroLotId] = useState<string>('lot-city-center');

  const heroLot = useMemo(() => {
    return lots.find((l) => l.id === activeHeroLotId) || selectedLot || lots[0];
  }, [lots, activeHeroLotId, selectedLot]);

  useEffect(() => {
    const checkUserCharges = async () => {
      try {
        const plateToCheck = activeBooking?.vehiclePlate || '2AX-1234';
        const res = await fetch(`/api/overstay/vehicles/check/${encodeURIComponent(plateToCheck)}`);
        if (res.ok) {
          const data = await res.json();
          if (data.hasOutstandingCharges && data.totalOutstandingUsd > 0) {
            setDriverUnpaidOverstay(data);
          } else {
            setDriverUnpaidOverstay(null);
          }
        }
      } catch {
        // Tolerant
      }
    };
    checkUserCharges();
  }, [activeBooking]);

  const handleSettleHomeCharge = async () => {
    if (!driverUnpaidOverstay) return;
    setIsSettlingHomeCharge(true);
    setHomeSettleSuccess(null);
    setHomeSettleError(null);
    try {
      const token = authClient.getToken();
      const chargeId = driverUnpaidOverstay.outstandingCharges?.[0]?.chargeId;
      const res = await fetch('/api/overstay/vehicles/pay-charge', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: token ? `Bearer ${token}` : '',
        },
        body: JSON.stringify({
          chargeId,
          vehiclePlate: driverUnpaidOverstay.vehiclePlate,
          paymentMethod: 'khqr',
        }),
      });
      const data = await res.json();
      if (res.ok && data.success) {
        setDriverUnpaidOverstay(null);
        setHomeSettleSuccess(data.message || 'Overstay charge settled. Reservation privileges restored!');
      } else {
        setHomeSettleError(data.error || 'Failed to settle charge');
      }
    } catch {
      setHomeSettleError('Network error while settling charge');
    } finally {
      setIsSettlingHomeCharge(false);
    }
  };


  // Popular destinations in Phnom Penh sourced directly from landmarksData
  const POPULAR_DESTINATIONS = useMemo(() => {
    return [
      {
        id: 'dest-central-market',
        name: 'Central Market (Phsar Thmey)',
        nameKh: 'ផ្សារធំថ្មី',
        query: 'Central Market',
        district: 'Daun Penh'
      },
      {
        id: 'dest-vattanac',
        name: 'Vattanac Capital & Canadia',
        nameKh: 'អគារវឌ្ឍនៈ កាពីតាល',
        query: 'Vattanac',
        district: 'Daun Penh'
      },
      {
        id: 'dest-aeon-1',
        name: 'AEON Mall 1 (Sothearos)',
        nameKh: 'ផ្សារទំនើប អ៊ីអន ១',
        query: 'AEON Mall',
        district: 'Chamkarmon'
      },
      {
        id: 'dest-riverside',
        name: 'Riverside Sisowath Quay',
        nameKh: 'មាត់ទន្លេស៊ីសុវត្ថិ',
        query: 'Riverside',
        district: 'Daun Penh'
      },
      {
        id: 'dest-bkk1',
        name: 'BKK1 & Independence Monument',
        nameKh: 'បឹងកេងកង ១ & វិមានឯករាជ្យ',
        query: 'Chamkarmon',
        district: 'Chamkarmon'
      },
      {
        id: 'dest-olympic',
        name: 'National Olympic Stadium',
        nameKh: 'ពហុកីឡដ្ឋានជាតិអូឡាំពិក',
        query: 'Olympic',
        district: '7 Makara'
      }
    ];
  }, []);

  const handleSelectQuickDestination = (query: string) => {
    setSearchQuery(query);
    const matched = lots.find(
      (l) =>
        l.name.toLowerCase().includes(query.toLowerCase()) ||
        (l.nameKh && l.nameKh.toLowerCase().includes(query.toLowerCase())) ||
        l.district.toLowerCase().includes(query.toLowerCase())
    );
    if (matched) {
      setActiveHeroLotId(matched.id);
      setSelectedLot(matched);
    }
  };

  const handleSearchSubmit = (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    onOpenMap();
  };

  const handleRequestLocation = async () => {
    await requestUserGeolocation();
  };


  return (
    <div className="w-full min-h-screen bg-neutral-50 text-neutral-900 flex flex-col font-sans pb-20 sm:pb-24">
      
      {/* 1. OVERSTAY ENFORCEMENT & UNSETTLED CHARGE BANNER */}
      {driverUnpaidOverstay && driverUnpaidOverstay.hasOutstandingCharges && (
        <div className="bg-rose-950 text-white px-3 sm:px-4 py-2 sm:py-2.5 border-b border-rose-800 shrink-0">
          <div className="max-w-7xl mx-auto flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2 text-xs">
            <div className="flex items-center gap-2">
              <AlertOctagon className="w-4 h-4 text-rose-400 shrink-0" />
              <div className="flex-1">
                <span className="font-extrabold text-rose-200 uppercase tracking-wider text-[11px] mr-1.5">
                  Overdue Balance
                </span>
                {!isOverstayCollapsed ? (
                  <span className="text-white text-xs">
                    Vehicle <b>{driverUnpaidOverstay.vehiclePlate}</b> has an unsettled penalty of <b>${driverUnpaidOverstay.totalOutstandingUsd.toFixed(2)}</b>. Further bookings restricted until resolved.
                  </span>
                ) : (
                  <span className="text-rose-200 text-xs">
                    <b>${driverUnpaidOverstay.totalOutstandingUsd.toFixed(2)}</b> overdue for <b>{driverUnpaidOverstay.vehiclePlate}</b>.
                  </span>
                )}
              </div>
            </div>
            <div className="flex items-center gap-2 w-full sm:w-auto justify-end shrink-0">
              <button
                type="button"
                onClick={() => setIsOverstayCollapsed(!isOverstayCollapsed)}
                className="text-[11px] text-rose-300 hover:text-white underline cursor-pointer px-1 py-1"
              >
                {isOverstayCollapsed ? 'Details' : 'Collapse'}
              </button>
              <button
                type="button"
                onClick={handleSettleHomeCharge}
                disabled={isSettlingHomeCharge}
                className="px-3.5 py-1.5 rounded-lg bg-rose-500 hover:bg-rose-600 text-white font-bold text-xs transition cursor-pointer shadow-xs disabled:opacity-50 min-h-[34px]"
              >
                {isSettlingHomeCharge ? 'Processing...' : `Settle ($${driverUnpaidOverstay.totalOutstandingUsd.toFixed(2)})`}
              </button>
            </div>
          </div>
        </div>
      )}

      {homeSettleSuccess && (
        <div className="bg-emerald-900 text-emerald-100 px-4 py-2 text-xs flex items-center justify-between shrink-0">
          <div className="max-w-7xl mx-auto flex items-center gap-2 w-full">
            <CheckCircle2 className="w-4 h-4 text-emerald-300 shrink-0" />
            <span>{homeSettleSuccess}</span>
            <button onClick={() => setHomeSettleSuccess(null)} className="ml-auto font-bold px-2 cursor-pointer">✕</button>
          </div>
        </div>
      )}

      {homeSettleError && (
        <div className="bg-rose-900 text-rose-100 px-4 py-2 text-xs flex items-center justify-between shrink-0">
          <div className="max-w-7xl mx-auto flex items-center gap-2 w-full">
            <AlertOctagon className="w-4 h-4 text-rose-300 shrink-0" />
            <span>{homeSettleError}</span>
            <button onClick={() => setHomeSettleError(null)} className="ml-auto font-bold px-2 cursor-pointer">✕</button>
          </div>
        </div>
      )}

      {/* 2. ACTIVE RESERVATION & LIVE OVERSTAY COUNTDOWN BOARDING PASS */}
      {activeBooking && (
        <div className="bg-[#0F2A4A] text-white px-3 sm:px-4 py-2.5 sm:py-3 shadow-xs border-b border-sky-900 shrink-0">
          <div className="max-w-7xl mx-auto space-y-2.5">
            <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2 text-xs sm:text-sm">
              <div className="flex items-center gap-2">
                <span className="w-2 h-2 rounded-full bg-green-400 animate-pulse shrink-0" />
                <span className="font-bold uppercase tracking-wider text-sky-200 text-[11px]">
                  {lang === 'kh' ? 'ការកក់សកម្ម៖' : 'Active Booking:'}
                </span>
                <span className="font-semibold text-white truncate max-w-[200px] sm:max-w-none">
                  {lang === 'kh'
                    ? (lots.find((l) => l.name === activeBooking.lotName)?.nameKh || activeBooking.lotName)
                    : activeBooking.lotName}
                  {' '}· {lang === 'kh' ? 'កន្លែង' : 'Bay'} {activeBooking.spaceNumber}
                </span>
              </div>
              <div className="flex items-center gap-2 self-end sm:self-auto">
                <button
                  type="button"
                  onClick={() => {
                    const matched = lots.find((l) => l.id === activeBooking.lotId || l.name === activeBooking.lotName);
                    if (matched) setSelectedLot(matched);
                    setDriverTab('navigation');
                    navigateTo('/navigation');
                  }}
                  className="px-2.5 py-1.5 rounded-md bg-sky-600 hover:bg-sky-500 text-white font-semibold transition flex items-center gap-1 cursor-pointer text-xs shadow-2xs"
                >
                  <Navigation className="w-3.5 h-3.5" />
                  <span>{lang === 'kh' ? 'នាំផ្លូវ' : 'Navigate'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => setShowFullActiveCard(!showFullActiveCard)}
                  className="px-2.5 py-1.5 rounded-md bg-[#173A63] hover:bg-sky-900 text-white font-medium transition flex items-center gap-1 cursor-pointer text-xs border border-sky-500/40"
                >
                  <Clock className="w-3.5 h-3.5 text-sky-200" />
                  <span>{showFullActiveCard ? 'Collapse' : 'Show Pass'}</span>
                  {showFullActiveCard ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
                </button>
                <button
                  type="button"
                  onClick={onOpenBookings}
                  className="px-3 py-1.5 rounded-md bg-white text-[#0F2A4A] hover:bg-sky-50 font-semibold transition flex items-center gap-1 cursor-pointer text-xs shadow-2xs"
                >
                  <span>{lang === 'kh' ? 'សំបុត្រឌីជីថល' : 'Pass'}</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>

            {/* Embedded Live Countdown Pass */}
            {showFullActiveCard && (
              <div className="pt-1 max-w-xl mx-auto">
                <ActiveBookingCard
                  booking={activeBooking}
                  onExtend={() => {
                    if (onOpenExtend) onOpenExtend(activeBooking);
                  }}
                />
              </div>
            )}
          </div>
        </div>
      )}

      {/* 3. MOBILE-FIRST WELCOME & COMPACT SEARCH HERO */}
      <section className="bg-white border-b border-neutral-200 py-2.5 sm:py-4 px-4 sm:px-6 lg:px-8 relative">
        <div className="max-w-7xl mx-auto space-y-3.5 sm:space-y-4">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 sm:gap-6 items-start">
            
            {/* Main Interactive Column (Greeting & Search Moved Upper) */}
            <div className="lg:col-span-7 space-y-3 sm:space-y-3.5">
              
              {/* Compact Greeting & Location Row (Moved Upper, Zero-Overlap) */}
              <div className="flex items-center justify-between gap-3">
                <div className="min-w-0">
                  {(() => {
                    const currentUser = authClient.getCurrentUser();
                    const greetingName = currentUser?.name ? currentUser.name.split(' ')[0] : '';
                    return (
                      <div>
                        <h1 className="text-lg sm:text-2xl font-bold tracking-tight text-neutral-900 flex items-center gap-1.5 truncate">
                          <span>{lang === 'kh' ? 'សួស្តី' : 'Hello'}, {greetingName || (lang === 'kh' ? 'អ្នកបើកបរ' : 'Driver')}</span>
                          <span className="text-base sm:text-lg">👋</span>
                        </h1>
                        <p className="text-xs text-neutral-500 mt-0.5 truncate">
                          {lang === 'kh' ? 'ស្វែងរក និងកក់ចំណតរថយន្តនៅរាជធានីភ្នំពេញ' : 'Find and reserve verified parking in Phnom Penh'}
                        </p>
                      </div>
                    );
                  })()}
                </div>

                {/* Location Pill */}
                <button
                  type="button"
                  onClick={() => setIsLocationModalOpen(true)}
                  className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-sky-200 bg-sky-50/70 hover:bg-sky-100 text-xs font-medium text-[#0F2A4A] shadow-2xs cursor-pointer shrink-0 transition"
                  title="Change Location"
                >
                  <MapPin className="w-3.5 h-3.5 text-[#0284C7]" />
                  <span className="max-w-[100px] sm:max-w-[130px] truncate font-semibold text-[#0F2A4A]">
                    {lang === 'kh' && userLocation?.nameKh ? userLocation.nameKh : (userLocation?.name || 'Phnom Penh')}
                  </span>
                  <span className="text-[11px] text-[#0284C7] font-bold">· {lang === 'kh' ? 'ប្តូរ' : 'Change'}</span>
                </button>
              </div>

              {/* Prominent Mobile Search Form */}
              <form onSubmit={handleSearchSubmit} className="space-y-2.5">
                <div className="relative flex items-center">
                  <Search className="w-4 h-4 text-neutral-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    id="destination-search-input"
                    ref={searchInputRef}
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder={
                      lang === 'kh'
                        ? 'ស្វែងរកផ្សារ អគារ ឬខណ្ឌ (AEON, Vattanac, Daun Penh)...'
                        : 'Search landmark, mall, or district (e.g. AEON, Vattanac)...'
                    }
                    className="w-full bg-neutral-50/80 border border-neutral-300 focus:bg-white focus:border-[#0284C7] focus:ring-1 focus:ring-[#0284C7] rounded-xl pl-10 pr-24 py-2.5 text-xs sm:text-sm text-neutral-900 placeholder:text-neutral-400 font-medium focus:outline-none transition-colors shadow-2xs"
                  />
                  {searchQuery && (
                    <button
                      type="button"
                      onClick={() => setSearchQuery('')}
                      className="absolute right-20 top-1/2 -translate-y-1/2 text-neutral-400 hover:text-neutral-700 p-1 cursor-pointer"
                      title="Clear search"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={handleRequestLocation}
                    disabled={isLocatingUser}
                    className="absolute right-1.5 top-1/2 -translate-y-1/2 px-2.5 py-1.5 rounded-lg bg-sky-50 hover:bg-sky-100 text-[#0F2A4A] border border-sky-200 font-bold text-xs flex items-center gap-1 cursor-pointer transition min-h-[34px] disabled:opacity-50"
                  >
                    <Crosshair className={`w-3.5 h-3.5 text-[#0284C7] ${isLocatingUser ? 'animate-spin' : ''}`} />
                    <span className="text-[11px] font-semibold">{isLocatingUser ? 'Locating...' : 'Near Me'}</span>
                  </button>
                </div>

                {/* Timing & Vehicle Controls + Quick Map/Navigation CTAs */}
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                  <button
                    type="button"
                    onClick={() => setShowSearchOptions(!showSearchOptions)}
                    className="flex items-center gap-1 text-neutral-600 hover:text-[#0F2A4A] font-medium cursor-pointer"
                  >
                    <SlidersHorizontal className="w-3 h-3 text-[#0284C7]" />
                    <span>{showSearchOptions ? 'Hide Timing & Vehicle' : 'Timing & Vehicle Options'}</span>
                    {showSearchOptions ? <ChevronUp className="w-3 h-3" /> : <ChevronDown className="w-3 h-3" />}
                  </button>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={onOpenMap}
                      className="px-2.5 py-1 rounded-lg bg-[#16A34A] hover:bg-[#15803D] text-white text-[11px] font-bold flex items-center gap-1 cursor-pointer transition"
                    >
                      <MapIcon className="w-3 h-3 text-emerald-100" />
                      <span>{lang === 'kh' ? 'បើកផែនទី' : 'Find Parking Map'}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setDriverTab('navigation');
                        navigateTo('/navigation');
                      }}
                      className="px-2.5 py-1 rounded-lg bg-sky-50 hover:bg-sky-100 text-[#0F2A4A] border border-sky-200 text-[11px] font-bold flex items-center gap-1 cursor-pointer transition"
                    >
                      <Navigation className="w-3 h-3 text-[#0284C7]" />
                      <span>{lang === 'kh' ? 'នាំផ្លូវ' : 'Navigation'}</span>
                    </button>
                  </div>
                </div>

                {showSearchOptions && (
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 pt-1.5 border-t border-neutral-100 animate-in fade-in">
                    <div>
                      <label className="block text-[11px] font-semibold text-neutral-600 mb-1">
                        {lang === 'kh' ? 'ពេលមកដល់' : 'Arrival Time'}
                      </label>
                      <select
                        value={arrivalSlot}
                        onChange={(e) => setArrivalSlot(e.target.value as any)}
                        className="w-full bg-white border border-neutral-300 rounded-lg px-2 py-1.5 text-xs text-neutral-900 font-medium focus:border-[#0284C7] focus:outline-none"
                      >
                        <option value="now">{lang === 'kh' ? 'ឥឡូវនេះ (ភ្លាមៗ)' : 'Arrive Now'}</option>
                        <option value="plus30">{lang === 'kh' ? 'ក្នុង ៣០ នាទី' : 'In 30 Minutes'}</option>
                        <option value="plus60">{lang === 'kh' ? 'ក្នុង ១ ម៉ោង' : 'In 1 Hour'}</option>
                        <option value="afternoon">{lang === 'kh' ? 'រសៀល (14:00)' : 'This Afternoon'}</option>
                        <option value="evening">{lang === 'kh' ? 'ល្ងាច (18:00)' : 'This Evening'}</option>
                      </select>
                    </div>

                    <div>
                      <label className="block text-[11px] font-semibold text-neutral-600 mb-1">
                        {lang === 'kh' ? 'រយៈពេលចត' : 'Duration'}
                      </label>
                      <select
                        value={durationHours}
                        onChange={(e) => setDurationHours(Number(e.target.value))}
                        className="w-full bg-white border border-neutral-300 rounded-lg px-2 py-1.5 text-xs text-neutral-900 font-medium focus:border-[#0284C7] focus:outline-none"
                      >
                        <option value={1}>1 {lang === 'kh' ? 'ម៉ោង' : 'Hour'}</option>
                        <option value={2}>2 {lang === 'kh' ? 'ម៉ោង' : 'Hours'}</option>
                        <option value={3}>3 {lang === 'kh' ? 'ម៉ោង' : 'Hours'}</option>
                        <option value={4}>4 {lang === 'kh' ? 'ម៉ោង' : 'Hours'}</option>
                        <option value={8}>8 {lang === 'kh' ? 'ម៉ោង (ពេញមួយថ្ងៃ)' : 'Full Day (8h)'}</option>
                        <option value={24}>24 {lang === 'kh' ? 'ម៉ោង (មួយយប់)' : 'Overnight (24h)'}</option>
                      </select>
                    </div>

                    <div>
                      <label className="block text-[11px] font-semibold text-neutral-600 mb-1">
                        {lang === 'kh' ? 'ប្រភេទយានយន្ត' : 'Vehicle Type'}
                      </label>
                      <select
                        value={vehicleFilter}
                        onChange={(e) => setVehicleFilter(e.target.value as any)}
                        className="w-full bg-white border border-neutral-300 rounded-lg px-2 py-1.5 text-xs text-neutral-900 font-medium focus:border-[#0284C7] focus:outline-none"
                      >
                        <option value="all">{lang === 'kh' ? 'គ្រប់ប្រភេទយានយន្ត' : 'All Vehicles'}</option>
                        <option value="car">{lang === 'kh' ? 'រថយន្ត (Sedan/SUV)' : 'Car / Sedan / SUV'}</option>
                        <option value="motorcycle">{lang === 'kh' ? 'ម៉ូតូ' : 'Motorcycle'}</option>
                        <option value="ev">{lang === 'kh' ? 'រថយន្ត EV' : 'Electric (EV)'}</option>
                      </select>
                    </div>
                  </div>
                )}
              </form>

              {/* Horizontal Scrollable Popular Phnom Penh Destinations */}
              <div className="pt-1">
                <div className="flex items-center gap-1.5 overflow-x-auto pb-1 no-scrollbar text-xs">
                  <span className="text-[11px] font-bold text-neutral-400 shrink-0 uppercase tracking-wider mr-1">
                    {lang === 'kh' ? 'គោលដៅ៖' : 'Nearby:'}
                  </span>
                  {POPULAR_DESTINATIONS.map((dest) => (
                    <button
                      key={dest.id}
                      type="button"
                      onClick={() => handleSelectQuickDestination(dest.query)}
                      className={`px-2.5 py-1 rounded-full border text-xs font-medium shrink-0 transition-colors cursor-pointer shadow-2xs flex items-center gap-1 ${
                        searchQuery.toLowerCase() === dest.query.toLowerCase()
                          ? 'bg-[#16A34A] text-white border-[#16A34A]'
                          : 'bg-neutral-50 hover:bg-emerald-50 border-neutral-200 text-neutral-700'
                      }`}
                    >
                      <span>{lang === 'kh' ? dest.nameKh : dest.name.split(' (')[0]}</span>
                    </button>
                  ))}
                </div>
              </div>

              {/* Mobile Selected Google Maps Location Card (Visible on mobile) */}
              <div className="lg:hidden pt-1">
                <div className="rounded-2xl border border-neutral-200/90 bg-neutral-50/70 p-3 shadow-2xs space-y-2.5">
                  <div className="flex items-center gap-3">
                    <div className="relative w-18 h-18 rounded-xl overflow-hidden shrink-0 bg-slate-900 border border-slate-200 shadow-2xs">
                      <img
                        key={`${heroLot?.id}-m-img`}
                        src={
                          (hasGoogleMapsApiKey &&
                            getGoogleMapParkingAreaUrl(
                              heroLot?.lat || 11.5695,
                              heroLot?.lng || 104.9218,
                              240,
                              240,
                              18,
                              'hybrid'
                            )) ||
                          getPhnomPenhSatelliteUrl(
                            heroLot?.lat || 11.5695,
                            heroLot?.lng || 104.9218,
                            240,
                            240,
                            18
                          )
                        }
                        alt={heroLot?.name ? `${heroLot.name} Phnom Penh satellite map` : 'Phnom Penh satellite map'}
                        referrerPolicy="no-referrer"
                        className="w-full h-full object-cover"
                        onError={(e) => {
                          const img = e.currentTarget;
                          const satUrl = getPhnomPenhSatelliteUrl(
                            heroLot?.lat || 11.5695,
                            heroLot?.lng || 104.9218,
                            240,
                            240,
                            18
                          );
                          if (!img.dataset.satTried && img.src !== satUrl) {
                            img.dataset.satTried = '1';
                            img.src = satUrl;
                          } else {
                            img.src = '/assets/images/city_center_garage_1793253328222.jpg';
                          }
                        }}
                      />
                      <div className="absolute top-1 left-1 bg-slate-950/85 text-[8px] font-black text-white px-1.5 py-0.5 rounded-full flex items-center gap-1 border border-white/20">
                        <span className="w-1.5 h-1.5 rounded-full bg-blue-400 animate-pulse" />
                        <span>Maps</span>
                      </div>
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-1.5 text-[10px] text-green-700 font-bold">
                        <span className="w-1.5 h-1.5 rounded-full bg-green-600" />
                        <span>{heroLot?.availableSpaces} {lang === 'kh' ? 'កន្លែងទំនេរ' : 'available'}</span>
                        <span className="text-neutral-300">·</span>
                        {heroLot && (heroLot.isFreeParking || heroLot.hourlyRate === 0) ? (
                          <span className="px-1.5 py-0.5 rounded bg-green-100 text-green-800 font-black uppercase">
                            FREE ($0.00)
                          </span>
                        ) : (
                          <span className="text-[#0F2A4A] font-mono">${heroLot?.hourlyRate.toFixed(2)}/hr</span>
                        )}
                      </div>
                      <h4 className="text-sm font-bold text-neutral-900 truncate mt-0.5">
                        {lang === 'kh' ? (heroLot?.nameKh || heroLot?.name) : heroLot?.name}
                      </h4>
                      <p className="text-[11px] text-neutral-500 truncate mt-0.5">
                        {heroLot?.district} · {heroLot?.address}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2 pt-1 border-t border-neutral-200/80">
                    <button
                      type="button"
                      onClick={() => {
                        if (heroLot) {
                          setSelectedLot(heroLot);
                          onSelectLot(heroLot);
                        }
                      }}
                      className="flex-1 py-1.5 px-2 rounded-lg bg-white border border-neutral-200 hover:bg-neutral-100 text-[#0F2A4A] text-xs font-bold transition text-center cursor-pointer"
                    >
                      {lang === 'kh' ? 'ព័ត៌មានលម្អិត' : 'View Map Details'}
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        if (heroLot) onReserveLot(heroLot);
                      }}
                      className="flex-1 py-1.5 px-2 rounded-lg bg-[#16A34A] hover:bg-[#15803D] text-white text-xs font-bold transition text-center shadow-2xs cursor-pointer"
                    >
                      {heroLot && (heroLot.isFreeParking || heroLot.hourlyRate === 0)
                        ? (lang === 'kh' ? 'ជ្រើសរើសឥតគិតថ្លៃ' : 'Select Free Bay')
                        : (lang === 'kh' ? 'កក់កន្លែង' : 'Book Bay')}
                    </button>
                  </div>
                </div>
              </div>

            </div>

            {/* Desktop Side Column: Live Interactive Map Showcase (Google Maps or Leaflet OpenStreetMap fallback) */}
            <div className="hidden lg:block lg:col-span-5 relative">
              <div className="relative w-full aspect-16/11 rounded-3xl overflow-hidden border border-neutral-200/90 bg-slate-950 shadow-xl group">
                {hasGoogleMapsApiKey || heroViewMode === 'streetview' ? (
                  <img
                    key={`${heroLot?.id}-${heroViewMode}`}
                    src={
                      hasGoogleMapsApiKey
                        ? heroViewMode === 'parking_area'
                          ? getGoogleMapParkingAreaUrl(heroLot?.lat || 11.5564, heroLot?.lng || 104.9282, 720, 460, 18, 'hybrid') || heroLot?.imageUrl
                          : heroViewMode === 'satellite'
                          ? getGoogleSatelliteMapUrl(heroLot?.lat || 11.5564, heroLot?.lng || 104.9282, 720, 460, 19) || heroLot?.imageUrl
                          : heroViewMode === 'roadmap'
                          ? getGoogleRoadmapParkingUrl(heroLot?.lat || 11.5564, heroLot?.lng || 104.9282, 720, 460, 17) || heroLot?.imageUrl
                          : getGoogleStreetViewUrl(heroLot?.lat || 11.5564, heroLot?.lng || 104.9282, 720, 460) || getGoogleMapParkingAreaUrl(heroLot?.lat || 11.5564, heroLot?.lng || 104.9282, 720, 460) || heroLot?.imageUrl
                        : heroLot?.imageUrl || '/assets/images/city_center_garage_1793253328222.jpg'
                    }
                    alt={heroLot ? `${heroLot.name} Map Location` : 'Parking Location'}
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-102"
                    onError={(e) => {
                      (e.target as HTMLImageElement).src = '/assets/images/city_center_garage_1793253328222.jpg';
                    }}
                  />
                ) : (
                  <LeafletPhnomPenhMap
                    lots={lots}
                    selectedLot={heroLot || null}
                    onSelectLot={(lot) => {
                      if (lot) {
                        setActiveHeroLotId(lot.id);
                        setSelectedLot(lot);
                      }
                    }}
                    userLocation={userLocation}
                    center={heroLot ? { lat: heroLot.lat, lng: heroLot.lng } : { lat: 11.5564, lng: 104.9282 }}
                    zoom={heroViewMode === 'satellite' ? 16 : 15}
                    mapType={heroViewMode === 'satellite' ? 'hybrid' : 'roadmap'}
                    variant="compact"
                    lang={lang}
                    className="w-full h-full"
                  />
                )}
                
                {/* Gradient Overlays */}
                <div className="absolute inset-0 z-15 bg-gradient-to-t from-slate-950/90 via-slate-950/20 to-black/35 pointer-events-none" />

                {/* Top Maps Badges & View Switcher */}
                <div className="absolute top-3.5 inset-x-3.5 flex items-center justify-between gap-2 z-20">
                  <div className="flex items-center gap-1.5">
                    <span className="px-2.5 py-1 rounded-full bg-slate-950/85 backdrop-blur-md text-white text-[11px] font-extrabold flex items-center gap-1.5 border border-white/20 shadow-md">
                      <span className="w-2 h-2 rounded-full bg-blue-400 animate-pulse" />
                      <span>{hasGoogleMapsApiKey ? 'Google Maps Live Location' : 'Phnom Penh Live Map'}</span>
                    </span>
                  </div>

                  {/* Mode Selector */}
                  <div className="flex items-center gap-0.5 bg-black/75 backdrop-blur-md p-1 rounded-full border border-white/20 shadow-lg">
                    <button
                      type="button"
                      onClick={() => setHeroViewMode('parking_area')}
                      className={`px-2 py-0.5 rounded-full text-[10px] font-bold transition cursor-pointer ${
                        heroViewMode === 'parking_area'
                          ? 'bg-blue-600 text-white shadow-xs'
                          : 'text-white/70 hover:text-white'
                      }`}
                      title="Google Maps Hybrid Parking Area"
                    >
                      Parking
                    </button>
                    <button
                      type="button"
                      onClick={() => setHeroViewMode('satellite')}
                      className={`px-2 py-0.5 rounded-full text-[10px] font-bold transition cursor-pointer ${
                        heroViewMode === 'satellite'
                          ? 'bg-amber-500 text-slate-950 shadow-xs'
                          : 'text-white/70 hover:text-white'
                      }`}
                      title="Google Maps Satellite Aerial"
                    >
                      Aerial
                    </button>
                    <button
                      type="button"
                      onClick={() => setHeroViewMode('roadmap')}
                      className={`px-2 py-0.5 rounded-full text-[10px] font-bold transition cursor-pointer ${
                        heroViewMode === 'roadmap'
                          ? 'bg-emerald-600 text-white shadow-xs'
                          : 'text-white/70 hover:text-white'
                      }`}
                      title="Google Maps Roadmap Access"
                    >
                      Road
                    </button>
                    <button
                      type="button"
                      onClick={() => setHeroViewMode('streetview')}
                      className={`px-2 py-0.5 rounded-full text-[10px] font-bold transition cursor-pointer ${
                        heroViewMode === 'streetview'
                          ? 'bg-rose-500 text-white shadow-xs'
                          : 'text-white/70 hover:text-white'
                      }`}
                      title="Google Maps Street View"
                    >
                      Street
                    </button>
                  </div>
                </div>

                {/* Bottom Hub Details Overlay with 1-click Book / Navigate */}
                {heroLot && (
                  <div className="absolute bottom-3.5 inset-x-3.5 text-white space-y-2 z-20">
                    <div className="flex items-center justify-between gap-2">
                      <div className="min-w-0">
                        <div className="flex items-center gap-2 text-[11px] text-emerald-300 font-mono">
                          <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" />
                          <span>{heroLot.availableSpaces} spaces available</span>
                          <span className="text-white/40">·</span>
                          <span className="text-blue-300 font-mono">{heroLot.lat.toFixed(4)}°N, {heroLot.lng.toFixed(4)}°E</span>
                        </div>
                        <h3 className="text-base font-black text-white truncate drop-shadow-sm mt-0.5">
                          {lang === 'kh' ? (heroLot.nameKh || heroLot.name) : heroLot.name}
                        </h3>
                        <p className="text-xs text-neutral-300 truncate">
                          {lang === 'kh' ? (heroLot.addressKh || heroLot.address) : heroLot.address}
                        </p>
                      </div>

                      {/* Pricing Tag */}
                      <div className="text-right shrink-0 bg-white/15 backdrop-blur-md px-2.5 py-1 rounded-xl border border-white/25">
                        {heroLot.isFreeParking || heroLot.hourlyRate === 0 ? (
                          <>
                            <span className="text-xs font-black text-green-300 block uppercase">
                              FREE ($0.00)
                            </span>
                            <span className="text-[10px] font-mono text-white/80 block">
                              {lang === 'kh' ? 'ឥតគិតថ្លៃ' : 'Public Lot'}
                            </span>
                          </>
                        ) : (
                          <>
                            <span className="text-xs font-mono font-black text-amber-300 block">
                              ${heroLot.hourlyRate.toFixed(2)}/hr
                            </span>
                            <span className="text-[10px] font-mono text-neutral-300 block">
                              {heroLot.hourlyRateKhr?.toLocaleString() || (heroLot.hourlyRate * 4000).toLocaleString()} ៛
                            </span>
                          </>
                        )}
                      </div>
                    </div>

                    <div className="flex items-center gap-2 pt-1">
                      <button
                        type="button"
                        onClick={() => {
                          setSelectedLot(heroLot);
                          onSelectLot(heroLot);
                        }}
                        className="py-1.5 px-3 rounded-lg bg-white/15 hover:bg-white/25 text-white text-xs font-bold transition cursor-pointer backdrop-blur-md border border-white/20 flex items-center gap-1.5"
                      >
                        <Compass className="w-3.5 h-3.5 text-sky-300" />
                        <span>View Details</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => startNavigationToLot(heroLot)}
                        className="py-1.5 px-3 rounded-lg bg-[#0284C7] hover:bg-sky-500 text-white text-xs font-bold transition cursor-pointer backdrop-blur-md flex items-center gap-1.5"
                      >
                        <Navigation className="w-3.5 h-3.5" />
                        <span>Navigate</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => onReserveLot(heroLot)}
                        className="ml-auto py-1.5 px-4 rounded-lg bg-white text-[#0F2A4A] hover:bg-sky-50 text-xs font-black transition cursor-pointer shadow-md flex items-center gap-1.5"
                      >
                        <Lock className="w-3.5 h-3.5 text-[#0284C7]" />
                        <span>{heroLot.isFreeParking || heroLot.hourlyRate === 0 ? 'Select Free' : 'Reserve Bay'}</span>
                      </button>
                    </div>
                  </div>
                )}
              </div>
            </div>

          </div>

          {/* Key Platform Highlights Bar (Cleanly placed below Hero interactive controls) */}
          <div className="pt-3 border-t border-neutral-100 grid grid-cols-2 sm:grid-cols-4 gap-2.5 sm:gap-3">
            <div className="flex items-center gap-2.5 p-2.5 rounded-xl bg-sky-50/50 border border-sky-100">
              <div className="w-8 h-8 rounded-lg bg-white text-[#0F2A4A] border border-sky-100 flex items-center justify-center shrink-0">
                <MapPin className="w-4 h-4 text-[#0284C7]" />
              </div>
              <div className="min-w-0">
                <div className="text-[11px] font-bold text-[#0F2A4A] truncate">
                  {lang === 'kh' ? 'ទីតាំងបានផ្ទៀងផ្ទាត់' : 'Verified Hubs'}
                </div>
                <div className="text-[10px] text-neutral-500 truncate">
                  {lang === 'kh' ? 'កូអរដោនេ GPS ពិតប្រាកដ' : 'Real-time GPS coordinates'}
                </div>
              </div>
            </div>

            <div className="flex items-center gap-2.5 p-2.5 rounded-xl bg-green-50/50 border border-green-100">
              <div className="w-8 h-8 rounded-lg bg-white text-green-700 border border-green-100 flex items-center justify-center shrink-0">
                <Sparkles className="w-4 h-4 text-green-600" />
              </div>
              <div className="min-w-0">
                <div className="text-[11px] font-bold text-[#0F2A4A] truncate">
                  {lang === 'kh' ? 'ចំណតសាធារណៈឥតគិតថ្លៃ' : 'FREE Public Parking'}
                </div>
                <div className="text-[10px] text-neutral-500 truncate">
                  {lang === 'kh' ? 'កន្លែងទំនេរផ្ទាល់ $0.00' : 'Live green spaces · $0.00'}
                </div>
              </div>
            </div>

            <div className="flex items-center gap-2.5 p-2.5 rounded-xl bg-sky-50/50 border border-sky-100">
              <div className="w-8 h-8 rounded-lg bg-white text-[#0F2A4A] border border-sky-100 flex items-center justify-center shrink-0">
                <Navigation className="w-4 h-4 text-[#0284C7]" />
              </div>
              <div className="min-w-0">
                <div className="text-[11px] font-bold text-[#0F2A4A] truncate">
                  {lang === 'kh' ? 'មធ្យោបាយធ្វើដំណើរ ៤ ប្រភេទ' : '4-Mode Navigation'}
                </div>
                <div className="text-[10px] text-neutral-500 truncate">
                  {lang === 'kh' ? 'ដើរ · ម៉ូតូ · រថយន្ត · កង់' : 'Walk · Moto · Car · Bicycle'}
                </div>
              </div>
            </div>

            <div className="flex items-center gap-2.5 p-2.5 rounded-xl bg-sky-50/50 border border-sky-100">
              <div className="w-8 h-8 rounded-lg bg-white text-[#0F2A4A] border border-sky-100 flex items-center justify-center shrink-0">
                <ShieldCheck className="w-4 h-4 text-[#0284C7]" />
              </div>
              <div className="min-w-0">
                <div className="text-[11px] font-bold text-[#0F2A4A] truncate">
                  {lang === 'kh' ? 'ងាយស្រួលសម្រាប់អ្នកពិការ' : 'Accessible Routes'}
                </div>
                <div className="text-[10px] text-neutral-500 truncate">
                  {lang === 'kh' ? 'អក្សរធំ & ច្រកជម្រាលគ្មានកាំជណ្តើរ' : 'Step-free & large-text support'}
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 3.5. FREE PUBLIC PARKING & FEATURED PHNOM PENH HUBS */}
      <section className="bg-white border-b border-neutral-200 py-6 px-4 sm:px-6 lg:px-8">
        <div className="max-w-7xl mx-auto space-y-6">
          {/* FREE Public Parking Strip */}
          {lots.some((l) => l.isFreeParking || l.hourlyRate === 0) && (
            <div className="rounded-2xl border border-green-200 bg-green-50/50 p-4 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <div>
                  <div className="flex items-center gap-1.5 text-xs font-extrabold text-green-700">
                    <span className="w-2 h-2 rounded-full bg-green-600" />
                    <span>{lang === 'kh' ? 'ចំណតសាធារណៈឥតគិតថ្លៃ ($0.00)' : 'FREE Public Parking ($0.00) in Phnom Penh'}</span>
                  </div>
                  <p className="text-xs text-neutral-600 mt-0.5">
                    {lang === 'kh'
                      ? 'ជ្រើសរើសកន្លែងទំនេរពណ៌បៃតង និងចាប់ផ្តើមនាំផ្លូវដោយឥតគិតថ្លៃ'
                      : 'Select any green available bay and start guided navigation with zero parking fee'}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={onOpenMap}
                  className="text-xs font-bold text-[#0F2A4A] hover:text-[#0284C7] flex items-center gap-1 cursor-pointer shrink-0"
                >
                  <span>{lang === 'kh' ? 'មើលទាំងអស់' : 'Open Map'}</span>
                  <ChevronRight className="w-3.5 h-3.5" />
                </button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                {lots
                  .filter((l) => l.isFreeParking || l.hourlyRate === 0)
                  .slice(0, 4)
                  .map((freeLot) => (
                    <div
                      key={freeLot.id}
                      onClick={() => {
                        setActiveHeroLotId(freeLot.id);
                        setSelectedLot(freeLot);
                        onSelectLot(freeLot);
                      }}
                      className="rounded-xl bg-white border border-green-200 hover:border-green-400 p-3 shadow-2xs transition cursor-pointer flex flex-col justify-between gap-2"
                    >
                      <div className="space-y-1">
                        <div className="flex items-center justify-between gap-1">
                          <span className="px-2 py-0.5 rounded-full bg-green-600 text-white text-[10px] font-black uppercase">
                            FREE · $0.00
                          </span>
                          <span className="text-[11px] font-bold text-green-700">
                            {freeLot.availableSpaces} {lang === 'kh' ? 'ទំនេរ' : 'free'}
                          </span>
                        </div>
                        <h4 className="text-xs sm:text-sm font-bold text-[#0F2A4A] truncate">
                          {lang === 'kh' ? (freeLot.nameKh || freeLot.name) : freeLot.name}
                        </h4>
                        <p className="text-[11px] text-neutral-500 truncate">{freeLot.district}</p>
                      </div>
                      <div className="flex items-center gap-1.5 pt-1 border-t border-neutral-100">
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            onReserveLot(freeLot);
                          }}
                          className="flex-1 py-1.5 px-2 rounded-lg bg-[#16A34A] hover:bg-[#15803D] text-white text-[11px] font-bold cursor-pointer transition"
                        >
                          {lang === 'kh' ? 'ជ្រើសរើសកន្លែង' : 'Select Free Bay'}
                        </button>
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            setSelectedLot(freeLot);
                            startNavigationToLot(freeLot);
                          }}
                          className="py-1.5 px-2.5 rounded-lg bg-sky-50 hover:bg-sky-100 text-[#0284C7] border border-sky-200 text-[11px] font-bold cursor-pointer transition flex items-center gap-1"
                          title="Navigate"
                        >
                          <Navigation className="w-3 h-3" />
                        </button>
                      </div>
                    </div>
                  ))}
              </div>
            </div>
          )}

          {/* Featured Flagship Hubs (Google Maps Verified) */}
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <div>
                <div className="flex items-center gap-1.5 text-xs font-bold text-[#0284C7]">
                  <Award className="w-4 h-4" />
                  <span>Flagship Parking Hubs</span>
                  <span className="text-neutral-300">·</span>
                  <span className="text-neutral-500 font-normal">Phnom Penh Network</span>
                </div>
                <h3 className="text-lg font-bold text-[#0F2A4A] mt-0.5">
                  {lang === 'kh' ? 'ចំណតរថយន្តលំដាប់ខ្ពស់ប្រចាំរាជធានី' : 'Premier City Parking Facilities'}
                </h3>
              </div>

              <button
                type="button"
                onClick={onOpenMap}
                className="text-xs font-bold text-[#0284C7] hover:underline flex items-center gap-1 cursor-pointer"
              >
                <span>View All on Map</span>
                <ChevronRight className="w-3.5 h-3.5" />
              </button>
            </div>

            {/* Horizontal Grid of 4 Premier Hubs */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              {lots.slice(0, 4).map((lot) => {
                const isSelected = heroLot?.id === lot.id;
                const isFree = Boolean(lot.isFreeParking || lot.hourlyRate === 0);
                return (
                  <div
                    key={lot.id}
                    onClick={() => {
                      setActiveHeroLotId(lot.id);
                      setSelectedLot(lot);
                    }}
                    className={`rounded-2xl border bg-white overflow-hidden transition-all duration-200 cursor-pointer flex flex-col justify-between group shadow-2xs hover:shadow-md ${
                      isSelected
                        ? 'border-[#0284C7] ring-2 ring-[#0284C7]/20'
                        : 'border-neutral-200 hover:border-sky-300'
                    }`}
                  >
                    <div>
                      {/* Image Thumbnail with Google Maps Parking Area imagery */}
                      <div className="relative w-full h-32 bg-slate-950 overflow-hidden">
                        <img
                          src={
                            (hasGoogleMapsApiKey &&
                              getGoogleMapParkingAreaUrl(lot.lat, lot.lng, 480, 260, 18, 'hybrid')) ||
                            getPhnomPenhSatelliteUrl(lot.lat, lot.lng, 480, 260, 18)
                          }
                          alt={`${lot.name} Phnom Penh satellite map`}
                          referrerPolicy="no-referrer"
                          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                          onError={(e) => {
                            const img = e.currentTarget;
                            const satUrl = getPhnomPenhSatelliteUrl(lot.lat, lot.lng, 480, 260, 18);
                            if (!img.dataset.satTried && img.src !== satUrl) {
                              img.dataset.satTried = '1';
                              img.src = satUrl;
                            } else {
                              img.src = getFallbackBuildingImage(lot.name);
                            }
                          }}
                        />
                        <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-transparent" />
                        
                        {/* Maps indicator tag */}
                        <div className="absolute top-2 left-2 bg-slate-950/85 backdrop-blur-xs text-white text-[9px] font-black px-2 py-0.5 rounded-full flex items-center gap-1 border border-white/20 max-w-[55%] truncate z-10 shadow-xs">
                          <span className="w-1.5 h-1.5 rounded-full bg-sky-400 animate-pulse shrink-0" />
                          <span className="truncate">{hasGoogleMapsApiKey ? 'Google Maps' : 'Satellite Map'}</span>
                        </div>

                        {/* Price tag */}
                        <div className={`absolute top-2 right-2 text-[11px] font-black px-2 py-0.5 rounded-md font-mono shadow-2xs shrink-0 z-10 ${
                          isFree
                            ? 'bg-green-600 text-white'
                            : 'bg-white/95 backdrop-blur-xs text-[#0F2A4A]'
                        }`}>
                          {isFree ? 'FREE ($0.00)' : `$${lot.hourlyRate.toFixed(2)}/hr`}
                        </div>

                        {/* Available spots indicator */}
                        <div className="absolute bottom-2 left-2 flex items-center gap-1.5 bg-black/65 backdrop-blur-xs text-white text-[10px] font-bold px-2 py-0.5 rounded-md">
                          <span className={`w-1.5 h-1.5 rounded-full ${
                            lot.availableSpaces === 0
                              ? 'bg-red-500'
                              : lot.availableSpaces <= 5
                              ? 'bg-orange-400'
                              : 'bg-green-400'
                          }`} />
                          <span>{lot.availableSpaces} {lang === 'kh' ? 'ទំនេរ' : 'spots free'}</span>
                        </div>
                      </div>

                      {/* Card Body */}
                      <div className="p-3 space-y-1">
                        <div className="text-[10px] font-mono text-neutral-400 uppercase tracking-wider">
                          {lot.district} · {lot.levels[0] || 'Covered'}
                        </div>
                        <h4 className="text-sm font-bold text-[#0F2A4A] truncate group-hover:text-[#0284C7] transition-colors">
                          {lang === 'kh' ? (lot.nameKh || lot.name) : lot.name}
                        </h4>
                        <p className="text-[11px] text-neutral-500 truncate">
                          {lang === 'kh' ? (lot.addressKh || lot.address) : lot.address}
                        </p>
                      </div>
                    </div>

                    <div className="p-3 pt-0 flex items-center gap-2">
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          setSelectedLot(lot);
                          onSelectLot(lot);
                        }}
                        className="py-1.5 px-2.5 rounded-lg border border-neutral-200 hover:bg-neutral-50 text-[#0F2A4A] text-xs font-bold transition text-center flex-1 cursor-pointer"
                      >
                        Details
                      </button>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          onReserveLot(lot);
                        }}
                        className="py-1.5 px-3 rounded-lg bg-[#16A34A] hover:bg-[#15803D] text-white text-xs font-bold transition text-center flex-1 shadow-2xs flex items-center justify-center gap-1 cursor-pointer"
                      >
                        <Lock className="w-3 h-3 text-emerald-100" />
                        <span>{isFree ? 'Select Free' : 'Reserve'}</span>
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </section>



      {/* 6. HOW IT WORKS: FIND · SELECT · BOOK · PARK */}
      <section className="bg-white border-t border-b border-neutral-200 py-14 px-4 sm:px-6 lg:px-8">
        <div className="max-w-7xl mx-auto space-y-10">
          <div className="text-center max-w-2xl mx-auto space-y-2">
            <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-neutral-900">
              {lang === 'kh' ? 'របៀបដំណើរការនៃការកក់ចំណត' : 'How ParkEase Works'}
            </h2>
            <p className="text-xs sm:text-sm text-neutral-500 font-normal">
              {lang === 'kh'
                ? '៤ ជំហានងាយៗដើម្បីទទួលបានកន្លែងចតរថយន្តដោយសុវត្ថិភាព និងរហ័សទាន់ចិត្ត'
                : 'Four transparent steps to discover, reserve, and enter parking facilities across Phnom Penh.'}
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            
            {/* Step 1: Find */}
            <div className="p-6 rounded-xl border border-neutral-200 bg-neutral-50/50 space-y-3">
              <div className="text-xs font-mono font-bold text-[#0284C7]">01. FIND</div>
              <h3 className="text-base font-bold text-[#0F2A4A]">
                {lang === 'kh' ? 'ស្វែងរកទីតាំង' : 'Discover Facilities'}
              </h3>
              <p className="text-xs text-neutral-600 leading-relaxed">
                {lang === 'kh'
                  ? 'ស្វែងរកតាមឈ្មោះផ្សារ អគារ ឬគោលដៅពេញនិយមក្នុងរាជធានីភ្នំពេញ។'
                  : 'Search by landmark, mall, or district to view verified paid and FREE parking near your destination.'}
              </p>
            </div>

            {/* Step 2: Select */}
            <div className="p-6 rounded-xl border border-neutral-200 bg-neutral-50/50 space-y-3">
              <div className="text-xs font-mono font-bold text-[#0284C7]">02. SELECT</div>
              <h3 className="text-base font-bold text-[#0F2A4A]">
                {lang === 'kh' ? 'ជ្រើសរើសចំណត' : 'Compare Rates & Amenities'}
              </h3>
              <p className="text-xs text-neutral-600 leading-relaxed">
                {lang === 'kh'
                  ? 'ប្រៀបធៀបតម្លៃតាមម៉ោង កន្លែងទំនេរជាក់ស្តែង និងសេវាបន្ថែមដូចជា ដំបូល ឬកន្លែងសាក EV។'
                  : 'Check transparent hourly pricing, green free spaces, covered floors, and wheelchair-accessible bays.'}
              </p>
            </div>

            {/* Step 3: Book */}
            <div className="p-6 rounded-xl border border-neutral-200 bg-neutral-50/50 space-y-3">
              <div className="text-xs font-mono font-bold text-[#0284C7]">03. BOOK</div>
              <h3 className="text-base font-bold text-[#0F2A4A]">
                {lang === 'kh' ? 'កក់កន្លែងទុកមុន' : 'Confirm & Calculate Route'}
              </h3>
              <p className="text-xs text-neutral-600 leading-relaxed">
                {lang === 'kh'
                  ? 'កក់កន្លែងចតភ្លាមៗជាមួយ ABA KHQR ឬជ្រើសរើសចំណតសាធារណៈឥតគិតថ្លៃ។'
                  : 'Confirm FREE or paid bays and auto-calculate distance and ETA for Walking, Motorcycle, Car, or Bicycle.'}
              </p>
            </div>

            {/* Step 4: Park */}
            <div className="p-6 rounded-xl border border-neutral-200 bg-neutral-50/50 space-y-3">
              <div className="text-xs font-mono font-bold text-[#0284C7]">04. PARK</div>
              <h3 className="text-base font-bold text-[#0F2A4A]">
                {lang === 'kh' ? 'ចូលចតដោយរលូន' : 'Turn-by-Turn Navigation'}
              </h3>
              <p className="text-xs text-neutral-600 leading-relaxed">
                {lang === 'kh'
                  ? 'ប្រើការនាំផ្លូវផ្ទាល់ ឬបើក Google Maps ទៅកាន់ច្រកចូលចំណតរថយន្តដោយរលូន។'
                  : 'Follow step-by-step directions or launch Google Maps straight to the parking entrance.'}
              </p>
            </div>

          </div>
        </div>
      </section>

      {/* 7. TRUST SECTION: PAYMENT, CANCELLATION & SUPPORT */}
      <section className="bg-neutral-50 border-b border-neutral-200 py-14 px-4 sm:px-6 lg:px-8">
        <div className="max-w-7xl mx-auto space-y-10">
          <div className="text-center max-w-2xl mx-auto space-y-2">
            <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-[#0F2A4A]">
              {lang === 'kh' ? 'ការធានាសុវត្ថិភាព និងភាពងាយស្រួល' : 'Transparent, Safe & Reliable'}
            </h2>
            <p className="text-xs sm:text-sm text-neutral-500 font-normal">
              {lang === 'kh'
                ? 'ព័ត៌មានជាក់ស្តែងអំពីការលុបការកក់ ការទូទាត់ និងសេវាជំនួយអតិថិជន'
                : 'Accurate policies on local payments, free cancellation, digital passes, and verified customer assistance.'}
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            
            {/* Free Cancellation */}
            <div className="p-6 rounded-xl bg-white border border-neutral-200 shadow-2xs space-y-3">
              <div className="w-9 h-9 rounded-lg bg-sky-50 text-[#0284C7] flex items-center justify-center">
                <RotateCcw className="w-4 h-4 text-[#0284C7]" />
              </div>
              <h3 className="text-sm font-bold text-[#0F2A4A]">
                {lang === 'kh' ? 'ការលុបការកក់ដោយឥតគិតថ្លៃ' : 'Free Cancellation'}
              </h3>
              <p className="text-xs text-neutral-600 leading-relaxed">
                {lang === 'kh'
                  ? 'អ្នកអាចលុបការកក់មុនពេលមកដល់ ១៥ នាទី ដើម្បីទទួលបានប្រាក់សំណង ១០០% ភ្លាមៗ។'
                  : 'Cancel up to 15 minutes before your scheduled arrival time for a 100% instant refund.'}
              </p>
            </div>

            {/* Local Payments */}
            <div className="p-6 rounded-xl bg-white border border-neutral-200 shadow-2xs space-y-3">
              <div className="w-9 h-9 rounded-lg bg-sky-50 text-[#0284C7] flex items-center justify-center">
                <CreditCard className="w-4 h-4 text-[#0284C7]" />
              </div>
              <h3 className="text-sm font-bold text-[#0F2A4A]">
                {lang === 'kh' ? 'ការទូទាត់ ABA KHQR & Bakong' : 'ABA KHQR & Bakong'}
              </h3>
              <p className="text-xs text-neutral-600 leading-relaxed">
                {lang === 'kh'
                  ? 'គាំទ្រការស្កេន KHQR ពីគ្រប់ធនាគារក្នុងស្រុក (ABA, Acleda, Wing) ឬទូទាត់សាច់ប្រាក់នៅច្រកទ្វារ។'
                  : 'Pay seamlessly with KHQR, ABA Mobile, Wing, Acleda, or choose FREE $0.00 public parking.'}
              </p>
            </div>

            {/* Smart Digital Pass */}
            <div className="p-6 rounded-xl bg-white border border-neutral-200 shadow-2xs space-y-3">
              <div className="w-9 h-9 rounded-lg bg-sky-50 text-[#0284C7] flex items-center justify-center">
                <QrCode className="w-4 h-4 text-[#0284C7]" />
              </div>
              <h3 className="text-sm font-bold text-[#0F2A4A]">
                {lang === 'kh' ? 'សំបុត្រឌីជីថលឆ្លាតវៃ' : 'LPR & Digital QR Pass'}
              </h3>
              <p className="text-xs text-neutral-600 leading-relaxed">
                {lang === 'kh'
                  ? 'កាមេរ៉ាស្កេនស្លាកលេខរថយន្តដោយស្វ័យប្រវត្តិ ឬស្កេនកូដ QR ពីទូរស័ព្ទរបស់អ្នក។'
                  : 'Camera license plate recognition opens barriers automatically, with contactless QR backup.'}
              </p>
            </div>

            {/* Telegram Alerts & Support */}
            <div className="p-6 rounded-xl bg-white border border-neutral-200 shadow-2xs space-y-3">
              <div className="w-9 h-9 rounded-lg bg-sky-50 text-[#0284C7] flex items-center justify-center">
                <MessageSquare className="w-4 h-4 text-[#0284C7]" />
              </div>
              <h3 className="text-sm font-bold text-[#0F2A4A]">
                {lang === 'kh' ? 'ការដាស់តឿនតាម Telegram' : 'Telegram Bot Reminders'}
              </h3>
              <p className="text-xs text-neutral-600 leading-relaxed">
                {lang === 'kh'
                  ? 'ទទួលបានការដាស់តឿនមុនពេលផុតម៉ោងចត និងបន្ថែមម៉ោងដោយចុចតែម្តងតាម Telegram Bot។'
                  : 'Receive advance warnings before your time expires and extend parking in one tap via Telegram.'}
              </p>
            </div>

          </div>
        </div>
      </section>

      {/* 8. FOOTER: HELP, PRIVACY, TERMS, OPERATOR REGISTRATION & CONTACT */}
      <footer className="bg-neutral-900 text-neutral-400 text-xs py-12 px-4 sm:px-6 lg:px-8 border-t border-neutral-800 mt-auto">
        <div className="max-w-7xl mx-auto space-y-8">
          
          {/* Main Footer Row */}
          <div className="grid grid-cols-1 md:grid-cols-12 gap-8 pb-8 border-b border-neutral-800">
            {/* Brand column */}
            <div className="md:col-span-5 space-y-3">
              <div className="flex items-center gap-2">
                <div className="w-7 h-7 rounded-md bg-white overflow-hidden flex items-center justify-center shadow-xs shrink-0">
                  <img
                    src="/assets/logo-white.png?v=2"
                    alt="Smart Parking"
                    className="w-full h-full object-contain bg-white"
                  />
                </div>
                <span className="font-bold text-base text-white tracking-tight">ParkEase Cambodia</span>
              </div>
              <p className="text-neutral-400 text-xs leading-relaxed max-w-sm">
                {lang === 'kh'
                  ? 'បណ្តាញចំណតរថយន្តឆ្លាតវៃ រាជធានីភ្នំពេញ ប្រទេសកម្ពុជា។ ផ្តល់ភាពងាយស្រួល តម្លាភាព និងសុវត្ថិភាពខ្ពស់។'
                  : 'Licensed parking discovery and digital barrier automation across Phnom Penh. Built for drivers, operators, and commercial facilities.'}
              </p>
              <div className="flex items-center gap-2 text-[11px] text-neutral-400 font-mono">
                <span>Support: +855 (0) 23 888 999</span>
                <span>·</span>
                <span>Telegram: @ParkEaseKH_Bot</span>
              </div>
            </div>

            {/* Quick Links Column */}
            <div className="md:col-span-3 space-y-2">
              <div className="text-xs font-semibold text-neutral-200 uppercase tracking-wider mb-2">
                {lang === 'kh' ? 'រុករក' : 'Navigation'}
              </div>
              <ul className="space-y-1.5 text-xs text-neutral-400">
                <li>
                  <button onClick={onOpenMap} className="hover:text-white transition-colors cursor-pointer">
                    {lang === 'kh' ? 'ផែនទីចំណតពេញ' : 'Explore Parking Map'}
                  </button>
                </li>
                <li>
                  <button onClick={onOpenBookings} className="hover:text-white transition-colors cursor-pointer">
                    {lang === 'kh' ? 'ការកក់របស់ខ្ញុំ' : 'My Active Bookings'}
                  </button>
                </li>
                <li>
                  <button onClick={onOpenProfile} className="hover:text-white transition-colors cursor-pointer">
                    {lang === 'kh' ? 'គណនីអ្នកបើកបរ' : 'Driver Account & Wallet'}
                  </button>
                </li>
                <li>
                  <button
                    onClick={() => {
                      setDriverTab('navigation');
                      navigateTo('/navigation');
                    }}
                    className="hover:text-white transition-colors cursor-pointer"
                  >
                    {lang === 'kh' ? 'នាំផ្លូវទៅកាន់ចំណត' : 'Smart Navigation'}
                  </button>
                </li>
                <li>
                  <button onClick={() => setRole('docs')} className="hover:text-white transition-colors cursor-pointer">
                    {lang === 'kh' ? 'ឯកសារបច្ចេកទេស' : 'System Architecture & API'}
                  </button>
                </li>
              </ul>
            </div>

            {/* Operator Registration & Legal Column */}
            <div className="md:col-span-4 space-y-3">
              <div className="text-xs font-semibold text-neutral-200 uppercase tracking-wider mb-2">
                {lang === 'kh' ? 'សម្រាប់ម្ចាស់ចំណត' : 'Facility Operators'}
              </div>
              <p className="text-xs text-neutral-400 leading-relaxed">
                {lang === 'kh'
                  ? 'គ្រប់គ្រងចំណតរថយន្តរបស់អ្នកជាមួយរបាំងស្វ័យប្រវត្តិ LPR និងការទូទាត់ KHQR។'
                  : 'Monetize commercial parking spaces, manage bay telemetry, and automate barriers with KHQR payouts.'}
              </p>
              <button
                onClick={() => setRole('operator')}
                className="rounded-md bg-[#0284C7] hover:bg-sky-500 text-white px-3.5 py-2 text-xs font-semibold transition-colors cursor-pointer inline-flex items-center gap-1.5"
              >
                <span>{lang === 'kh' ? 'ចូលទៅកាន់ Operator Portal' : 'Open Operator Portal'}</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>

              <div className="flex items-center gap-3 pt-2 text-[11px] text-neutral-500">
                <button
                  onClick={() => setIsPolicyModalOpen('terms')}
                  className="hover:text-neutral-300 underline cursor-pointer"
                >
                  {lang === 'kh' ? 'លក្ខខណ្ឌប្រើប្រាស់' : 'Terms of Service'}
                </button>
                <span>·</span>
                <button
                  onClick={() => setIsPolicyModalOpen('privacy')}
                  className="hover:text-neutral-300 underline cursor-pointer"
                >
                  {lang === 'kh' ? 'គោលការណ៍ឯកជនភាព' : 'Privacy Policy'}
                </button>
                <span>·</span>
                <button
                  onClick={() => setIsPolicyModalOpen('support')}
                  className="hover:text-neutral-300 underline cursor-pointer"
                >
                  {lang === 'kh' ? 'សេវាជំនួយ' : 'Customer Support'}
                </button>
              </div>
            </div>
          </div>

          {/* Copyright & Subtext */}
          <div className="flex flex-col sm:flex-row items-center justify-between gap-3 text-[11px] text-neutral-500">
            <div>
              © 2026 ParkEase. Designed for Phnom Penh mobility. All rights reserved.
            </div>
            <div className="flex items-center gap-3">
              <span>{lang === 'kh' ? 'សេវាជំនួយ ២៤/៧ តាម Telegram Bot' : '24/7 Verified Support via Telegram Bot'}</span>
            </div>
          </div>

        </div>
      </footer>

      {/* POLICY & LEGAL MODAL (Terms / Privacy / Support) */}
      {isPolicyModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-xs">
          <div className="relative w-full max-w-lg rounded-xl border border-neutral-200 bg-white p-6 shadow-xl space-y-4">
            <div className="flex items-center justify-between border-b border-neutral-200 pb-3">
              <h3 className="text-sm font-bold text-neutral-900">
                {isPolicyModalOpen === 'terms' && (lang === 'kh' ? 'លក្ខខណ្ឌប្រើប្រាស់' : 'Terms of Service')}
                {isPolicyModalOpen === 'privacy' && (lang === 'kh' ? 'គោលការណ៍ឯកជនភាព' : 'Privacy Policy')}
                {isPolicyModalOpen === 'support' && (lang === 'kh' ? 'សេវាជំនួយអតិថិជន' : 'Customer Support')}
              </h3>
              <button
                onClick={() => setIsPolicyModalOpen(null)}
                className="text-neutral-400 hover:text-neutral-700 p-1"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="text-xs text-neutral-600 space-y-3 max-h-72 overflow-y-auto leading-relaxed">
              {isPolicyModalOpen === 'terms' && (
                <>
                  <p>
                    By using ParkEase Cambodia, drivers agree to park only in designated bays within licensed facilities. All reservations are guaranteed upon payment confirmation.
                  </p>
                  <p>
                    <strong>Cancellations:</strong> Free cancellation is granted up to 15 minutes before the scheduled arrival time. Refunds are processed immediately to your original payment method.
                  </p>
                  <p>
                    <strong>Overstay Policy:</strong> Standard hourly rates apply for overstays. Operators may enforce grace periods of 10 to 15 minutes before assessing overtime rates.
                  </p>
                </>
              )}

              {isPolicyModalOpen === 'privacy' && (
                <>
                  <p>
                    ParkEase stores your license plate number and booking timestamps solely to facilitate automated gate barrier access and dispute resolution.
                  </p>
                  <p>
                    Location data is accessed only when you explicitly select "Near Me" to locate nearby parking bays and is never sold to third parties.
                  </p>
                  <p>
                    Payment transactions are processed securely via Cambodian national Bakong KHQR and encrypted merchant gateways.
                  </p>
                </>
              )}

              {isPolicyModalOpen === 'support' && (
                <>
                  <p>
                    Our customer support team is available 24/7 to assist with gate entry issues, booking extensions, and payment inquiries.
                  </p>
                  <div className="p-3 bg-neutral-50 rounded-lg space-y-1.5 font-mono text-[11px]">
                    <div><strong>Hotline:</strong> +855 (0) 23 888 999</div>
                    <div><strong>Telegram Bot:</strong> @ParkEaseKH_Bot</div>
                    <div><strong>Email:</strong> support@parkease.com.kh</div>
                    <div><strong>Location:</strong> Daun Penh, Phnom Penh, Cambodia</div>
                  </div>
                </>
              )}
            </div>

            <div className="pt-3 border-t border-neutral-100 flex justify-end">
              <button
                onClick={() => setIsPolicyModalOpen(null)}
                className="rounded-md bg-neutral-900 px-4 py-1.5 text-xs font-semibold text-white hover:bg-neutral-800 transition-colors"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

    </div>
  );
};
