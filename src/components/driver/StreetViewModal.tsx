import React, { useState } from 'react';
import { ParkingLot } from '../../types';
import {
  X,
  Compass,
  Car,
  Camera,
  Navigation,
  ShieldCheck,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Maximize2,
  Layers,
  MapPin
} from 'lucide-react';
import {
  getGoogleStreetViewUrl,
  getGoogleSatelliteMapUrl,
  getFallbackBuildingImage
} from '../../utils/googleMapsLocationImages';

interface StreetViewModalProps {
  lot: ParkingLot;
  lots: ParkingLot[];
  onSelectLot: (lot: ParkingLot) => void;
  onClose: () => void;
}

export const StreetViewModal: React.FC<StreetViewModalProps> = ({
  lot,
  lots,
  onSelectLot,
  onClose
}) => {
  const [viewMode, setViewMode] = useState<'streetview' | 'satellite'>('streetview');
  const [viewAngle, setViewAngle] = useState<'gate' | 'ramp' | 'approach'>('gate');

  const getEntranceDetail = (targetLot: ParkingLot) => {
    const id = targetLot.id.toLowerCase();
    const name = targetLot.name.toLowerCase();

    if (id.includes('aeon-1') || (name.includes('aeon') && name.includes('phnom penh'))) {
      return {
        gateName: 'AEON 1 Main Basement Entrance B2 (Sothearos Blvd)',
        clearance: '2.10 m (6.8 ft)',
        lanes: '3 Lanes (2 Entry, 1 Exit)',
        speedLimit: '15 km/h',
        heading: 'Facing West (270°)',
        lprStatus: 'Dual-Lens AI ANPR Active',
        description: 'Enter from Samdach Sothearos Blvd. Dedicated EV fast-charging bay lane is on the extreme right.'
      };
    }
    if (id.includes('sen-sok') || name.includes('sen sok')) {
      return {
        gateName: 'AEON Mall Sen Sok East Ramp B1 (St 1003)',
        clearance: '2.25 m (7.4 ft)',
        lanes: '4 Lanes (2 Entry, 2 Exit)',
        speedLimit: '20 km/h',
        heading: 'Facing North-East (45°)',
        lprStatus: 'Automatic Barrier Sensor Active',
        description: 'Spacious high-clearance ramp suitable for SUVs, pickups, and commercial minivans.'
      };
    }
    if (id.includes('the-bridge') || name.includes('the bridge')) {
      return {
        gateName: 'The Bridge Commercial & Residential Gateway (National Assembly St)',
        clearance: '2.20 m (7.2 ft)',
        lanes: '3 Lanes (Automated Ticketless)',
        speedLimit: '15 km/h',
        heading: 'Facing East (90°)',
        lprStatus: 'Bakong QR & AI ANPR Live',
        description: 'Direct multi-deck parking podium with 24/7 security patrol and dedicated resident staging bays.'
      };
    }
    if (id.includes('nagaworld') || name.includes('nagaworld')) {
      return {
        gateName: 'NagaWorld VIP Ingress & Underground Parking Deck',
        clearance: '2.40 m (7.9 ft)',
        lanes: '4 Lanes (Valet & Self-Park)',
        speedLimit: '15 km/h',
        heading: 'Facing South (180°)',
        lprStatus: 'VIP ALPR & Bakong QR Barrier',
        description: 'Premium underground parking facility with valet staging zones and fast EV chargers.'
      };
    }
    if (id.includes('chipmong') || name.includes('chipmong')) {
      return {
        gateName: `${targetLot.name} Main Vehicle Portal`,
        clearance: '2.15 m (7.0 ft)',
        lanes: '3 Lanes (2 Entry, 1 Exit)',
        speedLimit: '15 km/h',
        heading: 'Facing North (0°)',
        lprStatus: 'Smart Camera Operational',
        description: 'Modern shopping complex covered parking deck equipped with AI bay occupancy sensors.'
      };
    }
    if (id.includes('airport') || name.includes('techo')) {
      return {
        gateName: 'Techo International Airport Terminal Parking Plaza',
        clearance: '3.20 m (10.5 ft)',
        lanes: '8 Lanes (Express Ingress & Bus Stalls)',
        speedLimit: '25 km/h',
        heading: 'Facing North-West (315°)',
        lprStatus: 'Multi-Lane High-Speed ALPR',
        description: 'World-class airport parking hub with long-stay, short-stay, and EV supercharger plazas.'
      };
    }

    return {
      gateName: `${targetLot.name} Main Entrance Gate`,
      clearance: '2.10 m (6.8 ft)',
      lanes: '2 Lanes (Entry/Exit)',
      speedLimit: '15 km/h',
      heading: 'Facing North (0°)',
      lprStatus: 'Smart Camera Operational',
      description: 'Main vehicle ingress gate with automated license plate recognition camera overhead.'
    };
  };

  const currentDetail = getEntranceDetail(lot);

  const currentIndex = lots.findIndex((l) => l.id === lot.id);
  const handlePrev = () => {
    const prevIndex = (currentIndex - 1 + lots.length) % lots.length;
    onSelectLot(lots[prevIndex]);
  };
  const handleNext = () => {
    const nextIndex = (currentIndex + 1) % lots.length;
    onSelectLot(lots[nextIndex]);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-2 sm:p-4 bg-slate-950/85 backdrop-blur-md animate-in fade-in duration-200"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="bg-slate-900 border border-slate-700 rounded-3xl shadow-2xl w-full max-w-4xl overflow-hidden flex flex-col max-h-[92vh]">
        {/* Street View Top Bar */}
        <div className="bg-slate-950/90 px-4 py-3 border-b border-slate-800 flex items-center justify-between shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-xl bg-amber-500/20 text-amber-400 border border-amber-500/30 flex items-center justify-center font-bold">
              <span className="text-sm">360°</span>
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="text-[10px] uppercase font-bold text-amber-400 tracking-wider">
                  Google Maps Street View · Entrance Inspector
                </span>
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse"></span>
              </div>
              <h3 className="font-extrabold text-white text-sm sm:text-base truncate">
                {lot.name}
              </h3>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {/* View Mode Switcher: Street View vs Satellite */}
            <div className="flex items-center bg-slate-800 rounded-xl p-0.5 border border-slate-700">
              <button
                onClick={() => setViewMode('streetview')}
                className={`px-2.5 py-1 rounded-lg text-xs font-semibold transition cursor-pointer flex items-center gap-1.5 ${
                  viewMode === 'streetview'
                    ? 'bg-amber-500 text-slate-950 font-bold shadow-xs'
                    : 'text-slate-300 hover:text-white'
                }`}
                title="Google Maps Street View Ground Level"
              >
                <Camera className="w-3.5 h-3.5" />
                <span>Street View</span>
              </button>
              <button
                onClick={() => setViewMode('satellite')}
                className={`px-2.5 py-1 rounded-lg text-xs font-semibold transition cursor-pointer flex items-center gap-1.5 ${
                  viewMode === 'satellite'
                    ? 'bg-blue-600 text-white font-bold shadow-xs'
                    : 'text-slate-300 hover:text-white'
                }`}
                title="Google Maps Satellite Hybrid Aerial"
              >
                <Layers className="w-3.5 h-3.5" />
                <span>Satellite</span>
              </button>
            </div>

            {/* Prev / Next Lot */}
            <div className="flex items-center bg-slate-800 rounded-xl p-0.5 border border-slate-700">
              <button
                onClick={handlePrev}
                title="Previous Facility"
                className="p-1.5 text-slate-300 hover:text-white hover:bg-slate-700 rounded-lg transition cursor-pointer"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <span className="text-xs font-mono text-slate-400 px-2">
                {currentIndex + 1}/{lots.length}
              </span>
              <button
                onClick={handleNext}
                title="Next Facility"
                className="p-1.5 text-slate-300 hover:text-white hover:bg-slate-700 rounded-lg transition cursor-pointer"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>

            <a
              href={`https://www.google.com/maps/@?api=1&map_action=pano&viewpoint=${lot.lat},${lot.lng}&heading=0&pitch=0&fov=80`}
              target="_blank"
              rel="noopener noreferrer"
              className="px-2.5 py-1.5 bg-blue-600/30 hover:bg-blue-600/50 text-blue-300 hover:text-white border border-blue-500/40 rounded-xl text-xs font-bold transition flex items-center gap-1.5"
              title="Open in Google Maps Street View"
            >
              <span>360° View</span>
              <Maximize2 className="w-3.5 h-3.5" />
            </a>

            <button
              onClick={onClose}
              className="p-2 text-slate-400 hover:text-white hover:bg-slate-800 rounded-xl transition cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Main Panoramic Simulation Canvas */}
        <div className="relative flex-1 bg-black min-h-[300px] sm:min-h-[380px] overflow-hidden flex items-center justify-center group">
          {(() => {
            const angleHeading = viewAngle === 'gate' ? 0 : viewAngle === 'ramp' ? 85 : 275;
            const activeImageUrl =
              viewMode === 'satellite'
                ? getGoogleSatelliteMapUrl(lot.lat, lot.lng, 960, 600, 19)
                : getGoogleStreetViewUrl(lot.lat, lot.lng, 960, 600, angleHeading) || lot.imageUrl;

            return (
              <img
                key={`${lot.id}-${viewMode}-${viewAngle}`}
                src={activeImageUrl}
                alt={`${lot.name} (${viewMode})`}
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover opacity-90 transition-transform duration-700 group-hover:scale-105"
                onError={(e) => {
                  (e.target as HTMLImageElement).src = getFallbackBuildingImage(lot.name);
                }}
              />
            );
          })()}

          {/* Vignette Overlay */}
          <div className="absolute inset-0 bg-gradient-to-t from-slate-950 via-transparent to-slate-950/60 pointer-events-none" />

          {/* Compass / Heading HUD overlay */}
          <div className="absolute top-4 left-4 z-10 bg-slate-950/80 backdrop-blur-md px-3 py-1.5 rounded-xl border border-slate-700/80 text-white text-xs flex items-center gap-2 shadow-lg">
            <Compass className="w-4 h-4 text-amber-400 animate-spin-slow" />
            <span className="font-mono font-semibold">
              {viewMode === 'satellite' ? `GPS: ${lot.lat.toFixed(5)}, ${lot.lng.toFixed(5)}` : currentDetail.heading}
            </span>
          </div>

          {/* Gate Telemetry Badges in view */}
          <div className="absolute top-4 right-4 z-10 flex flex-col gap-1.5 items-end">
            <span className="bg-emerald-500/90 text-white font-extrabold text-[11px] px-2.5 py-1 rounded-lg shadow-lg flex items-center gap-1.5">
              <CheckCircle2 className="w-3.5 h-3.5" />
              <span>Gate Open · {lot.availableSpaces} Bays Free</span>
            </span>
            <span className="bg-slate-900/90 text-slate-300 font-mono text-[10px] px-2 py-0.5 rounded-md border border-slate-700">
              {viewMode === 'satellite' ? 'Google Maps Hybrid 19x' : `Max Clearance: ${currentDetail.clearance}`}
            </span>
          </div>

          {/* Street-Level Entrance Overlay graphic (shown in Street View mode) */}
          {viewMode === 'streetview' ? (
            <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
              <div className="relative flex flex-col items-center">
                {/* Virtual Clearance Bar */}
                <div className="bg-amber-400 text-slate-950 font-black text-[10px] tracking-widest px-4 py-0.5 rounded shadow-lg uppercase mb-2 animate-bounce">
                  ▼ {currentDetail.clearance} CLEARANCE ▼
                </div>
                <div className="w-36 h-24 border-2 border-dashed border-amber-400/80 rounded-xl flex items-center justify-center shadow-lg bg-amber-400/10">
                  <div className="text-center">
                    <Camera className="w-6 h-6 text-amber-400 mx-auto" />
                    <span className="text-[10px] font-bold text-amber-200 mt-1 block font-mono">
                      ALPR CAMERA ZONE
                    </span>
                  </div>
                </div>
                {/* Road Lane Arrows */}
                <div className="flex items-center gap-6 mt-4">
                  <span className="text-emerald-400 font-extrabold text-xs tracking-wider bg-slate-950/80 px-2 py-0.5 rounded border border-emerald-500/40">
                    ↑ ENTRY LANE 1
                  </span>
                  <span className="text-emerald-400 font-extrabold text-xs tracking-wider bg-slate-950/80 px-2 py-0.5 rounded border border-emerald-500/40">
                    ↑ ENTRY LANE 2
                  </span>
                </div>
              </div>
            </div>
          ) : (
            <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
              <div className="flex flex-col items-center">
                <div className="p-2.5 rounded-full bg-red-600/90 text-white shadow-2xl border-2 border-white animate-pulse">
                  <MapPin className="w-6 h-6" />
                </div>
                <span className="mt-1 px-2.5 py-0.5 bg-slate-950/90 text-white text-[10px] font-mono font-bold rounded-full border border-slate-700">
                  Facility Ingress Point
                </span>
              </div>
            </div>
          )}

          {/* Camera Angle Selector Chips (for street view) */}
          {viewMode === 'streetview' && (
            <div className="absolute bottom-4 left-4 z-10 flex items-center gap-1.5 bg-slate-950/80 backdrop-blur-md p-1 rounded-xl border border-slate-700">
              <button
                onClick={() => setViewAngle('gate')}
                className={`px-2.5 py-1 rounded-lg text-xs font-semibold transition cursor-pointer ${
                  viewAngle === 'gate'
                    ? 'bg-amber-500 text-slate-950 font-bold'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                Barrier Gate
              </button>
              <button
                onClick={() => setViewAngle('ramp')}
                className={`px-2.5 py-1 rounded-lg text-xs font-semibold transition cursor-pointer ${
                  viewAngle === 'ramp'
                    ? 'bg-amber-500 text-slate-950 font-bold'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                Side Entrance
              </button>
              <button
                onClick={() => setViewAngle('approach')}
                className={`px-2.5 py-1 rounded-lg text-xs font-semibold transition cursor-pointer ${
                  viewAngle === 'approach'
                    ? 'bg-amber-500 text-slate-950 font-bold'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                Street Approach
              </button>
            </div>
          )}
        </div>

        {/* Bottom Specs & Guidance info */}
        <div className="p-4 sm:p-5 bg-slate-900 border-t border-slate-800 grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
          <div className="sm:col-span-2 space-y-1">
            <h4 className="font-extrabold text-white text-sm flex items-center gap-1.5">
              <Navigation className="w-4 h-4 text-blue-400" />
              <span>{currentDetail.gateName}</span>
            </h4>
            <p className="text-slate-300 leading-relaxed text-xs">
              {currentDetail.description}
            </p>
          </div>

          <div className="bg-slate-950/70 p-3 rounded-2xl border border-slate-800 space-y-1.5 text-[11px]">
            <div className="flex justify-between text-slate-400">
              <span>Lane Setup:</span>
              <span className="text-white font-medium">{currentDetail.lanes}</span>
            </div>
            <div className="flex justify-between text-slate-400">
              <span>Max Speed:</span>
              <span className="text-white font-mono">{currentDetail.speedLimit}</span>
            </div>
            <div className="flex justify-between text-slate-400">
              <span>Gate System:</span>
              <span className="text-emerald-400 font-semibold">{currentDetail.lprStatus}</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
