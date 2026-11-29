import React, { useState, useMemo, useEffect, useRef } from 'react';
import {
  Map,
  useMap,
  AdvancedMarker
} from '@vis.gl/react-google-maps';
import { useParking } from '../../context/ParkingContext';
import { ParkingLot } from '../../types';
import { LeafletPhnomPenhMap } from '../driver/LeafletPhnomPenhMap';
import {
  Search,
  SlidersHorizontal,
  MapPin,
  Star,
  Home,
  Calendar,
  Clock,
  User,
  Navigation,
  Check,
  X,
  Compass,
  ArrowUpRight,
  Crosshair,
  Layers,
  Car,
  IdCard,
  Ticket
} from 'lucide-react';
import { navigateTo } from '../../services/router';

interface ParkEaseFindParkingViewProps {
  onSelectGarage: (lot: ParkingLot) => void;
  onOpenBookings: () => void;
  onOpenActivity: () => void;
  onOpenProfile: () => void;
  onBackToWelcome?: () => void;
  currentActiveTab?: 'home' | 'bookings' | 'activity' | 'profile';
}

// Controller to smoothly pan & zoom Google Map when search or selection changes
function MapCameraController({
  center,
  zoom
}: {
  center: { lat: number; lng: number };
  zoom: number;
}) {
  const map = useMap();

  useEffect(() => {
    if (!map) return;
    map.panTo(center);
    map.setZoom(zoom);
  }, [map, center.lat, center.lng, zoom]);

  return null;
}

// Optional Google Maps Live Traffic Layer
function GoogleTrafficLayer({ enabled }: { enabled: boolean }) {
  const map = useMap();
  const trafficLayerRef = useRef<google.maps.TrafficLayer | null>(null);

  useEffect(() => {
    if (!map) return;
    if (enabled) {
      if (!trafficLayerRef.current) {
        trafficLayerRef.current = new google.maps.TrafficLayer();
      }
      trafficLayerRef.current.setMap(map);
    } else {
      if (trafficLayerRef.current) {
        trafficLayerRef.current.setMap(null);
      }
    }

    return () => {
      if (trafficLayerRef.current) {
        trafficLayerRef.current.setMap(null);
      }
    };
  }, [map, enabled]);

  return null;
}

const POPULAR_SEARCH_PRESETS = [
  { label: 'Downtown / City Center', query: 'City Center' },
  { label: 'Riverfront Promenade', query: 'Riverfront' },
  { label: 'Metro Mall District', query: 'Metro Mall' },
  { label: 'AEON Mall 1', query: 'AEON Mall 1' },
  { label: 'Vattanac Capital', query: 'Vattanac' }
];

export const ParkEaseFindParkingView: React.FC<ParkEaseFindParkingViewProps> = ({
  onSelectGarage,
  onOpenBookings,
  onOpenActivity,
  onOpenProfile,
  onBackToWelcome,
  currentActiveTab = 'home'
}) => {
  const {
    lots,
    selectedLot,
    setSelectedLot,
    userLocation,
    setDriverTab,
    lang,
    t,
    userSubscription,
    activeBooking
  } = useParking();

  const [searchQuery, setSearchQuery] = useState('');
  const [filterType, setFilterType] = useState<'near_me' | 'indoor' | 'outdoor' | 'all'>('near_me');
  const [isFilterSheetOpen, setIsFilterSheetOpen] = useState(false);
  const [isTrafficEnabled, setIsTrafficEnabled] = useState(false);
  const [showSearchSuggestions, setShowSearchSuggestions] = useState(false);

  // Map viewport center and zoom state
  const [mapCenter, setMapCenter] = useState<{ lat: number; lng: number }>({
    lat: userLocation?.lat || 11.5564,
    lng: userLocation?.lng || 104.9282
  });
  const [mapZoom, setMapZoom] = useState<number>(13);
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
  const useGoogleMap =
    Boolean(rawGoogleMapsKey) &&
    rawGoogleMapsKey !== 'your_key_here' &&
    rawGoogleMapsKey !== 'your_google_maps_api_key_here' &&
    !mapsAuthFailed;

  // Filter lots based on query and quick filters
  const filteredLots = useMemo(() => {
    return lots.filter((lot) => {
      const matchSearch =
        lot.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        lot.address.toLowerCase().includes(searchQuery.toLowerCase()) ||
        lot.district.toLowerCase().includes(searchQuery.toLowerCase());

      if (!matchSearch) return false;

      if (filterType === 'indoor') {
        return (
          lot.features.includes('covered') ||
          lot.levels.some(
            (l) => l.toLowerCase().includes('level') || l.toLowerCase().includes('basement')
          )
        );
      }
      if (filterType === 'outdoor') {
        return lot.levels.some(
          (l) =>
            l.toLowerCase().includes('surface') ||
            l.toLowerCase().includes('deck') ||
            l.toLowerCase().includes('outdoor')
        );
      }

      return true;
    });
  }, [lots, searchQuery, filterType]);

  // When search query changes, if there's a match, pan Google Map to it!
  const handleSearchChange = (query: string) => {
    setSearchQuery(query);
    if (!query.trim()) return;

    const matchedLot = lots.find(
      (l) =>
        l.name.toLowerCase().includes(query.toLowerCase()) ||
        l.address.toLowerCase().includes(query.toLowerCase()) ||
        l.district.toLowerCase().includes(query.toLowerCase())
    );

    if (matchedLot) {
      setMapCenter({ lat: matchedLot.lat, lng: matchedLot.lng });
      setMapZoom(15);
      setSelectedLot(matchedLot);
    }
  };

  const handleSelectSuggestion = (query: string) => {
    handleSearchChange(query);
    setShowSearchSuggestions(false);
  };

  // Re-center Google Map on User Location
  const handleRecenterUserLocation = () => {
    setFilterType('near_me');
    setMapCenter({ lat: userLocation.lat, lng: userLocation.lng });
    setMapZoom(15);
  };

  const handleSelectLotMarker = (lot: ParkingLot) => {
    setSelectedLot(lot);
    setMapCenter({ lat: lot.lat, lng: lot.lng });
    setMapZoom(15);
  };

  return (
    <div className="w-full h-full flex flex-col bg-[#F8FAFC] overflow-hidden select-none relative">
      {/* Scrollable Container for Top Header, Search, Google Map & Nearby List */}
      <div className="flex-1 overflow-y-auto pb-20">
        
        {/* GREEN HEADER CARD matching Template Screen 2 */}
        <div className="bg-[#0D6B4E] pt-4 pb-6 px-5 rounded-b-[32px] text-white shadow-lg shadow-[#0D6B4E]/15 relative z-20">
          {/* Status bar */}
          <div className="w-full flex items-center justify-between text-xs font-semibold text-emerald-100/90 pb-3">
            <span>9:41</span>
            <div className="flex items-center gap-1.5">
              <div className="w-4 h-2.5 border border-emerald-100/90 rounded-xs flex items-center p-0.5">
                <div className="w-full h-full bg-emerald-100 rounded-2xs"></div>
              </div>
            </div>
          </div>

          {/* Titles & Sign Out link */}
          <div className="mt-1 flex items-start justify-between">
            <div>
              <h1 className="text-2xl font-extrabold tracking-tight">
                Find parking
              </h1>
              <p className="text-xs sm:text-sm text-emerald-100/90 font-medium mt-0.5">
                Where do you want to park?
              </p>
            </div>
            {onBackToWelcome && (
              <button
                onClick={onBackToWelcome}
                className="text-[11px] font-bold text-emerald-200 hover:text-white bg-emerald-900/40 hover:bg-emerald-900/60 px-2.5 py-1 rounded-xl transition cursor-pointer border border-emerald-700/50 mt-1"
                title="Return to Welcome Screen"
              >
                Sign out
              </button>
            )}
          </div>

          {/* Search Box with Search Icon and Filter Settings Icon */}
          <div className="mt-4 relative flex items-center">
            <div className="w-full bg-white rounded-2xl shadow-sm flex items-center pl-3.5 pr-2 py-1.5 gap-2 border border-emerald-900/10">
              <Search className="w-4 h-4 text-slate-400 shrink-0" />
              <input
                type="text"
                value={searchQuery}
                onFocus={() => setShowSearchSuggestions(true)}
                onChange={(e) => handleSearchChange(e.target.value)}
                placeholder={useGoogleMap ? 'Search location (Google Maps)' : 'Search parking in Phnom Penh'}
                className="w-full text-xs sm:text-sm text-slate-800 placeholder:text-slate-400 font-medium bg-transparent outline-none"
              />
              {searchQuery && (
                <button
                  onClick={() => handleSearchChange('')}
                  className="p-1 text-slate-400 hover:text-slate-600 text-xs cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
              <button
                onClick={() => setIsFilterSheetOpen(!isFilterSheetOpen)}
                className="p-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-600 transition shrink-0 cursor-pointer"
                aria-label="Filter options"
              >
                <SlidersHorizontal className="w-3.5 h-3.5" />
              </button>
            </div>

            {/* Live Search Suggestions Dropdown */}
            {showSearchSuggestions && (
              <div className="absolute top-full left-0 right-0 mt-2 bg-white rounded-2xl shadow-xl border border-slate-200 p-2 z-50 text-xs text-slate-700">
                <div className="flex items-center justify-between px-2 py-1 text-[11px] font-bold text-slate-400 uppercase tracking-wider">
                  <span>Popular Destinations</span>
                  <button
                    onClick={() => setShowSearchSuggestions(false)}
                    className="text-slate-400 hover:text-slate-600"
                  >
                    Close
                  </button>
                </div>
                <div className="space-y-0.5 mt-1">
                  {POPULAR_SEARCH_PRESETS.map((preset) => (
                    <button
                      key={preset.query}
                      onClick={() => handleSelectSuggestion(preset.query)}
                      className="w-full text-left px-2.5 py-1.5 rounded-xl hover:bg-emerald-50 hover:text-[#0D6B4E] transition flex items-center justify-between cursor-pointer font-medium"
                    >
                      <span>{preset.label}</span>
                      <ArrowUpRight className="w-3.5 h-3.5 text-slate-400" />
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>

        {/* QUICK FILTER PILLS BAR matching Template */}
        <div className="px-5 pt-3.5 pb-2 flex items-center gap-2 overflow-x-auto no-scrollbar">
          {/* Near me pill */}
          <button
            onClick={handleRecenterUserLocation}
            className={`flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs font-bold transition shrink-0 cursor-pointer ${
              filterType === 'near_me'
                ? 'bg-[#0D6B4E] text-white shadow-sm shadow-[#0D6B4E]/30'
                : 'bg-white border border-slate-200 text-slate-600 hover:bg-slate-50'
            }`}
          >
            <MapPin className="w-3.5 h-3.5" />
            <span>Near me</span>
          </button>

          {/* Indoor pill */}
          <button
            onClick={() => setFilterType(filterType === 'indoor' ? 'all' : 'indoor')}
            className={`px-4 py-1.5 rounded-full text-xs font-semibold transition shrink-0 cursor-pointer ${
              filterType === 'indoor'
                ? 'bg-[#0D6B4E] text-white'
                : 'bg-white border border-slate-200 text-slate-600 hover:bg-slate-50'
            }`}
          >
            Indoor
          </button>

          {/* Outdoor pill */}
          <button
            onClick={() => setFilterType(filterType === 'outdoor' ? 'all' : 'outdoor')}
            className={`px-4 py-1.5 rounded-full text-xs font-semibold transition shrink-0 cursor-pointer ${
              filterType === 'outdoor'
                ? 'bg-[#0D6B4E] text-white'
                : 'bg-white border border-slate-200 text-slate-600 hover:bg-slate-50'
            }`}
          >
            Outdoor
          </button>

          {/* Live Traffic Toggle */}
          <button
            onClick={() => setIsTrafficEnabled(!isTrafficEnabled)}
            className={`flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs font-semibold transition shrink-0 cursor-pointer ${
              isTrafficEnabled
                ? 'bg-amber-500 text-white shadow-xs'
                : 'bg-white border border-slate-200 text-slate-600 hover:bg-slate-50'
            }`}
          >
            <Layers className="w-3 h-3" />
            <span>Traffic</span>
          </button>

          {/* Filters pill */}
          <button
            onClick={() => setIsFilterSheetOpen(!isFilterSheetOpen)}
            className="flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-white border border-slate-200 text-slate-600 hover:bg-slate-50 text-xs font-semibold shrink-0 cursor-pointer"
          >
            <span>Filters</span>
            <SlidersHorizontal className="w-3 h-3 text-slate-400" />
          </button>
        </div>

        {/* REAL GOOGLE MAP CONTAINER WITH ADVANCED MARKERS matching Template Screen 2 */}
        <div className="px-5 py-2">
          <div className="relative w-full h-56 sm:h-64 rounded-3xl overflow-hidden border border-slate-200 shadow-sm bg-slate-100">
            {/* Real Google Map Component with OpenStreetMap Leaflet fallback */}
            {useGoogleMap ? (
            <Map
              defaultCenter={{ lat: mapCenter.lat, lng: mapCenter.lng }}
              defaultZoom={mapZoom}
              restriction={{
                latLngBounds: {
                  north: 11.70,
                  south: 11.45,
                  west: 104.80,
                  east: 105.05
                },
                strictBounds: false
              }}
              mapId="DEMO_MAP_ID"
              internalUsageAttributionIds={["gmp_mcp_codeassist_v1_aistudio"]}
              disableDefaultUI={true}
              gestureHandling="greedy"
              className="w-full h-full"
            >
              {/* Camera Pan & Zoom Controller */}
              <MapCameraController center={mapCenter} zoom={mapZoom} />

              {/* Optional Google Live Traffic Layer */}
              <GoogleTrafficLayer enabled={isTrafficEnabled} />

              {/* User Current Location Pulsing Blue Dot matching Template */}
              <AdvancedMarker
                position={{ lat: userLocation.lat, lng: userLocation.lng }}
                title="Your Current Location"
                zIndex={95}
              >
                <div className="relative flex items-center justify-center">
                  <div className="absolute w-12 h-12 bg-blue-500/25 rounded-full animate-ping pointer-events-none"></div>
                  <div className="w-6 h-6 rounded-full bg-blue-100 flex items-center justify-center shadow-lg ring-2 ring-white">
                    <div className="w-3.5 h-3.5 rounded-full bg-blue-600 ring-2 ring-white"></div>
                  </div>
                </div>
              </AdvancedMarker>

              {/* Real Google Maps Advanced Markers with Green Price Bubbles ($2.5, $2.0, $3.0...) */}
              {filteredLots.map((lot) => {
                const isSelected = selectedLot?.id === lot.id;
                return (
                  <AdvancedMarker
                    key={lot.id}
                    position={{ lat: lot.lat, lng: lot.lng }}
                    title={`${lot.name} ($${lot.hourlyRate.toFixed(1)}/hr)`}
                    onClick={() => handleSelectLotMarker(lot)}
                    zIndex={isSelected ? 100 : 30}
                  >
                    <div className="flex flex-col items-center group cursor-pointer transition-transform duration-200">
                      <div
                        className={`px-3 py-1 rounded-full text-xs font-black shadow-lg flex items-center gap-0.5 border transition-all ${
                          isSelected
                            ? 'bg-[#0D6B4E] text-white border-white ring-3 ring-[#0D6B4E]/50 scale-115'
                            : 'bg-white text-[#0D6B4E] border-[#0D6B4E]/30 hover:bg-emerald-50 hover:scale-110'
                        }`}
                      >
                        <span>${lot.hourlyRate.toFixed(1)}</span>
                      </div>
                      {/* Pointed bottom arrow */}
                      <div
                        className={`w-2 h-2 rotate-45 -mt-1 shadow-xs transition-colors ${
                          isSelected ? 'bg-[#0D6B4E]' : 'bg-white'
                        }`}
                      ></div>
                    </div>
                  </AdvancedMarker>
                );
              })}
            </Map>
            ) : (
              <LeafletPhnomPenhMap
                lots={filteredLots}
                selectedLot={selectedLot}
                onSelectLot={(lot) => {
                  if (lot) {
                    handleSelectLotMarker(lot);
                  }
                }}
                userLocation={userLocation}
                center={mapCenter}
                zoom={mapZoom}
                variant="compact"
                lang={lang}
                className="w-full h-full"
              />
            )}

            {/* Map Overlay Controls: Re-center to GPS & Quick Zoom */}
            <div className="absolute bottom-3 right-3 flex flex-col gap-1.5 z-20">
              <button
                onClick={handleRecenterUserLocation}
                className="w-8 h-8 rounded-xl bg-white/95 hover:bg-white text-slate-700 shadow-md flex items-center justify-center transition border border-slate-200/80 cursor-pointer"
                title="Center on my location"
                aria-label="Center on my location"
              >
                <Crosshair className="w-4 h-4 text-[#0D6B4E]" />
              </button>
            </div>

            {/* Active Map Engine Badge Indicator */}
            <div className="absolute top-2.5 left-3 z-20 bg-white/90 backdrop-blur-xs px-2.5 py-0.5 rounded-full text-[10px] font-bold text-slate-700 shadow-xs border border-white/60 pointer-events-none flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></span>
              <span>{useGoogleMap ? 'Google Maps Live' : 'OpenStreetMap Live'}</span>
            </div>
          </div>
        </div>

        {/* NEARBY PARKING SECTION matching Template Screen 2 */}
        <div className="px-5 pt-3 pb-4">
          <div className="flex items-center justify-between mb-3">
            <h2 className="text-base font-extrabold text-slate-900 tracking-tight">
              Nearby parking
            </h2>
            <span className="text-xs font-semibold text-slate-500">
              {filteredLots.length} locations on map
            </span>
          </div>

          {/* Cards List matching Template */}
          <div className="space-y-3">
            {filteredLots.slice(0, 6).map((lot) => {
              const isSelected = selectedLot?.id === lot.id;
              const rating = lot.rating || 4.5;
              const walkTime = lot.walkTime || '3 min walk';
              const distance = lot.distanceMiles || '0.2 mi';

              return (
                <div
                  key={lot.id}
                  onClick={() => {
                    handleSelectLotMarker(lot);
                    onSelectGarage(lot);
                  }}
                  className={`w-full bg-white rounded-2xl p-3 flex items-center gap-3.5 border transition cursor-pointer shadow-xs group ${
                    isSelected
                      ? 'border-[#0D6B4E] ring-2 ring-[#0D6B4E]/15 shadow-md'
                      : 'border-slate-100 hover:border-slate-200 hover:shadow-sm'
                  }`}
                >
                  {/* Photo Thumbnail */}
                  <div className="relative w-20 h-20 sm:w-22 sm:h-22 rounded-xl overflow-hidden bg-slate-100 shrink-0">
                    <img
                      src={lot.imageUrl}
                      alt={lot.name}
                      className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105"
                    />
                  </div>

                  {/* Information Details */}
                  <div className="flex-1 min-w-0 pr-1">
                    <div className="flex items-start justify-between gap-1">
                      <h3 className="text-sm font-bold text-slate-900 truncate tracking-tight group-hover:text-[#0D6B4E] transition">
                        {lot.name}
                      </h3>
                      {/* Star Rating on right */}
                      <div className="flex items-center gap-1 text-amber-500 text-xs font-bold shrink-0">
                        <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400" />
                        <span className="text-slate-800">{rating}</span>
                      </div>
                    </div>

                    {/* Walking distance & miles */}
                    <div className="text-xs text-slate-500 font-medium mt-1 flex items-center gap-1.5">
                      <span>{walkTime}</span>
                      <span>•</span>
                      <span>{distance}</span>
                    </div>

                    {/* Access Badge & Price row */}
                    <div className="flex items-center justify-between mt-2">
                      {/* 24/7 Access Badge */}
                      <div className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-emerald-50 text-[#0D6B4E] text-[11px] font-semibold border border-emerald-100">
                        <span className="font-mono font-bold text-[10px]">Ⓟ</span>
                        <span>{lot.accessType || '24/7 Access'}</span>
                      </div>

                      {/* Price on right: $2.5/hr in bold green */}
                      <div className="text-right">
                        <span className="text-sm font-black text-[#0D6B4E] tracking-tight">
                          ${lot.hourlyRate.toFixed(1)}/hr
                        </span>
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* BOTTOM NAVIGATION BAR matching App standard (5 tabs: Home, Map, My Bookings, Pass, Profile) */}
      <nav className="absolute bottom-0 inset-x-0 bg-white/95 backdrop-blur-md border-t border-slate-200/90 py-1.5 px-4 flex items-center justify-around z-30 shadow-md">
        {/* Tab 1: Home */}
        <button
          type="button"
          onClick={() => {
            if (onBackToWelcome) {
              onBackToWelcome();
            } else {
              setDriverTab('home');
              navigateTo('/dashboard');
            }
          }}
          className={`flex flex-col items-center gap-1 py-1 px-3 rounded-xl text-xs font-bold transition cursor-pointer min-h-[44px] justify-center ${
            currentActiveTab === 'home'
              ? 'text-[#0D6B4E]'
              : 'text-slate-400 hover:text-slate-600'
          }`}
          aria-label="Home"
          aria-current={currentActiveTab === 'home' ? 'page' : undefined}
        >
          <div className="relative">
            <Home className="w-5 h-5" />
            {currentActiveTab === 'home' && (
              <span className="absolute -bottom-1 left-1/2 -translate-x-1/2 w-1 h-1 rounded-full bg-[#0D6B4E]"></span>
            )}
          </div>
          <span className="text-[11px]">{t.navHome || 'Home'}</span>
        </button>

        {/* Tab 2: Map */}
        <button
          type="button"
          onClick={() => {
            setDriverTab('map');
            navigateTo('/parking');
          }}
          className="flex flex-col items-center gap-1 py-1 px-3 rounded-xl text-xs font-semibold transition cursor-pointer min-h-[44px] justify-center text-[#0D6B4E]"
          aria-label="Map"
          aria-current="page"
        >
          <Navigation className="w-5 h-5" />
          <span className="text-[11px] font-bold">{t.navMap || 'Map'}</span>
        </button>

        {/* Tab 3: Bookings */}
        <button
          type="button"
          onClick={() => {
            if (onOpenBookings) onOpenBookings();
            setDriverTab('bookings');
            navigateTo('/bookings');
          }}
          className={`flex flex-col items-center gap-1 py-1 px-3 rounded-xl text-xs font-semibold transition cursor-pointer min-h-[44px] justify-center relative ${
            currentActiveTab === 'bookings'
              ? 'text-[#0D6B4E]'
              : 'text-slate-400 hover:text-slate-600'
          }`}
          aria-label="My Bookings"
          aria-current={currentActiveTab === 'bookings' ? 'page' : undefined}
        >
          <Ticket className="w-5 h-5" />
          <span className="text-[11px]">{t.navBookings || 'My Bookings'}</span>
          {activeBooking && (
            <span className="absolute top-1 right-2 w-2 h-2 bg-[#0D6B4E] rounded-full animate-ping" />
          )}
        </button>

        {/* Tab 4: Pass */}
        <button
          type="button"
          onClick={() => {
            setDriverTab('subscriptions');
            navigateTo('/pass');
          }}
          className="flex flex-col items-center gap-1 py-1 px-3 rounded-xl text-xs font-semibold transition cursor-pointer min-h-[44px] justify-center relative text-slate-400 hover:text-slate-600"
          aria-label="Parking Pass"
        >
          <IdCard className="w-5 h-5" />
          <span className="text-[11px]">{lang === 'kh' ? 'កាតសមាជិក' : (t.navPass || 'Pass')}</span>
          {userSubscription?.status === 'active' && (
            <span className="absolute top-1 right-2 w-2 h-2 bg-emerald-500 rounded-full" />
          )}
        </button>

        {/* Tab 5: Profile */}
        <button
          type="button"
          onClick={() => {
            if (onOpenProfile) onOpenProfile();
            setDriverTab('profile');
            navigateTo('/profile');
          }}
          className={`flex flex-col items-center gap-1 py-1 px-3 rounded-xl text-xs font-semibold transition cursor-pointer min-h-[44px] justify-center ${
            currentActiveTab === 'profile'
              ? 'text-[#0D6B4E]'
              : 'text-slate-400 hover:text-slate-600'
          }`}
          aria-label="Profile"
          aria-current={currentActiveTab === 'profile' ? 'page' : undefined}
        >
          <User className="w-5 h-5" />
          <span className="text-[11px]">{t.navProfile || 'Profile'}</span>
        </button>
      </nav>
    </div>
  );
};
