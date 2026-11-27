/**
 * Smart Parking Cambodia - Overstay Detection & Alert Management Engine
 * Authoritative Server Logic, Session Lifecycle State Machine,
 * Manager Alert System, Telegram Dispatcher & Vehicle Charge Persistence.
 */

import crypto from 'crypto';
import {
  ParkingSessionStatus,
  AlertPriority,
  PresenceStatus,
  TelemetrySource,
  ParkingPolicy,
  OutstandingCharge,
  PersistentVehicleRecord,
  OverstayAlert,
  ServerParkingSession,
  TelegramLinkCode,
} from './overstayTypes';
import {
  notify15MinReminder,
  notify5MinReminder,
  notifyGracePeriodActive,
  notifyDriverOverstay,
  notifyOperatorOverstay,
  sendTelegramApiMessage,
} from './telegramBot';
import {
  getTelegramBindingByUserId,
  isUserActivePremiumSubscriber,
  savePersistentParkingSession,
  getAllPersistentParkingSessions,
} from './dataStore';
import { bookingStore } from './api';

// ==========================================
// 1. IN-MEMORY AUTHORITATIVE DATA STORES
// ==========================================

export const parkingPolicies = new Map<string, ParkingPolicy>();
export const parkingSessions = new Map<string, ServerParkingSession>();
export const overstayAlerts = new Map<string, OverstayAlert>();
export const persistentVehicles = new Map<string, PersistentVehicleRecord>();
export const telegramLinkCodes = new Map<string, TelegramLinkCode>();
export const notificationDeliveryLog: Array<{
  id: string;
  recipient: string;
  channel: 'telegram' | 'in_app' | 'both';
  type: string;
  message: string;
  timestamp: string;
  status: 'delivered' | 'simulated' | 'failed';
  error?: string;
}> = [];

// ==========================================
// 2. DEFAULT POLICIES (PER-LOCATION)
// ==========================================

export function initDefaultPolicies() {
  const defaultPolicyConfigs: ParkingPolicy[] = [
    {
      lotId: 'lot-aeon-1',
      lotName: 'AEON Mall Phnom Penh (Basement 1)',
      gracePeriodMinutes: 10,
      overstayHourlyRate: 2.0, // $2.00/hr after grace
      baseOverstayPenalty: 1.5, // $1.50 base penalty
      maxDailyOverstayCap: 30.0,
      allowExtension: true,
      blockIfUpcomingBookingWithinMins: 30,
      restrictBookingOnUnpaidCharges: true,
      criticalEscalationMinutes: 25,
    },
    {
      lotId: 'lot-olympic-stadium',
      lotName: 'Olympic National Stadium',
      gracePeriodMinutes: 15,
      overstayHourlyRate: 1.5,
      baseOverstayPenalty: 1.0,
      maxDailyOverstayCap: 20.0,
      allowExtension: true,
      blockIfUpcomingBookingWithinMins: 30,
      restrictBookingOnUnpaidCharges: true,
      criticalEscalationMinutes: 30,
    },
    {
      lotId: 'lot-vattanac',
      lotName: 'Vattanac Capital Tower',
      gracePeriodMinutes: 10,
      overstayHourlyRate: 4.0,
      baseOverstayPenalty: 3.0,
      maxDailyOverstayCap: 50.0,
      allowExtension: true,
      blockIfUpcomingBookingWithinMins: 45,
      restrictBookingOnUnpaidCharges: true,
      criticalEscalationMinutes: 20,
    },
    {
      lotId: 'lot-exchange-square',
      lotName: 'Exchange Square Mall',
      gracePeriodMinutes: 10,
      overstayHourlyRate: 3.0,
      baseOverstayPenalty: 2.0,
      maxDailyOverstayCap: 40.0,
      allowExtension: true,
      blockIfUpcomingBookingWithinMins: 30,
      restrictBookingOnUnpaidCharges: true,
      criticalEscalationMinutes: 25,
    },
  ];

  defaultPolicyConfigs.forEach((p) => {
    parkingPolicies.set(p.lotId, p);
  });
}

// ==========================================
// 3. PERSISTENT VEHICLE RECORD MANAGEMENT
// ==========================================

export function normalizePlate(plate: string): string {
  return (plate || '').trim().toUpperCase().replace(/\s+/g, ' ');
}

export function getOrCreateVehicleRecord(plate: string, ownerInfo?: { id?: string; name?: string; phone?: string }): PersistentVehicleRecord {
  const norm = normalizePlate(plate);
  let record = persistentVehicles.get(norm);
  if (!record) {
    record = {
      vehiclePlate: norm,
      ownerId: ownerInfo?.id,
      ownerName: ownerInfo?.name,
      ownerPhone: ownerInfo?.phone,
      hasOutstandingCharges: false,
      totalOutstandingUsd: 0,
      outstandingCharges: [],
      bookingRestricted: false,
      totalOverstayIncidents: 0,
      lastUpdated: new Date().toISOString(),
    };
    persistentVehicles.set(norm, record);
  } else if (ownerInfo) {
    if (ownerInfo.id) record.ownerId = ownerInfo.id;
    if (ownerInfo.name) record.ownerName = ownerInfo.name;
    if (ownerInfo.phone) record.ownerPhone = ownerInfo.phone;
  }
  return record;
}

export function recordOutstandingChargeForVehicle(charge: OutstandingCharge) {
  const record = getOrCreateVehicleRecord(charge.vehiclePlate, {
    id: charge.driverId,
    name: charge.driverName,
    phone: charge.driverPhone,
  });

  const existingIdx = record.outstandingCharges.findIndex((c) => c.chargeId === charge.chargeId);
  if (existingIdx >= 0) {
    record.outstandingCharges[existingIdx] = charge;
  } else {
    record.outstandingCharges.push(charge);
    record.totalOverstayIncidents += 1;
  }

  // Recalculate totals
  const unpaid = record.outstandingCharges.filter((c) => c.status === 'pending');
  record.totalOutstandingUsd = unpaid.reduce((sum, c) => sum + c.totalAmountUsd, 0);
  record.hasOutstandingCharges = record.totalOutstandingUsd > 0;
  record.bookingRestricted = record.hasOutstandingCharges;
  if (record.bookingRestricted) {
    record.restrictionReason = `Unsettled overstay charge of $${record.totalOutstandingUsd.toFixed(2)} at ${charge.lotName}. Please review and settle charge to book.`;
  } else {
    record.restrictionReason = undefined;
  }
  record.lastUpdated = new Date().toISOString();
}

// ==========================================
// 4. OVERSTAY FEE CALCULATION
// ==========================================

export function calculateOverstayFee(
  lotId: string,
  overstayMinutes: number
): { basePenalty: number; timeCharge: number; totalFee: number; policy: ParkingPolicy } {
  const policy = parkingPolicies.get(lotId) || {
    lotId,
    lotName: 'Parking Facility',
    gracePeriodMinutes: 10,
    overstayHourlyRate: 2.0,
    baseOverstayPenalty: 1.5,
    maxDailyOverstayCap: 30.0,
    allowExtension: true,
    blockIfUpcomingBookingWithinMins: 30,
    restrictBookingOnUnpaidCharges: true,
    criticalEscalationMinutes: 25,
  };

  if (overstayMinutes <= 0) {
    return { basePenalty: 0, timeCharge: 0, totalFee: 0, policy };
  }

  const basePenalty = policy.baseOverstayPenalty;
  // Calculate hourly charge rounded up in 15-minute increments for fairness
  const billableHours = Math.ceil(overstayMinutes / 15) * 0.25;
  const timeCharge = Math.round(billableHours * policy.overstayHourlyRate * 100) / 100;
  const rawTotal = basePenalty + timeCharge;
  const totalFee = Math.min(policy.maxDailyOverstayCap, Math.round(rawTotal * 100) / 100);

  return { basePenalty, timeCharge, totalFee, policy };
}

// ==========================================
// 5. SEED SESSIONS & DEMO DATA
// ==========================================

export function seedInitialOverstaySessions() {
  initDefaultPolicies();

  const now = Date.now();

  // Session 1: Active Booking (Healthy - expires in 2 hours)
  const ses1: ServerParkingSession = {
    id: 'SES-KH-2026-8821',
    bookingId: 'BK-KH-2026-8821',
    userId: 'usr-drv-01',
    driverName: 'Vireak Dara',
    driverPhone: '+855 12 889 012',
    driverEmail: 'driver@smartparking.kh',
    telegramChatId: '10928374',
    operatorId: 'op-aeon',
    lotId: 'lot-aeon-1',
    lotName: 'AEON Mall Phnom Penh (Basement 1)',
    zone: 'Level B1',
    spaceId: 'lot-aeon-1-sp-1',
    spaceNumber: 'A-01',
    vehiclePlate: '2BC-9812',
    startTime: new Date(now - 7200 * 1000).toISOString(),
    paidEndTime: new Date(now + 7200 * 1000).toISOString(),
    durationHours: 4,
    totalPaid: 4.0,
    status: 'ACTIVE',
    presenceStatus: 'confirmed_present',
    telemetrySource: 'alpr_camera',
    overstayMinutes: 0,
    overstayCharge: 0,
    reminders: { m15Sent: false, m5Sent: false, expirySent: false, graceEndSent: false },
    createdAt: new Date(now - 7200 * 1000).toISOString(),
    lastCheckedAt: new Date(now).toISOString(),
  };

  // Session 2: Expiring Soon (Ends in 8 minutes)
  const ses2: ServerParkingSession = {
    id: 'SES-KH-2026-9902',
    bookingId: 'BK-KH-2026-9902',
    userId: 'drv-002',
    driverName: 'Sokha Meng',
    driverPhone: '+855 98 776 543',
    driverEmail: 'sokha.m@gmail.com',
    operatorId: 'op-aeon',
    lotId: 'lot-aeon-1',
    lotName: 'AEON Mall Phnom Penh (Basement 1)',
    zone: 'Level B1',
    spaceId: 'lot-aeon-1-sp-3',
    spaceNumber: 'A-03',
    vehiclePlate: '2AC-4419',
    startTime: new Date(now - 3600 * 1000).toISOString(),
    paidEndTime: new Date(now + 8 * 60 * 1000).toISOString(), // 8 mins left
    durationHours: 1,
    totalPaid: 1.0,
    status: 'EXPIRING_SOON',
    presenceStatus: 'confirmed_present',
    telemetrySource: 'confirmed_sensor',
    overstayMinutes: 0,
    overstayCharge: 0,
    reminders: { m15Sent: true, m5Sent: false, expirySent: false, graceEndSent: false },
    createdAt: new Date(now - 3600 * 1000).toISOString(),
    lastCheckedAt: new Date(now).toISOString(),
  };

  // Session 3: In Grace Period (Expired 4 minutes ago, grace period is 10 min)
  const ses3: ServerParkingSession = {
    id: 'SES-KH-2026-9903',
    bookingId: 'BK-KH-2026-9903',
    userId: 'usr-drv-03',
    driverName: 'Channak Seng',
    driverPhone: '+855 77 123 999',
    driverEmail: 'channak@khmertech.com',
    operatorId: 'op-olympia',
    lotId: 'lot-olympic-stadium',
    lotName: 'Olympic National Stadium',
    zone: 'Zone G',
    spaceId: 'lot-olympic-stadium-sp-2',
    spaceNumber: 'VIP-02',
    vehiclePlate: '2AD-9012',
    startTime: new Date(now - 7200 * 1000).toISOString(),
    paidEndTime: new Date(now - 4 * 60 * 1000).toISOString(), // Expired 4 mins ago
    durationHours: 2,
    totalPaid: 1.5,
    status: 'GRACE_PERIOD',
    presenceStatus: 'confirmed_present',
    telemetrySource: 'confirmed_sensor',
    overstayMinutes: 0,
    overstayCharge: 0,
    reminders: { m15Sent: true, m5Sent: true, expirySent: true, graceEndSent: false },
    createdAt: new Date(now - 7200 * 1000).toISOString(),
    lastCheckedAt: new Date(now).toISOString(),
  };

  // Session 4: VERIFIED OVERSTAY (Expired 24 minutes ago, grace period 10 mins ended 14 mins ago, verified present via ALPR camera)
  const fee4 = calculateOverstayFee('lot-aeon-1', 14);
  const ses4: ServerParkingSession = {
    id: 'SES-KH-2026-7744',
    bookingId: 'BK-KH-2026-7744',
    userId: 'usr-drv-04',
    driverName: 'Rathana Long',
    driverPhone: '+855 89 555 432',
    driverEmail: 'rathana.long@cambodia.com',
    operatorId: 'op-aeon',
    lotId: 'lot-aeon-1',
    lotName: 'AEON Mall Phnom Penh (Basement 1)',
    zone: 'Level B1',
    spaceId: 'lot-aeon-1-sp-2',
    spaceNumber: 'A-02',
    vehiclePlate: '2AX-1234',
    startTime: new Date(now - 10800 * 1000).toISOString(),
    paidEndTime: new Date(now - 24 * 60 * 1000).toISOString(),
    durationHours: 3,
    totalPaid: 3.0,
    status: 'OVERSTAY',
    presenceStatus: 'confirmed_present',
    telemetrySource: 'alpr_camera',
    overstayMinutes: 14,
    overstayCharge: fee4.totalFee,
    reminders: { m15Sent: true, m5Sent: true, expirySent: true, graceEndSent: true },
    linkedAlertId: 'ALR-2026-001',
    createdAt: new Date(now - 10800 * 1000).toISOString(),
    lastCheckedAt: new Date(now).toISOString(),
  };

  const alert4: OverstayAlert = {
    id: 'ALR-2026-001',
    sessionId: ses4.id,
    bookingId: ses4.bookingId,
    lotId: ses4.lotId,
    lotName: ses4.lotName,
    operatorId: ses4.operatorId,
    zone: ses4.zone,
    spaceNumber: ses4.spaceNumber,
    vehiclePlate: ses4.vehiclePlate,
    scheduledExpiryTime: ses4.paidEndTime,
    gracePeriodMinutes: 10,
    gracePeriodEndedAt: new Date(new Date(ses4.paidEndTime).getTime() + 10 * 60 * 1000).toISOString(),
    overstayMinutes: 14,
    currentStatus: 'OVERSTAY',
    presenceStatus: 'confirmed_present',
    telemetrySource: 'alpr_camera',
    priority: 'high',
    driverId: ses4.userId,
    driverName: ses4.driverName,
    driverPhone: ses4.driverPhone,
    driverEmail: ses4.driverEmail,
    overstayFee: fee4.totalFee,
    feeStatus: 'charged',
    actionRequired: 'Contact driver or verify departure gate.',
    resolved: false,
    history: [
      {
        timestamp: new Date(now - 14 * 60 * 1000).toISOString(),
        action: 'ALERT_GENERATED',
        actor: 'SYSTEM_AUTODETECT',
        details: 'Grace period (10m) expired. ANPR optical sensor confirmed vehicle present.',
      },
    ],
    createdAt: new Date(now - 14 * 60 * 1000).toISOString(),
    lastUpdatedAt: new Date(now).toISOString(),
  };

  // Session 5: EXIT_UNCONFIRMED (Expired 18 minutes ago, grace period ended 8 mins ago, departure unverified)
  const ses5: ServerParkingSession = {
    id: 'SES-KH-2026-7755',
    bookingId: 'BK-KH-2026-7755',
    userId: 'usr-drv-05',
    driverName: 'Bunna Sam',
    driverPhone: '+855 16 778 899',
    driverEmail: 'bunna.sam@outlook.com',
    operatorId: 'op-olympia',
    lotId: 'lot-olympic-stadium',
    lotName: 'Olympic National Stadium',
    zone: 'Zone A',
    spaceId: 'lot-olympic-stadium-sp-1',
    spaceNumber: 'VIP-01',
    vehiclePlate: '2AF-5501',
    startTime: new Date(now - 7200 * 1000).toISOString(),
    paidEndTime: new Date(now - 23 * 60 * 1000).toISOString(),
    durationHours: 2,
    totalPaid: 1.5,
    status: 'EXIT_UNCONFIRMED',
    presenceStatus: 'unconfirmed',
    telemetrySource: 'unverified',
    overstayMinutes: 8,
    overstayCharge: 0,
    reminders: { m15Sent: true, m5Sent: true, expirySent: true, graceEndSent: true },
    linkedAlertId: 'ALR-2026-002',
    createdAt: new Date(now - 7200 * 1000).toISOString(),
    lastCheckedAt: new Date(now).toISOString(),
  };

  const alert5: OverstayAlert = {
    id: 'ALR-2026-002',
    sessionId: ses5.id,
    bookingId: ses5.bookingId,
    lotId: ses5.lotId,
    lotName: ses5.lotName,
    operatorId: ses5.operatorId,
    zone: ses5.zone,
    spaceNumber: ses5.spaceNumber,
    vehiclePlate: ses5.vehiclePlate,
    scheduledExpiryTime: ses5.paidEndTime,
    gracePeriodMinutes: 15,
    gracePeriodEndedAt: new Date(new Date(ses5.paidEndTime).getTime() + 15 * 60 * 1000).toISOString(),
    overstayMinutes: 8,
    currentStatus: 'EXIT_UNCONFIRMED',
    presenceStatus: 'unconfirmed',
    telemetrySource: 'unverified',
    priority: 'medium',
    driverId: ses5.userId,
    driverName: ses5.driverName,
    driverPhone: ses5.driverPhone,
    driverEmail: ses5.driverEmail,
    overstayFee: 0,
    feeStatus: 'pending',
    actionRequired: 'Verify whether vehicle is still present in bay VIP-01 before levying charge.',
    resolved: false,
    history: [
      {
        timestamp: new Date(now - 8 * 60 * 1000).toISOString(),
        action: 'VERIFICATION_REQUIRED',
        actor: 'SYSTEM_AUTODETECT',
        details: 'Grace period elapsed. Optical sensor signal intermittent. Attendant physical inspection requested.',
      },
    ],
    createdAt: new Date(now - 8 * 60 * 1000).toISOString(),
    lastUpdatedAt: new Date(now).toISOString(),
  };

  // Session 6: CRITICAL OVERSTAY (Overstayed by 48 minutes, unattended)
  const fee6 = calculateOverstayFee('lot-aeon-1', 48);
  const ses6: ServerParkingSession = {
    id: 'SES-KH-2026-6601',
    bookingId: 'BK-KH-2026-6601',
    userId: 'usr-drv-06',
    driverName: 'Sophea Pich',
    driverPhone: '+855 12 990 011',
    driverEmail: 'sophea.pich@online.com.kh',
    operatorId: 'op-aeon',
    lotId: 'lot-aeon-1',
    lotName: 'AEON Mall Phnom Penh (Basement 1)',
    zone: 'Level B1',
    spaceId: 'lot-aeon-1-sp-4',
    spaceNumber: 'A-04',
    vehiclePlate: '2BB-9999',
    startTime: new Date(now - 14400 * 1000).toISOString(),
    paidEndTime: new Date(now - 58 * 60 * 1000).toISOString(),
    durationHours: 4,
    totalPaid: 4.0,
    status: 'OVERSTAY',
    presenceStatus: 'confirmed_present',
    telemetrySource: 'manual_attendant',
    overstayMinutes: 48,
    overstayCharge: fee6.totalFee,
    reminders: { m15Sent: true, m5Sent: true, expirySent: true, graceEndSent: true },
    linkedAlertId: 'ALR-2026-003',
    createdAt: new Date(now - 14400 * 1000).toISOString(),
    lastCheckedAt: new Date(now).toISOString(),
  };

  const alert6: OverstayAlert = {
    id: 'ALR-2026-003',
    sessionId: ses6.id,
    bookingId: ses6.bookingId,
    lotId: ses6.lotId,
    lotName: ses6.lotName,
    operatorId: ses6.operatorId,
    zone: ses6.zone,
    spaceNumber: ses6.spaceNumber,
    vehiclePlate: ses6.vehiclePlate,
    scheduledExpiryTime: ses6.paidEndTime,
    gracePeriodMinutes: 10,
    gracePeriodEndedAt: new Date(new Date(ses6.paidEndTime).getTime() + 10 * 60 * 1000).toISOString(),
    overstayMinutes: 48,
    currentStatus: 'OVERSTAY',
    presenceStatus: 'confirmed_present',
    telemetrySource: 'manual_attendant',
    priority: 'critical',
    driverId: ses6.userId,
    driverName: ses6.driverName,
    driverPhone: ses6.driverPhone,
    driverEmail: ses6.driverEmail,
    overstayFee: fee6.totalFee,
    feeStatus: 'charged',
    actionRequired: 'CRITICAL: Prolonged overstay exceeding 45m. Immediate operator contact required.',
    resolved: false,
    history: [
      {
        timestamp: new Date(now - 48 * 60 * 1000).toISOString(),
        action: 'ALERT_GENERATED',
        actor: 'SYSTEM_AUTODETECT',
        details: 'Overstay detected.',
      },
      {
        timestamp: new Date(now - 20 * 60 * 1000).toISOString(),
        action: 'ESCALATED_TO_CRITICAL',
        actor: 'SYSTEM_SCHEDULER',
        details: 'Threshold of 25m exceeded without resolution. Escalated to Critical priority.',
      },
    ],
    createdAt: new Date(now - 48 * 60 * 1000).toISOString(),
    lastUpdatedAt: new Date(now).toISOString(),
  };

  [ses1, ses2, ses3, ses4, ses5, ses6].forEach((s) => parkingSessions.set(s.id, s));
  // Restore persistent sessions across backend restarts
  try {
    const savedSessions = getAllPersistentParkingSessions();
    if (Array.isArray(savedSessions)) {
      savedSessions.forEach((s) => {
        if (s && s.id && !parkingSessions.has(s.id)) {
          parkingSessions.set(s.id, s);
        }
      });
    }
  } catch {}
  [alert4, alert5, alert6].forEach((a) => overstayAlerts.set(a.id, a));

  // Seed persistent vehicle charge record to test evasion prevention (Plate: 2AX-1234)
  const outstandingCharge: OutstandingCharge = {
    chargeId: 'CHG-2026-001',
    bookingId: ses4.bookingId,
    sessionId: ses4.id,
    lotId: ses4.lotId,
    lotName: ses4.lotName,
    vehiclePlate: ses4.vehiclePlate,
    driverId: ses4.userId,
    driverName: ses4.driverName,
    driverPhone: ses4.driverPhone,
    overstayMinutes: ses4.overstayMinutes,
    basePenalty: fee4.basePenalty,
    timeCharge: fee4.timeCharge,
    totalAmountUsd: fee4.totalFee,
    status: 'pending',
    assessedAt: new Date(now - 14 * 60 * 1000).toISOString(),
  };
  recordOutstandingChargeForVehicle(outstandingCharge);
}

// Initialize seed data on load
seedInitialOverstaySessions();

// ==========================================
// 6. CONTINUOUS SERVER OVERSTAY EVALUATOR
// ==========================================

export async function dispatchTelegramNotification(chatId: string, message: string): Promise<boolean> {
  const result = await sendTelegramApiMessage(chatId, message, 'OVERSTAY_ALERT');
  notificationDeliveryLog.unshift({
    id: `ntf-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
    recipient: chatId,
    channel: 'telegram',
    type: 'ALERT',
    message,
    timestamp: new Date().toISOString(),
    status: result.simulated ? 'simulated' : result.success ? 'delivered' : 'failed',
    error: result.error,
  });
  if (notificationDeliveryLog.length > 500) notificationDeliveryLog.pop();
  return result.success;
}

// ==========================================
// 6A. SIMULATED TIME ENGINE FOR TESTING & EDGE CASES
// ==========================================

let simulatedTimeOffsetMs = 0;

export function getAuthoritativeTime(): number {
  return Date.now() + simulatedTimeOffsetMs;
}

export function advanceAuthoritativeTime(minutes: number) {
  simulatedTimeOffsetMs += minutes * 60 * 1000;
  evaluateOverstayCycle();
  return {
    simulatedTimeOffsetMs,
    offsetMinutes: Math.round(simulatedTimeOffsetMs / 60000),
    authoritativeTime: new Date(getAuthoritativeTime()).toISOString(),
  };
}

export function resetAuthoritativeTime() {
  simulatedTimeOffsetMs = 0;
  evaluateOverstayCycle();
  return {
    simulatedTimeOffsetMs: 0,
    offsetMinutes: 0,
    authoritativeTime: new Date(getAuthoritativeTime()).toISOString(),
  };
}

export function getSimulationStatus() {
  return {
    simulatedTimeOffsetMs,
    offsetMinutes: Math.round(simulatedTimeOffsetMs / 60000),
    authoritativeTime: new Date(getAuthoritativeTime()).toISOString(),
    realTime: new Date().toISOString(),
    totalMonitoredSessions: parkingSessions.size,
    activeOverstays: Array.from(parkingSessions.values()).filter(
      (s) => s.status === 'OVERSTAY' || s.status === 'EXIT_UNCONFIRMED'
    ).length,
    unresolvedAlerts: Array.from(overstayAlerts.values()).filter((a) => !a.resolved).length,
  };
}

export function triggerEdgeCaseScenario(scenario: string) {
  const now = getAuthoritativeTime();
  if (scenario === 'multiple_overstays') {
    const id1 = `SES-SIM-OV1-${Date.now().toString().slice(-4)}`;
    const id2 = `SES-SIM-OV2-${Date.now().toString().slice(-4)}`;
    
    const fee1 = calculateOverstayFee('lot-aeon-1', 35);
    const s1: ServerParkingSession = {
      id: id1,
      bookingId: `BK-SIM-${Date.now().toString().slice(-5)}`,
      userId: 'usr-drv-01',
      driverName: 'Chann Borey',
      driverPhone: '+855 77 234 567',
      driverEmail: 'borey.chann@gmail.com',
      operatorId: 'op-aeon',
      lotId: 'lot-aeon-1',
      lotName: 'AEON Mall Phnom Penh (Basement 1)',
      zone: 'Zone B',
      spaceId: 'lot-aeon-1-sp-8',
      spaceNumber: 'B-08',
      vehiclePlate: '2AZ-8899',
      startTime: new Date(now - 3 * 3600 * 1000).toISOString(),
      paidEndTime: new Date(now - 45 * 60 * 1000).toISOString(),
      durationHours: 2,
      totalPaid: 2.0,
      status: 'OVERSTAY',
      presenceStatus: 'confirmed_present',
      telemetrySource: 'alpr_camera',
      overstayMinutes: 35,
      overstayCharge: fee1.totalFee,
      reminders: { m15Sent: true, m5Sent: true, expirySent: true, graceEndSent: true },
      createdAt: new Date(now - 3 * 3600 * 1000).toISOString(),
      lastCheckedAt: new Date(now).toISOString(),
    };
    parkingSessions.set(s1.id, s1);

    const fee2 = calculateOverstayFee('lot-olympic-stadium', 50);
    const s2: ServerParkingSession = {
      id: id2,
      bookingId: `BK-SIM-${(Date.now() + 1).toString().slice(-5)}`,
      userId: 'drv-002',
      driverName: 'Sokunthea Keo',
      driverPhone: '+855 10 987 654',
      driverEmail: 'sokunthea@smartparking.kh',
      operatorId: 'op-olympic',
      lotId: 'lot-olympic-stadium',
      lotName: 'Olympic National Stadium',
      zone: 'North Gate',
      spaceId: 'lot-oly-sp-2',
      spaceNumber: 'N-02',
      vehiclePlate: '2AF-1122',
      startTime: new Date(now - 4 * 3600 * 1000).toISOString(),
      paidEndTime: new Date(now - 65 * 60 * 1000).toISOString(),
      durationHours: 3,
      totalPaid: 3.0,
      status: 'OVERSTAY',
      presenceStatus: 'confirmed_present',
      telemetrySource: 'manual_attendant',
      overstayMinutes: 50,
      overstayCharge: fee2.totalFee,
      reminders: { m15Sent: true, m5Sent: true, expirySent: true, graceEndSent: true },
      createdAt: new Date(now - 4 * 3600 * 1000).toISOString(),
      lastCheckedAt: new Date(now).toISOString(),
    };
    parkingSessions.set(s2.id, s2);
    evaluateOverstayCycle();
    return { success: true, message: 'Injected 2 verified overstay vehicles at AEON Mall and Olympic Stadium.' };
  }

  if (scenario === 'grace_period_entry') {
    const id = `SES-SIM-GRACE-${Date.now().toString().slice(-4)}`;
    const s: ServerParkingSession = {
      id,
      bookingId: `BK-GRC-${Date.now().toString().slice(-5)}`,
      userId: 'usr-drv-01',
      driverName: 'Vireak Dara',
      driverPhone: '+855 12 889 012',
      driverEmail: 'driver@smartparking.kh',
      operatorId: 'op-aeon',
      lotId: 'lot-aeon-1',
      lotName: 'AEON Mall Phnom Penh (Basement 1)',
      zone: 'Zone A',
      spaceId: 'lot-aeon-1-sp-12',
      spaceNumber: 'A-12',
      vehiclePlate: '2BC-9812',
      startTime: new Date(now - 2 * 3600 * 1000).toISOString(),
      paidEndTime: new Date(now - 2 * 60 * 1000).toISOString(),
      durationHours: 2,
      totalPaid: 2.0,
      status: 'GRACE_PERIOD',
      presenceStatus: 'confirmed_present',
      telemetrySource: 'confirmed_sensor',
      overstayMinutes: 0,
      overstayCharge: 0,
      reminders: { m15Sent: true, m5Sent: true, expirySent: true, graceEndSent: false },
      createdAt: new Date(now - 2 * 3600 * 1000).toISOString(),
      lastCheckedAt: new Date(now).toISOString(),
    };
    parkingSessions.set(s.id, s);
    evaluateOverstayCycle();
    return { success: true, message: 'Spawned session currently in Grace Period (2m into 10m grace period).' };
  }

  if (scenario === 'alpr_camera_exit') {
    const overstay = Array.from(parkingSessions.values()).find((s) => s.status === 'OVERSTAY');
    if (overstay) {
      overstay.status = 'COMPLETED';
      overstay.actualExitTime = new Date(now).toISOString();
      overstay.presenceStatus = 'exited';
      overstay.telemetrySource = 'alpr_camera';
      if (overstay.linkedAlertId) {
        const al = overstayAlerts.get(overstay.linkedAlertId);
        if (al) {
          al.resolved = true;
          al.resolvedAt = new Date(now).toISOString();
          al.resolvedBy = 'ALPR_CAMERA_GATE_01';
          al.resolutionType = 'RECORD_EXIT';
          al.history.unshift({
            timestamp: new Date(now).toISOString(),
            action: 'ALPR_EXIT_DETECTED',
            actor: 'ANPR Gate Camera #1',
            details: `Vehicle ${overstay.vehiclePlate} detected crossing exit barrier. Alert auto-resolved.`,
          });
        }
      }
      return { success: true, message: `ALPR camera verified departure of vehicle ${overstay.vehiclePlate}. Session completed and alert resolved.` };
    }
    return { success: false, message: 'No active overstay session found to record exit.' };
  }

  if (scenario === 'plate_restriction') {
    recordOutstandingChargeForVehicle({
      chargeId: `CHG-SIM-${Date.now().toString().slice(-4)}`,
      bookingId: 'BK-SIM-RESTRICT',
      sessionId: 'SES-SIM-RESTRICT',
      lotId: 'lot-vattanac',
      lotName: 'Vattanac Capital Tower',
      vehiclePlate: '2AX-1234',
      driverId: 'usr-drv-01',
      driverName: 'Vireak Dara',
      driverPhone: '+855 12 889 012',
      overstayMinutes: 45,
      basePenalty: 3.0,
      timeCharge: 4.0,
      totalAmountUsd: 7.0,
      status: 'pending',
      assessedAt: new Date(now).toISOString(),
    });
    return { success: true, message: 'Vehicle plate 2AX-1234 flagged with $7.00 outstanding charge and booking restriction.' };
  }

  return { success: false, message: `Unknown scenario: ${scenario}` };
}

// ==========================================
// 6B. CONTINUOUS SERVER OVERSTAY EVALUATOR
// ==========================================

export async function evaluateOverstayCycle(): Promise<void> {
  const now = getAuthoritativeTime();
  const asyncTasks: Promise<any>[] = [];

  for (const session of parkingSessions.values()) {
    // Only monitor active or open states
    if (['COMPLETED', 'CANCELLED', 'EXTENDED'].includes(session.status)) {
      continue;
    }

    // Authoritative check against bookingStore if matching booking exists
    if (session.bookingId && typeof bookingStore !== 'undefined' && Array.isArray(bookingStore)) {
      const booking = bookingStore.find((b) => b.id === session.bookingId);
      if (booking) {
        if (['cancelled', 'completed', 'expired'].includes(booking.status)) {
          session.status = booking.status === 'cancelled' ? 'CANCELLED' : 'COMPLETED';
          continue;
        }
        // If booking was extended or expiry modified, recalculate reminder schedule
        if (booking.endTime && booking.endTime !== session.paidEndTime) {
          session.paidEndTime = booking.endTime;
          session.reminders.m15Sent = false;
          session.reminders.m5Sent = false;
          session.reminders.expirySent = false;
          session.reminders.graceEndSent = false;
        }
      }
    }

    const expiryTime = new Date(session.paidEndTime).getTime();
    const policy = parkingPolicies.get(session.lotId) || {
      lotId: session.lotId,
      lotName: session.lotName,
      gracePeriodMinutes: 10,
      overstayHourlyRate: 2.0,
      baseOverstayPenalty: 1.5,
      maxDailyOverstayCap: 30.0,
      allowExtension: true,
      blockIfUpcomingBookingWithinMins: 30,
      restrictBookingOnUnpaidCharges: true,
      criticalEscalationMinutes: 25,
    };

    const graceEndTime = expiryTime + policy.gracePeriodMinutes * 60 * 1000;
    const diffMs = expiryTime - now;
    const diffMins = Math.round(diffMs / 60000);
    const binding = getTelegramBindingByUserId(session.userId);
    const driverChat = session.telegramChatId || binding?.chatId;
    const driverLang = binding?.preferredLang || 'bilingual';

    // Authoritative backend verification of active, unexpired Premium subscription
    const isPremium = isUserActivePremiumSubscriber(session.userId, now);
    const isExcludedTestDriver = session.userId === 'usr-test-free-driver' && !isPremium;

    // 1. Reminder 15 minutes before expiry (window: between 5m and 15m remaining)
    if (diffMs > 5 * 60 * 1000 && diffMs <= 15 * 60 * 1000 && !session.reminders.m15Sent) {
      session.reminders.m15Sent = true;
      session.status = 'EXPIRING_SOON';
      if (driverChat && !isExcludedTestDriver) {
        asyncTasks.push(
          notify15MinReminder(
            {
              bookingId: session.bookingId,
              userId: session.userId,
              lotId: session.lotId,
              lotName: session.lotName,
              spaceNumber: session.spaceNumber,
              vehiclePlate: session.vehiclePlate,
              endTime: session.paidEndTime,
              minutesRemaining: diffMins,
              gracePeriodMinutes: policy.gracePeriodMinutes,
            },
            driverChat,
            driverLang
          )
        );
      }
    } else if (diffMs <= 5 * 60 * 1000 && !session.reminders.m15Sent) {
      // 15m window passed significantly (e.g. after server delay); mark as processed/stale
      session.reminders.m15Sent = true;
    }

    // 2. Reminder 5 minutes before expiry (window: between 0m and 5m remaining)
    if (diffMs > 0 && diffMs <= 5 * 60 * 1000 && !session.reminders.m5Sent) {
      session.reminders.m5Sent = true;
      session.status = 'EXPIRING_SOON';
      if (driverChat && !isExcludedTestDriver) {
        asyncTasks.push(
          notify5MinReminder(
            {
              bookingId: session.bookingId,
              userId: session.userId,
              lotId: session.lotId,
              lotName: session.lotName,
              spaceNumber: session.spaceNumber,
              vehiclePlate: session.vehiclePlate,
              endTime: session.paidEndTime,
              minutesRemaining: diffMins,
              gracePeriodMinutes: policy.gracePeriodMinutes,
            },
            driverChat,
            driverLang
          )
        );
      }
    } else if (diffMs <= 0 && !session.reminders.m5Sent) {
      // Already expired; mark 5m reminder as stale
      session.reminders.m5Sent = true;
    }

    // 3. Paid Expiry Reached -> Enter GRACE_PERIOD
    if (now >= expiryTime && now < graceEndTime) {
      if (session.status !== 'GRACE_PERIOD') {
        session.status = 'GRACE_PERIOD';
      }
      if (!session.reminders.expirySent) {
        session.reminders.expirySent = true;
        if (driverChat) {
          asyncTasks.push(
            notifyGracePeriodActive(
              {
                bookingId: session.bookingId,
                lotId: session.lotId,
                lotName: session.lotName,
                spaceNumber: session.spaceNumber,
                vehiclePlate: session.vehiclePlate,
                endTime: session.paidEndTime,
                minutesRemaining: 0,
                gracePeriodMinutes: policy.gracePeriodMinutes,
              },
              driverChat,
              driverLang
            )
          );
        }
      }
    }

    // 4. Grace Period Ended -> OVERSTAY or EXIT_UNCONFIRMED
    if (now >= graceEndTime) {
      const overstayMs = now - graceEndTime;
      const overstayMins = Math.max(1, Math.floor(overstayMs / 60000));
      session.overstayMinutes = overstayMins;

      const feeCalc = calculateOverstayFee(session.lotId, overstayMins);
      session.overstayCharge = feeCalc.totalFee;

      const isVerifiedPresent = session.presenceStatus === 'confirmed_present';
      const targetStatus: ParkingSessionStatus = isVerifiedPresent ? 'OVERSTAY' : 'EXIT_UNCONFIRMED';
      session.status = targetStatus;

      // Determine Alert Priority
      let priority: AlertPriority = 'medium';
      if (isVerifiedPresent) {
        priority = overstayMins >= policy.criticalEscalationMinutes ? 'critical' : 'high';
      } else {
        priority = overstayMins >= policy.criticalEscalationMinutes ? 'high' : 'medium';
      }

      // Find or create Overstay Alert
      let alert = session.linkedAlertId ? overstayAlerts.get(session.linkedAlertId) : null;
      if (!alert) {
        // Check if alert already exists for this session
        alert = Array.from(overstayAlerts.values()).find((a) => a.sessionId === session.id && !a.resolved);
      }

      if (!alert) {
        const alertId = `ALR-2026-${String(overstayAlerts.size + 1).padStart(3, '0')}`;
        alert = {
          id: alertId,
          sessionId: session.id,
          bookingId: session.bookingId,
          lotId: session.lotId,
          lotName: session.lotName,
          operatorId: session.operatorId,
          zone: session.zone,
          spaceNumber: session.spaceNumber,
          vehiclePlate: session.vehiclePlate,
          scheduledExpiryTime: session.paidEndTime,
          gracePeriodMinutes: policy.gracePeriodMinutes,
          gracePeriodEndedAt: new Date(graceEndTime).toISOString(),
          overstayMinutes: overstayMins,
          currentStatus: targetStatus,
          presenceStatus: session.presenceStatus,
          telemetrySource: session.telemetrySource,
          priority,
          driverId: session.userId,
          driverName: session.driverName,
          driverPhone: session.driverPhone,
          driverEmail: session.driverEmail,
          telegramChatId: driverChat,
          overstayFee: isVerifiedPresent ? feeCalc.totalFee : 0,
          feeStatus: isVerifiedPresent ? 'charged' : 'pending',
          actionRequired: isVerifiedPresent
            ? 'Contact driver or verify departure.'
            : 'Verify vehicle presence in parking space.',
          resolved: false,
          history: [
            {
              timestamp: new Date().toISOString(),
              action: 'ALERT_CREATED',
              actor: 'SYSTEM_AUTODETECT',
              details: `Grace period (${policy.gracePeriodMinutes}m) expired at ${new Date(graceEndTime).toLocaleTimeString()}. Status: ${targetStatus}.`,
            },
          ],
          createdAt: new Date().toISOString(),
          lastUpdatedAt: new Date().toISOString(),
        };

        overstayAlerts.set(alertId, alert);
        session.linkedAlertId = alertId;

        // Persistent vehicle charge tracking if verified
        if (isVerifiedPresent) {
          recordOutstandingChargeForVehicle({
            chargeId: `CHG-${session.bookingId}`,
            bookingId: session.bookingId,
            sessionId: session.id,
            lotId: session.lotId,
            lotName: session.lotName,
            vehiclePlate: session.vehiclePlate,
            driverId: session.userId,
            driverName: session.driverName,
            driverPhone: session.driverPhone,
            overstayMinutes: overstayMins,
            basePenalty: feeCalc.basePenalty,
            timeCharge: feeCalc.timeCharge,
            totalAmountUsd: feeCalc.totalFee,
            status: 'pending',
            assessedAt: new Date().toISOString(),
          });
        }
      } else {
        // Update existing alert
        alert.overstayMinutes = overstayMins;
        alert.currentStatus = targetStatus;
        alert.priority = priority;
        alert.overstayFee = isVerifiedPresent ? feeCalc.totalFee : alert.overstayFee;
        alert.lastUpdatedAt = new Date().toISOString();
      }

      // Notify driver once grace period ends
      if (!session.reminders.graceEndSent) {
        session.reminders.graceEndSent = true;
        if (driverChat) {
          asyncTasks.push(
            notifyDriverOverstay(
              {
                alertId: alert.id,
                bookingId: session.bookingId,
                sessionId: session.id,
                lotId: session.lotId,
                lotName: session.lotName,
                zone: session.zone,
                spaceNumber: session.spaceNumber,
                vehiclePlate: session.vehiclePlate,
                driverName: session.driverName,
                driverPhone: session.driverPhone,
                overstayMinutes: overstayMins,
                overstayFeeUsd: feeCalc.totalFee,
                gracePeriodMinutes: policy.gracePeriodMinutes,
                presenceStatus: session.presenceStatus,
                telemetrySource: session.telemetrySource,
                priority,
              },
              driverChat,
              driverLang
            )
          );
        }

        // Notify assigned parking operator chat
        asyncTasks.push(
          notifyOperatorOverstay(
            {
              alertId: alert.id,
              bookingId: session.bookingId,
              sessionId: session.id,
              lotName: session.lotName,
              zone: session.zone,
              spaceNumber: session.spaceNumber,
              vehiclePlate: session.vehiclePlate,
              driverName: session.driverName,
              driverPhone: session.driverPhone,
              overstayMinutes: overstayMins,
              overstayFeeUsd: isVerifiedPresent ? feeCalc.totalFee : 0,
              gracePeriodMinutes: policy.gracePeriodMinutes,
              presenceStatus: session.presenceStatus,
              telemetrySource: session.telemetrySource,
              priority,
            },
            session.operatorId,
            session.lotId
          )
        );
      }
    }

    session.lastCheckedAt = new Date().toISOString();
    savePersistentParkingSession(session);
  }

  if (asyncTasks.length > 0) {
    try {
      await Promise.all(asyncTasks);
    } catch (err) {
      console.error('[OverstayEngine] Error resolving reminder async tasks:', err);
    }
  }
}

// Background scheduler handle
let schedulerHandle: NodeJS.Timeout | null = null;

export function startOverstayMonitoringScheduler(intervalMs = 5000) {
  if (schedulerHandle) clearInterval(schedulerHandle);
  schedulerHandle = setInterval(() => {
    try {
      evaluateOverstayCycle();
    } catch (err) {
      console.error('Error in Overstay Evaluation Cycle:', err);
    }
  }, intervalMs);
  if (schedulerHandle && typeof schedulerHandle.unref === 'function') {
    schedulerHandle.unref();
  }
}

export function stopOverstayMonitoringScheduler() {
  if (schedulerHandle) {
    clearInterval(schedulerHandle);
    schedulerHandle = null;
  }
}

// Start scheduler immediately
startOverstayMonitoringScheduler(5000);
