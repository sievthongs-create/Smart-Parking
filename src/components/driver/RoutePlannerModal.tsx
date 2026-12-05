import React, { useState, useEffect, useMemo } from 'react';
import { useParking } from '../../context/ParkingContext';
import {
  DestinationPoint,
  TravelModeType,
  TripRoute,
  ParkingLot,
  MultiRouteTrip,
  AlternativeRoute
} from '../../types';
import {
  POPULAR_MAP_DESTINATIONS,
  findNearestParkingLot,
  parkingLotToDestinationPoint,
  calculateDistanceMeters
} from '../../data/landmarksData';
import { calculateTripRoute, calculateAlternativeRoutes } from '../../utils/routeCalculator';
import {
  X,
  ArrowUpDown,
  Navigation,
  MapPin,
  Car,
  Compass,
  Footprints,
  Bus,
  Check,
  ChevronRight,
  ExternalLink,
  Sparkles,
  Search,
  Plus,
  Clock,
  Radio,
  ArrowRight,
  ShieldCheck,
  RotateCcw,
  Zap,
  Info,
  Crosshair,
  RefreshCw,
  Trash2,
  AlertTriangle,
  Bike
} from 'lucide-react';

interface RoutePlannerModalProps {
  isOpen: boolean;
  onClose: () => void;
  onStartNavigation: (route: TripRoute) => void;
}

export const RoutePlannerModal: React.FC<RoutePlannerModalProps> = ({
  isOpen,
  onClose,
  onStartNavigation
}) => {
  const {
    lots,
    tripRoute,
    setTripRoute,
    setMapPickingMode,
    userLocation,
    detectCurrentLocationAuto,
    isLocatingUser,
    setIsLocationModalOpen,
    t,
    lang,
    setSelectedLot
  } = useParking();

  const currentUserPoint: DestinationPoint = useMemo(() => {
    return {
      id: 'current-user-pos',
      name: userLocation.isAutoDetected
        ? `Your Live GPS (${userLocation.lat.toFixed(4)}, ${userLocation.lng.toFixed(4)})`
        : (userLocation.name || 'Your Current Location'),
      nameKh: userLocation.nameKh || 'ទីតាំងបច្ចុប្បន្នរបស់អ្នក',
      lat: userLocation.lat,
      lng: userLocation.lng,
      type: 'current_location',
      address: userLocation.isAutoDetected ? 'Auto-detected via device GPS' : 'Phnom Penh Center',
      emoji: '📍'
    };
  }, [userLocation]);

  // Selected Origin & Destination
  const [origin, setOrigin] = useState<DestinationPoint>(() => {
    return tripRoute?.origin || currentUserPoint;
  });

  // Automatically update origin when auto-detected GPS updates (if origin is current location)
  useEffect(() => {
    if (origin.type === 'current_location') {
      setOrigin(currentUserPoint);
    }
  }, [currentUserPoint]);

  const [destination, setDestination] = useState<DestinationPoint | null>(() => {
    return tripRoute?.destination || null;
  });

  const [nextDestination, setNextDestination] = useState<DestinationPoint | null>(() => {
    return tripRoute?.nextDestination || null;
  });

  const [showNextDestField, setShowNextDestField] = useState<boolean>(!!tripRoute?.nextDestination);
  const [travelMode, setTravelMode] = useState<TravelModeType>('DRIVING');
  const [isCalculating, setIsCalculating] = useState<boolean>(false);
  const [activeSelector, setActiveSelector] = useState<'origin' | 'destination' | 'next' | null>(null);
  const [selectorSearch, setSelectorSearch] = useState<string>('');
  const [multiTrip, setMultiTrip] = useState<MultiRouteTrip | null>(null);
  const [selectedRouteIndex, setSelectedRouteIndex] = useState<number | null>(null);
  const [isGMapConfirmOpen, setIsGMapConfirmOpen] = useState<boolean>(false);

  // Re-calculate routes when origin, destination, or travelMode change (only when modal is open and destination selected)
  // Keeps routes initially unselected and clears old selection on origin/destination change
  useEffect(() => {
    if (!isOpen || !origin || !destination) {
      setMultiTrip(null);
      setSelectedRouteIndex(null);
      setTripRoute(null);
      return;
    }
    const currentOrigin = origin;
    const currentDest = destination;
    let isMounted = true;
    async function updateRoute() {
      setIsCalculating(true);
      setSelectedRouteIndex(null);
      setTripRoute(null);
      try {
        const multi = await calculateAlternativeRoutes(currentOrigin, currentDest, travelMode);
        if (isMounted) {
          setMultiTrip(multi);
        }
      } catch (err) {
        console.error('Route calculation failed:', err);
      } finally {
        if (isMounted) setIsCalculating(false);
      }
    }
    updateRoute();
    return () => {
      isMounted = false;
    };
  }, [isOpen, origin, destination, travelMode, nextDestination, setTripRoute]);

  const handleSelectRoute = (idx: number) => {
    if (!multiTrip || !multiTrip.routes[idx]) return;
    setSelectedRouteIndex(idx);
    const selected = multiTrip.routes[idx];
    setTripRoute({
      origin,
      destination: destination!,
      nextDestination,
      travelMode,
      distanceKm: selected.distanceKm,
      durationMins: selected.durationInTrafficMins || selected.durationMins,
      trafficStatus: selected.trafficStatus,
      steps: selected.steps,
      pathCoordinates: selected.pathCoordinates,
      isStraightLineEstimate: selected.isStraightLineEstimate
    });
  };

  // Nearest parking lot to the chosen final destination
  const nearestParking = useMemo(() => {
    if (!destination) return null;
    return findNearestParkingLot({ lat: destination.lat, lng: destination.lng }, lots);
  }, [destination, lots]);

  // All available destination choices for picker
  const allChoices = useMemo(() => {
    const list: DestinationPoint[] = [
      currentUserPoint,
      ...POPULAR_MAP_DESTINATIONS,
      ...lots.map(parkingLotToDestinationPoint)
    ];

    if (!selectorSearch.trim()) return list;

    const q = selectorSearch.toLowerCase();
    return list.filter((p) => {
      const matchName = p.name.toLowerCase().includes(q);
      const matchKh = p.nameKh?.includes(q);
      const matchAddr = p.address?.toLowerCase().includes(q);
      return matchName || matchKh || matchAddr;
    });
  }, [lots, selectorSearch, currentUserPoint]);

  const handleSwap = () => {
    if (!destination) return;
    const temp = origin;
    setOrigin(destination);
    setDestination(temp);
  };

  const handleSelectChoice = (point: DestinationPoint) => {
    if (activeSelector === 'origin') {
      setOrigin(point);
    } else if (activeSelector === 'destination') {
      // When choosing another destination: remove previous destination and extra stops
      setDestination(point);
      setNextDestination(null);
      setShowNextDestField(false);
    } else if (activeSelector === 'next') {
      setNextDestination(point);
    }
    setActiveSelector(null);
    setSelectorSearch('');
  };

  const handlePickOnMap = (target: 'origin' | 'destination' | 'next') => {
    setMapPickingMode(target === 'next' ? 'nextDestination' : target);
    onClose();
  };

  const handleChooseNearestParkingAsDestination = () => {
    if (!nearestParking) return;
    const parkingPoint = parkingLotToDestinationPoint(nearestParking.lot);
    // Chain destination: make parking lot the intermediate stop and original destination as next
    setNextDestination(destination);
    setShowNextDestField(true);
    setDestination(parkingPoint);
    setSelectedLot(nearestParking.lot);
  };

  const googleMapsUrl = useMemo(() => {
    if (!origin || !destination) return '#';
    let modeParam = 'driving';
    if (travelMode === 'WALKING') modeParam = 'walking';
    else if (travelMode === 'TRANSIT') modeParam = 'transit';
    else if (travelMode === 'BICYCLING' || travelMode === 'TWO_WHEELER') modeParam = 'bicycling';

    return `https://www.google.com/maps/dir/?api=1&origin=${origin.lat},${origin.lng}&destination=${destination.lat},${destination.lng}&travelmode=${modeParam}`;
  }, [origin, destination, travelMode]);

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-slate-950/70 backdrop-blur-md animate-fade-in">
      <div className="bg-white rounded-3xl w-full max-w-xl max-h-[92vh] flex flex-col shadow-2xl border border-slate-100 overflow-hidden">
        
        {/* Header */}
        <div className="p-4 sm:p-5 border-b border-slate-100 flex items-center justify-between bg-gradient-to-r from-blue-900 via-indigo-900 to-slate-900 text-white">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-blue-500/30 border border-blue-400/40 flex items-center justify-center text-blue-200 shadow-md">
              <Navigation className="w-5 h-5 text-blue-300" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="font-extrabold text-base sm:text-lg text-white">
                  {t.routePlannerTitle}
                </h3>
                <span className="px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 border border-emerald-400/30 text-[10px] font-bold uppercase tracking-wider">
                  Live
                </span>
              </div>
              <p className="text-xs text-blue-200/80 line-clamp-1">
                {t.routePlannerSubtitle}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {tripRoute && (
              <button
                type="button"
                onClick={() => {
                  setTripRoute(null);
                  setDestination(null);
                  setNextDestination(null);
                  setShowNextDestField(false);
                  onClose();
                }}
                className="px-2.5 py-1.5 rounded-xl bg-white/10 hover:bg-rose-500/20 text-blue-100 hover:text-rose-200 border border-white/20 text-xs font-bold transition flex items-center gap-1 cursor-pointer"
                title={t.clearRoute}
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">{t.clearRoute}</span>
              </button>
            )}

            <button
              onClick={onClose}
              className="w-8 h-8 rounded-full bg-white/10 hover:bg-white/20 text-white flex items-center justify-center transition cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Content Body */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-5 space-y-4 text-slate-800">
          
          {/* Origin & Destination Route Card */}
          <div className="bg-slate-50 rounded-2xl p-3.5 sm:p-4 border border-slate-200/80 shadow-xs relative">
            
            {/* Visual Route Connector Line */}
            <div className="absolute left-7 top-9 bottom-9 w-0.5 bg-dashed border-l-2 border-indigo-300 z-0 pointer-events-none"></div>

            {/* Point A: Origin */}
            <div className="relative z-10 flex items-center gap-3 mb-2.5">
              <div className="w-8 h-8 rounded-full bg-emerald-600 text-white font-black text-xs flex items-center justify-center shadow-md ring-4 ring-emerald-100 shrink-0">
                A
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex items-center justify-between">
                  <span className="text-[10px] uppercase font-bold text-slate-400 tracking-wider block">
                    {t.routeFromDestination}
                  </span>
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => {
                        onClose();
                        setIsLocationModalOpen(true);
                      }}
                      className="text-[10px] text-indigo-700 bg-indigo-50 hover:bg-indigo-100 px-2 py-0.5 rounded-full font-bold transition cursor-pointer"
                      title="Set live location via presets or map"
                    >
                      Set Location
                    </button>
                    {/* Auto-Locate GPS Button */}
                    <button
                      type="button"
                      onClick={() => {
                        detectCurrentLocationAuto((newLoc) => {
                          const pt: DestinationPoint = {
                            id: 'current-user-pos',
                            name: `Your Live GPS (${newLoc.lat.toFixed(4)}, ${newLoc.lng.toFixed(4)})`,
                            nameKh: 'ទីតាំង GPS ជាក់ស្តែងបច្ចុប្បន្ន',
                            lat: newLoc.lat,
                            lng: newLoc.lng,
                            type: 'current_location',
                            emoji: '📍'
                          };
                          setOrigin(pt);
                        });
                      }}
                      disabled={isLocatingUser}
                      className="text-[10px] text-emerald-800 bg-emerald-100/80 hover:bg-emerald-200 px-2 py-0.5 rounded-full flex items-center gap-1 font-extrabold transition cursor-pointer"
                      title="Auto-Detect Current GPS Location"
                    >
                      {isLocatingUser ? (
                        <RefreshCw className="w-2.5 h-2.5 animate-spin text-emerald-700" />
                      ) : (
                        <Crosshair className="w-2.5 h-2.5 text-emerald-700" />
                      )}
                      <span>{userLocation.isAutoDetected ? 'GPS Auto-Set' : 'Auto GPS'}</span>
                    </button>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setActiveSelector('origin')}
                  className="w-full text-left font-bold text-xs sm:text-sm text-slate-900 truncate hover:text-blue-600 flex items-center justify-between group transition py-1"
                >
                  <span className="truncate flex items-center gap-1.5">
                    {origin.type === 'current_location' && userLocation.isAutoDetected && (
                      <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse shrink-0"></span>
                    )}
                    <span className="truncate">
                      {lang === 'kh' && origin.nameKh ? origin.nameKh : origin.name}
                    </span>
                  </span>
                  <span className="text-xs text-indigo-600 group-hover:underline shrink-0 ml-2 font-medium">
                    Change
                  </span>
                </button>
              </div>
            </div>

            {/* Swap Button Divider */}
            <div className="flex items-center justify-end my-1 px-2 relative z-10">
              <button
                type="button"
                onClick={handleSwap}
                className="p-1.5 rounded-full bg-white border border-slate-300 hover:bg-slate-100 text-slate-600 shadow-xs transition flex items-center gap-1.5 text-xs font-semibold px-3 cursor-pointer"
                title={t.swapDestinations}
              >
                <ArrowUpDown className="w-3.5 h-3.5 text-indigo-600" />
                <span className="text-[11px] text-slate-700">{t.swapDestinations}</span>
              </button>
            </div>

            {/* Point B: Destination */}
            <div className="relative z-10 flex items-center gap-3">
              <div className="w-8 h-8 rounded-full bg-rose-600 text-white font-black text-xs flex items-center justify-center shadow-md ring-4 ring-rose-100 shrink-0">
                B
              </div>
              <div className="flex-1 min-w-0">
                <span className="text-[10px] uppercase font-bold text-slate-400 tracking-wider block">
                  {t.routeToDestination}
                </span>
                <button
                  type="button"
                  onClick={() => setActiveSelector('destination')}
                  className="w-full text-left font-bold text-xs sm:text-sm text-slate-900 truncate hover:text-blue-600 flex items-center justify-between group transition py-1"
                >
                  <span className="truncate">
                    {destination
                      ? (lang === 'kh' && destination.nameKh ? destination.nameKh : destination.name)
                      : '+ Select Destination (Point B)...'}
                  </span>
                  <span className="text-xs text-indigo-600 group-hover:underline shrink-0 ml-2 font-medium">
                    {destination ? 'Change' : 'Select'}
                  </span>
                </button>
              </div>
            </div>

            {/* Optional Point C: Next Stop */}
            {showNextDestField && (
              <div className="relative z-10 flex items-center gap-3 mt-3 pt-3 border-t border-slate-200">
                <div className="w-8 h-8 rounded-full bg-amber-500 text-white font-black text-xs flex items-center justify-center shadow-md ring-4 ring-amber-100 shrink-0">
                  C
                </div>
                <div className="flex-1 min-w-0">
                  <span className="text-[10px] uppercase font-bold text-slate-400 tracking-wider block">
                    {t.nextDestinationStep}
                  </span>
                  <button
                    type="button"
                    onClick={() => setActiveSelector('next')}
                    className="w-full text-left font-bold text-xs sm:text-sm text-slate-900 truncate hover:text-blue-600 flex items-center justify-between group transition py-1"
                  >
                    <span className="truncate">
                      {nextDestination
                        ? (lang === 'kh' && nextDestination.nameKh ? nextDestination.nameKh : nextDestination.name)
                        : '+ Select Next Destination...'}
                    </span>
                    <span className="text-xs text-indigo-600 group-hover:underline shrink-0 ml-2 font-medium">
                      {nextDestination ? 'Change' : 'Select'}
                    </span>
                  </button>
                </div>
                {nextDestination && (
                  <button
                    type="button"
                    onClick={() => {
                      setNextDestination(null);
                      setShowNextDestField(false);
                    }}
                    className="p-1 rounded-full text-slate-400 hover:text-slate-600"
                    title="Remove stop"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            )}

            {/* Add Next Destination Button */}
            {!showNextDestField && (
              <div className="mt-2 pt-2 border-t border-slate-200/60 flex justify-end">
                <button
                  type="button"
                  onClick={() => setShowNextDestField(true)}
                  className="text-xs font-semibold text-indigo-700 hover:text-indigo-900 flex items-center gap-1 cursor-pointer transition"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>{t.addNextDestination}</span>
                </button>
              </div>
            )}
          </div>

          {/* Quick "Pick from Map" banner */}
          <div className="bg-indigo-50/70 rounded-2xl p-3 border border-indigo-100 flex items-center justify-between text-xs">
            <div className="flex items-center gap-2 text-indigo-900">
              <MapPin className="w-4 h-4 text-indigo-600 shrink-0" />
              <span>{t.useDestinationFromMap}</span>
            </div>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => handlePickOnMap('origin')}
                className="px-2.5 py-1 rounded-xl bg-white text-indigo-700 font-bold border border-indigo-200 shadow-xs hover:bg-indigo-100 transition cursor-pointer text-[11px]"
              >
                Set [A]
              </button>
              <button
                type="button"
                onClick={() => handlePickOnMap('destination')}
                className="px-2.5 py-1 rounded-xl bg-indigo-600 text-white font-bold shadow-xs hover:bg-indigo-700 transition cursor-pointer text-[11px]"
              >
                Set [B]
              </button>
            </div>
          </div>

          {/* Travel Mode Selector */}
          <div>
            <label className="text-xs font-bold text-slate-600 uppercase tracking-wider block mb-2">
              Travel Mode
            </label>
            <div className="grid grid-cols-4 gap-2">
              {[
                { mode: 'WALKING' as TravelModeType, label: t.modeWalking || t.walkingMode, icon: <Footprints className="w-4 h-4" /> },
                { mode: 'TWO_WHEELER' as TravelModeType, label: t.modeMotorcycle || t.motoMode, icon: <Zap className="w-4 h-4" /> },
                { mode: 'DRIVING' as TravelModeType, label: t.modeCar || t.drivingMode, icon: <Car className="w-4 h-4" /> },
                { mode: 'BICYCLING' as TravelModeType, label: t.modeBicycle || 'Bicycle', icon: <Bike className="w-4 h-4" /> }
              ].map((item) => (
                <button
                  key={item.mode}
                  type="button"
                  onClick={() => setTravelMode(item.mode)}
                  className={`flex flex-col items-center justify-center p-2.5 rounded-2xl border text-center transition cursor-pointer ${
                    travelMode === item.mode
                      ? 'bg-[#0F2A4A] text-white border-[#0F2A4A] shadow-md ring-2 ring-sky-400/30'
                      : 'bg-white text-slate-700 border-slate-200 hover:bg-sky-50'
                  }`}
                >
                  <div className="mb-1">{item.icon}</div>
                  <span className="text-[11px] font-bold leading-tight line-clamp-1">{item.label}</span>
                </button>
              ))}
            </div>
          </div>

          {/* Route Alternatives Selection (Up to 3 real routes from Google Maps) */}
          {multiTrip && (
            <div className="space-y-2">
              <div className="flex items-center justify-between text-xs font-bold text-slate-600 uppercase tracking-wider">
                <span>Available Routes ({multiTrip.routes.length})</span>
                <span className="text-[11px] font-normal lowercase text-slate-500">
                  {selectedRouteIndex !== null ? 'tap another to switch' : 'choose a route below'}
                </span>
              </div>

              {multiTrip.routes.some((r) => r.isStraightLineEstimate) && (
                <div className="p-2.5 rounded-xl bg-amber-50 border border-amber-200 text-amber-900 text-xs flex items-center gap-2">
                  <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0" />
                  <span>Straight-line estimate only. Google Maps road navigation is unavailable for this path.</span>
                </div>
              )}

              {multiTrip.routes.length === 0 ? (
                <div className="p-4 rounded-xl bg-amber-50 border border-amber-200 text-center text-xs text-amber-900">
                  No driving routes found between the selected locations.
                </div>
              ) : (
                <div className="grid grid-cols-1 gap-2">
                  {multiTrip.routes.map((r, idx) => {
                    const isSelected = selectedRouteIndex === idx;
                    return (
                      <div
                        key={r.id}
                        onClick={() => handleSelectRoute(idx)}
                        style={{ borderColor: isSelected ? r.color : undefined }}
                        className={`p-3 rounded-2xl border-2 transition cursor-pointer flex items-center justify-between gap-3 ${
                          isSelected
                            ? 'bg-indigo-50/70 border-indigo-600 shadow-sm ring-2 ring-indigo-500/20'
                            : 'bg-white border-slate-200 hover:border-slate-300'
                        }`}
                      >
                        <div className="min-w-0 flex items-center gap-2.5">
                          <div
                            className="w-3.5 h-3.5 rounded-full shrink-0 shadow-xs"
                            style={{ backgroundColor: r.color }}
                          />
                          <div className="min-w-0">
                            <div className="flex items-center gap-2">
                              <span className="font-extrabold text-xs text-slate-900 truncate">
                                {r.name}
                              </span>
                              {r.recommendationTag === 'fastest' && (
                                <span className="text-[9px] px-1.5 py-0.5 rounded-full bg-emerald-600 text-white font-black uppercase tracking-wider">
                                  FASTEST (ADVISORY)
                                </span>
                              )}
                              {r.recommendationTag === 'shortest' && (
                                <span className="text-[9px] px-1.5 py-0.5 rounded-full bg-purple-600 text-white font-black uppercase tracking-wider">
                                  SHORTEST (ADVISORY)
                                </span>
                              )}
                              {r.recommendationTag === 'least_congested' && (
                                <span className="text-[9px] px-1.5 py-0.5 rounded-full bg-blue-600 text-white font-black uppercase tracking-wider">
                                  LEAST TRAFFIC (ADVISORY)
                                </span>
                              )}
                            </div>
                            <span className="text-[11px] text-slate-500 truncate block">
                              {r.summary}
                            </span>
                          </div>
                        </div>

                        <div className="text-right shrink-0">
                          <div className="flex items-center gap-1 justify-end">
                            <span className="font-black text-xs text-slate-900">
                              {r.durationInTrafficText || r.durationText}
                            </span>
                            {!r.isTrafficAware && (
                              <span className="text-[8px] px-1 rounded bg-slate-100 text-slate-600 font-bold uppercase">
                                Est
                              </span>
                            )}
                          </div>
                          <span className="text-[10px] text-slate-400 block font-mono">
                            {r.distanceText}
                          </span>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {/* Live Calculated Route Statistics */}
          {tripRoute && (
            <div className="bg-gradient-to-br from-slate-900 to-indigo-950 text-white rounded-2xl p-4 shadow-xl border border-indigo-900/50">
              <div className="flex items-center justify-between border-b border-indigo-800/40 pb-3 mb-3">
                <div className="flex items-center gap-2">
                  <span className="w-2.5 h-2.5 rounded-full bg-emerald-400 animate-pulse"></span>
                  <span className="text-xs font-mono uppercase tracking-wider text-indigo-300">
                    Live Route Overview
                  </span>
                </div>
                <div className="flex items-center gap-1.5 text-xs">
                  <span className="text-slate-300 text-[11px]">Traffic:</span>
                  <span
                    className={`font-bold px-2 py-0.5 rounded-full text-[10px] uppercase ${
                      tripRoute.trafficStatus === 'heavy'
                        ? 'bg-rose-500/20 text-rose-300 border border-rose-500/40'
                        : tripRoute.trafficStatus === 'moderate'
                        ? 'bg-amber-500/20 text-amber-300 border border-amber-500/40'
                        : 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40'
                    }`}
                  >
                    {tripRoute.trafficStatus}
                  </span>
                </div>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                <div>
                  <span className="text-[10px] text-slate-400 uppercase font-semibold block">Distance</span>
                  <span className="font-mono font-black text-xl text-white">
                    {tripRoute.distanceKm} km
                  </span>
                </div>
                <div>
                  <span className="text-[10px] text-slate-400 uppercase font-semibold block">Estimated Time</span>
                  <span className="font-mono font-black text-xl text-emerald-300 flex items-center gap-1">
                    <Clock className="w-4 h-4 text-emerald-400" />
                    {tripRoute.durationMins} mins
                  </span>
                </div>
                <div className="col-span-2 sm:col-span-1">
                  <span className="text-[10px] text-slate-400 uppercase font-semibold block">Navigation Legs</span>
                  <span className="font-bold text-sm text-indigo-200">
                    {tripRoute.steps.length} turns
                  </span>
                </div>
              </div>

              {/* Turn-by-turn guidance accordion preview */}
              <div className="mt-3 pt-3 border-t border-indigo-800/40 space-y-2">
                <span className="text-[10px] uppercase font-bold text-indigo-300 block">
                  Turn-by-turn Guidance Preview
                </span>
                <div className="space-y-1.5 max-h-28 overflow-y-auto pr-1 text-xs">
                  {tripRoute.steps.map((st, i) => (
                    <div
                      key={i}
                      className="flex items-start gap-2 bg-indigo-950/40 rounded-xl p-2 border border-indigo-800/30 text-slate-200"
                    >
                      <span className="w-4 h-4 rounded-full bg-blue-500/30 text-blue-300 text-[10px] font-bold flex items-center justify-center shrink-0 mt-0.5">
                        {i + 1}
                      </span>
                      <div className="flex-1 leading-tight">
                        <p>{lang === 'kh' && st.instructionKh ? st.instructionKh : st.instruction}</p>
                      </div>
                      <span className="text-[10px] font-mono text-indigo-300 font-semibold shrink-0">
                        {st.distance}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* Smart Parking at Destination Card */}
          {nearestParking && destination && destination.type !== 'parking_lot' && (
            <div className="bg-emerald-50 rounded-2xl p-4 border border-emerald-200 shadow-xs">
              <div className="flex items-center justify-between mb-2">
                <div className="flex items-center gap-2">
                  <span className="text-base">🅿️</span>
                  <h4 className="font-bold text-xs sm:text-sm text-emerald-950">
                    {t.nearestParkingAtDestination}
                  </h4>
                </div>
                <span className="text-[11px] font-mono font-bold text-emerald-700 bg-emerald-100 px-2 py-0.5 rounded-full">
                  {nearestParking.distanceMeters} m from destination
                </span>
              </div>

              <div className="flex items-center justify-between text-xs text-emerald-900 bg-white rounded-xl p-2.5 border border-emerald-200 mb-2.5">
                <div>
                  <span className="font-extrabold block text-slate-900">
                    {nearestParking.lot.name}
                  </span>
                  <span className="text-[11px] text-slate-500 line-clamp-1">
                    {nearestParking.lot.address}
                  </span>
                </div>
                <div className="text-right shrink-0 ml-3">
                  <span className="font-bold text-emerald-700 block">
                    {nearestParking.lot.availableSpaces} free bays
                  </span>
                  <span className="font-mono text-slate-700 font-semibold text-[11px]">
                    ${nearestParking.lot.hourlyRate}/hr
                  </span>
                </div>
              </div>

              <button
                type="button"
                onClick={handleChooseNearestParkingAsDestination}
                className="w-full py-2 px-3 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white font-bold text-xs transition cursor-pointer flex items-center justify-center gap-1.5 shadow-xs"
              >
                <Zap className="w-3.5 h-3.5" />
                <span>Park Here First, then walk to {destination.name}</span>
              </button>
            </div>
          )}
        </div>

        {/* Footer Actions */}
        <div className="p-4 sm:p-5 border-t border-slate-100 bg-slate-50/80 flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-2.5">
          <button
            type="button"
            onClick={() => setIsGMapConfirmOpen(true)}
            className="py-2.5 px-4 rounded-2xl bg-white hover:bg-slate-100 text-blue-700 font-bold text-xs border border-blue-200 shadow-xs transition flex items-center justify-center gap-2 cursor-pointer"
          >
            <ExternalLink className="w-4 h-4 text-blue-600" />
            <span>{t.openInGoogleMaps}</span>
          </button>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 sm:flex-initial py-2.5 px-4 rounded-2xl bg-slate-200 hover:bg-slate-300 text-slate-700 font-bold text-xs transition cursor-pointer"
            >
              View On Map
            </button>

            <button
              type="button"
              disabled={!tripRoute || selectedRouteIndex === null || !!tripRoute.isStraightLineEstimate}
              onClick={() => {
                if (tripRoute && selectedRouteIndex !== null && !tripRoute.isStraightLineEstimate) {
                  onStartNavigation(tripRoute);
                  onClose();
                }
              }}
              className={`flex-1 sm:flex-initial py-2.5 px-5 rounded-2xl font-bold text-xs shadow-lg transition cursor-pointer flex items-center justify-center gap-2 ${
                tripRoute && selectedRouteIndex !== null && !tripRoute.isStraightLineEstimate
                  ? 'bg-indigo-900 hover:bg-indigo-950 text-white shadow-indigo-950/20'
                  : 'bg-slate-200 text-slate-400 cursor-not-allowed shadow-none'
              }`}
            >
              <Navigation className="w-4 h-4 text-emerald-400" />
              <span>
                {selectedRouteIndex === null
                  ? 'Start Trip Navigation (Select Route First)'
                  : tripRoute?.isStraightLineEstimate
                  ? 'Navigation Unavailable (Straight-Line Only)'
                  : t.startTripNavigation}
              </span>
            </button>
          </div>
        </div>

        {/* External Google Maps Confirmation Dialog */}
        {isGMapConfirmOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-xs">
            <div className="bg-white rounded-2xl max-w-md w-full p-5 space-y-4 shadow-2xl border border-slate-200 animate-in fade-in">
              <div className="flex items-start gap-3">
                <div className="w-10 h-10 rounded-xl bg-blue-50 border border-blue-200 flex items-center justify-center text-blue-600 shrink-0">
                  <ExternalLink className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="font-extrabold text-sm sm:text-base text-slate-900">
                    Open Route in Google Maps
                  </h3>
                  <p className="text-xs text-slate-500 mt-0.5">
                    External Navigation Notice
                  </p>
                </div>
              </div>

              <div className="p-3 rounded-xl bg-amber-50 border border-amber-200 text-xs text-amber-900 space-y-1.5">
                <p className="font-bold flex items-center gap-1.5 text-amber-950">
                  <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0" />
                  <span>Notice: Route may be recalculated</span>
                </p>
                <p className="text-[11px] text-amber-800 leading-relaxed">
                  Google Maps will open navigation to <strong>{destination?.name}</strong>. Note that Google Maps computes its own navigation and <strong>may recalculate or select a different route, and may not preserve the exact alternative chosen</strong> in this planner.
                </p>
              </div>

              <div className="flex items-center justify-end gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => setIsGMapConfirmOpen(false)}
                  className="px-4 py-2 rounded-xl text-xs font-bold text-slate-600 hover:bg-slate-100 transition cursor-pointer"
                >
                  Cancel
                </button>
                <a
                  href={googleMapsUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={() => setIsGMapConfirmOpen(false)}
                  className="px-4 py-2 rounded-xl text-xs font-bold bg-[#4285F4] hover:bg-[#3367D6] text-white flex items-center gap-1.5 transition shadow-sm cursor-pointer"
                >
                  <span>Continue to Google Maps</span>
                  <ExternalLink className="w-3.5 h-3.5" />
                </a>
              </div>
            </div>
          </div>
        )}

        {/* Nested Destination Picker Drawer / Dropdown */}
        {activeSelector && (
          <div className="absolute inset-0 bg-white z-50 flex flex-col animate-fade-in">
            <div className="p-4 border-b border-slate-100 flex items-center justify-between bg-slate-900 text-white">
              <div>
                <h4 className="font-extrabold text-sm text-white">
                  {activeSelector === 'origin'
                    ? 'Select Origin (Point A)'
                    : activeSelector === 'destination'
                    ? 'Select Destination (Point B)'
                    : 'Select Next Stop (Point C)'}
                </h4>
                <p className="text-xs text-slate-300">
                  Choose from popular landmarks, parking lots, or click Google Map
                </p>
              </div>
              <button
                type="button"
                onClick={() => setActiveSelector(null)}
                className="w-8 h-8 rounded-full bg-white/10 text-white flex items-center justify-center"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Search Input */}
            <div className="p-3 bg-slate-50 border-b border-slate-200 flex items-center gap-2">
              <Search className="w-4 h-4 text-slate-400" />
              <input
                type="text"
                value={selectorSearch}
                onChange={(e) => setSelectorSearch(e.target.value)}
                placeholder="Search landmarks, parking lots, boulevards..."
                className="flex-1 bg-transparent text-xs font-medium text-slate-900 focus:outline-hidden"
                autoFocus
              />
              {selectorSearch && (
                <button
                  type="button"
                  onClick={() => setSelectorSearch('')}
                  className="text-slate-400 hover:text-slate-600 text-xs"
                >
                  Clear
                </button>
              )}
            </div>

            {/* 1-tap "Select Directly on Google Map" button */}
            <div className="p-3 border-b border-slate-100 bg-indigo-50/50">
              <button
                type="button"
                onClick={() => handlePickOnMap(activeSelector)}
                className="w-full py-2.5 px-3 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold transition flex items-center justify-center gap-2 shadow-xs cursor-pointer"
              >
                <MapPin className="w-4 h-4" />
                <span>📍 Click anywhere on Google Map to place pin</span>
              </button>
            </div>

            {/* List of choices */}
            <div className="flex-1 overflow-y-auto p-3 space-y-1.5 divide-y divide-slate-100">
              {allChoices.map((choice) => (
                <button
                  key={choice.id}
                  type="button"
                  onClick={() => handleSelectChoice(choice)}
                  className="w-full text-left p-2.5 rounded-xl hover:bg-slate-100 transition flex items-center justify-between group cursor-pointer"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <span className="text-xl shrink-0">{choice.emoji || '📍'}</span>
                    <div className="min-w-0">
                      <h5 className="font-bold text-xs text-slate-900 truncate group-hover:text-indigo-600">
                        {lang === 'kh' && choice.nameKh ? choice.nameKh : choice.name}
                      </h5>
                      <p className="text-[11px] text-slate-400 truncate">{choice.address}</p>
                    </div>
                  </div>
                  <ChevronRight className="w-4 h-4 text-slate-300 group-hover:text-indigo-600 shrink-0 ml-2" />
                </button>
              ))}
            </div>
          </div>
        )}

      </div>
    </div>
  );
};
