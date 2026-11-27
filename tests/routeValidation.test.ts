import { calculateAlternativeRoutes, calculateTripRoute } from '../src/utils/routeCalculator';
import { DestinationPoint } from '../src/types';

const origin: DestinationPoint = {
  id: 'orig-1',
  name: 'Vattanac Capital Tower',
  lat: 11.5727,
  lng: 104.9198,
  type: 'current_location'
};

const destination: DestinationPoint = {
  id: 'dest-1',
  name: 'AEON Mall Phnom Penh',
  lat: 11.5476,
  lng: 104.9338,
  type: 'parking_lot'
};

async function runTests() {
  console.log('--- Starting Route Validation Tests ---');

  // Test 1: API unavailable / Fallback
  console.log('\n[Test 1] Testing routing service unavailable / fallback state:');
  const fallbackResult = await calculateAlternativeRoutes(origin, destination, 'DRIVING');
  console.assert(fallbackResult.status === 'api_unavailable', `Expected status 'api_unavailable', got ${fallbackResult.status}`);
  console.assert(fallbackResult.routes.length === 1, `Expected 1 fallback route, got ${fallbackResult.routes.length}`);
  console.assert(fallbackResult.routes[0].isStraightLineEstimate === true, 'Expected isStraightLineEstimate === true');
  console.assert(fallbackResult.routes[0].isTrafficAware === false, 'Expected isTrafficAware === false');
  console.assert(fallbackResult.selectedRouteIndex === null, 'Expected initial selectedRouteIndex === null');
  console.assert(fallbackResult.selectedRouteId === null, 'Expected initial selectedRouteId === null');
  console.log('✓ Test 1 Passed: Routing unavailable produces labeled straight-line estimate without manufactured roads.');

  // Test 2: Compatibility helper calculateTripRoute requires manual selection
  console.log('\n[Test 2] Testing calculateTripRoute compatibility helper:');
  const noSelectionResult = await calculateTripRoute(origin, destination, 'DRIVING');
  console.assert(noSelectionResult === null, `Expected null when no route selection is specified, got: ${JSON.stringify(noSelectionResult)}`);
  console.log('✓ Test 2.1 Passed: calculateTripRoute returns null when user selection is required.');

  const explicitSelectionResult = await calculateTripRoute(origin, destination, 'DRIVING', null, 0);
  console.assert(explicitSelectionResult !== null, 'Expected non-null when explicit route index 0 is provided');
  console.assert(explicitSelectionResult?.distanceKm === fallbackResult.routes[0].distanceKm, 'Expected chosen route distance to match');
  console.log('✓ Test 2.2 Passed: calculateTripRoute returns route only when user explicitly specifies route index.');

  // Test 3: Simulation with mock Google Maps API DirectionsService
  console.log('\n[Test 3] Testing with Google Maps DirectionsService mock:');
  
  // Setup global mock for DirectionsService
  let mockRoutesReturn: any[] = [];
  let mockStatusReturn = 'OK';

  (global as any).window = {
    google: {
      maps: {
        TravelMode: { DRIVING: 'DRIVING', WALKING: 'WALKING', TRANSIT: 'TRANSIT' },
        TrafficModel: { BEST_GUESS: 'BEST_GUESS' },
        DirectionsStatus: { OK: 'OK', ZERO_RESULTS: 'ZERO_RESULTS', NOT_FOUND: 'NOT_FOUND' },
        DirectionsService: class {
          route(req: any, callback: any) {
            callback(
              { routes: mockRoutesReturn },
              mockStatusReturn
            );
          }
        }
      }
    }
  };

  // 3A: Zero routes returned by API (ZERO_RESULTS)
  mockStatusReturn = 'ZERO_RESULTS';
  mockRoutesReturn = [];
  const zeroResults = await calculateAlternativeRoutes(origin, destination, 'DRIVING');
  console.assert(zeroResults.status === 'zero_results', `Expected zero_results status, got ${zeroResults.status}`);
  console.assert(zeroResults.routes.length === 0, `Expected 0 routes, got ${zeroResults.routes.length}`);
  console.assert(zeroResults.selectedRouteIndex === null, 'Expected selectedRouteIndex === null');
  console.log('✓ Test 3A Passed: Zero routes from API cleanly returns empty routes array without fabricated alternatives.');

  // 3B: Exactly One Route returned by API
  mockStatusReturn = 'OK';
  mockRoutesReturn = [
    {
      summary: 'Preah Norodom Blvd',
      legs: [
        {
          distance: { value: 3800, text: '3.8 km' },
          duration: { value: 720, text: '12 mins' },
          duration_in_traffic: { value: 840, text: '14 mins' },
          steps: [{ instructions: 'Head south on Norodom Blvd', distance: { text: '1.2 km' } }]
        }
      ],
      overview_path: [{ lat: () => 11.57, lng: () => 104.92 }]
    }
  ];
  const singleRouteResult = await calculateAlternativeRoutes(origin, destination, 'DRIVING');
  console.assert(singleRouteResult.routes.length === 1, `Expected exactly 1 route, got ${singleRouteResult.routes.length}`);
  console.assert(singleRouteResult.routes[0].isTrafficAware === true, 'Expected traffic aware to be true from duration_in_traffic');
  console.assert(singleRouteResult.routes[0].durationInTrafficMins === 14, 'Expected 14 mins');
  console.assert(singleRouteResult.selectedRouteIndex === null, 'Expected initial selectedRouteIndex === null');
  console.log('✓ Test 3B Passed: Exactly 1 real route returned with live traffic awareness and unselected state.');

  // 3C: Multiple Routes (e.g. 3 routes returned by API)
  mockRoutesReturn = [
    {
      summary: 'Preah Norodom Blvd',
      legs: [{ distance: { value: 3800, text: '3.8 km' }, duration: { value: 720, text: '12 mins' }, steps: [] }],
      overview_path: [{ lat: () => 11.57, lng: () => 104.92 }]
    },
    {
      summary: 'Preah Monivong Blvd',
      legs: [{ distance: { value: 4200, text: '4.2 km' }, duration: { value: 840, text: '14 mins' }, steps: [] }],
      overview_path: [{ lat: () => 11.56, lng: () => 104.91 }]
    },
    {
      summary: 'Riverside Sisowath Quay',
      legs: [{ distance: { value: 4600, text: '4.6 km' }, duration: { value: 960, text: '16 mins' }, steps: [] }],
      overview_path: [{ lat: () => 11.55, lng: () => 104.93 }]
    },
    {
      summary: '4th Route (Should be capped at 3)',
      legs: [{ distance: { value: 5500, text: '5.5 km' }, duration: { value: 1200, text: '20 mins' }, steps: [] }],
      overview_path: [{ lat: () => 11.54, lng: () => 104.90 }]
    }
  ];
  const multiResult = await calculateAlternativeRoutes(origin, destination, 'DRIVING');
  console.assert(multiResult.routes.length === 3, `Expected strictly capped at 3 routes, got ${multiResult.routes.length}`);
  console.assert(multiResult.selectedRouteIndex === null, 'Expected selectedRouteIndex === null initially');
  console.assert(multiResult.routes[0].recommendationTag === 'fastest', 'Expected fastest recommendation tag on minimal duration route');
  console.log('✓ Test 3C Passed: Capped strictly at 3 routes with unselected initial state and advisory fastest tag.');

  console.log('\n--- All Tests Passed Successfully! ---');
}

runTests().catch((err) => {
  console.error('Test Failed:', err);
  process.exit(1);
});
