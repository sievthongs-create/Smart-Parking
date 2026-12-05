import React, { useEffect, useRef, useState } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import {
  ParkingLot,
  DestinationPoint,
  TripRoute,
  MultiRouteTrip,
  AlternativeRoute
} from '../../types';

export type LeafletMapType = 'roadmap' | 'hybrid' | 'terrain';

export interface LeafletMapController {
  panTo: (pos: { lat: number; lng: number }) => void;
  setZoom: (zoom: number) => void;
  getZoom: () => number;
}

export interface EvStationMarker {
  name: string;
  power: string;
  stalls: number;
  lat: number;
  lng: number;
}

interface LeafletPhnomPenhMapProps {
  lots: ParkingLot[];
  selectedLot: ParkingLot | null;
  onSelectLot: (lot: ParkingLot | null) => void;
  userLocation: {
    lat: number;
    lng: number;
    accuracy?: number;
    name?: string;
    nameKh?: string;
    isAutoDetected?: boolean;
  };
  center?: { lat: number; lng: number } | null;
  zoom?: number;
  onZoomChange?: (zoom: number) => void;
  onMapReady?: (controller: LeafletMapController | null) => void;
  mapType?: LeafletMapType;
  navigatingLot?: ParkingLot | null;
  tripRoute?: TripRoute | null;
  multiRouteTrip?: MultiRouteTrip | null;
  onSelectAlternativeIndex?: (idx: number) => void;
  landmarks?: DestinationPoint[];
  showLandmarks?: boolean;
  onSelectLandmark?: (landmark: DestinationPoint) => void;
  evStations?: EvStationMarker[];
  showEvStations?: boolean;
  onUserLocationClick?: () => void;
  onMapClick?: (lat: number, lng: number) => void;
  variant?: 'full' | 'compact';
  hideUnselectedOnSelect?: boolean;
  lang?: 'en' | 'kh';
  className?: string;
}

const PHNOM_PENH_CENTER: [number, number] = [11.5564, 104.9282];
const PHNOM_PENH_BOUNDS = L.latLngBounds(
  L.latLng(11.45, 104.8),
  L.latLng(11.7, 105.05)
);

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

interface TileCandidate {
  url: string;
  attribution: string;
  maxZoom: number;
}

function getTileCandidates(mapType: LeafletMapType): TileCandidate[] {
  if (mapType === 'hybrid') {
    return [
      {
        url: 'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}',
        attribution: '&copy; Esri, Maxar, Earthstar Geographics',
        maxZoom: 19
      },
      {
        url: 'https://tile.openstreetmap.org/{z}/{x}/{y}.png',
        attribution: '&copy; OpenStreetMap contributors',
        maxZoom: 19
      }
    ];
  }
  if (mapType === 'terrain') {
    return [
      {
        url: 'https://{s}.tile.opentopomap.org/{z}/{x}/{y}.png',
        attribution: '&copy; OpenStreetMap contributors, &copy; OpenTopoMap',
        maxZoom: 17
      },
      {
        url: 'https://tile.openstreetmap.org/{z}/{x}/{y}.png',
        attribution: '&copy; OpenStreetMap contributors',
        maxZoom: 19
      }
    ];
  }
  return [
    {
      url: 'https://tile.openstreetmap.org/{z}/{x}/{y}.png',
      attribution: '&copy; OpenStreetMap contributors',
      maxZoom: 19
    },
    {
      url: 'https://server.arcgisonline.com/ArcGIS/rest/services/World_Street_Map/MapServer/tile/{z}/{y}/{x}',
      attribution: '&copy; Esri, HERE, Garmin, OpenStreetMap',
      maxZoom: 19
    }
  ];
}

export const LeafletPhnomPenhMap: React.FC<LeafletPhnomPenhMapProps> = ({
  lots,
  selectedLot,
  onSelectLot,
  userLocation,
  center,
  zoom,
  onZoomChange,
  onMapReady,
  mapType = 'roadmap',
  navigatingLot = null,
  tripRoute = null,
  multiRouteTrip = null,
  onSelectAlternativeIndex,
  landmarks = [],
  showLandmarks = false,
  onSelectLandmark,
  evStations = [],
  showEvStations = false,
  onUserLocationClick,
  onMapClick,
  variant = 'full',
  hideUnselectedOnSelect = false,
  lang = 'en',
  className = 'w-full h-full'
}) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<L.Map | null>(null);
  const tileLayerRef = useRef<L.TileLayer | null>(null);
  const routeLayerRef = useRef<L.LayerGroup | null>(null);
  const lotsLayerRef = useRef<L.LayerGroup | null>(null);
  const overlaysLayerRef = useRef<L.LayerGroup | null>(null);
  const userLayerRef = useRef<L.LayerGroup | null>(null);
  const lastFitRouteKeyRef = useRef<string>('');

  const [internalZoom, setInternalZoom] = useState<number>(zoom ?? 13);

  // Latest callbacks in refs so Leaflet event bindings stay fresh without re-creating layers
  const onSelectLotRef = useRef(onSelectLot);
  onSelectLotRef.current = onSelectLot;

  const onSelectLandmarkRef = useRef(onSelectLandmark);
  onSelectLandmarkRef.current = onSelectLandmark;

  const onSelectAltRef = useRef(onSelectAlternativeIndex);
  onSelectAltRef.current = onSelectAlternativeIndex;

  const onUserClickRef = useRef(onUserLocationClick);
  onUserClickRef.current = onUserLocationClick;

  const onMapClickRef = useRef(onMapClick);
  onMapClickRef.current = onMapClick;

  const onZoomChangeRef = useRef(onZoomChange);
  onZoomChangeRef.current = onZoomChange;

  const onMapReadyRef = useRef(onMapReady);
  onMapReadyRef.current = onMapReady;

  // 1. Initialize Leaflet map once
  useEffect(() => {
    const container = containerRef.current;
    if (!container || mapRef.current) return;

    const initialCenter: [number, number] = center
      ? [center.lat, center.lng]
      : PHNOM_PENH_CENTER;
    const initialZoom = zoom ?? 13;

    const map = L.map(container, {
      center: initialCenter,
      zoom: initialZoom,
      minZoom: 11,
      maxZoom: 19,
      maxBounds: PHNOM_PENH_BOUNDS,
      maxBoundsViscosity: 0.75,
      zoomControl: false,
      attributionControl: true
    });

    map.attributionControl.setPrefix(false);
    map.attributionControl.setPosition('bottomleft');

    routeLayerRef.current = L.layerGroup().addTo(map);
    overlaysLayerRef.current = L.layerGroup().addTo(map);
    lotsLayerRef.current = L.layerGroup().addTo(map);
    userLayerRef.current = L.layerGroup().addTo(map);

    map.on('zoomend', () => {
      const z = map.getZoom();
      setInternalZoom(z);
      if (onZoomChangeRef.current) {
        onZoomChangeRef.current(z);
      }
    });

    map.on('click', (e: L.LeafletMouseEvent) => {
      if (onMapClickRef.current) {
        onMapClickRef.current(e.latlng.lat, e.latlng.lng);
      }
    });

    mapRef.current = map;

    if (onMapReadyRef.current) {
      onMapReadyRef.current({
        panTo: (pos) => {
          map.panTo([pos.lat, pos.lng], { animate: true });
        },
        setZoom: (z) => {
          map.setZoom(Math.max(11, Math.min(19, z)));
        },
        getZoom: () => map.getZoom()
      });
    }

    // Ensure tiles size accurately across flex animations, tab switches, and Netlify hydration
    const rafId = window.requestAnimationFrame(() => map.invalidateSize({ pan: false }));
    const resizeTimer1 = window.setTimeout(() => map.invalidateSize({ pan: false }), 150);
    const resizeTimer2 = window.setTimeout(() => map.invalidateSize({ pan: false }), 500);

    let resizeObserver: ResizeObserver | null = null;
    if (typeof ResizeObserver !== 'undefined') {
      resizeObserver = new ResizeObserver(() => {
        map.invalidateSize({ pan: false });
      });
      resizeObserver.observe(container);
    }

    return () => {
      window.cancelAnimationFrame(rafId);
      window.clearTimeout(resizeTimer1);
      window.clearTimeout(resizeTimer2);
      if (resizeObserver) {
        resizeObserver.disconnect();
      }
      if (onMapReadyRef.current) {
        onMapReadyRef.current(null);
      }
      map.remove();
      mapRef.current = null;
      tileLayerRef.current = null;
      routeLayerRef.current = null;
      overlaysLayerRef.current = null;
      lotsLayerRef.current = null;
      userLayerRef.current = null;
    };
  }, []);

  // 2. Sync tile layer when mapType changes with automatic failover if a tile host errors
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;

    const candidates = getTileCandidates(mapType);
    let candidateIdx = 0;
    let errorCountForCurrent = 0;
    let cancelled = false;

    const attachCandidate = (idx: number) => {
      if (cancelled || !mapRef.current || idx >= candidates.length) return;
      if (tileLayerRef.current) {
        mapRef.current.removeLayer(tileLayerRef.current);
        tileLayerRef.current = null;
      }

      const cfg = candidates[idx];
      errorCountForCurrent = 0;
      const layer = L.tileLayer(cfg.url, {
        attribution: cfg.attribution,
        maxZoom: cfg.maxZoom
      });

      layer.on('tileerror', () => {
        errorCountForCurrent += 1;
        if (errorCountForCurrent >= 4 && candidateIdx === idx && idx + 1 < candidates.length) {
          candidateIdx = idx + 1;
          attachCandidate(candidateIdx);
        }
      });

      layer.addTo(mapRef.current);
      layer.bringToBack();
      tileLayerRef.current = layer;
    };

    attachCandidate(0);

    return () => {
      cancelled = true;
    };
  }, [mapType]);

  // 3. Sync controlled center / zoom props when passed
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !center) return;
    if (typeof zoom === 'number') {
      map.setView([center.lat, center.lng], Math.max(11, Math.min(19, zoom)), {
        animate: true
      });
    } else {
      map.panTo([center.lat, center.lng], { animate: true });
    }
  }, [center?.lat, center?.lng, zoom]);

  // 4. Sync navigation routes & Point A/B/C markers
  useEffect(() => {
    const map = mapRef.current;
    const layer = routeLayerRef.current;
    if (!map || !layer) return;

    layer.clearLayers();

    if (multiRouteTrip && multiRouteTrip.routes && multiRouteTrip.routes.length > 0) {
      const bounds = L.latLngBounds([
        [userLocation.lat, userLocation.lng],
        [multiRouteTrip.destination.lat, multiRouteTrip.destination.lng]
      ]);

      const hasSelection =
        multiRouteTrip.selectedRouteIndex !== null &&
        multiRouteTrip.selectedRouteIndex !== undefined &&
        multiRouteTrip.selectedRouteIndex >= 0 &&
        multiRouteTrip.selectedRouteIndex < multiRouteTrip.routes.length;

      multiRouteTrip.routes.forEach((route: AlternativeRoute, idx: number) => {
        const isSelected = hasSelection && idx === multiRouteTrip.selectedRouteIndex;
        const weight = !hasSelection ? 5 : isSelected ? 8 : 4;
        const opacity = !hasSelection ? 0.85 : isSelected ? 0.98 : 0.45;
        const latLngs: [number, number][] = route.pathCoordinates.map((pt) => [pt.lat, pt.lng]);

        const poly = L.polyline(latLngs, {
          color: route.color || '#0284C7',
          weight,
          opacity,
          dashArray: route.isStraightLineEstimate ? '8 8' : undefined
        }).addTo(layer);

        poly.on('click', (ev) => {
          L.DomEvent.stopPropagation(ev);
          if (onSelectAltRef.current) onSelectAltRef.current(idx);
        });

        latLngs.forEach((pt) => bounds.extend(pt));
      });

      const fitKey = `multi-${multiRouteTrip.destination.id}-${multiRouteTrip.routes.length}`;
      if (lastFitRouteKeyRef.current !== fitKey) {
        lastFitRouteKeyRef.current = fitKey;
        map.fitBounds(bounds, { padding: [55, 55], maxZoom: 16 });
      }
      return;
    }

    if (tripRoute && tripRoute.pathCoordinates && tripRoute.pathCoordinates.length > 0) {
      const latLngs: [number, number][] = tripRoute.pathCoordinates.map((p) => [p.lat, p.lng]);
      L.polyline(latLngs, {
        color: '#0284C7',
        weight: tripRoute.isStraightLineEstimate ? 4 : 6,
        opacity: 0.92,
        dashArray: tripRoute.isStraightLineEstimate ? '8 8' : undefined
      }).addTo(layer);

      const bounds = L.latLngBounds(latLngs);

      if (tripRoute.nextDestination) {
        const nextLeg: [number, number][] = [
          [tripRoute.destination.lat, tripRoute.destination.lng],
          [tripRoute.nextDestination.lat, tripRoute.nextDestination.lng]
        ];
        L.polyline(nextLeg, {
          color: '#D97706',
          weight: 5,
          opacity: 0.85
        }).addTo(layer);
        nextLeg.forEach((p) => bounds.extend(p));
      }

      // Origin [A], Destination [B], Next Stop [C] markers
      const addTripBadge = (
        letter: string,
        label: string,
        lat: number,
        lng: number,
        bgClass: string,
        textClass: string
      ) => {
        const safeLabel = escapeHtml(label);
        const showText = internalZoom >= 14;
        const html = showText
          ? `<div style="transform:translate(-50%,-100%);display:flex;flex-direction:column;align-items:center;pointer-events:auto;">
               <div class="px-2.5 py-1 rounded-2xl ${bgClass} text-white font-extrabold text-xs shadow-xl border-2 border-white flex items-center gap-1.5 whitespace-nowrap">
                 <span class="w-4 h-4 rounded-full bg-white ${textClass} flex items-center justify-center font-mono font-black text-[10px]">${letter}</span>
                 <span class="truncate max-w-[100px] text-[11px]">${safeLabel}</span>
               </div>
               <div class="w-2.5 h-2.5 ${bgClass} rotate-45 -mt-1 border-r border-b border-white"></div>
             </div>`
          : `<div style="transform:translate(-50%,-100%);display:flex;flex-direction:column;align-items:center;pointer-events:auto;">
               <div class="w-7 h-7 rounded-full ${bgClass} text-white font-mono font-black text-xs flex items-center justify-center shadow-lg border-2 border-white">${letter}</div>
               <div class="w-2.5 h-2.5 ${bgClass} rotate-45 -mt-1 border-r border-b border-white"></div>
             </div>`;
        L.marker([lat, lng], {
          icon: L.divIcon({
            className: 'bg-transparent border-0',
            html,
            iconAnchor: [0, 0]
          }),
          zIndexOffset: 800
        }).addTo(layer);
      };

      addTripBadge('A', tripRoute.origin.name, tripRoute.origin.lat, tripRoute.origin.lng, 'bg-emerald-600', 'text-emerald-700');
      addTripBadge('B', tripRoute.destination.name, tripRoute.destination.lat, tripRoute.destination.lng, 'bg-rose-600', 'text-rose-700');
      if (tripRoute.nextDestination) {
        addTripBadge('C', tripRoute.nextDestination.name, tripRoute.nextDestination.lat, tripRoute.nextDestination.lng, 'bg-amber-500', 'text-amber-700');
      }

      const fitKey = `trip-${tripRoute.origin.id}-${tripRoute.destination.id}-${tripRoute.nextDestination?.id || ''}`;
      if (lastFitRouteKeyRef.current !== fitKey) {
        lastFitRouteKeyRef.current = fitKey;
        map.fitBounds(bounds, { padding: [55, 55], maxZoom: 16 });
      }
      return;
    }

    if (navigatingLot) {
      const path: [number, number][] = [
        [userLocation.lat, userLocation.lng],
        [navigatingLot.lat, navigatingLot.lng]
      ];
      L.polyline(path, {
        color: '#64748B',
        weight: 4,
        opacity: 0.78,
        dashArray: '8 8'
      }).addTo(layer);

      const fitKey = `nav-${navigatingLot.id}`;
      if (lastFitRouteKeyRef.current !== fitKey) {
        lastFitRouteKeyRef.current = fitKey;
        map.fitBounds(L.latLngBounds(path), { padding: [55, 55], maxZoom: 16 });
      }
      return;
    }

    lastFitRouteKeyRef.current = '';
  }, [
    multiRouteTrip,
    tripRoute,
    navigatingLot,
    userLocation.lat,
    userLocation.lng,
    internalZoom
  ]);

  // 5. Sync EV Chargers & City Landmarks overlays
  useEffect(() => {
    const layer = overlaysLayerRef.current;
    if (!layer) return;

    layer.clearLayers();

    if (showEvStations && evStations.length > 0) {
      evStations.forEach((ev) => {
        const html =
          internalZoom >= 14
            ? `<div style="transform:translate(-50%,-50%);" class="flex items-center gap-1.5 px-2.5 py-1 rounded-2xl bg-emerald-600 text-white shadow-xl border-2 border-white whitespace-nowrap">
                 <span class="text-sm">⚡</span>
                 <span class="text-[11px] font-black uppercase tracking-wider">EV Fast</span>
               </div>`
            : `<div style="transform:translate(-50%,-50%);" class="w-7 h-7 rounded-full bg-emerald-600 text-white shadow-lg border-2 border-white flex items-center justify-center text-xs" title="${escapeHtml(ev.name)}">⚡</div>`;

        const marker = L.marker([ev.lat, ev.lng], {
          icon: L.divIcon({
            className: 'bg-transparent border-0',
            html,
            iconAnchor: [0, 0]
          }),
          zIndexOffset: 420
        }).addTo(layer);

        marker.bindTooltip(`${escapeHtml(ev.name)} · ${escapeHtml(ev.power)} (${ev.stalls} stalls)`, {
          direction: 'top',
          offset: [0, -10]
        });
      });
    }

    if (showLandmarks && landmarks.length > 0) {
      landmarks.forEach((lm) => {
        const displayName = escapeHtml(lang === 'kh' && lm.nameKh ? lm.nameKh : lm.name);
        const shortName = escapeHtml(lm.name.split(' ')[0]);
        const emoji = escapeHtml(lm.emoji || '📍');

        const html =
          internalZoom >= 15
            ? `<div style="transform:translate(-50%,-50%);" class="px-2.5 py-1.5 rounded-2xl bg-white/95 text-slate-800 text-xs font-extrabold border-2 border-slate-300 shadow-xl flex items-center gap-1.5 whitespace-nowrap cursor-pointer">
                 <span class="text-sm">${emoji}</span>
                 <span class="truncate max-w-[120px]">${displayName}</span>
               </div>`
            : internalZoom >= 13.5
            ? `<div style="transform:translate(-50%,-50%);" class="px-2 py-1 rounded-xl bg-white/95 text-slate-800 text-[10px] font-black border border-slate-300 shadow-md flex items-center gap-1 whitespace-nowrap cursor-pointer">
                 <span class="text-xs">${emoji}</span>
                 <span class="truncate max-w-[65px]">${shortName}</span>
               </div>`
            : `<div style="transform:translate(-50%,-50%);" class="w-7 h-7 rounded-full bg-white/95 border border-slate-300 shadow-md flex items-center justify-center text-xs cursor-pointer" title="${displayName}">
                 <span>${emoji}</span>
               </div>`;

        const marker = L.marker([lm.lat, lm.lng], {
          icon: L.divIcon({
            className: 'bg-transparent border-0',
            html,
            iconAnchor: [0, 0]
          }),
          zIndexOffset: 400
        }).addTo(layer);

        marker.on('click', (ev) => {
          L.DomEvent.stopPropagation(ev);
          if (onSelectLandmarkRef.current) {
            onSelectLandmarkRef.current(lm);
          }
        });
      });
    }
  }, [showEvStations, evStations, showLandmarks, landmarks, internalZoom, lang]);

  // 6. Sync Parking Lot Markers
  useEffect(() => {
    const layer = lotsLayerRef.current;
    if (!layer) return;

    layer.clearLayers();

    const visibleLots =
      hideUnselectedOnSelect && selectedLot
        ? lots.filter((l) => l.id === selectedLot.id)
        : lots;

    visibleLots.forEach((lot) => {
      const isSelected = selectedLot?.id === lot.id;
      const isFull = lot.availableSpaces <= 0;
      const isLimited = lot.availableSpaces > 0 && lot.availableSpaces < lot.totalSpaces * 0.25;
      const isFreeLot = lot.isFreeParking || lot.hourlyRate === 0;
      const bgColor = isFull ? '#DC2626' : isLimited ? '#F97316' : '#16A34A';
      const badgeText = isFull
        ? 'Full (0)'
        : isFreeLot
        ? `FREE · ${lot.availableSpaces}`
        : `${lot.availableSpaces} Free`;
      const compactLabel = isFull
        ? '0 Free'
        : isFreeLot
        ? `FREE · ${lot.availableSpaces}`
        : `${lot.availableSpaces} Free`;

      let html = '';
      if (variant === 'compact') {
        const pillClasses = isSelected
          ? 'bg-[#0F2A4A] text-white border-white ring-2 ring-sky-400/50 scale-110'
          : isFreeLot
          ? 'bg-[#16A34A] text-white border-white hover:bg-green-700'
          : 'bg-white text-[#0F2A4A] border-[#0F2A4A]/30 hover:bg-sky-50';
        const arrowBg = isSelected ? '#0F2A4A' : isFreeLot ? '#16A34A' : '#FFFFFF';
        html = `<div style="transform:translate(-50%,-100%);display:flex;flex-direction:column;align-items:center;cursor:pointer;">
                  <div class="px-3 py-1 rounded-full text-xs font-black shadow-lg flex items-center gap-0.5 border whitespace-nowrap ${pillClasses}">
                    <span>${isFreeLot ? 'FREE' : `${lot.availableSpaces} Free`}</span>
                  </div>
                  <div class="w-2 h-2 rotate-45 -mt-1 shadow-xs" style="background-color:${arrowBg};"></div>
                </div>`;
      } else if (isSelected) {
        html = `<div style="transform:translate(-50%,-100%);display:flex;flex-direction:column;align-items:center;cursor:pointer;">
                  <div class="px-3 py-1.5 rounded-2xl text-xs font-black text-white shadow-2xl flex items-center gap-1.5 border-2 border-white ring-4 ring-sky-400/70" style="background-color:${bgColor};">
                    <div class="w-5 h-5 rounded-lg bg-white/20 flex items-center justify-center font-mono font-black text-xs">P</div>
                    <span class="tabular-nums tracking-tight whitespace-nowrap">${escapeHtml(badgeText)}</span>
                    <span class="w-2 h-2 rounded-full bg-white animate-pulse"></span>
                  </div>
                  <div class="w-3.5 h-3.5 rotate-45 -mt-1.5 shadow-md border-r border-b border-white" style="background-color:${bgColor};"></div>
                </div>`;
      } else if (internalZoom >= 14.5) {
        html = `<div style="transform:translate(-50%,-100%);display:flex;flex-direction:column;align-items:center;cursor:pointer;">
                  <div class="px-2.5 py-1 rounded-2xl text-[11px] font-black text-white shadow-xl flex items-center gap-1.5 border-2 border-white" style="background-color:${bgColor};">
                    <div class="w-4 h-4 rounded bg-white/20 flex items-center justify-center font-mono font-black text-[10px]">P</div>
                    <span class="tabular-nums tracking-tight whitespace-nowrap">${escapeHtml(badgeText)}</span>
                  </div>
                  <div class="w-3 h-3 rotate-45 -mt-1.5 shadow border-r border-b border-white" style="background-color:${bgColor};"></div>
                </div>`;
      } else if (internalZoom >= 13) {
        html = `<div style="transform:translate(-50%,-100%);display:flex;flex-direction:column;align-items:center;cursor:pointer;">
                  <div class="px-2 py-0.5 rounded-xl text-[10px] font-black text-white shadow-md flex items-center gap-1 border-2 border-white" style="background-color:${bgColor};">
                    <span class="font-mono text-[9px] opacity-90">P</span>
                    <span class="tabular-nums tracking-tight whitespace-nowrap">${escapeHtml(compactLabel)}</span>
                  </div>
                  <div class="w-2.5 h-2.5 rotate-45 -mt-1 shadow-sm border-r border-b border-white" style="background-color:${bgColor};"></div>
                </div>`;
      } else {
        html = `<div style="transform:translate(-50%,-100%);display:flex;flex-direction:column;align-items:center;cursor:pointer;">
                  <div class="w-7 h-7 rounded-full text-white shadow-md flex items-center justify-center border-2 border-white" style="background-color:${bgColor};">
                    <span class="font-black font-mono text-[11px]">P</span>
                  </div>
                  <div class="w-2 h-2 rotate-45 -mt-0.5 border-r border-b border-white" style="background-color:${bgColor};"></div>
                </div>`;
      }

      const marker = L.marker([lot.lat, lot.lng], {
        icon: L.divIcon({
          className: 'bg-transparent border-0',
          html,
          iconAnchor: [0, 0]
        }),
        zIndexOffset: isSelected ? 1000 : internalZoom >= 15 ? 300 : 200
      }).addTo(layer);

      marker.bindTooltip(`${escapeHtml(lot.name)} · ${escapeHtml(badgeText)}`, {
        direction: 'top',
        offset: [0, -34]
      });

      marker.on('click', (ev) => {
        L.DomEvent.stopPropagation(ev);
        onSelectLotRef.current(lot);
      });
    });
  }, [lots, selectedLot, internalZoom, variant, hideUnselectedOnSelect]);

  // 7. Sync User Location Pulsing Blue Dot & Accuracy Circle
  useEffect(() => {
    const layer = userLayerRef.current;
    if (!layer) return;

    layer.clearLayers();

    const accuracyMeters = Math.min(Math.max(userLocation.accuracy || 120, 40), 500);
    L.circle([userLocation.lat, userLocation.lng], {
      radius: accuracyMeters,
      color: '#2563EB',
      weight: 1.5,
      opacity: 0.45,
      fillColor: '#3B82F6',
      fillOpacity: 0.14,
      interactive: false
    }).addTo(layer);

    const labelHtml =
      variant === 'full' && internalZoom >= 12
        ? `<div class="mt-1 px-2 py-0.5 rounded-full bg-slate-900/90 text-white text-[10px] font-bold shadow-lg border border-white/30 flex items-center gap-1.5 whitespace-nowrap">
             <span class="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse shrink-0"></span>
             <span>${lang === 'kh' ? 'ទីតាំងរបស់អ្នក' : 'You are here'}</span>
           </div>`
        : '';

    const html = `<div style="transform:translate(-50%,-50%);display:flex;flex-direction:column;align-items:center;cursor:pointer;">
                    <div class="relative flex items-center justify-center">
                      <div class="absolute -inset-3 rounded-full bg-blue-500/25 animate-ping pointer-events-none"></div>
                      <div class="relative w-5 h-5 rounded-full bg-blue-600 border-[3px] border-white shadow-xl flex items-center justify-center ring-2 ring-blue-500/60">
                        <div class="w-1.5 h-1.5 rounded-full bg-white"></div>
                      </div>
                    </div>
                    ${labelHtml}
                  </div>`;

    const marker = L.marker([userLocation.lat, userLocation.lng], {
      icon: L.divIcon({
        className: 'bg-transparent border-0',
        html,
        iconAnchor: [0, 0]
      }),
      zIndexOffset: 900
    }).addTo(layer);

    marker.on('click', (ev) => {
      L.DomEvent.stopPropagation(ev);
      if (onUserClickRef.current) {
        onUserClickRef.current();
      }
    });
  }, [userLocation.lat, userLocation.lng, userLocation.accuracy, internalZoom, variant, lang]);

  return (
    <div className={`relative min-h-[220px] bg-slate-100 ${className}`}>
      <div ref={containerRef} className="absolute inset-0 w-full h-full z-10" />
    </div>
  );
};
