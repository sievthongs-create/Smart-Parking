import { SubscriptionPlanDefinition } from '../types';

export const SUBSCRIPTION_PLANS: SubscriptionPlanDefinition[] = [
  {
    id: 'free',
    name: 'Free Driver',
    audience: 'Occasional Parkers',
    price: 0,
    durationDays: 0,
    description: 'Essential smart parking tools for everyday drivers in Cambodia.',
    features: [
      'Search all parking locations across Phnom Penh & Cambodian cities.',
      'Live Leaflet & Google Maps with real-time space availability.',
      'Alternative route comparison with live traffic conditions.',
      'Standard parking booking during general booking hours.',
      'Standard published parking rates (pay normal operator fee).',
      'Booking confirmation and essential parking-expiry notifications.',
      'View basic booking history and active gate passes.',
      '1 saved favorite parking location.'
    ],
    buttonText: 'Current Plan',
    savingsText: 'Free Forever',
    dailyEquivalent: '$0.00 / day',
    priorityBookingMinutes: 0,
    parkingDiscountPercent: 0,
    favoriteLocationsLimit: 1
  },
  {
    id: 'weekly',
    name: 'Weekly Premium',
    audience: 'Short-Term Commuters',
    price: 2.99,
    durationDays: 7,
    description: 'Short-term priority access and parking savings for active weeks.',
    features: [
      'All Free Driver features included.',
      '15-minute Early Access Priority Booking at participating facilities.',
      '5% Exclusive Parking Discount on eligible participating garages.',
      'Save up to 5 favorite parking locations for quick access.',
      'Faster access to recently used parking locations.',
      'Configurable reminders (30m, 15m, 10m before expiry).',
      'Supported Telegram notifications after linking account.',
      'Personalized spending summaries and parking expenditure log.',
      'Access to exclusive operator partner promotions.'
    ],
    buttonText: 'Select Weekly',
    savingsText: 'Save 5% on parking',
    dailyEquivalent: '$0.43 / day',
    priorityBookingMinutes: 15,
    parkingDiscountPercent: 5,
    favoriteLocationsLimit: 5
  },
  {
    id: 'monthly',
    name: 'Monthly Premium',
    audience: 'Daily Commuters',
    price: 7.99,
    durationDays: 30,
    description: 'The optimal choice for daily commuters, business professionals, and regular drivers.',
    features: [
      'All Weekly Premium benefits included.',
      '15-minute Early Access Priority Booking at participating facilities.',
      '8% Exclusive Parking Discount on eligible participating garages.',
      'Unlimited saved favorite parking locations.',
      'One-tap instant repeat for previous bookings (subject to availability).',
      'Premium Parking Assistant: smart recommendations by price, distance & real availability.',
      'Advanced parking expenditure analytics with weekly/monthly charts.',
      'Full custom reminder intervals & priority Telegram alerts.',
      'Exclusive operator promotions and member-only partner discounts.',
      'Priority customer support assistance.'
    ],
    buttonText: 'Select Monthly',
    badge: 'MOST POPULAR',
    popular: true,
    savingsText: 'Save 8% on parking',
    dailyEquivalent: '$0.27 / day',
    priorityBookingMinutes: 15,
    parkingDiscountPercent: 8,
    favoriteLocationsLimit: 999
  },
  {
    id: 'yearly',
    name: 'Yearly Premium',
    audience: 'Frequent & Fleet Drivers',
    price: 59.99,
    durationDays: 365,
    description: 'Maximum annual savings for frequent drivers, fleet managers, and long-term city parkers.',
    features: [
      'All Monthly Premium benefits included for a full 365 days.',
      '15-minute Early Access Priority Booking with VIP queueing.',
      '10% Maximum Exclusive Parking Discount on eligible facilities.',
      'Unlimited saved favorite parking locations and vehicle profiles.',
      'One-tap repeat previous booking with saved preferences.',
      'Premium Parking Assistant with predictive routine recommendations.',
      'Full annual tax & expense analytics with one-click CSV report export.',
      'Configurable multi-stage reminders via in-app & Telegram bot.',
      'First access to all new operator partner promotions and offers.',
      'Dedicated priority concierge customer support.'
    ],
    buttonText: 'Select Yearly',
    badge: 'BEST VALUE',
    savingsText: 'Save 10% · $5.00/mo effective',
    dailyEquivalent: '$0.16 / day',
    priorityBookingMinutes: 15,
    parkingDiscountPercent: 10,
    favoriteLocationsLimit: 999
  }
];

export interface ComparisonRow {
  feature: string;
  free: string;
  weekly: string;
  monthly: string;
  yearly: string;
  highlight?: boolean;
}

export const COMPARISON_ROWS: ComparisonRow[] = [
  {
    feature: 'Search parking locations',
    free: 'Yes (All locations)',
    weekly: 'Yes (All locations)',
    monthly: 'Yes (All locations)',
    yearly: 'Yes (All locations)'
  },
  {
    feature: 'View maps and standard routes',
    free: 'Yes (Leaflet & Google Maps)',
    weekly: 'Yes (Leaflet & Google Maps)',
    monthly: 'Yes (Leaflet & Google Maps)',
    yearly: 'Yes (Leaflet & Google Maps)'
  },
  {
    feature: 'View published parking prices',
    free: 'Yes (Live hourly & daily rates)',
    weekly: 'Yes (Live hourly & daily rates)',
    monthly: 'Yes (Live hourly & daily rates)',
    yearly: 'Yes (Live hourly & daily rates)'
  },
  {
    feature: 'Standard booking',
    free: 'Yes (General booking window)',
    weekly: 'Yes',
    monthly: 'Yes',
    yearly: 'Yes'
  },
  {
    feature: 'Booking confirmation & essential alerts',
    free: 'Yes (Essential notifications)',
    weekly: 'Yes',
    monthly: 'Yes',
    yearly: 'Yes'
  },
  {
    feature: 'Priority booking (Early access)',
    free: 'Standard booking window',
    weekly: '15-min Early Access',
    monthly: '15-min Early Access',
    yearly: '15-min Early Access + VIP Queue',
    highlight: true
  },
  {
    feature: 'Eligible parking discounts',
    free: 'No discount (Normal rate)',
    weekly: '5% Off eligible facilities',
    monthly: '8% Off eligible facilities',
    yearly: '10% Maximum Discount',
    highlight: true
  },
  {
    feature: 'Favorite parking locations',
    free: '1 Location only',
    weekly: 'Up to 5 locations',
    monthly: 'Unlimited locations',
    yearly: 'Unlimited locations',
    highlight: true
  },
  {
    feature: 'One-tap repeat previous booking',
    free: 'Manual booking only',
    weekly: 'Manual booking',
    monthly: 'Yes (Instant re-book)',
    yearly: 'Yes (Instant re-book)',
    highlight: true
  },
  {
    feature: 'Advanced parking history & spending analytics',
    free: 'Basic booking history',
    weekly: 'Summary charts',
    monthly: 'Weekly & Monthly breakdowns',
    yearly: 'Full annual analytics & CSV export',
    highlight: true
  },
  {
    feature: 'Custom reminder schedules',
    free: 'Basic expiry alert',
    weekly: '30m, 15m, 10m alerts',
    monthly: 'Fully customizable intervals',
    yearly: 'Fully customizable + Telegram',
    highlight: true
  },
  {
    feature: 'Premium parking recommendations',
    free: 'Standard nearby list',
    weekly: 'Smart distance sort',
    monthly: 'Personalized Assistant',
    yearly: 'Smart predictive recommendations',
    highlight: true
  },
  {
    feature: 'Exclusive operator promotions',
    free: 'Standard pricing',
    weekly: 'Access when available',
    monthly: 'Exclusive member discounts',
    yearly: 'Maximum partner rate discounts',
    highlight: true
  },
  {
    feature: 'Duration',
    free: 'Lifetime free',
    weekly: '7 Days',
    monthly: '30 Days',
    yearly: '365 Days'
  },
  {
    feature: 'Price',
    free: '$0.00',
    weekly: '$2.99 / week',
    monthly: '$7.99 / month',
    yearly: '$59.99 / year ($5.00/mo)'
  }
];
