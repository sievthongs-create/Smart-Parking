import React from 'react';
import {
  Navigation,
  Clock,
  MapPin,
  ArrowLeft,
  X,
  ExternalLink,
  RotateCw,
  CheckCircle2,
  AlertTriangle,
  Zap,
  TrendingUp,
  Compass
} from 'lucide-react';
import {
  AlternativeRoute,
  MultiRouteTrip,
  ParkingLot
} from '../../types';
import { useParking } from '../../context/ParkingContext';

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
  const { lang } = useParking();

  // If user hasn't explicitly tapped a route yet, default to index 0 for immediate readiness
  const selectedIndex = (multiRouteTrip.selectedRouteIndex !== null && multiRouteTrip.selectedRouteIndex !== undefined && multiRouteTrip.selectedRouteIndex >= 0)
    ? multiRouteTrip.selectedRouteIndex
    : 0;

  const activeRoute: AlternativeRoute | null = multiRouteTrip.routes[selectedIndex] || multiRouteTrip.routes[0] || null;

  const destinationName = selectedLot
    ? (lang === 'kh' && selectedLot.nameKh ? selectedLot.nameKh : selectedLot.name)
    : multiRouteTrip.destination.name;

  const renderTrafficBadge = (route: AlternativeRoute) => {
    if (!route.isTrafficAware || route.isStraightLineEstimate) {
      return (
        <span className="text-[10px] font-semibold text-slate-500">
          Estimated
        </span>
      );
    }
    if (route.trafficStatus === 'clear') {
      return (
        <span className="text-[10px] font-bold text-emerald-700 flex items-center gap-1">
          <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
          <span>Light Traffic</span>
        </span>
      );
    }
    if (route.trafficStatus === 'moderate') {
      return (
        <span className="text-[10px] font-bold text-amber-700 flex items-center gap-1">
          <span className="w-1.5 h-1.5 rounded-full bg-amber-500" />
          <span>Moderate (+{route.delayMins}m)</span>
        </span>
      );
    }
    return (
      <span className="text-[10px] font-bold text-rose-700 flex items-center gap-1">
        <span className="w-1.5 h-1.5 rounded-full bg-rose-500" />
        <span>Heavy (+{route.delayMins}m)</span>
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
          <ArrowLeft className="w-3.5 h-3.5 text-[#0D6B4E]" />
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

      {/* 2. Destination Sub-Banner */}
      <div className="px-4 py-2 bg-white border-b border-slate-100 flex items-center justify-between gap-2 shrink-0">
        <div className="min-w-0">
          <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block">
            Destination
          </span>
          <h2 className="text-xs sm:text-sm font-extrabold text-slate-900 truncate">
            {destinationName}
          </h2>
        </div>
        <span className="text-[11px] font-mono font-bold text-[#0D6B4E] bg-emerald-50 px-2 py-0.5 rounded-md border border-emerald-200 shrink-0">
          {multiRouteTrip.routes.length} options
        </span>
      </div>

      {/* 3. Route Options List (Scrollable, High-Density) */}
      <div className="flex-1 overflow-y-auto p-3 space-y-2">
        {multiRouteTrip.routes.length === 0 ? (
          <div className="p-4 text-center text-xs text-slate-500 space-y-2">
            <AlertTriangle className="w-6 h-6 text-amber-500 mx-auto" />
            <p>No driving routes found between current location and destination.</p>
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
                    ? 'border-[#0D6B4E] bg-emerald-50/50 shadow-xs ring-1 ring-emerald-500/20'
                    : 'border-slate-200/90 hover:border-slate-300 bg-white'
                }`}
              >
                {/* Left: Radio Selector + Route Name + Traffic Status */}
                <div className="flex items-center gap-2.5 min-w-0">
                  <div className={`w-4 h-4 rounded-full border flex items-center justify-center shrink-0 ${
                    isSelected
                      ? 'border-[#0D6B4E] bg-[#0D6B4E]'
                      : 'border-slate-300 bg-white'
                  }`}>
                    {isSelected && <div className="w-1.5 h-1.5 rounded-full bg-white" />}
                  </div>

                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5">
                      <span className="text-xs font-extrabold text-slate-900 truncate">
                        {route.name}
                      </span>
                      {route.recommendationTag === 'fastest' && (
                        <span className="text-[9px] font-bold text-emerald-800 bg-emerald-100 px-1 rounded uppercase">
                          Fastest
                        </span>
                      )}
                    </div>
                    <div className="mt-0.5 flex items-center gap-2 text-[11px] text-slate-500">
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
          className="col-span-2 h-11 min-h-[44px] px-4 rounded-xl bg-[#0D6B4E] hover:bg-[#0A5C43] active:bg-[#084834] text-white font-bold text-xs flex items-center justify-center gap-1.5 shadow-xs transition cursor-pointer disabled:opacity-50"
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
