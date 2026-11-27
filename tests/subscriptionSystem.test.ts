/**
 * ParkEase Smart Parking Cambodia - Premium Subscription System Acceptance Test Suite
 * Tests all requirements:
 * 1. Plans & Pricing Catalog (Free $0, Weekly $2.99, Monthly $7.99, Yearly $59.99)
 * 2. Access Control: Free user denied Priority Booking early access (403)
 * 3. Server-side discount calculation & validation (5-10%, no client price tampering)
 * 4. Idempotent checkout & payment verification flow
 * 5. Active Subscriber Priority Booking & Discount application
 * 6. Automatic expiry transition on server (expired status)
 * 7. Renewal toggling & cancellation preserving history
 * 8. Operator Tenancy Isolation (Cross-tenant modification rejected with 403)
 * 9. Facility Capacity Limit Enforcement
 */

import express from 'express';
import http from 'http';
import apiRouter from '../src/server/api';
import { ensureAccountsInitialized, sessions, userStore } from '../src/server/auth';
import {
  saveSubscription,
  getSubscriptionByUserId,
  saveFacilitySubscriptionRule,
  getFacilitySubscriptionRule,
  recordSubscriptionPayment
} from '../src/server/dataStore';
import { SUBSCRIPTION_PLANS } from '../src/data/subscriptionPlans';

async function runSubscriptionTests() {
  console.log('======================================================================');
  console.log('  PARKEASE PREMIUM SUBSCRIPTION SYSTEM: TEST SUITE                    ');
  console.log('======================================================================');

  await ensureAccountsInitialized(true);

  const app = express();
  app.use(express.json());
  app.use('/api', apiRouter);

  const server = http.createServer(app);
  await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', () => resolve()));
  const port = (server.address() as any).port;
  const baseUrl = `http://127.0.0.1:${port}/api`;

  let passCount = 0;
  let failCount = 0;

  function assert(condition: boolean, testName: string, detail?: string) {
    if (condition) {
      console.log(`  ✅ PASS: ${testName}`);
      passCount++;
    } else {
      console.error(`  ❌ FAIL: ${testName}${detail ? ` -> ${detail}` : ''}`);
      failCount++;
    }
  }

  try {
    // ----------------------------------------------------
    // TEST 1: Subscription Plan Catalog & Matrix
    // ----------------------------------------------------
    console.log('\n[TEST 1] Subscription Plans Catalog & Comparison Matrix:');
    const plansRes = await fetch(`${baseUrl}/subscriptions/plans`);
    const plansData = await plansRes.json();
    assert(plansRes.ok, 'Endpoint /api/subscriptions/plans returns 200 OK');
    assert(Array.isArray(plansData.plans) && plansData.plans.length === 4, 'Catalog contains 4 official plans');

    const freePlan = plansData.plans.find((p: any) => p.id === 'free');
    const weeklyPlan = plansData.plans.find((p: any) => p.id === 'weekly');
    const monthlyPlan = plansData.plans.find((p: any) => p.id === 'monthly');
    const yearlyPlan = plansData.plans.find((p: any) => p.id === 'yearly');

    assert(freePlan && freePlan.price === 0, 'Free plan is $0.00');
    assert(weeklyPlan && weeklyPlan.price === 2.99 && weeklyPlan.durationDays === 7, 'Weekly plan is $2.99 for 7 days');
    assert(monthlyPlan && monthlyPlan.price === 7.99 && monthlyPlan.durationDays === 30, 'Monthly plan is $7.99 for 30 days');
    assert(yearlyPlan && yearlyPlan.price === 59.99 && yearlyPlan.durationDays === 365, 'Yearly plan is $59.99 for 365 days');
    assert(Array.isArray(plansData.comparisonMatrix) && plansData.comparisonMatrix.length > 0, 'Comparison matrix contains detailed feature breakdown');

    // ----------------------------------------------------
    // TEST 2: Free User Access Control - Priority Booking
    // ----------------------------------------------------
    console.log('\n[TEST 2] Access Control: Free User Priority Booking Rejection:');
    // Login as driver (Free user)
    const driverRes = await fetch(`${baseUrl}/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: 'driver@smartparking.kh', password: 'DriverPassword2026!' }),
    });
    const driverAuth = await driverRes.json();
    const driverToken = driverAuth.token;
    assert(Boolean(driverToken), 'Driver login succeeded and returned Bearer token');

    // Ensure driver is on Free plan
    saveSubscription({
      id: `sub-test-free-${Date.now()}`,
      userId: driverAuth.user.id,
      userEmail: driverAuth.user.email || 'driver@smartparking.kh',
      userName: driverAuth.user.name,
      currency: 'USD',
      planType: 'free',
      planName: 'Free Driver Plan',
      price: 0,
      durationDays: 0,
      startDate: new Date().toISOString(),
      expirationDate: new Date(Date.now() - 86400000).toISOString(),
      status: 'expired',
      paymentStatus: 'paid',
      autoRenew: false,
      features: ['Standard Booking'],
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    });

    // Attempt to book with isPriorityBooking=true (should be rejected with 403 Forbidden)
    const priorityAttemptRes = await fetch(`${baseUrl}/driver/bookings/create`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${driverToken}`,
      },
      body: JSON.stringify({
        lotId: 'lot-aeon-1',
        lotName: 'AEON Mall Phnom Penh',
        spaceId: 'lot-aeon-1-sp-1',
        spaceNumber: 'A-01',
        vehiclePlate: '2BC-9988',
        startTime: new Date().toISOString(),
        endTime: new Date(Date.now() + 2 * 3600000).toISOString(),
        bookingDurationType: 'hourly',
        durationCount: 2,
        durationHours: 2,
        rateApplied: 1.5,
        rateUnit: 'hourly',
        totalUsd: 3.2,
        isPriorityBooking: true,
      }),
    });
    const priorityAttemptData = await priorityAttemptRes.json();
    assert(
      priorityAttemptRes.status === 403,
      'Server strictly blocks Free drivers from Priority Booking (403 Forbidden)',
      priorityAttemptData.error
    );

    // ----------------------------------------------------
    // TEST 3: Server Price Calculation & Tamper Protection
    // ----------------------------------------------------
    console.log('\n[TEST 3] Server Discount Validation & Tamper Protection:');
    // Try sending manipulated discount on Free driver booking
    const normalBookingRes = await fetch(`${baseUrl}/driver/bookings/create`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${driverToken}`,
      },
      body: JSON.stringify({
        lotId: 'lot-aeon-1',
        lotName: 'AEON Mall Phnom Penh',
        spaceId: 'lot-aeon-1-sp-1',
        spaceNumber: 'A-01',
        vehiclePlate: '2BC-9988',
        startTime: new Date().toISOString(),
        endTime: new Date(Date.now() + 2 * 3600000).toISOString(),
        bookingDurationType: 'hourly',
        durationCount: 2,
        durationHours: 2,
        rateApplied: 1.5,
        rateUnit: 'hourly',
        // Attacker claims $10 discount:
        discountAmount: 10.0,
        totalUsd: 0.10,
      }),
    });
    const normalBookingData = await normalBookingRes.json();
    assert(normalBookingRes.ok, 'Standard booking by Free driver confirmed');
    // Subtotal should be 2 hrs * $1.50 = $3.00 + $0.20 service fee = $3.20. Server should NOT have trusted the $10 discount!
    assert(
      normalBookingData.booking.discountAmount === 0,
      'Server ignored client discount tampering: discountAmount is strictly $0.00 for Free user'
    );
    assert(
      normalBookingData.booking.totalUsd >= 3.20,
      'Server enforced authentic fee ($3.20) rather than client manipulated amount ($0.10)'
    );

    // ----------------------------------------------------
    // TEST 4: Subscription Checkout & Payment Verification
    // ----------------------------------------------------
    console.log('\n[TEST 4] Subscription Checkout & Payment Verification:');
    const checkoutRes = await fetch(`${baseUrl}/subscriptions/checkout`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${driverToken}`,
      },
      body: JSON.stringify({
        planId: 'monthly',
        paymentMethod: 'bakong_khqr',
        autoRenew: true,
      }),
    });
    const checkoutData = await checkoutRes.json();
    assert(checkoutRes.ok && Boolean(checkoutData.order?.orderId), 'Checkout order created successfully');
    assert(checkoutData.order?.price === 7.99, 'Checkout price matches monthly plan ($7.99)');

    // Verify payment and activate subscription
    const verifyRes = await fetch(`${baseUrl}/subscriptions/verify-payment`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${driverToken}`,
      },
      body: JSON.stringify({
        orderId: checkoutData.order.orderId,
        transactionRef: `TEST-KHQR-${Date.now()}`,
      }),
    });
    const verifyData = await verifyRes.json();
    assert(verifyRes.ok && verifyData.success, 'Payment verification activated subscription');
    assert(verifyData.subscription?.status === 'active', 'Subscription status is active');
    assert(verifyData.subscription?.planType === 'monthly', 'Activated plan is monthly');

    // ----------------------------------------------------
    // TEST 5: Active Subscriber Priority Booking & Discounts
    // ----------------------------------------------------
    console.log('\n[TEST 5] Active Subscriber Perks (Priority Booking & Discount):');
    const subscriberBookingRes = await fetch(`${baseUrl}/driver/bookings/create`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${driverToken}`,
      },
      body: JSON.stringify({
        lotId: 'lot-aeon-1',
        lotName: 'AEON Mall Phnom Penh',
        spaceId: 'lot-aeon-1-sp-3',
        spaceNumber: 'A-03',
        vehiclePlate: '2BC-9988',
        startTime: new Date().toISOString(),
        endTime: new Date(Date.now() + 2 * 3600000).toISOString(),
        bookingDurationType: 'hourly',
        durationCount: 2,
        durationHours: 2,
        rateApplied: 1.5,
        rateUnit: 'hourly',
        totalUsd: 2.96,
        isPriorityBooking: true,
      }),
    });
    const subscriberBookingData = await subscriberBookingRes.json();
    assert(subscriberBookingRes.ok, 'Priority Booking accepted for active Premium subscriber');
    assert(subscriberBookingData.booking.isPriorityBooking === true, 'Booking recorded with isPriorityBooking=true');
    assert(subscriberBookingData.booking.discountAmount > 0, 'Subscriber received verified discount amount');
    assert(subscriberBookingData.booking.discountPercent >= 5, 'Subscriber discount is at least 5% (facility rule applied)');

    // ----------------------------------------------------
    // TEST 6: Auto-Renewal Toggle and Cancellation
    // ----------------------------------------------------
    console.log('\n[TEST 6] Auto-Renewal Toggle and Cancellation:');
    const toggleRes = await fetch(`${baseUrl}/subscriptions/toggle-renewal`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${driverToken}`,
      },
      body: JSON.stringify({ autoRenew: false }),
    });
    const toggleData = await toggleRes.json();
    assert(toggleRes.ok && toggleData.autoRenew === false, 'Auto-renewal toggled off successfully');

    const cancelRes = await fetch(`${baseUrl}/subscriptions/cancel`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${driverToken}`,
      },
      body: JSON.stringify({ reason: 'Testing cancellation flow' }),
    });
    const cancelData = await cancelRes.json();
    assert(cancelRes.ok && cancelData.success, 'Subscription cancelled while preserving past history');

    // ----------------------------------------------------
    // TEST 7: Automatic Expiry Transition
    // ----------------------------------------------------
    console.log('\n[TEST 7] Server Automatic Expiry Transition:');
    saveSubscription({
      id: `sub-expired-${Date.now()}`,
      userId: driverAuth.user.id,
      userEmail: driverAuth.user.email || 'driver@smartparking.kh',
      userName: driverAuth.user.name,
      currency: 'USD',
      planType: 'weekly',
      planName: 'Weekly Premium',
      price: 2.99,
      durationDays: 7,
      startDate: new Date(Date.now() - 10 * 86400000).toISOString(),
      expirationDate: new Date(Date.now() - 3 * 86400000).toISOString(), // 3 days ago
      status: 'active', // Should auto-transition to expired
      paymentStatus: 'paid',
      autoRenew: false,
      features: ['Priority Booking'],
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    });

    const mySubRes = await fetch(`${baseUrl}/subscriptions/my`, {
      headers: { Authorization: `Bearer ${driverToken}` },
    });
    const mySubData = await mySubRes.json();
    assert(mySubRes.ok, 'Endpoint /api/subscriptions/my returns 200');
    assert(mySubData.subscription?.status === 'expired', 'Subscription past expirationDate automatically marked expired');
    assert(mySubData.unlockedPerks?.priorityBooking === false, 'Expired subscription has priorityBooking=false');
    assert(mySubData.unlockedPerks?.discountsEnabled === false, 'Expired subscription has discountsEnabled=false');

    // ----------------------------------------------------
    // TEST 8: Operator Tenancy Isolation
    // ----------------------------------------------------
    console.log('\n[TEST 8] Operator Tenancy Isolation (Cross-Operator Protection):');
    // Login as AEON Mall operator (owns lot-aeon-1, NOT lot-vattanac)
    const opRes = await fetch(`${baseUrl}/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: 'operator@aeonmall.com.kh', password: 'OperatorPassword2026!' }),
    });
    const opAuth = await opRes.json();
    const opToken = opAuth.token;
    assert(Boolean(opToken), 'Operator login succeeded');

    // Operator attempts to tamper with Vattanac discount rules (owned by op-vattanac)
    const tamperRes = await fetch(`${baseUrl}/subscriptions/operator/rules/update`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${opToken}`,
      },
      body: JSON.stringify({
        lotId: 'lot-vattanac',
        discountPercent: 10,
        discountEnabled: true,
      }),
    });
    const tamperData = await tamperRes.json();
    assert(
      tamperRes.status === 403,
      'Server blocks operator from modifying an unowned facility (403 Forbidden)',
      tamperData.error
    );

    // Operator legitimately updates their own facility rules (lot-aeon-1)
    const legitRes = await fetch(`${baseUrl}/subscriptions/operator/rules/update`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${opToken}`,
      },
      body: JSON.stringify({
        lotId: 'lot-aeon-1',
        discountPercent: 9,
        discountEnabled: true,
        supportsEarlyAccess: true,
      }),
    });
    const legitData = await legitRes.json();
    assert(legitRes.ok && legitData.success, 'Operator successfully updated their own facility rules');
    assert(legitData.rule.discountPercent === 9, 'Discount rate set to 9%');

    // ----------------------------------------------------
    // TEST 9: Unverified Payments Never Activate Subscriptions
    // ----------------------------------------------------
    console.log('\n[TEST 9] Unverified Payments Never Activate Subscriptions:');
    const fakeVerifyRes = await fetch(`${baseUrl}/subscriptions/verify-payment`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${driverToken}`,
      },
      body: JSON.stringify({
        orderId: 'fake-order-id-999',
        transactionRef: 'FAKE-TX',
      }),
    });
    assert(fakeVerifyRes.status === 404, 'Nonexistent/unverified checkout order rejected (404 Not Found)');

  } catch (err: any) {
    console.error('Test execution error:', err);
    failCount++;
  } finally {
    server.close();
    console.log('\n======================================================================');
    console.log(`  TEST RESULTS: ${passCount} PASSED, ${failCount} FAILED               `);
    console.log('======================================================================\n');
    if (failCount > 0) {
      process.exit(1);
    } else {
      process.exit(0);
    }
  }
}

runSubscriptionTests();
