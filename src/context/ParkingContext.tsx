import React, { createContext, useContext, useState, useEffect, useCallback, useRef, useMemo } from 'react';
import {
  UserRole,
  Language,
  DriverTab,
  ParkingLot,
  ParkingSpace,
  Booking,
  BookingStatus,
  PaymentStatus,
  CCTVCamera,
  RecentActivity,
  AIZone,
  TripRoute,
  DestinationPoint,
  UserCurrentLocation,
  CancellationPolicy,
  TelegramSettings,
  NotificationAlert,
  PremierSubscription,
  SmartParkingSubscription,
  SubscriptionPaymentRecord,
  SubscriptionPlanDefinition,
  SubscriptionPaymentMethod,
  SubscriptionPlanType,
  SubscriptionStatus,
  MultiRouteTrip,
  AlternativeRoute,
  SmartParkingSortOption,
  OperatorAccount,
  OperatorPlanDefinition,
  OperatorPlanType,
  PromotedListing,
  OperatorPayoutRecord,
  BookingFinancials,
  AdminTab,
  OperatorTab,
  PlatformExpense,
  PremiumReminderPreferences,
  FavoriteParkingLocation,
  PartnerParkingDiscount,
  SavedSearchPreference,
  SelectedSpaceSelection,
  TravelModeType
} from '../types';
import { INITIAL_PARTNER_DISCOUNTS } from '../data/partnerDiscountsData';
import {
  INITIAL_PARKING_LOTS,
  INITIAL_PARKING_SPACES,
  INITIAL_CAMERAS,
  INITIAL_RECENT_ACTIVITIES,
  INITIAL_BOOKINGS
} from '../data/seedData';
import {
  INITIAL_SUBSCRIPTIONS,
  INITIAL_SUBSCRIPTION_PAYMENTS
} from '../data/subscriptionSeedData';
import {
  INITIAL_OPERATORS,
  INITIAL_OPERATOR_PLANS,
  INITIAL_PROMOTED_LISTINGS,
  INITIAL_PAYOUT_RECORDS,
  INITIAL_PLATFORM_EXPENSES
} from '../data/marketplaceSeedData';
import { getTranslation } from '../i18n/translations';
import {
  mergeParkingLocations,
  parseParkingLocationCsv,
  USER_PARKING_LOCATIONS_DATASET,
  RawParkingLocation
} from '../utils/parkingDatasetManager';
import {
  detectRealUserLocation,
  generateLocalParkingLots,
  PHNOM_PENH_CENTER,
  isWithinPhnomPenhBounds,
  buildPhnomPenhFallbackLocation
} from '../services/locationService';
import {
  sendTelegramMessage,
  verifyTelegramBotStatus,
  configureTelegramBot,
  simulateBotCommand,
  formatBookingConfirmationMessage,
  formatUpcomingReminderMessage,
  formatExpiryWarningMessage,
  formatExpiredMessage,
  formatCancellationMessage,
  formatExtensionMessage,
  formatSubscriptionActivationMessage,
  formatSubscriptionRenewalMessage,
  formatSubscriptionCancellationMessage,
  formatSubscriptionExpiryWarningMessage,
  formatSubscriptionExpiredMessage,
  formatSubscriptionPaymentFailedMessage,
  formatGenericCustomAlertMessage
} from '../services/telegramService';
import { parkingLotToDestinationPoint } from '../data/landmarksData';
import { calculateTripRoute, calculateAlternativeRoutes } from '../utils/routeCalculator';
import {
  calculateParkingFee,
  calculateBookingTimeframe,
  checkSpaceAvailability,
  calculateMultiDurationFee,
  calculateDurationEnd,
  checkLotCapacityAvailability,
  getDurationLabel,
  formatCurrency
} from '../utils/pricingCalculator';

function generateDefaultSpacesForLot(lot: ParkingLot): ParkingSpace[] {
  const generated: ParkingSpace[] = [];
  const primaryLevel = lot.levels[0] || 'Level B1';
  const prefix = lot.id.replace('lot-', '').slice(0, 3).toUpperCase();

  const spaceConfigs = [
    { num: `${prefix}-01`, type: 'standard' as const, rate: lot.hourlyRate, status: 'available' as const },
    { num: `${prefix}-02`, type: 'standard' as const, rate: lot.hourlyRate, status: 'occupied' as const, plate: '2AX-1234 PP' },
    { num: `${prefix}-03`, type: 'standard' as const, rate: lot.hourlyRate, status: 'available' as const },
    { num: `${prefix}-EV1`, type: 'ev' as const, rate: lot.hourlyRate + 0.5, status: 'available' as const },
    { num: `${prefix}-HC1`, type: 'handicap' as const, rate: lot.hourlyRate, status: 'available' as const },
    { num: `${prefix}-04`, type: 'standard' as const, rate: lot.hourlyRate, status: 'reserved' as const, plate: '2BM-8888 PP' },
    { num: `${prefix}-05`, type: 'standard' as const, rate: lot.hourlyRate, status: 'available' as const },
    { num: `${prefix}-VIP`, type: 'vip' as const, rate: lot.hourlyRate * 1.5, status: 'available' as const }
  ];

  spaceConfigs.forEach((sc, idx) => {
    const telemetrySource: 'confirmed_sensor' | 'alpr_camera' | 'manual_attendant' | 'estimated' =
      sc.status === 'occupied'
        ? (idx % 2 === 0 ? 'alpr_camera' : 'confirmed_sensor')
        : (idx % 3 === 0 ? 'confirmed_sensor' : idx % 3 === 1 ? 'alpr_camera' : 'manual_attendant');

    generated.push({
      id: `${lot.id}-sp-${idx + 1}`,
      lotId: lot.id,
      spaceNumber: sc.num,
      level: primaryLevel,
      status: sc.status,
      size: sc.type === 'ev' ? '3.0 m x 5.5 m' : '2.5 m x 5.0 m',
      type: sc.type,
      pricePerHour: sc.rate,
      isFree: lot.hourlyRate === 0 || Boolean(lot.isFreeParking),
      imageUrl: lot.imageUrl,
      currentVehiclePlate: sc.plate,
      aiConfidence: 0.96 + (idx % 4) * 0.01,
      telemetrySource,
      lastVerifiedAt: new Date(Date.now() - (idx * 7 + 3) * 60 * 1000).toISOString()
    });
  });

  return generated;
}

const DEFAULT_TELEGRAM_SETTINGS: TelegramSettings = {
  botUsername: 'ParkEaseKHbot',
  chatId: '',
  enabled: false,
  isServerConfigured: false,
  lastTestStatus: 'idle'
};

const DEFAULT_CURRENT_USER = {
  id: 'usr-andrew-01',
  name: 'LENG Vitou',
  email: '007@yourdomain.com',
  phone: '+855 12 345 6789'
};

interface ParkingContextType {
  role: UserRole;
  setRole: (role: UserRole) => void;
  lang: Language;
  setLang: (lang: Language) => void;
  currency: 'USD' | 'KHR';
  setCurrency: (currency: 'USD' | 'KHR') => void;
  t: ReturnType<typeof getTranslation>;
  isMobileFrame: boolean;
  setIsMobileFrame: (val: boolean) => void;

  lots: ParkingLot[];
  spaces: ParkingSpace[];
  cameras: CCTVCamera[];
  bookings: Booking[];
  recentActivities: RecentActivity[];

  selectedLot: ParkingLot | null;
  setSelectedLot: (lot: ParkingLot | null) => void;

  activeBooking: Booking | null;
  activeNavigationLot: ParkingLot | null;
  setActiveNavigationLot: (lot: ParkingLot | null) => void;

  // Multi-Destination Routing & Route Planning
  tripRoute: TripRoute | null;
  setTripRoute: (route: TripRoute | null) => void;
  isRoutePlannerOpen: boolean;
  setIsRoutePlannerOpen: (open: boolean) => void;
  mapPickingMode: 'origin' | 'destination' | 'nextDestination' | 'user_location' | null;
  setMapPickingMode: (mode: 'origin' | 'destination' | 'nextDestination' | 'user_location' | null) => void;
  activeTripNavigation: TripRoute | null;
  setActiveTripNavigation: (trip: TripRoute | null) => void;
  startNavigationToLot: (lot: ParkingLot) => Promise<void>;
  stopNavigation: () => void;

  // Alternative Driving Routes System (2-3 Routes with Traffic & Recommendations)
  multiRouteTrip: MultiRouteTrip | null;
  setMultiRouteTrip: React.Dispatch<React.SetStateAction<MultiRouteTrip | null>>;
  selectedAlternativeIndex: number | null;
  setSelectedAlternativeIndex: (index: number | null) => void;
  routeSelectionNotice: string | null;
  clearRouteSelectionNotice: () => void;
  isRouteComparisonOpen: boolean;
  setIsRouteComparisonOpen: (open: boolean) => void;
  isRoutingLoading: boolean;
  calculateAndShowAlternativesForLot: (lot: ParkingLot, modeOverride?: TravelModeType, options?: { openComparison?: boolean; targetTab?: DriverTab | null }) => Promise<MultiRouteTrip>;
  refreshAlternativeRoutes: () => Promise<void>;
  locationPermissionState: 'granted' | 'prompt' | 'denied' | 'unknown';
  requestUserGeolocation: () => Promise<boolean>;

  // Smart Parking Workflow: Selected Space, Transport Mode & Accessibility
  selectedSpace: SelectedSpaceSelection | null;
  confirmSpaceSelection: (lot: ParkingLot, space: ParkingSpace) => Promise<void>;
  clearSelectedSpace: () => void;
  selectedTransportMode: TravelModeType;
  setSelectedTransportMode: (mode: TravelModeType) => Promise<void>;
  accessibilityPriority: boolean;
  setAccessibilityPriority: (val: boolean) => void;
  largeTextMode: boolean;
  setLargeTextMode: (val: boolean) => void;
  backendSyncMode: 'connected' | 'local_demo';

  // Real-time GPS & Auto-detected User Location
  userLocation: UserCurrentLocation;
  setUserLocation: (loc: UserCurrentLocation) => void;
  setUserLocationCustom: (lat: number, lng: number, name?: string, nameKh?: string) => void;
  isLocatingUser: boolean;
  detectCurrentLocationAuto: (onSuccess?: (loc: UserCurrentLocation) => void) => Promise<UserCurrentLocation>;
  isLiveTracking: boolean;
  setIsLiveTracking: (active: boolean) => void;
  isLocationModalOpen: boolean;
  setIsLocationModalOpen: (open: boolean) => void;
  locationError: string | null;

  driverTab: DriverTab;
  setDriverTab: (tab: DriverTab) => void;
  operatorTab: OperatorTab;
  setOperatorTab: (tab: OperatorTab) => void;
  isNotificationsOpen: boolean;
  setIsNotificationsOpen: (open: boolean) => void;
  isTelegramModalOpen: boolean;
  setIsTelegramModalOpen: (open: boolean) => void;

  // Notifications & Telegram
  telegramSettings: TelegramSettings;
  updateTelegramSettings: (settings: Partial<TelegramSettings>) => void;
  configureTelegramBotToken: (token: string) => Promise<{ success: boolean; error?: string; message?: string }>;
  refreshTelegramStatus: (forcedUser?: any) => Promise<void>;
  resetTelegramStateForLogout: () => void;
  unlinkTelegram: () => Promise<{ success: boolean; message?: string }>;
  testTelegramConnection: (overrideChatId?: string) => Promise<{ success: boolean; message: string }>;
  notifications: NotificationAlert[];
  unreadNotificationCount: number;
  markNotificationAsRead: (id: string) => void;
  markAllNotificationsAsRead: () => void;
  clearAllNotifications: () => void;
  sendCustomAlert: (
    title: string,
    message: string,
    type?: NotificationAlert['type'],
    channelOverride?: 'both' | 'telegram' | 'in_app'
  ) => Promise<{ success: boolean; telegramSuccess?: boolean; error?: string }>;

  // Booking Actions
  createBooking: (data: {
    lotId: string;
    lotName: string;
    spaceId: string;
    spaceNumber: string;
    level: string;
    vehiclePlate: string;
    vehicleType?: 'Sedan' | 'SUV' | 'Pickup' | 'Van' | 'Motorcycle / EV';
    durationHours?: number;
    durationDays?: number;
    durationAdditionalHours?: number;
    bookingDurationType?: 'hourly' | 'daily' | 'weekly' | 'monthly';
    durationCount?: number;
    rateApplied?: number;
    rateUnit?: 'hourly' | 'daily' | 'weekly' | 'monthly';
    weeklyRate?: number;
    monthlyRate?: number;
    hourlyRate?: number;
    dailyRate?: number;
    paymentMethod: 'khqr' | 'aba_pay' | 'wing' | 'card';
    startTime?: string;
    endTime?: string;
  }) => Promise<{ success: boolean; booking?: Booking; error?: string }>;

  calculateCancellationRefund: (bookingId: string) => {
    isPermitted: boolean;
    policyExplanation: string;
    refundAmount: number;
    cancellationFee: number;
    refundPercent: number;
    cancellationFeePercent: number;
    hoursUntilStart: number;
    canRefund: boolean;
  };

  cancelBooking: (bookingId: string, reason?: string) => Promise<{
    success: boolean;
    refundAmount: number;
    cancellationFee: number;
    message: string;
  }>;

  extendBooking: (
    bookingId: string,
    extension:
      | number
      | {
          days?: number;
          hours?: number;
          durationType?: 'hourly' | 'daily' | 'weekly' | 'monthly';
          count?: number;
          paymentMethod?: 'khqr' | 'aba_pay' | 'wing' | 'card';
        }
  ) => Promise<{
    success: boolean;
    additionalCost: number;
    newEndTime: string;
    message: string;
  }>;

  checkInBooking: (bookingId: string, method?: 'alpr_barrier' | 'manual_attendant' | 'qr_scanner') => void;
  checkoutBooking: (bookingId: string) => void;
  updateSpaceStatus: (spaceId: string, status: 'available' | 'occupied' | 'reserved', plate?: string) => void;
  simulateAITrigger: (cameraId: string, spaceNumber: string, status: 'available' | 'occupied', plate?: string) => void;
  saveCameraZones: (cameraId: string, zones: AIZone[]) => void;
  addLot: (lot: Omit<ParkingLot, 'id'>) => void;
  updateLot: (id: string, updates: Partial<ParkingLot>) => void;
  deleteLot: (id: string) => void;
  
  // Dynamic Dataset Ingestion
  importDatasetCsv: (csvText: string) => {
    added: number;
    updated: number;
    untouched: number;
    details: string[];
  };
  importRawLocations: (locations: RawParkingLocation[]) => {
    added: number;
    updated: number;
    untouched: number;
    details: string[];
  };
  resetToDefaultDataset: () => void;

  // Premier Subscription (legacy fallback)
  premierSubscription: PremierSubscription | null;
  isPremierModalOpen: boolean;
  setIsPremierModalOpen: (open: boolean) => void;
  subscribePremier: (planId?: 'premier_monthly' | 'premier_annual', paymentMethod?: 'bakong_khqr' | 'credit_card' | 'wallet') => void;
  cancelPremier: () => void;

  // Professional Subscription System (Weekly, Monthly, Yearly)
  userSubscription: SmartParkingSubscription | null;
  subscriptionPayments: SubscriptionPaymentRecord[];
  allSubscriptions: SmartParkingSubscription[];
  allSubscriptionPayments: SubscriptionPaymentRecord[];
  isSubscriptionCheckoutOpen: boolean;
  selectedSubscriptionPlan: SubscriptionPlanDefinition | null;
  openSubscriptionCheckout: (plan: SubscriptionPlanDefinition) => void;
  closeSubscriptionCheckout: () => void;
  processSubscriptionPurchase: (params: {
    plan: SubscriptionPlanDefinition;
    paymentMethod: SubscriptionPaymentMethod;
    autoRenew: boolean;
  }) => Promise<{ success: boolean; subscription?: SmartParkingSubscription; error?: string }>;
  cancelUserSubscription: (reason?: string) => Promise<{ success: boolean; error?: string }>;
  toggleAutoRenew: (enabled: boolean) => void;
  renewSubscription: (paymentMethod?: SubscriptionPaymentMethod) => Promise<{ success: boolean; error?: string }>;
  repeatBooking: (bookingId: string) => Promise<{ success: boolean; booking?: Booking; error?: string }>;

  // Exclusive Member Benefits (Favorites, Smart Reminders, Partner Discounts, Saved Searches)
  favoriteLotIds: string[];
  toggleFavoriteLot: (lotId: string) => { success: boolean; message: string; limitReached?: boolean };
  isFavoriteLot: (lotId: string) => boolean;
  maxFavoritesAllowed: number;
  premiumReminderSettings: PremiumReminderPreferences;
  updatePremiumReminderSettings: (settings: Partial<PremiumReminderPreferences>) => void;
  partnerDiscounts: PartnerParkingDiscount[];
  addPartnerDiscount: (discount: Omit<PartnerParkingDiscount, 'id'>) => void;
  updatePartnerDiscount: (id: string, updates: Partial<PartnerParkingDiscount>) => void;
  deletePartnerDiscount: (id: string) => void;
  getDiscountForLot: (lotId: string) => PartnerParkingDiscount | null;
  savedSearchPreferences: SavedSearchPreference;
  updateSavedSearchPreferences: (updates: Partial<SavedSearchPreference>) => void;

  // Driver Wallet Balance
  driverWallet: { balance: number };
  setDriverWallet: React.Dispatch<React.SetStateAction<{ balance: number }>>;

  // Marketplace & Operator Business Model
  operatorAccounts: OperatorAccount[];
  operatorPlans: OperatorPlanDefinition[];
  promotedListings: PromotedListing[];
  operatorPayouts: OperatorPayoutRecord[];
  currentOperatorId: string;
  setCurrentOperatorId: (id: string) => void;
  platformCommissionRate: number;
  setPlatformCommissionRate: (rate: number) => void;
  updateOperatorCommissionRate: (operatorId: string, newRate: number) => void;
  updateOperatorPlan: (operatorId: string, planId: OperatorPlanType) => void;
  updateOperatorPlanPricing: (planId: OperatorPlanType, newPrice: number) => void;
  requestOperatorPayout: (params: {
    operatorId: string;
    amount: number;
    payoutMethod: 'bakong_khqr' | 'aba_pay' | 'bank_transfer';
    accountReference: string;
    notes?: string;
  }) => Promise<{ success: boolean; payout?: OperatorPayoutRecord; error?: string }>;
  approveOperatorPayout: (payoutId: string, transactionRef?: string) => void;
  rejectOperatorPayout: (payoutId: string, reason?: string) => void;
  toggleLotPromotion: (lotId: string, monthlyFee?: number) => Promise<{ success: boolean; isPromoted: boolean; error?: string }>;
  approveOperatorAccount: (operatorId: string) => void;
  suspendOperatorAccount: (operatorId: string) => void;
  reactivateOperatorAccount: (operatorId: string) => void;
  updateOperatorAgreement: (operatorId: string, updates: {
    commissionRate?: number;
    pricingModel?: OperatorAccount['pricingModel'];
    notes?: string;
    agreementRef?: string;
  }) => void;
  approvePromotedListing: (promoId: string) => void;
  rejectPromotedListing: (promoId: string, reason?: string) => void;
  promotedListingDefaultPrice: number;
  setPromotedListingDefaultPrice: (price: number) => void;
  adminTab: 'marketplace' | 'operators' | 'payouts' | 'pricing' | 'ai_studio';
  setAdminTab: (tab: 'marketplace' | 'operators' | 'payouts' | 'pricing' | 'ai_studio') => void;
  platformExpenses: PlatformExpense[];
  addPlatformExpense: (expense: Omit<PlatformExpense, 'id'>) => void;
  deletePlatformExpense: (id: string) => void;
}

const ParkingContext = createContext<ParkingContextType | undefined>(undefined);

export const ParkingProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [role, setRole] = useState<UserRole>('driver');
  const [lang, setLang] = useState<Language>(() => {
    const saved = localStorage.getItem('spc_lang');
    return (saved === 'kh' || saved === 'en') ? saved : 'en';
  });
  const [currency, setCurrency] = useState<'USD' | 'KHR'>(() => {
    const saved = localStorage.getItem('spc_currency');
    return (saved === 'KHR' || saved === 'USD') ? saved : 'USD';
  });
  const [isMobileFrame, setIsMobileFrame] = useState<boolean>(false);

  useEffect(() => {
    try {
      localStorage.setItem('spc_lang', lang);
      document.documentElement.lang = lang === 'kh' ? 'km' : 'en';
      if (lang === 'kh') {
        document.body.classList.add('khmer-font');
      } else {
        document.body.classList.remove('khmer-font');
      }
    } catch {
      // ignore
    }
  }, [lang]);

  useEffect(() => {
    try {
      localStorage.setItem('spc_currency', currency);
    } catch {
      // ignore
    }
  }, [currency]);

  const [lots, setLots] = useState<ParkingLot[]>(() => {
    const saved = localStorage.getItem('spc_lots_v2');
    let baseLots = INITIAL_PARKING_LOTS;

    if (saved) {
      try {
        const parsed: ParkingLot[] = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length > 0) {
          const seedById = new Map(INITIAL_PARKING_LOTS.map((s) => [s.id, s]));
          baseLots = parsed.map((lot) => {
            const seed = seedById.get(lot.id);
            if (!seed) return lot;
            return {
              ...lot,
              lat: seed.lat,
              lng: seed.lng,
              address: seed.address,
              addressKh: seed.addressKh,
              district: seed.district,
              imageUrl: seed.imageUrl
            };
          });
        }
      } catch (e) {
        console.error('Failed to parse saved lots:', e);
      }
    }

    const { updatedLots } = mergeParkingLocations(baseLots, USER_PARKING_LOCATIONS_DATASET);
    return updatedLots;
  });

  const [spaces, setSpaces] = useState<ParkingSpace[]>(() => {
    const saved = localStorage.getItem('spc_spaces_v2');
    let initialSpaces = INITIAL_PARKING_SPACES;
    if (saved) {
      try {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length > 0) {
          initialSpaces = parsed;
        }
      } catch (e) {
        console.error('Failed to parse saved spaces:', e);
      }
    }

    const existingLotIds = new Set(initialSpaces.map((s) => s.lotId));
    const missingSpaces: ParkingSpace[] = [];

    INITIAL_PARKING_LOTS.forEach((lot) => {
      if (!existingLotIds.has(lot.id)) {
        missingSpaces.push(...generateDefaultSpacesForLot(lot));
      }
    });

    return [...initialSpaces, ...missingSpaces];
  });

  const [cameras, setCameras] = useState<CCTVCamera[]>(() => {
    const saved = localStorage.getItem('spc_cameras');
    if (!saved) return INITIAL_CAMERAS;
    try {
      const parsed: CCTVCamera[] = JSON.parse(saved);
      return parsed.map((cam) => {
        const seedMatch = INITIAL_CAMERAS.find((c) => c.id === cam.id);
        if (seedMatch && (!cam.presetImage || cam.presetImage.includes('unsplash.com'))) {
          return { ...cam, presetImage: seedMatch.presetImage };
        }
        return cam;
      });
    } catch {
      return INITIAL_CAMERAS;
    }
  });

  const [bookings, setBookings] = useState<Booking[]>(() => {
    const saved = localStorage.getItem('spc_bookings');
    if (saved) {
      try {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length > 0) {
          // Normalize older bookings and prevent pre-seeded bookings from being auto-active on startup
          return parsed.map((b: any) => {
            const isSeedBooking = b.id === 'BK-KH-2026-8821' || b.id === 'BK-KH-2026-9012';
            const status = isSeedBooking && (b.status === 'active' || b.status === 'upcoming')
              ? 'completed'
              : (b.status || 'completed');
            return {
              ...b,
              status,
              userId: b.userId || DEFAULT_CURRENT_USER.id,
              paymentStatus: b.paymentStatus || (status === 'cancelled' ? 'refunded' : 'paid'),
              reminders: b.reminders || {
                confirmationSent: true,
                upcomingReminderMinutesBefore: 30,
                upcomingSent: true,
                expiryWarningMinutesBefore: 15,
                expiryWarningSent: true,
                expiredSent: true
              }
            };
          });
        }
      } catch (e) {
        console.error('Failed to parse bookings:', e);
      }
    }
    return INITIAL_BOOKINGS;
  });

  const [recentActivities, setRecentActivities] = useState<RecentActivity[]>(() => {
    const saved = localStorage.getItem('spc_activities');
    return saved ? JSON.parse(saved) : INITIAL_RECENT_ACTIVITIES;
  });

  const [selectedLot, setSelectedLot] = useState<ParkingLot | null>(null);
  const [activeNavigationLot, setActiveNavigationLot] = useState<ParkingLot | null>(null);
  const [driverTab, setDriverTab] = useState<DriverTab>('home');
  const [operatorTab, setOperatorTab] = useState<OperatorTab>('overview');
  const [adminTab, setAdminTab] = useState<'marketplace' | 'operators' | 'payouts' | 'pricing' | 'ai_studio'>('marketplace');
  const [isNotificationsOpen, setIsNotificationsOpen] = useState<boolean>(false);
  const [isTelegramModalOpen, setIsTelegramModalOpen] = useState<boolean>(false);

  // Marketplace & Operator state
  const [operatorAccounts, setOperatorAccounts] = useState<OperatorAccount[]>(() => {
    const saved = localStorage.getItem('spc_operator_accounts_v1');
    if (saved) {
      try {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length > 0) return parsed;
      } catch {}
    }
    return INITIAL_OPERATORS;
  });

  const [operatorPlans, setOperatorPlans] = useState<OperatorPlanDefinition[]>(() => {
    const saved = localStorage.getItem('spc_operator_plans_v1');
    if (saved) {
      try {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length > 0) return parsed;
      } catch {}
    }
    return INITIAL_OPERATOR_PLANS;
  });

  const [promotedListings, setPromotedListings] = useState<PromotedListing[]>(() => {
    const saved = localStorage.getItem('spc_promoted_listings_v1');
    if (saved) {
      try {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length > 0) return parsed;
      } catch {}
    }
    return INITIAL_PROMOTED_LISTINGS;
  });

  const [operatorPayouts, setOperatorPayouts] = useState<OperatorPayoutRecord[]>(() => {
    const saved = localStorage.getItem('spc_operator_payouts_v1');
    if (saved) {
      try {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length > 0) return parsed;
      } catch {}
    }
    return INITIAL_PAYOUT_RECORDS;
  });

  const [currentOperatorId, setCurrentOperatorId] = useState<string>('op-aeon');
  const [platformCommissionRate, setPlatformCommissionRate] = useState<number>(() => {
    const saved = localStorage.getItem('spc_platform_commission_rate');
    return saved ? Number(saved) : 0.05;
  });

  const [platformExpenses, setPlatformExpenses] = useState<PlatformExpense[]>(() => {
    const saved = localStorage.getItem('spc_platform_expenses_v1');
    if (saved) {
      try {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length > 0) return parsed;
      } catch {}
    }
    return INITIAL_PLATFORM_EXPENSES;
  });

  useEffect(() => {
    try {
      localStorage.setItem('spc_platform_expenses_v1', JSON.stringify(platformExpenses));
    } catch {}
  }, [platformExpenses]);

  const addPlatformExpense = (expense: Omit<PlatformExpense, 'id'>) => {
    const newExp: PlatformExpense = {
      ...expense,
      id: `exp-${Date.now().toString().slice(-6)}`
    };
    setPlatformExpenses((prev) => [newExp, ...prev]);
  };

  const deletePlatformExpense = (id: string) => {
    setPlatformExpenses((prev) => prev.filter((e) => e.id !== id));
  };

  useEffect(() => {
    try {
      localStorage.setItem('spc_operator_accounts_v1', JSON.stringify(operatorAccounts));
    } catch {}
  }, [operatorAccounts]);

  useEffect(() => {
    try {
      localStorage.setItem('spc_operator_plans_v1', JSON.stringify(operatorPlans));
    } catch {}
  }, [operatorPlans]);

  useEffect(() => {
    try {
      localStorage.setItem('spc_promoted_listings_v1', JSON.stringify(promotedListings));
    } catch {}
  }, [promotedListings]);

  useEffect(() => {
    try {
      localStorage.setItem('spc_operator_payouts_v1', JSON.stringify(operatorPayouts));
    } catch {}
  }, [operatorPayouts]);

  useEffect(() => {
    try {
      localStorage.setItem('spc_platform_commission_rate', platformCommissionRate.toString());
    } catch {}
  }, [platformCommissionRate]);

  const [promotedListingDefaultPrice, setPromotedListingDefaultPrice] = useState<number>(() => {
    const saved = localStorage.getItem('spc_promoted_default_price');
    return saved ? Number(saved) : 15;
  });

  useEffect(() => {
    try {
      localStorage.setItem('spc_promoted_default_price', promotedListingDefaultPrice.toString());
    } catch {}
  }, [promotedListingDefaultPrice]);

  // Helper for user-scoped Telegram settings storage
  const getUserTelegramKey = (userId?: string) =>
    userId ? `parkir_telegram_settings_${userId}` : 'parkir_telegram_settings_guest';

  // Telegram settings (server-side proxy architecture - user-scoped, no bot tokens in browser storage)
  const [telegramSettings, setTelegramSettings] = useState<TelegramSettings>(() => {
    try {
      const userRaw = localStorage.getItem('spc_auth_user');
      const user = userRaw ? JSON.parse(userRaw) : null;
      const storageKey = getUserTelegramKey(user?.id);
      const saved = localStorage.getItem(storageKey);
      if (saved) {
        const parsed = JSON.parse(saved);
        delete (parsed as Record<string, unknown>).botToken;
        return {
          ...DEFAULT_TELEGRAM_SETTINGS,
          ...parsed,
        };
      }
    } catch {}
    return DEFAULT_TELEGRAM_SETTINGS;
  });

  // Notification alerts feed
  const [notifications, setNotifications] = useState<NotificationAlert[]>(() => {
    const saved = localStorage.getItem('parkir_notifications_v2');
    if (saved) {
      try {
        return JSON.parse(saved);
      } catch {}
    }
    return [
      {
        id: 'notif-seed-1',
        title: 'Payment Confirmed & Spot Reserved',
        message: 'Your booking BK-KH-2026-8821 at AEON Mall Phnom Penh is active. QR entry pass is ready.',
        type: 'confirmation',
        timestamp: new Date(Date.now() - 25 * 60 * 1000).toISOString(),
        read: false,
        channel: 'in_app'
      },
      {
        id: 'notif-seed-2',
        title: 'Upcoming Reservation Reminder',
        message: 'Your reservation at The Bridge starts in 3 hours. Bay B1-04 is held for you.',
        type: 'upcoming_reminder',
        timestamp: new Date(Date.now() - 10 * 60 * 1000).toISOString(),
        read: false,
        channel: 'in_app'
      }
    ];
  });

  // Multi-Destination Routing & Route Planner state
  const [tripRoute, setTripRoute] = useState<TripRoute | null>(null);
  const [isRoutePlannerOpen, setIsRoutePlannerOpen] = useState<boolean>(false);
  const [mapPickingMode, setMapPickingMode] = useState<'origin' | 'destination' | 'nextDestination' | 'user_location' | null>(null);
  const [activeTripNavigation, setActiveTripNavigation] = useState<TripRoute | null>(null);

  // Alternative Driving Routes System State (2-3 Routes with Traffic & Recommendations)
  const [multiRouteTrip, setMultiRouteTrip] = useState<MultiRouteTrip | null>(null);
  const [selectedAlternativeIndex, setSelectedAlternativeIndexState] = useState<number | null>(null);
  const [routeSelectionNotice, setRouteSelectionNotice] = useState<string | null>(null);
  const clearRouteSelectionNotice = useCallback(() => setRouteSelectionNotice(null), []);
  const [isRouteComparisonOpen, setIsRouteComparisonOpen] = useState<boolean>(false);
  const [isRoutingLoading, setIsRoutingLoading] = useState<boolean>(false);
  const [locationPermissionState, setLocationPermissionState] = useState<'granted' | 'prompt' | 'denied' | 'unknown'>('unknown');
  const routeRequestIdRef = useRef<number>(0);

  const [selectedTransportMode, setSelectedTransportModeState] = useState<TravelModeType>(() => {
    const saved = localStorage.getItem('spc_transport_mode');
    if (saved === 'WALKING' || saved === 'TWO_WHEELER' || saved === 'DRIVING' || saved === 'BICYCLING' || saved === 'TRANSIT') {
      return saved;
    }
    return 'DRIVING';
  });

  const [accessibilityPriority, setAccessibilityPriorityState] = useState<boolean>(() => {
    return localStorage.getItem('spc_accessibility_priority') === 'true';
  });

  const [largeTextMode, setLargeTextModeState] = useState<boolean>(() => {
    return localStorage.getItem('spc_large_text_mode') === 'true';
  });

  const [selectedSpace, setSelectedSpace] = useState<SelectedSpaceSelection | null>(() => {
    try {
      const saved = localStorage.getItem('spc_selected_space_v1');
      return saved ? JSON.parse(saved) : null;
    } catch {
      return null;
    }
  });

  const [backendSyncMode, setBackendSyncMode] = useState<'connected' | 'local_demo'>('local_demo');

  const setAccessibilityPriority = useCallback((val: boolean) => {
    setAccessibilityPriorityState(val);
    try {
      localStorage.setItem('spc_accessibility_priority', String(val));
    } catch {}
  }, []);

  const setLargeTextMode = useCallback((val: boolean) => {
    setLargeTextModeState(val);
    try {
      localStorage.setItem('spc_large_text_mode', String(val));
    } catch {}
  }, []);

  useEffect(() => {
    try {
      if (largeTextMode) {
        document.documentElement.classList.add('large-text-mode');
      } else {
        document.documentElement.classList.remove('large-text-mode');
      }
    } catch {}
  }, [largeTextMode]);

  useEffect(() => {
    try {
      if (selectedSpace) {
        localStorage.setItem('spc_selected_space_v1', JSON.stringify(selectedSpace));
      } else {
        localStorage.removeItem('spc_selected_space_v1');
      }
    } catch {}
  }, [selectedSpace]);

  // Hydrate persistent parking lots & spaces from backend when available
  useEffect(() => {
    let active = true;
    fetch('/api/parking/state')
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (!active || !data || !Array.isArray(data.lots)) return;
        setBackendSyncMode('connected');
        if (data.lots.length > 0) {
          setLots((prevLots) => {
            const serverById = new Map<string, ParkingLot>(data.lots.map((l: ParkingLot) => [l.id, l]));
            const merged = prevLots.map((l) => serverById.get(l.id) ? { ...l, ...serverById.get(l.id)! } : l);
            data.lots.forEach((l: ParkingLot) => {
              if (!merged.some((m) => m.id === l.id)) merged.push(l);
            });
            return merged;
          });
        }
        if (Array.isArray(data.spaces) && data.spaces.length > 0) {
          setSpaces((prevSpaces) => {
            const serverSpById = new Map<string, ParkingSpace>(data.spaces.map((s: ParkingSpace) => [s.id, s]));
            const merged = prevSpaces.map((s) => serverSpById.get(s.id) ? { ...s, ...serverSpById.get(s.id)! } : s);
            data.spaces.forEach((s: ParkingSpace) => {
              if (!merged.some((m) => m.id === s.id)) merged.push(s);
            });
            return merged;
          });
        }
      })
      .catch(() => {
        if (active) setBackendSyncMode('local_demo');
      });
    return () => {
      active = false;
    };
  }, []);

  const setSelectedAlternativeIndex = useCallback((index: number | null) => {
    setSelectedAlternativeIndexState(index);
    setMultiRouteTrip((prev) => {
      if (!prev) return null;
      return {
        ...prev,
        selectedRouteIndex: index,
        selectedRouteId: index !== null && prev.routes && prev.routes[index] ? prev.routes[index].id : null
      };
    });

    if (index !== null) {
      setMultiRouteTrip((current) => {
        if (current && current.routes && current.routes[index]) {
          const selected = current.routes[index];
          const singleRoute: TripRoute = {
            origin: current.origin,
            destination: current.destination,
            travelMode: current.travelMode || 'DRIVING',
            distanceKm: selected.distanceKm,
            durationMins: selected.durationInTrafficMins || selected.durationMins,
            trafficStatus: selected.trafficStatus,
            steps: selected.steps,
            pathCoordinates: selected.pathCoordinates,
            isStraightLineEstimate: selected.isStraightLineEstimate
          };
          setTripRoute(singleRoute);
        }
        return current;
      });
    } else {
      setTripRoute(null);
    }
  }, []);

  // Real-time GPS & Auto-detected User Location
  const DEFAULT_USER_LOCATION: UserCurrentLocation = {
    lat: PHNOM_PENH_CENTER.lat,
    lng: PHNOM_PENH_CENTER.lng,
    isAutoDetected: false,
    name: 'Phnom Penh City Center (Independence Monument)',
    nameKh: 'មជ្ឈមណ្ឌលរាជធានីភ្នំពេញ (វិមានឯករាជ្យ)',
    detectionMethod: 'preset',
    city: 'Phnom Penh',
    country: 'Cambodia'
  };

  const [userLocation, setUserLocation] = useState<UserCurrentLocation>(() => {
    const saved = localStorage.getItem('spc_user_location_v2');
    if (saved) {
      try {
        const parsed: UserCurrentLocation = JSON.parse(saved);
        if (parsed.isAutoDetected && !isWithinPhnomPenhBounds(parsed.lat, parsed.lng)) {
          return buildPhnomPenhFallbackLocation(parsed.detectionMethod || 'gps', true, parsed.accuracy);
        }
        return parsed;
      } catch {}
    }
    return DEFAULT_USER_LOCATION;
  });

  const [isLocatingUser, setIsLocatingUser] = useState<boolean>(false);
  const [isLiveTracking, setIsLiveTracking] = useState<boolean>(false);
  const [isLocationModalOpen, setIsLocationModalOpen] = useState<boolean>(false);
  const [locationError, setLocationError] = useState<string | null>(null);
  const watchPositionIdRef = useRef<number | null>(null);

  // Real-time GPS Watch Position (Live Tracking)
  useEffect(() => {
    if (!isLiveTracking) {
      if (watchPositionIdRef.current !== null && typeof navigator !== 'undefined' && 'geolocation' in navigator) {
        navigator.geolocation.clearWatch(watchPositionIdRef.current);
        watchPositionIdRef.current = null;
      }
      return;
    }

    if (typeof navigator !== 'undefined' && 'geolocation' in navigator) {
      watchPositionIdRef.current = navigator.geolocation.watchPosition(
        (position) => {
          const lat = Number(position.coords.latitude.toFixed(6));
          const lng = Number(position.coords.longitude.toFixed(6));
          const accuracy = Math.round(position.coords.accuracy);

          setUserLocation((prev) => {
            const updated: UserCurrentLocation = isWithinPhnomPenhBounds(lat, lng)
              ? {
                  ...prev,
                  lat,
                  lng,
                  accuracy,
                  isAutoDetected: true,
                  detectionMethod: 'gps' as const,
                  isOutsidePhnomPenhFallback: false,
                  fallbackNotice: undefined,
                  fallbackNoticeKh: undefined
                }
              : buildPhnomPenhFallbackLocation('gps', true, accuracy);
            try {
              localStorage.setItem('spc_user_location_v2', JSON.stringify(updated));
            } catch {}
            return updated;
          });
        },
        (err) => {
          console.warn('Live tracking GPS notice:', err);
        },
        { enableHighAccuracy: true, timeout: 12000, maximumAge: 3000 }
      );
    }

    return () => {
      if (watchPositionIdRef.current !== null && typeof navigator !== 'undefined' && 'geolocation' in navigator) {
        navigator.geolocation.clearWatch(watchPositionIdRef.current);
        watchPositionIdRef.current = null;
      }
    };
  }, [isLiveTracking]);

  // Check initial permission state
  useEffect(() => {
    if (typeof navigator !== 'undefined' && 'permissions' in navigator) {
      navigator.permissions.query({ name: 'geolocation' as PermissionName }).then((status) => {
        setLocationPermissionState(status.state as any);
        status.onchange = () => {
          setLocationPermissionState(status.state as any);
        };
      }).catch(() => {
        // ignore
      });
    }
  }, []);

  const requestUserGeolocation = useCallback(async (): Promise<boolean> => {
    setIsLocatingUser(true);
    setLocationError(null);

    if (typeof navigator === 'undefined' || !('geolocation' in navigator)) {
      setLocationPermissionState('denied');
      setLocationError('Geolocation is not supported by your browser.');
      setIsLocatingUser(false);
      return false;
    }

    return new Promise((resolve) => {
      navigator.geolocation.getCurrentPosition(
        async (position) => {
          setLocationPermissionState('granted');
          const lat = Number(position.coords.latitude.toFixed(6));
          const lng = Number(position.coords.longitude.toFixed(6));
          const accuracy = Math.round(position.coords.accuracy);

          const newLoc: UserCurrentLocation = isWithinPhnomPenhBounds(lat, lng)
            ? {
                lat,
                lng,
                accuracy,
                isAutoDetected: true,
                detectionMethod: 'gps',
                name: `Live GPS (${lat.toFixed(4)}, ${lng.toFixed(4)})`,
                nameKh: `ទីតាំង GPS ជាក់ស្តែង (${lat.toFixed(4)}, ${lng.toFixed(4)})`,
                city: 'Phnom Penh',
                country: 'Cambodia'
              }
            : buildPhnomPenhFallbackLocation('gps', true, accuracy);
          setUserLocation(newLoc);
          localStorage.setItem('spc_user_location_v2', JSON.stringify(newLoc));
          // Origin changed via live GPS: clear previous selection
          setSelectedAlternativeIndex(null);
          setTripRoute(null);
          setIsLocatingUser(false);
          resolve(true);
        },
        (err) => {
          console.warn('Geolocation permission / acquisition result:', err);
          if (err.code === err.PERMISSION_DENIED) {
            setLocationPermissionState('denied');
            setLocationError('Location permission was denied. You can manually enter an address or choose a location on the map.');
          } else {
            setLocationError('Unable to acquire precise GPS signal. Using current location coordinates.');
          }
          setIsLocatingUser(false);
          resolve(false);
        },
        { enableHighAccuracy: true, timeout: 10000, maximumAge: 5000 }
      );
    });
  }, []);

  const setUserLocationCustom = (lat: number, lng: number, name?: string, nameKh?: string) => {
    const customLoc: UserCurrentLocation = {
      lat: Number(lat.toFixed(6)),
      lng: Number(lng.toFixed(6)),
      isAutoDetected: false,
      detectionMethod: 'custom',
      name: name || `Custom Pin (${lat.toFixed(4)}, ${lng.toFixed(4)})`,
      nameKh: nameKh || `ទីតាំងកំណត់ផ្ទាល់ (${lat.toFixed(4)}, ${lng.toFixed(4)})`,
      city: 'Phnom Penh',
      country: 'Cambodia'
    };
    setUserLocation(customLoc);
    localStorage.setItem('spc_user_location_v2', JSON.stringify(customLoc));
    // When origin changes, clear the old route selection to require an explicit new choice
    setSelectedAlternativeIndex(null);
    setTripRoute(null);
    setRouteSelectionNotice(null);
  };

  const calculateAndShowAlternativesForLot = useCallback(async (
    lot: ParkingLot,
    modeOverride?: TravelModeType,
    options?: { openComparison?: boolean; targetTab?: DriverTab | null }
  ): Promise<MultiRouteTrip> => {
    const activeMode = modeOverride || selectedTransportMode || 'DRIVING';
    setIsRoutingLoading(true);
    setSelectedLot(lot);
    if (options?.targetTab !== null) {
      setDriverTab(options?.targetTab || 'map');
    }
    if (options?.openComparison !== false) {
      setIsRouteComparisonOpen(true);
    }

    // Track request ID to prevent stale responses from overwriting newer user selections
    const requestId = ++routeRequestIdRef.current;

    let activeOriginLocation = userLocation;

    // Prompt user for browser Geolocation API if not yet auto-detected and not previously denied
    if (!userLocation.isAutoDetected && locationPermissionState === 'prompt') {
      try {
        const granted = await requestUserGeolocation();
        if (granted) {
          const saved = localStorage.getItem('spc_user_location_v2');
          if (saved) {
            try {
              activeOriginLocation = JSON.parse(saved);
            } catch {
              // use state
            }
          }
        }
      } catch {
        // Fall back to current coordinates
      }
    }

    const originPoint: DestinationPoint = {
      id: 'user-pos',
      name: activeOriginLocation.isAutoDetected ? 'Your Live GPS Location' : (activeOriginLocation.name || 'Current Location'),
      lat: activeOriginLocation.lat,
      lng: activeOriginLocation.lng,
      type: 'current_location',
      emoji: '📍'
    };
    const destPoint: DestinationPoint = parkingLotToDestinationPoint(lot);

    try {
      const multi = await calculateAlternativeRoutes(originPoint, destPoint, activeMode);

      // Stale API response check: If a newer route calculation was initiated, discard this response
      if (requestId !== routeRequestIdRef.current) {
        return multi;
      }

      // Check whether origin or destination has changed
      const originChanged =
        !multiRouteTrip ||
        Math.abs(multiRouteTrip.origin.lat - originPoint.lat) > 0.0001 ||
        Math.abs(multiRouteTrip.origin.lng - originPoint.lng) > 0.0001;

      const destinationChanged =
        !multiRouteTrip ||
        selectedLot?.id !== lot.id ||
        Math.abs(multiRouteTrip.destination.lat - destPoint.lat) > 0.0001 ||
        Math.abs(multiRouteTrip.destination.lng - destPoint.lng) > 0.0001;

      let preservedIndex: number | null = null;

      if (!originChanged && !destinationChanged && selectedAlternativeIndex !== null && multiRouteTrip) {
        const prevRoute = multiRouteTrip.routes[selectedAlternativeIndex];
        if (prevRoute) {
          const matchIdx = multi.routes.findIndex(
            (r) => r.id === prevRoute.id || r.name === prevRoute.name
          );
          if (matchIdx !== -1) {
            preservedIndex = matchIdx;
          } else {
            setRouteSelectionNotice(
              `The previously selected route (${prevRoute.name}) is no longer available. Please choose another route.`
            );
          }
        }
      } else if (multi.routes.length === 1 || (options?.openComparison === false && multi.routes.length > 0)) {
        // Single route or silent map-selection preview: make primary route ready on map
        preservedIndex = 0;
        setRouteSelectionNotice(null);
      } else {
        setRouteSelectionNotice(null);
      }

      multi.selectedRouteIndex = preservedIndex;
      multi.selectedRouteId = preservedIndex !== null && multi.routes[preservedIndex] ? multi.routes[preservedIndex].id : null;
      setMultiRouteTrip(multi);
      setSelectedAlternativeIndex(preservedIndex);

      if (preservedIndex !== null && multi.routes[preservedIndex]) {
        const selected = multi.routes[preservedIndex];
        const singleRoute: TripRoute = {
          origin: originPoint,
          destination: destPoint,
          travelMode: activeMode,
          distanceKm: selected.distanceKm,
          durationMins: selected.durationInTrafficMins || selected.durationMins,
          trafficStatus: selected.trafficStatus,
          steps: selected.steps,
          pathCoordinates: selected.pathCoordinates,
          isStraightLineEstimate: selected.isStraightLineEstimate
        };
        setTripRoute(singleRoute);
      } else {
        setTripRoute(null);
      }
      return multi;
    } catch (err: any) {
      console.error('Route calculation error:', err);
      throw err;
    } finally {
      if (requestId === routeRequestIdRef.current) {
        setIsRoutingLoading(false);
      }
    }
  }, [userLocation, locationPermissionState, requestUserGeolocation, multiRouteTrip, selectedLot, selectedAlternativeIndex, setSelectedAlternativeIndex, selectedTransportMode]);

  const setSelectedTransportMode = useCallback(async (mode: TravelModeType) => {
    setSelectedTransportModeState(mode);
    try {
      localStorage.setItem('spc_transport_mode', mode);
    } catch {}
    if (selectedLot) {
      await calculateAndShowAlternativesForLot(selectedLot, mode, {
        openComparison: isRouteComparisonOpen,
        targetTab: null
      });
    }
  }, [selectedLot, isRouteComparisonOpen, calculateAndShowAlternativesForLot]);

  const refreshAlternativeRoutes = useCallback(async () => {
    if (selectedLot) {
      await calculateAndShowAlternativesForLot(selectedLot, selectedTransportMode);
    }
  }, [selectedLot, selectedTransportMode, calculateAndShowAlternativesForLot]);

  const startNavigationToLot = useCallback(async (lot: ParkingLot) => {
    setSelectedLot(lot);
    setDriverTab('navigation');
    await calculateAndShowAlternativesForLot(lot, selectedTransportMode, {
      openComparison: false,
      targetTab: 'navigation'
    });
  }, [calculateAndShowAlternativesForLot, selectedTransportMode]);

  const stopNavigation = useCallback(() => {
    setActiveNavigationLot(null);
    setActiveTripNavigation(null);
    setTripRoute(null);
  }, []);

  // Sync to localStorage
  useEffect(() => {
    localStorage.setItem('spc_lots_v2', JSON.stringify(lots));
  }, [lots]);

  useEffect(() => {
    localStorage.setItem('spc_spaces_v2', JSON.stringify(spaces));
  }, [spaces]);

  useEffect(() => {
    localStorage.setItem('spc_cameras', JSON.stringify(cameras));
  }, [cameras]);

  useEffect(() => {
    localStorage.setItem('spc_bookings', JSON.stringify(bookings));
  }, [bookings]);

  useEffect(() => {
    localStorage.setItem('spc_activities', JSON.stringify(recentActivities));
  }, [recentActivities]);

  useEffect(() => {
    try {
      const userRaw = localStorage.getItem('spc_auth_user');
      const user = userRaw ? JSON.parse(userRaw) : null;
      if (user?.id) {
        localStorage.setItem(`parkir_telegram_settings_${user.id}`, JSON.stringify(telegramSettings));
      }
    } catch {}
  }, [telegramSettings]);

  useEffect(() => {
    localStorage.setItem('parkir_notifications_v2', JSON.stringify(notifications));
  }, [notifications]);

  // Ensure spaces exist whenever lots change
  useEffect(() => {
    setSpaces((currentSpaces) => {
      const existingLotIds = new Set(currentSpaces.map((s) => s.lotId));
      let hasNew = false;
      const extraSpaces: ParkingSpace[] = [];

      lots.forEach((lot) => {
        if (!existingLotIds.has(lot.id)) {
          hasNew = true;
          extraSpaces.push(...generateDefaultSpacesForLot(lot));
        }
      });

      return hasNew ? [...currentSpaces, ...extraSpaces] : currentSpaces;
    });
  }, [lots]);

  const t = getTranslation(lang);

  const activeBooking = bookings.find((b) => b.status === 'active') || null;

  // Background reminder scheduler
  // Runs every 10 seconds to check for:
  // 1. Upcoming booking reminder (30m before)
  // 2. Parking expiry warning (15m before)
  // 3. Status transitions (upcoming -> active at startTime, active -> expired at endTime)
  const isSchedulerRunningRef = useRef(false);

  useEffect(() => {
    const checkSchedule = async () => {
      if (isSchedulerRunningRef.current) return;
      isSchedulerRunningRef.current = true;

      try {
        const now = Date.now();
        let bookingsModified = false;
        const newNotifications: NotificationAlert[] = [];

        const updatedBookings = await Promise.all(
          bookings.map(async (b) => {
            const startMs = new Date(b.startTime).getTime();
            const endMs = new Date(b.endTime).getTime();
            const reminders = b.reminders || {
              confirmationSent: true,
              upcomingReminderMinutesBefore: 30,
              upcomingSent: false,
              expiryWarningMinutesBefore: 15,
              expiryWarningSent: false,
              expiredSent: false
            };

            let updatedB = { ...b, reminders: { ...reminders } };

            // Check if upcoming booking has arrived at start time
            if (updatedB.status === 'upcoming' && now >= startMs && now < endMs) {
              updatedB.status = 'active';
              bookingsModified = true;
            }

            // 1. Upcoming Reminder (30m before start)
            const msUntilStart = startMs - now;
            const minutesUntilStart = Math.round(msUntilStart / (60 * 1000));
            if (
              (updatedB.status === 'upcoming' || updatedB.status === 'active') &&
              !updatedB.reminders.upcomingSent &&
              msUntilStart > 0 &&
              minutesUntilStart <= updatedB.reminders.upcomingReminderMinutesBefore
            ) {
              updatedB.reminders.upcomingSent = true;
              bookingsModified = true;

              const alertTitle = `Upcoming Reservation: ${updatedB.lotName}`;
              const alertMsg = `Your reserved bay ${updatedB.spaceNumber} starts in ${minutesUntilStart} minutes. Tap for directions.`;
              newNotifications.push({
                id: `notif-up-${updatedB.id}-${Date.now()}`,
                bookingId: updatedB.id,
                title: alertTitle,
                message: alertMsg,
                type: 'upcoming_reminder',
                timestamp: new Date().toISOString(),
                read: false,
                channel: telegramSettings.enabled ? 'both' : 'in_app'
              });

              if (telegramSettings.enabled) {
                const tgMsg = formatUpcomingReminderMessage({
                  id: updatedB.id,
                  lotName: updatedB.lotName,
                  spaceNumber: updatedB.spaceNumber,
                  startTime: updatedB.startTime,
                  minutesRemaining: minutesUntilStart
                });
                sendTelegramMessage(telegramSettings, tgMsg).catch(console.error);
              }
            }

            // 2. Parking Expiry Warning (15m before end)
            const msUntilEnd = endMs - now;
            const minutesUntilEnd = Math.round(msUntilEnd / (60 * 1000));
            if (
              updatedB.status === 'active' &&
              !updatedB.reminders.expiryWarningSent &&
              msUntilEnd > 0 &&
              minutesUntilEnd <= updatedB.reminders.expiryWarningMinutesBefore
            ) {
              updatedB.reminders.expiryWarningSent = true;
              bookingsModified = true;

              const alertTitle = `Parking Expiring Soon: ${updatedB.lotName}`;
              const alertMsg = `Your parking in bay ${updatedB.spaceNumber} expires in ${minutesUntilEnd} minutes. Return to car or extend reservation.`;
              newNotifications.push({
                id: `notif-expw-${updatedB.id}-${Date.now()}`,
                bookingId: updatedB.id,
                title: alertTitle,
                message: alertMsg,
                type: 'expiry_warning',
                timestamp: new Date().toISOString(),
                read: false,
                channel: telegramSettings.enabled ? 'both' : 'in_app'
              });

              if (telegramSettings.enabled) {
                const tgMsg = formatExpiryWarningMessage({
                  id: updatedB.id,
                  lotName: updatedB.lotName,
                  spaceNumber: updatedB.spaceNumber,
                  endTime: updatedB.endTime,
                  minutesRemaining: minutesUntilEnd
                });
                sendTelegramMessage(telegramSettings, tgMsg).catch(console.error);
              }
            }

            // 3. Reservation Expired
            if (
              updatedB.status === 'active' &&
              now >= endMs &&
              !updatedB.reminders.expiredSent
            ) {
              updatedB.status = 'expired';
              updatedB.reminders.expiredSent = true;
              bookingsModified = true;

              const alertTitle = `Parking Expired: ${updatedB.lotName}`;
              const alertMsg = `Your parking pass for bay ${updatedB.spaceNumber} has expired. Please exit the facility.`;
              newNotifications.push({
                id: `notif-exp-${updatedB.id}-${Date.now()}`,
                bookingId: updatedB.id,
                title: alertTitle,
                message: alertMsg,
                type: 'expired',
                timestamp: new Date().toISOString(),
                read: false,
                channel: telegramSettings.enabled ? 'both' : 'in_app'
              });

              if (telegramSettings.enabled) {
                const tgMsg = formatExpiredMessage({
                  id: updatedB.id,
                  lotName: updatedB.lotName,
                  spaceNumber: updatedB.spaceNumber,
                  endTime: updatedB.endTime
                });
                sendTelegramMessage(telegramSettings, tgMsg).catch(console.error);
              }
            }

            return updatedB;
          })
        );

        if (bookingsModified) {
          setBookings(updatedBookings);
        }

        if (newNotifications.length > 0) {
          setNotifications((prev) => [...newNotifications, ...prev]);
        }
      } catch (err) {
        console.warn('Error in background reminder scheduler:', err);
      } finally {
        isSchedulerRunningRef.current = false;
      }
    };

    const intervalId = setInterval(checkSchedule, 10000);
    // run initial check shortly after mount
    const timeoutId = setTimeout(checkSchedule, 1500);

    return () => {
      clearInterval(intervalId);
      clearTimeout(timeoutId);
    };
  }, [bookings, telegramSettings]);

  // Notifications API
  const unreadNotificationCount = notifications.filter((n) => !n.read).length;

  const markNotificationAsRead = (id: string) => {
    setNotifications((prev) =>
      prev.map((n) => (n.id === id ? { ...n, read: true } : n))
    );
  };

  const markAllNotificationsAsRead = () => {
    setNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
  };

  const clearAllNotifications = () => {
    setNotifications([]);
  };

  const sendCustomAlert = async (
    title: string,
    message: string,
    type: NotificationAlert['type'] = 'system',
    channelOverride?: 'both' | 'telegram' | 'in_app'
  ): Promise<{ success: boolean; telegramSuccess?: boolean; error?: string }> => {
    const effectiveChannel: NotificationAlert['channel'] =
      channelOverride || (telegramSettings.enabled && telegramSettings.chatId ? 'both' : 'in_app');

    const newAlert: NotificationAlert = {
      id: `notif-custom-${Date.now()}`,
      title,
      message,
      type,
      timestamp: new Date().toISOString(),
      read: false,
      channel: effectiveChannel
    };
    setNotifications((prev) => [newAlert, ...prev]);

    const shouldSendTelegram =
      effectiveChannel === 'both' || effectiveChannel === 'telegram';

    if (shouldSendTelegram) {
      const targetChatId = (telegramSettings.chatId || '').trim();
      if (!targetChatId) {
        return {
          success: channelOverride !== 'telegram',
          telegramSuccess: false,
          error: 'Telegram Chat ID is not linked or configured.',
        };
      }
      const tgMsg = formatGenericCustomAlertMessage(title, message, type);
      const tgRes = await sendTelegramMessage(
        { ...telegramSettings, enabled: true, chatId: targetChatId },
        tgMsg,
        targetChatId
      );
      return {
        success: channelOverride === 'telegram' ? tgRes.success : true,
        telegramSuccess: tgRes.success,
        error: tgRes.error,
      };
    }

    return { success: true };
  };

  // Premier Subscription State
  const [premierSubscription, setPremierSubscription] = useState<PremierSubscription | null>(() => {
    const saved = localStorage.getItem('parkease_premier_sub');
    if (saved) {
      try {
        return JSON.parse(saved);
      } catch {}
    }
    return null;
  });

  const [isPremierModalOpen, setIsPremierModalOpen] = useState<boolean>(false);

  const subscribePremier = useCallback((
    planId: 'premier_monthly' | 'premier_annual' = 'premier_monthly',
    paymentMethod: 'bakong_khqr' | 'credit_card' | 'wallet' = 'bakong_khqr'
  ) => {
    const isAnnual = planId === 'premier_annual';
    const now = new Date();
    const nextBill = new Date(now);
    if (isAnnual) {
      nextBill.setFullYear(nextBill.getFullYear() + 1);
    } else {
      nextBill.setMonth(nextBill.getMonth() + 1);
    }

    const sub: PremierSubscription = {
      status: 'active',
      planId,
      planName: isAnnual ? 'ParkEase Premier Annual Pass' : 'ParkEase Premier Monthly Pass',
      price: isAnnual ? 89.00 : 9.99,
      currency: 'USD',
      startDate: now.toISOString(),
      nextBillingDate: nextBill.toISOString(),
      discountRate: 0.15,
      perks: [
        '15% off all hourly garage rates',
        '$0 reservation booking fees',
        'VIP & Covered bays priority booking',
        'Automated ANPR barrier Fast-Pass entry',
        '2 hours monthly EV fast charging credit',
        '30-min free cancellation window'
      ],
      paymentMethod
    };

    setPremierSubscription(sub);
    localStorage.setItem('parkease_premier_sub', JSON.stringify(sub));

    sendCustomAlert(
      '👑 Welcome to ParkEase Premier!',
      `You are now subscribed to ${sub.planName}. Enjoy 15% off all parking, zero reservation fees, and VIP bays!`,
      'system'
    );
  }, []);

  const cancelPremier = useCallback(() => {
    setPremierSubscription(null);
    localStorage.removeItem('parkease_premier_sub');
    sendCustomAlert(
      'Premier Membership Cancelled',
      'Your Premier subscription has been cancelled. You can resubscribe anytime.',
      'cancellation'
    );
  }, []);

  // =========================================================================
  // PROFESSIONAL SUBSCRIPTION SYSTEM (Weekly, Monthly, Yearly)
  // =========================================================================

  // User Subscription State
  const [userSubscription, setUserSubscription] = useState<SmartParkingSubscription | null>(() => {
    const saved = localStorage.getItem('smart_parking_user_sub');
    if (saved) {
      try {
        return JSON.parse(saved);
      } catch {}
    }
    return INITIAL_SUBSCRIPTIONS[0];
  });

  // User Subscription Payments
  const [subscriptionPayments, setSubscriptionPayments] = useState<SubscriptionPaymentRecord[]>(() => {
    const saved = localStorage.getItem('smart_parking_sub_payments');
    if (saved) {
      try {
        return JSON.parse(saved);
      } catch {}
    }
    return INITIAL_SUBSCRIPTION_PAYMENTS.filter((p) => p.userId === 'usr-driver-sokha');
  });

  // Admin All Subscriptions
  const [allSubscriptions, setAllSubscriptions] = useState<SmartParkingSubscription[]>(() => {
    const saved = localStorage.getItem('smart_parking_all_subs');
    if (saved) {
      try {
        return JSON.parse(saved);
      } catch {}
    }
    return INITIAL_SUBSCRIPTIONS;
  });

  // Admin All Subscription Payments
  const [allSubscriptionPayments, setAllSubscriptionPayments] = useState<SubscriptionPaymentRecord[]>(() => {
    const saved = localStorage.getItem('smart_parking_all_payments');
    if (saved) {
      try {
        return JSON.parse(saved);
      } catch {}
    }
    return INITIAL_SUBSCRIPTION_PAYMENTS;
  });

  // Driver Digital Wallet Balance (persist in localStorage)
  const [driverWallet, setDriverWallet] = useState<{ balance: number }>(() => {
    const saved = localStorage.getItem('spc_driver_wallet');
    if (saved) {
      try {
        const parsed = JSON.parse(saved);
        if (typeof parsed?.balance === 'number') {
          return parsed;
        }
      } catch {}
    }
    return { balance: 45.00 };
  });

  useEffect(() => {
    try {
      localStorage.setItem('spc_driver_wallet', JSON.stringify(driverWallet));
    } catch {}
  }, [driverWallet]);

  // Checkout Modal State
  const [isSubscriptionCheckoutOpen, setIsSubscriptionCheckoutOpen] = useState<boolean>(false);
  const [selectedSubscriptionPlan, setSelectedSubscriptionPlan] = useState<SubscriptionPlanDefinition | null>(null);

  const openSubscriptionCheckout = useCallback((plan: SubscriptionPlanDefinition) => {
    setSelectedSubscriptionPlan(plan);
    setIsSubscriptionCheckoutOpen(true);
  }, []);

  const closeSubscriptionCheckout = useCallback(() => {
    setIsSubscriptionCheckoutOpen(false);
  }, []);

  // Process Subscription Purchase
  const processSubscriptionPurchase = useCallback(async ({
    plan,
    paymentMethod,
    autoRenew
  }: {
    plan: SubscriptionPlanDefinition;
    paymentMethod: SubscriptionPaymentMethod;
    autoRenew: boolean;
  }): Promise<{ success: boolean; subscription?: SmartParkingSubscription; error?: string }> => {
    if (paymentMethod === 'wallet') {
      if (driverWallet.balance < plan.price) {
        return {
          success: false,
          error: `Insufficient wallet balance ($${driverWallet.balance.toFixed(2)}). Please top up or choose Bakong KHQR / ABA PAY.`
        };
      }
      setDriverWallet((prev) => ({
        ...prev,
        balance: Math.max(0, prev.balance - plan.price)
      }));
    }

    // Simulated gateway verification delay
    await new Promise((resolve) => setTimeout(resolve, 1400));

    const now = new Date();
    const expiryDate = new Date(now.getTime() + plan.durationDays * 86400000);
    const subId = `sub-usr-${Date.now().toString().slice(-6)}`;
    const txRef = `${paymentMethod === 'aba_pay' ? 'ABA' : paymentMethod === 'bakong_khqr' ? 'KHQR' : paymentMethod === 'wallet' ? 'WAL' : 'CRD'}-SP-${Date.now().toString().slice(-8)}`;

    let activeUser: { id?: string; name?: string; email?: string } | null = null;
    try {
      const userRaw = localStorage.getItem('spc_auth_user');
      activeUser = userRaw ? JSON.parse(userRaw) : null;
    } catch {}
    const effectiveUserId = activeUser?.id || 'usr-driver-sokha';
    const effectiveUserName = activeUser?.name || 'Sokha Chan';
    const effectiveUserEmail = activeUser?.email || 'sokha.chan@gmail.com';

    const newSub: SmartParkingSubscription = {
      id: subId,
      userId: effectiveUserId,
      userName: effectiveUserName,
      userPhone: '+855 12 888 999',
      userEmail: effectiveUserEmail,
      planType: plan.id,
      planName: plan.name,
      price: plan.price,
      currency: 'USD',
      durationDays: plan.durationDays,
      startDate: now.toISOString(),
      expirationDate: expiryDate.toISOString(),
      status: 'active',
      paymentStatus: 'paid',
      autoRenew,
      features: [...plan.features],
      createdAt: now.toISOString(),
      updatedAt: now.toISOString()
    };

    const newPayment: SubscriptionPaymentRecord = {
      id: `pay-${Date.now()}`,
      subscriptionId: subId,
      userId: effectiveUserId,
      userName: effectiveUserName,
      amount: plan.price,
      currency: 'USD',
      paymentMethod,
      transactionReference: txRef,
      paymentStatus: 'successful',
      paidAt: now.toISOString(),
      createdAt: now.toISOString()
    };

    setUserSubscription(newSub);
    localStorage.setItem('smart_parking_user_sub', JSON.stringify(newSub));

    setSubscriptionPayments((prev) => {
      const updated = [newPayment, ...prev];
      localStorage.setItem('smart_parking_sub_payments', JSON.stringify(updated));
      return updated;
    });

    setAllSubscriptions((prev) => {
      const updated = [newSub, ...prev.filter((s) => s.id !== newSub.id)];
      localStorage.setItem('smart_parking_all_subs', JSON.stringify(updated));
      return updated;
    });

    setAllSubscriptionPayments((prev) => {
      const updated = [newPayment, ...prev];
      localStorage.setItem('smart_parking_all_payments', JSON.stringify(updated));
      return updated;
    });

    // Sync with backend subscription API
    let backendDispatchedTelegram = false;
    try {
      const token = localStorage.getItem('spc_auth_token');
      const authHeaders: Record<string, string> = {
        'Content-Type': 'application/json',
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      };
      const checkoutRes = await fetch('/api/subscriptions/checkout', {
        method: 'POST',
        headers: authHeaders,
        body: JSON.stringify({
          planId: plan.id,
          paymentMethod,
          autoRenew,
          userId: effectiveUserId,
          userName: effectiveUserName,
          userPhone: '+855 12 888 999',
          userEmail: effectiveUserEmail
        })
      });
      if (checkoutRes.ok) {
        const checkoutData = await checkoutRes.json();
        if (checkoutData.order?.orderId) {
          const verifyRes = await fetch('/api/subscriptions/verify-payment', {
            method: 'POST',
            headers: authHeaders,
            body: JSON.stringify({
              orderId: checkoutData.order.orderId,
              transactionRef: txRef,
              telegramChatId: telegramSettings.chatId
            })
          });
          if (verifyRes.ok) {
            const verifyData = await verifyRes.json().catch(() => ({}));
            backendDispatchedTelegram = Boolean(verifyData?.telegramDispatched);
          }
        }
      }
    } catch (e) {
      console.warn('Backend subscription order sync:', e);
    }

    if (!backendDispatchedTelegram && telegramSettings.enabled && telegramSettings.chatId) {
      sendTelegramMessage(
        telegramSettings,
        formatSubscriptionActivationMessage({
          planName: plan.name,
          price: plan.price,
          durationDays: plan.durationDays,
          expirationDate: expiryDate.toISOString(),
          transactionRef: txRef,
          paymentMethod: paymentMethod.replace(/_/g, ' ').toUpperCase()
        })
      ).catch(console.error);
    }

    sendCustomAlert(
      `🎉 ${plan.name} Activated!`,
      `Your subscription is active until ${expiryDate.toLocaleDateString()}. Thank you for choosing Smart Parking!`,
      'system',
      'in_app'
    );

    return { success: true, subscription: newSub };
  }, [driverWallet, telegramSettings]);

  // Cancel User Subscription
  const cancelUserSubscription = useCallback(async (reason?: string): Promise<{ success: boolean; error?: string }> => {
    if (!userSubscription) {
      return { success: false, error: 'No active subscription found to cancel.' };
    }

    const updatedSub: SmartParkingSubscription = {
      ...userSubscription,
      status: 'cancelled',
      autoRenew: false,
      updatedAt: new Date().toISOString()
    };

    setUserSubscription(updatedSub);
    localStorage.setItem('smart_parking_user_sub', JSON.stringify(updatedSub));

    setAllSubscriptions((prev) => {
      const updated = prev.map((s) => (s.id === updatedSub.id ? updatedSub : s));
      localStorage.setItem('smart_parking_all_subs', JSON.stringify(updated));
      return updated;
    });

    let backendDispatchedTelegram = false;
    try {
      const token = localStorage.getItem('spc_auth_token');
      const cancelRes = await fetch('/api/subscriptions/cancel', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: JSON.stringify({
          userId: userSubscription.userId || 'usr-driver-sokha',
          reason
        })
      });
      if (cancelRes.ok) {
        const cancelData = await cancelRes.json().catch(() => ({}));
        backendDispatchedTelegram = Boolean(cancelData?.telegramDispatched);
      }
    } catch (e) {
      console.warn('Backend cancel subscription sync:', e);
    }

    if (!backendDispatchedTelegram && telegramSettings.enabled && telegramSettings.chatId) {
      sendTelegramMessage(
        telegramSettings,
        formatSubscriptionCancellationMessage({
          planName: userSubscription.planName,
          effectiveDate: new Date().toISOString()
        })
      ).catch(console.error);
    }

    sendCustomAlert(
      'Subscription Cancelled',
      `Your ${userSubscription.planName} has been cancelled. Your past parking and payment history remains preserved.`,
      'cancellation',
      'in_app'
    );

    return { success: true };
  }, [userSubscription, telegramSettings]);

  // Toggle Auto-Renew
  const toggleAutoRenew = useCallback((enabled: boolean) => {
    if (!userSubscription) return;
    const updated: SmartParkingSubscription = {
      ...userSubscription,
      autoRenew: enabled,
      updatedAt: new Date().toISOString()
    };
    setUserSubscription(updated);
    localStorage.setItem('smart_parking_user_sub', JSON.stringify(updated));

    setAllSubscriptions((prev) => {
      const list = prev.map((s) => (s.id === updated.id ? updated : s));
      localStorage.setItem('smart_parking_all_subs', JSON.stringify(list));
      return list;
    });

    try {
      const token = localStorage.getItem('spc_auth_token');
      fetch('/api/subscriptions/toggle-renewal', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: JSON.stringify({
          userId: userSubscription.userId || 'usr-driver-sokha',
          autoRenew: enabled
        })
      }).catch((e) => console.warn('Backend toggle renewal sync:', e));
    } catch (e) {
      console.warn('Backend toggle renewal sync:', e);
    }

    sendCustomAlert(
      enabled ? 'Auto-Renewal Enabled' : 'Auto-Renewal Disabled',
      `Subscription auto-renewal is now ${enabled ? 'active' : 'turned off'}.`,
      'system',
      'in_app'
    );
  }, [userSubscription]);

  // Renew Subscription
  const renewSubscription = useCallback(async (paymentMethod: SubscriptionPaymentMethod = 'bakong_khqr'): Promise<{ success: boolean; error?: string }> => {
    if (!userSubscription) {
      return { success: false, error: 'No subscription to renew.' };
    }

    const now = new Date();
    const currentExpiry = new Date(userSubscription.expirationDate).getTime();
    const baseDate = currentExpiry > now.getTime() ? currentExpiry : now.getTime();
    const newExpiry = new Date(baseDate + userSubscription.durationDays * 86400000);
    const txRef = `REN-SP-${Date.now().toString().slice(-8)}`;

    const renewedSub: SmartParkingSubscription = {
      ...userSubscription,
      status: 'active',
      expirationDate: newExpiry.toISOString(),
      updatedAt: now.toISOString()
    };

    const newPayment: SubscriptionPaymentRecord = {
      id: `pay-ren-${Date.now()}`,
      subscriptionId: userSubscription.id,
      userId: userSubscription.userId,
      userName: userSubscription.userName,
      amount: userSubscription.price,
      currency: userSubscription.currency,
      paymentMethod,
      transactionReference: txRef,
      paymentStatus: 'successful',
      paidAt: now.toISOString(),
      createdAt: now.toISOString()
    };

    setUserSubscription(renewedSub);
    localStorage.setItem('smart_parking_user_sub', JSON.stringify(renewedSub));

    setSubscriptionPayments((prev) => {
      const updated = [newPayment, ...prev];
      localStorage.setItem('smart_parking_sub_payments', JSON.stringify(updated));
      return updated;
    });

    setAllSubscriptions((prev) => {
      const updated = prev.map((s) => (s.id === renewedSub.id ? renewedSub : s));
      localStorage.setItem('smart_parking_all_subs', JSON.stringify(updated));
      return updated;
    });

    setAllSubscriptionPayments((prev) => {
      const updated = [newPayment, ...prev];
      localStorage.setItem('smart_parking_all_payments', JSON.stringify(updated));
      return updated;
    });

    if (telegramSettings.enabled && telegramSettings.chatId) {
      sendTelegramMessage(
        telegramSettings,
        formatSubscriptionRenewalMessage({
          planName: userSubscription.planName,
          price: userSubscription.price,
          durationDays: userSubscription.durationDays,
          newExpirationDate: newExpiry.toISOString(),
          transactionRef: txRef
        })
      ).catch(console.error);
    }

    sendCustomAlert(
      '🔄 Subscription Renewed',
      `Your ${userSubscription.planName} has been extended by +${userSubscription.durationDays} days.`,
      'system',
      'in_app'
    );

    return { success: true };
  }, [userSubscription, telegramSettings]);

  // Repeat Previous Booking (Subject to live space and capacity availability)
  const repeatBooking = useCallback(async (bookingId: string): Promise<{ success: boolean; booking?: Booking; error?: string }> => {
    const originalBooking = bookings.find((b) => b.id === bookingId);
    if (!originalBooking) {
      return { success: false, error: 'Original booking record not found.' };
    }
    const targetLot = lots.find((l) => l.id === originalBooking.lotId);
    if (!targetLot) {
      return { success: false, error: 'Parking facility is no longer available in the network.' };
    }

    // Check available spaces in target facility
    const availableSpaces = spaces.filter((s) => s.lotId === targetLot.id && s.status === 'available');
    if (availableSpaces.length === 0) {
      return {
        success: false,
        error: `No parking spaces currently available at ${targetLot.name}. Please select another facility or try again later.`
      };
    }

    // Prefer original space if available, else first available
    const selectedSpace = availableSpaces.find((s) => s.id === originalBooking.spaceId) || availableSpaces[0];

    const result = await createBooking({
      lotId: targetLot.id,
      lotName: targetLot.name,
      spaceId: selectedSpace.id,
      spaceNumber: selectedSpace.spaceNumber,
      level: selectedSpace.level,
      vehiclePlate: originalBooking.vehiclePlate,
      vehicleType: originalBooking.vehicleType,
      bookingDurationType: originalBooking.bookingDurationType || 'hourly',
      durationCount: originalBooking.durationCount || 1,
      durationHours: originalBooking.durationHours || 2,
      durationDays: originalBooking.durationDays,
      paymentMethod: originalBooking.paymentMethod || 'khqr'
    });

    if (result.success && result.booking) {
      sendCustomAlert(
        '⚡ Booking Repeated Successfully',
        `New reservation ${result.booking.id} created at ${targetLot.name} (Bay ${selectedSpace.spaceNumber}).`,
        'system'
      );
    }

    return result;
  }, [bookings, lots, spaces]);

  // Check expiration automatically
  useEffect(() => {
    if (!userSubscription || userSubscription.status !== 'active') return;
    const expiryMs = new Date(userSubscription.expirationDate).getTime();
    if (Date.now() > expiryMs) {
      const expiredSub: SmartParkingSubscription = {
        ...userSubscription,
        status: 'expired',
        updatedAt: new Date().toISOString()
      };
      setUserSubscription(expiredSub);
      localStorage.setItem('smart_parking_user_sub', JSON.stringify(expiredSub));

      if (telegramSettings.enabled) {
        sendTelegramMessage(
          telegramSettings,
          formatSubscriptionExpiredMessage({
            planName: userSubscription.planName,
            expirationDate: userSubscription.expirationDate
          })
        );
      }
    }
  }, [userSubscription, telegramSettings]);

  // =========================================================================
  // EXCLUSIVE MEMBER BENEFITS (FAVORITES, SMART REMINDERS, DISCOUNTS, SEARCH)
  // =========================================================================

  // 1. Favorite Parking Locations
  const [favoriteLotIds, setFavoriteLotIds] = useState<string[]>(() => {
    const saved = localStorage.getItem('spc_favorite_lots_v2');
    if (saved) {
      try {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) return parsed;
      } catch {}
    }
    return ['lot-aeon-1'];
  });

  useEffect(() => {
    try {
      localStorage.setItem('spc_favorite_lots_v2', JSON.stringify(favoriteLotIds));
    } catch {}
  }, [favoriteLotIds]);

  const maxFavoritesAllowed = useMemo(() => {
    if (!userSubscription || userSubscription.status !== 'active') return 1;
    if (userSubscription.planType === 'weekly') return 5;
    return Infinity; // monthly and yearly unlimited
  }, [userSubscription]);

  const isFavoriteLot = useCallback((lotId: string) => {
    return favoriteLotIds.includes(lotId);
  }, [favoriteLotIds]);

  const toggleFavoriteLot = useCallback((lotId: string) => {
    const isCurrentlyFav = favoriteLotIds.includes(lotId);
    if (isCurrentlyFav) {
      setFavoriteLotIds((prev) => prev.filter((id) => id !== lotId));
      return { success: true, message: 'Removed from favorite parking locations.' };
    }

    // Checking subscription status and limits
    const isSubscriber = userSubscription && userSubscription.status === 'active';
    if (!isSubscriber) {
      if (favoriteLotIds.length >= 1) {
        return {
          success: false,
          limitReached: true,
          message: 'The Free Plan includes 1 saved favorite parking location. Subscribe to Weekly (up to 5) or Monthly/Yearly (unlimited) to save more locations.'
        };
      }
    } else if (userSubscription.planType === 'weekly' && favoriteLotIds.length >= 5) {
      return {
        success: false,
        limitReached: true,
        message: 'Weekly Premium allows up to 5 favorite parking locations. Upgrade to Monthly ($7.99) or Yearly ($59.99) for unlimited favorites.'
      };
    }

    setFavoriteLotIds((prev) => [...prev, lotId]);
    return { success: true, message: 'Added to your favorite parking locations!' };
  }, [favoriteLotIds, userSubscription]);

  // 2. Premium Telegram Reminder Settings
  const [premiumReminderSettings, setPremiumReminderSettings] = useState<PremiumReminderPreferences>(() => {
    const saved = localStorage.getItem('spc_premium_reminders_v2');
    if (saved) {
      try {
        return JSON.parse(saved);
      } catch {}
    }
    return {
      enabled: true,
      before30m: true,
      before15m: true,
      before5m: true,
      customMinutes: 10,
      soundEnabled: true
    };
  });

  useEffect(() => {
    try {
      localStorage.setItem('spc_premium_reminders_v2', JSON.stringify(premiumReminderSettings));
    } catch {}
  }, [premiumReminderSettings]);

  const updatePremiumReminderSettings = useCallback((settings: Partial<PremiumReminderPreferences>) => {
    setPremiumReminderSettings((prev) => ({ ...prev, ...settings }));
    sendCustomAlert(
      'Telegram Reminder Settings Updated',
      'Your parking expiration notification schedule has been saved.',
      'system'
    );
  }, []);

  // 3. Verified Partner Parking Discounts
  const [partnerDiscounts, setPartnerDiscounts] = useState<PartnerParkingDiscount[]>(() => {
    const saved = localStorage.getItem('spc_partner_discounts_v2');
    if (saved) {
      try {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length > 0) return parsed;
      } catch {}
    }
    return INITIAL_PARTNER_DISCOUNTS;
  });

  useEffect(() => {
    try {
      localStorage.setItem('spc_partner_discounts_v2', JSON.stringify(partnerDiscounts));
    } catch {}
  }, [partnerDiscounts]);

  const addPartnerDiscount = useCallback((discount: Omit<PartnerParkingDiscount, 'id'>) => {
    const newDiscount: PartnerParkingDiscount = {
      ...discount,
      id: `partner-dsc-${Date.now().toString().slice(-6)}`
    };
    setPartnerDiscounts((prev) => [newDiscount, ...prev]);
  }, []);

  const updatePartnerDiscount = useCallback((id: string, updates: Partial<PartnerParkingDiscount>) => {
    setPartnerDiscounts((prev) => prev.map((d) => (d.id === id ? { ...d, ...updates } : d)));
  }, []);

  const deletePartnerDiscount = useCallback((id: string) => {
    setPartnerDiscounts((prev) => prev.filter((d) => d.id !== id));
  }, []);

  const getDiscountForLot = useCallback((lotId: string): PartnerParkingDiscount | null => {
    const isSubscriber = userSubscription && userSubscription.status === 'active';
    if (!isSubscriber) return null;
    const now = new Date().toISOString();
    return partnerDiscounts.find((d) => d.lotId === lotId && d.active && d.startDate <= now && d.expirationDate >= now) || null;
  }, [partnerDiscounts, userSubscription]);

  // 4. Saved Search Preferences
  const [savedSearchPreferences, setSavedSearchPreferences] = useState<SavedSearchPreference>(() => {
    const saved = localStorage.getItem('spc_saved_search_pref_v2');
    if (saved) {
      try {
        return JSON.parse(saved);
      } catch {}
    }
    return {
      id: 'default',
      title: 'Daily Commute Search',
      maxDistanceKm: 12,
      coveredOnly: false,
      evChargingOnly: false,
      valetParkingOnly: false,
      preferredVehicleType: 'Sedan',
      defaultDurationHours: 2
    };
  });

  useEffect(() => {
    try {
      localStorage.setItem('spc_saved_search_pref_v2', JSON.stringify(savedSearchPreferences));
    } catch {}
  }, [savedSearchPreferences]);

  const updateSavedSearchPreferences = useCallback((updates: Partial<SavedSearchPreference>) => {
    setSavedSearchPreferences((prev) => ({ ...prev, ...updates }));
    sendCustomAlert(
      'Search Preference Saved',
      'Your default search criteria has been updated for fast repeating.',
      'system'
    );
  }, []);


  const updateTelegramSettings = (updates: Partial<TelegramSettings>) => {
    setTelegramSettings((prev) => {
      const sanitized = { ...updates };
      // Enforce zero client-side token storage in localStorage
      delete (sanitized as Record<string, unknown>).botToken;
      const updated = { ...prev, ...sanitized };
      try {
        const userRaw = localStorage.getItem('spc_auth_user');
        const user = userRaw ? JSON.parse(userRaw) : null;
        localStorage.setItem(getUserTelegramKey(user?.id), JSON.stringify(updated));
      } catch {}
      return updated;
    });
  };

  const refreshTelegramStatus = useCallback(async (forcedUser?: any) => {
    try {
      const status = await verifyTelegramBotStatus();
      let serverChatId: string | undefined;
      let serverTelegramUserId: string | undefined;
      let isLinkedOnServer = false;
      let serverUsername: string | undefined;

      // Check authoritative server binding for authenticated user
      const token = localStorage.getItem('spc_auth_token');
      const userRaw = localStorage.getItem('spc_auth_user');
      const activeUser = forcedUser !== undefined ? forcedUser : (userRaw ? JSON.parse(userRaw) : null);
      const isAuthenticated = Boolean(token && activeUser);

      if (isAuthenticated) {
        try {
          const bindingRes = await fetch('/api/overstay/telegram/my-binding', {
            headers: { Authorization: `Bearer ${token}` }
          });
          if (bindingRes.ok) {
            const bindingData = await bindingRes.json();
            if (bindingData.linked && bindingData.chatId) {
              serverChatId = bindingData.chatId;
              serverTelegramUserId = bindingData.telegramUserId || bindingData.chatId;
              isLinkedOnServer = true;
              serverUsername = bindingData.username;
            }
          }
        } catch (err) {
          console.warn('Error querying user Telegram binding:', err);
        }

        // For operators/admins/developers, fall back to operator ops channel config if personal binding isn't set
        if (
          !isLinkedOnServer &&
          (activeUser.role === 'operator' || activeUser.role === 'admin' || activeUser.role === 'developer')
        ) {
          try {
            const opsRes = await fetch('/api/overstay/operator/telegram/config', {
              headers: { Authorization: `Bearer ${token}` }
            });
            if (opsRes.ok) {
              const opsData = await opsRes.json();
              if (opsData.opsChatId) {
                serverChatId = opsData.opsChatId;
                isLinkedOnServer = opsData.enabled !== false;
              }
            }
          } catch {}
        }
      }

      if (status.isBackendReady) {
        setTelegramSettings((prev) => {
          const resolvedChatId = isAuthenticated
            ? (isLinkedOnServer && serverChatId ? serverChatId : '')
            : (prev.chatId || '');
          const resolvedEnabled = isAuthenticated
            ? (isLinkedOnServer && !!serverChatId)
            : Boolean(prev.enabled && prev.chatId);

          const newSettings: TelegramSettings = {
            ...prev,
            botUsername: status.username || prev.botUsername || 'ParkEaseKHbot',
            isServerConfigured: status.success,
            verifiedUsername: status.username || prev.verifiedUsername,
            verifiedBotName: status.botName || prev.verifiedBotName,
            mode: status.mode || (status.success ? 'LIVE_API' : 'SANDBOX_SIMULATION'),
            chatId: resolvedChatId,
            telegramUserId: isAuthenticated ? (isLinkedOnServer ? serverTelegramUserId : undefined) : prev.telegramUserId,
            enabled: resolvedEnabled,
            linkedUsername: isAuthenticated ? (isLinkedOnServer ? serverUsername : undefined) : prev.linkedUsername,
          };

          try {
            localStorage.setItem(getUserTelegramKey(activeUser?.id), JSON.stringify(newSettings));
          } catch {}
          return newSettings;
        });
      }
    } catch (e) {
      console.warn('Unable to query Telegram bot status:', e);
    }
  }, []);

  const resetTelegramStateForLogout = useCallback(() => {
    try {
      localStorage.removeItem('parkir_telegram_settings_guest');
    } catch {}
    setTelegramSettings((prev) => ({
      ...prev,
      chatId: '',
      telegramUserId: undefined,
      enabled: false,
      linkedUsername: undefined,
      lastTestStatus: 'idle',
      lastTestMessage: undefined,
    }));
  }, []);

  useEffect(() => {
    const handleUserLogin = (e: any) => {
      refreshTelegramStatus(e.detail?.user);
    };
    const handleUserLogout = () => {
      resetTelegramStateForLogout();
    };

    window.addEventListener('spc-user-login', handleUserLogin);
    window.addEventListener('spc-user-logout', handleUserLogout);
    return () => {
      window.removeEventListener('spc-user-login', handleUserLogin);
      window.removeEventListener('spc-user-logout', handleUserLogout);
    };
  }, [refreshTelegramStatus, resetTelegramStateForLogout]);

  const unlinkTelegram = useCallback(async (): Promise<{ success: boolean; message?: string }> => {
    try {
      const token = localStorage.getItem('spc_auth_token');
      const res = await fetch('/api/overstay/telegram/my-binding', {
        method: 'DELETE',
        headers: token ? { Authorization: `Bearer ${token}` } : {},
      });
      const data = await res.json().catch(() => ({}));

      updateTelegramSettings({
        chatId: '',
        enabled: false,
        linkedUsername: undefined,
        lastTestStatus: 'idle',
        lastTestMessage: undefined,
      });

      sendCustomAlert(
        'Telegram Disconnected',
        'Your Telegram account has been disconnected. You will no longer receive notifications on Telegram.',
        'system',
        'in_app'
      );

      return { success: true, message: data.message || 'Telegram account unlinked.' };
    } catch (err: any) {
      updateTelegramSettings({
        chatId: '',
        enabled: false,
        linkedUsername: undefined,
      });
      return { success: false, message: err.message || 'Failed to unlink Telegram account.' };
    }
  }, []);

  useEffect(() => {
    refreshTelegramStatus();
  }, [refreshTelegramStatus]);

  const configureTelegramBotToken = async (token: string) => {
    const res = await configureTelegramBot(token);
    if (res.success) {
      if (res.connected && res.bot) {
        updateTelegramSettings({
          isServerConfigured: true,
          verifiedUsername: res.bot.username,
          verifiedBotName: res.bot.firstName,
          mode: 'LIVE_API',
          enabled: true,
          lastTestStatus: 'idle',
        });
      } else {
        updateTelegramSettings({
          isServerConfigured: false,
          verifiedUsername: undefined,
          verifiedBotName: undefined,
          mode: 'SANDBOX_SIMULATION',
          lastTestStatus: 'idle',
        });
      }
      await refreshTelegramStatus();
    }
    return res;
  };

  const testTelegramConnection = async (overrideChatId?: string): Promise<{ success: boolean; message: string }> => {
    const targetChatId = (overrideChatId ?? telegramSettings.chatId ?? '').trim();
    if (!targetChatId) {
      return { success: false, message: 'Please link your Telegram account or enter your Telegram Chat ID.' };
    }

    // Try testing via backend driver test endpoint first when authenticated
    const token = localStorage.getItem('spc_auth_token');
    if (token) {
      try {
        const testRes = await fetch('/api/overstay/telegram/test-private-message', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${token}`
          },
          body: JSON.stringify({ chatId: targetChatId })
        });
        const testData = await testRes.json().catch(() => ({}));
        if (testRes.ok && testData.success) {
          updateTelegramSettings({
            chatId: targetChatId,
            enabled: true,
            lastTestStatus: 'success',
            lastTestMessage: testData.simulated
              ? `Sandbox Simulated Dispatch (Msg #${testData.messageId})`
              : `Delivered to Telegram API (Msg #${testData.messageId})`,
            lastSentAt: new Date().toISOString()
          });
          return {
            success: true,
            message: testData.simulated
              ? 'Alert dispatched via high-fidelity Sandbox Simulator! Configure TELEGRAM_BOT_TOKEN for live delivery.'
              : 'Successfully dispatched live private notification to your Telegram chat!'
          };
        }

        // Surface explicit server delivery error instead of silently retrying identically
        if (testRes.status !== 404) {
          const errMsg = testData.error || testData.message || 'Failed to deliver private notification to Telegram.';
          updateTelegramSettings({
            lastTestStatus: 'failed',
            lastTestMessage: errMsg,
          });
          return {
            success: false,
            message: errMsg,
          };
        }
      } catch {}
    }

    let userName = DEFAULT_CURRENT_USER.name;
    try {
      const userRaw = localStorage.getItem('spc_auth_user');
      const parsed = userRaw ? JSON.parse(userRaw) : null;
      if (parsed?.name) userName = parsed.name;
    } catch {}

    const testText =
      `🚗 <b>PARKEASE PRIVATE DRIVER ALERTS ACTIVE</b> 🇰🇭\n` +
      `━━━━━━━━━━━━━━━━━━━━\n` +
      `Hello ${userName}!\n\n` +
      `Your Telegram chat (<code>${targetChatId}</code>) is connected to <b>ParkEase Smart Parking Phnom Penh</b>.\n` +
      `You will receive notifications directly from this bot:\n` +
      `• 🎟️ Booking confirmations & bay reservations\n` +
      `• ⏱️ 15-minute and 5-minute expiry countdown reminders\n` +
      `• ⚠️ Overstay warnings & grace period notices\n` +
      `• 🔄 Extension confirmations & cancellation receipts\n` +
      `━━━━━━━━━━━━━━━━━━━━\n` +
      `<i>Status: Active • ParkEase Alert Stream</i>`;

    const sendRes = await sendTelegramMessage(
      { ...telegramSettings, chatId: targetChatId, enabled: true },
      testText,
      targetChatId
    );

    if (sendRes.success) {
      updateTelegramSettings({
        chatId: targetChatId,
        enabled: true,
        lastTestStatus: 'success',
        lastTestMessage: sendRes.simulated
          ? `Sandbox Simulated Dispatch (Msg #${sendRes.messageId})`
          : `Delivered to Telegram API (Msg #${sendRes.messageId})`,
        lastSentAt: new Date().toISOString()
      });
      return {
        success: true,
        message: sendRes.simulated
          ? 'Alert dispatched via high-fidelity Sandbox Simulator! Configure TELEGRAM_BOT_TOKEN for live delivery.'
          : 'Successfully dispatched live private notification to your Telegram chat!'
      };
    } else {
      updateTelegramSettings({
        lastTestStatus: 'failed',
        lastTestMessage: sendRes.error || 'Failed to deliver test message.'
      });
      return {
        success: false,
        message: sendRes.error || 'Failed to deliver message to Telegram chat ID.'
      };
    }
  };

  const updateSpaceStatus = (
    spaceId: string,
    status: 'available' | 'occupied' | 'reserved',
    plate?: string
  ) => {
    const targetSpace = spaces.find((s) => s.id === spaceId);
    setSpaces((prev) =>
      prev.map((s) => {
        if (s.id === spaceId) {
          return {
            ...s,
            status,
            currentVehiclePlate: status === 'available' ? undefined : (plate || s.currentVehiclePlate),
            occupiedSince: status === 'occupied' ? 'Just now' : undefined
          };
        }
        return s;
      })
    );

    if (targetSpace && targetSpace.status !== status) {
      setLots((prevLots) =>
        prevLots.map((lot) => {
          if (lot.id === targetSpace.lotId) {
            let delta = 0;
            if (targetSpace.status !== 'available' && status === 'available') delta = 1;
            else if (targetSpace.status === 'available' && status !== 'available') delta = -1;
            const newAvail = Math.max(0, Math.min(lot.totalSpaces, lot.availableSpaces + delta));
            return { ...lot, availableSpaces: newAvail };
          }
          return lot;
        })
      );
    }

    // Best-effort sync to backend persistence store
    fetch(`/api/parking/spaces/${encodeURIComponent(spaceId)}/status`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ status, vehiclePlate: plate, fallbackSpace: targetSpace }),
    }).catch(() => {});
  };

  const confirmSpaceSelection = async (lot: ParkingLot, space: ParkingSpace) => {
    const isFreeSpace = Boolean(lot.isFreeParking) || lot.hourlyRate === 0 || Boolean(space.isFree) || space.pricePerHour === 0;
    const selection: SelectedSpaceSelection = {
      lotId: lot.id,
      lotName: lot.name,
      lotNameKh: lot.nameKh,
      address: lot.address,
      addressKh: lot.addressKh,
      spaceId: space.id,
      spaceNumber: space.spaceNumber,
      level: space.level,
      spaceType: space.type,
      isFree: isFreeSpace,
      pricePerHour: isFreeSpace ? 0 : space.pricePerHour,
      lat: lot.lat,
      lng: lot.lng,
      selectedAt: new Date().toISOString(),
    };

    setSelectedLot(lot);
    setSelectedSpace(selection);
    updateSpaceStatus(space.id, 'reserved', 'SELECTED');

    fetch('/api/parking/select-space', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ spaceId: space.id, vehiclePlate: 'SELECTED', fallbackSpace: space }),
    }).catch(() => {});

    // Auto-calculate route to selected parking lot using chosen transport mode
    await calculateAndShowAlternativesForLot(lot, selectedTransportMode, {
      openComparison: false,
      targetTab: null,
    });
  };

  const clearSelectedSpace = () => {
    if (selectedSpace) {
      updateSpaceStatus(selectedSpace.spaceId, 'available');
    }
    setSelectedSpace(null);
  };

  // Create Booking with real-time space availability check, facility capacity check, and multi-duration options
  const createBooking = async (data: {
    lotId: string;
    lotName: string;
    spaceId: string;
    spaceNumber: string;
    level: string;
    vehiclePlate: string;
    vehicleType?: 'Sedan' | 'SUV' | 'Pickup' | 'Van' | 'Motorcycle / EV';
    durationHours?: number;
    durationDays?: number;
    durationAdditionalHours?: number;
    bookingDurationType?: 'hourly' | 'daily' | 'weekly' | 'monthly';
    durationCount?: number;
    rateApplied?: number;
    rateUnit?: 'hourly' | 'daily' | 'weekly' | 'monthly';
    weeklyRate?: number;
    monthlyRate?: number;
    hourlyRate?: number;
    dailyRate?: number;
    paymentMethod: 'khqr' | 'aba_pay' | 'wing' | 'card';
    startTime?: string;
    endTime?: string;
  }): Promise<{ success: boolean; booking?: Booking; error?: string }> => {
    const targetLot = lots.find((l) => l.id === data.lotId) || {
      id: data.lotId,
      name: data.lotName,
      hourlyRate: data.hourlyRate || 1.5,
      dailyRate: data.dailyRate || (data.hourlyRate ? data.hourlyRate * 12 : 15.0),
      weeklyRate: data.weeklyRate,
      monthlyRate: data.monthlyRate,
      totalSpaces: 50,
      availableSpaces: 20
    } as ParkingLot;

    const now = new Date();
    const start = data.startTime ? new Date(data.startTime) : now;

    // Determine booking duration type & count
    const durationType = data.bookingDurationType || (data.durationDays && data.durationDays > 0 ? 'daily' : 'hourly');
    const durationCount = data.durationCount || (durationType === 'daily' ? (data.durationDays || 1) : (data.durationHours || 1));

    // Calculate end date based on duration arithmetic (handles weekly 7-day and monthly calendar-month)
    const end = data.endTime
      ? new Date(data.endTime)
      : calculateDurationEnd(start, durationType, durationCount);

    const isSubscriber = (userSubscription?.status === 'active') || (premierSubscription?.status === 'active');

    // Multi-duration dynamic price calculation
    const pricing = calculateMultiDurationFee(targetLot, durationType, durationCount, isSubscriber);

    // If facility has no configured rate for the selected duration, return clear user-facing error
    if (!pricing.hasConfiguredRate) {
      return {
        success: false,
        error: pricing.rateErrorMessage || `This facility does not offer ${durationType} parking rates.`
      };
    }

    // 1. Real-time availability check for specific space across existing active/upcoming bookings
    const availCheck = checkSpaceAvailability(data.spaceId, start.getTime(), end.getTime(), bookings);
    if (!availCheck.isAvailable) {
      return {
        success: false,
        error: availCheck.message || `Space ${data.spaceNumber} is unavailable during the requested duration.`
      };
    }

    // 2. Real-time capacity check across entire facility
    const capacityCheck = checkLotCapacityAvailability(
      targetLot.id,
      targetLot.totalSpaces || 100,
      start.getTime(),
      end.getTime(),
      bookings
    );
    if (!capacityCheck.isAvailable) {
      return {
        success: false,
        error: capacityCheck.message || 'Facility has reached maximum capacity for this reservation timeframe.'
      };
    }

    const bookingId = `BK-KH-${Date.now().toString().slice(-6)}`;
    const isStartingLater = start.getTime() > now.getTime() + 5 * 60 * 1000;
    const initialStatus: BookingStatus = isStartingLater ? 'upcoming' : 'active';

    const operator = operatorAccounts.find((op) => op.id === targetLot.operatorId || op.assignedLotIds?.includes(targetLot.id)) || operatorAccounts[0];
    const commRate = targetLot.customCommissionRate ?? operator?.commissionRate ?? platformCommissionRate;
    const grossFee = pricing.totalAmount;
    const platformCommission = Math.round(grossFee * commRate * 100) / 100;
    const operatorNet = Math.round((grossFee - platformCommission) * 100) / 100;

    const financials: BookingFinancials = {
      grossFee,
      serviceFee: pricing.serviceFee,
      commissionRate: commRate,
      platformCommission,
      operatorGross: grossFee,
      operatorNet,
      isCommissionEarned: false, // only earned once status becomes 'completed'
      refundAmount: 0,
      retainedAmount: 0,
      refundStatus: 'none',
      payoutStatus: 'unpaid'
    };

    const newBooking: Booking = {
      id: bookingId,
      userId: DEFAULT_CURRENT_USER.id,
      lotId: data.lotId,
      lotName: data.lotName,
      operatorId: operator ? operator.id : targetLot.operatorId,
      spaceId: data.spaceId,
      spaceNumber: data.spaceNumber,
      level: data.level,
      vehiclePlate: data.vehiclePlate,
      vehicleType: data.vehicleType || 'Sedan',
      startTime: start.toISOString(),
      endTime: end.toISOString(),
      bookingDurationType: durationType,
      durationCount,
      rateApplied: pricing.rateApplied,
      rateUnit: pricing.rateUnit,
      durationHours: pricing.totalHours,
      durationDays: pricing.days,
      durationAdditionalHours: pricing.hours,
      hourlyRate: targetLot.hourlyRate,
      dailyRate: targetLot.dailyRate,
      weeklyRate: targetLot.weeklyRate,
      monthlyRate: targetLot.monthlyRate,
      additionalHoursRate: targetLot.hourlyRate,
      serviceFee: pricing.serviceFee,
      totalAmount: pricing.totalAmount,
      currency: 'USD',
      status: initialStatus,
      paymentStatus: 'paid',
      paymentMethod: data.paymentMethod,
      qrCodeData: `SPC|GATE|${data.lotId}|${data.spaceNumber}|${bookingId}|VAL-ACTIVE`,
      isSubscriberBooking: isSubscriber,
      originalSubtotal: pricing.originalSubtotal,
      discountPercent: pricing.discountPercent,
      discountAmount: pricing.discountAmount,
      isPriorityBooking: Boolean(targetLot.supportsEarlyAccess && isSubscriber),
      earlyAccessMinutes: targetLot.supportsEarlyAccess ? (targetLot.earlyAccessMinutes || 15) : undefined,
      createdAt: now.toISOString(),
      gateCheckInTime: !isStartingLater ? now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : undefined,
      financials,
      reminders: {
        confirmationSent: true,
        upcomingReminderMinutesBefore: 30,
        upcomingSent: !isStartingLater,
        expiryWarningMinutesBefore: 15,
        expiryWarningSent: false,
        expiredSent: false
      }
    };

    setBookings((prev) => [newBooking, ...prev]);

    // Reserve space
    updateSpaceStatus(data.spaceId, 'reserved', data.vehiclePlate);

    // Add activity log
    const newActivity: RecentActivity = {
      id: `act-${Date.now()}`,
      timestamp: now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      vehiclePlate: data.vehiclePlate,
      action: 'Reserved',
      spaceNumber: data.spaceNumber,
      lotName: data.lotName,
      fee: pricing.totalAmount,
      statusVariant: 'warning'
    };
    setRecentActivities((prev) => [newActivity, ...prev]);

    // Persist session to server backend first so we avoid duplicate Telegram dispatches
    let backendDispatchedTelegram = false;
    try {
      const token = localStorage.getItem('spc_auth_token');
      const backendRes = await fetch('/api/driver/bookings/create', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: JSON.stringify({
          clientBookingId: newBooking.id,
          lotId: targetLot.id || selectedLot?.id || data.lotName,
          lotName: data.lotName,
          spaceId: data.spaceId,
          spaceNumber: data.spaceNumber,
          vehiclePlate: data.vehiclePlate.trim().toUpperCase(),
          startTime: start.toISOString(),
          endTime: end.toISOString(),
          bookingDurationType: durationType,
          durationCount,
          durationHours: pricing.totalHours,
          durationDays: pricing.days,
          rateApplied: pricing.rateApplied,
          rateUnit: pricing.rateUnit,
          totalUsd: pricing.totalAmount,
          operatorId: selectedLot?.operatorId || targetLot.operatorId || 'op-aeon',
          telegramChatId: telegramSettings.chatId,
          isPriorityBooking: Boolean(targetLot.supportsEarlyAccess && isSubscriber),
          isSubscriberBooking: isSubscriber,
          originalSubtotal: pricing.originalSubtotal,
          discountAmount: pricing.discountAmount,
          discountPercent: pricing.discountPercent,
        }),
      });

      if (!backendRes.ok) {
        const errorData = await backendRes.json().catch(() => ({}));
        if (backendRes.status === 409 || backendRes.status === 400) {
          // Revert local optimistic booking if backend detects conflict
          setBookings((prev) => prev.filter((b) => b.id !== bookingId));
          updateSpaceStatus(data.spaceId, 'available');
          return {
            success: false,
            error: errorData.error || 'Booking could not be confirmed due to a scheduling conflict.'
          };
        }
      } else {
        const backendData = await backendRes.json().catch(() => ({}));
        backendDispatchedTelegram = Boolean(backendData?.telegramDispatched);
      }
    } catch (err) {
      console.warn('Backend booking sync warning:', err);
    }

    // Send confirmation notifications
    const confirmAlert: NotificationAlert = {
      id: `notif-conf-${newBooking.id}`,
      bookingId: newBooking.id,
      title: 'Booking Confirmed!',
      message: `Reservation ${newBooking.id} confirmed at ${data.lotName} (Bay ${data.spaceNumber}) for ${getDurationLabel(durationType, durationCount, pricing.totalHours)}. $${pricing.totalAmount.toFixed(2)} paid.${pricing.discountAmount > 0 ? ` (Includes $${pricing.discountAmount.toFixed(2)} Premium Discount)` : ''}`,
      type: 'confirmation',
      timestamp: now.toISOString(),
      read: false,
      channel: (backendDispatchedTelegram || (telegramSettings.enabled && telegramSettings.chatId)) ? 'both' : 'in_app'
    };
    setNotifications((prev) => [confirmAlert, ...prev]);

    if (!backendDispatchedTelegram && telegramSettings.enabled && telegramSettings.chatId) {
      const tgMsg = formatBookingConfirmationMessage({
        id: newBooking.id,
        lotName: data.lotName,
        spaceNumber: data.spaceNumber,
        level: data.level,
        vehiclePlate: data.vehiclePlate,
        startTime: start.toISOString(),
        endTime: end.toISOString(),
        durationHours: pricing.totalHours,
        durationDays: pricing.days,
        durationAdditionalHours: pricing.hours,
        durationType,
        durationCount,
        durationDisplayEn: getDurationLabel(durationType, durationCount, pricing.totalHours),
        totalAmount: pricing.totalAmount,
        currency: 'USD'
      });
      sendTelegramMessage(telegramSettings, tgMsg).catch(console.error);
    }

    return { success: true, booking: newBooking };
  };

  // Calculate refund rules under policy
  const calculateCancellationRefund = (bookingId: string) => {
    const booking = bookings.find((b) => b.id === bookingId);
    if (!booking) {
      return {
        isPermitted: false,
        policyExplanation: 'Booking not found.',
        refundAmount: 0,
        cancellationFee: 0,
        refundPercent: 0,
        cancellationFeePercent: 0,
        hoursUntilStart: 0,
        canRefund: false
      };
    }

    if (booking.status === 'cancelled' || booking.status === 'completed' || booking.status === 'expired') {
      return {
        isPermitted: false,
        policyExplanation: `This booking is already ${booking.status}.`,
        refundAmount: 0,
        cancellationFee: 0,
        refundPercent: 0,
        cancellationFeePercent: 0,
        hoursUntilStart: 0,
        canRefund: false
      };
    }

    const lot = lots.find((l) => l.id === booking.lotId);
    const policy: CancellationPolicy = lot?.cancellationPolicy || {
      freeCancellationDeadlineMinutes: 60,
      cancellationFeePercent: 40,
      refundPercent: 60,
      allowCancellationAfterStart: true,
      refundMethod: 'original_payment'
    };

    const now = Date.now();
    const startMs = new Date(booking.startTime).getTime();
    const minutesUntilStart = (startMs - now) / (60 * 1000);
    const hoursUntilStart = Math.max(0, minutesUntilStart / 60);

    const refundPercent = policy.refundPercent || 60;
    const feePercent = policy.cancellationFeePercent || (100 - refundPercent);
    const refundAmount = Number(((booking.totalAmount * refundPercent) / 100).toFixed(2));
    const cancellationFee = Number(((booking.totalAmount * feePercent) / 100).toFixed(2));

    // If already started and policy forbids
    if (minutesUntilStart < 0 && !policy.allowCancellationAfterStart) {
      return {
        isPermitted: true,
        policyExplanation: 'Booking is already active. You may cancel your bay hold, but parking fee is non-refundable per facility rules.',
        refundAmount: 0,
        cancellationFee: booking.totalAmount,
        refundPercent: 0,
        cancellationFeePercent: 100,
        hoursUntilStart: 0,
        canRefund: false
      };
    }

    // Active session cancellation with 60% refund
    if (minutesUntilStart < 0 && policy.allowCancellationAfterStart) {
      return {
        isPermitted: true,
        policyExplanation: `Active parking cancellation: ${refundPercent}% refund ($${refundAmount.toFixed(2)}) is returned to original payment. A ${feePercent}% early-exit charge ($${cancellationFee.toFixed(2)}) applies.`,
        refundAmount,
        cancellationFee,
        refundPercent,
        cancellationFeePercent: feePercent,
        hoursUntilStart: 0,
        canRefund: refundAmount > 0
      };
    }

    // Standard cancellation (60% refund to user)
    return {
      isPermitted: true,
      policyExplanation: `Parkir ${refundPercent}% Refund Policy: ${refundPercent}% of total amount ($${refundAmount.toFixed(2)}) will be refunded to your original payment method (${booking.paymentMethod.replace('_', ' ').toUpperCase()}). A ${feePercent}% processing & reservation holding fee ($${cancellationFee.toFixed(2)}) applies.`,
      refundAmount,
      cancellationFee,
      refundPercent,
      cancellationFeePercent: feePercent,
      hoursUntilStart: Number(hoursUntilStart.toFixed(1)),
      canRefund: refundAmount > 0
    };
  };

  // Robust cancellation implementation (idempotent, releases capacity, cancels reminders, sends telegram)
  const cancelBooking = async (bookingId: string, reason: string = 'Driver requested cancellation') => {
    const booking = bookings.find((b) => b.id === bookingId);
    if (!booking) {
      return { success: false, refundAmount: 0, cancellationFee: 0, message: 'Booking does not exist.' };
    }

    if (booking.status === 'cancelled') {
      return {
        success: false,
        refundAmount: booking.refundAmount || 0,
        cancellationFee: booking.cancellationFee || 0,
        message: 'This booking has already been cancelled. Duplicate request rejected.'
      };
    }

    const refundCalc = calculateCancellationRefund(bookingId);
    if (!refundCalc.isPermitted) {
      return {
        success: false,
        refundAmount: 0,
        cancellationFee: 0,
        message: refundCalc.policyExplanation
      };
    }

    const now = new Date();

    // 1. Update Booking state atomically
    setBookings((prev) =>
      prev.map((b) => {
        if (b.id === bookingId) {
          return {
            ...b,
            status: 'cancelled',
            paymentStatus: refundCalc.refundAmount > 0 ? 'refunded' : 'paid',
            cancellationTime: now.toISOString(),
            cancellationReason: reason,
            cancellationFee: refundCalc.cancellationFee,
            refundAmount: refundCalc.refundAmount,
            refundStatus: refundCalc.refundAmount > 0 ? 'completed' : 'none',
            // Cancel reminders
            reminders: {
              confirmationSent: true,
              upcomingReminderMinutesBefore: 0,
              upcomingSent: true,
              expiryWarningMinutesBefore: 0,
              expiryWarningSent: true,
              expiredSent: true
            }
          };
        }
        return b;
      })
    );

    // 2. Release reserved parking space to available capacity
    updateSpaceStatus(booking.spaceId, 'available');

    // 3. Add to activity stream
    const cancelActivity: RecentActivity = {
      id: `act-${Date.now()}`,
      timestamp: now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      vehiclePlate: booking.vehiclePlate,
      action: 'Left',
      spaceNumber: booking.spaceNumber,
      lotName: booking.lotName,
      fee: refundCalc.cancellationFee,
      statusVariant: 'error'
    };
    setRecentActivities((prev) => [cancelActivity, ...prev]);

    // 4. Persist cancellation to backend first so we avoid duplicate Telegram dispatches
    let backendDispatchedTelegram = false;
    try {
      const token = localStorage.getItem('spc_auth_token');
      const cancelRes = await fetch('/api/driver/bookings/cancel', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: JSON.stringify({ bookingId }),
      });
      if (cancelRes.ok) {
        const cancelData = await cancelRes.json().catch(() => ({}));
        backendDispatchedTelegram = Boolean(cancelData?.telegramDispatched);
      }
    } catch (err) {
      console.warn('Backend cancel sync warning:', err);
    }

    // 5. Create in-app notification
    const refundNote = refundCalc.refundAmount > 0
      ? ` Refund of $${refundCalc.refundAmount.toFixed(2)} processed.`
      : '';
    const cancelAlert: NotificationAlert = {
      id: `notif-canc-${booking.id}`,
      bookingId: booking.id,
      title: 'Booking Cancelled',
      message: `Reservation ${booking.id} at ${booking.lotName} has been cancelled.${refundNote} Space ${booking.spaceNumber} released.`,
      type: 'cancellation',
      timestamp: now.toISOString(),
      read: false,
      channel: (backendDispatchedTelegram || (telegramSettings.enabled && telegramSettings.chatId)) ? 'both' : 'in_app'
    };
    setNotifications((prev) => [cancelAlert, ...prev]);

    // 6. Send Telegram confirmation fallback if backend did not dispatch it
    if (!backendDispatchedTelegram && telegramSettings.enabled && telegramSettings.chatId) {
      const tgMsg = formatCancellationMessage({
        id: booking.id,
        lotName: booking.lotName,
        spaceNumber: booking.spaceNumber,
        cancellationReason: reason,
        refundAmount: refundCalc.refundAmount,
        cancellationFee: refundCalc.cancellationFee,
        currency: booking.currency
      });
      sendTelegramMessage(telegramSettings, tgMsg).catch(console.error);
    }

    return {
      success: true,
      refundAmount: refundCalc.refundAmount,
      cancellationFee: refundCalc.cancellationFee,
      message: `Reservation successfully cancelled.${refundNote}`
    };
  };

  // Extend active or upcoming booking with multi-duration support, real-time conflict check, and capacity check
  const extendBooking = async (
    bookingId: string,
    extension:
      | number
      | {
          days?: number;
          hours?: number;
          durationType?: 'hourly' | 'daily' | 'weekly' | 'monthly';
          count?: number;
          paymentMethod?: 'khqr' | 'aba_pay' | 'wing' | 'card';
        }
  ) => {
    const booking = bookings.find((b) => b.id === bookingId);
    if (!booking) {
      return { success: false, additionalCost: 0, newEndTime: '', message: 'Booking record was not found.' };
    }

    if (booking.status !== 'active' && booking.status !== 'upcoming') {
      return {
        success: false,
        additionalCost: 0,
        newEndTime: '',
        message: 'Only active or upcoming parking sessions can be extended.'
      };
    }

    const currentEnd = new Date(booking.endTime);
    let durationType: 'hourly' | 'daily' | 'weekly' | 'monthly' = 'hourly';
    let durationCount = 1;
    let addedDays = 0;
    let addedHours = 0;

    if (typeof extension === 'number') {
      durationType = 'hourly';
      durationCount = Math.max(1, extension);
      addedHours = durationCount;
    } else if (extension.durationType) {
      durationType = extension.durationType;
      durationCount = Math.max(1, extension.count || 1);
      if (durationType === 'hourly') addedHours = durationCount;
      else if (durationType === 'daily') addedDays = durationCount;
      else if (durationType === 'weekly') addedDays = durationCount * 7;
      else if (durationType === 'monthly') addedDays = durationCount * 30;
    } else {
      addedDays = Math.max(0, extension.days || 0);
      addedHours = Math.max(0, extension.hours || 0);
      if (addedDays > 0 && addedHours === 0) {
        durationType = 'daily';
        durationCount = addedDays;
      } else {
        durationType = 'hourly';
        durationCount = Math.max(1, addedDays * 24 + addedHours);
      }
    }

    // Compute new end time using calendar arithmetic (preserves month-end clamping and 7-day weeks)
    const newEnd = calculateDurationEnd(currentEnd, durationType, durationCount);
    const totalAddedHours = Math.max(1, Math.round((newEnd.getTime() - currentEnd.getTime()) / (3600 * 1000)));

    // 1. Availability validation: verify space is free between currentEnd and newEnd
    const availCheck = checkSpaceAvailability(
      booking.spaceId,
      currentEnd.getTime(),
      newEnd.getTime(),
      bookings,
      booking.id
    );

    if (!availCheck.isAvailable) {
      return {
        success: false,
        additionalCost: 0,
        newEndTime: '',
        message: availCheck.message || `Space ${booking.spaceNumber} has an upcoming reservation during this period. Extension cannot be confirmed.`
      };
    }

    // 2. Capacity validation: verify facility capacity is not exceeded
    const targetLot = lots.find((l) => l.id === booking.lotId) || {
      id: booking.lotId,
      name: booking.lotName,
      hourlyRate: booking.hourlyRate,
      dailyRate: booking.dailyRate || booking.hourlyRate * 12,
      weeklyRate: booking.weeklyRate,
      monthlyRate: booking.monthlyRate,
      totalSpaces: 100,
      availableSpaces: 20
    } as ParkingLot;

    const capacityCheck = checkLotCapacityAvailability(
      targetLot.id,
      targetLot.totalSpaces || 100,
      currentEnd.getTime(),
      newEnd.getTime(),
      bookings,
      booking.id
    );

    if (!capacityCheck.isAvailable) {
      return {
        success: false,
        additionalCost: 0,
        newEndTime: '',
        message: capacityCheck.message || 'Facility has reached capacity for this extension period.'
      };
    }

    // 3. Pricing calculation based on lot rates
    const isSubscriber = (userSubscription?.status === 'active') || (premierSubscription?.status === 'active');
    const pricing = calculateMultiDurationFee(targetLot, durationType, durationCount, isSubscriber);

    if (!pricing.hasConfiguredRate) {
      return {
        success: false,
        additionalCost: 0,
        newEndTime: '',
        message: pricing.rateErrorMessage || `This facility does not offer ${durationType} extension rates.`
      };
    }

    const additionalCost = pricing.totalAmount;

    setBookings((prev) =>
      prev.map((b) => {
        if (b.id === bookingId) {
          return {
            ...b,
            endTime: newEnd.toISOString(),
            originalEndTime: b.originalEndTime || b.endTime,
            extendedCount: (b.extendedCount || 0) + 1,
            durationHours: b.durationHours + totalAddedHours,
            durationDays: (b.durationDays || 0) + addedDays,
            durationAdditionalHours: (b.durationAdditionalHours || 0) + addedHours,
            totalAmount: Math.round((b.totalAmount + additionalCost) * 100) / 100,
            extensionDays: (b.extensionDays || 0) + addedDays,
            extensionHours: (b.extensionHours || 0) + addedHours,
            extensionFee: Math.round(((b.extensionFee || 0) + additionalCost) * 100) / 100,
            lastExtendedAt: new Date().toISOString(),
            reminders: {
              ...(b.reminders || {
                confirmationSent: true,
                upcomingReminderMinutesBefore: 30,
                upcomingSent: true,
                expiryWarningMinutesBefore: 15,
                expiryWarningSent: false,
                expiredSent: false
              }),
              expiryWarningSent: false,
              expiredSent: false
            }
          };
        }
        return b;
      })
    );

    // Persist extension to backend first so conflicts revert before alerting & avoid duplicate Telegram dispatches
    let backendDispatchedTelegram = false;
    try {
      const token = localStorage.getItem('spc_auth_token');
      const backendRes = await fetch('/api/driver/bookings/extend', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: JSON.stringify({
          bookingId,
          additionalMinutes: Math.round((newEnd.getTime() - currentEnd.getTime()) / (60 * 1000)),
          additionalCost,
          durationType,
          durationCount,
          newEndTime: newEnd.toISOString()
        }),
      });

      if (!backendRes.ok) {
        const errorData = await backendRes.json().catch(() => ({}));
        if (backendRes.status === 409 || backendRes.status === 400) {
          // Revert extension if conflict detected on backend
          setBookings((prev) =>
            prev.map((b) => (b.id === bookingId ? booking : b))
          );
          return {
            success: false,
            additionalCost: 0,
            newEndTime: booking.endTime,
            message: errorData.error || 'Extension conflict detected on backend server.'
          };
        }
      } else {
        const backendData = await backendRes.json().catch(() => ({}));
        backendDispatchedTelegram = Boolean(backendData?.telegramDispatched);
      }
    } catch (err) {
      console.warn('Backend extend sync warning:', err);
    }

    const extDurationLabel = getDurationLabel(durationType, durationCount, totalAddedHours);
    const extAlertText = `Extended ${booking.lotName} (Bay ${booking.spaceNumber}) by +${extDurationLabel} until ${newEnd.toLocaleString('en-US', { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' })}.`;

    const extAlert: NotificationAlert = {
      id: `notif-ext-${booking.id}-${Date.now()}`,
      bookingId: booking.id,
      title: 'Parking Extended Successfully',
      message: extAlertText,
      type: 'extension',
      timestamp: new Date().toISOString(),
      read: false,
      channel: (backendDispatchedTelegram || (telegramSettings.enabled && telegramSettings.chatId)) ? 'both' : 'in_app'
    };
    setNotifications((prev) => [extAlert, ...prev]);

    if (!backendDispatchedTelegram && telegramSettings.enabled && telegramSettings.chatId) {
      const tgMsg = formatExtensionMessage({
        id: booking.id,
        lotName: booking.lotName,
        spaceNumber: booking.spaceNumber,
        newEndTime: newEnd.toISOString(),
        addedHours: totalAddedHours,
        addedDays,
        addedAdditionalHours: addedHours,
        addedDurationDisplayEn: extDurationLabel,
        additionalCost,
        currency: booking.currency
      });
      sendTelegramMessage(telegramSettings, tgMsg).catch(console.error);
    }

    return {
      success: true,
      additionalCost,
      newEndTime: newEnd.toISOString(),
      message: `Parking session extended successfully until ${newEnd.toLocaleString('en-US', { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' })}.`
    };
  };

  const checkInBooking = (bookingId: string, method: 'alpr_barrier' | 'manual_attendant' | 'qr_scanner' = 'manual_attendant') => {
    const booking = bookings.find((b) => b.id === bookingId);
    if (!booking) return;

    const now = new Date();
    setBookings((prev) =>
      prev.map((b) => {
        if (b.id === bookingId) {
          return {
            ...b,
            status: 'active',
            checkInStatus: 'checked_in',
            checkInMethod: method,
            gateCheckInTime: now.toISOString()
          };
        }
        return b;
      })
    );

    // Update space to occupied with vehicle plate
    updateSpaceStatus(booking.spaceId, 'occupied', booking.vehiclePlate);

    const newActivity: RecentActivity = {
      id: `act-${Date.now()}`,
      timestamp: now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      vehiclePlate: booking.vehiclePlate,
      action: 'Parked',
      spaceNumber: booking.spaceNumber,
      lotName: booking.lotName,
      fee: booking.totalAmount,
      statusVariant: 'success'
    };
    setRecentActivities((prev) => [newActivity, ...prev]);
  };

  const checkoutBooking = (bookingId: string) => {
    const booking = bookings.find((b) => b.id === bookingId);
    if (!booking) return;

    const now = new Date();
    const targetLot = lots.find((l) => l.id === booking.lotId);
    const opId = booking.operatorId || targetLot?.operatorId || 'op-aeon';
    const operator = operatorAccounts.find((op) => op.id === opId);
    // Respect operator pricing terms: if subscription_only, no booking commission is charged
    let commRate = targetLot?.customCommissionRate ?? operator?.commissionRate ?? platformCommissionRate;
    if (operator?.pricingModel === 'subscription_only') {
      commRate = 0;
    }
    const grossFee = booking.totalAmount;
    const platformCommission = Math.round(grossFee * commRate * 100) / 100;
    const operatorNet = Math.round((grossFee - platformCommission) * 100) / 100;

    const updatedFinancials: BookingFinancials = {
      grossFee,
      serviceFee: booking.serviceFee || 0.20,
      commissionRate: commRate,
      platformCommission,
      operatorGross: grossFee,
      operatorNet,
      isCommissionEarned: true,
      refundAmount: 0,
      retainedAmount: 0,
      refundStatus: 'none',
      payoutStatus: 'unpaid',
      earnedAt: now.toISOString()
    };

    setBookings((prev) =>
      prev.map((b) =>
        b.id === bookingId
          ? {
              ...b,
              status: 'completed',
              checkInStatus: 'checked_out',
              gateCheckOutTime: now.toISOString(),
              financials: updatedFinancials
            }
          : b
      )
    );

    updateSpaceStatus(booking.spaceId, 'available');

    // Credit operator's ledger
    setOperatorAccounts((prev) =>
      prev.map((op) => {
        if (op.id === opId) {
          return {
            ...op,
            payoutBalance: Math.round((op.payoutBalance + operatorNet) * 100) / 100,
            lifetimeEarnings: Math.round((op.lifetimeEarnings + grossFee) * 100) / 100,
            lifetimeCommissionPaid: Math.round((op.lifetimeCommissionPaid + platformCommission) * 100) / 100
          };
        }
        return op;
      })
    );

    const newActivity: RecentActivity = {
      id: `act-${Date.now()}`,
      timestamp: now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      vehiclePlate: booking.vehiclePlate,
      action: 'Left',
      spaceNumber: booking.spaceNumber,
      lotName: booking.lotName,
      fee: booking.totalAmount,
      statusVariant: 'info'
    };
    setRecentActivities((prev) => [newActivity, ...prev]);
  };

  // =========================================================================
  // MARKETPLACE & REVENUE MANAGEMENT FUNCTIONS
  // =========================================================================

  const updateOperatorCommissionRate = (operatorId: string, newRate: number) => {
    const clamped = Math.max(0, Math.min(0.20, newRate)); // Clamp between 0% and 20%
    setOperatorAccounts((prev) =>
      prev.map((op) => (op.id === operatorId ? { ...op, commissionRate: clamped } : op))
    );
    setLots((prev) =>
      prev.map((lot) => (lot.operatorId === operatorId ? { ...lot, customCommissionRate: clamped } : lot))
    );
    sendCustomAlert(
      'Contract Commission Updated',
      `Commission rate for operator ${operatorId} updated to ${(clamped * 100).toFixed(1)}%.`,
      'system'
    );
  };

  const updateOperatorPlan = (operatorId: string, planId: OperatorPlanType) => {
    setOperatorAccounts((prev) =>
      prev.map((op) => {
        if (op.id === operatorId) {
          return {
            ...op,
            subscriptionPlan: planId,
            subscriptionStatus: planId === 'free' ? 'none' : 'active',
            subscriptionRenewalDate: planId === 'free' ? undefined : new Date(Date.now() + 30 * 86400000).toISOString().slice(0, 10)
          };
        }
        return op;
      })
    );
    sendCustomAlert(
      'Operator Tier Updated',
      `Facility operator plan updated to ${planId.toUpperCase()} tier.`,
      'system'
    );
  };

  const updateOperatorPlanPricing = (planId: OperatorPlanType, newPrice: number) => {
    setOperatorPlans((prev) =>
      prev.map((p) => (p.id === planId ? { ...p, monthlyPrice: Math.max(0, newPrice) } : p))
    );
  };

  const requestOperatorPayout = async (params: {
    operatorId: string;
    amount: number;
    payoutMethod: 'bakong_khqr' | 'aba_pay' | 'bank_transfer';
    accountReference: string;
    notes?: string;
  }): Promise<{ success: boolean; payout?: OperatorPayoutRecord; error?: string }> => {
    const operator = operatorAccounts.find((op) => op.id === params.operatorId);
    if (!operator) {
      return { success: false, error: 'Operator account not found.' };
    }
    if (params.amount <= 0) {
      return { success: false, error: 'Payout amount must be greater than $0.' };
    }
    if (params.amount > operator.payoutBalance) {
      return {
        success: false,
        error: `Requested amount ($${params.amount.toFixed(2)}) exceeds unpaid balance ($${operator.payoutBalance.toFixed(2)}).`
      };
    }

    const payoutId = `PO-${Date.now().toString().slice(-6)}`;
    const newPayout: OperatorPayoutRecord = {
      id: payoutId,
      operatorId: operator.id,
      operatorName: operator.name,
      amount: params.amount,
      currency: 'USD',
      status: 'pending',
      bookingIds: [],
      payoutMethod: params.payoutMethod,
      accountReference: params.accountReference,
      requestedAt: new Date().toISOString(),
      notes: params.notes || 'Routine operator payout request'
    };

    setOperatorAccounts((prev) =>
      prev.map((op) =>
        op.id === params.operatorId
          ? { ...op, payoutBalance: Math.max(0, Math.round((op.payoutBalance - params.amount) * 100) / 100) }
          : op
      )
    );

    setOperatorPayouts((prev) => [newPayout, ...prev]);

    sendCustomAlert(
      'Payout Request Submitted',
      `Payout request ${payoutId} for $${params.amount.toFixed(2)} via ${params.payoutMethod.toUpperCase()} submitted for admin review.`,
      'system'
    );

    return { success: true, payout: newPayout };
  };

  const approveOperatorPayout = (payoutId: string, transactionRef?: string) => {
    const ref = transactionRef || `TX-KH-${Math.floor(100000 + Math.random() * 900000)}`;
    setOperatorPayouts((prev) =>
      prev.map((p) =>
        p.id === payoutId
          ? {
              ...p,
              status: 'completed',
              processedAt: new Date().toISOString(),
              transactionRef: ref
            }
          : p
      )
    );
    sendCustomAlert(
      'Payout Settled',
      `Operator payout ${payoutId} approved and settled with transaction reference ${ref}.`,
      'system'
    );
  };

  const rejectOperatorPayout = (payoutId: string, reason?: string) => {
    const payout = operatorPayouts.find((p) => p.id === payoutId);
    if (!payout) return;

    setOperatorAccounts((prev) =>
      prev.map((op) =>
        op.id === payout.operatorId
          ? { ...op, payoutBalance: Math.round((op.payoutBalance + payout.amount) * 100) / 100 }
          : op
      )
    );

    setOperatorPayouts((prev) =>
      prev.map((p) => (p.id === payoutId ? { ...p, status: 'rejected', notes: reason || p.notes } : p))
    );
  };

  const toggleLotPromotion = async (lotId: string, monthlyFee: number = 15): Promise<{ success: boolean; isPromoted: boolean; error?: string }> => {
    const targetLot = lots.find((l) => l.id === lotId);
    if (!targetLot) return { success: false, isPromoted: false, error: 'Lot not found.' };

    const newPromotedState = !targetLot.isPromoted;

    setLots((prev) =>
      prev.map((l) => (l.id === lotId ? { ...l, isPromoted: newPromotedState } : l))
    );

    if (newPromotedState) {
      const promoId = `prm-${lotId}-${Date.now().toString().slice(-4)}`;
      const operator = operatorAccounts.find((op) => op.id === targetLot.operatorId || op.assignedLotIds?.includes(lotId));
      const newPromo: PromotedListing = {
        id: promoId,
        lotId,
        lotName: targetLot.name,
        operatorId: operator ? operator.id : targetLot.operatorId,
        operatorName: operator ? operator.name : 'Independent Operator',
        monthlyFee,
        startDate: new Date().toISOString(),
        endDate: new Date(Date.now() + 30 * 86400000).toISOString(),
        status: 'active',
        approvedBy: 'Auto-Approved (Active Operator)',
        createdAt: new Date().toISOString()
      };
      setPromotedListings((prev) => [newPromo, ...prev]);

      sendCustomAlert(
        '⭐ Listing Promoted!',
        `${targetLot.name} is now a Featured / Promoted listing for 30 days! It will appear with top priority in search and driver map view.`,
        'system'
      );
    } else {
      setPromotedListings((prev) =>
        prev.map((p) => (p.lotId === lotId && p.status === 'active' ? { ...p, status: 'expired' } : p))
      );
    }

    return { success: true, isPromoted: newPromotedState };
  };

  const approveOperatorAccount = (operatorId: string) => {
    setOperatorAccounts((prev) =>
      prev.map((op) => (op.id === operatorId ? { ...op, status: 'verified' } : op))
    );
    sendCustomAlert(
      'Operator Approved',
      `Operator ${operatorId} has been verified and authorized for facility listings.`,
      'system'
    );
  };

  const suspendOperatorAccount = (operatorId: string) => {
    setOperatorAccounts((prev) =>
      prev.map((op) => (op.id === operatorId ? { ...op, status: 'suspended' } : op))
    );
    setLots((prev) =>
      prev.map((lot) =>
        lot.operatorId === operatorId ? { ...lot, verificationStatus: 'suspended' } : lot
      )
    );
    sendCustomAlert(
      'Operator Suspended',
      `Operator ${operatorId} and associated lots have been suspended pending review.`,
      'system'
    );
  };

  const reactivateOperatorAccount = (operatorId: string) => {
    setOperatorAccounts((prev) =>
      prev.map((op) => (op.id === operatorId ? { ...op, status: 'verified' } : op))
    );
    setLots((prev) =>
      prev.map((lot) =>
        lot.operatorId === operatorId ? { ...lot, verificationStatus: 'verified' } : lot
      )
    );
    sendCustomAlert(
      'Operator Restored',
      `Operator ${operatorId} has been restored to active verified status.`,
      'system'
    );
  };

  const updateOperatorAgreement = (
    operatorId: string,
    updates: {
      commissionRate?: number;
      pricingModel?: OperatorAccount['pricingModel'];
      notes?: string;
      agreementRef?: string;
    }
  ) => {
    setOperatorAccounts((prev) =>
      prev.map((op) => {
        if (op.id === operatorId) {
          const newRate = updates.commissionRate !== undefined
            ? Math.max(0, Math.min(0.20, updates.commissionRate))
            : op.commissionRate;
          return {
            ...op,
            commissionRate: newRate,
            pricingModel: updates.pricingModel || op.pricingModel,
            agreementNotes: updates.notes !== undefined ? updates.notes : op.agreementNotes,
            agreementRef: updates.agreementRef !== undefined ? updates.agreementRef : op.agreementRef,
            agreementSignedAt: updates.agreementRef && !op.agreementSignedAt ? new Date().toISOString() : op.agreementSignedAt
          };
        }
        return op;
      })
    );
    if (updates.commissionRate !== undefined) {
      setLots((prev) =>
        prev.map((lot) =>
          lot.operatorId === operatorId ? { ...lot, customCommissionRate: updates.commissionRate } : lot
        )
      );
    }
    sendCustomAlert(
      'Commercial Agreement Updated',
      `Commercial agreement terms for ${operatorId} updated successfully.`,
      'system'
    );
  };

  const approvePromotedListing = (promoId: string) => {
    const promo = promotedListings.find((p) => p.id === promoId);
    if (!promo) return;
    setPromotedListings((prev) =>
      prev.map((p) =>
        p.id === promoId
          ? {
              ...p,
              status: 'active',
              approvedBy: 'Admin (Smart Parking HQ)',
              startDate: new Date().toISOString(),
              endDate: new Date(Date.now() + 30 * 86400000).toISOString()
            }
          : p
      )
    );
    setLots((prev) =>
      prev.map((lot) => (lot.id === promo.lotId ? { ...lot, isPromoted: true } : lot))
    );
    sendCustomAlert(
      'Promoted Listing Approved',
      `Featured promotion for ${promo.lotName} has been approved and activated.`,
      'system'
    );
  };

  const rejectPromotedListing = (promoId: string, reason?: string) => {
    const promo = promotedListings.find((p) => p.id === promoId);
    if (!promo) return;
    setPromotedListings((prev) =>
      prev.map((p) =>
        p.id === promoId
          ? {
              ...p,
              status: 'rejected',
              rejectionReason: reason || 'Promotion did not meet administrative standards.'
            }
          : p
      )
    );
    setLots((prev) =>
      prev.map((lot) => (lot.id === promo.lotId ? { ...lot, isPromoted: false } : lot))
    );
  };

  const simulateAITrigger = (
    cameraId: string,
    spaceNumber: string,
    status: 'available' | 'occupied',
    plate?: string
  ) => {
    setCameras((prevCams) =>
      prevCams.map((cam) => {
        if (cam.id === cameraId) {
          return {
            ...cam,
            zones: cam.zones.map((z) => {
              if (z.spaceNumber === spaceNumber) {
                return {
                  ...z,
                  status,
                  plateDetected: plate || (status === 'occupied' ? '2AX-1234 PP' : undefined),
                  lastUpdated: new Date().toLocaleTimeString()
                };
              }
              return z;
            })
          };
        }
        return cam;
      })
    );

    const targetSpace = spaces.find((s) => s.spaceNumber === spaceNumber);
    if (targetSpace) {
      updateSpaceStatus(targetSpace.id, status, plate);
    }
  };

  const saveCameraZones = (cameraId: string, zones: AIZone[]) => {
    setCameras((prev) =>
      prev.map((cam) => (cam.id === cameraId ? { ...cam, zones } : cam))
    );
  };

  const addLot = (lotData: Omit<ParkingLot, 'id'>) => {
    const newId = `lot-${Date.now()}`;
    const newLot: ParkingLot = { ...lotData, id: newId };
    setLots((prev) => [newLot, ...prev]);
  };

  const updateLot = (id: string, updates: Partial<ParkingLot>) => {
    setLots((prev) =>
      prev.map((lot) => (lot.id === id ? { ...lot, ...updates } : lot))
    );
  };

  const deleteLot = (id: string) => {
    setLots((prev) => prev.filter((lot) => lot.id !== id));
  };

  const importRawLocations = useCallback((incomingLocations: RawParkingLocation[]) => {
    const { updatedLots, stats } = mergeParkingLocations(lots, incomingLocations);
    setLots(updatedLots);

    if (selectedLot) {
      const refreshed = updatedLots.find((l) => l.id === selectedLot.id);
      if (refreshed) {
        setSelectedLot(refreshed);
      }
    }

    return stats;
  }, [lots, selectedLot]);

  const importDatasetCsv = useCallback((csvText: string) => {
    const parsed = parseParkingLocationCsv(csvText);
    if (parsed.length === 0) {
      return {
        added: 0,
        updated: 0,
        untouched: lots.length,
        details: ['No valid parking location lines found in input. Format: Parking Location,Latitude,Longitude']
      };
    }
    return importRawLocations(parsed);
  }, [importRawLocations, lots.length]);

  const resetToDefaultDataset = useCallback(() => {
    setLots(INITIAL_PARKING_LOTS);
    setSpaces(INITIAL_PARKING_SPACES);
    localStorage.removeItem('spc_lots_v2');
    localStorage.removeItem('spc_spaces_v2');
  }, []);

  const detectCurrentLocationAuto = useCallback(async (onSuccess?: (loc: UserCurrentLocation) => void): Promise<UserCurrentLocation> => {
    setIsLocatingUser(true);
    setLocationError(null);

    try {
      const detected = await detectRealUserLocation();
      setUserLocation(detected);
      localStorage.setItem('spc_user_location_v2', JSON.stringify(detected));

      setIsLocatingUser(false);
      if (onSuccess) onSuccess(detected);
      return detected;
    } catch (err: any) {
      console.warn('Real location detection notice:', err?.message || err);
      setLocationError(err?.message || 'Unable to retrieve location');
      setIsLocatingUser(false);
      return userLocation;
    }
  }, [userLocation]);

  useEffect(() => {
    detectCurrentLocationAuto();
  }, []);

  return (
    <ParkingContext.Provider
      value={{
        role,
        setRole,
        lang,
        setLang,
        currency,
        setCurrency,
        t,
        isMobileFrame,
        setIsMobileFrame,
        lots,
        spaces,
        cameras,
        bookings,
        recentActivities,
        selectedLot,
        setSelectedLot,
        activeBooking,
        activeNavigationLot,
        setActiveNavigationLot,
        tripRoute,
        setTripRoute,
        isRoutePlannerOpen,
        setIsRoutePlannerOpen,
        mapPickingMode,
        setMapPickingMode,
        activeTripNavigation,
        setActiveTripNavigation,
        startNavigationToLot,
        stopNavigation,
        multiRouteTrip,
        setMultiRouteTrip,
        selectedAlternativeIndex,
        setSelectedAlternativeIndex,
        routeSelectionNotice,
        clearRouteSelectionNotice,
        isRouteComparisonOpen,
        setIsRouteComparisonOpen,
        isRoutingLoading,
        calculateAndShowAlternativesForLot,
        refreshAlternativeRoutes,
        locationPermissionState,
        requestUserGeolocation,
        selectedSpace,
        confirmSpaceSelection,
        clearSelectedSpace,
        selectedTransportMode,
        setSelectedTransportMode,
        accessibilityPriority,
        setAccessibilityPriority,
        largeTextMode,
        setLargeTextMode,
        backendSyncMode,
        userLocation,
        setUserLocation,
        setUserLocationCustom,
        isLocatingUser,
        detectCurrentLocationAuto,
        isLiveTracking,
        setIsLiveTracking,
        isLocationModalOpen,
        setIsLocationModalOpen,
        locationError,
        driverTab,
        setDriverTab,
        operatorTab,
        setOperatorTab,
        isNotificationsOpen,
        setIsNotificationsOpen,
        isTelegramModalOpen,
        setIsTelegramModalOpen,
        telegramSettings,
        updateTelegramSettings,
        configureTelegramBotToken,
        refreshTelegramStatus,
        resetTelegramStateForLogout,
        unlinkTelegram,
        testTelegramConnection,
        notifications,
        unreadNotificationCount,
        markNotificationAsRead,
        markAllNotificationsAsRead,
        clearAllNotifications,
        sendCustomAlert,
        createBooking,
        calculateCancellationRefund,
        cancelBooking,
        extendBooking,
        checkoutBooking,
        updateSpaceStatus,
        simulateAITrigger,
        saveCameraZones,
        addLot,
        updateLot,
        deleteLot,
        importDatasetCsv,
        importRawLocations,
        resetToDefaultDataset,
        premierSubscription,
        isPremierModalOpen,
        setIsPremierModalOpen,
        subscribePremier,
        cancelPremier,
        userSubscription,
        subscriptionPayments,
        allSubscriptions,
        allSubscriptionPayments,
        isSubscriptionCheckoutOpen,
        selectedSubscriptionPlan,
        openSubscriptionCheckout,
        closeSubscriptionCheckout,
        processSubscriptionPurchase,
        cancelUserSubscription,
        toggleAutoRenew,
        renewSubscription,
        repeatBooking,
        driverWallet,
        setDriverWallet,
        operatorAccounts,
        operatorPlans,
        promotedListings,
        operatorPayouts,
        currentOperatorId,
        setCurrentOperatorId,
        platformCommissionRate,
        setPlatformCommissionRate,
        updateOperatorCommissionRate,
        updateOperatorPlan,
        updateOperatorPlanPricing,
        requestOperatorPayout,
        approveOperatorPayout,
        rejectOperatorPayout,
        toggleLotPromotion,
        approveOperatorAccount,
        suspendOperatorAccount,
        reactivateOperatorAccount,
        updateOperatorAgreement,
        approvePromotedListing,
        rejectPromotedListing,
        promotedListingDefaultPrice,
        setPromotedListingDefaultPrice,
        adminTab,
        setAdminTab,
        checkInBooking,
        platformExpenses,
        addPlatformExpense,
        deletePlatformExpense,
        favoriteLotIds,
        toggleFavoriteLot,
        isFavoriteLot,
        maxFavoritesAllowed,
        premiumReminderSettings,
        updatePremiumReminderSettings,
        partnerDiscounts,
        addPartnerDiscount,
        updatePartnerDiscount,
        deletePartnerDiscount,
        getDiscountForLot,
        savedSearchPreferences,
        updateSavedSearchPreferences
      }}
    >
      {children}
    </ParkingContext.Provider>
  );
};

export const useParking = () => {
  const context = useContext(ParkingContext);
  if (!context) {
    throw new Error('useParking must be used within a ParkingProvider');
  }
  return context;
};
