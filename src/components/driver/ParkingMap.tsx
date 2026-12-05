// Source: Google Maps Platform Code Assist
import React, { useEffect, useRef, useState, useMemo } from 'react';
import {
  Map,
  useMap,
  AdvancedMarker,
  InfoWindow
} from '@vis.gl/react-google-maps';
import { ParkingLot, DestinationPoint, TripRoute, MultiRouteTrip, AlternativeRoute } from '../../types';
import { useParking } from '../../context/ParkingContext';
import {
  POPULAR_MAP_DESTINATIONS,
  calculateDistanceMeters
} from '../../data/landmarksData';
import { calculateTripRoute } from '../../utils/routeCalculator';
import {
  LeafletPhnomPenhMap,
  LeafletMapController
} from './LeafletPhnomPenhMap';
import {
  Layers,
  Map as MapIcon,
  Globe,
  Sun,
  Compass,
  Crosshair,
  Plus,
  Minus,
  Car,
  Bus,
  Zap,
  Landmark,
  Flame,
  Building2,
  Check,
  Camera,
  X,
  Navigation,
  Clock,
  Radio,
  ExternalLink,
  MapPin,
  ArrowRight,
  ChevronRight
} from 'lucide-react';

export type MapTypeOption = 'roadmap' | 'hybrid' | 'terrain';

export interface MapDetailsConfig {
  traffic: boolean;
  transit: boolean;
  evChargers: boolean;
  landmarks: boolean;
  heatmap: boolean;
  buildings: boolean;
}

interface ParkingMapProps {
  lots: ParkingLot[];
  selectedLot: ParkingLot | null;
  onSelectLot: (lot: ParkingLot | null) => void;
  navigatingLot?: ParkingLot | null;
  onOpenStreetView?: (lot: ParkingLot) => void;
  className?: string;
  isRouteComparisonOpen?: boolean;
}

const EV_STATIONS = [
  {
    name: 'Vattanac Capital EV Hub (120kW DC Fast)',
    power: '120kW CCS2',
    stalls: 6,
    lat: 11.57349,
    lng: 104.91878
  },
  {
    name: 'AEON Mall 1 BYD Fast Charging (60kW)',
    power: '60kW CCS2',
    stalls: 8,
    lat: 11.5480,
    lng: 104.9337
  },
  {
    name: 'AEON Mall Sen Sok Supercharger (120kW)',
    power: '120kW CCS2/Type 2',
    stalls: 10,
    lat: 11.60025,
    lng: 104.88536
  },
  // TODO: Verify exact TotalEnergies EV Station coordinates on Preah Norodom Blvd
  {
    name: 'TotalEnergies Norodom EV Station (50kW)',
    power: '50kW DC',
    stalls: 4,
    lat: 11.5512,
    lng: 104.9298
  }
];

// Helper Component: Google Maps Live Traffic Layer Controller (Lazy-loaded on click)
function GoogleLiveTrafficLayer({ visible = false }: { visible?: boolean }) {
  const map = useMap();
  const trafficLayerRef = useRef<google.maps.TrafficLayer | null>(null);

  useEffect(() => {
    if (!map) return;

    if (visible) {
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
  }, [map, visible]);

  return null;
}

// Helper Component: Google Maps Transit Layer Controller (Lazy-loaded on click)
function GoogleTransitLayer({ visible = false }: { visible?: boolean }) {
  const map = useMap();
  const transitLayerRef = useRef<google.maps.TransitLayer | null>(null);

  useEffect(() => {
    if (!map) return;

    if (visible) {
      if (!transitLayerRef.current) {
        transitLayerRef.current = new google.maps.TransitLayer();
      }
      transitLayerRef.current.setMap(map);
    } else {
      if (transitLayerRef.current) {
        transitLayerRef.current.setMap(null);
      }
    }

    return () => {
      if (transitLayerRef.current) {
        transitLayerRef.current.setMap(null);
      }
    };
  }, [map, visible]);

  return null;
}

// Helper Component: Google Maps User Location Accuracy Circle
function GoogleUserAccuracyCircle({
  center,
  radiusMeters = 120
}: {
  center: { lat: number; lng: number };
  radiusMeters?: number;
}) {
  const map = useMap();
  const circleRef = useRef<google.maps.Circle | null>(null);

  useEffect(() => {
    if (!map) return;
    const clampedRadius = Math.min(Math.max(radiusMeters || 120, 40), 500);

    if (!circleRef.current) {
      circleRef.current = new google.maps.Circle({
        map,
        center,
        radius: clampedRadius,
        strokeColor: '#2563EB',
        strokeOpacity: 0.45,
        strokeWeight: 1.5,
        fillColor: '#3B82F6',
        fillOpacity: 0.14,
        clickable: false,
        zIndex: 5
      });
    } else {
      circleRef.current.setCenter(center);
      circleRef.current.setRadius(clampedRadius);
      circleRef.current.setMap(map);
    }

    return () => {
      if (circleRef.current) {
        circleRef.current.setMap(null);
      }
    };
  }, [map, center.lat, center.lng, radiusMeters]);

  return null;
}

// Helper Component: Captures map instance and tracks zoom level dynamically for responsive marker scaling
function MapStateController({
  onMapReady,
  onZoomChange
}: {
  onMapReady: (map: google.maps.Map | null) => void;
  onZoomChange: (zoom: number) => void;
}) {
  const map = useMap();

  useEffect(() => {
    if (!map) return;
    onMapReady(map);
    const z = map.getZoom();
    if (typeof z === 'number') {
      onZoomChange(z);
    }

    const listener = map.addListener('zoom_changed', () => {
      const newZoom = map.getZoom();
      if (typeof newZoom === 'number') {
        onZoomChange(newZoom);
      }
    });

    return () => {
      onMapReady(null);
      google.maps.event.removeListener(listener);
    };
  }, [map, onMapReady, onZoomChange]);

  return null;
}

// Helper Component: Center map on user location or pan target
function MapPanController({ panPos }: { panPos: { lat: number; lng: number; zoom?: number } | null }) {
  const map = useMap();
  useEffect(() => {
    if (map && panPos) {
      map.panTo({ lat: panPos.lat, lng: panPos.lng });
      map.setZoom(panPos.zoom ?? 15);
    }
  }, [map, panPos]);
  return null;
}

// Helper Component: Real-time Route Polyline & Multi-Destination Guidance with 2-3 Alternative Routes
function LiveNavigationRoute({
  userPos,
  targetLot,
  tripRoute,
  multiRouteTrip,
  onSelectAlternativeIndex
}: {
  userPos: { lat: number; lng: number };
  targetLot: ParkingLot | null;
  tripRoute: TripRoute | null;
  multiRouteTrip: MultiRouteTrip | null;
  onSelectAlternativeIndex?: (idx: number) => void;
}) {
  const map = useMap();
  const polylineRefs = useRef<google.maps.Polyline[]>([]);

  useEffect(() => {
    if (!map) return;

    // Clear existing polylines
    polylineRefs.current.forEach((p) => p.setMap(null));
    polylineRefs.current = [];

    // 1. If multiRouteTrip exists with 2-3 alternative routes:
    if (multiRouteTrip && multiRouteTrip.routes && multiRouteTrip.routes.length > 0) {
      const bounds = new google.maps.LatLngBounds();
      bounds.extend(userPos);
      bounds.extend({ lat: multiRouteTrip.destination.lat, lng: multiRouteTrip.destination.lng });

      const hasSelection =
        multiRouteTrip.selectedRouteIndex !== null &&
        multiRouteTrip.selectedRouteIndex !== undefined &&
        multiRouteTrip.selectedRouteIndex >= 0 &&
        multiRouteTrip.selectedRouteIndex < multiRouteTrip.routes.length;

      // Draw routes: if no route is selected, all routes have neutral visible stroke (weight: 5, opacity: 0.75).
      // If a route IS selected, that route has prominent bold stroke (weight: 8, opacity: 0.98, zIndex: 60),
      // while other unselected routes are dimmed (weight: 4, opacity: 0.40, zIndex: 20).
      multiRouteTrip.routes.forEach((route: AlternativeRoute, idx: number) => {
        const isSelected = hasSelection && idx === multiRouteTrip.selectedRouteIndex;

        const strokeWeight = !hasSelection ? 5 : (isSelected ? 8 : 4);
        const strokeOpacity = !hasSelection ? 0.8 : (isSelected ? 0.98 : 0.4);
        const zIndex = isSelected ? 60 : 25;

        // Visual polyline (for straight-line estimates, render as clearly labeled dashed trajectory)
        const polyOptions: google.maps.PolylineOptions = {
          path: route.pathCoordinates,
          geodesic: true,
          strokeColor: route.color,
          strokeOpacity: route.isStraightLineEstimate ? 0.85 : strokeOpacity,
          strokeWeight,
          zIndex,
          map
        };

        if (route.isStraightLineEstimate) {
          polyOptions.strokeOpacity = 0;
          polyOptions.icons = [
            {
              icon: {
                path: 'M 0,-1 0,1',
                strokeOpacity: isSelected ? 1 : 0.6,
                strokeColor: route.color,
                scale: isSelected ? 4 : 3
              },
              offset: '0',
              repeat: '14px'
            }
          ];
        }

        const poly = new google.maps.Polyline(polyOptions);

        poly.addListener('click', () => {
          if (onSelectAlternativeIndex) onSelectAlternativeIndex(idx);
        });

        // Invisible wider hit-area polyline for easy clicking on mobile touch & mouse
        const hitPoly = new google.maps.Polyline({
          path: route.pathCoordinates,
          geodesic: true,
          strokeColor: '#000000',
          strokeOpacity: 0.001,
          strokeWeight: 24,
          zIndex: zIndex + 5,
          map
        });

        hitPoly.addListener('click', () => {
          if (onSelectAlternativeIndex) onSelectAlternativeIndex(idx);
        });

        route.pathCoordinates.forEach((pt: { lat: number; lng: number }) => bounds.extend(pt));
        polylineRefs.current.push(poly);
        polylineRefs.current.push(hitPoly);
      });

      map.fitBounds(bounds, 70);
      return;
    }

    // 2. If single tripRoute exists: render full multi-destination path
    if (tripRoute && tripRoute.pathCoordinates && tripRoute.pathCoordinates.length > 0) {
      const polyOptions: google.maps.PolylineOptions = {
        path: tripRoute.pathCoordinates,
        geodesic: true,
        strokeColor: '#0284C7',
        strokeOpacity: tripRoute.isStraightLineEstimate ? 0 : 0.95,
        strokeWeight: tripRoute.isStraightLineEstimate ? 4 : 6,
        zIndex: 40,
        map
      };
      if (tripRoute.isStraightLineEstimate) {
        polyOptions.icons = [
          {
            icon: {
              path: 'M 0,-1 0,1',
              strokeOpacity: 0.85,
              strokeColor: '#0284C7',
              scale: 4
            },
            offset: '0',
            repeat: '14px'
          }
        ];
      }
      const poly = new google.maps.Polyline(polyOptions);
      polylineRefs.current.push(poly);

      const bounds = new google.maps.LatLngBounds();
      tripRoute.pathCoordinates.forEach((p) => bounds.extend(p));

      // If next destination exists, render secondary leg
      if (tripRoute.nextDestination) {
        const nextLeg = [
          { lat: tripRoute.destination.lat, lng: tripRoute.destination.lng },
          { lat: tripRoute.nextDestination.lat, lng: tripRoute.nextDestination.lng }
        ];
        const nextPoly = new google.maps.Polyline({
          path: nextLeg,
          geodesic: true,
          strokeColor: '#D97706',
          strokeOpacity: 0.85,
          strokeWeight: 5,
          zIndex: 35,
          map
        });
        polylineRefs.current.push(nextPoly);
        nextLeg.forEach((p) => bounds.extend(p));
      }

      map.fitBounds(bounds, 70);
      return;
    }

    // 3. Fallback direct trajectory to target lot without synthetic coordinate offsets
    if (targetLot) {
      const path = [
        { lat: userPos.lat, lng: userPos.lng },
        { lat: targetLot.lat, lng: targetLot.lng }
      ];

      const poly = new google.maps.Polyline({
        path,
        geodesic: true,
        strokeColor: '#64748B',
        strokeOpacity: 0,
        icons: [
          {
            icon: {
              path: 'M 0,-1 0,1',
              strokeOpacity: 0.7,
              strokeColor: '#64748B',
              scale: 3
            },
            offset: '0',
            repeat: '14px'
          }
        ],
        strokeWeight: 4,
        zIndex: 30,
        map
      });
      polylineRefs.current.push(poly);

      const bounds = new google.maps.LatLngBounds();
      path.forEach((p) => bounds.extend(p));
      map.fitBounds(bounds, 60);
    }

    return () => {
      polylineRefs.current.forEach((p) => p.setMap(null));
      polylineRefs.current = [];
    };
  }, [map, targetLot, tripRoute, multiRouteTrip, userPos.lat, userPos.lng, onSelectAlternativeIndex]);

  return null;
}

export const ParkingMap: React.FC<ParkingMapProps> = ({
  lots,
  selectedLot,
  onSelectLot,
  navigatingLot,
  onOpenStreetView,
  className = 'h-full w-full',
  isRouteComparisonOpen = false
}) => {
  const {
    tripRoute,
    setTripRoute,
    multiRouteTrip,
    selectedAlternativeIndex,
    setSelectedAlternativeIndex,
    activeTripNavigation,
    mapPickingMode,
    setMapPickingMode,
    setIsRoutePlannerOpen,
    userLocation,
    setUserLocation,
    detectCurrentLocationAuto,
    isLocatingUser,
    isLiveTracking,
    setIsLiveTracking,
    setIsLocationModalOpen,
    t,
    lang,
    currency,
    startNavigationToLot
  } = useParking();

  const [panPos, setPanPos] = useState<{ lat: number; lng: number; zoom?: number } | null>(null);
  const [currentZoom, setCurrentZoom] = useState<number>(13);
  const [mapInstance, setMapInstance] = useState<google.maps.Map | LeafletMapController | null>(null);
  const [isUserLocationInfoOpen, setIsUserLocationInfoOpen] = useState<boolean>(false);
  const [mapsAuthFailed, setMapsAuthFailed] = useState<boolean>(
    Boolean((window as any).__gmpMapsFailed)
  );
  const [isOsmNoticeDismissed, setIsOsmNoticeDismissed] = useState<boolean>(false);

  useEffect(() => {
    const handleMapsFailure = () => setMapsAuthFailed(true);
    window.addEventListener('gmp-quota-exceeded', handleMapsFailure);
    return () => window.removeEventListener('gmp-quota-exceeded', handleMapsFailure);
  }, []);

  // When map opens, ensure no lingering purple destination route is shown unless actively navigating
  useEffect(() => {
    if (!activeTripNavigation) {
      setTripRoute(null);
    }
  }, [activeTripNavigation, setTripRoute]);

  // Auto-center map to user's real GPS when location becomes auto-detected
  useEffect(() => {
    if (userLocation.isAutoDetected) {
      if (userLocation.isOutsidePhnomPenhFallback) {
        setPanPos({ lat: userLocation.lat, lng: userLocation.lng, zoom: 13 });
        setLocationToast(
          lang === 'kh'
            ? (userLocation.fallbackNoticeKh || 'ទីតាំង GPS ស្ថិតនៅក្រៅភ្នំពេញ។ បានកំណត់ទៅមជ្ឈមណ្ឌលរាជធានីភ្នំពេញ។')
            : (userLocation.fallbackNotice || 'Your detected GPS location is outside Phnom Penh. Centered on Phnom Penh City Center.')
        );
        const timer = setTimeout(() => setLocationToast(null), 6000);
        return () => clearTimeout(timer);
      } else {
        setPanPos({ lat: userLocation.lat, lng: userLocation.lng, zoom: 15 });
      }
    }
  }, [
    userLocation.isAutoDetected,
    userLocation.isOutsidePhnomPenhFallback,
    userLocation.fallbackNotice,
    userLocation.fallbackNoticeKh,
    userLocation.lat,
    userLocation.lng,
    lang
  ]);

  // Follow user location smoothly when live tracking is active
  useEffect(() => {
    if (isLiveTracking && mapInstance) {
      mapInstance.panTo({ lat: userLocation.lat, lng: userLocation.lng });
    }
  }, [isLiveTracking, userLocation.lat, userLocation.lng, mapInstance]);

  // Center map on selected parking lot without unnecessary zoom changes
  useEffect(() => {
    if (selectedLot) {
      setPanPos({ lat: selectedLot.lat, lng: selectedLot.lng, zoom: 15 });
    }
  }, [selectedLot]);

  // Calculate nearest parking facility from real user location
  const nearestLot = useMemo(() => {
    if (!lots || lots.length === 0) return null;
    let closest = lots[0];
    let minDistance = calculateDistanceMeters(userLocation.lat, userLocation.lng, lots[0].lat, lots[0].lng);
    for (let i = 1; i < lots.length; i++) {
      const d = calculateDistanceMeters(userLocation.lat, userLocation.lng, lots[i].lat, lots[i].lng);
      if (d < minDistance) {
        minDistance = d;
        closest = lots[i];
      }
    }
    return { lot: closest, distanceMeters: minDistance };
  }, [lots, userLocation.lat, userLocation.lng]);

  const [mapType, setMapType] = useState<MapTypeOption>('roadmap');
  const [isLayersMenuOpen, setIsLayersMenuOpen] = useState<boolean>(false);
  const [activeInfoWindowLot, setActiveInfoWindowLot] = useState<ParkingLot | null>(null);
  const [activeSelectedLandmark, setActiveSelectedLandmark] = useState<DestinationPoint | null>(null);
  const [locationToast, setLocationToast] = useState<string | null>(null);

  // Default: Layers do NOT auto-load on initial view until the user explicitly clicks to enable them
  const [mapDetails, setMapDetails] = useState<MapDetailsConfig>({
    traffic: false,
    transit: false,
    evChargers: false,
    landmarks: false,
    heatmap: false,
    buildings: false
  });

  const activeLayersCount = Object.values(mapDetails).filter(Boolean).length;

  const handleCoordinatePickOrClear = (lat?: number, lng?: number) => {
    if (isLayersMenuOpen) {
      setIsLayersMenuOpen(false);
    }
    if (mapPickingMode) {
      if (typeof lat !== 'number' || typeof lng !== 'number') return;

      if (mapPickingMode === 'user_location') {
        const newLoc = {
          lat: Number(lat.toFixed(6)),
          lng: Number(lng.toFixed(6)),
          isAutoDetected: false,
          name: `Map Location (${lat.toFixed(4)}, ${lng.toFixed(4)})`,
          nameKh: `ទីតាំងលើផែនទី (${lat.toFixed(4)}, ${lng.toFixed(4)})`
        };
        setUserLocation(newLoc);
        setPanPos({ lat: newLoc.lat, lng: newLoc.lng });
        setMapPickingMode(null);
        return;
      }

      const customPoint: DestinationPoint = {
        id: `map-pt-${Date.now()}`,
        name: `${mapPickingMode === 'origin' ? 'Origin' : 'Destination'} (${lat.toFixed(4)}, ${lng.toFixed(4)})`,
        lat,
        lng,
        type: 'custom_map_point',
        address: 'Custom point selected on map',
        emoji: '📍'
      };

      if (mapPickingMode === 'origin') {
        const destPoint = tripRoute?.destination || POPULAR_MAP_DESTINATIONS[0];
        calculateTripRoute(customPoint, destPoint, tripRoute?.travelMode || 'DRIVING', null).then(setTripRoute);
      } else if (mapPickingMode === 'destination') {
        // Removing previous destination, setting new custom destination
        const originPoint = tripRoute?.origin || {
          id: 'user-pos',
          name: userLocation.isAutoDetected ? 'Your Live GPS Location' : 'Current Location',
          lat: userLocation.lat,
          lng: userLocation.lng,
          type: 'current_location',
          emoji: '📍'
        };
        calculateTripRoute(originPoint, customPoint, tripRoute?.travelMode || 'DRIVING', null).then(setTripRoute);
      } else if (mapPickingMode === 'nextDestination') {
        if (tripRoute) {
          calculateTripRoute(tripRoute.origin, tripRoute.destination, tripRoute.travelMode, customPoint).then(setTripRoute);
        }
      }

      setMapPickingMode(null);
      setIsRoutePlannerOpen(true);
      return;
    }

    // When clicking anywhere in Map: remove blue line, clear selection, close info windows and trip route!
    if (onSelectLot) {
      onSelectLot(null);
    }
    setActiveInfoWindowLot(null);
    setActiveSelectedLandmark(null);
    setIsUserLocationInfoOpen(false);
    setTripRoute(null);
  };

  const handleMapClick = (e: any) => {
    const latLng = e.detail?.latLng;
    handleCoordinatePickOrClear(latLng?.lat, latLng?.lng);
  };

  const handleSetLandmarkAsOrigin = (lm: DestinationPoint) => {
    const destPoint = tripRoute?.destination || POPULAR_MAP_DESTINATIONS[1];
    calculateTripRoute(lm, destPoint, tripRoute?.travelMode || 'DRIVING', null).then(setTripRoute);
    setIsRoutePlannerOpen(true);
  };

  const handleSetLandmarkAsDestination = (lm: DestinationPoint) => {
    // When clicking another destination: remove previous destination and extra stops
    const originPoint = tripRoute?.origin || {
      id: 'user-pos',
      name: userLocation.isAutoDetected ? 'Your Live GPS Location' : 'Current Location',
      lat: userLocation.lat,
      lng: userLocation.lng,
      type: 'current_location',
      emoji: '📍'
    };
    calculateTripRoute(originPoint, lm, tripRoute?.travelMode || 'DRIVING', null).then(setTripRoute);
    setIsRoutePlannerOpen(true);
  };

  const rawMapsKey = (import.meta.env.VITE_GOOGLE_MAPS_API_KEY as string | undefined)?.trim() || '';
  const configuredMapsKey =
    rawMapsKey &&
    rawMapsKey !== 'your_key_here' &&
    rawMapsKey !== 'your_google_maps_api_key_here'
      ? rawMapsKey
      : '';
  const hasMapsKey = Boolean(configuredMapsKey) && !mapsAuthFailed;

  return (
    <div className={`relative ${className} select-none overflow-hidden h-full w-full`}>
      {hasMapsKey ? (
      <Map
        defaultCenter={{ lat: 11.5564, lng: 104.9282 }}
        defaultZoom={13}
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
        mapTypeId={mapType}
        internalUsageAttributionIds={["gmp_mcp_codeassist_v1_aistudio"]}
        disableDefaultUI={true}
        gestureHandling="greedy"
        onClick={handleMapClick}
        onZoomChanged={(e: any) => {
          if (typeof e.detail?.zoom === 'number') {
            setCurrentZoom(e.detail.zoom);
          }
        }}
        className="w-full h-full"
      >
        {/* Map State Controller: dynamic zoom tracking and instance reference */}
        <MapStateController
          onMapReady={setMapInstance}
          onZoomChange={setCurrentZoom}
        />

        {/* Map Camera Pan Controller */}
        <MapPanController panPos={panPos} />

        {/* Google Maps Official Live Traffic Layer */}
        <GoogleLiveTrafficLayer visible={mapDetails.traffic} />

        {/* Google Maps Public Transit Layer */}
        <GoogleTransitLayer visible={mapDetails.transit} />

        {/* Blue User Location Accuracy Circle */}
        <GoogleUserAccuracyCircle
          center={{ lat: userLocation.lat, lng: userLocation.lng }}
          radiusMeters={userLocation.accuracy}
        />

        {/* Live Navigation Route Polyline with 2-3 Alternative Routes */}
        <LiveNavigationRoute
          userPos={{ lat: userLocation.lat, lng: userLocation.lng }}
          targetLot={navigatingLot || null}
          tripRoute={tripRoute}
          multiRouteTrip={multiRouteTrip}
          onSelectAlternativeIndex={setSelectedAlternativeIndex}
        />

        {/* Destination-to-Destination Route Markers (Point A, Point B, Point C) - Scaled by Zoom */}
        {tripRoute && (
          <>
            {/* Origin Marker [A] */}
            <AdvancedMarker
              position={{ lat: tripRoute.origin.lat, lng: tripRoute.origin.lng }}
              title={`Start (Point A): ${tripRoute.origin.name}`}
              zIndex={80}
            >
              <div className="relative flex flex-col items-center group cursor-pointer animate-bounce-subtle z-40">
                {currentZoom >= 14 ? (
                  <div className="px-2.5 py-1 rounded-2xl bg-emerald-600 text-white font-extrabold text-xs shadow-xl border-2 border-white flex items-center gap-1.5 ring-2 ring-emerald-300/40">
                    <span className="w-4 h-4 rounded-full bg-white text-emerald-700 flex items-center justify-center font-mono font-black text-[10px]">
                      A
                    </span>
                    <span className="truncate max-w-[100px] text-[11px]">{tripRoute.origin.name}</span>
                  </div>
                ) : (
                  <div className="w-7 h-7 rounded-full bg-emerald-600 text-white font-mono font-black text-xs flex items-center justify-center shadow-lg border-2 border-white ring-2 ring-emerald-300/40">
                    A
                  </div>
                )}
                <div className="w-2.5 h-2.5 bg-emerald-600 rotate-45 -mt-1 border-r border-b border-white"></div>
              </div>
            </AdvancedMarker>

            {/* Destination Marker [B] */}
            <AdvancedMarker
              position={{ lat: tripRoute.destination.lat, lng: tripRoute.destination.lng }}
              title={`Destination (Point B): ${tripRoute.destination.name}`}
              zIndex={80}
            >
              <div className="relative flex flex-col items-center group cursor-pointer animate-bounce-subtle z-40">
                {currentZoom >= 14 ? (
                  <div className="px-2.5 py-1 rounded-2xl bg-rose-600 text-white font-extrabold text-xs shadow-xl border-2 border-white flex items-center gap-1.5 ring-2 ring-rose-300/40">
                    <span className="w-4 h-4 rounded-full bg-white text-rose-700 flex items-center justify-center font-mono font-black text-[10px]">
                      B
                    </span>
                    <span className="truncate max-w-[100px] text-[11px]">{tripRoute.destination.name}</span>
                  </div>
                ) : (
                  <div className="w-7 h-7 rounded-full bg-rose-600 text-white font-mono font-black text-xs flex items-center justify-center shadow-lg border-2 border-white ring-2 ring-rose-300/40">
                    B
                  </div>
                )}
                <div className="w-2.5 h-2.5 bg-rose-600 rotate-45 -mt-1 border-r border-b border-white"></div>
              </div>
            </AdvancedMarker>

            {/* Next Stop Marker [C] (if present) */}
            {tripRoute.nextDestination && (
              <AdvancedMarker
                position={{ lat: tripRoute.nextDestination.lat, lng: tripRoute.nextDestination.lng }}
                title={`Next Stop (Point C): ${tripRoute.nextDestination.name}`}
                zIndex={80}
              >
                <div className="relative flex flex-col items-center group cursor-pointer animate-bounce-subtle z-40">
                  {currentZoom >= 14 ? (
                    <div className="px-2.5 py-1 rounded-2xl bg-amber-500 text-white font-extrabold text-xs shadow-xl border-2 border-white flex items-center gap-1.5 ring-2 ring-amber-300/40">
                      <span className="w-4 h-4 rounded-full bg-white text-amber-700 flex items-center justify-center font-mono font-black text-[10px]">
                        C
                      </span>
                      <span className="truncate max-w-[100px] text-[11px]">{tripRoute.nextDestination.name}</span>
                    </div>
                  ) : (
                    <div className="w-7 h-7 rounded-full bg-amber-500 text-white font-mono font-black text-xs flex items-center justify-center shadow-lg border-2 border-white ring-2 ring-amber-300/40">
                      C
                    </div>
                  )}
                  <div className="w-2.5 h-2.5 bg-amber-500 rotate-45 -mt-1 border-r border-b border-white"></div>
                </div>
              </AdvancedMarker>
            )}
          </>
        )}

        {/* Parking Lot Markers: Only the selected parking marker remains visible when a lot is selected; all markers restore when browsing */}
        {(selectedLot ? lots.filter((l) => l.id === selectedLot.id) : lots).map((lot) => {
          const isFull = lot.availableSpaces <= 0;
          const isLimited = lot.availableSpaces > 0 && lot.availableSpaces < lot.totalSpaces * 0.25;
          const isFreeLot = lot.isFreeParking || lot.hourlyRate === 0;
          const isSelected = selectedLot?.id === lot.id;

          // Semantic status colors: Green = Available, Orange = Reserved/Limited, Red = Occupied/Full
          const bgColor = isFull ? '#DC2626' : isLimited ? '#F97316' : '#16A34A';
          const badgeText = isFull
            ? (lang === 'kh' ? 'ពេញ (0)' : 'Full (0)')
            : isFreeLot
            ? `FREE · ${lot.availableSpaces}`
            : `${lot.availableSpaces} Free`;
          const compactLabel = isFull
            ? '0 Free'
            : isFreeLot
            ? `FREE · ${lot.availableSpaces}`
            : `${lot.availableSpaces} Free`;

          // Responsive zoom scaling tiers
          const isCloseUpZoom = currentZoom >= 14.5;
          const isMidZoom = currentZoom >= 13 && currentZoom < 14.5;

          return (
            <AdvancedMarker
              key={lot.id}
              position={{ lat: lot.lat, lng: lot.lng }}
              onClick={() => {
                setActiveSelectedLandmark(null);
                setTripRoute(null);
                onSelectLot(lot);
              }}
              title={`${lot.name} (${badgeText})`}
              zIndex={isSelected ? 100 : isCloseUpZoom ? 30 : 20}
            >
              <div
                className={`relative flex flex-col items-center group cursor-pointer transition-transform duration-200 ${
                  isSelected
                    ? 'scale-125 z-50'
                    : isCloseUpZoom
                    ? 'hover:scale-115 z-30'
                    : 'hover:scale-120 z-20'
                }`}
              >
                {/* 1. Selected Lot: Always prominent full badge */}
                {isSelected ? (
                  <>
                    <div
                      className="px-3 py-1.5 rounded-2xl text-xs font-black text-white shadow-2xl flex items-center gap-1.5 border-2 border-white ring-4 ring-sky-400/70 shadow-slate-950/40"
                      style={{ backgroundColor: bgColor }}
                    >
                      <div className="w-5 h-5 rounded-lg bg-white/20 flex items-center justify-center font-mono font-black text-xs">
                        P
                      </div>
                      <span className="tabular-nums tracking-tight whitespace-nowrap">{badgeText}</span>
                      <span className="w-2 h-2 rounded-full bg-white animate-pulse"></span>
                    </div>
                    <div
                      className="w-3.5 h-3.5 rotate-45 -mt-1.5 shadow-md border-r border-b border-white"
                      style={{ backgroundColor: bgColor }}
                    ></div>
                  </>
                ) : isCloseUpZoom ? (
                  /* 2. Zoom >= 14.5: Badge with available Free bays */
                  <>
                    <div
                      className="px-2.5 py-1 rounded-2xl text-[11px] font-black text-white shadow-xl flex items-center gap-1.5 border-2 border-white"
                      style={{ backgroundColor: bgColor }}
                    >
                      <div className="w-4 h-4 rounded bg-white/20 flex items-center justify-center font-mono font-black text-[10px]">
                        P
                      </div>
                      <span className="tabular-nums tracking-tight whitespace-nowrap">{badgeText}</span>
                    </div>
                    <div
                      className="w-3 h-3 rotate-45 -mt-1.5 shadow border-r border-b border-white"
                      style={{ backgroundColor: bgColor }}
                    ></div>
                  </>
                ) : isMidZoom ? (
                  /* 3. Zoom 13 - 14.49: Compact Free badge */
                  <>
                    <div
                      className="px-2 py-0.5 rounded-xl text-[10px] font-black text-white shadow-md flex items-center gap-1 border-2 border-white"
                      style={{ backgroundColor: bgColor }}
                    >
                      <span className="font-mono text-[9px] opacity-90">P</span>
                      <span className="tabular-nums tracking-tight whitespace-nowrap">
                        {compactLabel}
                      </span>
                    </div>
                    <div
                      className="w-2.5 h-2.5 rotate-45 -mt-1 shadow-sm border-r border-b border-white"
                      style={{ backgroundColor: bgColor }}
                    ></div>
                    {/* Hover tooltip for quick glance */}
                    <div className="absolute -top-7 px-2 py-0.5 rounded-lg bg-slate-900/90 text-white text-[10px] font-bold opacity-0 group-hover:opacity-100 transition whitespace-nowrap pointer-events-none shadow-md z-50">
                      {lot.name.split(' ')[0]} · {badgeText}
                    </div>
                  </>
                ) : (
                  /* 4. Zoom < 13: Compact Free pill */
                  <>
                    <div
                      className="px-1.5 py-0.5 rounded-full text-white shadow-md flex items-center justify-center border-2 border-white"
                      style={{ backgroundColor: bgColor }}
                    >
                      <span className="font-black text-[9px] whitespace-nowrap">{compactLabel}</span>
                    </div>
                    <div
                      className="w-2 h-2 rotate-45 -mt-0.5 border-r border-b border-white"
                      style={{ backgroundColor: bgColor }}
                    ></div>
                    {/* Hover tooltip */}
                    <div className="absolute -top-7 px-2 py-0.5 rounded-lg bg-slate-900/90 text-white text-[10px] font-bold opacity-0 group-hover:opacity-100 transition whitespace-nowrap pointer-events-none shadow-md z-50">
                      {lot.name} · {badgeText}
                    </div>
                  </>
                )}
              </div>
            </AdvancedMarker>
          );
        })}

        {/* InfoWindow for Selected Lot */}
        {activeInfoWindowLot && (
          <InfoWindow
            position={{ lat: activeInfoWindowLot.lat, lng: activeInfoWindowLot.lng }}
            onCloseClick={() => setActiveInfoWindowLot(null)}
            pixelOffset={[0, -42]}
          >
            <div className="p-1 max-w-[240px] text-slate-900 font-sans">
              <img
                src={activeInfoWindowLot.imageUrl}
                alt={activeInfoWindowLot.name}
                referrerPolicy="no-referrer"
                className="w-full h-28 object-cover rounded-xl mb-2"
                onError={(e) => {
                  (e.target as HTMLImageElement).src =
                    '/assets/images/modern_parking_facility_1793253326759.jpg';
                }}
              />
              <h4 className="font-extrabold text-sm text-slate-900 leading-snug">
                {lang === 'kh' && activeInfoWindowLot.nameKh ? activeInfoWindowLot.nameKh : activeInfoWindowLot.name}
              </h4>
              <p className="text-[11px] text-slate-500 line-clamp-1 mb-2">
                {lang === 'kh' && activeInfoWindowLot.addressKh ? activeInfoWindowLot.addressKh : activeInfoWindowLot.address}
              </p>

              <div className="flex items-center justify-between text-xs bg-slate-50 p-2 rounded-xl mb-2.5 border border-slate-100">
                <span className={`font-extrabold ${activeInfoWindowLot.availableSpaces <= 0 ? 'text-red-600' : 'text-green-700'}`}>
                  {activeInfoWindowLot.availableSpaces} {lang === 'kh' ? 'កន្លែងទំនេរ' : 'Free Bays'}
                </span>
                <span className="font-mono text-slate-800 font-black">
                  {activeInfoWindowLot.isFreeParking || activeInfoWindowLot.hourlyRate === 0
                    ? (lang === 'kh' ? 'ឥតគិតថ្លៃ (FREE)' : 'FREE ($0.00)')
                    : currency === 'KHR'
                    ? `${Math.round(activeInfoWindowLot.hourlyRate * 4000).toLocaleString()} ៛/ម៉ោង`
                    : `$${activeInfoWindowLot.hourlyRate}/hr`}
                </span>
              </div>

              {/* Direct Get Directions Button */}
              <button
                type="button"
                onClick={() => {
                  startNavigationToLot(activeInfoWindowLot);
                  setActiveInfoWindowLot(null);
                }}
                className="w-full py-2 px-2 bg-[#0F2A4A] hover:bg-[#173A63] text-white text-xs font-bold rounded-xl transition cursor-pointer flex items-center justify-center gap-1.5 shadow-xs mb-2"
              >
                <Navigation className="w-3.5 h-3.5 text-sky-300" />
                <span>{t.directionsBtn || (lang === 'kh' ? 'ទិសដៅបើកបរ' : 'Get Directions')}</span>
              </button>

              <div className="flex items-center gap-2">
                <button
                  onClick={() => {
                    onSelectLot(activeInfoWindowLot);
                    setActiveInfoWindowLot(null);
                  }}
                  className="flex-1 py-1.5 px-2 bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-bold rounded-xl transition cursor-pointer"
                >
                  {t.detailsBtn || (lang === 'kh' ? 'ព័ត៌មានលម្អិត' : 'View Details')}
                </button>
                {onOpenStreetView && (
                  <button
                    onClick={() => {
                      onOpenStreetView(activeInfoWindowLot);
                      setActiveInfoWindowLot(null);
                    }}
                    className="py-1.5 px-2.5 bg-amber-100 hover:bg-amber-200 text-amber-900 rounded-xl text-xs font-black cursor-pointer"
                    title="360° Gate Inspector"
                  >
                    360°
                  </button>
                )}
              </div>
            </div>
          </InfoWindow>
        )}

        {/* EV Charger Markers - Responsive Zoom Scaling */}
        {mapDetails.evChargers &&
          EV_STATIONS.map((ev, i) => (
            <AdvancedMarker
              key={`ev-${i}`}
              position={{ lat: ev.lat, lng: ev.lng }}
              title={ev.name}
              zIndex={25}
            >
              {currentZoom >= 14 ? (
                <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-2xl bg-emerald-600 text-white shadow-xl border-2 border-white group hover:scale-110 transition">
                  <span className="text-sm">⚡</span>
                  <span className="text-[11px] font-black uppercase tracking-wider">EV Fast</span>
                </div>
              ) : (
                <div className="w-7 h-7 rounded-full bg-emerald-600 text-white shadow-lg border-2 border-white flex items-center justify-center text-xs group hover:scale-115 transition" title={ev.name}>
                  ⚡
                </div>
              )}
            </AdvancedMarker>
          ))}

        {/* Landmark Markers - Responsive Zoom Scaling to Prevent Overlapping Labels */}
        {mapDetails.landmarks &&
          POPULAR_MAP_DESTINATIONS.map((lm) => (
            <AdvancedMarker
              key={lm.id}
              position={{ lat: lm.lat, lng: lm.lng }}
              title={lm.name}
              zIndex={24}
              onClick={() => {
                setActiveInfoWindowLot(null);
                setActiveSelectedLandmark(lm);
              }}
            >
              {currentZoom >= 15 ? (
                <div className="px-2.5 py-1.5 rounded-2xl bg-white/95 backdrop-blur-md text-slate-800 text-xs font-extrabold border-2 border-slate-300 shadow-xl flex items-center gap-1.5 whitespace-nowrap hover:scale-110 transition cursor-pointer">
                  <span className="text-sm">{lm.emoji}</span>
                  <span className="truncate max-w-[120px]">{lm.name}</span>
                </div>
              ) : currentZoom >= 13.5 ? (
                <div className="px-2 py-1 rounded-xl bg-white/95 backdrop-blur-md text-slate-800 text-[10px] font-black border border-slate-300 shadow-md flex items-center gap-1 whitespace-nowrap hover:scale-110 transition cursor-pointer">
                  <span className="text-xs">{lm.emoji}</span>
                  <span className="truncate max-w-[65px]">{lm.name.split(' ')[0]}</span>
                </div>
              ) : (
                <div className="w-7 h-7 rounded-full bg-white/95 backdrop-blur-md border border-slate-300 shadow-md flex items-center justify-center text-xs hover:scale-120 transition cursor-pointer" title={lm.name}>
                  <span>{lm.emoji}</span>
                </div>
              )}
            </AdvancedMarker>
          ))}

        {/* InfoWindow for Clicked Landmark */}
        {activeSelectedLandmark && (
          <InfoWindow
            position={{ lat: activeSelectedLandmark.lat, lng: activeSelectedLandmark.lng }}
            onCloseClick={() => setActiveSelectedLandmark(null)}
            pixelOffset={[0, -32]}
          >
            <div className="p-1 max-w-[220px] text-slate-900 font-sans">
              <div className="flex items-center gap-1.5 mb-1">
                <span className="text-xl">{activeSelectedLandmark.emoji}</span>
                <h4 className="font-extrabold text-xs text-slate-900 leading-snug">
                  {lang === 'kh' && activeSelectedLandmark.nameKh
                    ? activeSelectedLandmark.nameKh
                    : activeSelectedLandmark.name}
                </h4>
              </div>
              <p className="text-[10px] text-slate-500 mb-2">{activeSelectedLandmark.address}</p>
              
              <div className="flex flex-col gap-1.5">
                <button
                  type="button"
                  onClick={() => {
                    handleSetLandmarkAsOrigin(activeSelectedLandmark);
                    setActiveSelectedLandmark(null);
                  }}
                  className="py-1 px-2 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-[11px] flex items-center justify-center gap-1 cursor-pointer"
                >
                  <MapPin className="w-3 h-3" />
                  <span>Set as Start Point (A)</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    handleSetLandmarkAsDestination(activeSelectedLandmark);
                    setActiveSelectedLandmark(null);
                  }}
                  className="py-1 px-2 rounded-lg bg-rose-600 hover:bg-rose-700 text-white font-bold text-[11px] flex items-center justify-center gap-1 cursor-pointer"
                >
                  <Navigation className="w-3 h-3" />
                  <span>Set as Destination (B)</span>
                </button>
              </div>
            </div>
          </InfoWindow>
        )}

        {/* Real User Current Location Marker (Live GPS / Network Geolocation) */}
        <AdvancedMarker
          position={{ lat: userLocation.lat, lng: userLocation.lng }}
          title={userLocation.name || 'Your Current Location'}
          zIndex={95}
          onClick={() => {
            setActiveInfoWindowLot(null);
            setActiveSelectedLandmark(null);
            setIsUserLocationInfoOpen(true);
          }}
        >
          <div className="relative flex flex-col items-center group cursor-pointer transition-transform duration-150 hover:scale-115">
            {/* Soft Accuracy Radar Ripple */}
            <div className="absolute -inset-4 rounded-full bg-blue-500/20 animate-ping pointer-events-none" />
            <div className="absolute -inset-2.5 rounded-full bg-blue-400/30 animate-pulse pointer-events-none" />

            {/* Concentric Vibrant Blue User Location Dot */}
            <div className="relative w-6 h-6 rounded-full bg-blue-600 border-[3px] border-white shadow-xl flex items-center justify-center ring-2 ring-blue-500/60">
              <div className="w-2 h-2 rounded-full bg-white shadow-xs" />
            </div>

            {/* Contextual "You Are Here" Label */}
            {currentZoom >= 12 && (
              <div className="mt-1 px-2 py-0.5 rounded-full bg-slate-900/90 backdrop-blur-xs text-white text-[10px] font-bold shadow-lg border border-white/30 flex items-center gap-1.5 whitespace-nowrap">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse shrink-0" />
                <span>{lang === 'kh' ? 'ទីតាំងរបស់អ្នក' : 'You are here'}</span>
              </div>
            )}
          </div>
        </AdvancedMarker>

        {/* User Location Detail InfoWindow on Tap */}
        {isUserLocationInfoOpen && (
          <InfoWindow
            position={{ lat: userLocation.lat, lng: userLocation.lng }}
            onCloseClick={() => setIsUserLocationInfoOpen(false)}
            pixelOffset={[0, -28]}
          >
            <div className="p-1 max-w-[240px] text-slate-900 font-sans">
              <div className="flex items-center gap-1.5 mb-1.5">
                <div className="w-6 h-6 rounded-full bg-blue-600 flex items-center justify-center text-white text-xs shrink-0 shadow-xs">
                  <Crosshair className="w-3.5 h-3.5" />
                </div>
                <div className="min-w-0">
                  <h4 className="font-extrabold text-xs text-slate-900 leading-snug">
                    {lang === 'kh' ? 'ទីតាំងជាក់ស្តែងរបស់អ្នក' : 'Your Current Location'}
                  </h4>
                  <span className="inline-block text-[9px] font-black uppercase tracking-wider px-1.5 py-0.2 rounded-full bg-blue-50 text-blue-700 border border-blue-200">
                    {userLocation.detectionMethod === 'gps' ? '🛰️ Live GPS' : '🌐 Network IP'}
                  </span>
                </div>
              </div>

              <p className="text-[11px] text-slate-700 font-medium line-clamp-2 my-1 leading-snug">
                {userLocation.name || `${userLocation.lat.toFixed(5)}, ${userLocation.lng.toFixed(5)}`}
              </p>

              <div className="text-[10px] text-slate-500 font-mono flex items-center justify-between mb-2">
                <span>{userLocation.lat.toFixed(4)}°, {userLocation.lng.toFixed(4)}°</span>
                {userLocation.accuracy && (
                  <span className="text-slate-600 font-sans font-semibold">±{userLocation.accuracy}m</span>
                )}
              </div>

              <div className="flex flex-col gap-1.5 pt-1.5 border-t border-slate-100">
                {nearestLot && (
                  <button
                    type="button"
                    onClick={() => {
                      setIsUserLocationInfoOpen(false);
                      onSelectLot(nearestLot.lot);
                    }}
                    className="w-full py-1.5 px-2 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-[11px] flex items-center justify-between cursor-pointer shadow-xs transition"
                  >
                    <span className="flex items-center gap-1">
                      <Car className="w-3 h-3" />
                      <span>Nearest Parking</span>
                    </span>
                    <span className="font-mono text-[10px] bg-white/20 px-1.5 py-0.5 rounded">
                      {nearestLot.distanceMeters >= 1000
                        ? `${(nearestLot.distanceMeters / 1000).toFixed(1)} km`
                        : `${Math.round(nearestLot.distanceMeters)} m`}
                    </span>
                  </button>
                )}

                <button
                  type="button"
                  onClick={() => {
                    detectCurrentLocationAuto((loc) => {
                      if (mapInstance) {
                        mapInstance.panTo({ lat: loc.lat, lng: loc.lng });
                        mapInstance.setZoom(loc.isOutsidePhnomPenhFallback ? 13 : 16);
                      }
                      setLocationToast(
                        loc.isOutsidePhnomPenhFallback
                          ? (lang === 'kh'
                              ? (loc.fallbackNoticeKh || 'ទីតាំង GPS ស្ថិតនៅក្រៅភ្នំពេញ។ បានកំណត់ទៅមជ្ឈមណ្ឌលរាជធានីភ្នំពេញ។')
                              : (loc.fallbackNotice || 'GPS is outside Phnom Penh. Centered on Phnom Penh City Center.'))
                          : `📍 Located: ${loc.name || `${loc.lat.toFixed(4)}, ${loc.lng.toFixed(4)}`}`
                      );
                      setTimeout(() => setLocationToast(null), loc.isOutsidePhnomPenhFallback ? 6000 : 4000);
                    });
                  }}
                  className="w-full py-1 px-2 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-[10px] flex items-center justify-center gap-1 cursor-pointer transition"
                >
                  <Crosshair className="w-3 h-3 text-blue-600" />
                  <span>Update GPS Position</span>
                </button>
              </div>
            </div>
          </InfoWindow>
        )}
      </Map>
      ) : (
        <LeafletPhnomPenhMap
          lots={lots}
          selectedLot={selectedLot}
          onSelectLot={(lot) => {
            setActiveSelectedLandmark(null);
            setIsUserLocationInfoOpen(false);
            setTripRoute(null);
            onSelectLot(lot);
          }}
          userLocation={userLocation}
          center={panPos ? { lat: panPos.lat, lng: panPos.lng } : null}
          zoom={panPos?.zoom}
          onZoomChange={setCurrentZoom}
          onMapReady={setMapInstance}
          mapType={mapType}
          navigatingLot={navigatingLot || null}
          tripRoute={tripRoute}
          multiRouteTrip={multiRouteTrip}
          onSelectAlternativeIndex={setSelectedAlternativeIndex}
          landmarks={POPULAR_MAP_DESTINATIONS}
          showLandmarks={mapDetails.landmarks}
          onSelectLandmark={(lm) => {
            setActiveInfoWindowLot(null);
            setIsUserLocationInfoOpen(false);
            setActiveSelectedLandmark(lm);
          }}
          evStations={EV_STATIONS}
          showEvStations={mapDetails.evChargers}
          onUserLocationClick={() => {
            setActiveInfoWindowLot(null);
            setActiveSelectedLandmark(null);
            setIsUserLocationInfoOpen((prev) => !prev);
          }}
          onMapClick={(lat, lng) => handleCoordinatePickOrClear(lat, lng)}
          variant="full"
          hideUnselectedOnSelect={true}
          lang={lang}
          className="w-full h-full"
        />
      )}

      {/* Friendly OpenStreetMap Fallback Notice when Google Maps API Key is Missing or Blocked */}
      {!hasMapsKey && !isOsmNoticeDismissed && (
        <div className="absolute bottom-[78px] left-3 sm:bottom-8 sm:left-4 z-20 max-w-xs sm:max-w-sm bg-white/95 backdrop-blur-md border border-slate-200 shadow-lg rounded-2xl px-3 py-2 text-[11px] text-slate-700 flex items-start gap-2">
          <MapIcon className="w-4 h-4 text-[#0D6B4E] shrink-0 mt-0.5" />
          <div className="min-w-0 flex-1 leading-snug">
            <p className="font-bold text-slate-900">
              {!configuredMapsKey
                ? (lang === 'kh'
                    ? 'កំពុងបង្ហាញផែនទី OpenStreetMap'
                    : 'Google Maps key not set — showing OpenStreetMap')
                : (lang === 'kh'
                    ? 'កំពុងបង្ហាញផែនទី OpenStreetMap'
                    : 'Google Maps unavailable — showing OpenStreetMap')}
            </p>
            <p className="text-[10px] text-slate-500 mt-0.5">
              {!configuredMapsKey
                ? (lang === 'kh'
                    ? 'បន្ថែម VITE_GOOGLE_MAPS_API_KEY នៅក្នុង Netlify Environment Variables ដើម្បីប្រើផែនទី Google។'
                    : 'Set VITE_GOOGLE_MAPS_API_KEY in Netlify Environment variables to enable Google Maps.')
                : (lang === 'kh'
                    ? 'ពិនិត្យការកំណត់ API key ឬ domain referrer។'
                    : 'Check your API key billing and HTTP referrer restrictions.')}
            </p>
          </div>
          <button
            type="button"
            onClick={() => setIsOsmNoticeDismissed(true)}
            className="p-0.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 cursor-pointer shrink-0"
            aria-label="Dismiss map notice"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* Fallback Floating Landmark Card when running in Leaflet mode */}
      {!hasMapsKey && activeSelectedLandmark && (
        <div className="absolute bottom-24 left-3 sm:bottom-8 sm:left-6 z-30 bg-white/95 backdrop-blur-md rounded-2xl shadow-2xl border border-slate-200 p-3 w-64 text-slate-900">
          <div className="flex items-start justify-between gap-2 mb-1">
            <div className="flex items-center gap-1.5 min-w-0">
              <span className="text-xl shrink-0">{activeSelectedLandmark.emoji}</span>
              <h4 className="font-extrabold text-xs text-slate-900 leading-snug truncate">
                {lang === 'kh' && activeSelectedLandmark.nameKh
                  ? activeSelectedLandmark.nameKh
                  : activeSelectedLandmark.name}
              </h4>
            </div>
            <button
              type="button"
              onClick={() => setActiveSelectedLandmark(null)}
              className="p-0.5 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-100 cursor-pointer shrink-0"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
          <p className="text-[10px] text-slate-500 mb-2.5 line-clamp-2">
            {activeSelectedLandmark.address}
          </p>
          <div className="flex flex-col gap-1.5">
            <button
              type="button"
              onClick={() => {
                handleSetLandmarkAsOrigin(activeSelectedLandmark);
                setActiveSelectedLandmark(null);
              }}
              className="py-1.5 px-2 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-[11px] flex items-center justify-center gap-1 cursor-pointer"
            >
              <MapPin className="w-3 h-3" />
              <span>Set as Start Point (A)</span>
            </button>
            <button
              type="button"
              onClick={() => {
                handleSetLandmarkAsDestination(activeSelectedLandmark);
                setActiveSelectedLandmark(null);
              }}
              className="py-1.5 px-2 rounded-lg bg-rose-600 hover:bg-rose-700 text-white font-bold text-[11px] flex items-center justify-center gap-1 cursor-pointer"
            >
              <Navigation className="w-3 h-3" />
              <span>Set as Destination (B)</span>
            </button>
          </div>
        </div>
      )}

      {/* Fallback Floating User Location Card when running in Leaflet mode */}
      {!hasMapsKey && isUserLocationInfoOpen && (
        <div className="absolute bottom-24 left-3 sm:bottom-8 sm:left-6 z-30 bg-white/95 backdrop-blur-md rounded-2xl shadow-2xl border border-slate-200 p-3 w-64 text-slate-900">
          <div className="flex items-start justify-between gap-2 mb-1.5">
            <div className="flex items-center gap-1.5 min-w-0">
              <div className="w-6 h-6 rounded-full bg-blue-600 flex items-center justify-center text-white shrink-0">
                <Crosshair className="w-3.5 h-3.5" />
              </div>
              <div className="min-w-0">
                <h4 className="font-extrabold text-xs text-slate-900 leading-snug truncate">
                  {lang === 'kh' ? 'ទីតាំងជាក់ស្តែងរបស់អ្នក' : 'Your Current Location'}
                </h4>
                <span className="inline-block text-[9px] font-black uppercase tracking-wider px-1.5 rounded-full bg-blue-50 text-blue-700 border border-blue-200">
                  {userLocation.detectionMethod === 'gps' ? 'Live GPS' : 'Network IP'}
                </span>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setIsUserLocationInfoOpen(false)}
              className="p-0.5 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-100 cursor-pointer shrink-0"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
          <p className="text-[11px] text-slate-700 font-medium line-clamp-2 mb-2">
            {userLocation.name || `${userLocation.lat.toFixed(5)}, ${userLocation.lng.toFixed(5)}`}
          </p>
          {nearestLot && (
            <button
              type="button"
              onClick={() => {
                setIsUserLocationInfoOpen(false);
                onSelectLot(nearestLot.lot);
              }}
              className="w-full py-1.5 px-2 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-[11px] flex items-center justify-between cursor-pointer shadow-xs transition"
            >
              <span className="flex items-center gap-1">
                <Car className="w-3 h-3" />
                <span>Nearest Parking</span>
              </span>
              <span className="font-mono text-[10px] bg-white/20 px-1.5 py-0.5 rounded">
                {nearestLot.distanceMeters >= 1000
                  ? `${(nearestLot.distanceMeters / 1000).toFixed(1)} km`
                  : `${Math.round(nearestLot.distanceMeters)} m`}
              </span>
            </button>
          )}
        </div>
      )}

      {/* Real Location Detected Toast Banner */}
      {locationToast && (
        <div className="absolute top-4 left-1/2 -translate-x-1/2 z-40 bg-emerald-950/95 backdrop-blur-md text-white px-4 py-2 rounded-full shadow-2xl border border-emerald-400/60 flex items-center gap-2.5 animate-bounce-subtle">
          <div className="w-2.5 h-2.5 rounded-full bg-emerald-400 animate-ping shrink-0" />
          <span className="text-xs font-bold truncate max-w-xs sm:max-w-md">{locationToast}</span>
          <button
            onClick={() => setLocationToast(null)}
            className="p-0.5 rounded-full hover:bg-white/20 text-white/80 hover:text-white cursor-pointer ml-1"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* Map Picking Mode Top Banner */}
      {mapPickingMode && (
        <div className="absolute top-4 left-1/2 -translate-x-1/2 z-30 bg-indigo-950/95 backdrop-blur-md text-white px-4 py-2.5 rounded-full shadow-2xl border border-indigo-500/60 flex items-center gap-3 animate-pulse">
          <MapPin className="w-4 h-4 text-emerald-400" />
          <span className="text-xs font-bold">
            {mapPickingMode === 'user_location'
              ? 'Click anywhere on Google Map to set your Live Location'
              : `Click anywhere on Google Map to set ${mapPickingMode}`}
          </span>
          <button
            onClick={() => setMapPickingMode(null)}
            className="p-1 rounded-full bg-white/20 hover:bg-white/30 text-white text-xs cursor-pointer ml-1"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* Floating Active Trip Route Summary Pill (Top Left, positioned cleanly below top search & filter bar) */}
      {tripRoute && (
        <div className="absolute top-28 sm:top-28 left-3 sm:left-6 z-20 flex items-center gap-1.5 animate-in fade-in slide-in-from-top-2 duration-200">
          <button
            onClick={() => setIsRoutePlannerOpen(true)}
            className="bg-white/95 backdrop-blur-md rounded-2xl shadow-lg border border-indigo-200 px-3 py-1.5 flex items-center gap-2 text-xs text-indigo-950 font-bold hover:bg-indigo-50 transition cursor-pointer group shadow-indigo-950/10"
          >
            <div className="w-6 h-6 rounded-lg bg-indigo-600 text-white flex items-center justify-center shadow-sm shrink-0">
              <Navigation className="w-3.5 h-3.5 text-emerald-300" />
            </div>
            <div className="text-left">
              <div className="text-[9px] uppercase font-mono text-indigo-600 flex items-center gap-1 font-bold">
                <span>{t.routePlannerTitle}</span>
                <span className="text-slate-400">·</span>
                <span className="text-emerald-600 font-extrabold">Active</span>
              </div>
              <div className="truncate max-w-[140px] sm:max-w-[200px] text-[11px] font-bold text-slate-800">
                {`${tripRoute.origin.name.split(' ')[0]} ➔ ${tripRoute.destination.name.split(' ')[0]} (${tripRoute.distanceKm} km · ${tripRoute.durationMins}m)`}
              </div>
            </div>
            <ChevronRight className="w-3.5 h-3.5 text-slate-400 group-hover:translate-x-0.5 transition shrink-0" />
          </button>

          {/* Clear Route Button */}
          <button
            onClick={(e) => {
              e.stopPropagation();
              setTripRoute(null);
            }}
            className="w-8 h-8 rounded-xl bg-white/95 hover:bg-rose-50 text-slate-500 hover:text-rose-600 shadow-md border border-slate-200 flex items-center justify-center transition cursor-pointer"
            title={t.clearRoute || 'Clear Route'}
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* Sleek Floating Map Layers Control at Top Right */}
      <div className="absolute top-3.5 sm:top-3.5 right-3 sm:right-6 z-20 flex flex-col items-end">
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            setIsLayersMenuOpen(!isLayersMenuOpen);
          }}
          className={`h-9 sm:h-10 px-2.5 sm:px-3.5 rounded-full sm:rounded-2xl shadow-md border flex items-center gap-1.5 transition cursor-pointer font-bold text-xs backdrop-blur-md active:scale-95 ${
            isLayersMenuOpen
              ? 'bg-blue-600 text-white border-blue-500 shadow-blue-500/25 ring-2 ring-blue-300'
              : activeLayersCount > 0
              ? 'bg-blue-50/95 hover:bg-blue-100 text-blue-700 border-blue-300'
              : 'bg-white/95 hover:bg-slate-50 text-slate-700 border-slate-200'
          }`}
          title="Map Layers & Basemap Styles"
        >
          <Layers className="w-4 h-4" />
          <span className="hidden sm:inline">{lang === 'kh' ? 'ស្រទាប់' : 'Layers'}</span>
          {activeLayersCount > 0 && (
            <span className="w-4 h-4 rounded-full bg-blue-600 text-white font-mono text-[9px] font-black flex items-center justify-center">
              {activeLayersCount}
            </span>
          )}
        </button>

        {/* Compact, Non-Overloaded Layers Popover (Opens downwards from the top button) */}
        {isLayersMenuOpen && (
          <div
            onClick={(e) => e.stopPropagation()}
            className="mt-2 bg-white/95 backdrop-blur-md rounded-2xl shadow-2xl border border-slate-200 p-3 w-64 text-slate-800 animate-in fade-in slide-in-from-top-2 duration-150 space-y-3 z-30"
          >
            {/* Header */}
            <div className="flex items-center justify-between pb-1 border-b border-slate-100">
              <span className="text-xs font-black text-slate-900 flex items-center gap-1.5">
                <Layers className="w-3.5 h-3.5 text-blue-600" />
                {lang === 'kh' ? 'ស្រទាប់ផែនទី' : 'Map Layers'}
              </span>
              <button
                onClick={() => setIsLayersMenuOpen(false)}
                className="p-1 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-100 transition cursor-pointer text-xs"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>

            {/* Basemap Styles: Minimal 3-pill toggle */}
            <div>
              <label className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block mb-1">
                {lang === 'kh' ? 'រចនាប័ទ្មផែនទី' : 'Basemap'}
              </label>
              <div className="grid grid-cols-3 gap-1 bg-slate-100 p-1 rounded-xl">
                {[
                  { id: 'roadmap' as MapTypeOption, label: lang === 'kh' ? 'ផែនទី' : 'Map' },
                  { id: 'hybrid' as MapTypeOption, label: lang === 'kh' ? 'ផ្កាយរណប' : 'Satellite' },
                  { id: 'terrain' as MapTypeOption, label: lang === 'kh' ? 'សណ្ឋានដី' : 'Terrain' }
                ].map((item) => (
                  <button
                    key={item.id}
                    onClick={() => setMapType(item.id)}
                    className={`py-1.5 px-1 rounded-lg text-[11px] font-bold capitalize transition text-center cursor-pointer ${
                      mapType === item.id
                        ? 'bg-white text-blue-700 shadow-xs font-black'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    {item.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Toggles: Clean and compact switches */}
            <div>
              <label className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block mb-1">
                {lang === 'kh' ? 'ស្រទាប់បន្ថែម' : 'Overlays'}
              </label>
              <div className="space-y-1">
                {/* Traffic */}
                <button
                  onClick={() => setMapDetails((prev) => ({ ...prev, traffic: !prev.traffic }))}
                  className={`w-full flex items-center justify-between px-2.5 py-1.5 rounded-xl border text-xs font-semibold transition cursor-pointer ${
                    mapDetails.traffic
                      ? 'border-emerald-500 bg-emerald-50 text-emerald-900 font-bold'
                      : 'border-slate-100 hover:bg-slate-50 text-slate-700'
                  }`}
                >
                  <div className="flex items-center gap-2">
                    <Car className={`w-3.5 h-3.5 ${mapDetails.traffic ? 'text-emerald-600' : 'text-slate-400'}`} />
                    <span>{lang === 'kh' ? 'ចរាចរណ៍ផ្ទាល់' : 'Live Traffic'}</span>
                  </div>
                  <span className={`w-2 h-2 rounded-full ${mapDetails.traffic ? 'bg-emerald-500 animate-pulse' : 'bg-slate-300'}`} />
                </button>

                {/* Transit */}
                <button
                  onClick={() => setMapDetails((prev) => ({ ...prev, transit: !prev.transit }))}
                  className={`w-full flex items-center justify-between px-2.5 py-1.5 rounded-xl border text-xs font-semibold transition cursor-pointer ${
                    mapDetails.transit
                      ? 'border-blue-500 bg-blue-50 text-blue-900 font-bold'
                      : 'border-slate-100 hover:bg-slate-50 text-slate-700'
                  }`}
                >
                  <div className="flex items-center gap-2">
                    <Bus className={`w-3.5 h-3.5 ${mapDetails.transit ? 'text-blue-600' : 'text-slate-400'}`} />
                    <span>{lang === 'kh' ? 'មធ្យោបាយសាធារណៈ' : 'Public Transit'}</span>
                  </div>
                  <span className={`w-2 h-2 rounded-full ${mapDetails.transit ? 'bg-blue-500' : 'bg-slate-300'}`} />
                </button>

                {/* EV Chargers */}
                <button
                  onClick={() => setMapDetails((prev) => ({ ...prev, evChargers: !prev.evChargers }))}
                  className={`w-full flex items-center justify-between px-2.5 py-1.5 rounded-xl border text-xs font-semibold transition cursor-pointer ${
                    mapDetails.evChargers
                      ? 'border-emerald-500 bg-emerald-50 text-emerald-900 font-bold'
                      : 'border-slate-100 hover:bg-slate-50 text-slate-700'
                  }`}
                >
                  <div className="flex items-center gap-2">
                    <Zap className={`w-3.5 h-3.5 ${mapDetails.evChargers ? 'text-emerald-600' : 'text-slate-400'}`} />
                    <span>{lang === 'kh' ? 'កន្លែងសាក EV' : 'EV Chargers'}</span>
                  </div>
                  <span className={`w-2 h-2 rounded-full ${mapDetails.evChargers ? 'bg-emerald-500' : 'bg-slate-300'}`} />
                </button>

                {/* Landmarks */}
                <button
                  onClick={() => setMapDetails((prev) => ({ ...prev, landmarks: !prev.landmarks }))}
                  className={`w-full flex items-center justify-between px-2.5 py-1.5 rounded-xl border text-xs font-semibold transition cursor-pointer ${
                    mapDetails.landmarks
                      ? 'border-amber-500 bg-amber-50 text-amber-900 font-bold'
                      : 'border-slate-100 hover:bg-slate-50 text-slate-700'
                  }`}
                >
                  <div className="flex items-center gap-2">
                    <Landmark className={`w-3.5 h-3.5 ${mapDetails.landmarks ? 'text-amber-500' : 'text-slate-400'}`} />
                    <span>{lang === 'kh' ? 'ទីតាំងសំខាន់ៗ' : 'City Landmarks'}</span>
                  </div>
                  <span className={`w-2 h-2 rounded-full ${mapDetails.landmarks ? 'bg-amber-500' : 'bg-slate-300'}`} />
                </button>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Floating Action Controls on Right: Custom Zoom, Set Location, GPS Auto-Locate */}
      <div
        className={`absolute z-20 flex flex-col gap-2 items-center transition-all duration-300 right-2.5 sm:right-4 ${
          isRouteComparisonOpen
            ? 'bottom-[56vh] sm:bottom-6'
            : selectedLot
            ? 'bottom-[250px] sm:bottom-6'
            : 'bottom-[72px] sm:bottom-6'
        }`}
      >
        {/* Custom Zoom Controls */}
        <div className="flex flex-col rounded-xl bg-white/95 backdrop-blur-md shadow-md border border-slate-200/90 overflow-hidden">
          <button
            type="button"
            onClick={() => {
              if (mapInstance) {
                const z = mapInstance.getZoom() ?? 14;
                mapInstance.setZoom(Math.min(z + 1, 21));
              }
            }}
            className="w-10 h-10 sm:w-11 sm:h-11 flex items-center justify-center hover:bg-slate-100 text-slate-700 font-bold transition cursor-pointer border-b border-slate-100 active:scale-95"
            title="Zoom In"
            aria-label="Zoom In"
          >
            <Plus className="w-5 h-5" />
          </button>
          <button
            type="button"
            onClick={() => {
              if (mapInstance) {
                const z = mapInstance.getZoom() ?? 14;
                mapInstance.setZoom(Math.max(z - 1, 3));
              }
            }}
            className="w-10 h-10 sm:w-11 sm:h-11 flex items-center justify-center hover:bg-slate-100 text-slate-700 font-bold transition cursor-pointer active:scale-95"
            title="Zoom Out"
            aria-label="Zoom Out"
          >
            <Minus className="w-5 h-5" />
          </button>
        </div>

        {/* Auto-Locate Current GPS Location Button */}
        <button
          onClick={() => {
            detectCurrentLocationAuto((loc) => {
              const targetZoom = loc.isOutsidePhnomPenhFallback ? 13 : 16;
              setPanPos({ lat: loc.lat, lng: loc.lng, zoom: targetZoom });
              if (mapInstance) {
                mapInstance.panTo({ lat: loc.lat, lng: loc.lng });
                mapInstance.setZoom(targetZoom);
              }
              if (loc.isOutsidePhnomPenhFallback) {
                setLocationToast(
                  lang === 'kh'
                    ? (loc.fallbackNoticeKh || 'ទីតាំង GPS ស្ថិតនៅក្រៅភ្នំពេញ។ បានកំណត់ទៅមជ្ឈមណ្ឌលរាជធានីភ្នំពេញ។')
                    : (loc.fallbackNotice || 'GPS is outside Phnom Penh. Centered on Phnom Penh City Center.')
                );
                setTimeout(() => setLocationToast(null), 6000);
              } else {
                const method = loc.detectionMethod === 'ip' ? 'Network IP' : 'Live GPS';
                setLocationToast(`📍 Real Location: ${loc.name || `${loc.lat.toFixed(4)}, ${loc.lng.toFixed(4)}`} (${method})`);
                setTimeout(() => setLocationToast(null), 5000);
              }
            });
          }}
          disabled={isLocatingUser}
          className={`w-10 h-10 sm:w-11 sm:h-11 rounded-xl shadow-md border flex items-center justify-center transition cursor-pointer font-bold text-xs active:scale-95 ${
            userLocation.isAutoDetected
              ? 'bg-blue-50 hover:bg-blue-100 text-blue-600 border-blue-300 ring-2 ring-blue-400/40'
              : 'bg-white hover:bg-slate-50 text-slate-700 border-slate-200'
          }`}
          title="Detect and Center My Real GPS Location"
          aria-label="My Real Location"
        >
          {isLocatingUser ? (
            <div className="w-4 h-4 border-2 border-blue-600 border-t-transparent rounded-full animate-spin"></div>
          ) : (
            <Crosshair className={`w-5 h-5 ${userLocation.isAutoDetected ? 'text-blue-600' : 'text-slate-700'}`} />
          )}
        </button>

        {/* Live GPS Tracking (Follow Me) */}
        <button
          onClick={() => {
            const next = !isLiveTracking;
            setIsLiveTracking(next);
            if (next) {
              if (mapInstance) {
                mapInstance.panTo({ lat: userLocation.lat, lng: userLocation.lng });
              }
              setLocationToast('🛰️ Live GPS Follow Me: Enabled');
              setTimeout(() => setLocationToast(null), 4000);
            } else {
              setLocationToast('Live GPS Follow Me: Paused');
              setTimeout(() => setLocationToast(null), 3000);
            }
          }}
          className={`w-10 h-10 sm:w-11 sm:h-11 rounded-xl shadow-md border flex items-center justify-center transition cursor-pointer font-bold text-xs active:scale-95 ${
            isLiveTracking
              ? 'bg-emerald-600 text-white border-emerald-700 ring-2 ring-emerald-400/50 shadow-emerald-950/20'
              : 'bg-white hover:bg-slate-50 text-slate-700 border-slate-200'
          }`}
          title={isLiveTracking ? 'Live GPS Tracking Active (Tap to pause)' : 'Enable Continuous Live GPS Tracking'}
          aria-label="Toggle Live GPS Tracking"
        >
          <Radio className={`w-5 h-5 ${isLiveTracking ? 'text-white animate-pulse' : 'text-slate-600'}`} />
        </button>

        {/* Set Live Location Modal Trigger Button */}
        <button
          onClick={() => setIsLocationModalOpen(true)}
          className="w-10 h-10 sm:w-11 sm:h-11 rounded-xl bg-white hover:bg-slate-50 text-slate-700 shadow-md border border-slate-200 flex items-center justify-center transition cursor-pointer font-bold text-xs active:scale-95"
          title="Set Location Manually"
          aria-label="Set Location"
        >
          <MapPin className="w-5 h-5 text-[#0F2A4A]" />
        </button>
      </div>

      {/* Semantic Parking Color Legend (Available=Green, Occupied=Red, Reserved=Orange) */}
      {!selectedLot && !isRouteComparisonOpen && (
        <div className="hidden sm:flex absolute bottom-4 left-4 z-20 items-center gap-3 px-3 py-1.5 rounded-full bg-white/95 backdrop-blur-md shadow-md border border-slate-200/90 text-[11px] font-bold text-slate-700">
          <span className="flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-[#16A34A]" />
            <span>{t.legendAvailable || 'Available'}</span>
          </span>
          <span className="flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-[#DC2626]" />
            <span>{t.legendOccupied || 'Occupied'}</span>
          </span>
          <span className="flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-[#F97316]" />
            <span>{t.legendReserved || 'Reserved / Limited'}</span>
          </span>
        </div>
      )}
    </div>
  );
};
