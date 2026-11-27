/**
 * Smart Parking Cambodia - Overstay Detection, Session Lifecycle & Alert Engine
 * 
 * Server-authoritative overstay monitoring, automated grace period tracking,
 * manager alert generation, role-based action processing, audit trail recording,
 * and persistent vehicle charge enforcement.
 */

export type ParkingSessionStatus =
  | 'BOOKED'
  | 'ACTIVE'
  | 'EXPIRING_SOON'
  | 'GRACE_PERIOD'
  | 'EXIT_UNCONFIRMED'
  | 'OVERSTAY'
  | 'EXTENSION_PENDING'
  | 'EXTENDED'
  | 'PAYMENT_DUE'
  | 'DISPUTED'
  | 'EXIT_PENDING'
  | 'COMPLETED'
  | 'CANCELLED';

export type AlertPriority = 'warning' | 'medium' | 'high' | 'critical';
export type PresenceStatus = 'unconfirmed' | 'confirmed_present' | 'exited' | 'disputed';
export type TelemetrySource = 'alpr_camera' | 'confirmed_sensor' | 'manual_attendant' | 'unverified';

export interface ParkingPolicy {
  lotId: string;
  lotName: string;
  gracePeriodMinutes: number; // e.g. 10 mins
  overstayHourlyRate: number; // USD per hour beyond grace period
  baseOverstayPenalty: number; // Flat fee charged when entering verified overstay
  maxDailyOverstayCap: number; // Maximum overstay charge per 24 hours
  allowExtension: boolean;
  blockIfUpcomingBookingWithinMins: number; // Prevent extension if another driver booked space
  restrictBookingOnUnpaidCharges: boolean; // Flag/block vehicles with unpaid charges
  criticalEscalationMinutes: number; // When to escalate to critical priority (e.g. 30 mins)
}

export interface OutstandingCharge {
  chargeId: string;
  bookingId: string;
  sessionId: string;
  lotId: string;
  lotName: string;
  vehiclePlate: string;
  driverId: string;
  driverName: string;
  driverPhone: string;
  overstayMinutes: number;
  basePenalty: number;
  timeCharge: number;
  totalAmountUsd: number;
  status: 'pending' | 'disputed' | 'waived' | 'paid';
  disputeReason?: string;
  disputeEvidence?: string;
  waiverReason?: string;
  waivedBy?: string;
  assessedAt: string;
  resolvedAt?: string;
}

export interface PersistentVehicleRecord {
  vehiclePlate: string;
  ownerId?: string;
  ownerName?: string;
  ownerPhone?: string;
  hasOutstandingCharges: boolean;
  totalOutstandingUsd: number;
  outstandingCharges: OutstandingCharge[];
  bookingRestricted: boolean;
  restrictionReason?: string;
  totalOverstayIncidents: number;
  lastUpdated: string;
}

export interface OverstayAlert {
  id: string; // ALR-2026-XXXX
  sessionId: string;
  bookingId: string;
  lotId: string;
  lotName: string;
  operatorId: string;
  zone: string;
  spaceNumber: string;
  vehiclePlate: string;
  scheduledExpiryTime: string; // ISO
  gracePeriodMinutes: number;
  gracePeriodEndedAt: string; // ISO
  overstayMinutes: number;
  currentStatus: ParkingSessionStatus;
  presenceStatus: PresenceStatus;
  telemetrySource: TelemetrySource;
  priority: AlertPriority;
  driverId: string;
  driverName: string;
  driverPhone: string;
  driverEmail: string;
  telegramChatId?: string;
  overstayFee: number;
  feeStatus: 'pending' | 'charged' | 'waived' | 'adjusted' | 'paid' | 'disputed';
  waiverReason?: string;
  actionRequired: string;
  resolved: boolean;
  resolvedAt?: string;
  resolvedBy?: string;
  resolutionType?: string;
  resolutionNotes?: string;
  history: Array<{
    timestamp: string;
    action: string;
    actor: string;
    details: string;
  }>;
  createdAt: string;
  lastUpdatedAt: string;
}

export interface ServerParkingSession {
  id: string; // SES-KH-2026-XXXX
  bookingId: string;
  userId: string;
  driverName: string;
  driverPhone: string;
  driverEmail: string;
  telegramChatId?: string;
  operatorId: string;
  lotId: string;
  lotName: string;
  zone: string;
  spaceId: string;
  spaceNumber: string;
  vehiclePlate: string;
  startTime: string; // ISO
  paidEndTime: string; // ISO
  actualExitTime?: string; // ISO
  durationHours: number;
  totalPaid: number;
  status: ParkingSessionStatus;
  presenceStatus: PresenceStatus;
  telemetrySource: TelemetrySource;
  overstayMinutes: number;
  overstayCharge: number;
  reminders: {
    m15Sent: boolean;
    m5Sent: boolean;
    expirySent: boolean;
    graceEndSent: boolean;
  };
  linkedAlertId?: string;
  createdAt: string;
  lastCheckedAt: string;
}

export interface TelegramLinkCode {
  code: string;
  userId: string;
  userRole: string;
  expiresAt: number; // Timestamp ms
}
