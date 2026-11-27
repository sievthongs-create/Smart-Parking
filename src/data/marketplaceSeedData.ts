import {
  OperatorAccount,
  OperatorPlanDefinition,
  PromotedListing,
  OperatorPayoutRecord,
  PlatformExpense,
  OperatorInvoice
} from '../types';

/**
 * Verified Operator Subscription Plans
 * Meets Requirements:
 * - Free: listing, manual availability updates, booking management, and basic notifications.
 * - Basic: reports, booking filters, and exportable records.
 * - Professional: advanced analytics, multi-location management, detailed reconciliation.
 * - Strictly avoids advertising unintegrated features (automated LPR, live occupancy, automatic payouts, or priority support).
 */
export const INITIAL_OPERATOR_PLANS: OperatorPlanDefinition[] = [
  {
    id: 'free',
    name: 'Free Operator Plan',
    monthlyPrice: 0,
    description: 'Zero cost listing for Phnom Penh parking owners. Start receiving driver bookings with no upfront fees.',
    features: [
      'Approved parking listing on Google Maps',
      'Display location, operating hours, prices, and vehicle types',
      'Receive, confirm, and manage driver bookings',
      'Manual space availability updates',
      'Basic booking view and driver plate confirmation',
      'Essential booking notifications via Telegram & Web'
    ],
    maxListings: 1,
    canExportReports: false,
    hasAdvancedAnalytics: false,
    prioritySupport: false
  },
  {
    id: 'basic',
    name: 'Basic Operator Plan',
    monthlyPrice: 8,
    description: 'Essential business analytics, occupancy summaries, and booking management for growing facilities.',
    features: [
      'All Free Operator Plan features',
      'Up to 3 verified parking locations',
      'Occupancy and peak-hour summary charts',
      'Revenue and gross booking reports',
      'Search and filter booking records by date, plate, and status',
      'Downloadable CSV financial reports',
      'Fast-track listing updates'
    ],
    maxListings: 3,
    canExportReports: true,
    hasAdvancedAnalytics: false,
    prioritySupport: false
  },
  {
    id: 'pro',
    name: 'Professional Operator Plan',
    monthlyPrice: 24,
    description: 'Comprehensive multi-facility parking management, advanced occupancy analytics, and detailed reconciliation.',
    features: [
      'All Basic Operator Plan features',
      'Unlimited parking listings and multi-level spaces',
      'Advanced revenue, peak-demand, and occupancy analytics',
      'Multi-location facility management',
      'Detailed financial reconciliation and commission breakdowns',
      'Exportable financial audits (CSV and printable statements)',
      'Promoted listing discount (20% off featured spots)'
    ],
    maxListings: 999,
    canExportReports: true,
    hasAdvancedAnalytics: true,
    prioritySupport: false
  }
];

/**
 * Sandbox Test Operator Accounts with Explicit Agreement References
 * Note: Clearly labeled as verified sandbox test records for validation.
 */
export const INITIAL_OPERATORS: OperatorAccount[] = [
  {
    id: 'op-aeon',
    name: 'AEON Mall Group Cambodia',
    company: 'AEON Mall (Cambodia) Co., Ltd.',
    email: 'parking.ops@aeonmallcambodia.com',
    phone: '+855 23 988 888',
    status: 'verified',
    commissionRate: 0.05, // 5% standard agreement
    pricingModel: 'commission_plus_subscription',
    subscriptionPlan: 'pro',
    subscriptionStatus: 'active',
    subscriptionRenewalDate: '2026-11-15',
    payoutBalance: 142.50,
    lifetimeEarnings: 4890.00,
    lifetimeCommissionPaid: 244.50,
    payoutMethod: 'aba_pay',
    payoutAccountDetails: 'ABA Bank: 001 889 231 (AEON MALL KH)',
    registeredAt: '2026-01-10',
    assignedLotIds: ['lot-aeon-1', 'lot-aeon-sen-sok'],
    agreementRef: 'SPC-AGR-2026-001',
    agreementNotes: 'Standard commercial agreement: 5.0% commission on completed bookings + Pro Dashboard ($24/mo)',
    agreementSignedAt: '2026-01-10T10:00:00.000Z',
    billingHistory: [
      {
        id: 'inv-aeon-2026-10',
        operatorId: 'op-aeon',
        invoiceNumber: 'INV-2026-10-041',
        planName: 'Professional Operator Plan',
        amount: 24.00,
        currency: 'USD',
        billingPeriod: 'Oct 15, 2026 – Nov 14, 2026',
        status: 'paid',
        paidAt: '2026-10-15T08:30:00Z',
        paymentMethod: 'ABA Bank Auto-Debit',
        receiptNumber: 'REC-ABA-988412'
      },
      {
        id: 'inv-aeon-2026-09',
        operatorId: 'op-aeon',
        invoiceNumber: 'INV-2026-09-039',
        planName: 'Professional Operator Plan',
        amount: 24.00,
        currency: 'USD',
        billingPeriod: 'Sep 15, 2026 – Oct 14, 2026',
        status: 'paid',
        paidAt: '2026-09-15T08:30:00Z',
        paymentMethod: 'ABA Bank Auto-Debit',
        receiptNumber: 'REC-ABA-876110'
      },
      {
        id: 'inv-aeon-2026-08',
        operatorId: 'op-aeon',
        invoiceNumber: 'INV-2026-08-035',
        planName: 'Professional Operator Plan',
        amount: 24.00,
        currency: 'USD',
        billingPeriod: 'Aug 15, 2026 – Sep 14, 2026',
        status: 'paid',
        paidAt: '2026-08-15T08:30:00Z',
        paymentMethod: 'ABA Bank Auto-Debit',
        receiptNumber: 'REC-ABA-765290'
      }
    ],
    isTestData: true
  },
  {
    id: 'op-vattanac',
    name: 'Vattanac Capital Properties',
    company: 'Vattanac Properties Limited',
    email: 'concierge.parking@vattanacproperties.com',
    phone: '+855 23 938 888',
    status: 'verified',
    commissionRate: 0.05,
    pricingModel: 'commission_plus_subscription',
    subscriptionPlan: 'pro',
    subscriptionStatus: 'active',
    subscriptionRenewalDate: '2026-12-01',
    payoutBalance: 98.40,
    lifetimeEarnings: 3120.00,
    lifetimeCommissionPaid: 156.00,
    payoutMethod: 'bakong_khqr',
    payoutAccountDetails: 'Bakong ID: vattanac_properties@vatt',
    registeredAt: '2026-02-15',
    assignedLotIds: ['lot-vattanac'],
    agreementRef: 'SPC-AGR-2026-002',
    agreementNotes: 'Commercial lease contract: 5.0% booking commission + Pro Dashboard ($24/mo)',
    agreementSignedAt: '2026-02-15T14:30:00.000Z',
    billingHistory: [
      {
        id: 'inv-vat-2026-10',
        operatorId: 'op-vattanac',
        invoiceNumber: 'INV-2026-10-022',
        planName: 'Professional Operator Plan',
        amount: 24.00,
        currency: 'USD',
        billingPeriod: 'Oct 01, 2026 – Oct 31, 2026',
        status: 'paid',
        paidAt: '2026-10-01T09:12:00Z',
        paymentMethod: 'Bakong KHQR',
        receiptNumber: 'REC-BKG-443918'
      },
      {
        id: 'inv-vat-2026-09',
        operatorId: 'op-vattanac',
        invoiceNumber: 'INV-2026-09-019',
        planName: 'Professional Operator Plan',
        amount: 24.00,
        currency: 'USD',
        billingPeriod: 'Sep 01, 2026 – Sep 30, 2026',
        status: 'paid',
        paidAt: '2026-09-01T09:15:00Z',
        paymentMethod: 'Bakong KHQR',
        receiptNumber: 'REC-BKG-389104'
      }
    ],
    isTestData: true
  },
  {
    id: 'op-city-center',
    name: 'City Center Garage Management',
    company: 'Phnom Penh Urban Parking Solutions',
    email: 'ops@citycenterparking.kh',
    phone: '+855 12 555 199',
    status: 'verified',
    commissionRate: 0.05,
    pricingModel: 'commission_plus_subscription',
    subscriptionPlan: 'basic',
    subscriptionStatus: 'active',
    subscriptionRenewalDate: '2026-11-20',
    payoutBalance: 56.20,
    lifetimeEarnings: 1850.00,
    lifetimeCommissionPaid: 92.50,
    payoutMethod: 'aba_pay',
    payoutAccountDetails: 'ABA Bank: 002 441 902 (CITY CENTER PRK)',
    registeredAt: '2026-03-01',
    assignedLotIds: ['lot-city-center'],
    agreementRef: 'SPC-AGR-2026-003',
    agreementNotes: 'Growing facility agreement: 5.0% commission + Basic Dashboard ($8/mo)',
    agreementSignedAt: '2026-03-01T09:15:00.000Z',
    billingHistory: [
      {
        id: 'inv-cc-2026-10',
        operatorId: 'op-city-center',
        invoiceNumber: 'INV-2026-10-015',
        planName: 'Basic Operator Plan',
        amount: 8.00,
        currency: 'USD',
        billingPeriod: 'Oct 20, 2026 – Nov 19, 2026',
        status: 'paid',
        paidAt: '2026-10-20T10:00:00Z',
        paymentMethod: 'ABA Pay',
        receiptNumber: 'REC-ABA-551029'
      }
    ],
    isTestData: true
  },
  {
    id: 'op-riverfront',
    name: 'Riverside Waterfront Parking',
    company: 'Riverside Tourism & Pier Parking',
    email: 'info@riversideparking.kh',
    phone: '+855 98 444 321',
    status: 'verified',
    commissionRate: 0.05,
    pricingModel: 'commission_only', // Commission only (Free $0/mo dashboard)
    subscriptionPlan: 'free',
    subscriptionStatus: 'none',
    payoutBalance: 32.80,
    lifetimeEarnings: 940.00,
    lifetimeCommissionPaid: 47.00,
    payoutMethod: 'bakong_khqr',
    payoutAccountDetails: 'Bakong ID: riverside_pier@aclb',
    registeredAt: '2026-04-12',
    assignedLotIds: ['lot-riverfront'],
    agreementRef: 'SPC-AGR-2026-004',
    agreementNotes: 'Commission-only agreement: 5.0% on completed bookings; no monthly subscription fee',
    agreementSignedAt: '2026-04-12T11:00:00.000Z',
    billingHistory: [],
    isTestData: true
  },
  {
    id: 'op-chipmong',
    name: 'Chip Mong Retail Properties',
    company: 'Chip Mong Group Co., Ltd.',
    email: 'retail.parking@chipmong.com',
    phone: '+855 23 888 999',
    status: 'verified',
    commissionRate: 0.045, // 4.5% customized corporate contract
    pricingModel: 'commission_plus_subscription',
    subscriptionPlan: 'pro',
    subscriptionStatus: 'active',
    subscriptionRenewalDate: '2026-11-05',
    payoutBalance: 210.00,
    lifetimeEarnings: 6400.00,
    lifetimeCommissionPaid: 288.00,
    payoutMethod: 'bakong_khqr',
    payoutAccountDetails: 'Bakong ID: chipmong_retail@cmlb',
    registeredAt: '2026-02-01',
    assignedLotIds: ['lot-the-bridge', 'lot-metro-mall'],
    agreementRef: 'SPC-AGR-2026-005',
    agreementNotes: 'Multi-mall corporate agreement: discounted 4.5% commission + Pro Dashboard ($24/mo)',
    agreementSignedAt: '2026-02-01T16:00:00.000Z',
    billingHistory: [
      {
        id: 'inv-cm-2026-10',
        operatorId: 'op-chipmong',
        invoiceNumber: 'INV-2026-10-008',
        planName: 'Professional Operator Plan',
        amount: 24.00,
        currency: 'USD',
        billingPeriod: 'Oct 05, 2026 – Nov 04, 2026',
        status: 'paid',
        paidAt: '2026-10-05T11:20:00Z',
        paymentMethod: 'Bakong KHQR',
        receiptNumber: 'REC-BKG-881920'
      }
    ],
    isTestData: true
  },
  {
    id: 'op-central',
    name: 'Central Car Park Ltd',
    company: 'Central Commercial Holdings',
    email: 'parking@centralcarpark.kh',
    phone: '+855 11 222 333',
    status: 'pending', // Pending Admin verification
    commissionRate: 0.05,
    pricingModel: 'commission_only',
    subscriptionPlan: 'free',
    subscriptionStatus: 'trial',
    payoutBalance: 0.00,
    lifetimeEarnings: 0.00,
    lifetimeCommissionPaid: 0.00,
    payoutMethod: 'aba_pay',
    payoutAccountDetails: 'ABA Bank: 003 112 445 (CENTRAL PRK)',
    registeredAt: '2026-10-14',
    assignedLotIds: ['lot-central-car-park'],
    agreementRef: 'SPC-APP-2026-006',
    agreementNotes: 'Onboarding application pending administrative compliance verification',
    isTestData: true
  }
];

/**
 * Promoted / Featured Parking Listings
 * Test prices within $5–$20/month range as specified.
 */
export const INITIAL_PROMOTED_LISTINGS: PromotedListing[] = [
  {
    id: 'prm-vattanac-01',
    lotId: 'lot-vattanac',
    lotName: 'Vattanac Capital Tower',
    operatorId: 'op-vattanac',
    operatorName: 'Vattanac Capital Properties',
    monthlyFee: 20.00,
    startDate: '2026-10-01T00:00:00.000Z',
    endDate: '2026-11-30T23:59:59.000Z',
    status: 'active',
    approvedBy: 'Admin (Smart Parking HQ)',
    createdAt: '2026-09-28T10:00:00.000Z',
    isTestData: true
  },
  {
    id: 'prm-aeon1-02',
    lotId: 'lot-aeon-1',
    lotName: 'AEON Mall Phnom Penh (AEON 1)',
    operatorId: 'op-aeon',
    operatorName: 'AEON Mall Group Cambodia',
    monthlyFee: 15.00,
    startDate: '2026-10-10T00:00:00.000Z',
    endDate: '2026-12-10T23:59:59.000Z',
    status: 'active',
    approvedBy: 'Admin (Smart Parking HQ)',
    createdAt: '2026-10-08T09:30:00.000Z',
    isTestData: true
  },
  {
    id: 'prm-the-bridge-03',
    lotId: 'lot-the-bridge',
    lotName: 'The Bridge',
    operatorId: 'op-chipmong',
    operatorName: 'Chip Mong Retail Properties',
    monthlyFee: 12.00,
    startDate: '2026-10-18T00:00:00.000Z',
    endDate: '2026-11-18T23:59:59.000Z',
    status: 'pending_approval',
    createdAt: '2026-10-16T15:20:00.000Z',
    isTestData: true
  }
];

/**
 * Sample Operator Payout Disbursement Records
 */
export const INITIAL_PAYOUT_RECORDS: OperatorPayoutRecord[] = [
  {
    id: 'PO-2026-0901',
    operatorId: 'op-aeon',
    operatorName: 'AEON Mall Group Cambodia',
    amount: 350.00,
    currency: 'USD',
    status: 'completed',
    bookingIds: ['BK-KH-2026-7701', 'BK-KH-2026-7702', 'BK-KH-2026-7703'],
    payoutMethod: 'aba_pay',
    accountReference: 'ABA: 001 889 231',
    requestedAt: '2026-09-28T09:00:00.000Z',
    processedAt: '2026-09-29T14:30:00.000Z',
    transactionRef: 'ABA-TX-8821901',
    notes: 'Settled September 2026 completed bookings cycle.',
    isTestData: true
  },
  {
    id: 'PO-2026-0902',
    operatorId: 'op-vattanac',
    operatorName: 'Vattanac Capital Properties',
    amount: 220.50,
    currency: 'USD',
    status: 'completed',
    bookingIds: ['BK-KH-2026-7601', 'BK-KH-2026-7602'],
    payoutMethod: 'bakong_khqr',
    accountReference: 'Bakong: vattanac_properties@vatt',
    requestedAt: '2026-09-30T11:00:00.000Z',
    processedAt: '2026-10-01T10:15:00.000Z',
    transactionRef: 'BKG-TX-9930214',
    notes: 'Bi-weekly payout batch',
    isTestData: true
  },
  {
    id: 'PO-2026-1001',
    operatorId: 'op-city-center',
    operatorName: 'City Center Garage Management',
    amount: 75.00,
    currency: 'USD',
    status: 'pending',
    bookingIds: ['BK-KH-2026-8801', 'BK-KH-2026-8802'],
    payoutMethod: 'aba_pay',
    accountReference: 'ABA: 002 441 902',
    requestedAt: '2026-10-15T08:30:00.000Z',
    notes: 'Routine payout request awaiting admin review.',
    isTestData: true
  }
];

/**
 * Operating expenses recorded for the platform.
 * Used for authoritative net platform profit calculations.
 */
export const INITIAL_PLATFORM_EXPENSES: PlatformExpense[] = [
  {
    id: 'exp-001',
    category: 'cloud_infra',
    categoryLabel: 'Cloud Run & Database Infrastructure',
    description: 'Serverless containers, managed PostgreSQL replica, and Redis session cache',
    amount: 68.40,
    currency: 'USD',
    date: '2026-10-01',
    vendor: 'Google Cloud Platform (Asia-Southeast)',
    receiptRef: 'GCP-INV-2026-10-88',
    isTestData: true
  },
  {
    id: 'exp-002',
    category: 'maps_api',
    categoryLabel: 'Google Maps Platform Telemetry',
    description: 'Dynamic Maps JavaScript, Routes API, and Geocoding calls',
    amount: 32.50,
    currency: 'USD',
    date: '2026-10-05',
    vendor: 'Google Maps Platform',
    receiptRef: 'GMP-INV-99214',
    isTestData: true
  },
  {
    id: 'exp-003',
    category: 'sms_telecom',
    categoryLabel: 'SMS & Telegram Bot Gateway',
    description: 'One-Time-Password verification & booking alert dispatch',
    amount: 14.80,
    currency: 'USD',
    date: '2026-10-10',
    vendor: 'Smart Axiata / Cellcard SMS Gateway',
    receiptRef: 'TEL-KH-2026-441',
    isTestData: true
  },
  {
    id: 'exp-004',
    category: 'gateway_fees',
    categoryLabel: 'Bakong & ABA Merchant Acquiring Fees',
    description: 'Interbank KHQR switch transaction processing fees (0.25%)',
    amount: 9.60,
    currency: 'USD',
    date: '2026-10-14',
    vendor: 'National Bank of Cambodia (Bakong) & ABA Bank',
    receiptRef: 'NBC-BKG-8812',
    isTestData: true
  }
];

