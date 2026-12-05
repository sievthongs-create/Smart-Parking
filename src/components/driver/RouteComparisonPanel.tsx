import React from 'react';
import {
  Navigation,
  ArrowLeft,
  X,
  ExternalLink,
  RotateCw,
  CheckCircle2,
  AlertTriangle,
  Zap,
  Footprints,
  Bike,
  Car,
  Info
} from 'lucide-react';
import {
  AlternativeRoute,
  MultiRouteTrip,
  ParkingLot,
  TravelModeType
} from '../../types';
import { useParking } from '../../context/ParkingContext';
import { getRouteCongestionInfo } from '../../utils/routeCalculator';

interface RouteComparisonPanelProps {
  multiRouteTrip: MultiRouteTrip;
  selectedLot: ParkingLot | null;
  onSelectRouteIndex: (index: number | null) => void;
  onStartNavigation: (route: AlternativeRoute) => void;
  onOpenGoogleMaps: (route: AlternativeRoute) => void;
  onBookParking: (lot: ParkingLot) => void;
  onClose: () => void;
  onBack?: () => void;
  onRefreshRoutes: () => void;
  isRefreshing?: boolean;
}

export const RouteComparisonPanel: React.FC<RouteComparisonPanelProps> = ({
  multiRouteTrip,
  selectedLot,
  onSelectRouteIndex,
  onStartNavigation,
  onOpenGoogleMaps,
  onBookParking,
  onClose,
  onBack,
  onRefreshRoutes,
  isRefreshing = false
}) => {
  const {
    lang,
    t,
    selectedTransportMode,
    setSelectedTransportMode,
    calculateAndShowAlternativesForLot,
    accessibilityPriority
  } = useParking();

  // If user hasn't explicitly tapped a route yet, default to index 0 for immediate readiness
  const selectedIndex = (multiRouteTrip.selectedRouteIndex !== null && multiRouteTrip.selectedRouteIndex !== undefined && multiRouteTrip.selectedRouteIndex >= 0)
    ? multiRouteTrip.selectedRouteIndex
    : 0;

  const activeRoute: AlternativeRoute | null = multiRouteTrip.routes[selectedIndex] || multiRouteTrip.routes[0] || null;

  const destinationName = selectedLot
    ? (lang === 'kh' && selectedLot.nameKh ? selectedLot.nameKh : selectedLot.name)
    : multiRouteTrip.destination.name;

  const activeMode = multiRouteTrip.travelMode || selectedTransportMode;

  const clearRouteCount = multiRouteTrip.routes.filter((r) => {
    const info = getRouteCongestionInfo(r, activeMode, lang);
    return info.hasCongestion === false;
  }).length;

  const congestedRouteCount = multiRouteTrip.routes.filter((r) => {
    const info = getRouteCongestionInfo(r, activeMode, lang);
    return info.hasCongestion === true;
  }).length;

  const renderTrafficBadge = (route: AlternativeRoute) => {
    const info = getRouteCongestionInfo(route, activeMode, lang);
    if (info.level === 'unavailable') {
      return (
        <span className="text-[10px] font-semibold text-slate-500 flex items-center gap-1">
          <Info className="w-3 h-3 text-slate-400 shrink-0" />
          <span>{info.label}</span>
        </span>
      );
    }
    if (info.level === 'clear') {
      return (
        <span className="text-[10px] font-bold text-emerald-700 flex items-center gap-1">
          <CheckCircle2 className="w-3 h-3 text-emerald-600 shrink-0" />
          <span>{info.label}</span>
        </span>
      );
    }
    if (info.level === 'moderate') {
      return (
        <span className="text-[10px] font-bold text-amber-700 flex items-center gap-1">
          <AlertTriangle className="w-3 h-3 text-amber-600 shrink-0" />
          <span>{info.label}</span>
        </span>
      );
    }
    return (
      <span className="text-[10px] font-bold text-rose-700 flex items-center gap-1">
        <AlertTriangle className="w-3 h-3 text-rose-600 shrink-0" />
        <span>{info.label}</span>
      </span>
    );
  };

  return (
    <div className="w-full h-full flex flex-col bg-white text-slate-900 select-none overflow-hidden">
      
      {/* 1. Compact Header: Back to Parking Details + Destination Name + Close */}
      <div className="px-4 py-2.5 border-b border-slate-100 flex items-center justify-between gap-2 bg-slate-50/70 shrink-0">
        <button
          type="button"
          onClick={onBack || onClose}
          className="inline-flex items-center gap-1 py-1 px-1.5 -ml-1 text-xs font-bold text-slate-600 hover:text-slate-900 rounded-lg hover:bg-slate-200/60 transition cursor-pointer"
          title="Back to parking details"
        >
          <ArrowLeft className="w-3.5 h-3.5 text-[#0F2A4A]" />
          <span className="truncate max-w-[170px] sm:max-w-[240px]">
            {selectedLot ? `Back to ${destinationName.split(' ')[0]}` : 'Back to parking'}
          </span>
        </button>

        <div className="flex items-center gap-1 shrink-0">
          <button
            type="button"
            onClick={onRefreshRoutes}
            disabled={isRefreshing}
            className={`p-1.5 text-slate-400 hover:text-slate-700 rounded-md transition cursor-pointer ${
              isRefreshing ? 'animate-spin' : ''
            }`}
            title="Refresh routes"
          >
            <RotateCw className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 text-slate-400 hover:text-slate-700 rounded-md transition cursor-pointer"
            title="Close directions"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* 2. Destination Sub-Banner + 4-Mode Transport Switcher */}
      <div className="px-4 py-2 bg-white border-b border-slate-100 space-y-2 shrink-0">
        <div className="flex items-center justify-between gap-2">
          <div className="min-w-0">
            <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block">
              Destination
            </span>
            <h2 className="text-xs sm:text-sm font-extrabold text-slate-900 truncate">
              {destinationName}
            </h2>
          </div>
          <span className="text-[11px] font-mono font-bold text-[#0F2A4A] bg-sky-50 px-2 py-0.5 rounded-md border border-sky-200 shrink-0">
            {multiRouteTrip.routes.length} options
          </span>
        </div>

        {/* 4 Transport Modes: Walking, Motorcycle, Car, Bicycle */}
        <div className="grid grid-cols-4 gap-1.5">
          {[
            { mode: 'WALKING' as TravelModeType, label: t.modeWalking || 'Walking', Icon: Footprints },
            { mode: 'TWO_WHEELER' as TravelModeType, label: t.modeMotorcycle || 'Moto', Icon: Zap },
            { mode: 'DRIVING' as TravelModeType, label: t.modeCar || 'Car', Icon: Car },
            { mode: 'BICYCLING' as TravelModeType, label: t.modeBicycle || 'Bicycle', Icon: Bike }
          ].map(({ mode, label, Icon }) => {
            const isModeActive = (multiRouteTrip.travelMode || selectedTransportMode) === mode;
            return (
              <button
                key={mode}
                type="button"
                onClick={() => {
                  setSelectedTransportMode(mode);
                  if (selectedLot) {
                    calculateAndShowAlternativesForLot(selectedLot, mode, { openComparison: true, targetTab: null });
                  }
                }}
                className={`py-1.5 px-2 rounded-xl border text-[11px] font-bold flex items-center justify-center gap-1 transition cursor-pointer ${
                  isModeActive
                    ? 'bg-[#0F2A4A] text-white border-[#0F2A4A] shadow-xs'
                    : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-sky-50'
                }`}
              >
                <Icon className="w-3.5 h-3.5 shrink-0" />
                <span className="truncate">{label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* 3. Route Options List (Scrollable, High-Density) */}
      <div className="flex-1 overflow-y-auto p-3 space-y-2">
        {multiRouteTrip.routes.length > 0 && (
          <div className="px-2.5 py-1.5 rounded-lg bg-slate-50 border border-slate-200/80 text-[11px] flex items-center justify-between gap-2">
            <span className="font-bold text-slate-700">
              {lang === 'kh' ? 'ស្ថានភាពកកស្ទះតាមផ្លូវ៖' : 'Guided Route Congestion:'}
            </span>
            <span className="font-bold text-slate-900">
              {congestedRouteCount === 0 && clearRouteCount > 0
                ? (lang === 'kh' ? 'គ្មានការកកស្ទះទាំងអស់' : 'No congestion on routes')
                : clearRouteCount > 0 && congestedRouteCount > 0
                ? (lang === 'kh'
                    ? `${clearRouteCount} មិនស្ទះ · ${congestedRouteCount} មានស្ទះ`
                    : `${clearRouteCount} clear · ${congestedRouteCount} congested`)
                : congestedRouteCount > 0
                ? (lang === 'kh' ? 'មានការកកស្ទះលើផ្លូវនេះ' : 'Congestion detected')
                : (lang === 'kh' ? 'ផ្លូវប៉ាន់ស្មាន' : 'Estimated only')}
            </span>
          </div>
        )}
        {multiRouteTrip.routes.length === 0 ? (
          <div className="p-4 text-center text-xs text-slate-500 space-y-2">
            <AlertTriangle className="w-6 h-6 text-amber-500 mx-auto" />
            <p>No routes found between current location and destination.</p>
            <button
              onClick={onRefreshRoutes}
              className="px-3 py-1.5 bg-slate-100 rounded-lg text-xs font-bold text-slate-700"
            >
              Retry
            </button>
          </div>
        ) : (
          multiRouteTrip.routes.map((route, idx) => {
            const isSelected = selectedIndex === idx;

            return (
              <div
                key={route.id}
                onClick={() => onSelectRouteIndex(idx)}
                className={`p-3 rounded-xl border-2 transition cursor-pointer flex items-center justify-between gap-3 ${
                  isSelected
                    ? 'border-[#0284C7] bg-sky-50/70 shadow-xs ring-1 ring-sky-500/20'
                    : 'border-slate-200/90 hover:border-slate-300 bg-white'
                }`}
              >
                {/* Left: Radio Selector + Route Name + Traffic Status */}
                <div className="flex items-center gap-2.5 min-w-0">
                  <div className={`w-4 h-4 rounded-full border flex items-center justify-center shrink-0 ${
                    isSelected
                      ? 'border-[#0284C7] bg-[#0284C7]'
                      : 'border-slate-300 bg-white'
                  }`}>
                    {isSelected && <div className="w-1.5 h-1.5 rounded-full bg-white" />}
                  </div>

                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5 flex-wrap">
                      <span className="text-xs font-extrabold text-slate-900 truncate">
                        {route.name}
                      </span>
                      {route.recommendationTag === 'fastest' && (
                        <span className="text-[9px] font-bold text-[#0F2A4A] bg-sky-100 px-1 rounded uppercase">
                          Fastest
                        </span>
                      )}
                      {route.recommendationTag === 'least_congested' && (
                        <span className="text-[9px] font-bold text-emerald-800 bg-emerald-100 px-1 rounded uppercase">
                          No Congestion
                        </span>
                      )}
                    </div>
                    {route.summary && (
                      <div className="text-[10px] text-slate-500 truncate">
                        {route.summary}
                      </div>
                    )}
                    <div className="mt-0.5 flex items-center gap-2 text-[11px] text-slate-500 flex-wrap">
                      <span>{route.distanceText || `${route.distanceKm} km`}</span>
                      <span aria-hidden="true">·</span>
                      {renderTrafficBadge(route)}
                    </div>
                  </div>
                </div>

                {/* Right: Duration */}
                <div className="text-right shrink-0">
                  <div className="text-sm font-black font-mono text-slate-900">
                    {route.durationInTrafficText || route.durationText}
                  </div>
                  {route.eta && (
                    <div className="text-[10px] text-slate-400 font-mono">
                      ETA {route.eta}
                    </div>
                  )}
                </div>
              </div>
            );
          })
        )}
      </div>

      {/* 4. Bottom Action Area (Always Visible) */}
      <div className="p-3 border-t border-slate-100 bg-slate-50/70 grid grid-cols-3 gap-2 shrink-0">
        {/* Open in Google Maps */}
        <button
          type="button"
          onClick={() => {
            if (activeRoute) onOpenGoogleMaps(activeRoute);
          }}
          className="col-span-1 h-11 min-h-[44px] px-2 rounded-xl bg-white hover:bg-slate-100 text-slate-700 font-bold text-xs flex items-center justify-center gap-1 border border-slate-200 transition cursor-pointer"
          title="Open in official Google Maps app"
        >
          <ExternalLink className="w-3.5 h-3.5 text-slate-500 shrink-0" />
          <span className="truncate">Google Maps</span>
        </button>

        {/* Primary: Start Navigation */}
        <button
          type="button"
          disabled={!activeRoute}
          onClick={() => {
            if (activeRoute) onStartNavigation(activeRoute);
          }}
          className="col-span-2 h-11 min-h-[44px] px-4 rounded-xl bg-[#0F2A4A] hover:bg-[#173A63] active:bg-[#0B2038] text-white font-bold text-xs flex items-center justify-center gap-1.5 shadow-xs transition cursor-pointer disabled:opacity-50"
        >
          <Navigation className="w-4 h-4 fill-current shrink-0" />
          <span>
            {activeRoute ? `Start Navigation (${activeRoute.durationInTrafficText || activeRoute.durationText})` : 'Start Navigation'}
          </span>
        </button>
      </div>

    </div>
  );
};
