/**
 * Multi-Duration Booking & Pricing System - Test Verification Suite
 * Tests Hourly, Daily, Weekly, and Monthly bookings, Month-End calculations,
 * Availability, Capacity Limits, Concurrency, Extensions, and Cancellations.
 */

import express from 'express';
import http from 'http';
import apiRouter, { bookingStore } from '../src/server/api';
import { ensureAccountsInitialized } from '../src/server/auth';
import {
  addCalendarMonths,
  calculateDurationEnd,
  calculateMultiDurationFee,
  checkSpaceAvailability,
  checkLotCapacityAvailability,
  formatCurrency,
  getDurationLabel
} from '../src/utils/pricingCalculator';
import { INITIAL_PARKING_LOTS } from '../src/data/seedData';
import { ParkingLot } from '../src/types';

async function runMultiDurationTests() {
  console.log('======================================================================');
  console.log('  PARKEASE MULTI-DURATION BOOKING & AVAILABILITY ACCEPTANCE SUITE    ');
  console.log('======================================================================');

  await ensureAccountsInitialized(true);

  // Spin up test Express server
  const app = express();
  app.use(express.json());
  app.use('/api', apiRouter);

  const server = http.createServer(app);
  await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', () => resolve()));
  const port = (server.address() as any).port;
  const baseUrl = `http://127.0.0.1:${port}/api`;

  try {
    // -------------------------------------------------------------------------
    // TEST 1: Calendar-Month & Weekly Duration Arithmetic
    // -------------------------------------------------------------------------
    console.log('\n[TEST 1] Calendar-Month & Weekly Duration Arithmetic:');

    // 1a. Weekly booking (exactly 7 days per week)
    const weekStart = new Date('2026-03-01T10:00:00.000Z');
    const oneWeekEnd = calculateDurationEnd(weekStart, 'weekly', 1);
    const expectedOneWeekEnd = new Date('2026-03-08T10:00:00.000Z');
    if (oneWeekEnd.getTime() !== expectedOneWeekEnd.getTime()) {
      throw new Error(`Weekly 1-week calculation mismatch: expected ${expectedOneWeekEnd.toISOString()}, got ${oneWeekEnd.toISOString()}`);
    }
    const twoWeeksEnd = calculateDurationEnd(weekStart, 'weekly', 2);
    const expectedTwoWeeksEnd = new Date('2026-03-15T10:00:00.000Z');
    if (twoWeeksEnd.getTime() !== expectedTwoWeeksEnd.getTime()) {
      throw new Error(`Weekly 2-week calculation mismatch: expected ${expectedTwoWeeksEnd.toISOString()}, got ${twoWeeksEnd.toISOString()}`);
    }
    console.log('  ✓ Weekly calculation: 1 week = 7 days, 2 weeks = 14 days verified');

    // 1b. Month-end clamping: Jan 31 -> Feb 28 (in non-leap year 2027)
    const jan31 = new Date('2027-01-31T14:30:00.000Z');
    const febEnd = addCalendarMonths(jan31, 1);
    if (febEnd.getUTCFullYear() !== 2027 || febEnd.getUTCMonth() !== 1 || febEnd.getUTCDate() !== 28) {
      throw new Error(`Jan 31 + 1 month failed: expected 2027-02-28, got ${febEnd.toISOString()}`);
    }
    if (febEnd.getUTCHours() !== 14 || febEnd.getUTCMinutes() !== 30) {
      throw new Error(`Jan 31 + 1 month altered time: expected 14:30, got ${febEnd.getUTCHours()}:${febEnd.getUTCMinutes()}`);
    }
    console.log('  ✓ Month-end clamping: Jan 31 -> Feb 28 preserved time verified');

    // 1c. Month-end clamping: Leap year Jan 31 2028 -> Feb 29 2028
    const jan31Leap = new Date('2028-01-31T09:00:00.000Z');
    const febLeapEnd = addCalendarMonths(jan31Leap, 1);
    if (febLeapEnd.getUTCFullYear() !== 2028 || febLeapEnd.getUTCMonth() !== 1 || febLeapEnd.getUTCDate() !== 29) {
      throw new Error(`Leap year Jan 31 + 1 month failed: expected 2028-02-29, got ${febLeapEnd.toISOString()}`);
    }
    console.log('  ✓ Leap year handling: Jan 31 2028 -> Feb 29 2028 verified');

    // 1d. Month-end clamping: Aug 31 -> Sep 30
    const aug31 = new Date('2026-08-31T11:15:00.000Z');
    const sepEnd = addCalendarMonths(aug31, 1);
    if (sepEnd.getUTCFullYear() !== 2026 || sepEnd.getUTCMonth() !== 8 || sepEnd.getUTCDate() !== 30) {
      throw new Error(`Aug 31 + 1 month failed: expected 2026-09-30, got ${sepEnd.toISOString()}`);
    }
    console.log('  ✓ Month-end clamping: Aug 31 -> Sep 30 verified');

    // 1e. March 31 -> April 30
    const mar31 = new Date('2026-03-31T08:00:00.000Z');
    const aprEnd = calculateDurationEnd(mar31, 'monthly', 1);
    if (aprEnd.getUTCDate() !== 30 || aprEnd.getUTCMonth() !== 3) {
      throw new Error(`Mar 31 + 1 month failed: expected Apr 30, got ${aprEnd.toISOString()}`);
    }
    console.log('  ✓ Month-end clamping: Mar 31 -> Apr 30 verified');

    // -------------------------------------------------------------------------
    // TEST 2: Dynamic Multi-Duration Pricing & Unconfigured Rate Handling
    // -------------------------------------------------------------------------
    console.log('\n[TEST 2] Dynamic Multi-Duration Pricing & Unconfigured Rate Rejection:');

    const aeonLot = INITIAL_PARKING_LOTS.find((l) => l.id === 'lot-aeon-1')!;
    if (!aeonLot || !aeonLot.weeklyRate || !aeonLot.monthlyRate) {
      throw new Error('lot-aeon-1 missing configured weekly or monthly rate in seed data');
    }

    // 2a. Hourly pricing
    const fee1h = calculateMultiDurationFee(aeonLot, 'hourly', 3, false);
    if (fee1h.rateApplied !== aeonLot.hourlyRate || fee1h.totalAmount !== Math.round((3 * aeonLot.hourlyRate + 0.20) * 100) / 100) {
      throw new Error(`Hourly fee calculation mismatch: ${JSON.stringify(fee1h)}`);
    }
    console.log(`  ✓ Hourly calculation: 3h @ $${aeonLot.hourlyRate} = $${fee1h.totalAmount}`);

    // 2b. Daily pricing
    const feeDaily = calculateMultiDurationFee(aeonLot, 'daily', 2, false);
    if (feeDaily.rateApplied !== aeonLot.dailyRate || feeDaily.subtotal !== (aeonLot.dailyRate || 0) * 2) {
      throw new Error(`Daily fee calculation mismatch: ${JSON.stringify(feeDaily)}`);
    }
    console.log(`  ✓ Daily calculation: 2d @ $${aeonLot.dailyRate} = $${feeDaily.totalAmount}`);

    // 2c. Weekly pricing
    const feeWeekly = calculateMultiDurationFee(aeonLot, 'weekly', 2, false);
    if (feeWeekly.rateApplied !== aeonLot.weeklyRate || feeWeekly.subtotal !== (aeonLot.weeklyRate || 0) * 2) {
      throw new Error(`Weekly fee calculation mismatch: ${JSON.stringify(feeWeekly)}`);
    }
    console.log(`  ✓ Weekly calculation: 2w @ $${aeonLot.weeklyRate} = $${feeWeekly.totalAmount}`);

    // 2d. Monthly pricing
    const feeMonthly = calculateMultiDurationFee(aeonLot, 'monthly', 1, false);
    if (feeMonthly.rateApplied !== aeonLot.monthlyRate || feeMonthly.subtotal !== (aeonLot.monthlyRate || 0)) {
      throw new Error(`Monthly fee calculation mismatch: ${JSON.stringify(feeMonthly)}`);
    }
    console.log(`  ✓ Monthly calculation: 1mo @ $${aeonLot.monthlyRate} = $${feeMonthly.totalAmount}`);

    // 2e. Unconfigured Rate: lot-metro-mall has NO monthly rate
    const metroLot = INITIAL_PARKING_LOTS.find((l) => l.id === 'lot-metro-mall')!;
    const unconfiguredCheck = calculateMultiDurationFee(metroLot, 'monthly', 1, false);
    if (unconfiguredCheck.hasConfiguredRate !== false || !unconfiguredCheck.rateErrorMessage) {
      throw new Error('Unconfigured monthly rate was not rejected as expected');
    }
    console.log(`  ✓ Unconfigured rate rejected with clear message: "${unconfiguredCheck.rateErrorMessage}"`);

    // 2f. Currency formatting consistency
    const usdStr = formatCurrency(25.5, 'USD');
    const khrStr = formatCurrency(25.5, 'KHR');
    if (!usdStr.startsWith('$25.50') || !khrStr.includes('៛')) {
      throw new Error(`Currency formatting mismatch: USD=${usdStr}, KHR=${khrStr}`);
    }
    console.log(`  ✓ Currency formatting: USD="${usdStr}", KHR="${khrStr}"`);

    // -------------------------------------------------------------------------
    // TEST 3: Availability & Capacity Conflict Validation
    // -------------------------------------------------------------------------
    console.log('\n[TEST 3] Frontend & Backend Availability & Capacity Checks:');

    const testSpaceId = 'sp-test-conflict-01';
    const mockBookings = [
      {
        id: 'BK-TEST-01',
        lotId: 'lot-city-center',
        spaceId: testSpaceId,
        startTime: '2026-05-10T10:00:00.000Z',
        endTime: '2026-05-17T10:00:00.000Z', // 1 week
        status: 'active' as const
      }
    ];

    // Overlapping timeframe should be unavailable
    const overlapAvail = checkSpaceAvailability(
      testSpaceId,
      new Date('2026-05-12T00:00:00.000Z').getTime(),
      new Date('2026-05-14T00:00:00.000Z').getTime(),
      mockBookings as any
    );
    if (overlapAvail.isAvailable) {
      throw new Error('Overlapping booking was incorrectly reported as available');
    }
    console.log('  ✓ Space overlap check: Conflict detected within booking window');

    // Non-overlapping timeframe should be available
    const nonOverlapAvail = checkSpaceAvailability(
      testSpaceId,
      new Date('2026-05-18T00:00:00.000Z').getTime(),
      new Date('2026-05-25T00:00:00.000Z').getTime(),
      mockBookings as any
    );
    if (!nonOverlapAvail.isAvailable) {
      throw new Error('Non-overlapping booking was incorrectly reported as unavailable');
    }
    console.log('  ✓ Space non-overlap check: Available outside booking window');

    // Capacity limit check
    const capacityCheckFull = checkLotCapacityAvailability(
      'lot-city-center',
      1, // capacity of only 1
      new Date('2026-05-12T00:00:00.000Z').getTime(),
      new Date('2026-05-14T00:00:00.000Z').getTime(),
      mockBookings as any
    );
    if (capacityCheckFull.isAvailable) {
      throw new Error('Facility capacity limit check failed to report facility full');
    }
    console.log('  ✓ Facility capacity check: Correctly rejects when facility capacity reached');

    // -------------------------------------------------------------------------
    // TEST 4: Live Backend API Multi-Duration Bookings
    // -------------------------------------------------------------------------
    console.log('\n[TEST 4] Live Server Backend Multi-Duration Booking Endpoints:');

    // Authenticate test driver
    const driverEmail = `test_driver_${Date.now()}@parkease.kh`;
    const regRes = await fetch(`${baseUrl}/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: 'Vannak Kem',
        email: driverEmail,
        password: 'DriverPassword2026!',
        phone: '+855 12 999 111',
        vehiclePlate: '2AB-1111'
      })
    });
    const regData = await regRes.json();
    const driverToken = regData.token;
    if (!driverToken) {
      throw new Error(`Failed to authenticate driver for testing: ${JSON.stringify(regData)}`);
    }
    const authHeaders = {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${driverToken}`
    };

    // 4a. Check Availability endpoint
    const checkRes = await fetch(`${baseUrl}/driver/bookings/check-availability`, {
      method: 'POST',
      headers: authHeaders,
      body: JSON.stringify({
        lotId: 'lot-riverfront',
        spaceNumber: 'RIV-01',
        startTime: '2026-06-01T08:00:00.000Z',
        endTime: '2026-06-08T08:00:00.000Z'
      })
    });
    const checkData = await checkRes.json();
    if (!checkRes.ok || !checkData.isAvailable) {
      throw new Error(`Availability check API failed: ${JSON.stringify(checkData)}`);
    }
    console.log('  ✓ POST /api/driver/bookings/check-availability succeeded');

    // 4b. Create Weekly Booking via API
    const weeklyRes = await fetch(`${baseUrl}/driver/bookings/create`, {
      method: 'POST',
      headers: authHeaders,
      body: JSON.stringify({
        lotId: 'lot-riverfront',
        lotName: 'Phnom Penh Riverfront Garage',
        spaceNumber: 'RIV-01',
        vehiclePlate: '2AB-1111',
        startTime: '2026-06-01T08:00:00.000Z',
        endTime: '2026-06-08T08:00:00.000Z',
        bookingDurationType: 'weekly',
        durationCount: 1,
        totalUsd: 80.0
      })
    });
    const weeklyData = await weeklyRes.json();
    if (!weeklyRes.ok || !weeklyData.success || !weeklyData.booking) {
      throw new Error(`Create weekly booking API failed: ${JSON.stringify(weeklyData)}`);
    }
    const weeklyBookingId = weeklyData.booking.id;
    console.log(`  ✓ Created Weekly booking ${weeklyBookingId} via API`);

    // 4c. Overlap Prevention via API: attempting booking on same bay during overlapping period must return 409
    const conflictRes = await fetch(`${baseUrl}/driver/bookings/create`, {
      method: 'POST',
      headers: authHeaders,
      body: JSON.stringify({
        lotId: 'lot-riverfront',
        lotName: 'Phnom Penh Riverfront Garage',
        spaceNumber: 'RIV-01',
        vehiclePlate: '2CD-2222',
        startTime: '2026-06-03T10:00:00.000Z',
        endTime: '2026-06-05T10:00:00.000Z',
        bookingDurationType: 'daily',
        durationCount: 2,
        totalUsd: 28.0
      })
    });
    if (conflictRes.status !== 409) {
      throw new Error(`Expected 409 Conflict for overlapping bay booking, got ${conflictRes.status}`);
    }
    const conflictData = await conflictRes.json();
    console.log(`  ✓ Overlap rejected with 409 Conflict: "${conflictData.error}"`);

    // 4d. Create Monthly Booking with Month-End Calendar Arithmetic
    const monthlyRes = await fetch(`${baseUrl}/driver/bookings/create`, {
      method: 'POST',
      headers: authHeaders,
      body: JSON.stringify({
        lotId: 'lot-riverfront',
        lotName: 'Phnom Penh Riverfront Garage',
        spaceNumber: 'RIV-02',
        vehiclePlate: '2EF-3333',
        startTime: '2026-01-31T09:00:00.000Z',
        endTime: '2026-02-28T09:00:00.000Z',
        bookingDurationType: 'monthly',
        durationCount: 1,
        totalUsd: 260.0
      })
    });
    const monthlyData = await monthlyRes.json();
    if (!monthlyRes.ok || !monthlyData.success) {
      throw new Error(`Create monthly booking failed: ${JSON.stringify(monthlyData)}`);
    }
    console.log(`  ✓ Created Monthly booking with Jan 31 -> Feb 28 month-end handling`);

    // 4e. Unconfigured Rate Rejection via API: lot-metro-mall monthly booking must be rejected
    const unconfRes = await fetch(`${baseUrl}/driver/bookings/create`, {
      method: 'POST',
      headers: authHeaders,
      body: JSON.stringify({
        lotId: 'lot-metro-mall',
        lotName: 'Phnom Penh Metro Mall Underground',
        spaceNumber: 'MET-01',
        vehiclePlate: '2GH-4444',
        startTime: '2026-07-01T08:00:00.000Z',
        endTime: '2026-08-01T08:00:00.000Z',
        bookingDurationType: 'monthly',
        durationCount: 1,
        totalUsd: 200.0
      })
    });
    if (unconfRes.status !== 400) {
      throw new Error(`Expected 400 Bad Request for unconfigured monthly rate at lot-metro-mall, got ${unconfRes.status}`);
    }
    const unconfData = await unconfRes.json();
    console.log(`  ✓ Unconfigured rate rejected by backend API with 400: "${unconfData.error}"`);

    // -------------------------------------------------------------------------
    // TEST 5: Simultaneous / Concurrency-Safe Booking Requests
    // -------------------------------------------------------------------------
    console.log('\n[TEST 5] Concurrency & Simultaneous Booking Requests:');

    const simultaneousTimeStart = '2026-09-01T12:00:00.000Z';
    const simultaneousTimeEnd = '2026-09-08T12:00:00.000Z';
    const targetBay = 'RIV-03';

    // Fire 2 simultaneous requests for the exact same bay and timeframe
    const [req1, req2] = await Promise.all([
      fetch(`${baseUrl}/driver/bookings/create`, {
        method: 'POST',
        headers: authHeaders,
        body: JSON.stringify({
          lotId: 'lot-riverfront',
          lotName: 'Phnom Penh Riverfront Garage',
          spaceNumber: targetBay,
          vehiclePlate: '2IJ-5555',
          startTime: simultaneousTimeStart,
          endTime: simultaneousTimeEnd,
          bookingDurationType: 'weekly',
          durationCount: 1,
          totalUsd: 80.0
        })
      }),
      fetch(`${baseUrl}/driver/bookings/create`, {
        method: 'POST',
        headers: authHeaders,
        body: JSON.stringify({
          lotId: 'lot-riverfront',
          lotName: 'Phnom Penh Riverfront Garage',
          spaceNumber: targetBay,
          vehiclePlate: '2KL-6666',
          startTime: simultaneousTimeStart,
          endTime: simultaneousTimeEnd,
          bookingDurationType: 'weekly',
          durationCount: 1,
          totalUsd: 80.0
        })
      })
    ]);

    const statuses = [req1.status, req2.status].sort();
    if (statuses[0] !== 201 || statuses[1] !== 409) {
      throw new Error(`Concurrency mutex failed! Expected one 201 and one 409, but received [${statuses[0]}, ${statuses[1]}]`);
    }
    console.log('  ✓ Simultaneous booking mutex lock verified: Exactly one request succeeded (201 Created), other was rejected (409 Conflict)');

    // -------------------------------------------------------------------------
    // TEST 6: Booking Extension & Cancellation
    // -------------------------------------------------------------------------
    console.log('\n[TEST 6] Booking Extension & Cancellation Integrity:');

    // 6a. Extend the weekly booking created in 4b by another 1 week
    const extRes = await fetch(`${baseUrl}/driver/bookings/extend`, {
      method: 'POST',
      headers: authHeaders,
      body: JSON.stringify({
        bookingId: weeklyBookingId,
        durationType: 'weekly',
        durationCount: 1,
        additionalMinutes: 7 * 24 * 60,
        additionalCost: 80.0,
        newEndTime: '2026-06-15T08:00:00.000Z'
      })
    });
    const extData = await extRes.json();
    if (!extRes.ok || !extData.success) {
      throw new Error(`Booking extension failed: ${JSON.stringify(extData)}`);
    }
    console.log(`  ✓ Extended booking ${weeklyBookingId} to new end time 2026-06-15`);

    // 6b. Verify extension conflict detection: trying to extend into another booking window
    // First, create a blocking reservation on bay RIV-01 for June 20 - June 25
    await fetch(`${baseUrl}/driver/bookings/create`, {
      method: 'POST',
      headers: authHeaders,
      body: JSON.stringify({
        lotId: 'lot-riverfront',
        lotName: 'Phnom Penh Riverfront Garage',
        spaceNumber: 'RIV-01',
        vehiclePlate: '2MN-7777',
        startTime: '2026-06-20T08:00:00.000Z',
        endTime: '2026-06-25T08:00:00.000Z',
        bookingDurationType: 'daily',
        durationCount: 5,
        totalUsd: 70.0
      })
    });

    // Now attempt to extend weeklyBookingId past June 20 (to June 22) - should return 409 Conflict
    const badExtRes = await fetch(`${baseUrl}/driver/bookings/extend`, {
      method: 'POST',
      headers: authHeaders,
      body: JSON.stringify({
        bookingId: weeklyBookingId,
        durationType: 'weekly',
        durationCount: 1,
        additionalMinutes: 7 * 24 * 60,
        additionalCost: 80.0,
        newEndTime: '2026-06-22T08:00:00.000Z'
      })
    });
    if (badExtRes.status !== 409) {
      throw new Error(`Expected 409 Conflict for extension overlapping existing booking, got ${badExtRes.status}`);
    }
    console.log('  ✓ Extension conflict rejected with 409 Conflict when overlapping subsequent reservation');

    // 6c. Cancellation release
    const cancelRes = await fetch(`${baseUrl}/driver/bookings/cancel`, {
      method: 'POST',
      headers: authHeaders,
      body: JSON.stringify({ bookingId: weeklyBookingId })
    });
    const cancelData = await cancelRes.json();
    if (!cancelRes.ok || !cancelData.success) {
      throw new Error(`Booking cancellation failed: ${JSON.stringify(cancelData)}`);
    }
    console.log(`  ✓ Cancelled booking ${weeklyBookingId}; bay released`);

    // 6d. Verify cancelled bay is now bookable during the previously held timeframe
    const rebookRes = await fetch(`${baseUrl}/driver/bookings/create`, {
      method: 'POST',
      headers: authHeaders,
      body: JSON.stringify({
        lotId: 'lot-riverfront',
        lotName: 'Phnom Penh Riverfront Garage',
        spaceNumber: 'RIV-01',
        vehiclePlate: '2OP-8888',
        startTime: '2026-06-01T08:00:00.000Z',
        endTime: '2026-06-08T08:00:00.000Z',
        bookingDurationType: 'weekly',
        durationCount: 1,
        totalUsd: 80.0
      })
    });
    if (!rebookRes.ok) {
      const err = await rebookRes.json();
      throw new Error(`Rebooking cancelled bay failed: ${JSON.stringify(err)}`);
    }
    console.log('  ✓ Cancelled space immediately available for rebooking without ghost conflicts');

    console.log('\n======================================================================');
    console.log('  ALL MULTI-DURATION BOOKING ACCEPTANCE TESTS PASSED (100% SUCCESS)    ');
    console.log('======================================================================\n');
  } finally {
    server.close();
  }
}

runMultiDurationTests().catch((err) => {
  console.error('\n❌ MULTI-DURATION ACCEPTANCE TESTS FAILED:');
  console.error(err);
  process.exit(1);
});
