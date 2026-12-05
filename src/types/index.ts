export type UserRole = 'driver' | 'operator' | 'admin' | 'developer' | 'docs';
export type Language = 'en' | 'kh';
export type DriverTab = 'home' | 'search' | 'map' | 'navigation' | 'bookings' | 'activity' | 'profile' | 'admin' | 'subscriptions';

export interface CancellationPolicy {
  freeCancellationDeadlineMinutes: number; // e.g. 60 min before start
  cancellationFeePercent: number; // e.g. 40% retention fee
  refundPercent: number; // e.g. 60% refund to user
  allowCancellationAfterStart: boolean;
  refundMethod: 'original_payment' | 'wallet_credit';
}

export interface ParkingLot {
  id: string;
  name: string;
  nameKh: string;
  category: 'mall' | 'office' | 'hospital' | 'university' | 'stadium' | 'market';
  address: string;
  addressKh: string;
  district: string;
  lat: number;
  lng: number;
  totalSpaces: number;
  availableSpaces: number;
  hourlyRate: number; // in USD
  hourlyRateKhr: number; // in KHR
  dailyRate?: number; // in USD (discounted 24-hr day pass)
  dailyRateKhr?: number;
  weeklyRate?: number; // in USD (7-day pass)
  weeklyRateKhr?: number;
  monthlyRate?: number; // in USD (calendar-month pass)
  monthlyRateKhr?: number;
  additionalHourRate?: number; // rate for hours beyond full days
  maxBookingDays?: number; // max booking duration in days (e.g. 30)
  maxBookingWeeks?: number; // max booking duration in weeks (e.g. 12)
  maxBookingMonths?: number; // max booking duration in months (e.g. 6)
  minBookingHours?: number; // minimum duration in hours (e.g. 1)
  advanceBookingDaysLimit?: number; // how far in advance booking is allowed (e.g. 30 days)
  gracePeriodMinutes?: number; // grace period before overstay penalty
  overtimeHourlyFee?: number; // overstay rate per hour
  imageUrl: string;
  levels: string[];
  features: ('ev_charging' | 'covered' | 'security_24_7' | 'cctv_ai' | 'handicap' | 'valet')[];
  operatorId: string;
  verificationStatus?: 'verified' | 'pending' | 'suspended';
  isPromoted?: boolean;
  promotionExpiresAt?: string;
  customCommissionRate?: number;
  operatingHours: string;
  contactPhone: string;
  lastUpdated?: string;
  cancellationPolicy?: CancellationPolicy;
  supportedVehicleTypes?: ('Sedan' | 'SUV' | 'Pickup' | 'Van' | 'Motorcycle / EV')[];
  rating?: number;
  walkTime?: string;
  distanceMiles?: string;
  accessType?: string;
  supportsEarlyAccess?: boolean; // Priority booking early access supported
  earlyAccessMinutes?: number;   // e.g. 15 minutes before general booking
  premiumDiscountEligible?: boolean; // Eligible for premium member discounts
  premiumDiscountPercent?: number;  // Configurable discount (e.g. 5-10%)
  isFreeParking?: boolean; // Explicitly marked public FREE parking zone ($0.00)
  accessibleEntrance?: boolean; // Step-free / mobility-friendly walkway & entrance
}

export interface ParkingSpace {
  id: string;
  lotId: string;
  spaceNumber: string;
  level: string;
  status: 'available' | 'occupied' | 'reserved';
  size: string; // e.g. '2.5 m x 5.0 m'
  type: 'standard' | 'ev' | 'handicap' | 'vip';
  pricePerHour: number;
  isFree?: boolean;
  imageUrl: string;
  currentVehiclePlate?: string;
  occupiedSince?: string;
  aiConfidence?: number;
  telemetrySource?: 'confirmed_sensor' | 'alpr_camera' | 'manual_attendant' | 'estimated';
  lastVerifiedAt?: string;
}

export interface SelectedSpaceSelection {
  lotId: string;
  lotName: string;
  lotNameKh?: string;
  address: string;
  addressKh?: string;
  spaceId: string;
  spaceNumber: string;
  level: string;
  spaceType: ParkingSpace['type'];
  isFree: boolean;
  pricePerHour: number;
  lat: number;
  lng: number;
  selectedAt: string;
}

export type BookingStatus = 'upcoming' | 'active' | 'completed' | 'cancelled' | 'expired';

export type PaymentStatus = 'paid' | 'pending' | 'refunded' | 'partially_refunded' | 'failed';

export interface BookingReminderSchedule {
  confirmationSent: boolean;
  upcomingReminderMinutesBefore: number; // default 30
  upcomingSent: boolean;
  expiryWarningMinutesBefore: number; // default 15
  expiryWarningSent: boolean;
  expiredSent: boolean;
}

export interface Booking {
  id: string; // Booking reference, e.g. BK-KH-2026-8821
  userId: string;
  lotId: string;
  lotName: string;
  spaceId: string;
  spaceNumber: string;
  level: string;
  vehiclePlate: string;
  vehicleType?: 'Sedan' | 'SUV' | 'Pickup' | 'Van' | 'Motorcycle / EV';
  startTime: string; // ISO
  endTime: string;   // ISO
  durationHours: number; // total duration in hours
  durationDays?: number; // days part
  durationAdditionalHours?: number; // additional hours part
  bookingDurationType?: 'hourly' | 'daily' | 'weekly' | 'monthly';
  durationCount?: number; // e.g. 2 for 2 hours, 3 for 3 days, 1 for 1 week, 2 for 2 months
  rateApplied?: number; // the specific unit rate charged (hourly, daily, weekly, or monthly)
  rateUnit?: 'hourly' | 'daily' | 'weekly' | 'monthly';
  hourlyRate: number;
  dailyRate?: number;
  weeklyRate?: number;
  monthlyRate?: number;
  additionalHoursRate?: number;
  serviceFee: number;
  totalAmount: number;
  currency: 'USD' | 'KHR';
  status: BookingStatus;
  paymentStatus: PaymentStatus;
  paymentMethod: 'khqr' | 'aba_pay' | 'wing' | 'card';
  qrCodeData: string;
  createdAt: string; // ISO
  gateCheckInTime?: string;
  
  // Cancellation metadata
  cancellationTime?: string; // ISO
  cancellationReason?: string;
  cancellationFee?: number;
  refundAmount?: number;
  refundStatus?: 'completed' | 'failed' | 'processing' | 'none';
  
  // Extension metadata
  extendedCount?: number;
  originalEndTime?: string;
  extensionDays?: number;
  extensionHours?: number;
  extensionFee?: number;
  lastExtendedAt?: string;

  // Reminders
  reminders?: BookingReminderSchedule;

  // Premium Subscriber Benefits Details
  isSubscriberBooking?: boolean;
  originalSubtotal?: number;
  discountPercent?: number;
  discountAmount?: number;
  isPriorityBooking?: boolean;
  earlyAccessMinutes?: number;

  // Marketplace & Operator Financials
  operatorId?: string;
  checkInStatus?: 'none' | 'checked_in' | 'checked_out';
  gateCheckOutTime?: string;
  checkInMethod?: 'alpr_barrier' | 'manual_attendant' | 'qr_scanner';
  financials?: BookingFinancials;
}

export interface BookingFinancials {
  grossFee: number; // parking fee paid by driver
  serviceFee: number; // e.g. $0.20 platform fee
  commissionRate: number; // e.g. 0.05 (5%)
  platformCommission: number; // grossFee * commissionRate
  operatorGross: number; // grossFee
  operatorNet: number; // grossFee - platformCommission
  isCommissionEarned: boolean; // earned once booking reaches 'completed'
  refundAmount?: number;
  retainedAmount?: number;
  refundStatus?: 'none' | 'partial' | 'full';
  payoutStatus: 'unpaid' | 'pending_batch' | 'paid';
  payoutBatchId?: string;
  earnedAt?: string;
}

export type OperatorPlanType = 'free' | 'basic' | 'pro';

export interface OperatorPlanDefinition {
  id: OperatorPlanType;
  name: string;
  monthlyPrice: number; // $0, $8, $24
  description: string;
  features: string[];
  maxListings?: number;
  canExportReports: boolean;
  hasAdvancedAnalytics: boolean;
  prioritySupport: boolean;
}

export interface OperatorInvoice {
  id: string;
  operatorId: string;
  invoiceNumber: string;
  planName: string;
  amount: number;
  currency: 'USD';
  billingPeriod: string;
  status: 'paid' | 'pending';
  paidAt: string;
  paymentMethod: string;
  receiptNumber?: string;
}

export interface PlatformExpense {
  id: string;
  category: 'cloud_infra' | 'maps_api' | 'sms_telecom' | 'gateway_fees' | 'operations';
  categoryLabel: string;
  description: string;
  amount: number;
  currency: 'USD';
  date: string;
  vendor: string;
  receiptRef?: string;
  isTestData?: boolean;
}

export interface OperatorAccount {
  id: string; // e.g. 'op-aeon', 'op-vattanac'
  name: string;
  company: string;
  email: string;
  phone: string;
  status: 'verified' | 'pending' | 'suspended';
  commissionRate: number; // e.g. 0.05 (5%)
  pricingModel: 'commission_only' | 'subscription_only' | 'commission_plus_subscription' | 'custom';
  subscriptionPlan: OperatorPlanType;
  subscriptionStatus: 'active' | 'trial' | 'expired' | 'none';
  subscriptionRenewalDate?: string;
  payoutBalance: number; // accumulated unpaid net payout (USD)
  lifetimeEarnings: number; // total gross bookings handled (USD)
  lifetimeCommissionPaid: number; // total platform commission deducted
  payoutMethod: 'bakong_khqr' | 'aba_pay' | 'bank_transfer';
  payoutAccountDetails: string; // KHQR account or bank account #
  registeredAt: string;
  assignedLotIds: string[];
  agreementRef?: string; // e.g. 'SPC-AGR-2026-001'
  agreementNotes?: string;
  agreementSignedAt?: string;
  billingHistory?: OperatorInvoice[];
  isTestData?: boolean;
}

export interface PromotedListing {
  id: string;
  lotId: string;
  lotName: string;
  operatorId: string;
  operatorName: string;
  monthlyFee: number; // e.g. $5 - $20/month
  startDate: string; // ISO
  endDate: string; // ISO
  status: 'active' | 'pending_approval' | 'expired' | 'rejected';
  approvedBy?: string;
  rejectionReason?: string;
  createdAt: string;
  isTestData?: boolean;
}

export interface OperatorPayoutRecord {
  id: string;
  operatorId: string;
  operatorName: string;
  amount: number;
  currency: 'USD' | 'KHR';
  status: 'pending' | 'processing' | 'completed' | 'rejected';
  bookingIds: string[];
  payoutMethod: 'bakong_khqr' | 'aba_pay' | 'bank_transfer';
  accountReference: string;
  requestedAt: string;
  processedAt?: string;
  transactionRef?: string;
  notes?: string;
  rejectionReason?: string;
  isTestData?: boolean;
}

export type OperatorTab = 'overview' | 'overstay' | 'bookings' | 'facilities' | 'availability' | 'financials' | 'reports' | 'staff' | 'lots' | 'plans' | 'subscriptions' | 'notifications';
export type AdminTab = 'overview' | 'overstay' | 'financials' | 'operators' | 'drivers' | 'disputes' | 'diagnostics' | 'audit' | 'approvals' | 'listings' | 'payouts' | 'promotions' | 'plans' | 'ledger' | 'ai';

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
  gracePeriodMinutes: number;
  overstayHourlyRate: number;
  baseOverstayPenalty: number;
  maxDailyOverstayCap: number;
  allowExtension: boolean;
  blockIfUpcomingBookingWithinMins: number;
  restrictBookingOnUnpaidCharges: boolean;
  criticalEscalationMinutes: number;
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
  id: string;
  sessionId: string;
  bookingId: string;
  lotId: string;
  lotName: string;
  operatorId: string;
  zone: string;
  spaceNumber: string;
  vehiclePlate: string;
  scheduledExpiryTime: string;
  gracePeriodMinutes: number;
  gracePeriodEndedAt: string;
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

export interface TelegramSettings {
  botUsername?: string;
  chatId: string;
  telegramUserId?: string;
  enabled: boolean;
  isServerConfigured?: boolean;
  verifiedUsername?: string;
  verifiedBotName?: string;
  linkedUsername?: string;
  mode?: 'LIVE_API' | 'SANDBOX_SIMULATION' | 'ERROR' | 'OFFLINE';
  lastTestStatus?: 'idle' | 'success' | 'failed';
  lastTestMessage?: string;
  lastSentAt?: string;
}

export interface NotificationAlert {
  id: string;
  bookingId?: string;
  title: string;
  message: string;
  type: 'confirmation' | 'upcoming_reminder' | 'expiry_warning' | 'expired' | 'cancellation' | 'extension' | 'system';
  timestamp: string; // ISO
  read: boolean;
  channel: 'in_app' | 'telegram' | 'both';
  deliveryStatus?: 'delivered' | 'failed' | 'pending';
}

export interface AIZone {
  id: string;
  cameraId: string;
  spaceId: string;
  spaceNumber: string;
  points: { x: number; y: number }[]; // 0.0 - 1.0 relative coordinates
  status: 'available' | 'occupied';
  confidence: number;
  detectedVehicleType?: 'Sedan' | 'SUV' | 'Pickup' | 'TukTuk';
  plateDetected?: string;
  lastUpdated: string;
}

export interface CCTVCamera {
  id: string;
  lotId: string;
  name: string;
  location: string;
  status: 'online' | 'offline' | 'calibrating';
  fps: number;
  resolution: string;
  streamType: 'RTSP / H.264' | 'Simulated WebRTC';
  presetImage: string;
  zones: AIZone[];
}

export interface RecentActivity {
  id: string;
  timestamp: string;
  vehiclePlate: string;
  action: 'Parked' | 'Left' | 'Reserved' | 'Payment';
  spaceNumber: string;
  lotName: string;
  fee?: number;
  statusVariant: 'success' | 'warning' | 'info' | 'error';
}

export interface OperatorSubscription {
  planId: 'basic' | 'pro' | 'enterprise';
  name: string;
  pricePerMonth: number;
  locationCount: number;
  features: string[];
  status: 'active' | 'expired';
  billingCycle: 'monthly' | 'yearly';
}

export interface UserCurrentLocation {
  lat: number;
  lng: number;
  accuracy?: number;
  isAutoDetected: boolean;
  name?: string;
  nameKh?: string;
  detectionMethod?: 'gps' | 'ip' | 'preset' | 'custom';
  city?: string;
  country?: string;
  isOutsidePhnomPenhFallback?: boolean;
  fallbackNotice?: string;
  fallbackNoticeKh?: string;
}

export type TravelModeType = 'DRIVING' | 'TWO_WHEELER' | 'WALKING' | 'BICYCLING' | 'TRANSIT';

export interface TransportModeEstimate {
  mode: 'WALKING' | 'TWO_WHEELER' | 'DRIVING' | 'BICYCLING';
  labelEn: string;
  labelKh: string;
  distanceMeters: number;
  distanceKm: number;
  distanceText: string;
  durationMins: number;
  durationText: string;
  eta: string;
  isLiveApi: boolean;
  accessibleNoteEn?: string;
  accessibleNoteKh?: string;
}

export interface DestinationPoint {
  id: string;
  name: string;
  nameKh?: string;
  lat: number;
  lng: number;
  type: 'current_location' | 'parking_lot' | 'landmark' | 'custom_map_point';
  address?: string;
  lotId?: string;
  emoji?: string;
}

export interface RouteStep {
  instruction: string;
  instructionKh?: string;
  distance: string;
  icon: 'straight' | 'turn-left' | 'turn-right' | 'arrive';
}

export type RouteRecommendationTag = 'fastest' | 'least_congested' | 'shortest' | 'recommended';

export interface AlternativeRoute {
  id: string; // e.g. 'route-1', 'route-2', 'route-3'
  name: string; // e.g. 'Route 1', 'Route 2', 'Route 3'
  summary: string; // e.g. 'via Preah Norodom Blvd'
  distanceKm: number;
  distanceText: string; // e.g. '4.2 km'
  durationMins: number;
  durationText: string; // e.g. '12 mins'
  durationInTrafficMins?: number;
  durationInTrafficText?: string;
  delayMins: number; // difference between traffic duration and normal duration
  trafficStatus: 'clear' | 'moderate' | 'heavy';
  trafficLabel: string; // 'Light', 'Moderate', 'Heavy'
  recommendationTag?: RouteRecommendationTag;
  recommendationReason?: string; // e.g. 'Shortest estimated travel time'
  color: string; // hex color for polyline
  strokeWeight?: number;
  pathCoordinates: { lat: number; lng: number }[];
  steps: RouteStep[];
  tollsEstimated?: string; // e.g. 'No tolls'
  isTrafficAware: boolean;
  isStraightLineEstimate?: boolean;
  eta: string; // e.g. '10:45 AM'
}

export interface MultiRouteTrip {
  origin: DestinationPoint;
  destination: DestinationPoint;
  travelMode: TravelModeType;
  routes: AlternativeRoute[];
  selectedRouteIndex: number | null;
  selectedRouteId?: string | null;
  lastUpdated: string; // ISO
  isLiveTraffic: boolean;
  status?: 'ok' | 'zero_results' | 'api_unavailable' | 'straight_line_estimate';
  statusMessage?: string;
}

export type SmartParkingSortOption = 'nearest' | 'fastest' | 'least_congested' | 'price' | 'availability';

export interface TripRoute {
  origin: DestinationPoint;
  destination: DestinationPoint;
  nextDestination?: DestinationPoint | null;
  travelMode: TravelModeType;
  distanceKm: number;
  durationMins: number;
  trafficStatus: 'clear' | 'moderate' | 'heavy';
  steps: RouteStep[];
  pathCoordinates: { lat: number; lng: number }[];
  isStraightLineEstimate?: boolean;
}

export interface PremierSubscription {
  status: 'active' | 'inactive';
  planId: 'premier_monthly' | 'premier_annual';
  planName: string;
  price: number;
  currency: 'USD' | 'KHR';
  startDate: string;
  nextBillingDate: string;
  discountRate: number; // 0.15 = 15% discount
  perks: string[];
  paymentMethod?: 'bakong_khqr' | 'credit_card' | 'wallet';
}

export type SubscriptionPlanType = 'free' | 'weekly' | 'monthly' | 'yearly';
export type SubscriptionStatus = 'active' | 'expired' | 'pending' | 'cancelled';
export type SubscriptionPaymentMethod = 'aba_pay' | 'bakong_khqr' | 'credit_card' | 'wallet';

export interface SubscriptionPlanDefinition {
  id: SubscriptionPlanType;
  name: string;
  audience?: string;
  price: number;
  durationDays: number;
  description: string;
  features: string[];
  buttonText: string;
  badge?: string;
  popular?: boolean;
  savingsText?: string;
  dailyEquivalent?: string;
  priorityBookingMinutes?: number;
  parkingDiscountPercent?: number;
  favoriteLocationsLimit?: number;
}

export interface SmartParkingSubscription {
  id: string;
  userId: string;
  userName: string;
  userPhone: string;
  userEmail?: string;
  planType: SubscriptionPlanType;
  planName: string;
  price: number;
  currency: 'USD' | 'KHR';
  durationDays: number;
  startDate: string;
  expirationDate: string;
  status: SubscriptionStatus;
  paymentStatus: 'paid' | 'pending' | 'failed';
  autoRenew: boolean;
  features: string[];
  createdAt: string;
  updatedAt: string;
}

export interface SubscriptionPaymentRecord {
  id: string;
  subscriptionId: string;
  userId: string;
  userName: string;
  amount: number;
  currency: 'USD' | 'KHR';
  paymentMethod: SubscriptionPaymentMethod;
  transactionReference: string;
  paymentStatus: 'successful' | 'pending' | 'failed';
  paidAt: string;
  createdAt: string;
}

export interface PremiumReminderPreferences {
  enabled: boolean;
  before30m: boolean;
  before15m: boolean;
  before5m: boolean;
  customMinutes?: number;
  soundEnabled?: boolean;
}

export interface FavoriteParkingLocation {
  lotId: string;
  addedAt: string;
  notes?: string;
}

export interface PartnerParkingDiscount {
  id: string;
  operatorId: string;
  operatorName: string;
  lotId: string;
  lotName: string;
  normalPrice: number;
  discountedPrice: number;
  discountPercent: number;
  startDate: string;
  expirationDate: string;
  eligibility: string;
  redemptionInstructions: string;
  active: boolean;
  promoCode?: string;
}

export interface SavedSearchPreference {
  id: string;
  title: string;
  maxDistanceKm: number;
  coveredOnly: boolean;
  evChargingOnly: boolean;
  valetParkingOnly: boolean;
  preferredVehicleType: 'Sedan' | 'SUV' | 'Pickup' | 'Van' | 'Motorcycle / EV';
  defaultDurationHours: number;
}



