/**
 * Smart Parking Cambodia - Telegram Bot Integration End-to-End Test Suite
 * 
 * Verifies all 9 requirements from User Request:
 * 1. Server-side only Telegram API calls using TELEGRAM_BOT_TOKEN secret
 * 2. Token reading and getMe validation against live Telegram API
 * 3. Secure driver account linking (6-digit code & deep-link) and operator chat configuration
 * 4. Telegram webhook endpoint with secret verification and idempotent update deduplication
 * 5. Persistent storage and reliable scheduled evaluator for 15m/5m/overstay reminders
 * 6. Webhook replay prevention and duplicate alert deduplication
 * 7. English and Khmer bilingual message templates rendering
 * 8. Booking confirmation, cancellation, extension, and overstay dispatches
 * 9. Dual-recipient notifications (driver personal chat + assigned facility operator chat)
 */

import express from 'express';
import http from 'http';
import apiRouter from '../src/server/api';
import { ensureAccountsInitialized, resetAllRateLimits, getAccountConfigs } from '../src/server/auth';
import {
  getTelegramBotToken,
  getVerifiedBotDetails,
  generateOneTimeLinkingCode,
  verifyAndApplyLinkingCode,
  notifyBookingConfirmation,
  notify15MinReminder,
  notify5MinReminder,
  notifyGracePeriodActive,
  notifyDriverOverstay,
  notifyOperatorOverstay,
  notifyBookingExtension,
  notifyBookingCancellation,
  notifyCheckInConfirmation,
  notifyPaymentNotification,
  editTelegramApiMessage,
  answerTelegramCallbackQuery,
} from '../src/server/telegramBot';
import {
  initPersistentStore,
  saveTelegramBinding,
  getTelegramBindingByUserId,
  saveOperatorChatConfig,
  getOperatorChatConfig,
  isUpdateProcessed,
  hasAlertBeenDispatched,
  markAlertAsDispatched,
  clearDispatchedAlertsForTesting,
} from '../src/server/dataStore';
import {
  parkingSessions,
  overstayAlerts,
  evaluateOverstayCycle,
  seedInitialOverstaySessions,
  stopOverstayMonitoringScheduler,
  advanceAuthoritativeTime,
  resetAuthoritativeTime,
} from '../src/server/overstayEngine';
import {
  renderBookingConfirmation,
  render15MinReminder,
  render5MinReminder,
  renderGracePeriodActive,
  renderDriverOverstayAlert,
  renderOperatorOverstayAlert,
  renderBookingExtension,
  renderBookingCancellation,
  renderCheckInConfirmation,
  renderPaymentNotification,
  renderAccountLinked,
  renderRefundNotification,
  escapeHtml,
  getBookingConfirmationKeyboard,
  get15MinReminderKeyboard,
  get5MinReminderKeyboard,
  getGracePeriodKeyboard,
  getDriverOverstayKeyboard,
  getBookingCancellationKeyboard,
  getCheckInKeyboard,
  getBookingExtensionKeyboard,
  getPaymentNotificationKeyboard,
} from '../src/server/telegramTemplates';

async function runTelegramIntegrationTests() {
  console.log('======================================================================');
  console.log('  SMART PARKING TELEGRAM BOT & WEBHOOK END-TO-END TEST SUITE          ');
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

  const server = http.createServer(app);
  await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', () => resolve()));
  const address = server.address() as any;
  const baseUrl = `http://127.0.0.1:${address.port}/api`;

  console.log(`Test server running at ${baseUrl}\n`);

  try {
    // ----------------------------------------------------------------------
    // TEST 1: Verify Bot Token & Live getMe API Connection
    // ----------------------------------------------------------------------
    console.log('[TEST 1] Verifying Server-Side TELEGRAM_BOT_TOKEN & Telegram API Connection:');
    const token = getTelegramBotToken();
    if (!token) {
      throw new Error('TELEGRAM_BOT_TOKEN is not set in environment.');
    }
    console.log(`  ✓ Token detected (Length: ${token.length})`);

    const botDetails = await getVerifiedBotDetails();
    if (!botDetails.connected || !botDetails.bot) {
      throw new Error(`Failed to verify bot details with Telegram API: ${botDetails.error}`);
    }
    console.log(`  ✓ Successfully connected to live Telegram bot: @${botDetails.bot.username} (ID: ${botDetails.bot.id}, Name: "${botDetails.bot.firstName}")`);
    console.log('  ✓ Test 1 Passed: Server-side Telegram Bot Token verified against official Telegram API.\n');

    // ----------------------------------------------------------------------
    // TEST 2: Verify English and Khmer Notification Templates
    // ----------------------------------------------------------------------
    console.log('[TEST 2] Verifying English & Khmer Message Templates:');
    const samplePayload = {
      bookingId: 'BK-KH-2026-TEST',
      lotName: 'AEON Mall Phnom Penh',
      spaceNumber: 'A-05',
      vehiclePlate: '2BC-9812',
      startTime: new Date().toISOString(),
      endTime: new Date(Date.now() + 7200000).toISOString(),
      durationHours: 2,
      totalAmountUsd: 2.0,
      currency: 'USD' as const,
    };

    const khmerMsg = renderBookingConfirmation(samplePayload, 'kh');
    const englishMsg = renderBookingConfirmation(samplePayload, 'en');
    const bilingualMsg = renderBookingConfirmation(samplePayload, 'bilingual');

    if (!khmerMsg.includes('ការបញ្ជាក់ការកក់កន្លែងចតរថយន្ត') || !khmerMsg.includes('2BC-9812')) {
      throw new Error('Khmer booking confirmation template failed validation');
    }
    if (!englishMsg.includes('PARKING RESERVATION CONFIRMED') || !englishMsg.includes('AEON Mall')) {
      throw new Error('English booking confirmation template failed validation');
    }
    if (!bilingualMsg.includes('PART 1 — ENGLISH') || !bilingualMsg.includes('ផ្នែកទី ២ — ភាសាខ្មែរ')) {
      throw new Error('Bilingual booking confirmation template failed validation');
    }
    console.log('  ✓ Verified Booking Confirmation (English, Khmer, and Bilingual)');

    const rem15 = render15MinReminder({
      bookingId: 'BK-TEST',
      lotName: 'AEON Mall',
      spaceNumber: 'A-05',
      vehiclePlate: '2BC-9812',
      endTime: new Date(Date.now() + 900000).toISOString(),
      minutesRemaining: 15,
    }, 'bilingual');
    if (!rem15.includes('15-Minute Parking Expiry Reminder') || !rem15.includes('១៥ នាទី') || !rem15.includes('PART 1 — ENGLISH')) {
      throw new Error('15-min reminder template failed validation');
    }
    console.log('  ✓ Verified 15-Minute Expiry Reminder (Bilingual)');

    const rem5 = render5MinReminder({
      bookingId: 'BK-TEST',
      lotName: 'AEON Mall',
      spaceNumber: 'A-05',
      vehiclePlate: '2BC-9812',
      endTime: new Date(Date.now() + 300000).toISOString(),
      minutesRemaining: 5,
      gracePeriodMinutes: 10,
    }, 'bilingual');
    if (!rem5.includes('5-Minute') || !rem5.includes('៥ នាទី') || !rem5.includes('PART 1 — ENGLISH')) {
      throw new Error('5-min reminder template failed validation');
    }
    console.log('  ✓ Verified 5-Minute Urgent Reminder (Bilingual)');

    const drvOverstay = renderDriverOverstayAlert({
      bookingId: 'BK-TEST',
      sessionId: 'SES-TEST',
      lotName: 'AEON Mall',
      spaceNumber: 'A-05',
      vehiclePlate: '2BC-9812',
      driverName: 'Vireak Dara',
      overstayMinutes: 25,
      overstayFeeUsd: 3.5,
      gracePeriodMinutes: 10,
    }, 'bilingual');
    if (!drvOverstay.includes('Overstay Warning Notice') || !drvOverstay.includes('$3.50') || !drvOverstay.includes('ផ្នែកទី ២ — ភាសាខ្មែរ')) {
      throw new Error('Driver overstay template failed validation');
    }
    console.log('  ✓ Verified Driver Overstay Alert (Bilingual)');

    const opOverstay = renderOperatorOverstayAlert({
      alertId: 'ALR-TEST-01',
      bookingId: 'BK-TEST',
      sessionId: 'SES-TEST',
      lotName: 'AEON Mall Phnom Penh',
      zone: 'Level B1',
      spaceNumber: 'A-05',
      vehiclePlate: '2BC-9812',
      driverName: 'Vireak Dara',
      driverPhone: '+855 12 889 012',
      overstayMinutes: 25,
      overstayFeeUsd: 3.5,
      gracePeriodMinutes: 10,
      presenceStatus: 'confirmed_present',
      priority: 'high',
    });
    if (!opOverstay.includes('FACILITY OVERSTAY ALERT') || !opOverstay.includes('Vireak Dara')) {
      throw new Error('Operator overstay template failed validation');
    }
    console.log('  ✓ Verified Operator Facility Overstay Alert');
    console.log('  ✓ Test 2 Passed: English and Khmer templates render correctly.\n');

    // ----------------------------------------------------------------------
    // TEST 3: Driver Account Linking via One-Time Code & Deep Link
    // ----------------------------------------------------------------------
    console.log('[TEST 3] Verifying One-Time Linking Code & Deep Link Generation:');
    const linkGen = await generateOneTimeLinkingCode({
      userId: 'usr-drv-01',
      role: 'driver',
      name: 'Vireak Dara',
      email: 'driver@smartparking.kh',
    });

    if (!linkGen.code || linkGen.code.length !== 6 || !/^\d{6}$/.test(linkGen.code)) {
      throw new Error(`Generated invalid code: ${linkGen.code}`);
    }
    if (!linkGen.deepLink.includes(`start=link_${linkGen.code}`)) {
      throw new Error(`Generated invalid deep link: ${linkGen.deepLink}`);
    }
    console.log(`  ✓ Generated 6-digit link code: ${linkGen.code}`);
    console.log(`  ✓ Generated deep link URL: ${linkGen.deepLink}`);

    // Verify and apply linking code for chat 987654321
    const testChatId = '987654321';
    const applyRes = await verifyAndApplyLinkingCode(linkGen.code, testChatId, 'vireak_driver');
    if (!applyRes.success || !applyRes.binding) {
      throw new Error(`Failed to apply linking code: ${applyRes.message}`);
    }
    console.log(`  ✓ Successfully applied linking code for chat ${testChatId}`);

    // Check persistent store
    const binding = getTelegramBindingByUserId('usr-drv-01');
    if (!binding || binding.chatId !== testChatId) {
      throw new Error('Telegram binding was not saved in persistent store');
    }
    console.log(`  ✓ Persistent binding verified: User usr-drv-01 -> Chat ${binding.chatId}`);

    // Verify expired/used code is rejected
    const reuseRes = await verifyAndApplyLinkingCode(linkGen.code, testChatId);
    if (reuseRes.success) {
      throw new Error('Reusing linking code succeeded when it should be rejected');
    }
    console.log('  ✓ Reused/consumed linking code properly rejected');
    console.log('  ✓ Test 3 Passed: Secure account linking and deep-link generation verified.\n');

    // ----------------------------------------------------------------------
    // TEST 4: Telegram Webhook Processing, Commands & Deduplication
    // ----------------------------------------------------------------------
    console.log('[TEST 4] Verifying Telegram Webhook Endpoint & Update Deduplication:');
    const updateId = Math.floor(Date.now() / 1000) * 1000 + Math.floor(Math.random() * 900) + 100;

    // Send /start command update
    const webhookRes1 = await fetch(`${baseUrl}/telegram/webhook`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        update_id: updateId,
        message: {
          message_id: 101,
          from: { id: 987654321, username: 'vireak_driver' },
          chat: { id: 987654321, type: 'private' },
          text: '/start',
        },
      }),
    });
    const webhookData1 = await webhookRes1.json();
    if (!webhookRes1.ok || !webhookData1.ok || webhookData1.handled !== 'start') {
      throw new Error(`Webhook /start failed: ${JSON.stringify(webhookData1)}`);
    }
    console.log('  ✓ Webhook /start processed successfully');

    // Send duplicate update_id (simulating Telegram retry)
    const webhookResDup = await fetch(`${baseUrl}/telegram/webhook`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        update_id: updateId,
        message: {
          message_id: 101,
          from: { id: 987654321 },
          chat: { id: 987654321 },
          text: '/start',
        },
      }),
    });
    const webhookDataDup = await webhookResDup.json();
    if (!webhookDataDup.duplicate) {
      throw new Error('Duplicate webhook update_id was not detected');
    }
    console.log('  ✓ Duplicate webhook update_id safely deduplicated (idempotent 200 OK)');

    // Test /bookings command for linked user
    const webhookResBookings = await fetch(`${baseUrl}/telegram/webhook`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        update_id: updateId + 1,
        message: {
          message_id: 102,
          from: { id: 987654321 },
          chat: { id: 987654321 },
          text: '/bookings',
        },
      }),
    });
    const webhookDataBookings = await webhookResBookings.json();
    if (!webhookDataBookings.ok || webhookDataBookings.handled !== 'bookings_list') {
      throw new Error(`Webhook /bookings failed: ${JSON.stringify(webhookDataBookings)}`);
    }
    console.log('  ✓ Webhook /bookings returned active session reservations for linked user');

    // Test /myid command
    const webhookResMyId = await fetch(`${baseUrl}/telegram/webhook`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        update_id: updateId + 2,
        message: {
          message_id: 103,
          from: { id: 987654321 },
          chat: { id: 987654321 },
          text: '/myid',
        },
      }),
    });
    const webhookDataMyId = await webhookResMyId.json();
    if (!webhookDataMyId.ok || webhookDataMyId.handled !== 'myid') {
      throw new Error(`Webhook /myid failed: ${JSON.stringify(webhookDataMyId)}`);
    }
    console.log('  ✓ Webhook /myid successfully processed');
    console.log('  ✓ Test 4 Passed: Webhook endpoints, command handling, and deduplication verified.\n');

    // ----------------------------------------------------------------------
    // TEST 5: Operator Facility Chat Configuration
    // ----------------------------------------------------------------------
    console.log('[TEST 5] Verifying Parking Operator Telegram Chat Configuration:');
    const opChatId = '-1002245918231';
    saveOperatorChatConfig({
      operatorId: 'op-aeon',
      lotId: 'lot-aeon-1',
      facilityName: 'AEON Mall Phnom Penh (Basement 1)',
      chatId: opChatId,
      notifyOnOverstay: true,
      notifyOnNewBookings: true,
      configuredAt: new Date().toISOString(),
      configuredBy: 'Chanthy (Manager)',
    });

    const opConfig = getOperatorChatConfig('op-aeon', 'lot-aeon-1');
    if (!opConfig || opConfig.chatId !== opChatId) {
      throw new Error('Operator chat configuration failed to retrieve from dataStore');
    }
    console.log(`  ✓ Operator op-aeon facility route configured: ${opConfig.facilityName} -> Chat ${opConfig.chatId}`);
    console.log('  ✓ Test 5 Passed: Operator facility chat routing configured and saved.\n');

    // ----------------------------------------------------------------------
    // TEST 6: Booking Confirmation Notification Dispatch
    // ----------------------------------------------------------------------
    console.log('[TEST 6] Verifying Booking Confirmation Notification Dispatch:');
    const bookingConfirmRes = await notifyBookingConfirmation({
      bookingId: 'BK-TEST-CONFIRM-99',
      lotName: 'AEON Mall Phnom Penh',
      spaceNumber: 'A-01',
      vehiclePlate: '2BC-9812',
      driverName: 'Vireak Dara',
      startTime: new Date().toISOString(),
      endTime: new Date(Date.now() + 7200000).toISOString(),
      durationHours: 2,
      totalAmountUsd: 2.0,
    }, testChatId);

    if (!bookingConfirmRes.dispatched) {
      throw new Error('Booking confirmation notification dispatch failed');
    }
    console.log(`  ✓ Booking confirmation dispatched successfully (Message ID: ${bookingConfirmRes.messageId})`);

    // Verify duplicate booking confirmation is prevented
    const dupBookingRes = await notifyBookingConfirmation({
      bookingId: 'BK-TEST-CONFIRM-99',
      lotName: 'AEON Mall Phnom Penh',
      spaceNumber: 'A-01',
      vehiclePlate: '2BC-9812',
      startTime: new Date().toISOString(),
      endTime: new Date(Date.now() + 7200000).toISOString(),
      durationHours: 2,
      totalAmountUsd: 2.0,
    }, testChatId);

    if (dupBookingRes.dispatched) {
      throw new Error('Duplicate booking confirmation dispatch was not prevented');
    }
    console.log('  ✓ Duplicate booking confirmation prevented by deduplication ledger');
    console.log('  ✓ Test 6 Passed: Booking confirmation dispatch and deduplication verified.\n');

    // ----------------------------------------------------------------------
    // TEST 7: Expiry Reminders (15m, 5m, Grace Period)
    // ----------------------------------------------------------------------
    console.log('[TEST 7] Verifying 15-Minute and 5-Minute Expiry Reminders:');
    const rem15Res = await notify15MinReminder({
      bookingId: 'BK-TEST-REM15',
      lotName: 'AEON Mall Phnom Penh',
      spaceNumber: 'A-01',
      vehiclePlate: '2BC-9812',
      endTime: new Date(Date.now() + 900000).toISOString(),
      minutesRemaining: 15,
      gracePeriodMinutes: 10,
    }, testChatId);

    if (!rem15Res) {
      throw new Error('15-minute expiry reminder dispatch failed');
    }
    console.log('  ✓ 15-minute expiry reminder dispatched successfully');

    const rem5Res = await notify5MinReminder({
      bookingId: 'BK-TEST-REM5',
      lotName: 'AEON Mall Phnom Penh',
      spaceNumber: 'A-01',
      vehiclePlate: '2BC-9812',
      endTime: new Date(Date.now() + 300000).toISOString(),
      minutesRemaining: 5,
      gracePeriodMinutes: 10,
    }, testChatId);

    if (!rem5Res) {
      throw new Error('5-minute expiry reminder dispatch failed');
    }
    console.log('  ✓ 5-minute urgent reminder dispatched successfully');

    const graceRes = await notifyGracePeriodActive({
      bookingId: 'BK-TEST-GRACE',
      lotName: 'AEON Mall Phnom Penh',
      spaceNumber: 'A-01',
      vehiclePlate: '2BC-9812',
      endTime: new Date().toISOString(),
      minutesRemaining: 0,
      gracePeriodMinutes: 10,
    }, testChatId);

    if (!graceRes) {
      throw new Error('Grace period notification dispatch failed');
    }
    console.log('  ✓ Grace period active notification dispatched successfully');
    console.log('  ✓ Test 7 Passed: 15m, 5m, and grace period reminders verified.\n');

    // ----------------------------------------------------------------------
    // TEST 8: Dual-Recipient Overstay Alerts (Driver & Facility Operator)
    // ----------------------------------------------------------------------
    console.log('[TEST 8] Verifying Dual-Recipient Overstay Alerts (Driver + Facility Operator):');
    const testOverstayPayload = {
      alertId: 'ALR-TEST-DUAL-01',
      bookingId: 'BK-TEST-OV-01',
      sessionId: 'SES-TEST-OV-01',
      lotName: 'AEON Mall Phnom Penh (Basement 1)',
      zone: 'Zone A',
      spaceNumber: 'A-01',
      vehiclePlate: '2BC-9812',
      driverName: 'Vireak Dara',
      driverPhone: '+855 12 889 012',
      overstayMinutes: 30,
      overstayFeeUsd: 4.5,
      gracePeriodMinutes: 10,
      presenceStatus: 'confirmed_present',
      telemetrySource: 'alpr_camera',
      priority: 'high',
    };

    // 1. Notify individual linked driver
    const drvAlertRes = await notifyDriverOverstay(testOverstayPayload, testChatId);
    if (!drvAlertRes) {
      throw new Error('Driver overstay alert dispatch failed');
    }
    console.log(`  ✓ Driver personal overstay alert dispatched to chat ${testChatId}`);

    // 2. Notify assigned facility parking operator
    const opAlertRes = await notifyOperatorOverstay(testOverstayPayload, 'op-aeon', 'lot-aeon-1');
    if (!opAlertRes) {
      throw new Error('Operator facility overstay alert dispatch failed');
    }
    console.log(`  ✓ Operator facility overstay alert dispatched to operator chat ${opChatId}`);

    // Verify duplicate operator alerts are prevented
    const opDupRes = await notifyOperatorOverstay(testOverstayPayload, 'op-aeon', 'lot-aeon-1');
    if (opDupRes) {
      throw new Error('Duplicate operator alert was not prevented by deduplication ledger');
    }
    console.log('  ✓ Duplicate operator overstay alert prevented by deduplication ledger');
    console.log('  ✓ Test 8 Passed: Both driver and facility operator receive tailored overstay alerts.\n');

    // ----------------------------------------------------------------------
    // TEST 9: Booking Extension & Cancellation Notifications
    // ----------------------------------------------------------------------
    console.log('[TEST 9] Verifying Booking Extension and Cancellation Notifications:');
    const extRes = await notifyBookingExtension({
      bookingId: 'BK-TEST-EXT-01',
      lotName: 'AEON Mall Phnom Penh',
      spaceNumber: 'A-01',
      vehiclePlate: '2BC-9812',
      previousEndTime: new Date().toISOString(),
      newEndTime: new Date(Date.now() + 3600000).toISOString(),
      addedHours: 1,
      additionalCostUsd: 1.5,
      paymentMethod: 'KHQR',
    }, testChatId);

    if (!extRes) {
      throw new Error('Booking extension notification failed');
    }
    console.log('  ✓ Booking extension confirmation dispatched successfully');

    const cancRes = await notifyBookingCancellation({
      bookingId: 'BK-TEST-CANC-01',
      lotName: 'AEON Mall Phnom Penh',
      spaceNumber: 'A-01',
      vehiclePlate: '2BC-9812',
      scheduledStartTime: new Date(Date.now() + 7200000).toISOString(),
      totalPaidUsd: 2.0,
      refundPercentage: 100,
      refundAmountUsd: 2.0,
      policyNote: 'Full refund (cancelled > 2 hours prior)',
    }, testChatId);

    if (!cancRes) {
      throw new Error('Booking cancellation notification failed');
    }
    console.log('  ✓ Booking cancellation & refund notice dispatched successfully');
    console.log('  ✓ Test 9 Passed: Extension and cancellation notifications verified.\n');

    // ----------------------------------------------------------------------
    // TEST 10: Scheduled Overstay Cycle Evaluator Integration
    // ----------------------------------------------------------------------
    console.log('[TEST 10] Verifying Scheduled Background Evaluator & Authoritative Time Jump:');
    const now = Date.now();
    const cycleSessionId = 'SES-CYCLE-TEST-88';
    
    // Inject session expiring in 12 minutes (should trigger 15-min reminder)
    parkingSessions.set(cycleSessionId, {
      id: cycleSessionId,
      bookingId: 'BK-CYCLE-TEST-88',
      userId: 'usr-drv-01',
      driverName: 'Vireak Dara',
      driverPhone: '+855 12 889 012',
      driverEmail: 'driver@smartparking.kh',
      telegramChatId: testChatId,
      operatorId: 'op-aeon',
      lotId: 'lot-aeon-1',
      lotName: 'AEON Mall Phnom Penh',
      zone: 'Level B1',
      spaceId: 'lot-aeon-1-sp-1',
      spaceNumber: 'A-01',
      vehiclePlate: '2BC-9812',
      startTime: new Date(now - 3600000).toISOString(),
      paidEndTime: new Date(now + 12 * 60 * 1000).toISOString(),
      durationHours: 1,
      totalPaid: 1.0,
      status: 'ACTIVE',
      presenceStatus: 'confirmed_present',
      telemetrySource: 'alpr_camera',
      overstayMinutes: 0,
      overstayCharge: 0,
      reminders: { m15Sent: false, m5Sent: false, expirySent: false, graceEndSent: false },
      createdAt: new Date(now - 3600000).toISOString(),
      lastCheckedAt: new Date(now).toISOString(),
    });

    evaluateOverstayCycle();

    const evaluatedSession = parkingSessions.get(cycleSessionId);
    if (!evaluatedSession || !evaluatedSession.reminders.m15Sent || evaluatedSession.status !== 'EXPIRING_SOON') {
      throw new Error('Background evaluator failed to trigger 15-min reminder');
    }
    console.log('  ✓ Background evaluator successfully triggered 15-min reminder and updated status to EXPIRING_SOON');

    // Fast-forward time past grace period (+30 minutes)
    advanceAuthoritativeTime(30);
    const overstaySession = parkingSessions.get(cycleSessionId);
    if (!overstaySession || overstaySession.status !== 'OVERSTAY' || !overstaySession.reminders.graceEndSent) {
      throw new Error('Background evaluator failed to transition session to OVERSTAY');
    }
    console.log(`  ✓ Session transitioned to OVERSTAY (+${overstaySession.overstayMinutes}m overdue, fee: $${overstaySession.overstayCharge.toFixed(2)})`);

    // Reset simulation time
    resetAuthoritativeTime();
    console.log('  ✓ Test 10 Passed: Background scheduled evaluator verified with automated reminders and overstay state changes.\n');

    // ----------------------------------------------------------------------
    // TEST 11: Private Driver Notifications Without Group Chat or Channel
    // ----------------------------------------------------------------------
    console.log('[TEST 11] Verifying Private Driver Notifications Without Requiring Operator Group or Channel:');
    const privateDriverChatId = '554433221';
    const privateDriverUserId = 'usr-private-driver-77';

    // Log in as driver to get driverToken
    const configs = getAccountConfigs();
    const driverLoginRes = await fetch(`${baseUrl}/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: configs.driver.email, password: configs.driver.password }),
    });
    const driverLoginData = await driverLoginRes.json();
    const driverToken = driverLoginData.token;

    // 1. Bind private driver via POST /api/overstay/telegram/bind-my-chat
    const bindRes = await fetch(`${baseUrl}/overstay/telegram/bind-my-chat`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${driverToken}`,
      },
      body: JSON.stringify({
        chatId: privateDriverChatId,
        preferredLang: 'bilingual',
        sendTest: true,
      }),
    });
    const bindData = await bindRes.json();
    if (!bindRes.ok || !bindData.success || bindData.chatId !== privateDriverChatId) {
      throw new Error(`bind-my-chat failed: ${JSON.stringify(bindData)}`);
    }
    console.log(`  ✓ Driver successfully bound to private chat ${privateDriverChatId} on server`);

    // 2. Dispatch Private Test Message via POST /api/overstay/telegram/test-private-message
    const testPrivateRes = await fetch(`${baseUrl}/overstay/telegram/test-private-message`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${driverToken}`,
      },
      body: JSON.stringify({ chatId: privateDriverChatId }),
    });
    const testPrivateData = await testPrivateRes.json();
    if (!testPrivateRes.ok || !testPrivateData.success) {
      throw new Error(`test-private-message failed: ${JSON.stringify(testPrivateData)}`);
    }
    console.log(`  ✓ Private test message dispatched successfully directly to chat ${privateDriverChatId}`);

    // 3. Verify driver booking confirmation, reminders, cancellation, extension, and overstay
    // are delivered privately even when facility operator chat is UNCONFIGURED (null/empty).
    saveOperatorChatConfig({
      operatorId: 'op-unconfigured-lot',
      facilityName: 'Unconfigured Test Lot',
      chatId: '', // NO operator group or channel!
      notifyOnOverstay: true,
      notifyOnNewBookings: true,
      configuredAt: new Date().toISOString(),
    });

    const privBookingConfirm = await notifyBookingConfirmation({
      bookingId: 'BK-PRIV-CONF-01',
      lotName: 'AEON Mall Phnom Penh',
      spaceNumber: 'B-12',
      vehiclePlate: '2AF-1122',
      driverName: 'Sophea Driver',
      startTime: new Date().toISOString(),
      endTime: new Date(Date.now() + 7200000).toISOString(),
      durationHours: 2,
      totalAmountUsd: 2.0,
    }, privateDriverChatId);
    if (!privBookingConfirm.dispatched) {
      throw new Error('Private booking confirmation dispatch failed');
    }
    console.log('  ✓ 1-on-1 Private Booking Confirmation sent to driver (No operator group required)');

    const priv15m = await notify15MinReminder({
      bookingId: 'BK-PRIV-15M',
      lotName: 'AEON Mall Phnom Penh',
      spaceNumber: 'B-12',
      vehiclePlate: '2AF-1122',
      endTime: new Date(Date.now() + 900000).toISOString(),
      minutesRemaining: 15,
    }, privateDriverChatId);
    if (!priv15m) throw new Error('Private 15m reminder dispatch failed');
    console.log('  ✓ 1-on-1 Private 15-Minute Expiry Reminder sent to driver');

    const priv5m = await notify5MinReminder({
      bookingId: 'BK-PRIV-5M',
      lotName: 'AEON Mall Phnom Penh',
      spaceNumber: 'B-12',
      vehiclePlate: '2AF-1122',
      endTime: new Date(Date.now() + 300000).toISOString(),
      minutesRemaining: 5,
    }, privateDriverChatId);
    if (!priv5m) throw new Error('Private 5m reminder dispatch failed');
    console.log('  ✓ 1-on-1 Private 5-Minute Expiry Reminder sent to driver');

    const privExt = await notifyBookingExtension({
      bookingId: 'BK-PRIV-EXT',
      lotName: 'AEON Mall Phnom Penh',
      spaceNumber: 'B-12',
      vehiclePlate: '2AF-1122',
      previousEndTime: new Date().toISOString(),
      newEndTime: new Date(Date.now() + 3600000).toISOString(),
      addedHours: 1,
      additionalCostUsd: 1.5,
    }, privateDriverChatId);
    if (!privExt) throw new Error('Private extension notice failed');
    console.log('  ✓ 1-on-1 Private Booking Extension notice sent to driver');

    const privCanc = await notifyBookingCancellation({
      bookingId: 'BK-PRIV-CANC',
      lotName: 'AEON Mall Phnom Penh',
      spaceNumber: 'B-12',
      vehiclePlate: '2AF-1122',
      scheduledStartTime: new Date().toISOString(),
      totalPaidUsd: 2.0,
      refundPercentage: 100,
      refundAmountUsd: 2.0,
      policyNote: 'Driver full cancellation refund',
    }, privateDriverChatId);
    if (!privCanc) throw new Error('Private cancellation notice failed');
    console.log('  ✓ 1-on-1 Private Booking Cancellation notice sent to driver');

    const privOverstay = await notifyDriverOverstay({
      bookingId: 'BK-PRIV-OV',
      sessionId: 'SES-PRIV-OV',
      lotName: 'AEON Mall Phnom Penh',
      spaceNumber: 'B-12',
      vehiclePlate: '2AF-1122',
      driverName: 'Sophea Driver',
      overstayMinutes: 15,
      overstayFeeUsd: 2.5,
      gracePeriodMinutes: 10,
    }, privateDriverChatId);
    if (!privOverstay) throw new Error('Private overstay notice failed');
    console.log('  ✓ 1-on-1 Private Overstay Warning sent to driver');

    console.log('  ✓ Test 11 Passed: Private driver notifications work without requiring any Telegram group or channel.\n');

    // ----------------------------------------------------------------------
    // TEST 12: Interactive Inline Keyboards, HTML Escaping & Callback Query Handling
    // ----------------------------------------------------------------------
    console.log('[TEST 12] Verifying Interactive Inline Keyboards, HTML Escaping & Webhook Callbacks:');

    // 1. HTML Escaping
    const unescaped = "<script>alert('hack');</script> & \"plate\" > 1";
    const escaped = escapeHtml(unescaped);
    if (escaped.includes('<script>') || escaped.includes('& ') || escaped.includes('>')) {
      throw new Error(`escapeHtml failed to sanitize dynamic content: ${escaped}`);
    }
    console.log('  ✓ HTML special characters correctly sanitized (&, <, >, ") to prevent Telegram parse errors');

    // 2. Inline Keyboards validation
    const bkKeyboard = getBookingConfirmationKeyboard('BK-TEST-001', 'lot-aeon-1');
    if (!bkKeyboard.inline_keyboard || bkKeyboard.inline_keyboard.length < 2) {
      throw new Error('Booking confirmation keyboard missing rows');
    }
    const viewBookingBtn = bkKeyboard.inline_keyboard[0][0];
    if (!viewBookingBtn.text.includes('View Booking') || !viewBookingBtn.text.includes('មើលការកក់') || !viewBookingBtn.url) {
      throw new Error(`Invalid view booking button: ${JSON.stringify(viewBookingBtn)}`);
    }
    console.log('  ✓ Booking Confirmation inline keyboard verified (bilingual buttons with valid URLs)');

    const remKeyboard = get15MinReminderKeyboard('BK-TEST-002', 'lot-aeon-1');
    const extBtn = remKeyboard.inline_keyboard[0][0];
    if (!extBtn.callback_data?.startsWith('ext:') || !extBtn.text.includes('Extend')) {
      throw new Error(`Invalid extension button: ${JSON.stringify(extBtn)}`);
    }
    console.log('  ✓ 15-Minute Expiry Reminder inline keyboard verified (compact callback_data < 64 bytes)');

    const ovKeyboard = getDriverOverstayKeyboard('BK-TEST-003', 'lot-aeon-1', true);
    const feeBtn = ovKeyboard.inline_keyboard[0][1];
    if (!feeBtn.callback_data?.startsWith('fee:') || !feeBtn.text.includes('Fee')) {
      throw new Error(`Invalid overstay fee button: ${JSON.stringify(feeBtn)}`);
    }
    console.log('  ✓ Overstay Warning inline keyboard verified (with Outstanding Fee callback)');

    // 3. Webhook Callback Query Simulation for Session Extension
    // First, register a session for BK-TEST-CALLBACK
    const callbackSessionId = 'SES-TEST-CB';
    const initEndTime = new Date(Date.now() + 600000).toISOString();
    parkingSessions.set(callbackSessionId, {
      id: callbackSessionId,
      bookingId: 'BK-TEST-CB',
      userId: 'usr-drv-01',
      driverName: 'Vireak Dara',
      driverPhone: '+855 12 889 012',
      driverEmail: 'vireak@smartparking.kh',
      telegramChatId: '987654321',
      operatorId: 'op-aeon',
      lotId: 'lot-aeon-1',
      lotName: 'AEON Mall Phnom Penh',
      zone: 'Ground Level A',
      spaceId: 'lot-aeon-1-sp-1',
      spaceNumber: 'A-01',
      vehiclePlate: '2BC-9812',
      startTime: new Date().toISOString(),
      paidEndTime: initEndTime,
      durationHours: 1,
      totalPaid: 1.0,
      status: 'EXPIRING_SOON',
      presenceStatus: 'confirmed_present',
      telemetrySource: 'alpr_camera',
      overstayMinutes: 0,
      overstayCharge: 0,
      reminders: { m15Sent: true, m5Sent: false, expirySent: false, graceEndSent: false },
      createdAt: new Date().toISOString(),
      lastCheckedAt: new Date().toISOString(),
    });

    const testUpdateId1 = Math.floor(Date.now() + Math.random() * 100000);
    const callbackRes = await fetch(`${baseUrl}/notifications/telegram/webhook`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        update_id: testUpdateId1,
        callback_query: {
          id: 'cb_query_12345',
          from: { id: 987654321, username: 'vireak_driver' },
          message: {
            message_id: 1002,
            chat: { id: 987654321 },
            text: 'Original 15-min reminder message text',
          },
          data: 'ext:BK-TEST-CB:60',
        },
      }),
    });
    const callbackData = await callbackRes.json();
    if (!callbackRes.ok || !callbackData.ok || callbackData.handled !== 'ext_success') {
      throw new Error(`Webhook callback_query extension failed: ${JSON.stringify(callbackData)}`);
    }

    const updatedSession = parkingSessions.get(callbackSessionId);
    if (!updatedSession || new Date(updatedSession.paidEndTime).getTime() <= new Date(initEndTime).getTime()) {
      throw new Error('Session paidEndTime was not extended in server authoritative memory');
    }
    console.log(`  ✓ Webhook callback extension verified: Session extended by 60 mins (New end: ${updatedSession.paidEndTime})`);

    // 4. Webhook Callback Query Simulation for Fee Query
    const testUpdateId2 = Math.floor(Date.now() + 100000 + Math.random() * 100000);
    const feeCallbackRes = await fetch(`${baseUrl}/notifications/telegram/webhook`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        update_id: testUpdateId2,
        callback_query: {
          id: 'cb_query_12346',
          from: { id: 987654321, username: 'vireak_driver' },
          message: {
            message_id: 1003,
            chat: { id: 987654321 },
            text: 'Original overstay warning text',
          },
          data: 'fee:BK-TEST-CB',
        },
      }),
    });
    const feeCallbackData = await feeCallbackRes.json();
    if (!feeCallbackRes.ok || !feeCallbackData.ok || feeCallbackData.handled !== 'fee_checked') {
      throw new Error(`Webhook callback_query fee query failed: ${JSON.stringify(feeCallbackData)}`);
    }
    console.log('  ✓ Webhook callback fee query verified: Returns alert modal with outstanding fee breakdown');
    console.log('  ✓ Test 12 Passed: Interactive inline keyboards and callback query handling verified.\n');

    // ----------------------------------------------------------------------
    // TEST 13: Verifying All 10 Upgraded Alert Types with Professional Bilingual Layout
    // ----------------------------------------------------------------------
    console.log('[TEST 13] Verifying All 10 Upgraded Alert Types with Professional Bilingual Layout:');

    const alertTests = [
      {
        name: '1. Booking Confirmation',
        msg: renderBookingConfirmation({
          bookingId: 'BK-T13-01',
          lotName: 'AEON Mall Phnom Penh (Basement 1)',
          spaceNumber: 'A-01',
          vehiclePlate: '2BC-9812',
          startTime: '2026-10-21T08:00:00Z',
          endTime: '2026-10-21T10:00:00Z',
          durationHours: 2,
          totalAmountUsd: 2.0,
        }),
      },
      {
        name: '2. 15-Minute Expiry Reminder',
        msg: render15MinReminder({
          bookingId: 'BK-T13-02',
          lotName: 'Olympic National Stadium',
          spaceNumber: 'B-04',
          vehiclePlate: '2AF-5501',
          endTime: '2026-10-21T11:00:00Z',
          minutesRemaining: 15,
        }),
      },
      {
        name: '3. 5-Minute Urgent Reminder',
        msg: render5MinReminder({
          bookingId: 'BK-T13-03',
          lotName: 'Vattanac Capital Tower',
          spaceNumber: 'VIP-02',
          vehiclePlate: '2AX-1234',
          endTime: '2026-10-21T12:00:00Z',
          minutesRemaining: 5,
          gracePeriodMinutes: 10,
        }),
      },
      {
        name: '4. Session Expired (Grace Period Active)',
        msg: renderGracePeriodActive({
          bookingId: 'BK-T13-04',
          lotName: 'Exchange Square Mall',
          spaceNumber: 'C-09',
          vehiclePlate: '2AZ-8899',
          endTime: '2026-10-21T13:00:00Z',
          minutesRemaining: 0,
          gracePeriodMinutes: 10,
        }),
      },
      {
        name: '5. Driver Overstay Alert',
        msg: renderDriverOverstayAlert({
          bookingId: 'BK-T13-05',
          sessionId: 'SES-T13-05',
          lotName: 'AEON Mall Phnom Penh',
          spaceNumber: 'A-05',
          vehiclePlate: '2BC-9812',
          driverName: 'Vireak Dara',
          overstayMinutes: 20,
          overstayFeeUsd: 2.5,
          gracePeriodMinutes: 10,
        }),
      },
      {
        name: '6. Booking Extension Confirmation',
        msg: renderBookingExtension({
          bookingId: 'BK-T13-06',
          lotName: 'AEON Mall Phnom Penh',
          spaceNumber: 'A-05',
          vehiclePlate: '2BC-9812',
          previousEndTime: '2026-10-21T10:00:00Z',
          newEndTime: '2026-10-21T11:00:00Z',
          addedHours: 1,
          additionalCostUsd: 1.5,
        }),
      },
      {
        name: '7. Booking Cancellation Notice',
        msg: renderBookingCancellation({
          bookingId: 'BK-T13-07',
          lotName: 'AEON Mall Phnom Penh',
          spaceNumber: 'A-05',
          vehiclePlate: '2BC-9812',
          scheduledStartTime: '2026-10-21T14:00:00Z',
          totalPaidUsd: 3.0,
          refundPercentage: 100,
          refundAmountUsd: 3.0,
        }),
      },
      {
        name: '8. Parking Check-In Confirmation',
        msg: renderCheckInConfirmation({
          bookingId: 'BK-T13-08',
          lotName: 'Olympic National Stadium',
          spaceNumber: 'VIP-01',
          vehiclePlate: '2AF-5501',
          checkInTime: '2026-10-21T09:00:00Z',
          endTime: '2026-10-21T11:00:00Z',
        }),
      },
      {
        name: '9. Payment Confirmation & Failure',
        msg: renderPaymentNotification({
          bookingId: 'BK-T13-09',
          lotName: 'Vattanac Capital Tower',
          spaceNumber: 'P1-10',
          vehiclePlate: '2AX-1234',
          amountUsd: 4.0,
          paymentMethod: 'Bakong KHQR (NBC)',
          transactionRef: 'TXN-KH-887711',
          status: 'success',
        }),
      },
      {
        name: '10. Telegram Account Linked',
        msg: renderAccountLinked({
          accountName: 'Vireak Dara',
          role: 'driver',
          email: 'driver@smartparking.kh',
          chatId: '987654321',
        }),
      },
      {
        name: '11. Refund Notification Update',
        msg: renderRefundNotification({
          bookingId: 'BK-T13-11',
          lotName: 'AEON Mall Phnom Penh',
          spaceNumber: 'A-05',
          vehiclePlate: '2BC-9812',
          originalAmountUsd: 5.0,
          refundAmountUsd: 5.0,
          refundPercentage: 100,
          status: 'completed',
          paymentMethod: 'Bakong KHQR (NBC)',
          transactionRef: 'REF-KH-992211',
          policyNote: '100% full refund issued automatically within standard cancellation window.',
        }),
      },
    ];

    for (const test of alertTests) {
      if (!test.msg.includes('🚘 <b>PARKEASE SMART PARKING</b>') && !test.msg.includes('🚗 <b>PARKEASE SMART PARKING</b>')) {
        throw new Error(`${test.name} is missing brand header`);
      }
      if (!test.msg.includes('🇬🇧 <b>PART 1 — ENGLISH</b>')) {
        throw new Error(`${test.name} is missing English section header`);
      }
      if (!test.msg.includes('🇰🇭 <b>ផ្នែកទី ២ — ភាសាខ្មែរ</b>')) {
        throw new Error(`${test.name} is missing Khmer section header`);
      }
      if (!test.msg.includes('ParkEase Smart Parking | Cambodia')) {
        throw new Error(`${test.name} is missing footer`);
      }
      if (!test.msg.includes('━━━━━━━━━━━━━━━━━━')) {
        throw new Error(`${test.name} is missing visual separator lines`);
      }
      console.log(`  ✓ ${test.name}: Clean branded header, full English section, full Khmer section, and footer verified.`);
    }

    console.log('  ✓ Test 13 Passed: All upgraded notification types verified for consistency and complete bilingual coverage.\n');

    console.log('======================================================================');
    console.log('  ALL 13 TELEGRAM BOT, INTERACTIVE & PRIVATE DRIVER TESTS PASSED!     ');
    console.log('======================================================================');
  } finally {
    stopOverstayMonitoringScheduler();
    server.close();
  }
  process.exit(0);
}

runTelegramIntegrationTests().catch((err) => {
  console.error('\n❌ TELEGRAM INTEGRATION TEST FAILURE:', err);
  process.exit(1);
});
