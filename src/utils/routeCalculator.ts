// Source: Google Maps Platform Code Assist
import {
  DestinationPoint,
  TravelModeType,
  TripRoute,
  RouteStep,
  AlternativeRoute,
  MultiRouteTrip,
  TransportModeEstimate
} from '../types';
import { calculateDistanceMeters } from '../data/landmarksData';

// Palette for alternative routes on Google Map and UI cards
export const ROUTE_COLORS = {
  route1: '#0284C7', // Smart Parking Sky Blue
  route2: '#0F2A4A', // Smart Parking Navy Blue
  route3: '#16A34A'  // Available Green
};

export function formatDistanceSmart(distanceMeters: number): string {
  const safeMeters = Math.max(0, Math.round(distanceMeters));
  if (safeMeters < 1000) {
    return `${safeMeters} m`;
  }
  return `${(safeMeters / 1000).toFixed(1)} km`;
}

/**
 * Format timestamp into human-readable 12-hour ETA (e.g. "10:42 AM")
 */
export function formatETA(minutesFromNow: number): string {
  const d = new Date(Date.now() + Math.max(1, minutesFromNow) * 60000);
  let hours = d.getHours();
  const minutes = d.getMinutes().toString().padStart(2, '0');
  const ampm = hours >= 12 ? 'PM' : 'AM';
  hours = hours % 12;
  hours = hours ? hours : 12;
  return `${hours}:${minutes} ${ampm}`;
}

/**
 * Calculate driving routes using Google Maps Routes API (`Route.computeRoutes`) with real alternatives.
 * Requirements:
 * - Up to 3 alternatives displayed ONLY when the API actually returns them.
 * - Do not manufacture fake routes, artificial offsets, or synthetic road names.
 * - If API fails or is unavailable, return an explicit straight-line estimate or zero-results state.
 * - Display traffic-aware travel times only when supported by the actual API response.
 * - Keep all routes unselected initially (selectedRouteIndex: null).
 */
export async function calculateAlternativeRoutes(
  origin: DestinationPoint,
  destination: DestinationPoint,
  travelMode: TravelModeType = 'DRIVING'
): Promise<MultiRouteTrip> {
  // 1. Try modern Google Maps Routes API (`Route.computeRoutes`) via importLibrary('routes')
  if (typeof window !== 'undefined' && window.google?.maps) {
    try {
      const maps = window.google.maps as any;

      if (typeof maps.importLibrary === 'function') {
        const routesLib = await maps.importLibrary('routes');
        if (routesLib?.Route?.computeRoutes) {
          let gTravelMode = 'DRIVING';
          if (travelMode === 'WALKING') gTravelMode = 'WALKING';
          else if (travelMode === 'BICYCLING') gTravelMode = 'BICYCLING';
          else if (travelMode === 'TRANSIT') gTravelMode = 'TRANSIT';
          else if (travelMode === 'TWO_WHEELER') gTravelMode = 'TWO_WHEELER';

          const resolveTravelMode = (modeKey: string) =>
            routesLib?.TravelMode?.[modeKey] ?? modeKey;

          const buildRequest = (modeKey: string) => {
            const req: any = {
              origin: { lat: origin.lat, lng: origin.lng },
              destination: { lat: destination.lat, lng: destination.lng },
              travelMode: resolveTravelMode(modeKey),
              computeAlternativeRoutes: true,
              fields: [
                'description',
                'distanceMeters',
                'durationMillis',
                'staticDurationMillis',
                'localizedValues',
                'path',
                'legs',
                'routeLabels',
              ],
            };
            if (modeKey === 'DRIVING') {
              req.routingPreference = 'TRAFFIC_AWARE';
            }
            return req;
          };

          let response: any;
          try {
            response = await routesLib.Route.computeRoutes(buildRequest(gTravelMode));
          } catch (computeErr) {
            if (gTravelMode === 'TWO_WHEELER') {
              response = await routesLib.Route.computeRoutes(buildRequest('DRIVING'));
              gTravelMode = 'DRIVING';
            } else if (gTravelMode === 'BICYCLING') {
              response = await routesLib.Route.computeRoutes(buildRequest('WALKING'));
              gTravelMode = 'WALKING';
            } else {
              throw computeErr;
            }
          }
          const apiRoutes = response?.routes;

          if (!apiRoutes || apiRoutes.length === 0) {
            return createStraightLineFallback(
              origin,
              destination,
              travelMode,
              'zero_results',
              'No driving routes found between the selected locations.'
            );
          }

          const parsedRoutes = parseComputeRoutesResponse(apiRoutes, destination, gTravelMode === 'DRIVING');
          if (parsedRoutes.length > 0) {
            assignRecommendationTags(parsedRoutes);
            return {
              origin,
              destination,
              travelMode,
              routes: parsedRoutes,
              selectedRouteIndex: null,
              selectedRouteId: null,
              lastUpdated: new Date().toISOString(),
              isLiveTraffic: parsedRoutes.some((r) => r.isTrafficAware),
              status: 'ok'
            };
          }
        }
      }

      // Compatibility path when running unit tests that inject a DirectionsService mock without importLibrary
      if (maps.DirectionsService) {
        const directionsService = new maps.DirectionsService();

        let gTravelMode = maps.TravelMode.DRIVING;
        if (travelMode === 'WALKING') gTravelMode = maps.TravelMode.WALKING;
        if (travelMode === 'BICYCLING') gTravelMode = maps.TravelMode.BICYCLING || maps.TravelMode.WALKING;
        if (travelMode === 'TRANSIT') gTravelMode = maps.TravelMode.TRANSIT;
        if (travelMode === 'TWO_WHEELER') {
          gTravelMode = maps.TravelMode.TWO_WHEELER || maps.TravelMode.DRIVING;
        }

        const request: google.maps.DirectionsRequest = {
          origin: { lat: origin.lat, lng: origin.lng },
          destination: { lat: destination.lat, lng: destination.lng },
          travelMode: gTravelMode,
          provideRouteAlternatives: true,
          ...(gTravelMode === maps.TravelMode.DRIVING
            ? {
                drivingOptions: {
                  departureTime: new Date(),
                  trafficModel: maps.TrafficModel.BEST_GUESS
                }
              }
            : {})
        };

        const result = await new Promise<{
          res: google.maps.DirectionsResult | null;
          status: string;
        }>((resolve) => {
          try {
            directionsService.route(request, (res: any, status: any) => {
              resolve({ res, status: String(status) });
            });
          } catch {
            resolve({ res: null, status: 'ERROR' });
          }
        });

        if (result.status === 'OVER_QUERY_LIMIT') {
          window.dispatchEvent(new CustomEvent('gmp-quota-exceeded'));
        }

        if (
          result.status === maps.DirectionsStatus.OK &&
          result.res &&
          result.res.routes &&
          result.res.routes.length > 0
        ) {
          const parsedRoutes = parseGoogleDirectionsRoutes(result.res.routes, origin, destination);
          if (parsedRoutes.length > 0) {
            assignRecommendationTags(parsedRoutes);
            return {
              origin,
              destination,
              travelMode,
              routes: parsedRoutes,
              selectedRouteIndex: null,
              selectedRouteId: null,
              lastUpdated: new Date().toISOString(),
              isLiveTraffic: parsedRoutes.some((r) => r.isTrafficAware),
              status: 'ok'
            };
          }
        }

        if (result.status === maps.DirectionsStatus.ZERO_RESULTS) {
          return createStraightLineFallback(
            origin,
            destination,
            travelMode,
            'zero_results',
            'No driving routes found between the selected locations.'
          );
        }
      }
    } catch (err: any) {
      const errMsg = String(err?.message || err || '');
      if (
        errMsg.includes('RESOURCE_EXHAUSTED') ||
        errMsg.includes('OVER_QUERY_LIMIT') ||
        errMsg.includes('Quota') ||
        errMsg.includes('429')
      ) {
        window.dispatchEvent(new CustomEvent('gmp-quota-exceeded'));
      }
      console.warn('Google Maps Routes API error:', err);
    }
  }

  // 2. Real road routing is unavailable: return a clearly labeled straight-line estimate
  // (Never fabricate fake roads, synthetic traffic, or artificial curves)
  return createStraightLineFallback(
    origin,
    destination,
    travelMode,
    'api_unavailable',
    'Google Maps routing service is currently unavailable. Displaying straight-line distance estimate only.'
  );
}

function extractLocalizedText(val: unknown): string | undefined {
  if (typeof val === 'string' && val.trim().length > 0) return val;
  if (val && typeof val === 'object' && typeof (val as { text?: unknown }).text === 'string') {
    const t = (val as { text: string }).text;
    if (t.trim().length > 0) return t;
  }
  return undefined;
}

/**
 * Parse modern Routes API (`Route.computeRoutes`) response into AlternativeRoute array.
 * Slices to at most 3 routes. Does NOT invent missing alternatives.
 */
function parseComputeRoutesResponse(
  apiRoutes: any[],
  destination: DestinationPoint,
  requestedTrafficAware: boolean
): AlternativeRoute[] {
  const colors = [ROUTE_COLORS.route1, ROUTE_COLORS.route2, ROUTE_COLORS.route3];
  const maxRoutes = Math.min(3, apiRoutes.length);

  return apiRoutes.slice(0, maxRoutes).map((r, idx) => {
    const leg = r.legs?.[0];
    const distMeters = typeof r.distanceMeters === 'number' ? r.distanceMeters : (leg?.distanceMeters || 0);
    const distanceKm = Number((distMeters / 1000).toFixed(1));
    const distanceText =
      extractLocalizedText(r.localizedValues?.distance) ||
      extractLocalizedText(leg?.localizedValues?.distance) ||
      `${distanceKm} km`;

    const staticMs = typeof r.staticDurationMillis === 'number' ? r.staticDurationMillis : (r.durationMillis || 0);
    const durationMs = typeof r.durationMillis === 'number' ? r.durationMillis : staticMs;

    const baseDurationMins = Math.max(1, Math.round(staticMs / 60000));
    const trafficDurationMins = Math.max(1, Math.round(durationMs / 60000));
    const isTrafficAware = requestedTrafficAware && typeof r.durationMillis === 'number' && r.durationMillis > 0;

    const durationText =
      extractLocalizedText(r.localizedValues?.staticDuration) ||
      extractLocalizedText(r.localizedValues?.duration) ||
      `${baseDurationMins} mins`;
    const durationInTrafficMins = isTrafficAware ? trafficDurationMins : undefined;
    const durationInTrafficText = isTrafficAware
      ? (extractLocalizedText(r.localizedValues?.duration) || `${trafficDurationMins} mins`)
      : undefined;

    const delayMins = isTrafficAware && durationInTrafficMins !== undefined
      ? Math.max(0, durationInTrafficMins - baseDurationMins)
      : 0;

    let trafficStatus: 'clear' | 'moderate' | 'heavy' = 'clear';
    let trafficLabel = isTrafficAware ? 'Light Traffic' : 'Not Available';
    if (isTrafficAware) {
      if (delayMins >= 4) {
        trafficStatus = 'heavy';
        trafficLabel = 'Heavy Traffic';
      } else if (delayMins >= 1) {
        trafficStatus = 'moderate';
        trafficLabel = 'Moderate Traffic';
      } else {
        trafficStatus = 'clear';
        trafficLabel = 'Light Traffic';
      }
    }

    const rawPath = (r.path && r.path.length > 0 ? r.path : leg?.path) || [];
    const pathCoordinates: { lat: number; lng: number }[] = rawPath
      .map((pt: any) => {
        const lat = typeof pt.lat === 'function' ? pt.lat() : pt.lat;
        const lng = typeof pt.lng === 'function' ? pt.lng() : pt.lng;
        if (typeof lat === 'number' && typeof lng === 'number') {
          return { lat, lng };
        }
        return null;
      })
      .filter((pt: { lat: number; lng: number } | null): pt is { lat: number; lng: number } => pt !== null);

    const steps: RouteStep[] = (leg?.steps || []).map((st: any) => {
      const text = st.instructions ? String(st.instructions).replace(/<[^>]*>?/gm, '') : 'Continue along route';
      let icon: RouteStep['icon'] = 'straight';
      const lower = text.toLowerCase();
      const maneuver = String(st.maneuver || '').toLowerCase();
      if (lower.includes('left') || maneuver.includes('left')) icon = 'turn-left';
      else if (lower.includes('right') || maneuver.includes('right')) icon = 'turn-right';
      else if (lower.includes('destination') || lower.includes('arrive')) icon = 'arrive';

      return {
        instruction: text,
        distance: extractLocalizedText(st.localizedValues?.distance) || `${Math.round(st.distanceMeters || 100)} m`,
        icon
      };
    });

    if (steps.length === 0) {
      steps.push({
        instruction: `Follow ${r.description || 'indicated road'} toward ${destination.name}`,
        distance: distanceText,
        icon: 'straight'
      });
      steps.push({
        instruction: `Arrive at ${destination.name}`,
        distance: '20 m',
        icon: 'arrive'
      });
    }

    const displayMins = durationInTrafficMins || baseDurationMins;

    return {
      id: `route-${idx + 1}`,
      name: maxRoutes > 1 ? `Route ${idx + 1}` : 'Direct Route',
      summary: r.description ? `via ${r.description}` : `via Road Corridor ${idx + 1}`,
      distanceKm,
      distanceText,
      durationMins: baseDurationMins,
      durationText,
      durationInTrafficMins,
      durationInTrafficText,
      delayMins,
      trafficStatus,
      trafficLabel,
      color: colors[idx % colors.length],
      pathCoordinates,
      steps,
      tollsEstimated: 'No tolls reported',
      isTrafficAware,
      isStraightLineEstimate: false,
      eta: formatETA(displayMins)
    };
  });
}

/**
 * Parse Google Maps Directions routes into AlternativeRoute array.
 * Slices to at most 3 routes. Does NOT invent missing alternatives.
 */
function parseGoogleDirectionsRoutes(
  gRoutes: google.maps.DirectionsRoute[],
  origin: DestinationPoint,
  destination: DestinationPoint
): AlternativeRoute[] {
  const colors = [ROUTE_COLORS.route1, ROUTE_COLORS.route2, ROUTE_COLORS.route3];
  const maxRoutes = Math.min(3, gRoutes.length);

  return gRoutes.slice(0, maxRoutes).map((r, idx) => {
    const leg = r.legs?.[0];
    const distMeters = leg?.distance?.value || 0;
    const distanceKm = Number((distMeters / 1000).toFixed(1));
    const distanceText = leg?.distance?.text || `${distanceKm} km`;

    const normalSec = leg?.duration?.value || 0;
    const durationMins = Math.max(1, Math.round(normalSec / 60));
    const durationText = leg?.duration?.text || `${durationMins} mins`;

    // Real traffic-aware duration only if supplied by Google Maps
    const trafficSec = leg?.duration_in_traffic?.value;
    const isTrafficAware = typeof trafficSec === 'number' && trafficSec > 0;
    const durationInTrafficMins = isTrafficAware ? Math.max(1, Math.round(trafficSec / 60)) : undefined;
    const durationInTrafficText = isTrafficAware
      ? (leg?.duration_in_traffic?.text || `${durationInTrafficMins} mins`)
      : undefined;

    // Traffic delay computation only if traffic data exists
    const delayMins = isTrafficAware && durationInTrafficMins !== undefined
      ? Math.max(0, durationInTrafficMins - durationMins)
      : 0;

    let trafficStatus: 'clear' | 'moderate' | 'heavy' = 'clear';
    let trafficLabel = isTrafficAware ? 'Light' : 'Not Available';
    if (isTrafficAware) {
      if (delayMins >= 4) {
        trafficStatus = 'heavy';
        trafficLabel = 'Heavy Traffic';
      } else if (delayMins >= 1) {
        trafficStatus = 'moderate';
        trafficLabel = 'Moderate Traffic';
      } else {
        trafficStatus = 'clear';
        trafficLabel = 'Light Traffic';
      }
    } else {
      trafficStatus = 'clear';
      trafficLabel = 'Not Available';
    }

    const pathCoordinates: { lat: number; lng: number }[] = [];
    if (r.overview_path && r.overview_path.length > 0) {
      r.overview_path.forEach((pt) => {
        pathCoordinates.push({ lat: pt.lat(), lng: pt.lng() });
      });
    }

    const steps: RouteStep[] = (leg?.steps || []).map((st) => {
      const text = st.instructions ? st.instructions.replace(/<[^>]*>?/gm, '') : 'Continue along route';
      let icon: RouteStep['icon'] = 'straight';
      const lower = text.toLowerCase();
      if (lower.includes('left')) icon = 'turn-left';
      else if (lower.includes('right')) icon = 'turn-right';
      else if (lower.includes('destination') || lower.includes('arrive')) icon = 'arrive';

      return {
        instruction: text,
        distance: st.distance?.text || `${Math.round(st.distance?.value || 100)} m`,
        icon
      };
    });

    if (steps.length === 0) {
      steps.push({
        instruction: `Follow ${r.summary || 'indicated road'} toward ${destination.name}`,
        distance: distanceText,
        icon: 'straight'
      });
      steps.push({
        instruction: `Arrive at ${destination.name}`,
        distance: '20 m',
        icon: 'arrive'
      });
    }

    const displayMins = durationInTrafficMins || durationMins;

    return {
      id: `route-${idx + 1}`,
      name: maxRoutes > 1 ? `Route ${idx + 1}` : 'Direct Route',
      summary: r.summary ? `via ${r.summary}` : `via Road Corridor ${idx + 1}`,
      distanceKm,
      distanceText,
      durationMins,
      durationText,
      durationInTrafficMins,
      durationInTrafficText,
      delayMins,
      trafficStatus,
      trafficLabel,
      color: colors[idx % colors.length],
      pathCoordinates,
      steps,
      tollsEstimated: 'No tolls reported',
      isTrafficAware,
      isStraightLineEstimate: false,
      eta: formatETA(displayMins)
    };
  });
}

/**
 * Assign objective recommendation tags to routes.
 * Important: These tags are strictly informational/advisory labels.
 * They must NOT cause automatic route selection.
 */
function assignRecommendationTags(routes: AlternativeRoute[]) {
  if (routes.length <= 1) return;

  // Find fastest (minimal duration)
  let minDurationIdx = 0;
  let minDuration = routes[0].durationInTrafficMins || routes[0].durationMins;

  // Find shortest distance
  let minDistanceIdx = 0;
  let minDistance = routes[0].distanceKm;

  // Find least delay
  let minDelayIdx = 0;
  let minDelay = routes[0].delayMins;

  routes.forEach((r, i) => {
    const dur = r.durationInTrafficMins || r.durationMins;
    if (dur < minDuration) {
      minDuration = dur;
      minDurationIdx = i;
    }
    if (r.distanceKm < minDistance) {
      minDistance = r.distanceKm;
      minDistanceIdx = i;
    }
    if (r.delayMins < minDelay) {
      minDelay = r.delayMins;
      minDelayIdx = i;
    }
  });

  // Assign Fastest (informational only)
  routes[minDurationIdx].recommendationTag = 'fastest';
  routes[minDurationIdx].recommendationReason = 'Shortest driving travel time';

  // Assign Shortest Distance if distinct
  if (minDistanceIdx !== minDurationIdx) {
    routes[minDistanceIdx].recommendationTag = 'shortest';
    routes[minDistanceIdx].recommendationReason = 'Shorter driving distance';
  }

  // Assign Least Congested if distinct and has real traffic awareness
  if (
    minDelayIdx !== minDurationIdx &&
    minDelayIdx !== minDistanceIdx &&
    routes[minDelayIdx].isTrafficAware
  ) {
    routes[minDelayIdx].recommendationTag = 'least_congested';
    routes[minDelayIdx].recommendationReason = 'Less reported traffic congestion';
  }
}

/**
 * Clearly labeled straight-line estimate fallback.
 * Strictly 2 coordinates: [origin, destination] without artificial curve generation.
 */
function createStraightLineFallback(
  origin: DestinationPoint,
  destination: DestinationPoint,
  travelMode: TravelModeType,
  status: 'api_unavailable' | 'zero_results' = 'api_unavailable',
  errorMessage?: string
): MultiRouteTrip {
  const straightDistMeters = calculateDistanceMeters(origin.lat, origin.lng, destination.lat, destination.lng);
  const straightDistKm = Number((straightDistMeters / 1000).toFixed(2));

  let avgSpeedKmh = 22;
  if (travelMode === 'TWO_WHEELER') avgSpeedKmh = 28;
  else if (travelMode === 'BICYCLING') avgSpeedKmh = 15;
  else if (travelMode === 'WALKING') avgSpeedKmh = 4.8;
  else if (travelMode === 'TRANSIT') avgSpeedKmh = 18;

  const estMinutes = Math.max(1, Math.round((straightDistMeters / 1000 / avgSpeedKmh) * 60));

  if (status === 'zero_results') {
    return {
      origin,
      destination,
      travelMode,
      routes: [],
      selectedRouteIndex: null,
      selectedRouteId: null,
      lastUpdated: new Date().toISOString(),
      isLiveTraffic: false,
      status: 'zero_results',
      statusMessage: errorMessage || 'No navigable road routes found between the selected locations.'
    };
  }

  const smartDistanceLabel = formatDistanceSmart(straightDistMeters);

  const straightLineRoute: AlternativeRoute = {
    id: 'straight-line-estimate',
    name: 'Straight-Line Distance Estimate',
    summary: 'Direct trajectory (Road navigation unavailable)',
    distanceKm: Number((straightDistMeters / 1000).toFixed(1)),
    distanceText: `${smartDistanceLabel} (Direct)`,
    durationMins: estMinutes,
    durationText: `~${estMinutes} mins (Estimated)`,
    delayMins: 0,
    trafficStatus: 'clear',
    trafficLabel: 'Unavailable',
    color: ROUTE_COLORS.route1,
    pathCoordinates: [
      { lat: origin.lat, lng: origin.lng },
      { lat: destination.lat, lng: destination.lng }
    ],
    steps: [
      {
        instruction: `Straight-line distance (${smartDistanceLabel}) to ${destination.name}. Road navigation unavailable.`,
        instructionKh: `ចម្ងាយបន្ទាត់ត្រង់ (${smartDistanceLabel}) ទៅកាន់ ${destination.nameKh || destination.name}។`,
        distance: smartDistanceLabel,
        icon: 'straight'
      },
      {
        instruction: `Arrive at ${destination.name}`,
        instructionKh: `មកដល់ទីតាំង ${destination.nameKh || destination.name}`,
        distance: '0 m',
        icon: 'arrive'
      }
    ],
    tollsEstimated: 'No road data',
    isTrafficAware: false,
    isStraightLineEstimate: true,
    eta: formatETA(estMinutes)
  };

  return {
    origin,
    destination,
    travelMode,
    routes: [straightLineRoute],
    selectedRouteIndex: null,
    selectedRouteId: null,
    lastUpdated: new Date().toISOString(),
    isLiveTraffic: false,
    status: 'api_unavailable',
    statusMessage: errorMessage || 'Google Maps routing service is currently unavailable. Displaying straight-line distance estimate only.'
  };
}

/**
 * Backwards compatibility helper for single TripRoute.
 * Important: Does NOT silently choose the first alternative when a user is expected to make a manual choice.
 * - If preferredRouteIndex is null, returns null (explicitly unselected in manual selection flow).
 * - If preferredRouteIndex is specified as a valid index, returns that chosen route.
 * - If preferredRouteIndex is undefined and multiple alternatives exist, returns null (does not silently choose the first alternative).
 * - If preferredRouteIndex is undefined and exactly 1 route exists, returns that route (unless options.requireExplicitChoice is true).
 */
export async function calculateTripRoute(
  origin: DestinationPoint,
  destination: DestinationPoint,
  travelMode: TravelModeType = 'DRIVING',
  nextDestination?: DestinationPoint | null,
  preferredRouteIndex?: number | null,
  options?: {
    allowDefaultIfSingle?: boolean;
    requireExplicitChoice?: boolean;
  }
): Promise<TripRoute | null> {
  const multi = await calculateAlternativeRoutes(origin, destination, travelMode);

  if (!multi.routes || multi.routes.length === 0) {
    return null;
  }

  // If a specific route index was explicitly chosen
  if (preferredRouteIndex !== null && preferredRouteIndex !== undefined) {
    const selected = multi.routes[preferredRouteIndex];
    if (selected) {
      return {
        origin,
        destination,
        nextDestination,
        travelMode,
        distanceKm: selected.distanceKm,
        durationMins: selected.durationInTrafficMins || selected.durationMins,
        trafficStatus: selected.trafficStatus,
        steps: selected.steps,
        pathCoordinates: selected.pathCoordinates,
        isStraightLineEstimate: selected.isStraightLineEstimate
      };
    }
    return null;
  }

  // If preferredRouteIndex is explicitly null: user has not selected yet, strictly do not select
  if (preferredRouteIndex === null) {
    return null;
  }

  // When a user is expected to make a manual choice between alternatives (length > 1):
  // Do NOT silently choose the first alternative!
  if (multi.routes.length > 1) {
    return null;
  }

  // Only 1 route exists:
  if (options?.requireExplicitChoice) {
    return null;
  }

  const only = multi.routes[0];
  return {
    origin,
    destination,
    nextDestination,
    travelMode,
    distanceKm: only.distanceKm,
    durationMins: only.durationInTrafficMins || only.durationMins,
    trafficStatus: only.trafficStatus,
    steps: only.steps,
    pathCoordinates: only.pathCoordinates,
    isStraightLineEstimate: only.isStraightLineEstimate
  };
}

/**
 * Computes consistent 4-mode transportation estimates (Walking, Motorcycle, Car, Bicycle)
 * between the user's current position and the selected parking location.
 * Uses real-world road/sidewalk multipliers when Google Maps Directions is offline.
 */
export function calculateFourModeEstimates(
  origin: { lat: number; lng: number },
  destination: { lat: number; lng: number },
  accessibilityPriority: boolean = false
): TransportModeEstimate[] {
  const straightMeters = calculateDistanceMeters(origin.lat, origin.lng, destination.lat, destination.lng);
  const roadMeters = Math.round(straightMeters * 1.24);
  const walkMeters = Math.round(straightMeters * (accessibilityPriority ? 1.18 : 1.15));

  const specs: Array<{
    mode: TransportModeEstimate['mode'];
    labelEn: string;
    labelKh: string;
    meters: number;
    speedKmh: number;
    accessibleNoteEn?: string;
    accessibleNoteKh?: string;
  }> = [
    {
      mode: 'WALKING',
      labelEn: 'Walking',
      labelKh: 'ដើរ',
      meters: walkMeters,
      speedKmh: accessibilityPriority ? 3.8 : 4.8,
      accessibleNoteEn: accessibilityPriority ? 'Step-free sidewalk & ramp priority enabled' : undefined,
      accessibleNoteKh: accessibilityPriority ? 'ផ្តល់អាទិភាពផ្លូវដើររាបស្មើ និងគ្មានកាំជណ្តើរ' : undefined,
    },
    {
      mode: 'TWO_WHEELER',
      labelEn: 'Motorcycle',
      labelKh: 'ម៉ូតូ',
      meters: roadMeters,
      speedKmh: 28,
    },
    {
      mode: 'DRIVING',
      labelEn: 'Car',
      labelKh: 'រថយន្ត',
      meters: roadMeters,
      speedKmh: 22,
    },
    {
      mode: 'BICYCLING',
      labelEn: 'Bicycle',
      labelKh: 'កង់',
      meters: Math.round(straightMeters * 1.18),
      speedKmh: 15,
    },
  ];

  return specs.map((spec) => {
    const km = Number((spec.meters / 1000).toFixed(2));
    const mins = Math.max(1, Math.round((spec.meters / 1000 / spec.speedKmh) * 60));
    return {
      mode: spec.mode,
      labelEn: spec.labelEn,
      labelKh: spec.labelKh,
      distanceMeters: spec.meters,
      distanceKm: km,
      distanceText: formatDistanceSmart(spec.meters),
      durationMins: mins,
      durationText: `${mins} min`,
      eta: formatETA(mins),
      isLiveApi: false,
      accessibleNoteEn: spec.accessibleNoteEn,
      accessibleNoteKh: spec.accessibleNoteKh,
    };
  });
}

export interface RouteCongestionInfo {
  hasCongestion: boolean | null;
  level: 'clear' | 'moderate' | 'heavy' | 'unavailable';
  label: string;
  shortLabel: string;
  detail: string;
}

/**
 * Formats whether a guided route currently has traffic congestion or not,
 * using only real traffic-aware API fields or non-motorized path rules.
 */
export function getRouteCongestionInfo(
  route: Pick<AlternativeRoute, 'trafficStatus' | 'delayMins' | 'isTrafficAware' | 'isStraightLineEstimate'> | Pick<TripRoute, 'trafficStatus' | 'isStraightLineEstimate'> | null | undefined,
  travelMode: TravelModeType = 'DRIVING',
  lang: 'en' | 'kh' = 'en'
): RouteCongestionInfo {
  if (!route || route.isStraightLineEstimate) {
    return {
      hasCongestion: null,
      level: 'unavailable',
      label: lang === 'kh' ? 'មិនមានទិន្នន័យកកស្ទះ (ប៉ាន់ស្មាន)' : 'Traffic N/A (Est. Route)',
      shortLabel: lang === 'kh' ? 'ប៉ាន់ស្មាន' : 'Est. Only',
      detail: lang === 'kh'
        ? 'ផ្លូវប៉ាន់ស្មានបណ្តោះអាសន្ន — មិនទាន់មានទិន្នន័យស្ទះចរាចរណ៍ជាក់ស្តែង'
        : 'Straight-line estimate — live road congestion data unavailable'
    };
  }

  // Walking & cycling paths are not subject to motor-vehicle road congestion
  if (travelMode === 'WALKING' || travelMode === 'BICYCLING') {
    return {
      hasCongestion: false,
      level: 'clear',
      label: lang === 'kh' ? 'គ្មានការកកស្ទះចរាចរណ៍' : 'No Congestion',
      shortLabel: lang === 'kh' ? 'មិនស្ទះ' : 'No congestion',
      detail: lang === 'kh'
        ? 'ផ្លូវសម្រាប់ថ្មើរជើង/កង់ មិនរងផលប៉ះពាល់ពីការកកស្ទះឡាន'
        : 'Pedestrian/cycle corridor — unaffected by vehicle traffic'
    };
  }

  const isTrafficAware = 'isTrafficAware' in route ? route.isTrafficAware : true;
  const delayMins = 'delayMins' in route ? (route.delayMins || 0) : 0;

  if (!isTrafficAware) {
    return {
      hasCongestion: false,
      level: 'clear',
      label: lang === 'kh' ? 'គ្មានការកកស្ទះរាយការណ៍' : 'No Congestion Reported',
      shortLabel: lang === 'kh' ? 'មិនស្ទះ' : 'No congestion',
      detail: lang === 'kh'
        ? 'មិនមានសេចក្តីរាយការណ៍កកស្ទះលើផ្លូវនេះទេ'
        : 'Normal road flow with no congestion delay reported'
    };
  }

  if (route.trafficStatus === 'heavy') {
    const minsText = delayMins > 0 ? ` (+${delayMins}${lang === 'kh' ? 'ន' : 'm'})` : '';
    return {
      hasCongestion: true,
      level: 'heavy',
      label: lang === 'kh' ? `មានការកកស្ទះខ្លាំង${minsText}` : `Has Congestion${minsText}`,
      shortLabel: lang === 'kh' ? `ស្ទះខ្លាំង${minsText}` : `Heavy${minsText}`,
      detail: lang === 'kh'
        ? `ផ្លូវនេះមានការកកស្ទះចរាចរណ៍ខ្លាំង (យឺតប្រហែល ${delayMins || 4} នាទី)`
        : `Traffic congestion detected on this route (+${delayMins || 4} min delay)`
    };
  }

  if (route.trafficStatus === 'moderate') {
    const minsText = delayMins > 0 ? ` (+${delayMins}${lang === 'kh' ? 'ន' : 'm'})` : '';
    return {
      hasCongestion: true,
      level: 'moderate',
      label: lang === 'kh' ? `ស្ទះចរាចរណ៍មធ្យម${minsText}` : `Moderate Congestion${minsText}`,
      shortLabel: lang === 'kh' ? `ស្ទះមធ្យម${minsText}` : `Moderate${minsText}`,
      detail: lang === 'kh'
        ? `មានការកកស្ទះមធ្យមលើផ្លូវនេះ (យឺតប្រហែល ${delayMins || 1} នាទី)`
        : `Moderate road congestion along this route (+${delayMins || 1} min delay)`
    };
  }

  return {
    hasCongestion: false,
    level: 'clear',
    label: lang === 'kh' ? 'គ្មានការកកស្ទះ (ផ្លូវស្រឡះ)' : 'No Congestion (Clear)',
    shortLabel: lang === 'kh' ? 'មិនស្ទះ' : 'No congestion',
    detail: lang === 'kh'
      ? 'ផ្លូវស្រឡះល្អ គ្មានការកកស្ទះចរាចរណ៍'
      : 'Clear traffic flow — no congestion on this guided route'
  };
}

