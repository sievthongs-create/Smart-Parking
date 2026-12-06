import React, { useMemo, useState } from 'react';
import { useParking } from '../../context/ParkingContext';
import { ParkingLot, TravelModeType, TripRoute } from '../../types';
import { calculateFourModeEstimates, formatDistanceSmart, getRouteCongestionInfo } from '../../utils/routeCalculator';
import { calculateDistanceMeters, parkingLotToDestinationPoint } from '../../data/landmarksData';
import { ParkingMap } from './ParkingMap';
import { NavigationOverlay } from './NavigationOverlay';
import { navigateTo } from '../../services/router';
import {
  Navigation,
  MapPin,
  Footprints,
  Bike,
  Car,
  Compass,
  Accessibility,
  ExternalLink,
  CheckCircle2,
  Crosshair,
  ArrowRight,
  Clock,
  Route,
  Sparkles,
  CornerUpRight,
  CornerUpLeft,
  ArrowUp,
  Flag,
  RefreshCw,
  AlertTriangle,
  Info,
} from 'lucide-react';

export const NavigationView: React.FC = () => {
  const {
    lots,
    selectedLot,
    setSelectedLot,
    selectedSpace,
    clearSelectedSpace,
    userLocation,
    locationPermissionState,
    requestUserGeolocation,
    isLocatingUser,
    setIsLocationModalOpen,
    selectedTransportMode,
    setSelectedTransportMode,
    accessibilityPriority,
    setAccessibilityPriority,
    tripRoute,
    setTripRoute,
    multiRouteTrip,
    selectedAlternativeIndex,
    setSelectedAlternativeIndex,
    calculateAndShowAlternativesForLot,
    isRoutingLoading,
    activeNavigationLot,
    setActiveNavigationLot,
    activeTripNavigation,
    setActiveTripNavigation,
    setDriverTab,
    lang,
    t,
  } = useParking();

  const [arrivedLot, setArrivedLot] = useState<ParkingLot | null>(null);

  const targetLot: ParkingLot | null = useMemo(() => {
    if (selectedSpace) {
      const matched = lots.find((l) => l.id === selectedSpace.lotId);
      if (matched) return matched;
    }
    if (selectedLot) return selectedLot;
    const nearestFree = [...lots]
      .filter((l) => l.isFreeParking || l.hourlyRate === 0)
      .sort(
        (a, b) =>
          calculateDistanceMeters(userLocation.lat, userLocation.lng, a.lat, a.lng) -
          calculateDistanceMeters(userLocation.lat, userLocation.lng, b.lat, b.lng)
      )[0];
    return nearestFree || lots[0] || null;
  }, [lots, selectedLot, selectedSpace, userLocation]);

  const freeAndNearbyLots = useMemo(() => {
    return [...lots]
      .sort((a, b) => {
        const aFree = a.isFreeParking || a.hourlyRate === 0 ? 0 : 1;
        const bFree = b.isFreeParking || b.hourlyRate === 0 ? 0 : 1;
        if (aFree !== bFree) return aFree - bFree;
        return (
          calculateDistanceMeters(userLocation.lat, userLocation.lng, a.lat, a.lng) -
          calculateDistanceMeters(userLocation.lat, userLocation.lng, b.lat, b.lng)
        );
      })
      .slice(0, 6);
  }, [lots, userLocation]);

  const fourModes = useMemo(() => {
    if (!targetLot) return [];
    return calculateFourModeEstimates(
      { lat: userLocation.lat, lng: userLocation.lng },
      { lat: targetLot.lat, lng: targetLot.lng },
      accessibilityPriority
    );
  }, [targetLot, userLocation, accessibilityPriority]);

  const activeEstimate = useMemo(() => {
    const normalized = selectedTransportMode === 'TRANSIT' ? 'DRIVING' : selectedTransportMode;
    return fourModes.find((m) => m.mode === normalized) || fourModes[0];
  }, [fourModes, selectedTransportMode]);

  const isLiveApiRoute = Boolean(tripRoute && !tripRoute.isStraightLineEstimate);

  const activeSteps = useMemo(() => {
    if (tripRoute?.steps && tripRoute.steps.length > 0 && !tripRoute.isStraightLineEstimate) {
      return tripRoute.steps;
    }
    if (!targetLot || !activeEstimate) return [];
    const lotLabel = lang === 'kh' && targetLot.nameKh ? targetLot.nameKh : targetLot.name;
    const halfDist = formatDistanceSmart(Math.round(activeEstimate.distanceMeters * 0.45));
    const finalDist = formatDistanceSmart(Math.round(activeEstimate.distanceMeters * 0.55));
    const modeAction =
      selectedTransportMode === 'WALKING'
        ? accessibilityPriority
          ? lang === 'kh'
            ? 'ដើរតាមផ្លូវថ្មើរជើងរាបស្មើ (គ្មានកាំជណ្តើរ)'
            : 'Walk via step-free sidewalk & curb ramps'
          : lang === 'kh'
          ? 'ដើរតាមផ្លូវថ្មើរជើងឆ្ពោះទៅមុខ'
          : 'Walk along sidewalk corridor'
        : selectedTransportMode === 'BICYCLING'
        ? lang === 'kh'
          ? 'ជិះកង់តាមគន្លងផ្លូវខាងស្តាំ'
          : 'Cycle along right-side lane'
        : selectedTransportMode === 'TWO_WHEELER'
        ? lang === 'kh'
          ? 'បើកម៉ូតូឆ្ពោះទៅច្រកចូលម៉ូតូ'
          : 'Ride motorcycle toward two-wheeler bay lane'
        : lang === 'kh'
        ? 'បើករថយន្តឆ្ពោះទៅច្រកចូលចំណត'
        : 'Drive along main boulevard toward lot entrance';

    return [
      {
        instruction: `${modeAction} from ${userLocation.name || 'your current location'}`,
        instructionKh: `${modeAction} ចេញពី ${userLocation.nameKh || userLocation.name || 'ទីតាំងបច្ចុប្បន្ន'}`,
        distance: halfDist,
        icon: 'straight' as const,
      },
      {
        instruction: `Turn toward ${targetLot.district} & enter ${targetLot.name}`,
        instructionKh: `បត់ឆ្ពោះទៅ ${targetLot.district} រួចចូលកាន់ ${lotLabel}`,
        distance: finalDist,
        icon: 'turn-right' as const,
      },
      {
        instruction: selectedSpace
          ? `Park at confirmed bay ${selectedSpace.spaceNumber} (${selectedSpace.level})`
          : `Arrive at ${targetLot.name} parking zone`,
        instructionKh: selectedSpace
          ? `ចតនៅប្រឡោះ ${selectedSpace.spaceNumber} (${selectedSpace.level})`
          : `មកដល់ចំណត ${lotLabel}`,
        distance: '0 m',
        icon: 'arrive' as const,
      },
    ];
  }, [tripRoute, targetLot, activeEstimate, selectedTransportMode, accessibilityPriority, userLocation, selectedSpace, lang]);

  const handleSelectMode = async (mode: TravelModeType) => {
    await setSelectedTransportMode(mode);
    if (targetLot) {
      await calculateAndShowAlternativesForLot(targetLot, mode, {
        openComparison: false,
        targetTab: null,
      });
    }
  };

  const handleStartLiveNavigation = async () => {
    if (!targetLot) return;
    setSelectedLot(targetLot);
    const originPoint = {
      id: 'user-pos',
      name: userLocation.name || 'Your Location',
      nameKh: userLocation.nameKh,
      lat: userLocation.lat,
      lng: userLocation.lng,
      type: 'current_location' as const,
    };
    const destPoint = parkingLotToDestinationPoint(targetLot);
    const routeToLaunch: TripRoute = tripRoute || {
      origin: originPoint,
      destination: destPoint,
      travelMode: selectedTransportMode,
      distanceKm: activeEstimate?.distanceKm || 1.2,
      durationMins: activeEstimate?.durationMins || 5,
      trafficStatus: 'clear',
      steps: activeSteps,
      pathCoordinates: [
        { lat: originPoint.lat, lng: originPoint.lng },
        { lat: destPoint.lat, lng: destPoint.lng },
      ],
      isStraightLineEstimate: true,
    };
    setTripRoute(routeToLaunch);
    setActiveNavigationLot(targetLot);
    setActiveTripNavigation(routeToLaunch);
  };

  const handleOpenExternalGoogleMaps = () => {
    if (!targetLot) return;
    const gmMode =
      selectedTransportMode === 'WALKING'
        ? 'walking'
        : selectedTransportMode === 'BICYCLING'
        ? 'bicycling'
        : 'driving';
    const url = `https://www.google.com/maps/dir/?api=1&origin=${userLocation.lat},${userLocation.lng}&destination=${targetLot.lat},${targetLot.lng}&travelmode=${gmMode}`;
    try {
      const a = document.createElement('a');
      a.href = url;
      a.target = '_blank';
      a.rel = 'noopener noreferrer';
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
    } catch {
      window.open(url, '_blank');
    }
  };

  const getModeIcon = (mode: string) => {
    switch (mode) {
      case 'WALKING':
        return <Footprints className="w-5 h-5" />;
      case 'TWO_WHEELER':
        return <Compass className="w-5 h-5" />;
      case 'BICYCLING':
        return <Bike className="w-5 h-5" />;
      default:
        return <Car className="w-5 h-5" />;
    }
  };

  const getStepIcon = (icon: string) => {
    switch (icon) {
      case 'turn-right':
        return <CornerUpRight className="w-4 h-4 text-[#0284C7]" />;
      case 'turn-left':
        return <CornerUpLeft className="w-4 h-4 text-[#0284C7]" />;
      case 'arrive':
        return <Flag className="w-4 h-4 text-[#16A34A]" />;
      default:
        return <ArrowUp className="w-4 h-4 text-[#0F2A4A]" />;
    }
  };

  return (
    <div className="w-full min-h-full bg-slate-50 text-slate-900 pb-24">
      <div className="max-w-6xl mx-auto px-3 sm:px-6 py-4 sm:py-6 space-y-4">
        {/* Header Bar */}
        <div className="bg-[#0F2A4A] text-white rounded-2xl p-4 sm:p-5 shadow-md flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="space-y-1">
            <div className="flex items-center gap-2 text-xs font-bold text-sky-300 uppercase tracking-wider">
              <Navigation className="w-4 h-4" />
              <span>{lang === 'kh' ? 'ការនាំផ្លូវឆ្លាតវៃរាជធានីភ្នំពេញ' : 'Phnom Penh Smart Navigation'}</span>
            </div>
            <h1 className="text-xl sm:text-2xl font-black tracking-tight">
              {lang === 'kh' ? 'ទិសដៅ & មធ្យោបាយធ្វើដំណើរ' : 'Route & Transport Guidance'}
            </h1>
            <p className="text-xs sm:text-sm text-sky-100/90">
              {userLocation.isAutoDetected
                ? lang === 'kh'
                  ? `ទីតាំង GPS ជាក់ស្តែង៖ ${userLocation.name}`
                  : `Live GPS: ${userLocation.name}`
                : lang === 'kh'
                ? `ទីតាំងបច្ចុប្បន្ន (Demo/កំណត់ដោយដៃ)៖ ${userLocation.name}`
                : `Current Origin (${userLocation.detectionMethod === 'custom' ? 'Pinned' : 'Demo Preset'}): ${userLocation.name}`}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => requestUserGeolocation()}
              disabled={isLocatingUser}
              className="px-3.5 py-2 rounded-xl bg-[#0284C7] hover:bg-sky-500 text-white font-bold text-xs flex items-center gap-1.5 transition cursor-pointer shadow-xs min-h-[40px]"
            >
              <Crosshair className={`w-4 h-4 ${isLocatingUser ? 'animate-spin' : ''}`} />
              <span>
                {isLocatingUser
                  ? lang === 'kh'
                    ? 'កំពុងកំណត់ទីតាំង...'
                    : 'Locating...'
                  : t.allowLocationBtn || 'Allow GPS Access'}
              </span>
            </button>
            <button
              type="button"
              onClick={() => setIsLocationModalOpen(true)}
              className="px-3.5 py-2 rounded-xl bg-white/15 hover:bg-white/25 text-white border border-white/25 font-bold text-xs transition cursor-pointer min-h-[40px]"
            >
              {lang === 'kh' ? 'ប្តូរទីតាំងចេញដំណើរ' : 'Change Origin'}
            </button>
          </div>
        </div>

        {/* Accessibility Priority Bar */}
        <div className="bg-white rounded-2xl border border-slate-200 p-3.5 sm:p-4 shadow-2xs flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-sky-50 text-[#0284C7] flex items-center justify-center shrink-0 border border-sky-200">
              <Accessibility className="w-5 h-5" />
            </div>
            <div>
              <div className="text-sm font-bold text-slate-900">
                {t.accessibilityPriorityLabel || 'Accessible / Step-Free Priority'}
              </div>
              <div className="text-xs text-slate-500">
                {lang === 'kh'
                  ? 'ផ្តល់អាទិភាពដល់ផ្លូវដើររាបស្មើ និងចំណតដែលមានច្រកសម្រាប់ជនពិការ'
                  : 'Prioritize step-free walkways, ramps, and ground-level accessible bays.'}
              </div>
            </div>
          </div>

          <button
            type="button"
            role="switch"
            aria-checked={accessibilityPriority}
            onClick={() => setAccessibilityPriority(!accessibilityPriority)}
            className={`px-4 py-2 rounded-xl text-xs font-black transition cursor-pointer shrink-0 min-h-[40px] ${
              accessibilityPriority
                ? 'bg-[#0284C7] text-white shadow-xs'
                : 'bg-slate-100 hover:bg-slate-200 text-slate-700'
            }`}
          >
            {accessibilityPriority
              ? lang === 'kh'
                ? 'បានបើក (អាទិភាព)'
                : 'Enabled'
              : lang === 'kh'
              ? 'បើកមុខងារនេះ'
              : 'Enable Accessible Route'}
          </button>
        </div>

        {/* Confirmed Selected Space Banner (Step 5 -> 6) */}
        {selectedSpace && (
          <div className="bg-green-50 border-2 border-[#16A34A] rounded-2xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 shadow-xs">
            <div className="flex items-start gap-3">
              <div className="w-10 h-10 rounded-xl bg-[#16A34A] text-white flex items-center justify-center shrink-0">
                <CheckCircle2 className="w-5 h-5" />
              </div>
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-xs font-black uppercase tracking-wider text-green-800">
                    {t.selectedSpaceLabel || 'Selected Parking Space'}
                  </span>
                  {selectedSpace.isFree ? (
                    <span className="px-2 py-0.5 rounded-full bg-[#16A34A] text-white text-[10px] font-black">
                      {t.freePriceLabel || 'FREE ($0.00)'}
                    </span>
                  ) : (
                    <span className="px-2 py-0.5 rounded-full bg-[#0F2A4A] text-white text-[10px] font-black">
                      ${selectedSpace.pricePerHour.toFixed(2)}/hr
                    </span>
                  )}
                </div>
                <div className="text-base font-black text-slate-900 mt-0.5">
                  {lang === 'kh' && selectedSpace.lotNameKh ? selectedSpace.lotNameKh : selectedSpace.lotName} · Bay{' '}
                  {selectedSpace.spaceNumber} ({selectedSpace.level})
                </div>
                <div className="text-xs text-slate-600 mt-0.5">
                  {lang === 'kh' && selectedSpace.addressKh ? selectedSpace.addressKh : selectedSpace.address}
                </div>
              </div>
            </div>

            <button
              type="button"
              onClick={clearSelectedSpace}
              className="px-3.5 py-2 rounded-xl bg-white border border-green-300 hover:bg-green-100 text-green-900 font-bold text-xs cursor-pointer shrink-0 min-h-[38px]"
            >
              {lang === 'kh' ? 'ប្តូរកន្លែងចត' : 'Release / Change'}
            </button>
          </div>
        )}

        {/* Quick Destination Switcher (Includes FREE zones first) */}
        <div className="bg-white rounded-2xl border border-slate-200 p-3.5 shadow-2xs space-y-2.5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-black uppercase tracking-wider text-[#0F2A4A]">
              {lang === 'kh' ? 'ជ្រើសរើសទីតាំងចំណតគោលដៅ' : 'Destination Parking Zone'}
            </span>
            <button
              type="button"
              onClick={() => {
                setDriverTab('map');
                navigateTo('/parking');
              }}
              className="text-xs font-bold text-[#0284C7] hover:underline cursor-pointer"
            >
              {lang === 'kh' ? 'ស្វែងរកលើផែនទី' : 'Browse All on Map'}
            </button>
          </div>
          <div className="flex items-center gap-2 overflow-x-auto pb-1 no-scrollbar">
            {freeAndNearbyLots.map((lot) => {
              const isCurrent = targetLot?.id === lot.id;
              const isFree = Boolean(lot.isFreeParking) || lot.hourlyRate === 0;
              const distText = formatDistanceSmart(
                calculateDistanceMeters(userLocation.lat, userLocation.lng, lot.lat, lot.lng)
              );
              return (
                <button
                  key={lot.id}
                  type="button"
                  onClick={() => {
                    setSelectedLot(lot);
                    calculateAndShowAlternativesForLot(lot, selectedTransportMode, {
                      openComparison: false,
                      targetTab: null,
                    });
                  }}
                  className={`px-3 py-2 rounded-xl border text-left shrink-0 transition cursor-pointer min-w-[180px] ${
                    isCurrent
                      ? 'bg-[#0F2A4A] text-white border-[#0F2A4A] shadow-sm'
                      : 'bg-slate-50 hover:bg-slate-100 text-slate-800 border-slate-200'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span
                      className={`text-[10px] font-black px-1.5 py-0.5 rounded ${
                        isFree
                          ? 'bg-[#16A34A] text-white'
                          : isCurrent
                          ? 'bg-sky-500 text-white'
                          : 'bg-slate-200 text-slate-700'
                      }`}
                    >
                      {isFree ? 'FREE' : `$${lot.hourlyRate.toFixed(2)}/hr`}
                    </span>
                    <span className={`text-[11px] font-mono ${isCurrent ? 'text-sky-200' : 'text-slate-500'}`}>
                      {distText}
                    </span>
                  </div>
                  <div className="text-xs font-bold truncate mt-1">
                    {lang === 'kh' && lot.nameKh ? lot.nameKh : lot.name}
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* 4 Transportation Method Cards (Walking, Motorcycle, Car, Bicycle) */}
        {targetLot && (
          <div className="space-y-2">
            <div className="flex items-center justify-between px-1">
              <h2 className="text-sm font-black text-[#0F2A4A] uppercase tracking-wider">
                {lang === 'kh' ? 'ជ្រើសរើសមធ្យោបាយធ្វើដំណើរ (៤ ប្រភេទ)' : 'Choose Transportation Method'}
              </h2>
              <span className="text-xs text-slate-500 font-medium">
                {isLiveApiRoute
                  ? lang === 'kh'
                    ? 'ផ្លូវជាក់ស្តែង Google Routes'
                    : 'Live Google Road Route'
                  : lang === 'kh'
                  ? 'គណនាចម្ងាយ & រយៈពេលស្វ័យប្រវត្តិ'
                  : 'Auto Distance & ETA Estimate'}
              </span>
            </div>

            <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
              {fourModes.map((item) => {
                const isActive =
                  selectedTransportMode === item.mode ||
                  (selectedTransportMode === 'TRANSIT' && item.mode === 'DRIVING');
                return (
                  <button
                    key={item.mode}
                    type="button"
                    onClick={() => handleSelectMode(item.mode)}
                    className={`p-3.5 rounded-2xl border-2 text-left transition cursor-pointer flex flex-col justify-between gap-2 min-h-[108px] ${
                      isActive
                        ? 'bg-[#0F2A4A] text-white border-[#0284C7] shadow-md'
                        : 'bg-white hover:bg-sky-50/50 text-slate-900 border-slate-200 hover:border-sky-300'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <div
                        className={`w-9 h-9 rounded-xl flex items-center justify-center ${
                          isActive ? 'bg-[#0284C7] text-white' : 'bg-sky-50 text-[#0F2A4A]'
                        }`}
                      >
                        {getModeIcon(item.mode)}
                      </div>
                      <span
                        className={`text-xs font-black px-2 py-0.5 rounded-lg ${
                          isActive ? 'bg-sky-500/30 text-sky-100' : 'bg-slate-100 text-slate-700'
                        }`}
                      >
                        {item.eta}
                      </span>
                    </div>

                    <div>
                      <div className="text-sm font-black">
                        {lang === 'kh' ? item.labelKh : item.labelEn}
                      </div>
                      <div
                        className={`text-xs font-mono mt-0.5 ${
                          isActive ? 'text-sky-200' : 'text-slate-600'
                        }`}
                      >
                        {item.distanceText} · {item.durationMins}{' '}
                        {lang === 'kh' ? 'នាទី' : 'min'}
                      </div>
                      {item.accessibleNoteEn && (
                        <div
                          className={`text-[10px] mt-1 font-semibold ${
                            isActive ? 'text-sky-300' : 'text-[#0284C7]'
                          }`}
                        >
                          {lang === 'kh' ? item.accessibleNoteKh : item.accessibleNoteEn}
                        </div>
                      )}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* Guided Route Options & Congestion Check */}
        {targetLot && (
          <div className="bg-white rounded-2xl border border-slate-200 p-3.5 sm:p-4 shadow-2xs space-y-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Route className="w-4 h-4 text-[#0284C7]" />
                <span className="text-xs font-black uppercase tracking-wider text-[#0F2A4A]">
                  {lang === 'kh' ? 'ជម្រើសផ្លូវណែនាំ & ស្ថានភាពកកស្ទះ' : 'Guided Route Options & Congestion'}
                </span>
              </div>
              {(() => {
                const activeRoutes =
                  multiRouteTrip && multiRouteTrip.destination?.id === targetLot.id
                    ? multiRouteTrip.routes
                    : [];
                const activeIdx =
                  selectedAlternativeIndex !== null &&
                  selectedAlternativeIndex >= 0 &&
                  selectedAlternativeIndex < activeRoutes.length
                    ? selectedAlternativeIndex
                    : 0;
                const currentInfo = getRouteCongestionInfo(
                  activeRoutes[activeIdx] || tripRoute,
                  selectedTransportMode,
                  lang
                );
                return (
                  <span
                    className={`inline-flex items-center gap-1 text-xs font-bold ${
                      currentInfo.level === 'clear'
                        ? 'text-emerald-700'
                        : currentInfo.level === 'moderate'
                        ? 'text-amber-700'
                        : currentInfo.level === 'heavy'
                        ? 'text-rose-700'
                        : 'text-slate-500'
                    }`}
                  >
                    {currentInfo.level === 'clear' ? (
                      <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                    ) : currentInfo.level === 'unavailable' ? (
                      <Info className="w-3.5 h-3.5 text-slate-400" />
                    ) : (
                      <AlertTriangle className="w-3.5 h-3.5" />
                    )}
                    <span>{currentInfo.detail}</span>
                  </span>
                );
              })()}
            </div>

            {multiRouteTrip &&
              multiRouteTrip.destination?.id === targetLot.id &&
              multiRouteTrip.routes.length > 0 && (
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                  {multiRouteTrip.routes.map((routeOpt, idx) => {
                    const activeIdx =
                      selectedAlternativeIndex !== null &&
                      selectedAlternativeIndex >= 0 &&
                      selectedAlternativeIndex < multiRouteTrip.routes.length
                        ? selectedAlternativeIndex
                        : 0;
                    const isSelected = activeIdx === idx;
                    const cong = getRouteCongestionInfo(routeOpt, selectedTransportMode, lang);
                    const mins = routeOpt.durationInTrafficMins || routeOpt.durationMins;
                    return (
                      <button
                        key={routeOpt.id || idx}
                        type="button"
                        onClick={() => setSelectedAlternativeIndex(idx)}
                        className={`p-2.5 rounded-xl border text-left transition cursor-pointer flex items-center justify-between gap-2 ${
                          isSelected
                            ? 'bg-[#0F2A4A] text-white border-[#0284C7] shadow-xs'
                            : 'bg-slate-50 hover:bg-sky-50 text-slate-800 border-slate-200'
                        }`}
                      >
                        <div className="min-w-0">
                          <div className="text-xs font-extrabold truncate">
                            {routeOpt.name} · {mins} {lang === 'kh' ? 'នាទី' : 'min'}
                          </div>
                          <div className={`text-[10px] truncate ${isSelected ? 'text-sky-200' : 'text-slate-500'}`}>
                            {routeOpt.summary || routeOpt.distanceText}
                          </div>
                        </div>
                        <span
                          className={`text-[10px] font-bold whitespace-nowrap shrink-0 flex items-center gap-1 ${
                            isSelected
                              ? cong.level === 'clear'
                                ? 'text-emerald-300'
                                : cong.level === 'heavy'
                                ? 'text-rose-300'
                                : cong.level === 'moderate'
                                ? 'text-amber-300'
                                : 'text-slate-300'
                              : cong.level === 'clear'
                              ? 'text-emerald-700'
                              : cong.level === 'heavy'
                              ? 'text-rose-700'
                              : cong.level === 'moderate'
                              ? 'text-amber-700'
                              : 'text-slate-500'
                          }`}
                        >
                          {cong.level === 'clear' ? (
                            <CheckCircle2 className="w-3 h-3" />
                          ) : cong.level === 'unavailable' ? (
                            <Info className="w-3 h-3" />
                          ) : (
                            <AlertTriangle className="w-3 h-3" />
                          )}
                          <span>{cong.shortLabel}</span>
                        </span>
                      </button>
                    );
                  })}
                </div>
              )}
          </div>
        )}

        {/* Map Route Preview + Step-by-Step Directions */}
        {targetLot && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
            {/* Map Canvas */}
            <div className="lg:col-span-7 bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-xs flex flex-col">
              <div className="px-4 py-3 border-b border-slate-100 flex items-center justify-between bg-white">
                <div className="min-w-0">
                  <div className="text-xs font-bold text-[#0284C7] uppercase tracking-wider">
                    {lang === 'kh' ? 'ផែនទីផ្លូវធ្វើដំណើរ' : 'Route Preview Map'}
                  </div>
                  <div className="text-sm font-black text-slate-900 truncate">
                    {lang === 'kh' && targetLot.nameKh ? targetLot.nameKh : targetLot.name}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() =>
                    calculateAndShowAlternativesForLot(targetLot, selectedTransportMode, {
                      openComparison: false,
                      targetTab: null,
                    })
                  }
                  disabled={isRoutingLoading}
                  className="px-3 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold flex items-center gap-1.5 cursor-pointer"
                >
                  <RefreshCw className={`w-3.5 h-3.5 ${isRoutingLoading ? 'animate-spin' : ''}`} />
                  <span>{lang === 'kh' ? 'គណនាឡើងវិញ' : 'Refresh'}</span>
                </button>
              </div>
              <div className="relative h-[300px] sm:h-[360px] w-full">
                <ParkingMap
                  lots={[targetLot]}
                  selectedLot={targetLot}
                  onSelectLot={() => {}}
                  navigatingLot={targetLot}
                  onOpenStreetView={() => {}}
                />
                {(activeNavigationLot || activeTripNavigation) && (
                  <NavigationOverlay
                    lot={activeNavigationLot}
                    tripRoute={activeTripNavigation}
                    onExit={() => {
                      setActiveNavigationLot(null);
                      setActiveTripNavigation(null);
                    }}
                    onArrived={() => {
                      setArrivedLot(targetLot);
                      setActiveNavigationLot(null);
                      setActiveTripNavigation(null);
                    }}
                  />
                )}
              </div>
            </div>

            {/* Step-by-Step Directions & Primary CTAs */}
            <div className="lg:col-span-5 bg-white rounded-2xl border border-slate-200 p-4 shadow-xs flex flex-col justify-between space-y-4">
              <div className="space-y-3">
                <div className="flex items-center justify-between border-b border-slate-100 pb-2.5">
                  <div className="flex items-center gap-2">
                    <Route className="w-4 h-4 text-[#0284C7]" />
                    <h3 className="text-sm font-black text-[#0F2A4A]">
                      {lang === 'kh' ? 'ជំហានណែនាំផ្លូវជាដំណាក់កាល' : 'Step-by-Step Directions'}
                    </h3>
                  </div>
                  {activeEstimate && (
                    <span className="text-xs font-mono font-bold text-[#0284C7]">
                      {activeEstimate.distanceText} · {activeEstimate.durationMins} min
                    </span>
                  )}
                </div>

                <div className="space-y-2.5 max-h-60 overflow-y-auto pr-1">
                  {activeSteps.map((step, idx) => (
                    <div
                      key={idx}
                      className="flex items-start gap-3 p-2.5 rounded-xl bg-slate-50 border border-slate-100"
                    >
                      <div className="w-7 h-7 rounded-lg bg-white border border-slate-200 flex items-center justify-center shrink-0 mt-0.5">
                        {getStepIcon(step.icon)}
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="text-xs sm:text-sm font-bold text-slate-900 leading-snug">
                          {lang === 'kh' && step.instructionKh ? step.instructionKh : step.instruction}
                        </p>
                        <p className="text-[11px] font-mono text-slate-500 mt-0.5">{step.distance}</p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <div className="space-y-2.5 pt-2 border-t border-slate-100">
                <button
                  type="button"
                  onClick={handleStartLiveNavigation}
                  className="w-full py-3.5 px-5 rounded-xl bg-[#16A34A] hover:bg-[#15803D] text-white font-black text-sm shadow-md flex items-center justify-center gap-2 transition cursor-pointer"
                >
                  <Navigation className="w-4 h-4 text-emerald-100" />
                  <span>{t.startNavigationBtn || 'Start Navigation'}</span>
                </button>

                <button
                  type="button"
                  onClick={handleOpenExternalGoogleMaps}
                  className="w-full py-3 px-4 rounded-xl bg-sky-50 hover:bg-sky-100 text-[#0F2A4A] border border-sky-200 font-bold text-xs flex items-center justify-center gap-2 transition cursor-pointer"
                >
                  <ExternalLink className="w-4 h-4 text-[#0284C7]" />
                  <span>{t.openGoogleMapsBtn || 'Open in Google Maps'}</span>
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Arrival Completed Modal (Step 10) */}
        {arrivedLot && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs">
            <div className="bg-white rounded-3xl p-6 max-w-sm w-full text-center space-y-4 shadow-2xl border border-slate-200">
              <div className="w-14 h-14 rounded-2xl bg-green-100 text-[#16A34A] flex items-center justify-center mx-auto">
                <CheckCircle2 className="w-8 h-8" />
              </div>
              <div>
                <h3 className="text-lg font-black text-[#0F2A4A]">
                  {lang === 'kh' ? 'អ្នកបានមកដល់ចំណតហើយ!' : 'You Have Arrived!'}
                </h3>
                <p className="text-xs text-slate-600 mt-1">
                  {lang === 'kh' && arrivedLot.nameKh ? arrivedLot.nameKh : arrivedLot.name}
                  {selectedSpace ? ` · Bay ${selectedSpace.spaceNumber}` : ''}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setArrivedLot(null)}
                className="w-full py-3 rounded-xl bg-[#16A34A] hover:bg-[#15803D] text-white font-bold text-sm cursor-pointer transition"
              >
                {lang === 'kh' ? 'រួចរាល់' : 'Done'}
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
