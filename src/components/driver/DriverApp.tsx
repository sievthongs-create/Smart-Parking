import React, { useState, useMemo } from 'react';
import { useParking } from '../../context/ParkingContext';
import { ParkingLot, ParkingSpace, Booking, DestinationPoint, TripRoute } from '../../types';
import { ParkingMap } from './ParkingMap';
import { ParkingBottomSheet } from './ParkingBottomSheet';
import { LotDetailModal } from './LotDetailModal';
import { BookingModal } from './BookingModal';
import { NavigationOverlay } from './NavigationOverlay';
import { BookingsList } from './BookingsList';
import { DriverProfile } from './DriverProfile';
import { StreetViewModal } from './StreetViewModal';
import { DriverHomeView } from './DriverHomeView';
import { ParkEaseHomeView } from './ParkEaseHomeView';
import { VehicleSelectorModal, VehicleItem } from './VehicleSelectorModal';
import { BookingDetailsModal } from './BookingDetailsModal';
import { ExtendBookingModal } from './ExtendBookingModal';
import { SearchFilterSheet, FilterOptions } from './SearchFilterSheet';
import { SearchResultsList } from './SearchResultsList';
import { NotificationsView } from './NotificationsView';
import { ParkirAuthFlowModal, AuthFlowScreen } from '../auth/ParkirAuthFlowModal';
import { RoutePlannerModal } from './RoutePlannerModal';
import { SetUserLocationModal } from './SetUserLocationModal';
import { calculateTripRoute } from '../../utils/routeCalculator';
import { SubscriptionPlansView } from '../subscription/SubscriptionPlansView';
import { MySubscriptionDashboard } from '../subscription/MySubscriptionDashboard';
import { SubscriptionCheckoutModal } from '../subscription/SubscriptionCheckoutModal';
import { RouteComparisonPanel } from './RouteComparisonPanel';
import { NavigationView } from './NavigationView';
import { navigateTo } from '../../services/router';
import {
  Search,
  MapPin,
  Home,
  Map as MapIcon,
  Calendar,
  User,
  Compass,
  CheckCircle2,
  Navigation,
  SlidersHorizontal,
  Bell,
  List,
  Sparkles,
  Smartphone,
  CreditCard,
  Ticket,
  IdCard,
  ArrowLeft,
  X
} from 'lucide-react';

export const DriverApp: React.FC<{ initialTab?: any }> = ({ initialTab }) => {
  const {
    lots,
    selectedLot,
    setSelectedLot,
    activeNavigationLot,
    setActiveNavigationLot,
    driverTab,
    setDriverTab,
    activeBooking,
    isMobileFrame,
    lang,
    t,
    isRoutePlannerOpen,
    setIsRoutePlannerOpen,
    tripRoute,
    setTripRoute,
    multiRouteTrip,
    setMultiRouteTrip,
    selectedAlternativeIndex,
    setSelectedAlternativeIndex,
    isRouteComparisonOpen,
    setIsRouteComparisonOpen,
    isRoutingLoading,
    calculateAndShowAlternativesForLot,
    refreshAlternativeRoutes,
    activeTripNavigation,
    setActiveTripNavigation,
    startNavigationToLot,
    stopNavigation,
    userLocation,
    locationPermissionState,
    requestUserGeolocation,
    isLocatingUser,
    selectedSpace,
    clearSelectedSpace,
    selectedTransportMode,
    detectCurrentLocationAuto,
    setIsLocationModalOpen,
    userSubscription,
    isSubscriptionCheckoutOpen,
    selectedSubscriptionPlan,
    closeSubscriptionCheckout,
    openSubscriptionCheckout,
    isNotificationsOpen,
    setIsNotificationsOpen
  } = useParking();

  // Search & Filters
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [categoryFilter, setCategoryFilter] = useState<string>('all');
  const [isFilterSheetOpen, setIsFilterSheetOpen] = useState(false);
  const [viewMode, setViewMode] = useState<'map' | 'list'>('map');
  const [subTab, setSubTab] = useState<'plans' | 'my_subscription'>('plans');

  React.useEffect(() => {
    if (initialTab) {
      setDriverTab(initialTab);
    }
  }, [initialTab, setDriverTab]);

  // Modals & Flow States
  const [detailModalLot, setDetailModalLot] = useState<ParkingLot | null>(null);
  const [arrivalNoticeLot, setArrivalNoticeLot] = useState<ParkingLot | null>(null);
  const [arrivalNoticeTripDest, setArrivalNoticeTripDest] = useState<DestinationPoint | null>(null);
  const [streetViewLot, setStreetViewLot] = useState<ParkingLot | null>(null);
  
  // Parkir Auth & Onboarding Flow Modal
  const [isAuthModalOpen, setIsAuthModalOpen] = useState(false);
  const [authInitialScreen, setAuthInitialScreen] = useState<AuthFlowScreen>('welcome');

  // Vehicle Selector Modal
  const [isVehicleModalOpen, setIsVehicleModalOpen] = useState(false);
  const [selectedVehicle, setSelectedVehicle] = useState<VehicleItem>({
    id: 'v-1',
    name: 'Toyota Corolla',
    plate: '2AX-1234 PP',
    type: 'sedan'
  });

  // Booking Details & Duration Modal
  const [bookingDetailsTarget, setBookingDetailsTarget] = useState<{
    lot: ParkingLot;
    space?: ParkingSpace | null;
  } | null>(null);

  // Extend Active Booking Modal
  const [bookingForExtension, setBookingForExtension] = useState<Booking | null>(null);

  const [filters, setFilters] = useState<FilterOptions>({
    sortBy: 'distance',
    maxDistance: 15,
    valetParkingOnly: false,
    evChargingOnly: false,
    coveredOnly: false,
    freeOnly: false,
    accessibleOnly: false
  });

  // Filter lots based on query, category, and advanced filter options
  const filteredLots = useMemo(() => {
    return lots.filter((lot) => {
      const matchSearch =
        lot.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        lot.nameKh.includes(searchQuery) ||
        lot.address.toLowerCase().includes(searchQuery.toLowerCase()) ||
        lot.district.toLowerCase().includes(searchQuery.toLowerCase());

      const matchCategory = categoryFilter === 'all' || lot.category === categoryFilter;
      const matchValet = !filters.valetParkingOnly || lot.features.includes('valet');
      const matchEv = !filters.evChargingOnly || lot.features.includes('ev_charging');
      const matchCovered = !filters.coveredOnly || lot.features.includes('covered');
      const matchFree = !filters.freeOnly || Boolean(lot.isFreeParking || lot.hourlyRate === 0);
      const matchAccessible = !filters.accessibleOnly || Boolean(lot.accessibleEntrance || lot.features.includes('handicap'));

      return matchSearch && matchCategory && matchValet && matchEv && matchCovered && matchFree && matchAccessible;
    });
  }, [lots, searchQuery, categoryFilter, filters]);

  const handleSelectLotFromMap = (lot: ParkingLot | null) => {
    if (lot) {
      setSelectedLot(lot);
      setIsRouteComparisonOpen(false);
      calculateAndShowAlternativesForLot(lot, selectedTransportMode, {
        openComparison: false,
        targetTab: null
      });
    } else {
      setSelectedLot(null);
      setIsRouteComparisonOpen(false);
      setMultiRouteTrip(null);
      setTripRoute(null);
    }
  };

  const handleStartNavigation = (lot: ParkingLot) => {
    calculateAndShowAlternativesForLot(lot);
    setDetailModalLot(null);
  };

  const handleLaunchAuthWalkthrough = (screen: AuthFlowScreen = 'welcome') => {
    setAuthInitialScreen(screen);
    setIsAuthModalOpen(true);
  };

  // Fallback redirect if search tab is targeted
  React.useEffect(() => {
    if (driverTab === 'search') {
      setDriverTab('map');
    }
  }, [driverTab, setDriverTab]);

  const [isLocationBannerDismissed, setIsLocationBannerDismissed] = useState(false);

  const content = (
    <div className="relative w-full h-full flex flex-col bg-[#F8FAFC] overflow-hidden select-none">
      {/* Step 2 Location Access Prompt Banner (dismissible, non-blocking) */}
      {!userLocation.isAutoDetected && !isLocationBannerDismissed && locationPermissionState !== 'denied' && (
        <div className="bg-[#0F2A4A] text-white px-3 sm:px-5 py-2 text-xs shrink-0 border-b border-sky-900/50">
          <div className="max-w-7xl mx-auto flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 min-w-0">
              <MapPin className="w-3.5 h-3.5 text-sky-300 shrink-0" />
              <span className="truncate font-medium">
                {t.allowLocationBanner || 'Allow location access to measure distance and route you to nearby free parking.'}
              </span>
            </div>
            <div className="flex items-center gap-1.5 shrink-0">
              <button
                type="button"
                onClick={() => requestUserGeolocation()}
                disabled={isLocatingUser}
                className="px-2.5 py-1 rounded-lg bg-[#0284C7] hover:bg-sky-500 text-white font-bold text-[11px] cursor-pointer transition"
              >
                {isLocatingUser ? '...' : (t.allowLocationBtn || 'Allow GPS Access')}
              </button>
              <button
                type="button"
                onClick={() => setIsLocationBannerDismissed(true)}
                className="p-1 text-sky-200 hover:text-white cursor-pointer"
                aria-label="Dismiss location prompt"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        </div>
      )}

      {/* NOTIFICATION VIEW OVERLAY */}
      {isNotificationsOpen ? (
        <NotificationsView
          onBack={() => setIsNotificationsOpen(false)}
        />
      ) : (
        <>
          {/* TAB 1: HOME (PROFESSIONAL FULL-WIDTH PARKEASE EXPERIENCE) */}
          {driverTab === 'home' && (
            <div className="flex-1 min-h-0 w-full overflow-y-auto pb-20 sm:pb-24">
              <ParkEaseHomeView
                onSelectLot={(lot) => {
                  setSelectedLot(lot);
                  setDetailModalLot(lot);
                }}
                onOpenMap={() => {
                  if (!activeTripNavigation && !activeNavigationLot) {
                    setTripRoute(null);
                  }
                  setDriverTab('map');
                  navigateTo('/parking');
                }}
                onOpenBookings={() => {
                  setDriverTab('bookings');
                  navigateTo('/bookings');
                }}
                onOpenProfile={() => {
                  setDriverTab('profile');
                  navigateTo('/profile');
                }}
                onReserveLot={(lot) => {
                  setBookingDetailsTarget({ lot });
                }}
                onOpenExtend={(booking) => {
                  setBookingForExtension(booking);
                }}
              />
            </div>
          )}

          {/* TAB 2: MAP / SEARCH EXPLORER */}
          {driverTab === 'map' && (
            <div className="relative flex-1 min-h-0 w-full flex flex-col overflow-hidden">
              {/* TOP MAP CONTROLS BASED ON DEDICATED INTERACTION STATE */}
              {isRouteComparisonOpen && multiRouteTrip ? (
                /* STATE 1: ROUTE SELECTION MODE - Keep top clean to maximize map viewport */
                null
              ) : selectedLot ? (
                /* STATE 2: PARKING SELECTED MODE - Minimal "Back to all parking" floating pill */
                <div className="absolute top-3 left-3 z-20 animate-in fade-in duration-150">
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedLot(null);
                      setIsRouteComparisonOpen(false);
                      setMultiRouteTrip(null);
                      setTripRoute(null);
                    }}
                    className="px-3.5 py-2 rounded-full bg-white/98 backdrop-blur-md shadow-lg border border-slate-200/90 text-xs font-bold text-slate-800 flex items-center gap-1.5 hover:bg-slate-50 transition cursor-pointer active:scale-95"
                    aria-label="Back to all parking locations"
                  >
                    <ArrowLeft className="w-3.5 h-3.5 text-[#0F2A4A]" />
                    <span>{lang === 'kh' ? 'ត្រឡប់ទៅចំណតទាំងអស់' : 'Back to all parking'}</span>
                  </button>
                </div>
              ) : (
                /* STATE 3: DEFAULT BROWSING MODE - One compact search bar */
                <div className="absolute top-3 inset-x-3 sm:inset-x-6 z-20 space-y-1.5 pointer-events-none sm:max-w-xl sm:mx-auto">
                  {/* Search Input Box */}
                  <div className="bg-white/98 backdrop-blur-md rounded-2xl shadow-lg border border-slate-200/90 p-1.5 pl-3.5 flex items-center gap-2 pointer-events-auto">
                    <Search className="w-4 h-4 text-[#0284C7] shrink-0" />
                    <input
                      type="text"
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      placeholder={t.searchPlaceholder || 'Search parking (e.g. AEON, Wat Phnom Free)...'}
                      className="w-full text-xs sm:text-sm bg-transparent border-none outline-none text-slate-900 placeholder:text-slate-400 font-medium"
                    />
                    {searchQuery && (
                      <button
                        onClick={() => setSearchQuery('')}
                        className="p-1 text-slate-400 hover:text-slate-700 text-xs px-1.5 cursor-pointer"
                        aria-label="Clear search"
                      >
                        ✕
                      </button>
                    )}

                    {/* Filter Button */}
                    <button
                      onClick={() => setIsFilterSheetOpen(true)}
                      className={`h-8 px-2.5 rounded-xl flex items-center gap-1 shrink-0 text-xs font-bold transition cursor-pointer ${
                        categoryFilter !== 'all' || filters.valetParkingOnly || filters.evChargingOnly || filters.coveredOnly || filters.freeOnly || filters.accessibleOnly
                          ? 'bg-[#0F2A4A] text-white shadow-xs'
                          : 'bg-slate-100 hover:bg-slate-200 text-slate-700'
                      }`}
                      title="Filter Parking"
                    >
                      <SlidersHorizontal className="w-3.5 h-3.5" />
                      <span className="hidden sm:inline">Filter</span>
                    </button>

                    {/* Map / List View Toggle */}
                    <button
                      onClick={() => setViewMode(viewMode === 'map' ? 'list' : 'map')}
                      className="w-8 h-8 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 flex items-center justify-center shrink-0 cursor-pointer transition"
                      title={viewMode === 'map' ? 'Switch to List View' : 'Switch to Map View'}
                    >
                      {viewMode === 'map' ? <List className="w-4 h-4" /> : <MapIcon className="w-4 h-4" />}
                    </button>
                  </div>

                  {/* Real-time Location Indicator Chip */}
                  {!searchQuery && (
                    <div className="flex items-center justify-between px-1 pointer-events-auto">
                      <button
                        type="button"
                        onClick={() => {
                          detectCurrentLocationAuto();
                        }}
                        className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-white/95 backdrop-blur-md shadow-xs border border-slate-200/90 text-[11px] font-semibold text-slate-800 hover:bg-slate-50 transition cursor-pointer truncate max-w-[260px] active:scale-95"
                        title="Your Real Detected Location (Tap to re-detect)"
                      >
                        <span className={`w-2 h-2 rounded-full ${userLocation.isAutoDetected ? 'bg-emerald-500 animate-pulse' : 'bg-blue-500'} shrink-0`} />
                        <span className="truncate">
                          {userLocation.name || 'Phnom Penh'}
                        </span>
                        {userLocation.accuracy && (
                          <span className="text-[10px] text-slate-500 font-normal shrink-0">
                            ±{userLocation.accuracy}m
                          </span>
                        )}
                      </button>

                      <button
                        type="button"
                        onClick={() => setIsLocationModalOpen(true)}
                        className="text-[11px] font-bold text-[#0284C7] bg-white/95 px-2.5 py-1 rounded-full border border-slate-200/90 hover:underline shrink-0 cursor-pointer"
                      >
                        {lang === 'kh' ? 'ប្តូរ' : 'Change'}
                      </button>
                    </div>
                  )}

                  {/* Live Search Suggestions Dropdown */}
                  {searchQuery.trim().length > 0 && (
                    <div className="bg-white/98 backdrop-blur-md rounded-2xl shadow-xl border border-slate-200 overflow-hidden pointer-events-auto animate-in fade-in slide-in-from-top-1 duration-150 max-h-56 overflow-y-auto">
                      {filteredLots.length === 0 ? (
                        <div className="px-4 py-3 text-xs text-slate-500 text-center font-medium">
                          No parking facilities found matching "{searchQuery}"
                        </div>
                      ) : (
                        <div className="divide-y divide-slate-100">
                          {filteredLots.slice(0, 4).map((lot) => (
                            <button
                              key={lot.id}
                              type="button"
                              onClick={() => {
                                setSearchQuery('');
                                handleSelectLotFromMap(lot);
                              }}
                              className="w-full px-3.5 py-2.5 text-left flex items-center justify-between gap-2 hover:bg-slate-50 transition cursor-pointer"
                            >
                              <div className="min-w-0">
                                <p className="text-xs font-bold text-slate-900 truncate">
                                  {lang === 'kh' && lot.nameKh ? lot.nameKh : lot.name}
                                </p>
                                <p className="text-[11px] text-slate-500 truncate flex items-center gap-1 mt-0.5">
                                  <MapPin className="w-3 h-3 text-slate-400 shrink-0" />
                                  <span>{lot.district}, Phnom Penh</span>
                                </p>
                              </div>
                              <div className="text-right shrink-0">
                                <span className={`text-xs font-bold block ${lot.availableSpaces <= 0 ? 'text-red-600' : 'text-green-700'}`}>
                                  {lot.availableSpaces} free
                                </span>
                                <span className="text-[10px] text-slate-500 font-mono">
                                  {lot.isFreeParking || lot.hourlyRate === 0 ? 'FREE' : `$${lot.hourlyRate}/hr`}
                                </span>
                              </div>
                            </button>
                          ))}
                        </div>
                      )}
                    </div>
                  )}
                </div>
              )}

              {/* View Switcher: MAP vs LIST */}
              {viewMode === 'list' ? (
                <div className="pt-28 h-full">
                  <SearchResultsList
                    lots={filteredLots}
                    searchQuery={searchQuery}
                    onSearchChange={setSearchQuery}
                    onOpenFilters={() => setIsFilterSheetOpen(true)}
                    onSelectLot={(lot) => {
                      handleSelectLotFromMap(lot);
                      setViewMode('map');
                    }}
                    onOpenMap={() => setViewMode('map')}
                  />
                </div>
              ) : (
                <div className="relative flex-1 w-full h-full flex flex-col md:flex-row overflow-hidden">
                  {/* Map Layer */}
                  <div className="relative flex-1 w-full h-full min-h-[280px] overflow-hidden">
                    <ParkingMap
                      lots={filteredLots}
                      selectedLot={selectedLot}
                      onSelectLot={handleSelectLotFromMap}
                      navigatingLot={activeNavigationLot}
                      onOpenStreetView={(lot) => setStreetViewLot(lot)}
                      isRouteComparisonOpen={isRouteComparisonOpen && !!multiRouteTrip}
                    />

                    {/* Active Navigation Overlay (Parking Lot or Multi-Destination Trip Route) */}
                    {(activeNavigationLot || activeTripNavigation) && (
                      <NavigationOverlay
                        lot={activeNavigationLot}
                        tripRoute={activeTripNavigation}
                        onExit={() => {
                          setActiveNavigationLot(null);
                          setActiveTripNavigation(null);
                          setTripRoute(null);
                        }}
                        onArrived={() => {
                          if (activeNavigationLot) {
                            setArrivalNoticeLot(activeNavigationLot);
                          } else if (activeTripNavigation) {
                            setArrivalNoticeTripDest(activeTripNavigation.destination);
                          }
                          setActiveNavigationLot(null);
                          setActiveTripNavigation(null);
                          setTripRoute(null);
                        }}
                        onContinueToNext={(nextDest) => {
                          if (activeTripNavigation) {
                            calculateTripRoute(activeTripNavigation.destination, nextDest, activeTripNavigation.travelMode, null, 0, { allowDefaultIfSingle: true }).then((newTrip) => {
                              if (newTrip) setActiveTripNavigation(newTrip);
                            });
                          }
                        }}
                      />
                    )}

                    {/* Compact Expandable Bottom Sheet with Integrated Navigation for Selected Lot (STATE C) */}
                    {selectedLot && !activeNavigationLot && !isRouteComparisonOpen && (
                      <ParkingBottomSheet
                        lot={selectedLot}
                        onViewSpaces={() => setBookingDetailsTarget({ lot: selectedLot })}
                        onNavigate={() => handleStartNavigation(selectedLot)}
                        onStartLiveNavigation={(fallbackRoute) => {
                          const routeToUse = tripRoute || fallbackRoute;
                          setTripRoute(routeToUse);
                          setActiveNavigationLot(selectedLot);
                          setActiveTripNavigation(routeToUse);
                        }}
                        onOpenGoogleMaps={() => {
                          const modeParam =
                            selectedTransportMode === 'WALKING'
                              ? 'walking'
                              : selectedTransportMode === 'BICYCLING' || selectedTransportMode === 'TWO_WHEELER'
                              ? 'bicycling'
                              : selectedTransportMode === 'TRANSIT'
                              ? 'transit'
                              : 'driving';
                          const url = `https://www.google.com/maps/dir/?api=1&origin=${userLocation.lat},${userLocation.lng}&destination=${selectedLot.lat},${selectedLot.lng}&travelmode=${modeParam}`;
                          try {
                            const link = document.createElement('a');
                            link.href = url;
                            link.target = '_blank';
                            link.rel = 'noopener noreferrer';
                            document.body.appendChild(link);
                            link.click();
                            document.body.removeChild(link);
                          } catch {
                            window.open(url, '_blank');
                          }
                        }}
                        onClose={() => handleSelectLotFromMap(null)}
                        onOpenStreetView={() => setStreetViewLot(selectedLot)}
                      />
                    )}
                  </div>

                  {/* Unified Route Selection Bottom Sheet (STATE D) */}
                  {isRouteComparisonOpen && multiRouteTrip && (
                    <div className="fixed inset-x-3 sm:inset-x-auto sm:left-4 sm:w-[420px] bottom-[64px] sm:bottom-4 h-[50vh] max-h-[440px] z-30 bg-white rounded-2xl shadow-2xl border border-slate-200 flex flex-col overflow-hidden animate-in slide-in-from-bottom duration-200">
                      <RouteComparisonPanel
                        multiRouteTrip={multiRouteTrip}
                        selectedLot={selectedLot}
                        onSelectRouteIndex={(idx) => setSelectedAlternativeIndex(idx)}
                        onStartNavigation={(route) => {
                          setActiveNavigationLot(selectedLot);
                          const activeTrip: TripRoute = {
                            origin: multiRouteTrip.origin,
                            destination: multiRouteTrip.destination,
                            travelMode: multiRouteTrip.travelMode,
                            distanceKm: route.distanceKm,
                            durationMins: route.durationInTrafficMins || route.durationMins,
                            trafficStatus: route.trafficStatus,
                            steps: route.steps,
                            pathCoordinates: route.pathCoordinates,
                            isStraightLineEstimate: route.isStraightLineEstimate
                          };
                          setActiveTripNavigation(activeTrip);
                          setTripRoute(activeTrip);
                          setIsRouteComparisonOpen(false);
                        }}
                        onOpenGoogleMaps={(route) => {
                          const modeParam =
                            multiRouteTrip.travelMode === 'WALKING'
                              ? 'walking'
                              : multiRouteTrip.travelMode === 'BICYCLING' || multiRouteTrip.travelMode === 'TWO_WHEELER'
                              ? 'bicycling'
                              : multiRouteTrip.travelMode === 'TRANSIT'
                              ? 'transit'
                              : 'driving';
                          const url = `https://www.google.com/maps/dir/?api=1&origin=${multiRouteTrip.origin.lat},${multiRouteTrip.origin.lng}&destination=${multiRouteTrip.destination.lat},${multiRouteTrip.destination.lng}&travelmode=${modeParam}`;
                          try {
                            const link = document.createElement('a');
                            link.href = url;
                            link.target = '_blank';
                            link.rel = 'noopener noreferrer';
                            document.body.appendChild(link);
                            link.click();
                            document.body.removeChild(link);
                          } catch {
                            window.open(url, '_blank');
                          }
                        }}
                        onBookParking={(lot) => {
                          setBookingDetailsTarget({ lot });
                        }}
                        onBack={() => {
                          setIsRouteComparisonOpen(false);
                        }}
                        onClose={() => {
                          setIsRouteComparisonOpen(false);
                          setSelectedAlternativeIndex(null);
                          setTripRoute(null);
                          setSelectedLot(null);
                        }}
                        onRefreshRoutes={() => refreshAlternativeRoutes()}
                        isRefreshing={isRoutingLoading}
                      />
                    </div>
                  )}
                </div>
              )}
            </div>
          )}

          {/* TAB 3: BOOKINGS */}
          {driverTab === 'bookings' && (
            <div className="flex-1 min-h-0 w-full overflow-y-auto pb-20 sm:pb-24">
              <BookingsList />
            </div>
          )}

          {/* TAB 4: NAVIGATION & DIRECTIONS */}
          {driverTab === 'navigation' && (
            <div className="flex-1 min-h-0 w-full overflow-y-auto pb-20 sm:pb-24">
              <NavigationView />
            </div>
          )}

          {/* TAB 4: PROFILE */}
          {driverTab === 'profile' && (
            <div className="flex-1 min-h-0 w-full overflow-y-auto pb-20 sm:pb-24">
              <DriverProfile
                onOpenVehicleSelector={() => setIsVehicleModalOpen(true)}
                onOpenNotifications={() => setIsNotificationsOpen(true)}
                onLaunchOnboarding={() => handleLaunchAuthWalkthrough('welcome')}
              />
            </div>
          )}

          {/* TAB 5: PARKEASE PASS SUBSCRIPTIONS */}
          {driverTab === 'subscriptions' && (
            <div className="flex-1 min-h-0 w-full overflow-y-auto pb-24 sm:pb-28 bg-slate-50/70">
              <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-6 pb-8 space-y-6">
                {/* Clean SaaS Workspace Header Bar */}
                <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-5 border-b border-slate-200">
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
                      <span className="font-semibold text-[#16A34A]">ParkEase Pass</span>
                      <span aria-hidden="true">·</span>
                      {userSubscription?.status === 'active' ? (
                        <span className="font-medium text-emerald-700">
                          Active: {userSubscription.planName}
                        </span>
                      ) : userSubscription?.status === 'expired' ? (
                        <span className="font-medium text-rose-700">
                          Membership Expired
                        </span>
                      ) : (
                        <span>Free Driver Tier</span>
                      )}
                    </div>
                    <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900">
                      {subTab === 'plans' ? 'Membership Plans & Pricing' : 'My Mobility Pass'}
                    </h1>
                  </div>

                  <div
                    role="tablist"
                    aria-label="Pass sections"
                    className="inline-flex items-center bg-emerald-50/90 border border-emerald-200/80 p-1 rounded-lg self-start sm:self-auto"
                  >
                    <button
                      type="button"
                      role="tab"
                      aria-selected={subTab === 'plans'}
                      onClick={() => setSubTab('plans')}
                      className={`px-4 py-2 rounded-md text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                        subTab === 'plans'
                          ? 'bg-[#16A34A] text-white shadow-xs'
                          : 'text-emerald-800 hover:text-emerald-950'
                      }`}
                    >
                      Compare Plans
                    </button>
                    <button
                      type="button"
                      role="tab"
                      aria-selected={subTab === 'my_subscription'}
                      onClick={() => setSubTab('my_subscription')}
                      className={`px-4 py-2 rounded-md text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                        subTab === 'my_subscription'
                          ? 'bg-[#16A34A] text-white shadow-xs'
                          : 'text-emerald-800 hover:text-emerald-950'
                      }`}
                    >
                      {userSubscription?.status === 'active' ? 'My Pass (Active)' : 'My Pass'}
                    </button>
                  </div>
                </div>

                {subTab === 'plans' ? (
                  <SubscriptionPlansView
                    onSelectPlan={(plan) => openSubscriptionCheckout(plan)}
                    onOpenMySubscription={() => setSubTab('my_subscription')}
                  />
                ) : (
                  <MySubscriptionDashboard
                    onUpgradePlan={() => setSubTab('plans')}
                    onSelectPlanForCheckout={(plan) => openSubscriptionCheckout(plan)}
                  />
                )}
              </div>
            </div>
          )}

          {/* Mobile-First Bottom Navigation Bar (Navy Blue, White & Sky Blue) */}
          <nav
            aria-label="Main Navigation"
            className="shrink-0 z-40 w-full bg-white/98 backdrop-blur-md border-t border-slate-200/90 shadow-[0_-4px_20px_rgba(15,42,74,0.06)] px-1 sm:px-3 pt-1.5 pb-[max(0.5rem,env(safe-area-inset-bottom))] flex items-center justify-around select-none"
          >
            <button
              type="button"
              onClick={() => {
                setIsNotificationsOpen(false);
                setDriverTab('home');
                navigateTo('/dashboard');
              }}
              aria-label={t.navHome || 'Home'}
              aria-current={driverTab === 'home' && !isNotificationsOpen ? 'page' : undefined}
              className={`flex-1 flex flex-col items-center justify-center gap-0.5 py-1 px-1 rounded-xl transition cursor-pointer min-h-[44px] ${
                driverTab === 'home' && !isNotificationsOpen
                  ? 'text-[#0F2A4A] bg-sky-50 font-black'
                  : 'text-slate-400 hover:text-slate-600'
              }`}
            >
              <Home className={`w-5 h-5 ${driverTab === 'home' && !isNotificationsOpen ? 'stroke-[2.5] text-[#0284C7]' : 'stroke-2'}`} />
              <span className="text-[10px] sm:text-[11px] font-bold tracking-tight whitespace-nowrap">{t.navHome || 'Home'}</span>
            </button>

            <button
              type="button"
              onClick={() => {
                setIsNotificationsOpen(false);
                if (!activeTripNavigation && !activeNavigationLot) {
                  setTripRoute(null);
                }
                setDriverTab('map');
                navigateTo('/parking');
              }}
              aria-label={t.navFindParking || 'Find Parking'}
              aria-current={driverTab === 'map' && !isNotificationsOpen ? 'page' : undefined}
              className={`flex-1 flex flex-col items-center justify-center gap-0.5 py-1 px-1 rounded-xl transition cursor-pointer min-h-[44px] ${
                driverTab === 'map' && !isNotificationsOpen
                  ? 'text-[#0F2A4A] bg-sky-50 font-black'
                  : 'text-slate-400 hover:text-slate-600'
              }`}
            >
              <MapIcon className={`w-5 h-5 ${driverTab === 'map' && !isNotificationsOpen ? 'stroke-[2.5] text-[#0284C7]' : 'stroke-2'}`} />
              <span className="text-[10px] sm:text-[11px] font-bold tracking-tight whitespace-nowrap">{t.navFindParking || 'Find Parking'}</span>
            </button>

            <button
              type="button"
              onClick={() => {
                setIsNotificationsOpen(false);
                setDriverTab('bookings');
                navigateTo('/bookings');
              }}
              aria-label={t.navMyBookings || 'My Bookings'}
              aria-current={driverTab === 'bookings' && !isNotificationsOpen ? 'page' : undefined}
              className={`flex-1 flex flex-col items-center justify-center gap-0.5 py-1 px-1 rounded-xl transition relative cursor-pointer min-h-[44px] ${
                driverTab === 'bookings' && !isNotificationsOpen
                  ? 'text-[#0F2A4A] bg-sky-50 font-black'
                  : 'text-slate-400 hover:text-slate-600'
              }`}
            >
              <div className="relative">
                <Ticket className={`w-5 h-5 ${driverTab === 'bookings' && !isNotificationsOpen ? 'stroke-[2.5] text-[#0284C7]' : 'stroke-2'}`} />
                {activeBooking && (
                  <span className="absolute -top-1 -right-1 w-2 h-2 bg-[#0284C7] rounded-full animate-ping" />
                )}
              </div>
              <span className="text-[10px] sm:text-[11px] font-bold tracking-tight whitespace-nowrap">{t.navMyBookings || 'My Bookings'}</span>
            </button>

            <button
              type="button"
              onClick={() => {
                setIsNotificationsOpen(false);
                setDriverTab('subscriptions');
                navigateTo('/pass');
              }}
              aria-label={t.navPass || 'Pass'}
              aria-current={driverTab === 'subscriptions' && !isNotificationsOpen ? 'page' : undefined}
              className={`flex-1 flex flex-col items-center justify-center gap-0.5 py-1 px-1 rounded-xl transition relative cursor-pointer min-h-[44px] ${
                driverTab === 'subscriptions' && !isNotificationsOpen
                  ? 'text-[#15803D] bg-emerald-50 font-black'
                  : 'text-[#16A34A] hover:text-[#15803D] hover:bg-emerald-50/70'
              }`}
            >
              <div className="relative">
                <IdCard className={`w-5 h-5 text-[#16A34A] ${driverTab === 'subscriptions' && !isNotificationsOpen ? 'stroke-[2.5]' : 'stroke-2'}`} />
                {userSubscription?.status === 'active' && (
                  <span className="absolute -top-1 -right-1 w-2 h-2 bg-[#16A34A] rounded-full" />
                )}
              </div>
              <span className="text-[10px] sm:text-[11px] font-bold tracking-tight whitespace-nowrap">{t.navPass || 'Pass'}</span>
            </button>

            <button
              type="button"
              onClick={() => {
                setIsNotificationsOpen(false);
                setDriverTab('profile');
                navigateTo('/profile');
              }}
              aria-label={t.navProfile || 'Profile'}
              aria-current={driverTab === 'profile' && !isNotificationsOpen ? 'page' : undefined}
              className={`flex-1 flex flex-col items-center justify-center gap-0.5 py-1 px-1 rounded-xl transition cursor-pointer min-h-[44px] ${
                driverTab === 'profile' && !isNotificationsOpen
                  ? 'text-[#0F2A4A] bg-sky-50 font-black'
                  : 'text-slate-400 hover:text-slate-600'
              }`}
            >
              <User className={`w-5 h-5 ${driverTab === 'profile' && !isNotificationsOpen ? 'stroke-[2.5] text-[#0284C7]' : 'stroke-2'}`} />
              <span className="text-[10px] sm:text-[11px] font-bold tracking-tight whitespace-nowrap">{t.navProfile || 'Profile'}</span>
            </button>
          </nav>
        </>
      )}

      {/* ========================================================================= */}
      {/* GLOBAL MODALS */}
      {/* ========================================================================= */}

      {/* 1. Lot Details Full Screen / Modal */}
      {detailModalLot && (
        <LotDetailModal
          lot={detailModalLot}
          onClose={() => setDetailModalLot(null)}
          onSelectSpaceForBooking={(space) => {
            setDetailModalLot(null);
            setIsVehicleModalOpen(true);
            setBookingDetailsTarget({ lot: detailModalLot, space });
          }}
          onStartNavigation={() => handleStartNavigation(detailModalLot)}
        />
      )}

      {/* 2. Vehicle Selector Modal ("Select Your Vehicle") */}
      <VehicleSelectorModal
        isOpen={isVehicleModalOpen}
        onClose={() => setIsVehicleModalOpen(false)}
        selectedVehicleId={selectedVehicle.id}
        onSelectVehicle={(v) => setSelectedVehicle(v)}
        onContinue={(v) => {
          setSelectedVehicle(v);
          setIsVehicleModalOpen(false);
          if (bookingDetailsTarget) {
            // open booking details modal
          }
        }}
      />

      {/* 3. Booking Details & Date & Duration Modal ("Book Parking Details") */}
      {bookingDetailsTarget && !isVehicleModalOpen && (
        <BookingDetailsModal
          isOpen={true}
          onClose={() => setBookingDetailsTarget(null)}
          lot={bookingDetailsTarget.lot}
          space={bookingDetailsTarget.space}
          selectedVehiclePlate={selectedVehicle.plate}
          onSuccessBooking={(b) => {
            setBookingDetailsTarget(null);
            setDriverTab('bookings');
          }}
        />
      )}

      {/* 3.5 Extend Booking Modal */}
      {bookingForExtension && (
        <ExtendBookingModal
          booking={bookingForExtension}
          onClose={() => setBookingForExtension(null)}
          onSuccess={() => {
            setBookingForExtension(null);
            setDriverTab('bookings');
          }}
        />
      )}

      {/* 4. Filter Bottom Sheet */}
      <SearchFilterSheet
        isOpen={isFilterSheetOpen}
        onClose={() => setIsFilterSheetOpen(false)}
        filters={filters}
        category={categoryFilter}
        onSelectCategory={(cat) => setCategoryFilter(cat)}
        onApplyFilters={(newFilters) => setFilters(newFilters)}
        onResetFilters={() => {
          setCategoryFilter('all');
          setFilters({
            sortBy: 'distance',
            maxDistance: 15,
            valetParkingOnly: false,
            evChargingOnly: false,
            coveredOnly: false,
            freeOnly: false,
            accessibleOnly: false
          });
        }}
      />

      {/* 5. Parkir Onboarding & Authentication Flow Modal */}
      <ParkirAuthFlowModal
        isOpen={isAuthModalOpen}
        initialScreen={authInitialScreen}
        onClose={() => setIsAuthModalOpen(false)}
        onSuccessComplete={(userData) => {
          setIsAuthModalOpen(false);
          setDriverTab('home');
        }}
      />

      {/* 5.5 Google Maps Destination-to-Destination Route Planner Modal */}
      <RoutePlannerModal
        isOpen={isRoutePlannerOpen}
        onClose={() => setIsRoutePlannerOpen(false)}
        onStartNavigation={(route) => {
          // Clear any previous parking lot destination navigation
          setActiveNavigationLot(null);
          setSelectedLot(null);
          setActiveTripNavigation(route);
          setDriverTab('map');
        }}
      />

      {/* 5.6 Set Current User Live Location Modal */}
      <SetUserLocationModal />

      {/* 6. Street View 360 Entrance Modal */}
      {streetViewLot && (
        <StreetViewModal
          lot={streetViewLot}
          lots={lots}
          onSelectLot={(lot) => setStreetViewLot(lot)}
          onClose={() => setStreetViewLot(null)}
        />
      )}

      {/* 7. Arrival Notification Modal */}
      {arrivalNoticeLot && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/65 backdrop-blur-sm animate-in fade-in"
          onClick={(e) => {
            if (e.target === e.currentTarget) setArrivalNoticeLot(null);
          }}
        >
          <div className="bg-white rounded-[32px] p-6 max-w-sm w-full text-center space-y-4 shadow-2xl border border-slate-100">
            <div className="w-16 h-16 rounded-2xl bg-sky-50 text-[#0F2A4A] flex items-center justify-center mx-auto shadow-inner">
              <CheckCircle2 className="w-9 h-9 text-[#0284C7]" />
            </div>
            <div>
              <h3 className="text-lg font-black text-slate-900">Arrived at Destination!</h3>
              <p className="text-xs text-slate-500 mt-1 leading-relaxed">
                Welcome to <span className="font-bold text-slate-800">{arrivalNoticeLot.name}</span>.
                {arrivalNoticeLot.isFreeParking || arrivalNoticeLot.hourlyRate === 0
                  ? ' Free public parking bay guidance ready.'
                  : ' Smart entrance barrier opening automatically via LPR vision camera.'}
              </p>
            </div>
            <div className="space-y-2 pt-1">
              <button
                onClick={() => {
                  const targetLot = arrivalNoticeLot;
                  setArrivalNoticeLot(null);
                  setDetailModalLot(targetLot);
                }}
                className="w-full py-3 px-4 rounded-full bg-[#16A34A] hover:bg-[#15803D] text-white font-black text-xs shadow-md transition cursor-pointer"
              >
                Select / View Parking Space
              </button>
              <button
                onClick={() => setArrivalNoticeLot(null)}
                className="w-full py-2.5 px-4 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs transition cursor-pointer"
              >
                Dismiss
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 7.5 Arrival Notification Modal for Google Maps Trip Destination */}
      {arrivalNoticeTripDest && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/65 backdrop-blur-sm animate-in fade-in"
          onClick={(e) => {
            if (e.target === e.currentTarget) setArrivalNoticeTripDest(null);
          }}
        >
          <div className="bg-white rounded-[32px] p-6 max-w-sm w-full text-center space-y-4 shadow-2xl border border-slate-100">
            <div className="w-16 h-16 rounded-2xl bg-emerald-50 text-emerald-600 flex items-center justify-center mx-auto shadow-inner ring-4 ring-emerald-100">
              <CheckCircle2 className="w-9 h-9" />
            </div>
            <div>
              <span className="text-[10px] font-mono font-bold uppercase tracking-wider text-emerald-700 bg-emerald-100/70 px-2.5 py-0.5 rounded-full">
                Trip Completed
              </span>
              <h3 className="text-lg font-black text-slate-900 mt-2">
                {t.arrivedAtDestination}
              </h3>
              <p className="text-xs text-slate-500 mt-1.5 leading-relaxed">
                Welcome to{' '}
                <span className="font-bold text-slate-800">
                  {lang === 'kh' && arrivalNoticeTripDest.nameKh
                    ? arrivalNoticeTripDest.nameKh
                    : arrivalNoticeTripDest.name}
                </span>
                . The navigation route has been completed and cleared.
              </p>
            </div>
            <div className="space-y-2 pt-1">
              <button
                onClick={() => {
                  setArrivalNoticeTripDest(null);
                  setIsRoutePlannerOpen(true);
                }}
                className="w-full py-3 px-4 rounded-full bg-indigo-900 hover:bg-indigo-950 text-white font-black text-xs shadow-md shadow-indigo-950/20 transition cursor-pointer flex items-center justify-center gap-2"
              >
                <span>{t.reachAnotherDestination}</span>
              </button>
              <button
                onClick={() => setArrivalNoticeTripDest(null)}
                className="w-full py-2.5 px-4 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs transition cursor-pointer"
              >
                Done
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 8. Professional Subscription Checkout Gateway Modal */}
      <SubscriptionCheckoutModal
        plan={selectedSubscriptionPlan}
        isOpen={isSubscriptionCheckoutOpen}
        onClose={closeSubscriptionCheckout}
        onSuccess={() => {
          setSubTab('my_subscription');
          setDriverTab('subscriptions');
        }}
      />

    </div>
  );

  // If mobile frame is toggled on, show an iPhone device frame mockup
  if (isMobileFrame) {
    return (
      <div className="h-[calc(100vh-4rem)] bg-slate-950 flex items-center justify-center p-2 sm:p-4 overflow-hidden">
        <div className="w-full max-w-[390px] h-full max-h-[820px] bg-black rounded-[44px] p-3 shadow-2xl border-4 border-slate-800 relative flex flex-col ring-8 ring-slate-900/80">
          {/* Dynamic Island cutout */}
          <div className="absolute top-4 left-1/2 -translate-x-1/2 w-28 h-5 bg-black rounded-full z-50 flex items-center justify-between px-3 text-white pointer-events-none">
            <div className="w-2.5 h-2.5 rounded-full bg-slate-900 border border-slate-800"></div>
            <div className="w-3 h-3 rounded-full bg-indigo-500/30"></div>
          </div>

          {/* Screen Content */}
          <div className="w-full h-full rounded-[34px] overflow-hidden relative bg-[#F8FAFC] flex flex-col">
            {content}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="w-full h-full relative overflow-hidden">
      {content}
    </div>
  );
};
