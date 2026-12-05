import React, { useState, useEffect } from 'react';
import { ParkingLot, TripRoute, DestinationPoint } from '../../types';
import { useParking } from '../../context/ParkingContext';
import { getRouteCongestionInfo } from '../../utils/routeCalculator';
import {
  Navigation,
  Compass,
  ArrowUpRight,
  ArrowUp,
  ArrowDownLeft,
  Volume2,
  X,
  CheckCircle2,
  Car,
  ExternalLink,
  Plus,
  ArrowRight,
  Sparkles,
  MapPin,
  Footprints,
  Zap
} from 'lucide-react';

interface NavigationOverlayProps {
  lot?: ParkingLot | null;
  tripRoute?: TripRoute | null;
  onExit: () => void;
  onArrived: () => void;
  onContinueToNext?: (nextDest: DestinationPoint) => void;
}

export const NavigationOverlay: React.FC<NavigationOverlayProps> = ({
  lot,
  tripRoute,
  onExit,
  onArrived,
  onContinueToNext
}) => {
  const { lang, t, setIsRoutePlannerOpen, accessibilityPriority } = useParking();

  const [stepIndex, setStepIndex] = useState<number>(0);
  const [distanceMeters, setDistanceMeters] = useState<number>(() => {
    if (tripRoute) return Math.round(tripRoute.distanceKm * 1000);
    return 1850;
  });
  const [etaMinutes, setEtaMinutes] = useState<number>(() => {
    if (tripRoute) return tripRoute.durationMins;
    return 6;
  });
  const [hasArrived, setHasArrived] = useState<boolean>(false);
  const [showNextPrompt, setShowNextPrompt] = useState<boolean>(false);

  useEffect(() => {
    setStepIndex(0);
    setHasArrived(false);
    setShowNextPrompt(false);
    if (tripRoute) {
      setDistanceMeters(Math.round(tripRoute.distanceKm * 1000));
      setEtaMinutes(tripRoute.durationMins);
    } else {
      setDistanceMeters(1850);
      setEtaMinutes(6);
    }
  }, [tripRoute, lot?.id]);

  // If a tripRoute is provided, use its dynamic steps; otherwise default to parking lot approach steps
  const currentSteps = React.useMemo(() => {
    if (tripRoute && tripRoute.steps && tripRoute.steps.length > 0) {
      return tripRoute.steps.map((st) => ({
        text: lang === 'kh' && st.instructionKh ? st.instructionKh : st.instruction,
        icon: st.icon,
        dist: st.distance
      }));
    }

    const lotName = lot ? (lang === 'kh' && lot.nameKh ? lot.nameKh : lot.name) : 'Destination';
    if (lang === 'kh') {
      return [
        { text: 'បើកបរទៅទិសឦសានលើមហាវិថីព្រះនរោត្តម សំដៅវិមានឯករាជ្យ', icon: 'straight' as const, dist: '៤០០ ម៉ែត្រ' },
        { text: 'នៅរង្វង់មូល យកផ្លូវចេញទី៣ ឆ្ពោះទៅមហាវិថីព្រះសីហនុ', icon: 'turn-right' as const, dist: '៦៥០ ម៉ែត្រ' },
        { text: 'បត់ឆ្វេងចូលមហាវិថីសម្តេចសុធារស', icon: 'turn-left' as const, dist: '៥០០ ម៉ែត្រ' },
        { text: `មកដល់ច្រកចូលចំណត ${lotName} ខាងស្តាំដៃ`, icon: 'arrive' as const, dist: '៣០០ ម៉ែត្រ' }
      ];
    }

    return [
      { text: 'Head northeast on Norodom Blvd toward Independence Monument', icon: 'straight' as const, dist: '400 m' },
      { text: 'At the roundabout, take the 3rd exit toward Sihanouk Blvd', icon: 'turn-right' as const, dist: '650 m' },
      { text: 'Turn left onto Samdach Sothearos Blvd', icon: 'turn-left' as const, dist: '500 m' },
      { text: `Arriving at ${lotName} Entry Gate Bay B1 on your right`, icon: 'arrive' as const, dist: '300 m' }
    ];
  }, [tripRoute, lot, lang]);

  // Simulate progress every 3.5 seconds
  useEffect(() => {
    if (hasArrived) return;
    const interval = setInterval(() => {
      setDistanceMeters((prev) => {
        const next = Math.max(0, prev - 150);
        if (next === 0) {
          setHasArrived(true);
          if (tripRoute?.nextDestination) {
            setShowNextPrompt(true);
          } else {
            // Reached destination - immediately notify and remove navigation overlay
            onArrived();
          }
        }
        return next;
      });

      setEtaMinutes((prev) => (prev > 1 ? prev - 1 : 1));
      setStepIndex((prev) => (prev < currentSteps.length - 1 ? prev + 1 : prev));
    }, 3500);

    return () => clearInterval(interval);
  }, [hasArrived, currentSteps.length, tripRoute?.nextDestination, onArrived]);

  const handleManualArrive = () => {
    setDistanceMeters(0);
    setHasArrived(true);
    if (tripRoute?.nextDestination) {
      setShowNextPrompt(true);
    } else {
      // Remove immediately upon reaching destination - no lingering or loading
      onArrived();
    }
  };

  const destinationName = tripRoute
    ? (lang === 'kh' && tripRoute.destination.nameKh ? tripRoute.destination.nameKh : tripRoute.destination.name)
    : lot
    ? (lang === 'kh' && lot.nameKh ? lot.nameKh : lot.name)
    : 'Destination';

  const googleMapsUrl = React.useMemo(() => {
    const mode =
      tripRoute?.travelMode === 'WALKING'
        ? 'walking'
        : tripRoute?.travelMode === 'BICYCLING' || tripRoute?.travelMode === 'TWO_WHEELER'
        ? 'bicycling'
        : tripRoute?.travelMode === 'TRANSIT'
        ? 'transit'
        : 'driving';
    if (tripRoute) {
      return `https://www.google.com/maps/dir/?api=1&origin=${tripRoute.origin.lat},${tripRoute.origin.lng}&destination=${tripRoute.destination.lat},${tripRoute.destination.lng}&travelmode=${mode}`;
    }
    if (lot) {
      return `https://www.google.com/maps/dir/?api=1&destination=${lot.lat},${lot.lng}&travelmode=${mode}`;
    }
    return 'https://www.google.com/maps';
  }, [tripRoute, lot]);

  return (
    <div className="absolute inset-x-3 top-3 z-30 flex flex-col gap-3 pointer-events-none max-w-xl mx-auto">
      {/* Top Navigation Banner */}
      <div className="bg-[#0F2A4A]/95 backdrop-blur-md text-white rounded-[26px] p-4 shadow-2xl border border-sky-400/30 pointer-events-auto flex items-center justify-between">
        <div className="flex items-center gap-3.5">
          <div className="w-12 h-12 rounded-2xl bg-[#0284C7] flex items-center justify-center text-white shadow-lg shadow-sky-900/40 shrink-0">
            {hasArrived ? (
              <CheckCircle2 className="w-7 h-7 text-green-300" />
            ) : currentSteps[stepIndex]?.icon === 'turn-right' ? (
              <ArrowUpRight className="w-7 h-7" />
            ) : currentSteps[stepIndex]?.icon === 'turn-left' ? (
              <ArrowDownLeft className="w-7 h-7" />
            ) : currentSteps[stepIndex]?.icon === 'arrive' ? (
              <CheckCircle2 className="w-7 h-7 text-green-300" />
            ) : (
              <ArrowUp className="w-7 h-7" />
            )}
          </div>
          <div className="min-w-0">
            <div className="text-[11px] font-mono uppercase tracking-wider text-sky-300 flex items-center gap-1.5 flex-wrap">
              <span>{hasArrived ? (lang === 'kh' ? 'បានមកដល់' : 'Arrived at') : t.navigatingTo}</span>
              <span>·</span>
              <span className="text-white font-bold truncate max-w-[200px]">{destinationName}</span>
              {!hasArrived && (
                <>
                  <span>·</span>
                  <span className="text-emerald-300 font-bold">{currentSteps[stepIndex]?.dist}</span>
                  <span>·</span>
                  {tripRoute && !tripRoute.isStraightLineEstimate ? (
                    <span className="bg-sky-500/20 text-sky-200 px-1.5 py-0.5 rounded text-[9px] font-bold uppercase tracking-wider border border-sky-400/30">
                      Live Route
                    </span>
                  ) : (
                    <span className="bg-amber-400/20 text-amber-300 px-1.5 py-0.5 rounded text-[9px] font-bold uppercase tracking-wider border border-amber-400/30">
                      {tripRoute?.isStraightLineEstimate ? 'Estimated Route' : 'Simulation Preview'}
                    </span>
                  )}
                  {accessibilityPriority && tripRoute?.travelMode === 'WALKING' && (
                    <span className="bg-green-500/20 text-green-200 px-1.5 py-0.5 rounded text-[9px] font-bold uppercase border border-green-400/30">
                      ♿ Step-Free
                    </span>
                  )}
                </>
              )}
            </div>
            <h4 className="text-xs sm:text-sm font-semibold text-white leading-tight max-w-xs sm:max-w-md line-clamp-2">
              {hasArrived
                ? (lang === 'kh' ? `អ្នកបានមកដល់ ${destinationName} ដោយជោគជ័យ!` : `Successfully arrived at ${destinationName}!`)
                : currentSteps[stepIndex]?.text}
            </h4>
          </div>
        </div>

        <button
          onClick={onExit}
          className="p-2 rounded-full bg-white/10 hover:bg-white/20 text-white transition cursor-pointer shrink-0 ml-2"
          title={t.exitNav}
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      {/* Chained Destination / Continue Prompt if arrived or has next leg */}
      {showNextPrompt && tripRoute?.nextDestination && (
        <div className="pointer-events-auto bg-indigo-950/95 backdrop-blur-md text-white rounded-2xl p-4 shadow-2xl border border-indigo-700 animate-fade-in flex flex-col gap-2.5">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <span className="text-xl">🏁</span>
              <div>
                <h4 className="font-extrabold text-xs sm:text-sm text-emerald-300">
                  Arrived at {destinationName}!
                </h4>
                <p className="text-[11px] text-indigo-200">
                  Next destination ready on Google Maps: {tripRoute.nextDestination.name}
                </p>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2 pt-1">
            <button
              onClick={() => {
                if (onContinueToNext && tripRoute.nextDestination) {
                  onContinueToNext(tripRoute.nextDestination);
                  setShowNextPrompt(false);
                }
              }}
              className="flex-1 py-2 px-3 rounded-xl bg-emerald-500 hover:bg-emerald-600 text-white font-bold text-xs transition flex items-center justify-center gap-1.5 cursor-pointer shadow-md"
            >
              <Navigation className="w-3.5 h-3.5" />
              <span>Continue to Next Destination</span>
            </button>
            <button
              onClick={onArrived}
              className="py-2 px-3 rounded-xl bg-white/10 hover:bg-white/20 text-white text-xs font-semibold cursor-pointer"
            >
              End Trip Here
            </button>
          </div>
        </div>
      )}

      {/* Bottom Floating Stats and Arrived Button */}
      <div className="pointer-events-auto flex flex-col sm:flex-row items-stretch sm:items-center justify-between bg-white/95 backdrop-blur-md rounded-2xl sm:rounded-full p-2.5 sm:px-4 sm:py-2.5 shadow-xl border border-[#DDE6DF] gap-2.5">
        <div className="flex items-center justify-between sm:justify-start gap-4 text-xs px-2 sm:px-0">
          <div>
            <span className="text-[10px] text-[#788E7F] block font-semibold">Remaining</span>
            <span className="font-mono font-black text-[#1C2C21] text-sm">
              {(distanceMeters / 1000).toFixed(1)} km
            </span>
          </div>
          <div>
            <span className="text-[10px] text-[#788E7F] block font-semibold">Live Traffic ETA</span>
            <span className="font-mono font-black text-[#4A6B53] text-sm flex items-center gap-1">
              <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></span>
              {etaMinutes} mins
            </span>
          </div>
          <div>
            <span className="text-[10px] text-[#788E7F] block font-semibold">
              {lang === 'kh' ? 'ស្ថានភាពកកស្ទះ' : 'Congestion'}
            </span>
            {(() => {
              const info = getRouteCongestionInfo(
                tripRoute,
                tripRoute?.travelMode || 'DRIVING',
                lang
              );
              return (
                <span
                  className={`font-bold text-xs ${
                    info.level === 'heavy'
                      ? 'text-rose-600'
                      : info.level === 'moderate'
                      ? 'text-amber-600'
                      : info.level === 'clear'
                      ? 'text-emerald-700'
                      : 'text-slate-600'
                  }`}
                >
                  {info.shortLabel}
                </span>
              );
            })()}
          </div>
        </div>

        <div className="flex items-center gap-2">
          {/* Reach Another Destination / Route Planner Button */}
          <button
            onClick={() => setIsRoutePlannerOpen(true)}
            className="flex-1 sm:flex-initial py-2 px-3 rounded-xl sm:rounded-full bg-indigo-50 hover:bg-indigo-100 text-indigo-700 font-bold text-xs border border-indigo-200 transition cursor-pointer flex items-center justify-center gap-1.5"
            title="Use this destination to reach another destination"
          >
            <Plus className="w-3.5 h-3.5 text-indigo-600" />
            <span className="hidden md:inline">Reach Another Destination</span>
            <span className="md:hidden">Add Stop</span>
          </button>

          <a
            href={googleMapsUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="py-2 px-3 rounded-xl sm:rounded-full bg-blue-50 hover:bg-blue-100 text-blue-700 font-bold text-xs border border-blue-200 transition cursor-pointer flex items-center justify-center gap-1.5"
            title="Open in Google Maps Navigation"
          >
            <Navigation className="w-3.5 h-3.5 text-blue-600" />
            <span>Google Maps</span>
          </a>

          <button
            onClick={handleManualArrive}
            className="flex-1 sm:flex-initial py-2 px-4 rounded-xl sm:rounded-full bg-[#0F2A4A] hover:bg-[#173A63] text-white font-bold text-xs shadow-md transition cursor-pointer flex items-center justify-center gap-1.5"
          >
            <CheckCircle2 className="w-3.5 h-3.5 text-sky-300" />
            <span>I Have Arrived</span>
          </button>
        </div>
      </div>
    </div>
  );
};
