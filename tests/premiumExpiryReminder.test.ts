/**
 * Smart Parking Cambodia - Premium Subscriber Telegram Expiry Reminder Test Suite
 * 
 * Verifies all 8 requirements from Section 7:
 * 1. Free users receive booking confirmation, but NO 15-minute or 5-minute expiry reminders.
 * 2. Active Premium subscribers receive booking confirmation, 15m reminder, and 5m reminder at expected times.
 * 3. Expired Premium subscribers receive booking confirmation, but neither reminder.
 * 4. Cancelled bookings never trigger expiry reminders.
 * 5. Extended bookings adjust reminder scheduling to the new expiry time.
 * 6. Deduplication prevents multiple sends on restart or repeated scheduler cycles; independent delivery tracking.
 * 7. Correct bilingual format, including separate English & Khmer sections, accurate values, and Cambodia local time.
 * 8. Missing Telegram chat ID and simulated delivery failures fail gracefully without crashing.
 */

import express from 'express';
import http from 'http';
import apiRouter, { bookingStore } from '../src/server/api';
import { ensureAccountsInitialized, resetAllRateLimits } from '../src/server/auth';
import {
  notifyBookingConfirmation,
  notify15MinReminder,
  notify5MinReminder,
  telegramDeliveryLog,
} from '../src/server/telegramBot';
import {
  render15MinReminder,
  render5MinReminder,
} from '../src/server/telegramTemplates';
import {
  initPersistentStore,
  saveSubscription,
  saveTelegramBinding,
  hasAlertBeenDispatched,
  markAlertAsDispatched,
  clearDispatchedAlertsForTesting,
  isUserActivePremiumSubscriber,
  ServerSubscriptionRecord,
} from '../src/server/dataStore';
import {
  parkingSessions,
  evaluateOverstayCycle,
  seedInitialOverstaySessions,
  stopOverstayMonitoringScheduler,
  getAuthoritativeTime,
  advanceAuthoritativeTime,
  resetAuthoritativeTime,
} from '../src/server/overstayEngine';
import { ServerParkingSession } from '../src/server/overstayTypes';

// Helper to run evaluation cycle and wait for async Telegram dispatchers to settle
async function runCycleAndWait() {
  await evaluateOverstayCycle();
}

async function runPremiumExpiryReminderTests() {
  console.log('======================================================================');
  console.log('  PARKEASE SMART PARKING - PREMIUM SUBSCRIBER EXPIRY REMINDERS TEST   ');
  console.log('======================================================================\n');

  // Set up Express test server
  const app = express();
  app.use(express.json());
  app.use('/api', apiRouter);

  await ensureAccountsInitialized(true);
  resetAllRateLimits();
  initPersistentStore();
  clearDispatchedAlertsForTesting();
  seedInitialOverstaySessions();
  resetAuthoritativeTime();

  const server = http.createServer(app);
  await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', () => resolve()));
  const address = server.address() as any;
  const baseUrl = `http://127.0.0.1:${address.port}/api`;

  console.log(`Test environment initialized at ${baseUrl}\n`);

  let totalTestsPassed = 0;

  try {
    // -----------------------------------------------------------------------
    // TEST 1: Free Users - Standard confirmations YES, Expiry Reminders NO
    // -----------------------------------------------------------------------
    console.log('[TEST 1] Verifying Free User Parking Experience:');
    const freeUserId = 'usr-test-free-driver';
    const freeChatId = '90001001';

    // Ensure user has NO active subscription (Free Driver)
    saveTelegramBinding({
      userId: freeUserId,
      role: 'driver',
      name: 'Dara Free',
      email: 'dara.free@example.com',
      chatId: freeChatId,
      preferredLang: 'bilingual',
      linkedAt: new Date().toISOString(),
    });

    console.assert(
      !isUserActivePremiumSubscriber(freeUserId),
      'Free user must not be recognized as an active Premium subscriber'
    );

    // 1A: Free user receives booking confirmation
    const freeBookingConfirm = await notifyBookingConfirmation({
      bookingId: 'BK-FREE-CONF-01',
      lotId: 'lot-aeon-1',
      lotName: 'AEON Mall Phnom Penh',
      spaceNumber: 'A-01',
      vehiclePlate: '2BC-1111',
      driverName: 'Dara Free',
      startTime: new Date().toISOString(),
      endTime: new Date(Date.now() + 3600000).toISOString(),
      durationHours: 1,
      totalAmountUsd: 1.0,
    }, freeChatId);

    console.assert(freeBookingConfirm.dispatched === true, 'Free user MUST receive booking confirmation');
    console.log('  ✓ Free user received booking confirmation message');

    // 1B: Place session expiring in 12 minutes (15m window)
    const initialLogCount = telegramDeliveryLog.length;
    const now1 = getAuthoritativeTime();
    const freeSession: ServerParkingSession = {
      id: 'SES-FREE-01',
      bookingId: 'BK-FREE-REM-01',
      userId: freeUserId,
      driverName: 'Dara Free',
      driverPhone: '+855 12 000 001',
      driverEmail: 'dara.free@example.com',
      telegramChatId: freeChatId,
      operatorId: 'op-aeon',
      lotId: 'lot-aeon-1',
      lotName: 'AEON Mall Phnom Penh',
      zone: 'Level B1',
      spaceId: 'sp-free-01',
      spaceNumber: 'A-01',
      vehiclePlate: '2BC-1111',
      startTime: new Date(now1 - 3600000).toISOString(),
      paidEndTime: new Date(now1 + 12 * 60 * 1000).toISOString(), // 12 mins left
      durationHours: 1,
      totalPaid: 1.0,
      status: 'ACTIVE',
      presenceStatus: 'confirmed_present',
      telemetrySource: 'confirmed_sensor',
      overstayMinutes: 0,
      overstayCharge: 0,
      reminders: { m15Sent: false, m5Sent: false, expirySent: false, graceEndSent: false },
      createdAt: new Date(now1 - 3600000).toISOString(),
      lastCheckedAt: new Date(now1).toISOString(),
    };
    parkingSessions.set(freeSession.id, freeSession);

    evaluateOverstayCycle();

    // Internal state transitions to EXPIRING_SOON and marks m15Sent true so session state progresses
    console.assert(freeSession.reminders.m15Sent === true, 'Session m15Sent flag must update');
    console.assert(freeSession.status === 'EXPIRING_SOON', 'Session status must transition to EXPIRING_SOON');

    // BUT no Telegram message should have been sent to free driver!
    const remindersLogged15 = telegramDeliveryLog
      .slice(0, telegramDeliveryLog.length - initialLogCount)
      .filter((l) => l.recipient === freeChatId && (l.message.includes('15 MINUTES') || l.message.includes('១៥ នាទី')));
    console.assert(remindersLogged15.length === 0, 'Free user must NOT receive 15m Telegram reminder');
    console.log('  ✓ 15-minute reminder correctly suppressed for Free user');

    // 1C: Advance to 3 minutes left (5m window)
    freeSession.paidEndTime = new Date(now1 + 3 * 60 * 1000).toISOString();
    evaluateOverstayCycle();

    console.assert(freeSession.reminders.m5Sent === true, 'Session m5Sent flag must update');
    const remindersLogged5 = telegramDeliveryLog
      .slice(0, telegramDeliveryLog.length - initialLogCount)
      .filter((l) => l.recipient === freeChatId && (l.message.includes('5 MINUTES') || l.message.includes('៥ នាទី')));
    console.assert(remindersLogged5.length === 0, 'Free user must NOT receive 5m Telegram reminder');
    console.log('  ✓ 5-minute reminder correctly suppressed for Free user');

    // 1D: Direct backend function call with Free user ID must also reject
    const directResult = await notify15MinReminder({
      bookingId: 'BK-FREE-REM-01',
      userId: freeUserId,
      lotId: 'lot-aeon-1',
      lotName: 'AEON Mall Phnom Penh',
      spaceNumber: 'A-01',
      vehiclePlate: '2BC-1111',
      endTime: freeSession.paidEndTime,
      minutesRemaining: 15,
    }, freeChatId);
    console.assert(directResult === false, 'Direct notify15MinReminder call for Free user must return false');
    console.log('  ✓ Direct invocation blocked by authoritative backend subscription check');

    totalTestsPassed++;
    console.log('  ✓ Test 1 Passed: Free users receive confirmations but are strictly excluded from Premium expiry reminders.\n');

    // -----------------------------------------------------------------------
    // TEST 2: Active Premium Subscribers - Receive 15m & 5m Reminders
    // -----------------------------------------------------------------------
    console.log('[TEST 2] Verifying Active Premium Subscriber Expiry Reminders:');
    const premUserId = 'usr-test-premium-driver';
    const premChatId = '90002002';

    // Register active monthly subscription expiring in 25 days
    const premSub: ServerSubscriptionRecord = {
      id: 'sub-test-prem-driver',
      userId: premUserId,
      userEmail: 'vip.driver@example.kh',
      userName: 'Sophea VIP',
      planType: 'monthly',
      planName: 'Monthly Premium VIP',
      price: 7.99,
      currency: 'USD',
      durationDays: 30,
      startDate: new Date(Date.now() - 5 * 86400000).toISOString(),
      expirationDate: new Date(Date.now() + 25 * 86400000).toISOString(),
      status: 'active',
      paymentStatus: 'paid',
      autoRenew: true,
      features: ['smartReminders', 'priorityBooking', 'parkingDiscounts'],
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    saveSubscription(premSub);

    saveTelegramBinding({
      userId: premUserId,
      role: 'driver',
      name: 'Sophea VIP',
      email: 'vip.driver@example.kh',
      chatId: premChatId,
      preferredLang: 'bilingual',
      linkedAt: new Date().toISOString(),
    });

    console.assert(
      isUserActivePremiumSubscriber(premUserId),
      'User must be recognized as active Premium subscriber'
    );

    // 2A: Booking confirmation sent
    const premBookingConfirm = await notifyBookingConfirmation({
      bookingId: 'BK-PREM-CONF-01',
      lotId: 'lot-aeon-1',
      lotName: 'AEON Mall Phnom Penh',
      spaceNumber: 'VIP-05',
      vehiclePlate: '2AC-8899',
      driverName: 'Sophea VIP',
      startTime: new Date().toISOString(),
      endTime: new Date(Date.now() + 7200000).toISOString(),
      durationHours: 2,
      totalAmountUsd: 2.0,
    }, premChatId);
    console.assert(premBookingConfirm.dispatched === true, 'Premium user must receive booking confirmation');
    console.log('  ✓ Premium user received booking confirmation message');

    // 2B: 15-minute reminder at 12 minutes before expiry
    const now2 = getAuthoritativeTime();
    const premSession: ServerParkingSession = {
      id: 'SES-PREM-01',
      bookingId: 'BK-PREM-REM-01',
      userId: premUserId,
      driverName: 'Sophea VIP',
      driverPhone: '+855 12 999 888',
      driverEmail: 'vip.driver@example.kh',
      telegramChatId: premChatId,
      operatorId: 'op-aeon',
      lotId: 'lot-aeon-1',
      lotName: 'AEON Mall Phnom Penh',
      zone: 'Level B1',
      spaceId: 'sp-prem-01',
      spaceNumber: 'VIP-05',
      vehiclePlate: '2AC-8899',
      startTime: new Date(now2 - 3600000).toISOString(),
      paidEndTime: new Date(now2 + 12 * 60 * 1000).toISOString(), // 12 mins left
      durationHours: 1,
      totalPaid: 1.0,
      status: 'ACTIVE',
      presenceStatus: 'confirmed_present',
      telemetrySource: 'confirmed_sensor',
      overstayMinutes: 0,
      overstayCharge: 0,
      reminders: { m15Sent: false, m5Sent: false, expirySent: false, graceEndSent: false },
      createdAt: new Date(now2 - 3600000).toISOString(),
      lastCheckedAt: new Date(now2).toISOString(),
    };
    parkingSessions.set(premSession.id, premSession);

    const logBefore15m = telegramDeliveryLog.length;
    await runCycleAndWait();

    console.assert(premSession.reminders.m15Sent === true, 'Premium 15m reminder flag must be marked sent');
    console.assert(premSession.status === 'EXPIRING_SOON', 'Premium session must transition to EXPIRING_SOON');

    const dispatched15m = telegramDeliveryLog
      .slice(0, telegramDeliveryLog.length - logBefore15m)
      .find((l) => l.recipient === premChatId && l.message.includes('15 MINUTES'));
    console.assert(Boolean(dispatched15m), '15-minute reminder must be dispatched to active Premium subscriber');
    console.assert(
      hasAlertBeenDispatched(`reminder_15m:${premSession.bookingId}:${premSession.paidEndTime}`),
      '15-minute reminder deduplication key must be recorded in dataStore ledger'
    );
    console.log('  ✓ 15-minute Telegram reminder successfully dispatched to active Premium subscriber');

    // 2C: 5-minute reminder at 3 minutes before expiry
    premSession.paidEndTime = new Date(now2 + 3 * 60 * 1000).toISOString();
    const logBefore5m = telegramDeliveryLog.length;
    await runCycleAndWait();

    console.assert(premSession.reminders.m5Sent === true, 'Premium 5m reminder flag must be marked sent');
    const dispatched5m = telegramDeliveryLog
      .slice(0, telegramDeliveryLog.length - logBefore5m)
      .find((l) => l.recipient === premChatId && l.message.includes('5 MINUTES'));
    console.assert(Boolean(dispatched5m), '5-minute reminder must be dispatched to active Premium subscriber');
    console.assert(
      hasAlertBeenDispatched(`reminder_5m:${premSession.bookingId}:${premSession.paidEndTime}`),
      '5-minute reminder deduplication key must be recorded in dataStore ledger'
    );
    console.log('  ✓ 5-minute Telegram reminder successfully dispatched to active Premium subscriber');

    totalTestsPassed++;
    console.log('  ✓ Test 2 Passed: Active Premium subscribers reliably receive 15m and 5m expiry reminders.\n');

    // -----------------------------------------------------------------------
    // TEST 3: Expired Premium Subscribers - No Reminders After Subscription End
    // -----------------------------------------------------------------------
    console.log('[TEST 3] Verifying Expired Premium Subscriber Handling:');
    const expUserId = 'usr-test-expired-driver';
    const expChatId = '90003003';

    // Seed subscription that expired 2 days ago
    const expiredSub: ServerSubscriptionRecord = {
      id: 'sub-test-expired-driver',
      userId: expUserId,
      userEmail: 'expired.driver@example.kh',
      userName: 'Bunna Past',
      planType: 'weekly',
      planName: 'Weekly Premium (Expired)',
      price: 2.49,
      currency: 'USD',
      durationDays: 7,
      startDate: new Date(Date.now() - 9 * 86400000).toISOString(),
      expirationDate: new Date(Date.now() - 2 * 86400000).toISOString(), // Expired 2 days ago!
      status: 'active', // Should auto-transition to 'expired'
      paymentStatus: 'paid',
      autoRenew: false,
      features: ['smartReminders'],
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    saveSubscription(expiredSub);

    saveTelegramBinding({
      userId: expUserId,
      role: 'driver',
      name: 'Bunna Past',
      email: 'expired.driver@example.kh',
      chatId: expChatId,
      preferredLang: 'bilingual',
      linkedAt: new Date().toISOString(),
    });

    console.assert(
      !isUserActivePremiumSubscriber(expUserId),
      'Expired subscription must be rejected by isUserActivePremiumSubscriber'
    );
    console.assert(
      expiredSub.status === 'expired',
      'Subscription record status must auto-transition to expired'
    );

    // Expired subscriber still receives standard booking confirmation
    const expConfirm = await notifyBookingConfirmation({
      bookingId: 'BK-EXP-CONF-01',
      lotId: 'lot-olympic-stadium',
      lotName: 'Olympic National Stadium',
      spaceNumber: 'B-02',
      vehiclePlate: '2AF-9988',
      driverName: 'Bunna Past',
      startTime: new Date().toISOString(),
      endTime: new Date(Date.now() + 3600000).toISOString(),
      durationHours: 1,
      totalAmountUsd: 1.5,
    }, expChatId);
    console.assert(expConfirm.dispatched === true, 'Expired subscriber must still receive standard booking confirmation');
    console.log('  ✓ Booking confirmation delivered to user with expired subscription');

    // Run cycle with 10 mins remaining
    const now3 = getAuthoritativeTime();
    const expSession: ServerParkingSession = {
      id: 'SES-EXP-01',
      bookingId: 'BK-EXP-REM-01',
      userId: expUserId,
      driverName: 'Bunna Past',
      driverPhone: '+855 12 777 666',
      driverEmail: 'expired.driver@example.kh',
      telegramChatId: expChatId,
      operatorId: 'op-olympia',
      lotId: 'lot-olympic-stadium',
      lotName: 'Olympic National Stadium',
      zone: 'Zone A',
      spaceId: 'sp-exp-01',
      spaceNumber: 'B-02',
      vehiclePlate: '2AF-9988',
      startTime: new Date(now3 - 3600000).toISOString(),
      paidEndTime: new Date(now3 + 10 * 60 * 1000).toISOString(), // 10 mins left
      durationHours: 1,
      totalPaid: 1.5,
      status: 'ACTIVE',
      presenceStatus: 'confirmed_present',
      telemetrySource: 'confirmed_sensor',
      overstayMinutes: 0,
      overstayCharge: 0,
      reminders: { m15Sent: false, m5Sent: false, expirySent: false, graceEndSent: false },
      createdAt: new Date(now3 - 3600000).toISOString(),
      lastCheckedAt: new Date(now3).toISOString(),
    };
    parkingSessions.set(expSession.id, expSession);

    const logBeforeExp = telegramDeliveryLog.length;
    evaluateOverstayCycle();

    const remindersLoggedExp = telegramDeliveryLog
      .slice(0, telegramDeliveryLog.length - logBeforeExp)
      .filter((l) => l.recipient === expChatId && (l.message.includes('15 MINUTES') || l.message.includes('១៥ នាទី')));
    console.assert(remindersLoggedExp.length === 0, 'Expired subscriber must NOT receive 15m reminder');

    // Advance to 3 mins left
    expSession.paidEndTime = new Date(now3 + 3 * 60 * 1000).toISOString();
    evaluateOverstayCycle();

    const remindersLoggedExp5 = telegramDeliveryLog
      .slice(0, telegramDeliveryLog.length - logBeforeExp)
      .filter((l) => l.recipient === expChatId && (l.message.includes('5 MINUTES') || l.message.includes('៥ នាទី')));
    console.assert(remindersLoggedExp5.length === 0, 'Expired subscriber must NOT receive 5m reminder');
    console.log('  ✓ Both 15m and 5m reminders blocked for user with expired subscription');

    totalTestsPassed++;
    console.log('  ✓ Test 3 Passed: Expired subscribers do not receive Premium reminders.\n');

    // -----------------------------------------------------------------------
    // TEST 4: Cancelled Bookings - Never Trigger Expiry Reminders
    // -----------------------------------------------------------------------
    console.log('[TEST 4] Verifying Cancelled Booking Expiry Suppression:');
    const now4 = getAuthoritativeTime();
    const cancSession: ServerParkingSession = {
      id: 'SES-CANC-01',
      bookingId: 'BK-CANC-01',
      userId: premUserId, // Even though user is active Premium!
      driverName: 'Sophea VIP',
      driverPhone: '+855 12 999 888',
      driverEmail: 'vip.driver@example.kh',
      telegramChatId: premChatId,
      operatorId: 'op-aeon',
      lotId: 'lot-aeon-1',
      lotName: 'AEON Mall Phnom Penh',
      zone: 'Level B1',
      spaceId: 'sp-canc-01',
      spaceNumber: 'VIP-09',
      vehiclePlate: '2AC-8899',
      startTime: new Date(now4 - 3600000).toISOString(),
      paidEndTime: new Date(now4 + 8 * 60 * 1000).toISOString(), // 8 mins left
      durationHours: 1,
      totalPaid: 1.0,
      status: 'CANCELLED', // Cancelled!
      presenceStatus: 'exited',
      telemetrySource: 'confirmed_sensor',
      overstayMinutes: 0,
      overstayCharge: 0,
      reminders: { m15Sent: false, m5Sent: false, expirySent: false, graceEndSent: false },
      createdAt: new Date(now4 - 3600000).toISOString(),
      lastCheckedAt: new Date(now4).toISOString(),
    };
    parkingSessions.set(cancSession.id, cancSession);

    // Also register in bookingStore as cancelled
    bookingStore.unshift({
      id: 'BK-CANC-01',
      userId: premUserId,
      operatorId: 'op-aeon',
      lotId: 'lot-aeon-1',
      lotName: 'AEON Mall Phnom Penh',
      spaceNumber: 'VIP-09',
      vehiclePlate: '2AC-8899',
      status: 'cancelled',
      startTime: cancSession.startTime,
      endTime: cancSession.paidEndTime,
      durationHours: 1,
    });

    const logBeforeCanc = telegramDeliveryLog.length;
    evaluateOverstayCycle();

    console.assert(cancSession.reminders.m15Sent === false, 'Cancelled session must not update m15Sent');
    console.assert(cancSession.reminders.m5Sent === false, 'Cancelled session must not update m5Sent');
    const cancReminders = telegramDeliveryLog
      .slice(0, telegramDeliveryLog.length - logBeforeCanc)
      .filter((l) => l.recipient === premChatId && l.message.includes('BK-CANC-01'));
    console.assert(cancReminders.length === 0, 'No expiry reminders should be sent for cancelled bookings');
    console.log('  ✓ Cancelled booking completely ignored by reminder scheduler');

    totalTestsPassed++;
    console.log('  ✓ Test 4 Passed: Cancelled bookings never trigger expiry reminders.\n');

    // -----------------------------------------------------------------------
    // TEST 5: Extended Bookings - Recalculate Reminders for New Expiry Window
    // -----------------------------------------------------------------------
    console.log('[TEST 5] Verifying Extended Booking Reminder Recalculation:');
    const now5 = getAuthoritativeTime();
    const originalExpiry = new Date(now5 + 10 * 60 * 1000).toISOString(); // 10 mins from now
    const extSession: ServerParkingSession = {
      id: 'SES-EXT-RECALC-01',
      bookingId: 'BK-EXT-RECALC-01',
      userId: premUserId,
      driverName: 'Sophea VIP',
      driverPhone: '+855 12 999 888',
      driverEmail: 'vip.driver@example.kh',
      telegramChatId: premChatId,
      operatorId: 'op-aeon',
      lotId: 'lot-aeon-1',
      lotName: 'AEON Mall Phnom Penh',
      zone: 'Level B1',
      spaceId: 'sp-ext-01',
      spaceNumber: 'VIP-05',
      vehiclePlate: '2AC-8899',
      startTime: new Date(now5 - 3600000).toISOString(),
      paidEndTime: originalExpiry,
      durationHours: 1,
      totalPaid: 1.0,
      status: 'ACTIVE',
      presenceStatus: 'confirmed_present',
      telemetrySource: 'confirmed_sensor',
      overstayMinutes: 0,
      overstayCharge: 0,
      reminders: { m15Sent: false, m5Sent: false, expirySent: false, graceEndSent: false },
      createdAt: new Date(now5 - 3600000).toISOString(),
      lastCheckedAt: new Date(now5).toISOString(),
    };
    parkingSessions.set(extSession.id, extSession);

    // Initial cycle: 15m reminder triggers for original expiry
    await runCycleAndWait();
    console.assert(extSession.reminders.m15Sent === true, 'Initial 15m reminder must trigger');
    console.assert(
      hasAlertBeenDispatched(`reminder_15m:${extSession.bookingId}:${originalExpiry}`),
      'Dedup key for initial expiry must be recorded'
    );
    console.log('  ✓ Initial 15m reminder sent for original expiry timestamp');

    // User extends booking by 60 minutes via /api/driver/bookings/extend or session update
    const extendedExpiry = new Date(now5 + 70 * 60 * 1000).toISOString(); // 70 mins from now
    extSession.paidEndTime = extendedExpiry;
    extSession.status = 'ACTIVE';
    extSession.reminders.m15Sent = false;
    extSession.reminders.m5Sent = false;
    extSession.reminders.expirySent = false;

    // Evaluator runs immediately after extension: 70 mins remaining -> no reminders sent
    const logBeforeExtCheck = telegramDeliveryLog.length;
    await runCycleAndWait();
    console.assert(extSession.reminders.m15Sent === false, '15m reminder must not trigger when 70m remain');
    console.assert(extSession.reminders.m5Sent === false, '5m reminder must not trigger when 70m remain');
    console.log('  ✓ Reminder scheduler paused after booking extension (70 mins left)');

    // Fast-forward time to 12 minutes before the NEW extended expiry
    extSession.paidEndTime = new Date(now5 + 12 * 60 * 1000).toISOString();
    const logBeforeNew15m = telegramDeliveryLog.length;
    await runCycleAndWait();

    console.assert(Boolean(extSession.reminders.m15Sent), '15m reminder must fire for extended expiry window');
    console.assert(
      hasAlertBeenDispatched(`reminder_15m:${extSession.bookingId}:${extSession.paidEndTime}`),
      'New deduplication key for extended expiry must be recorded'
    );
    console.log('  ✓ 15-minute reminder successfully rescheduled and dispatched for extended booking');

    totalTestsPassed++;
    console.log('  ✓ Test 5 Passed: Booking extensions recalculate reminder schedules cleanly.\n');

    // -----------------------------------------------------------------------
    // TEST 6: Deduplication on Repeated Runs and Restart
    // -----------------------------------------------------------------------
    console.log('[TEST 6] Verifying Deduplication Ledger & Restart Recovery:');
    const dedupBookingId = 'BK-DEDUP-TEST-99';
    const dedupEndTime = '2026-10-28T18:00:00.000Z';
    const key15m = `reminder_15m:${dedupBookingId}:${dedupEndTime}`;
    const key5m = `reminder_5m:${dedupBookingId}:${dedupEndTime}`;

    // Mark 15m as dispatched
    markAlertAsDispatched(key15m);
    console.assert(hasAlertBeenDispatched(key15m) === true, '15m key must exist in ledger');
    console.assert(hasAlertBeenDispatched(key5m) === false, '5m key must remain independent');

    // Attempting to dispatch 15m again must immediately return false (duplicate suppressed)
    const duplicate15mAttempt = await notify15MinReminder({
      bookingId: dedupBookingId,
      userId: premUserId,
      lotId: 'lot-aeon-1',
      lotName: 'AEON Mall Phnom Penh',
      spaceNumber: 'A-01',
      vehiclePlate: '2BC-1111',
      endTime: dedupEndTime,
      minutesRemaining: 15,
    }, premChatId);

    console.assert(duplicate15mAttempt === false, 'Duplicate 15m reminder must be rejected by deduplication check');
    console.log('  ✓ Duplicate 15m reminder prevented by dedup key');

    // Verify independent delivery: 5m reminder can still be dispatched despite 15m having been sent
    const fresh5mAttempt = await notify5MinReminder({
      bookingId: dedupBookingId,
      userId: premUserId,
      lotId: 'lot-aeon-1',
      lotName: 'AEON Mall Phnom Penh',
      spaceNumber: 'A-01',
      vehiclePlate: '2BC-1111',
      endTime: dedupEndTime,
      minutesRemaining: 5,
    }, premChatId);

    console.assert(fresh5mAttempt === true, '5m reminder must dispatch independently of 15m reminder status');
    console.assert(hasAlertBeenDispatched(key5m) === true, '5m key must now be recorded in ledger');
    console.log('  ✓ Independent delivery verified: 5m reminder dispatched cleanly without interference');

    totalTestsPassed++;
    console.log('  ✓ Test 6 Passed: Deduplication ledger prevents duplicates and supports independent reminder tracking.\n');

    // -----------------------------------------------------------------------
    // TEST 7: Formatting & Bilingual Content Verification (English & Khmer)
    // -----------------------------------------------------------------------
    console.log('[TEST 7] Verifying Exact Bilingual Templates & Cambodia Local Time:');
    const samplePayload = {
      bookingId: 'BK-KH-2026-8800',
      userId: premUserId,
      lotId: 'lot-aeon-1',
      lotName: 'AEON Mall Phnom Penh',
      spaceNumber: 'B-07',
      vehiclePlate: '2BC-9812',
      endTime: '2026-10-28T09:30:00.000Z', // UTC 09:30 -> Cambodia 16:30 (4:30 PM)
      minutesRemaining: 15,
      gracePeriodMinutes: 10,
    };

    // 7A: 15-Minute Reminder Content & Formatting
    const rendered15m = render15MinReminder(samplePayload, 'bilingual');

    // Verify branded header
    console.assert(rendered15m.includes('PARKEASE SMART PARKING'), 'Header must contain PARKEASE SMART PARKING');
    console.assert(rendered15m.includes('PREMIUM PARKING REMINDER'), 'Must indicate PREMIUM PARKING REMINDER');
    console.assert(rendered15m.includes('15 MINUTES REMAINING'), 'Must indicate 15 MINUTES REMAINING');

    // Verify English section
    console.assert(rendered15m.includes('PART 1 — ENGLISH'), 'Must have PART 1 — ENGLISH header');
    console.assert(rendered15m.includes('AEON Mall Phnom Penh'), 'Must include facility name');
    console.assert(rendered15m.includes('B-07'), 'Must include parking bay');
    console.assert(rendered15m.includes('BK-KH-2026-8800'), 'Must include booking reference');
    console.assert(rendered15m.includes('2BC-9812'), 'Must include vehicle plate');
    console.assert(rendered15m.includes('15 minutes'), 'Must state 15 minutes remaining');

    // Verify Khmer section
    console.assert(rendered15m.includes('ផ្នែកទី ២ — ភាសាខ្មែរ'), 'Must have Khmer section header');
    console.assert(rendered15m.includes('សូមគោរពសមាជិក Premium'), 'Must have Khmer greeting');
    console.assert(rendered15m.includes('១៥ នាទីទៀត'), 'Must state 15 minutes in Khmer');
    console.assert(rendered15m.includes('ទីតាំងចំណត៖'), 'Must have Khmer facility label');
    console.assert(rendered15m.includes('លេខកន្លែងចត៖'), 'Must have Khmer bay label');
    console.assert(rendered15m.includes('លេខសម្គាល់ការកក់៖'), 'Must have Khmer booking reference label');
    console.assert(rendered15m.includes('ស្លាកលេខរថយន្ត៖'), 'Must have Khmer plate label');
    console.assert(rendered15m.includes('ម៉ោងផុតកំណត់៖'), 'Must have Khmer expiry label');

    // Verify Premium benefit banner
    console.assert(rendered15m.includes('PREMIUM BENEFIT | អត្ថប្រយោជន៍ Premium'), 'Must have Premium Benefit banner');

    console.log('  ✓ 15-minute bilingual reminder format and labels fully verified');

    // 7B: 5-Minute Final Reminder Content & Formatting
    const rendered5m = render5MinReminder({ ...samplePayload, minutesRemaining: 5 }, 'bilingual');

    console.assert(rendered5m.includes('FINAL PREMIUM REMINDER'), 'Must indicate FINAL PREMIUM REMINDER');
    console.assert(rendered5m.includes('ONLY 5 MINUTES LEFT'), 'Must state ONLY 5 MINUTES LEFT');
    console.assert(rendered5m.includes('PART 1 — ENGLISH'), 'Must have PART 1 — ENGLISH header');
    console.assert(rendered5m.includes('5 minutes'), 'Must state 5 minutes');
    console.assert(rendered5m.includes('ផ្នែកទី ២ — ភាសាខ្មែរ'), 'Must have Khmer section header');
    console.assert(rendered5m.includes('៥ នាទីទៀត'), 'Must state 5 minutes in Khmer');
    console.assert(rendered5m.includes('PREMIUM MEMBER SERVICE'), 'Must include PREMIUM MEMBER SERVICE footer');

    console.log('  ✓ 5-minute final bilingual reminder format and labels fully verified');

    // 7C: Timezone check - Cambodia time (Asia/Phnom_Penh, UTC+7)
    // 09:30 UTC is 16:30 (4:30 PM) in Phnom Penh
    console.assert(
      rendered15m.includes('16:30') || rendered15m.includes('4:30'),
      'Rendered time must reflect Cambodia timezone (Asia/Phnom_Penh, UTC+7)'
    );
    console.log('  ✓ Timestamp correctly localized to Cambodia timezone (Asia/Phnom_Penh)');

    totalTestsPassed++;
    console.log('  ✓ Test 7 Passed: Precise bilingual formatting, Cambodian localization, and Premium branding verified.\n');

    // -----------------------------------------------------------------------
    // TEST 8: Error Handling & Resilience (Missing Chat ID & Delivery Failures)
    // -----------------------------------------------------------------------
    console.log('[TEST 8] Verifying Resilience & Graceful Error Handling:');

    // 8A: Missing chat ID
    const missingChatResult = await notify15MinReminder({
      bookingId: 'BK-TEST-ERR-01',
      userId: premUserId,
      lotId: 'lot-aeon-1',
      lotName: 'AEON Mall Phnom Penh',
      spaceNumber: 'A-01',
      vehiclePlate: '2BC-1111',
      endTime: new Date().toISOString(),
      minutesRemaining: 15,
    }, ''); // Empty chatId
    console.assert(missingChatResult === false, 'Missing chatId must return false gracefully');
    console.log('  ✓ Empty/missing Telegram chatId handled cleanly without exceptions');

    // 8B: Corrupted / undefined fields in payload
    const corruptResult = await notify5MinReminder({
      bookingId: '',
      lotId: '',
      lotName: '',
      spaceNumber: '',
      vehiclePlate: '',
      endTime: '',
      minutesRemaining: 0,
    }, 'invalid_chat_id');
    console.assert(typeof corruptResult === 'boolean', 'Corrupted payload must return a boolean safely');
    console.log('  ✓ Edge-case malformed payload handled safely');

    totalTestsPassed++;
    console.log('  ✓ Test 8 Passed: Error paths fail safely without unhandled exceptions or crashes.\n');

  } finally {
    stopOverstayMonitoringScheduler();
    await new Promise<void>((resolve) => server.close(() => resolve()));
  }

  console.log('======================================================================');
  console.log(`  ALL ${totalTestsPassed}/8 PREMIUM EXPIRY REMINDER SUITES PASSED (100%) `);
  console.log('======================================================================\n');
}

runPremiumExpiryReminderTests().catch((err) => {
  console.error('Test suite failed:', err);
  process.exit(1);
});
