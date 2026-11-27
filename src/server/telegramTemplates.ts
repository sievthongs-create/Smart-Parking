/**
 * Smart Parking Cambodia - Professional Bilingual Telegram Notification Engine
 * High-fidelity English & Khmer layout for Cambodian drivers and parking operators.
 * 
 * STANDARD NOTIFICATION STRUCTURE:
 * 🚘 <b>PARKEASE SMART PARKING</b>
 * 🇰🇭 Cambodia | កម្ពុជា
 * 
 * ━━━━━━━━━━━━━━━━━━━━
 * 
 * [NOTIFICATION TITLE IN ENGLISH]
 * [NOTIFICATION TITLE IN KHMER]
 * 
 * ━━━━━━━━━━━━━━━━━━━━
 * 
 * 🇬🇧 <b>PART 1 — ENGLISH</b>
 * [Complete English notification with clear labels, details, and next step]
 * 
 * ━━━━━━━━━━━━━━━━━━━━
 * 
 * 🇰🇭 <b>ផ្នែកទី ២ — ភាសាខ្មែរ</b>
 * [Complete, natural Khmer translation communicating the exact same details]
 * 
 * ━━━━━━━━━━━━━━━━━━━━
 * 
 * ParkEase Smart Parking | Cambodia
 * Smarter Parking. Easier Journeys.
 * ចតរថយន្តកាន់តែឆ្លាតវៃ ធ្វើដំណើរកាន់តែងាយស្រួល។
 */

export type NotificationLanguage = 'en' | 'kh' | 'bilingual';

export interface BookingConfirmationPayload {
  bookingId: string;
  lotId?: string;
  lotName: string;
  spaceNumber: string;
  level?: string;
  floor?: string;
  vehiclePlate: string;
  driverName?: string;
  userId?: string;
  driverEmail?: string;
  startTime: string;
  endTime: string;
  durationHours: number;
  durationDisplayEn?: string;
  durationDisplayKh?: string;
  durationType?: 'hourly' | 'daily' | 'weekly' | 'monthly';
  durationCount?: number;
  totalAmountUsd: number;
  currency?: 'USD' | 'KHR';
  paymentStatus?: string;
  paymentMethod?: string;
  hasAlpr?: boolean;
}

export interface ExpiryReminderPayload {
  bookingId: string;
  userId?: string;
  lotId?: string;
  lotName: string;
  spaceNumber: string;
  vehiclePlate: string;
  endTime: string;
  minutesRemaining: number;
  gracePeriodMinutes?: number;
  dashboardUrl?: string;
}

export interface OverstayAlertPayload {
  alertId?: string;
  bookingId: string;
  sessionId: string;
  lotId?: string;
  lotName: string;
  zone?: string;
  spaceNumber: string;
  vehiclePlate: string;
  driverName: string;
  driverPhone?: string;
  endTime?: string;
  overstayMinutes: number;
  overstayFeeUsd: number;
  gracePeriodMinutes: number;
  presenceStatus?: string;
  telemetrySource?: string;
  priority?: string;
}

export interface BookingExtensionPayload {
  bookingId: string;
  lotId?: string;
  lotName: string;
  spaceNumber: string;
  vehiclePlate: string;
  previousEndTime: string;
  newEndTime: string;
  addedHours: number;
  addedDurationDisplayEn?: string;
  addedDurationDisplayKh?: string;
  extensionDurationType?: 'hourly' | 'daily' | 'weekly' | 'monthly';
  extensionCount?: number;
  additionalCostUsd: number;
  paymentMethod?: string;
}

export interface BookingCancellationPayload {
  bookingId: string;
  lotId?: string;
  lotName: string;
  spaceNumber: string;
  vehiclePlate: string;
  scheduledStartTime: string;
  totalPaidUsd: number;
  refundPercentage: number;
  refundAmountUsd: number;
  policyNote?: string;
}

export interface RefundNotificationPayload {
  bookingId: string;
  lotId?: string;
  lotName: string;
  spaceNumber?: string;
  vehiclePlate?: string;
  originalAmountUsd: number;
  deductionAmountUsd?: number;
  refundAmountUsd: number;
  refundPercentage?: number;
  status: 'pending' | 'processing' | 'completed' | 'declined';
  paymentMethod?: string;
  transactionRef?: string;
  reason?: string;
  policyNote?: string;
}

export interface CheckInPayload {
  bookingId: string;
  lotId?: string;
  lotName: string;
  spaceNumber: string;
  level?: string;
  vehiclePlate: string;
  checkInTime: string;
  endTime: string;
}

export interface PaymentNotificationPayload {
  bookingId: string;
  lotId?: string;
  lotName: string;
  spaceNumber?: string;
  vehiclePlate?: string;
  amountUsd: number;
  paymentMethod: string;
  transactionRef: string;
  status: 'success' | 'failed';
  failureReason?: string;
}

export interface AccountLinkedPayload {
  accountName: string;
  role: 'driver' | 'operator' | 'admin' | 'developer';
  email: string;
  chatId: string;
  operatorId?: string;
  facilityName?: string;
}

export interface SubscriptionNotificationPayload {
  userId: string;
  driverName?: string;
  planName: string;
  planType: string;
  amountUsd: number;
  durationDays: number;
  startDate: string;
  expirationDate: string;
  paymentMethod: string;
  paymentReference: string;
  autoRenew?: boolean;
  isRenewal?: boolean;
}

export const TELEGRAM_HEADER_BRAND = `🚘 <b>PARKEASE SMART PARKING</b>\n🇰🇭 Cambodia | កម្ពុជា`;
export const TELEGRAM_SEPARATOR = '━━━━━━━━━━━━━━━━━━━━';
export const TELEGRAM_FOOTER = [
  'ParkEase Smart Parking | Cambodia',
  'Smarter Parking. Easier Journeys.',
  'ចតរថយន្តកាន់តែឆ្លាតវៃ ធ្វើដំណើរកាន់តែងាយស្រួល។',
].join('\n');

/**
 * Escapes characters that have special meaning in Telegram HTML parser: &, <, >, "
 */
export function escapeHtml(str: string | number | undefined | null): string {
  if (str === null || str === undefined) return '';
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

/**
 * Gets the authoritative web application base URL for interactive buttons
 */
export function getAppBaseUrl(): string {
  const envUrl = process.env.APP_URL || process.env.VITE_APP_URL || '';
  if (envUrl && !envUrl.includes('MY_APP_URL')) {
    return envUrl.replace(/\/$/, '');
  }
  return 'https://ais-dev-eyx4conrhdle4wlkkwrnmc-754072409153.asia-southeast1.run.app';
}

/**
 * Format time in Cambodia local timezone (UTC+7 / Asia/Phnom_Penh)
 */
export function formatCambodiaTime(isoStr: string): string {
  try {
    const d = new Date(isoStr);
    if (isNaN(d.getTime())) return escapeHtml(isoStr);
    return d.toLocaleTimeString('en-US', {
      timeZone: 'Asia/Phnom_Penh',
      hour: '2-digit',
      minute: '2-digit',
      hour12: true,
    });
  } catch {
    return escapeHtml(isoStr);
  }
}

/**
 * Format date in Cambodia local timezone (UTC+7 / Asia/Phnom_Penh)
 */
export function formatCambodiaDate(isoStr: string): string {
  try {
    const d = new Date(isoStr);
    if (isNaN(d.getTime())) return escapeHtml(isoStr);
    return d.toLocaleDateString('en-US', {
      timeZone: 'Asia/Phnom_Penh',
      month: 'short',
      day: 'numeric',
      year: 'numeric',
    });
  } catch {
    return escapeHtml(isoStr);
  }
}

/**
 * Format date and time in Cambodia local timezone (UTC+7 / Asia/Phnom_Penh)
 */
export function formatCambodiaDateTime(isoStr: string): string {
  try {
    const d = new Date(isoStr);
    if (isNaN(d.getTime())) return escapeHtml(isoStr);
    return d.toLocaleString('en-US', {
      timeZone: 'Asia/Phnom_Penh',
      month: 'short',
      day: 'numeric',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
      hour12: true,
    });
  } catch {
    return escapeHtml(isoStr);
  }
}

/**
 * Currency formatter for USD and KHR (standard 4,100 KHR/USD rate)
 */
export function formatUsdKhr(usd: number): { en: string; kh: string; usdFormatted: string; khrFormatted: string } {
  const safeUsd = typeof usd === 'number' && !isNaN(usd) ? usd : 0;
  const khr = Math.round(safeUsd * 4100).toLocaleString('en-US');
  const usdFormatted = `$${safeUsd.toFixed(2)}`;
  return {
    usdFormatted,
    khrFormatted: `${khr} KHR`,
    en: `${usdFormatted} (${khr} KHR)`,
    kh: `${usdFormatted} (${khr} រៀល)`,
  };
}

/**
 * Telegram Inline Keyboard Button Definition
 */
export interface TelegramInlineButton {
  text: string;
  url?: string;
  callback_data?: string;
}

export interface TelegramInlineKeyboard {
  inline_keyboard: TelegramInlineButton[][];
}

/**
 * Core builder for standard ParkEase bilingual Telegram notifications
 * Section 1: English
 * Section 2: Khmer
 */
export function buildBilingualLayout(
  notificationTypeEn: string,
  englishSection: string,
  khmerSection: string,
  notificationTypeKh?: string
): string {
  const lines: string[] = [
    TELEGRAM_HEADER_BRAND,
    ``,
    TELEGRAM_SEPARATOR,
    ``,
    `<b>${notificationTypeEn}</b>`,
  ];

  if (notificationTypeKh) {
    lines.push(`<b>${notificationTypeKh}</b>`);
  }

  lines.push(
    ``,
    TELEGRAM_SEPARATOR,
    ``,
    `🇬🇧 <b>PART 1 — ENGLISH</b>`,
    ``,
    englishSection.trim(),
    ``,
    TELEGRAM_SEPARATOR,
    ``,
    `🇰🇭 <b>ផ្នែកទី ២ — ភាសាខ្មែរ</b>`,
    ``,
    khmerSection.trim(),
    ``,
    TELEGRAM_SEPARATOR,
    ``,
    TELEGRAM_FOOTER
  );

  return lines.join('\n');
}

// ==========================================
// INLINE KEYBOARDS FOR INTERACTIVE BUTTONS
// ==========================================

export function getBookingConfirmationKeyboard(bookingId: string, lotId?: string): TelegramInlineKeyboard {
  const base = getAppBaseUrl();
  return {
    inline_keyboard: [
      [
        { text: '🎫 View Booking / មើលការកក់', url: `${base}/dashboard?bookingId=${encodeURIComponent(bookingId)}` },
        { text: '🗺️ View Location / មើលទីតាំង', url: `${base}/parking?lotId=${encodeURIComponent(lotId || '')}` },
      ],
      [
        { text: '🌐 Open ParkEase / បើកកម្មវិធី', url: `${base}` },
      ],
    ],
  };
}

export function get15MinReminderKeyboard(bookingId: string, lotId?: string): TelegramInlineKeyboard {
  const base = getAppBaseUrl();
  return {
    inline_keyboard: [
      [
        { text: '⏱️ Extend Parking / បន្ថែមម៉ោង', callback_data: `ext:${bookingId}:60` },
        { text: '🎫 View Booking / មើលការកក់', url: `${base}/dashboard?bookingId=${encodeURIComponent(bookingId)}` },
      ],
      [
        { text: '🌐 Open ParkEase / បើកកម្មវិធី', url: `${base}` },
      ],
    ],
  };
}

export function get5MinReminderKeyboard(bookingId: string, lotId?: string): TelegramInlineKeyboard {
  const base = getAppBaseUrl();
  return {
    inline_keyboard: [
      [
        { text: '⚠️ Extend Now / បន្ថែមម៉ោងឥឡូវ', callback_data: `ext:${bookingId}:60` },
        { text: '🚗 View Details / មើលព័ត៌មាន', url: `${base}/dashboard?bookingId=${encodeURIComponent(bookingId)}` },
      ],
      [
        { text: '🌐 Open ParkEase / បើកកម្មវិធី', url: `${base}` },
      ],
    ],
  };
}

export function getGracePeriodKeyboard(bookingId: string, lotId?: string): TelegramInlineKeyboard {
  const base = getAppBaseUrl();
  return {
    inline_keyboard: [
      [
        { text: '⏱️ Extend Parking / បន្ថែមម៉ោង', callback_data: `ext:${bookingId}:30` },
        { text: '🚗 Gate Exit Pass / កាតចេញ', url: `${base}/dashboard?bookingId=${encodeURIComponent(bookingId)}` },
      ],
      [
        { text: '🌐 Open ParkEase / បើកកម្មវិធី', url: `${base}` },
      ],
    ],
  };
}

export function getDriverOverstayKeyboard(bookingId: string, lotId?: string, hasFee = true): TelegramInlineKeyboard {
  const base = getAppBaseUrl();
  const buttons: TelegramInlineButton[][] = [
    [
      { text: '📋 View Session / មើលការចត', url: `${base}/dashboard?bookingId=${encodeURIComponent(bookingId)}` },
    ],
  ];

  if (hasFee) {
    buttons[0].push({
      text: '💳 Outstanding Fee / ថ្លៃលើសម៉ោង',
      callback_data: `fee:${bookingId}`,
    });
  }

  buttons.push([
    { text: '🌐 Open ParkEase / បើកកម្មវិធី', url: `${base}` },
  ]);

  return { inline_keyboard: buttons };
}

export function getBookingCancellationKeyboard(lotId?: string): TelegramInlineKeyboard {
  const base = getAppBaseUrl();
  return {
    inline_keyboard: [
      [
        { text: '🅿️ Find Another Space / រកកន្លែងចត', url: `${base}/parking` },
        { text: '🌐 Open ParkEase / បើកកម្មវិធី', url: `${base}` },
      ],
    ],
  };
}

export function getRefundNotificationKeyboard(bookingId: string): TelegramInlineKeyboard {
  const base = getAppBaseUrl();
  return {
    inline_keyboard: [
      [
        { text: '🎫 View Booking / មើលការកក់', url: `${base}/dashboard?bookingId=${encodeURIComponent(bookingId)}` },
        { text: '🌐 Open ParkEase / បើកកម្មវិធី', url: `${base}` },
      ],
    ],
  };
}

export function getCheckInKeyboard(bookingId: string, lotId?: string): TelegramInlineKeyboard {
  const base = getAppBaseUrl();
  return {
    inline_keyboard: [
      [
        { text: '🎫 View Booking Pass / កាតចត', url: `${base}/dashboard?bookingId=${encodeURIComponent(bookingId)}` },
        { text: '🗺️ View Location / មើលទីតាំង', url: `${base}/parking?lotId=${encodeURIComponent(lotId || '')}` },
      ],
      [
        { text: '🌐 Open ParkEase / បើកកម្មវិធី', url: `${base}` },
      ],
    ],
  };
}

export function getBookingExtensionKeyboard(bookingId: string): TelegramInlineKeyboard {
  const base = getAppBaseUrl();
  return {
    inline_keyboard: [
      [
        { text: '🎫 View Updated Pass / កាតចតថ្មី', url: `${base}/dashboard?bookingId=${encodeURIComponent(bookingId)}` },
        { text: '🌐 Open ParkEase / បើកកម្មវិធី', url: `${base}` },
      ],
    ],
  };
}

export function getPaymentNotificationKeyboard(bookingId: string, status: 'success' | 'failed'): TelegramInlineKeyboard {
  const base = getAppBaseUrl();
  if (status === 'success') {
    return {
      inline_keyboard: [
        [
          { text: '🎫 View Booking / មើលការកក់', url: `${base}/dashboard?bookingId=${encodeURIComponent(bookingId)}` },
          { text: '🌐 Open ParkEase / បើកកម្មវិធី', url: `${base}` },
        ],
      ],
    };
  }
  return {
    inline_keyboard: [
      [
        { text: '💳 Retry Payment / ទូទាត់ម្តងទៀត', url: `${base}/dashboard?action=retry_payment&bookingId=${encodeURIComponent(bookingId)}` },
        { text: '🌐 Open ParkEase / បើកកម្មវិធី', url: `${base}` },
      ],
    ],
  };
}

export function getAccountLinkedKeyboard(): TelegramInlineKeyboard {
  const base = getAppBaseUrl();
  return {
    inline_keyboard: [
      [
        { text: '🚗 View Active Bookings / មើលការកក់', url: `${base}/dashboard` },
        { text: '🌐 Open ParkEase / បើកកម្មវិធី', url: `${base}` },
      ],
    ],
  };
}

// ==========================================
// 1. BOOKING CONFIRMATION
// ==========================================
export function renderBookingConfirmation(
  p: BookingConfirmationPayload,
  lang: NotificationLanguage = 'bilingual'
): string {
  const dateStr = formatCambodiaDate(p.startTime);
  const endDateStr = formatCambodiaDate(p.endTime);
  const startStr = formatCambodiaTime(p.startTime);
  const endStr = formatCambodiaTime(p.endTime);
  const isMultiDay = dateStr !== endDateStr;
  const expiryDisplay = isMultiDay ? `${endDateStr}, ${endStr}` : endStr;
  const money = formatUsdKhr(p.totalAmountUsd);
  const durationStrEn = p.durationDisplayEn || `${p.durationHours} hr${p.durationHours > 1 ? 's' : ''}`;
  const durationStrKh = p.durationDisplayKh || `${p.durationHours} ម៉ោង`;
  const floorInfo = p.floor || p.level;
  const spaceDisplayEn = `Bay ${p.spaceNumber}${floorInfo ? ` (${floorInfo})` : ''}`;
  const spaceDisplayKh = `កន្លែង ${p.spaceNumber}${floorInfo ? ` (${floorInfo})` : ''}`;

  const paymentStatusEn = p.paymentStatus || 'Paid / Verified (NBC Bakong KHQR)';
  const paymentStatusKh = p.paymentStatus
    ? (p.paymentStatus.toLowerCase().includes('paid') ? 'បានបង់ប្រាក់រួចរាល់' : escapeHtml(p.paymentStatus))
    : 'បានបង់ប្រាក់រួចរាល់ (NBC Bakong KHQR)';

  // ALPR / Barrier support logic
  const hasAlpr = p.hasAlpr !== false;
  const reminderEn = hasAlpr
    ? `Please arrive on time and ensure that your vehicle plate matches the booking. Parking expiry reminders will be sent according to your notification settings.\n\nThe optical gate barrier will scan your license plate and open automatically upon arrival.`
    : `Please arrive on time and ensure that your vehicle plate matches the booking. Parking expiry reminders will be sent according to your notification settings.\n\nPlease present your booking reference to the parking attendant upon arrival.`;

  const reminderKh = hasAlpr
    ? `សូមអញ្ជើញមកដល់តាមម៉ោងដែលបានកក់ និងពិនិត្យឱ្យប្រាកដថា ស្លាកលេខរថយន្តត្រូវនឹងព័ត៌មានក្នុងការកក់។ ប្រព័ន្ធនឹងផ្ញើសាររំលឹកមុនពេលម៉ោងចតផុតកំណត់ ដោយផ្អែកលើការកំណត់ការជូនដំណឹងរបស់អ្នកប្រើ។\n\nរបាំងទ្វារស្វ័យប្រវត្តិនឹងស្កេនស្លាកលេខរថយន្តរបស់អ្នក និងបើកទ្វារដោយស្វ័យប្រវត្តិតាមការស្កេនស្លាកលេខ។`
    : `សូមអញ្ជើញមកដល់តាមម៉ោងដែលបានកក់ និងពិនិត្យឱ្យប្រាកដថា ស្លាកលេខរថយន្តត្រូវនឹងព័ត៌មានក្នុងការកក់។ ប្រព័ន្ធនឹងផ្ញើសាររំលឹកមុនពេលម៉ោងចតផុតកំណត់ ដោយផ្អែកលើការកំណត់ការជូនដំណឹងរបស់អ្នកប្រើ។\n\nសូមបង្ហាញលេខសម្គាល់ការកក់នេះជូនបុគ្គលិកចំណតពេលមកដល់។`;

  const greetingEn = p.driverName ? `Hello <b>${escapeHtml(p.driverName)}</b>!\n\n` : '';
  const greetingKh = p.driverName ? `សួស្តី <b>${escapeHtml(p.driverName)}</b>!\n\n` : '';

  const englishBody = [
    `${greetingEn}Your parking reservation has been confirmed.`,
    ``,
    `📍 <b>Parking Location:</b> <b>${escapeHtml(p.lotName)}</b>`,
    `📅 <b>Booking Date:</b> <b>${dateStr}</b>`,
    `🕒 <b>Start Time:</b> <b>${startStr}</b> (Cambodia Time)`,
    `⏰ <b>Expiration Time:</b> <b>${expiryDisplay}</b> (Cambodia Time)`,
    `🆔 <b>Booking ID:</b> <code>${escapeHtml(p.bookingId)}</code>`,
    `🚗 <b>Vehicle Plate:</b> <code>${escapeHtml(p.vehiclePlate)}</code>`,
    `🅿️ <b>Parking Bay:</b> <b>${escapeHtml(spaceDisplayEn)}</b>`,
    `⏱️ <b>Duration:</b> <b>${durationStrEn}</b>`,
    `💳 <b>Amount Paid:</b> <b>${money.en}</b> (${escapeHtml(paymentStatusEn)})`,
    ``,
    `Thank you for using ParkEase!`,
    ``,
    reminderEn,
  ].join('\n');

  const khmerBody = [
    `${greetingKh}ការកក់កន្លែងចតរថយន្តរបស់អ្នកត្រូវបានបញ្ជាក់ដោយជោគជ័យ។`,
    ``,
    `📍 <b>ទីតាំងចំណត៖</b> <b>${escapeHtml(p.lotName)}</b>`,
    `📅 <b>កាលបរិច្ឆេទ៖</b> <b>${dateStr}</b>`,
    `🕒 <b>ម៉ោងចាប់ផ្តើម៖</b> <b>${startStr}</b> (ម៉ោងនៅកម្ពុជា)`,
    `⏰ <b>ម៉ោងផុតកំណត់៖</b> <b>${expiryDisplay}</b> (ម៉ោងនៅកម្ពុជា)`,
    `🆔 <b>លេខសម្គាល់ការកក់៖</b> <code>${escapeHtml(p.bookingId)}</code>`,
    `🚗 <b>ស្លាកលេខរថយន្ត៖</b> <code>${escapeHtml(p.vehiclePlate)}</code>`,
    `🅿️ <b>លេខកន្លែងចត៖</b> <b>${escapeHtml(spaceDisplayKh)}</b>`,
    `⏱️ <b>រយៈពេលចត៖</b> <b>${durationStrKh}</b>`,
    `💳 <b>ទឹកប្រាក់បានបង់៖</b> <b>${money.kh}</b> (${escapeHtml(paymentStatusKh)})`,
    ``,
    `សូមអរគុណសម្រាប់ការប្រើប្រាស់ ParkEase!`,
    ``,
    reminderKh,
  ].join('\n');

  if (lang === 'en') {
    return [
      TELEGRAM_HEADER_BRAND,
      ``,
      TELEGRAM_SEPARATOR,
      ``,
      `🅿️ <b>PARKEASE — PARKING RESERVATION CONFIRMED</b>`,
      ``,
      TELEGRAM_SEPARATOR,
      ``,
      englishBody,
      ``,
      TELEGRAM_SEPARATOR,
      ``,
      TELEGRAM_FOOTER,
    ].join('\n');
  }

  if (lang === 'kh') {
    return [
      TELEGRAM_HEADER_BRAND,
      ``,
      TELEGRAM_SEPARATOR,
      ``,
      `🅿️ <b>ការបញ្ជាក់ការកក់កន្លែងចតរថយន្ត — PARKEASE</b>`,
      ``,
      TELEGRAM_SEPARATOR,
      ``,
      khmerBody,
      ``,
      TELEGRAM_SEPARATOR,
      ``,
      TELEGRAM_FOOTER,
    ].join('\n');
  }

  return buildBilingualLayout(
    '🅿️ PARKEASE — PARKING RESERVATION CONFIRMED',
    englishBody,
    khmerBody,
    'ការបញ្ជាក់ការកក់កន្លែងចតរថយន្ត'
  );
}

// ==========================================
// 2. UPCOMING EXPIRY REMINDER (15m PREMIUM EXCLUSIVE)
// ==========================================
export function render15MinReminder(
  p: ExpiryReminderPayload,
  lang: NotificationLanguage = 'bilingual'
): string {
  const endTimeStr = formatCambodiaTime(p.endTime);
  const facilityName = escapeHtml(p.lotName);
  const bayNumber = escapeHtml(p.spaceNumber);
  const bookingReference = escapeHtml(p.bookingId);
  const vehiclePlate = escapeHtml(p.vehiclePlate);

  const englishBody = [
    `Dear Premium Member,`,
    ``,
    `Your parking session will expire in <b>15 minutes</b>.`,
    ``,
    `📍 Facility: <b>${facilityName}</b>`,
    `🅿️ Parking Bay: <b>${bayNumber}</b>`,
    `🔖 Booking Reference: <code>${bookingReference}</code>`,
    `🚗 Vehicle Plate: <code>${vehiclePlate}</code>`,
    ``,
    `🕒 Expiry Time: <b>${endTimeStr}</b>`,
    `⏱️ Time Remaining: <b>15 minutes</b>`,
    ``,
    `Please prepare to leave before your parking session expires. If available, extend your booking through ParkEase to avoid an interruption.`,
  ].join('\n');

  const khmerBody = [
    `សូមគោរពសមាជិក Premium,`,
    ``,
    `ការចតរថយន្តរបស់អ្នកនឹងផុតកំណត់ក្នុងរយៈពេល <b>១៥ នាទីទៀត</b>។`,
    ``,
    `📍 ទីតាំងចំណត៖ <b>${facilityName}</b>`,
    `🅿️ លេខកន្លែងចត៖ <b>${bayNumber}</b>`,
    `🔖 លេខសម្គាល់ការកក់៖ <code>${bookingReference}</code>`,
    `🚗 ស្លាកលេខរថយន្ត៖ <code>${vehiclePlate}</code>`,
    ``,
    `🕒 ម៉ោងផុតកំណត់៖ <b>${endTimeStr}</b>`,
    `⏱️ ពេលវេលានៅសល់៖ <b>១៥ នាទី</b>`,
    ``,
    `សូមត្រៀមចាកចេញមុនពេលម៉ោងចតផុតកំណត់។ ប្រសិនបើប្រព័ន្ធអនុញ្ញាតឱ្យបន្ថែមម៉ោងចត អ្នកអាចបន្តការកក់តាមរយៈ ParkEase ដើម្បីជៀសវាងការលើសម៉ោងចត។`,
  ].join('\n');

  const benefitSection = [
    `💎 <b>PREMIUM BENEFIT | អត្ថប្រយោជន៍ Premium</b>`,
    `Smarter reminders for a smoother parking experience.`,
    `ការរំលឹកកាន់តែឆ្លាតវៃ ដើម្បីឱ្យការចតរថយន្តកាន់តែងាយស្រួល។`,
  ].join('\n');

  if (lang === 'en') {
    return [
      TELEGRAM_HEADER_BRAND,
      TELEGRAM_SEPARATOR,
      ``,
      `⏳ <b>PREMIUM PARKING REMINDER</b>`,
      `<b>15 MINUTES REMAINING</b>`,
      `<b>15-Minute Parking Expiry Reminder</b>`,
      ``,
      TELEGRAM_SEPARATOR,
      ``,
      englishBody,
      ``,
      TELEGRAM_SEPARATOR,
      ``,
      `💎 <b>PREMIUM BENEFIT</b>`,
      `Smarter reminders for a smoother parking experience.`,
      ``,
      TELEGRAM_SEPARATOR,
      ``,
      TELEGRAM_FOOTER,
    ].join('\n');
  }

  if (lang === 'kh') {
    return [
      TELEGRAM_HEADER_BRAND,
      TELEGRAM_SEPARATOR,
      ``,
      `⏳ <b>ការរំលឹកម៉ោងចត PREMIUM</b>`,
      `<b>នៅសល់ ១៥ នាទីទៀត</b>`,
      ``,
      TELEGRAM_SEPARATOR,
      ``,
      khmerBody,
      ``,
      TELEGRAM_SEPARATOR,
      ``,
      `💎 <b>អត្ថប្រយោជន៍ Premium</b>`,
      `ការរំលឹកកាន់តែឆ្លាតវៃ ដើម្បីឱ្យការចតរថយន្តកាន់តែងាយស្រួល។`,
      ``,
      TELEGRAM_SEPARATOR,
      ``,
      TELEGRAM_FOOTER,
    ].join('\n');
  }

  // Full bilingual layout strictly following requirements
  return [
    `🚘 <b>PARKEASE SMART PARKING</b>`,
    TELEGRAM_SEPARATOR,
    ``,
    `⏳ <b>PREMIUM PARKING REMINDER</b>`,
    `<b>15 MINUTES REMAINING</b>`,
    `<b>15-Minute Parking Expiry Reminder</b>`,
    ``,
    TELEGRAM_SEPARATOR,
    ``,
    `🇬🇧 <b>PART 1 — ENGLISH</b>`,
    ``,
    englishBody,
    ``,
    TELEGRAM_SEPARATOR,
    ``,
    `🇰🇭 <b>ផ្នែកទី ២ — ភាសាខ្មែរ</b>`,
    ``,
    khmerBody,
    ``,
    TELEGRAM_SEPARATOR,
    ``,
    benefitSection,
    ``,
    `ParkEase Smart Parking | Cambodia`,
  ].join('\n');
}

export const renderPremium15MinReminder = render15MinReminder;

// ==========================================
// 3. FINAL PARKING REMINDER (5-Minute Urgent Premium Exclusive)
// ==========================================
export function render5MinReminder(
  p: ExpiryReminderPayload,
  lang: NotificationLanguage = 'bilingual'
): string {
  const endTimeStr = formatCambodiaTime(p.endTime);
  const facilityName = escapeHtml(p.lotName);
  const bayNumber = escapeHtml(p.spaceNumber);
  const bookingReference = escapeHtml(p.bookingId);
  const vehiclePlate = escapeHtml(p.vehiclePlate);

  const englishBody = [
    `Dear Premium Member,`,
    ``,
    `Your parking session will expire in <b>5 minutes</b>.`,
    ``,
    `📍 Facility: <b>${facilityName}</b>`,
    `🅿️ Parking Bay: <b>${bayNumber}</b>`,
    `🔖 Booking Reference: <code>${bookingReference}</code>`,
    `🚗 Vehicle Plate: <code>${vehiclePlate}</code>`,
    ``,
    `🕒 Expiry Time: <b>${endTimeStr}</b>`,
    `⏱️ Time Remaining: <b>5 minutes</b>`,
    ``,
    `Please leave the parking space before your booking expires, or extend your booking through ParkEase if an extension is available and confirmed.`,
  ].join('\n');

  const khmerBody = [
    `សូមគោរពសមាជិក Premium,`,
    ``,
    `ការចតរថយន្តរបស់អ្នកនឹងផុតកំណត់ក្នុងរយៈពេល <b>៥ នាទីទៀត</b>។`,
    ``,
    `📍 ទីតាំងចំណត៖ <b>${facilityName}</b>`,
    `🅿️ លេខកន្លែងចត៖ <b>${bayNumber}</b>`,
    `🔖 លេខសម្គាល់ការកក់៖ <code>${bookingReference}</code>`,
    `🚗 ស្លាកលេខរថយន្ត៖ <code>${vehiclePlate}</code>`,
    ``,
    `🕒 ម៉ោងផុតកំណត់៖ <b>${endTimeStr}</b>`,
    `⏱️ ពេលវេលានៅសល់៖ <b>៥ នាទី</b>`,
    ``,
    `សូមចាកចេញពីកន្លែងចតមុនពេលការកក់ផុតកំណត់ ឬបន្ថែមម៉ោងចតតាមរយៈ ParkEase ប្រសិនបើមានជម្រើសនេះ និងការបន្ថែមម៉ោងត្រូវបានបញ្ជាក់រួចរាល់។`,
  ].join('\n');

  const memberServiceSection = [
    `💎 <b>PREMIUM MEMBER SERVICE</b>`,
    `Thank you for choosing ParkEase.`,
    `សូមអរគុណដែលបានជ្រើសរើស ParkEase។`,
  ].join('\n');

  if (lang === 'en') {
    return [
      TELEGRAM_HEADER_BRAND,
      TELEGRAM_SEPARATOR,
      ``,
      `⚠️ <b>FINAL PREMIUM REMINDER</b>`,
      `<b>ONLY 5 MINUTES LEFT (5-Minute Final Reminder)</b>`,
      ``,
      TELEGRAM_SEPARATOR,
      ``,
      englishBody,
      ``,
      TELEGRAM_SEPARATOR,
      ``,
      `💎 <b>PREMIUM MEMBER SERVICE</b>`,
      `Thank you for choosing ParkEase.`,
      ``,
      TELEGRAM_SEPARATOR,
      ``,
      TELEGRAM_FOOTER,
    ].join('\n');
  }

  if (lang === 'kh') {
    return [
      TELEGRAM_HEADER_BRAND,
      TELEGRAM_SEPARATOR,
      ``,
      `⚠️ <b>ការរំលឹកចុងក្រោយ PREMIUM</b>`,
      `<b>នៅសល់តែ ៥ នាទីប៉ុណ្ណោះ</b>`,
      ``,
      TELEGRAM_SEPARATOR,
      ``,
      khmerBody,
      ``,
      TELEGRAM_SEPARATOR,
      ``,
      `💎 <b>សេវាកម្មសមាជិក PREMIUM</b>`,
      `សូមអរគុណដែលបានជ្រើសរើស ParkEase។`,
      ``,
      TELEGRAM_SEPARATOR,
      ``,
      TELEGRAM_FOOTER,
    ].join('\n');
  }

  // Full bilingual layout strictly following requirements
  return [
    `🚘 <b>PARKEASE SMART PARKING</b>`,
    TELEGRAM_SEPARATOR,
    ``,
    `⚠️ <b>FINAL PREMIUM REMINDER</b>`,
    `<b>ONLY 5 MINUTES LEFT (5-Minute Final Reminder)</b>`,
    ``,
    TELEGRAM_SEPARATOR,
    ``,
    `🇬🇧 <b>PART 1 — ENGLISH</b>`,
    ``,
    englishBody,
    ``,
    TELEGRAM_SEPARATOR,
    ``,
    `🇰🇭 <b>ផ្នែកទី ២ — ភាសាខ្មែរ</b>`,
    ``,
    khmerBody,
    ``,
    TELEGRAM_SEPARATOR,
    ``,
    memberServiceSection,
    ``,
    `ParkEase Smart Parking | Cambodia`,
  ].join('\n');
}

export const renderPremium5MinReminder = render5MinReminder;

// ==========================================
// 4. PARKING TIME EXPIRED / OVERDUE ALERT
// ==========================================
export function renderDriverOverstayAlert(
  p: OverstayAlertPayload,
  lang: NotificationLanguage = 'bilingual'
): string {
  const feeMoney = formatUsdKhr(p.overstayFeeUsd);
  const expiryStr = p.endTime ? formatCambodiaTime(p.endTime) : 'Scheduled Window';

  const englishBody = [
    `Overstay Warning Notice: The booked parking period has expired and your vehicle remains parked beyond the grace period.`,
    ``,
    `📍 <b>PARKING INFORMATION</b>`,
    `• Facility: <b>${escapeHtml(p.lotName)}</b>`,
    `• Parking Bay: <b>Bay ${escapeHtml(p.spaceNumber)}</b>`,
    `• Booking Reference: <code>${escapeHtml(p.bookingId)}</code>`,
    `• Vehicle Plate: <code>${escapeHtml(p.vehiclePlate)}</code>`,
    ``,
    `🕒 <b>OVERSTAY DETAILS</b>`,
    `• Expiry Time: <b>${expiryStr}</b>`,
    `• Elapsed Overdue Time: <b>+${p.overstayMinutes} minutes</b>`,
    ``,
    `💳 <b>PAYMENT DETAILS</b>`,
    `• Applicable Overstay Charge: <b>${feeMoney.en}</b>`,
    `• Settlement Status: <b>Pending Payment</b>`,
    ``,
    `⚠️ <b>IMPORTANT REMINDER</b>`,
    `Please return to your vehicle and exit the parking facility immediately. You may settle the outstanding fee directly in the ParkEase app or at the exit barrier. Facility management has been notified.`,
  ].join('\n');

  const khmerBody = [
    `សេចក្តីជូនដំណឹងលើសម៉ោងចតរថយន្ត៖ ការកក់កន្លែងចតរថយន្តរបស់អ្នកបានផុតកំណត់ ហើយរថយន្តរបស់អ្នកនៅតែបន្តចតហួសរយៈពេលអនុគ្រោះ។`,
    ``,
    `📍 <b>ព័ត៌មានអំពីចំណត</b>`,
    `• ទីតាំងចំណត៖ <b>${escapeHtml(p.lotName)}</b>`,
    `• លេខកន្លែងចត៖ <b>Bay ${escapeHtml(p.spaceNumber)}</b>`,
    `• លេខសម្គាល់ការកក់៖ <code>${escapeHtml(p.bookingId)}</code>`,
    `• ស្លាកលេខរថយន្ត៖ <code>${escapeHtml(p.vehiclePlate)}</code>`,
    ``,
    `🕒 <b>ព័ត៌មានលើសម៉ោង</b>`,
    `• ម៉ោងផុតកំណត់៖ <b>${expiryStr}</b>`,
    `• រយៈពេលលើសម៉ោង៖ <b>+${p.overstayMinutes} នាទី</b>`,
    ``,
    `💳 <b>ព័ត៌មានអំពីការទូទាត់</b>`,
    `• ថ្លៃលើសម៉ោងអនុវត្ត៖ <b>${feeMoney.kh}</b>`,
    `• ស្ថានភាពទូទាត់៖ <b>រង់ចាំការទូទាត់</b>`,
    ``,
    `⚠️ <b>ការរំលឹកសំខាន់ៗ</b>`,
    `សូមត្រឡប់ទៅកាន់រថយន្ត និងបើកចេញពីចំណតជាបន្ទាន់។ លោកអ្នកអាចទូទាត់ថ្លៃលើសម៉ោងក្នុងកម្មវិធី ParkEase ឬនៅច្រករបាំងទ្វារចេញ។ ប្រព័ន្ធបានជូនដំណឹងដល់អ្នកគ្រប់គ្រងចំណតរួចហើយ។`,
  ].join('\n');

  if (lang === 'en') {
    return [
      TELEGRAM_HEADER_BRAND,
      ``,
      TELEGRAM_SEPARATOR,
      ``,
      `🚨 <b>PARKING TIME EXPIRED</b>`,
      `<b>Overstay Warning Notice</b>`,
      ``,
      TELEGRAM_SEPARATOR,
      ``,
      englishBody,
      ``,
      TELEGRAM_SEPARATOR,
      ``,
      TELEGRAM_FOOTER,
    ].join('\n');
  }

  if (lang === 'kh') {
    return [
      TELEGRAM_HEADER_BRAND,
      ``,
      TELEGRAM_SEPARATOR,
      ``,
      `🚨 <b>ការចតរថយន្តបានផុតម៉ោង</b>`,
      `<b>សេចក្តីជូនដំណឹងលើសម៉ោងចតរថយន្ត</b>`,
      ``,
      TELEGRAM_SEPARATOR,
      ``,
      khmerBody,
      ``,
      TELEGRAM_SEPARATOR,
      ``,
      TELEGRAM_FOOTER,
    ].join('\n');
  }

  return buildBilingualLayout(
    '🚨 PARKING TIME EXPIRED',
    englishBody,
    khmerBody,
    'ការចតរថយន្តបានផុតម៉ោង'
  );
}

// Session Expired & Grace Period Active
export function renderGracePeriodActive(
  p: ExpiryReminderPayload,
  lang: NotificationLanguage = 'bilingual'
): string {
  const endTimeStr = formatCambodiaTime(p.endTime);
  const grace = p.gracePeriodMinutes || 10;

  const englishBody = [
    `Your paid parking session has ended. The facility grace period is now active.`,
    ``,
    `📍 <b>PARKING INFORMATION</b>`,
    `• Facility: <b>${escapeHtml(p.lotName)}</b>`,
    `• Parking Bay: <b>Bay ${escapeHtml(p.spaceNumber)}</b>`,
    `• Booking Reference: <code>${escapeHtml(p.bookingId)}</code>`,
    `• Vehicle Plate: <code>${escapeHtml(p.vehiclePlate)}</code>`,
    ``,
    `🕒 <b>BOOKING SCHEDULE</b>`,
    `• Paid Expiry Time: <b>${endTimeStr}</b>`,
    `• Grace Period Duration: <b>${grace} minutes</b>`,
    ``,
    `⚠️ <b>IMPORTANT REMINDER</b>`,
    `Please proceed to the exit barrier before the grace period ends. Vehicles remaining past the grace period will incur overstay charges.`,
  ].join('\n');

  const khmerBody = [
    `ពេលវេលាចតដែលបានបង់ប្រាក់បានបញ្ចប់ហើយ។ រយៈពេលអនុគ្រោះកំពុងដំណើរការ។`,
    ``,
    `📍 <b>ព័ត៌មានអំពីចំណត</b>`,
    `• ទីតាំងចំណត៖ <b>${escapeHtml(p.lotName)}</b>`,
    `• លេខកន្លែងចត៖ <b>Bay ${escapeHtml(p.spaceNumber)}</b>`,
    `• លេខសម្គាល់ការកក់៖ <code>${escapeHtml(p.bookingId)}</code>`,
    `• ស្លាកលេខរថយន្ត៖ <code>${escapeHtml(p.vehiclePlate)}</code>`,
    ``,
    `🕒 <b>កាលវិភាគនៃការកក់</b>`,
    `• ម៉ោងផុតកំណត់ដែលបានបង់៖ <b>${endTimeStr}</b>`,
    `• រយៈពេលអនុគ្រោះ៖ <b>${grace} នាទី</b>`,
    ``,
    `⚠️ <b>ការរំលឹកសំខាន់ៗ</b>`,
    `សូមបើករថយន្តទៅកាន់ច្រកចេញមុនពេលផុតរយៈពេលអនុគ្រោះ។ រថយន្តដែលបន្តចតហួសរយៈពេលអនុគ្រោះនឹងត្រូវគិតថ្លៃលើសម៉ោងដោយស្វ័យប្រវត្តិ។`,
  ].join('\n');

  return buildBilingualLayout(
    '🚨 PARKING TIME EXPIRED',
    englishBody,
    khmerBody,
    'ការចតរថយន្តបានផុតម៉ោង'
  );
}

export function renderSessionExpired(
  p: ExpiryReminderPayload,
  lang: NotificationLanguage = 'bilingual'
): string {
  return renderGracePeriodActive(p, lang);
}

// Facility Operations Alert
export function renderOperatorOverstayAlert(
  p: OverstayAlertPayload,
  lang: NotificationLanguage = 'bilingual'
): string {
  const feeDisplay = `$${p.overstayFeeUsd.toFixed(2)}`;
  const priorityEmoji = p.priority === 'critical' ? '🔴 CRITICAL' : p.priority === 'high' ? '🟠 HIGH' : '🟡 MEDIUM';
  const presenceDisplay = p.presenceStatus === 'confirmed_present' ? 'Confirmed Present (ALPR/Sensor)' : 'Unverified (Attendant Check Needed)';

  return (
    `🚨 <b>FACILITY OVERSTAY ALERT — [${priorityEmoji}]</b>\n` +
    `━━━━━━━━━━━━━━━━━━━━\n` +
    `🏢 <b>Facility:</b> ${escapeHtml(p.lotName)}\n` +
    `🅿️ <b>Bay / Zone:</b> ${escapeHtml(p.spaceNumber)} ${p.zone ? `(${escapeHtml(p.zone)})` : ''}\n` +
    `🚗 <b>Vehicle Plate:</b> <code>${escapeHtml(p.vehiclePlate)}</code>\n` +
    `👤 <b>Driver:</b> ${escapeHtml(p.driverName)} ${p.driverPhone ? `(${escapeHtml(p.driverPhone)})` : ''}\n` +
    `⏱️ <b>Overdue:</b> +${p.overstayMinutes} minutes\n` +
    `📡 <b>Telemetry:</b> ${presenceDisplay}\n` +
    `💵 <b>Accrued Penalty:</b> ${feeDisplay}\n` +
    `🔖 <b>Alert Ref:</b> <code>${escapeHtml(p.alertId || p.sessionId)}</code>\n` +
    `━━━━━━━━━━━━━━━━━━━━\n` +
    `<b>Action Required:</b> Verify vehicle presence, notify driver, or record gate exit via Operator Dashboard.`
  );
}

// ==========================================
// 5. BOOKING EXTENSION CONFIRMATION
// ==========================================
export function renderBookingExtension(
  p: BookingExtensionPayload,
  lang: NotificationLanguage = 'bilingual'
): string {
  const prevEndStr = formatCambodiaDateTime(p.previousEndTime);
  const newEndStr = formatCambodiaDateTime(p.newEndTime);
  const costMoney = formatUsdKhr(p.additionalCostUsd);
  const addedDurationEn = p.addedDurationDisplayEn || `+${p.addedHours} hr${p.addedHours > 1 ? 's' : ''}`;
  const addedDurationKh = p.addedDurationDisplayKh || `+${p.addedHours} ម៉ោង`;

  const englishBody = [
    `Your parking session has been extended successfully.`,
    ``,
    `📍 <b>PARKING INFORMATION</b>`,
    `• Facility: <b>${escapeHtml(p.lotName)}</b>`,
    `• Parking Bay: <b>Bay ${escapeHtml(p.spaceNumber)}</b>`,
    `• Booking Reference: <code>${escapeHtml(p.bookingId)}</code>`,
    `• Vehicle Plate: <code>${escapeHtml(p.vehiclePlate)}</code>`,
    ``,
    `🕒 <b>BOOKING SCHEDULE</b>`,
    `• Extension Added: <b>${addedDurationEn}</b>`,
    `• Previous Expiry Time: <b>${prevEndStr}</b>`,
    `• New Expiry Time: <b>${newEndStr}</b>`,
    ``,
    `💳 <b>PAYMENT DETAILS</b>`,
    `• Additional Amount Paid: <b>${costMoney.en}</b>`,
    `• Payment Status: <b>Paid / Verified</b>`,
    ``,
    `⚠️ <b>IMPORTANT REMINDER</b>`,
    `Your barrier exit authorization and grace period have been updated with your new schedule. No further action is required.`,
  ].join('\n');

  const khmerBody = [
    `ការបន្ថែមម៉ោងចតរថយន្តរបស់អ្នកត្រូវបានអនុម័តដោយជោគជ័យ។`,
    ``,
    `📍 <b>ព័ត៌មានអំពីចំណត</b>`,
    `• ទីតាំងចំណត៖ <b>${escapeHtml(p.lotName)}</b>`,
    `• លេខកន្លែងចត៖ <b>Bay ${escapeHtml(p.spaceNumber)}</b>`,
    `• លេខសម្គាល់ការកក់៖ <code>${escapeHtml(p.bookingId)}</code>`,
    `• ស្លាកលេខរថយន្ត៖ <code>${escapeHtml(p.vehiclePlate)}</code>`,
    ``,
    `🕒 <b>កាលវិភាគនៃការកក់</b>`,
    `• រយៈពេលបន្ថែម៖ <b>${addedDurationKh}</b>`,
    `• ម៉ោងផុតកំណត់មុន៖ <b>${prevEndStr}</b>`,
    `• ម៉ោងផុតកំណត់ថ្មី៖ <b>${newEndStr}</b>`,
    ``,
    `💳 <b>ព័ត៌មានអំពីការទូទាត់</b>`,
    `• ទឹកប្រាក់បង់បន្ថែម៖ <b>${costMoney.kh}</b>`,
    `• ស្ថានភាពការទូទាត់៖ <b>បានបង់ប្រាក់រួចរាល់</b>`,
    ``,
    `⚠️ <b>ការរំលឹកសំខាន់ៗ</b>`,
    `សិទ្ធិបើករបាំងទ្វារចេញ និងរយៈពេលអនុគ្រោះត្រូវបានកែសម្រួលតាមម៉ោងថ្មីរបស់អ្នករួចរាល់ហើយ។ លោកអ្នកមិនចាំបាច់ធ្វើអ្វីបន្ថែមទៀតទេ។`,
  ].join('\n');

  if (lang === 'en') {
    return [
      TELEGRAM_HEADER_BRAND,
      ``,
      TELEGRAM_SEPARATOR,
      ``,
      `🔄 <b>PARKING TIME EXTENDED</b>`,
      `<b>Parking Extension Confirmed</b>`,
      ``,
      TELEGRAM_SEPARATOR,
      ``,
      englishBody,
      ``,
      TELEGRAM_SEPARATOR,
      ``,
      TELEGRAM_FOOTER,
    ].join('\n');
  }

  if (lang === 'kh') {
    return [
      TELEGRAM_HEADER_BRAND,
      ``,
      TELEGRAM_SEPARATOR,
      ``,
      `🔄 <b>ម៉ោងចតត្រូវបានបន្ថែម</b>`,
      `<b>ការបន្ថែមម៉ោងចតបានជោគជ័យ</b>`,
      ``,
      TELEGRAM_SEPARATOR,
      ``,
      khmerBody,
      ``,
      TELEGRAM_SEPARATOR,
      ``,
      TELEGRAM_FOOTER,
    ].join('\n');
  }

  return buildBilingualLayout(
    '🔄 PARKING TIME EXTENDED',
    englishBody,
    khmerBody,
    'ម៉ោងចតត្រូវបានបន្ថែម'
  );
}

// ==========================================
// 6. BOOKING CANCELLATION NOTICE
// ==========================================
export function renderBookingCancellation(
  p: BookingCancellationPayload,
  lang: NotificationLanguage = 'bilingual'
): string {
  const dateStr = formatCambodiaDate(p.scheduledStartTime);
  const startStr = formatCambodiaTime(p.scheduledStartTime);
  const originalMoney = formatUsdKhr(p.totalPaidUsd);
  const refundMoney = formatUsdKhr(p.refundAmountUsd);

  const refundStatusEn = p.refundAmountUsd > 0
    ? 'Verified & Initiated (1-3 business days)'
    : 'Non-refundable per policy';
  const refundStatusKh = p.refundAmountUsd > 0
    ? 'បានផ្ទៀងផ្ទាត់ និងចាប់ផ្តើមដំណើរការ (១-៣ ថ្ងៃនៃថ្ងៃធ្វើការ)'
    : 'មិនអាចបង្វិលសងបានស្របតាមគោលការណ៍';

  const policyEn = p.policyNote || 'Refunds are returned to the original payment method within 1 to 3 business days.';
  const policyKh = p.policyNote
    ? 'ប្រាក់បង្វិលសងត្រូវបានផ្ញើត្រឡប់ទៅមធ្យោបាយទូទាត់ដើមក្នុងរយៈពេល ១ ទៅ ៣ ថ្ងៃនៃថ្ងៃធ្វើការ។'
    : 'ប្រាក់បង្វិលសងត្រូវបានផ្ញើត្រឡប់ទៅមធ្យោបាយទូទាត់ដើមក្នុងរយៈពេល ១ ទៅ ៣ ថ្ងៃនៃថ្ងៃធ្វើការ។';

  const englishBody = [
    `Your parking reservation cancellation has been confirmed.`,
    ``,
    `📍 <b>PARKING INFORMATION</b>`,
    `• Facility: <b>${escapeHtml(p.lotName)}</b>`,
    `• Parking Bay: <b>Bay ${escapeHtml(p.spaceNumber)}</b>`,
    `• Booking Reference: <code>${escapeHtml(p.bookingId)}</code>`,
    `• Vehicle Plate: <code>${escapeHtml(p.vehiclePlate)}</code>`,
    ``,
    `🕒 <b>CANCELLATION DETAILS</b>`,
    `• Scheduled Date: <b>${dateStr}</b>`,
    `• Scheduled Start: <b>${startStr}</b>`,
    `• Cancellation Status: <b>Confirmed</b>`,
    ``,
    `💳 <b>PAYMENT DETAILS</b>`,
    `• Original Amount Paid: <b>${originalMoney.en}</b>`,
    `• Verified Refund Amount (${p.refundPercentage}%): <b>${refundMoney.en}</b>`,
    `• Refund Status: <b>${escapeHtml(refundStatusEn)}</b>`,
    ``,
    `⚠️ <b>IMPORTANT REMINDER</b>`,
    `The reserved bay has been released. ${escapeHtml(policyEn)}`,
  ].join('\n');

  const khmerBody = [
    `ការលុបចោលការកក់កន្លែងចតរថយន្តរបស់អ្នកត្រូវបានបញ្ជាក់រួចរាល់។`,
    ``,
    `📍 <b>ព័ត៌មានអំពីចំណត</b>`,
    `• ទីតាំងចំណត៖ <b>${escapeHtml(p.lotName)}</b>`,
    `• លេខកន្លែងចត៖ <b>Bay ${escapeHtml(p.spaceNumber)}</b>`,
    `• លេខសម្គាល់ការកក់៖ <code>${escapeHtml(p.bookingId)}</code>`,
    `• ស្លាកលេខរថយន្ត៖ <code>${escapeHtml(p.vehiclePlate)}</code>`,
    ``,
    `🕒 <b>ព័ត៌មានការលុបចោល</b>`,
    `• កាលបរិច្ឆេទចត៖ <b>${dateStr}</b>`,
    `• ម៉ោងចាប់ផ្តើម៖ <b>${startStr}</b>`,
    `• ស្ថានភាពលុបចោល៖ <b>បានបញ្ជាក់ជោគជ័យ</b>`,
    ``,
    `💳 <b>ព័ត៌មានអំពីការទូទាត់</b>`,
    `• ទឹកប្រាក់ដើមបានបង់៖ <b>${originalMoney.kh}</b>`,
    `• ប្រាក់បង្វិលសង (${p.refundPercentage}%)៖ <b>${refundMoney.kh}</b>`,
    `• ស្ថានភាពប្រាក់បង្វិល៖ <b>${escapeHtml(refundStatusKh)}</b>`,
    ``,
    `⚠️ <b>ការរំលឹកសំខាន់ៗ</b>`,
    `កន្លែងចតត្រូវបានបើកឱ្យអ្នកដទៃកក់ឡើងវិញ។ ${escapeHtml(policyKh)}`,
  ].join('\n');

  if (lang === 'en') {
    return [
      TELEGRAM_HEADER_BRAND,
      ``,
      TELEGRAM_SEPARATOR,
      ``,
      `❌ <b>BOOKING CANCELLED</b>`,
      `<b>Booking Cancellation Notice</b>`,
      ``,
      TELEGRAM_SEPARATOR,
      ``,
      englishBody,
      ``,
      TELEGRAM_SEPARATOR,
      ``,
      TELEGRAM_FOOTER,
    ].join('\n');
  }

  if (lang === 'kh') {
    return [
      TELEGRAM_HEADER_BRAND,
      ``,
      TELEGRAM_SEPARATOR,
      ``,
      `❌ <b>ការកក់ត្រូវបានលុបចោល</b>`,
      `<b>ការលុបចោលការកក់បានជោគជ័យ</b>`,
      ``,
      TELEGRAM_SEPARATOR,
      ``,
      khmerBody,
      ``,
      TELEGRAM_SEPARATOR,
      ``,
      TELEGRAM_FOOTER,
    ].join('\n');
  }

  return buildBilingualLayout(
    '❌ BOOKING CANCELLED',
    englishBody,
    khmerBody,
    'ការកក់ត្រូវបានលុបចោល'
  );
}

// ==========================================
// 7. REFUND NOTIFICATION (REFUND UPDATE)
// ==========================================
export function renderRefundNotification(
  p: RefundNotificationPayload,
  lang: NotificationLanguage = 'bilingual'
): string {
  const originalMoney = formatUsdKhr(p.originalAmountUsd);
  const refundMoney = formatUsdKhr(p.refundAmountUsd);
  const deductionUsd = p.deductionAmountUsd !== undefined
    ? p.deductionAmountUsd
    : Math.max(0, p.originalAmountUsd - p.refundAmountUsd);
  const deductionMoney = formatUsdKhr(deductionUsd);

  let statusEn = 'Pending Verification';
  let statusKh = 'រង់ចាំការផ្ទៀងផ្ទាត់';
  let noticeEn = 'Your refund request has been received and is pending accounting review.';
  let noticeKh = 'សំណើសងប្រាក់របស់អ្នកត្រូវបានទទួល និងកំពុងរង់ចាំការត្រួតពិនិត្យគណនេយ្យ។';

  if (p.status === 'processing') {
    statusEn = 'Processing via Payment Network';
    statusKh = 'កំពុងដំណើរការតាមប្រព័ន្ធទូទាត់';
    noticeEn = 'Your refund is actively processing. Please allow 1 to 3 business days for funds to appear in your account.';
    noticeKh = 'ប្រាក់បង្វិលសងរបស់អ្នកកំពុងស្ថិតក្នុងដំណើរការផ្ទេរ។ សូមរង់ចាំ ១ ទៅ ៣ ថ្ងៃនៃថ្ងៃធ្វើការ ដើម្បីឱ្យប្រាក់ចូលគណនីរបស់អ្នក។';
  } else if (p.status === 'completed') {
    statusEn = 'Completed / Sent to Provider';
    statusKh = 'បានបញ្ចប់ / ផ្ញើទៅធនាគាររួចរាល់';
    noticeEn = 'The refund transaction has been completed successfully and dispatched to your original payment provider.';
    noticeKh = 'ប្រតិបត្តិការសងប្រាក់ត្រូវបានបញ្ចប់ដោយជោគជ័យ និងបានបញ្ជូនទៅកាន់ស្ថាប័នទូទាត់ដើមរបស់អ្នករួចរាល់។';
  } else if (p.status === 'declined') {
    statusEn = 'Declined / Non-refundable';
    statusKh = 'បដិសេធ / មិនអាចបង្វិលសងបាន';
    noticeEn = `Refund could not be approved: ${p.reason || 'Requested after non-refundable session window.'}`;
    noticeKh = `មិនអាចអនុម័តការសងប្រាក់បានទេ៖ ${p.reason || 'ការស្នើសុំធ្វើឡើងហួសកាលកំណត់ដែលបានកំណត់។'}`;
  }

  const englishBody = [
    `An update regarding your parking refund is available.`,
    ``,
    `📍 <b>PARKING INFORMATION</b>`,
    `• Facility: <b>${escapeHtml(p.lotName)}</b>`,
    `• Booking Reference: <code>${escapeHtml(p.bookingId)}</code>`,
    ...(p.vehiclePlate ? [`• Vehicle Plate: <code>${escapeHtml(p.vehiclePlate)}</code>`] : []),
    ``,
    `💳 <b>PAYMENT DETAILS</b>`,
    `• Original Amount Paid: <b>${originalMoney.en}</b>`,
    `• Applicable Deduction: <b>${deductionMoney.en}</b>`,
    `• Refund Amount: <b>${refundMoney.en}</b>`,
    `• Refund Status: <b>${escapeHtml(statusEn)}</b>`,
    ``,
    `⚠️ <b>IMPORTANT REMINDER</b>`,
    noticeEn,
  ].join('\n');

  const khmerBody = [
    `ព័ត៌មានបច្ចុប្បន្នភាពអំពីការសងប្រាក់ថ្លៃចតរថយន្តរបស់អ្នកត្រូវបានធ្វើបច្ចុប្បន្នភាព។`,
    ``,
    `📍 <b>ព័ត៌មានអំពីចំណត</b>`,
    `• ទីតាំងចំណត៖ <b>${escapeHtml(p.lotName)}</b>`,
    `• លេខសម្គាល់ការកក់៖ <code>${escapeHtml(p.bookingId)}</code>`,
    ...(p.vehiclePlate ? [`• ស្លាកលេខរថយន្ត៖ <code>${escapeHtml(p.vehiclePlate)}</code>`] : []),
    ``,
    `💳 <b>ព័ត៌មានអំពីការទូទាត់</b>`,
    `• ទឹកប្រាក់ដើមបានបង់៖ <b>${originalMoney.kh}</b>`,
    `• ការកាត់កងថ្លៃសេវា៖ <b>${deductionMoney.kh}</b>`,
    `• ចំនួនប្រាក់ត្រូវបង្វិលសង៖ <b>${refundMoney.kh}</b>`,
    `• ស្ថានភាពប្រាក់បង្វិល៖ <b>${escapeHtml(statusKh)}</b>`,
    ``,
    `⚠️ <b>ការរំលឹកសំខាន់ៗ</b>`,
    noticeKh,
  ].join('\n');

  return buildBilingualLayout(
    '💳 REFUND UPDATE',
    englishBody,
    khmerBody,
    'បច្ចុប្បន្នភាពអំពីការសងប្រាក់'
  );
}

// ==========================================
// 8. CHECK-IN CONFIRMATION
// ==========================================
export function renderCheckInConfirmation(
  p: CheckInPayload,
  lang: NotificationLanguage = 'bilingual'
): string {
  const checkInStr = formatCambodiaDateTime(p.checkInTime);
  const endStr = formatCambodiaDateTime(p.endTime);
  const spaceDisplay = `Bay ${p.spaceNumber}${p.level ? ` (${p.level})` : ''}`;

  const englishBody = [
    `Your vehicle has checked in at the parking facility.`,
    ``,
    `📍 <b>PARKING INFORMATION</b>`,
    `• Facility: <b>${escapeHtml(p.lotName)}</b>`,
    `• Parking Bay: <b>${escapeHtml(spaceDisplay)}</b>`,
    `• Booking Reference: <code>${escapeHtml(p.bookingId)}</code>`,
    `• Vehicle Plate: <code>${escapeHtml(p.vehiclePlate)}</code>`,
    ``,
    `🕒 <b>BOOKING SCHEDULE</b>`,
    `• Check-In Time: <b>${checkInStr}</b>`,
    `• Expiry Time: <b>${endStr}</b>`,
    ``,
    `⚠️ <b>IMPORTANT REMINDER</b>`,
    `Please park within the markings of your assigned bay. You will receive automatic reminder alerts 15 minutes and 5 minutes before your parking session expires.`,
  ].join('\n');

  const khmerBody = [
    `រថយន្តរបស់អ្នកបានចូលចតនៅចំណតដោយជោគជ័យ។`,
    ``,
    `📍 <b>ព័ត៌មានអំពីចំណត</b>`,
    `• ទីតាំងចំណត៖ <b>${escapeHtml(p.lotName)}</b>`,
    `• លេខកន្លែងចត៖ <b>${escapeHtml(spaceDisplay)}</b>`,
    `• លេខសម្គាល់ការកក់៖ <code>${escapeHtml(p.bookingId)}</code>`,
    `• ស្លាកលេខរថយន្ត៖ <code>${escapeHtml(p.vehiclePlate)}</code>`,
    ``,
    `🕒 <b>កាលវិភាគនៃការកក់</b>`,
    `• ម៉ោងចូលចត៖ <b>${checkInStr}</b>`,
    `• ម៉ោងផុតកំណត់៖ <b>${endStr}</b>`,
    ``,
    `⚠️ <b>ការរំលឹកសំខាន់ៗ</b>`,
    `សូមចតរថយន្តឱ្យបានត្រឹមត្រូវក្នុងគំនូសកន្លែងដែលបានកំណត់។ ប្រព័ន្ធនឹងផ្ញើសាររំលឹកស្វ័យប្រវត្តិចំនួន ១៥ នាទី និង ៥ នាទី មុនពេលផុតម៉ោងចត។`,
  ].join('\n');

  return buildBilingualLayout(
    '🅿️ CHECK-IN CONFIRMED',
    englishBody,
    khmerBody,
    'ការចូលចតត្រូវបានបញ្ជាក់'
  );
}

// ==========================================
// 9. PAYMENT NOTIFICATION (SUCCESS / FAILURE)
// ==========================================
export function renderPaymentNotification(
  p: PaymentNotificationPayload,
  lang: NotificationLanguage = 'bilingual'
): string {
  const money = formatUsdKhr(p.amountUsd);

  if (p.status === 'success') {
    const englishBody = [
      `Your payment has been successfully processed.`,
      ``,
      `📍 <b>PARKING INFORMATION</b>`,
      `• Facility: <b>${escapeHtml(p.lotName)}</b>`,
      ...(p.spaceNumber ? [`• Parking Bay: <b>Bay ${escapeHtml(p.spaceNumber)}</b>`] : []),
      ...(p.vehiclePlate ? [`• Vehicle Plate: <code>${escapeHtml(p.vehiclePlate)}</code>`] : []),
      ``,
      `💳 <b>PAYMENT DETAILS</b>`,
      `• Payment Amount: <b>${money.en}</b>`,
      `• Payment Method: <b>${escapeHtml(p.paymentMethod)}</b>`,
      `• Transaction Reference: <code>${escapeHtml(p.transactionRef)}</code>`,
      `• Booking Reference: <code>${escapeHtml(p.bookingId)}</code>`,
      `• Payment Status: <b>Completed / Verified</b>`,
      ``,
      `⚠️ <b>IMPORTANT REMINDER</b>`,
      `Your transaction is complete. Your digital parking pass and barrier gate access are active.`,
    ].join('\n');

    const khmerBody = [
      `ការទូទាត់ប្រាក់របស់អ្នកទទួលបានជោគជ័យ។`,
      ``,
      `📍 <b>ព័ត៌មានអំពីចំណត</b>`,
      `• ទីតាំងចំណត៖ <b>${escapeHtml(p.lotName)}</b>`,
      ...(p.spaceNumber ? [`• លេខកន្លែងចត៖ <b>Bay ${escapeHtml(p.spaceNumber)}</b>`] : []),
      ...(p.vehiclePlate ? [`• ស្លាកលេខរថយន្ត៖ <code>${escapeHtml(p.vehiclePlate)}</code>`] : []),
      ``,
      `💳 <b>ព័ត៌មានអំពីការទូទាត់</b>`,
      `• ទឹកប្រាក់បានទូទាត់៖ <b>${money.kh}</b>`,
      `• មធ្យោបាយទូទាត់៖ <b>${escapeHtml(p.paymentMethod)}</b>`,
      `• លេខយោងប្រតិបត្តិការ៖ <code>${escapeHtml(p.transactionRef)}</code>`,
      `• លេខសម្គាល់ការកក់៖ <code>${escapeHtml(p.bookingId)}</code>`,
      `• ស្ថានភាពការទូទាត់៖ <b>បានបញ្ចប់ / ផ្ទៀងផ្ទាត់រួចរាល់</b>`,
      ``,
      `⚠️ <b>ការរំលឹកសំខាន់ៗ</b>`,
      `ប្រតិបត្តិការរបស់អ្នកបានបញ្ចប់សព្វគ្រប់។ កាតចតឌីជីថល និងសិទ្ធិចេញចូលរបាំងទ្វារត្រូវបានធ្វើឱ្យសកម្ម។`,
    ].join('\n');

    return buildBilingualLayout(
      '💳 PAYMENT CONFIRMED',
      englishBody,
      khmerBody,
      'ការទូទាត់ត្រូវបានបញ្ជាក់ជោគជ័យ'
    );
  }

  // Payment Failure
  const englishBody = [
    `Your payment could not be processed.`,
    ``,
    `📍 <b>PARKING INFORMATION</b>`,
    `• Facility: <b>${escapeHtml(p.lotName)}</b>`,
    `• Booking Reference: <code>${escapeHtml(p.bookingId)}</code>`,
    ``,
    `💳 <b>PAYMENT DETAILS</b>`,
    `• Attempted Amount: <b>${money.en}</b>`,
    `• Payment Method: <b>${escapeHtml(p.paymentMethod)}</b>`,
    `• Failure Reason: <b>${escapeHtml(p.failureReason || 'Declined by financial provider')}</b>`,
    `• Payment Status: <b>Failed</b>`,
    ``,
    `⚠️ <b>IMPORTANT REMINDER</b>`,
    `Please open the ParkEase app to retry payment using Bakong KHQR, ABA PAY, or credit card to maintain your parking reservation.`,
  ].join('\n');

  const khmerBody = [
    `ការទូទាត់ប្រាក់របស់អ្នកមិនអាចដំណើរការបានទេ។`,
    ``,
    `📍 <b>ព័ត៌មានអំពីចំណត</b>`,
    `• ទីតាំងចំណត៖ <b>${escapeHtml(p.lotName)}</b>`,
    `• លេខសម្គាល់ការកក់៖ <code>${escapeHtml(p.bookingId)}</code>`,
    ``,
    `💳 <b>ព័ត៌មានអំពីការទូទាត់</b>`,
    `• ចំនួនទឹកប្រាក់ព្យាយាមទូទាត់៖ <b>${money.kh}</b>`,
    `• មធ្យោបាយទូទាត់៖ <b>${escapeHtml(p.paymentMethod)}</b>`,
    `• មូលហេតុមិនជោគជ័យ៖ <b>${escapeHtml(p.failureReason || 'ការបដិសេធពីស្ថាប័នហិរញ្ញវត្ថុ')}</b>`,
    `• ស្ថានភាពការទូទាត់៖ <b>មិនជោគជ័យ</b>`,
    ``,
    `⚠️ <b>ការរំលឹកសំខាន់ៗ</b>`,
    `សូមបើកកម្មវិធី ParkEase ដើម្បីព្យាយាមទូទាត់ម្តងទៀតតាមរយៈ Bakong KHQR, ABA PAY ឬកាតឥណទាន ដើម្បីរក្សាការកក់របស់អ្នក។`,
  ].join('\n');

  return buildBilingualLayout(
    '⚠️ PAYMENT FAILED',
    englishBody,
    khmerBody,
    'ការទូទាត់មិនជោគជ័យ'
  );
}

// ==========================================
// 10. TELEGRAM ACCOUNT LINKED CONFIRMATION
// ==========================================
export function renderAccountLinked(
  p: AccountLinkedPayload,
  lang: NotificationLanguage = 'bilingual'
): string {
  if (p.role === 'operator') {
    return (
      `🏢 <b>OPERATOR DISPATCH LINKED / ភ្ជាប់ប្រព័ន្ធគ្រប់គ្រងចំណត</b>\n` +
      `━━━━━━━━━━━━━━━━━━━━\n` +
      `This Telegram chat has been successfully linked to facility operations.\n` +
      `• <b>Operator ID:</b> <code>${escapeHtml(p.operatorId || 'All facilities')}</code>\n` +
      `• <b>Facility:</b> ${escapeHtml(p.facilityName || 'Assigned Parking Locations')}\n` +
      `• <b>Manager:</b> ${escapeHtml(p.accountName)} (${escapeHtml(p.email)})\n` +
      `• <b>Chat ID:</b> <code>${escapeHtml(p.chatId)}</code>\n` +
      `━━━━━━━━━━━━━━━━━━━━\n` +
      `You will receive immediate alerts for overstay vehicles, barrier faults, and arrival notices.`
    );
  }

  const englishBody = [
    `Your Telegram account has been linked successfully to ParkEase Smart Parking.`,
    ``,
    `📍 <b>ACCOUNT DETAILS</b>`,
    `• Account Name: <b>${escapeHtml(p.accountName)}</b>`,
    `• Account Role: <b>${escapeHtml(p.role.toUpperCase())}</b>`,
    `• Email Address: <b>${escapeHtml(p.email)}</b>`,
    `• Telegram Chat ID: <code>${escapeHtml(p.chatId)}</code>`,
    ...(p.facilityName ? [`• Facility: <b>${escapeHtml(p.facilityName)}</b>`] : []),
    ``,
    `⚠️ <b>IMPORTANT REMINDER</b>`,
    `You will receive all future booking confirmations, 15-minute and 5-minute expiry reminders, extension receipts, and overstay alerts directly in this chat.`,
  ].join('\n');

  const khmerBody = [
    `គណនី Telegram របស់អ្នកត្រូវបានភ្ជាប់ជាមួយ ParkEase Smart Parking ដោយជោគជ័យ។`,
    ``,
    `📍 <b>ព័ត៌មានគណនី</b>`,
    `• ឈ្មោះគណនី៖ <b>${escapeHtml(p.accountName)}</b>`,
    `• តួនាទីគណនី៖ <b>${escapeHtml(p.role.toUpperCase())}</b>`,
    `• អាសយដ្ឋានអ៊ីមែល៖ <b>${escapeHtml(p.email)}</b>`,
    `• លេខសម្គាល់ Telegram Chat៖ <code>${escapeHtml(p.chatId)}</code>`,
    ...(p.facilityName ? [`• ទីតាំងចំណត៖ <b>${escapeHtml(p.facilityName)}</b>`] : []),
    ``,
    `⚠️ <b>ការរំលឹកសំខាន់ៗ</b>`,
    `លោកអ្នកនឹងទទួលបានការបញ្ជាក់ការកក់ សាររំលឹកផុតកំណត់ ១៥ នាទី និង ៥ នាទី វិក្កយបត្របន្ថែមម៉ោង និងដំណឹងលើសម៉ោងចតដោយផ្ទាល់នៅក្នុងការជជែកនេះ។`,
  ].join('\n');

  return buildBilingualLayout(
    '🔗 TELEGRAM ACCOUNT LINKED',
    englishBody,
    khmerBody,
    'គណនី TELEGRAM ត្រូវបានភ្ជាប់'
  );
}

// ==========================================
// 11. BOT COMMANDS & HELP MENU
// ==========================================
export function renderBotHelpMenu(): string {
  return (
    `🚘 <b>PARKEASE SMART PARKING BOT</b> 🇰🇭\n` +
    `━━━━━━━━━━━━━━━━━━━━\n` +
    `Official automated parking assistant for Phnom Penh commercial facilities.\n\n` +
    `<b>Available Commands:</b>\n` +
    `• <code>/start</code> — Start bot & see welcome overview\n` +
    `• <code>/link &lt;6-digit-code&gt;</code> — Link your ParkEase driver or operator account\n` +
    `• <code>/unlink</code> — Unlink your Telegram chat from your account\n` +
    `• <code>/bookings</code> — View active parking reservations & bay details\n` +
    `• <code>/find</code> — View available parking decks, rates & EV chargers\n` +
    `• <code>/myid</code> — Show your Telegram Chat ID for manual settings\n` +
    `• <code>/status</code> — Live ANPR gate barrier & NBC Bakong payment status\n` +
    `• <code>/extend</code> — Instructions to extend parking from your phone\n` +
    `• <code>/help</code> — Show this commands menu\n\n` +
    `<i>Need instant parking? Open the ParkEase web application to reserve and pay with Bakong KHQR.</i>`
  );
}

// ==========================================
// 12. SUBSCRIPTION NOTIFICATIONS
// ==========================================
export function getSubscriptionNotificationKeyboard(): TelegramInlineKeyboard {
  const base = getAppBaseUrl();
  return {
    inline_keyboard: [
      [
        { text: '👑 View Benefits / អត្ថប្រយោជន៍', url: `${base}/dashboard?tab=subscription` },
        { text: '🌐 Open ParkEase / បើកកម្មវិធី', url: `${base}` },
      ],
    ],
  };
}

export function renderSubscriptionPurchase(
  p: SubscriptionNotificationPayload,
  lang: NotificationLanguage = 'bilingual'
): string {
  const dateStr = formatCambodiaDate(p.startDate);
  const expiryDateStr = formatCambodiaDate(p.expirationDate);
  const money = formatUsdKhr(p.amountUsd);
  const greetingEn = p.driverName ? `Hello <b>${escapeHtml(p.driverName)}</b>!\n\n` : '';
  const greetingKh = p.driverName ? `សួស្តី <b>${escapeHtml(p.driverName)}</b>!\n\n` : '';

  const englishBody = [
    `${greetingEn}Your subscription upgrade has been confirmed successfully.`,
    ``,
    `👑 <b>SUBSCRIPTION DETAILS</b>`,
    `• Plan: <b>${escapeHtml(p.planName)}</b>`,
    `• Duration: <b>${p.durationDays} Days</b>`,
    `• Start Date: <b>${dateStr}</b>`,
    `• Expiration Date: <b>${expiryDateStr}</b> (Cambodia Time)`,
    `• Amount Paid: <b>${money.en}</b>`,
    `• Payment Reference: <code>${escapeHtml(p.paymentReference)}</code>`,
    `• Auto-Renewal: <b>${p.autoRenew ? 'Enabled' : 'Disabled'}</b>`,
    ``,
    `🌟 <b>UNLOCKED BENEFITS</b>`,
    `• 15-Minute Priority Early Access Booking`,
    `• Exclusive parking discounts at participating facilities`,
    `• Unlimited saved favorites & 1-tap repeat bookings`,
    `• Real-time Telegram countdown & expiry alerts`,
    ``,
    `Thank you for subscribing to ParkEase Premium!`,
  ].join('\n');

  const khmerBody = [
    `${greetingKh}គម្រោងជាវប្រចាំរបស់អ្នកត្រូវបានធ្វើឱ្យសកម្មដោយជោគជ័យ។`,
    ``,
    `👑 <b>ព័ត៌មានអំពីគម្រោងជាវ</b>`,
    `• គម្រោង៖ <b>${escapeHtml(p.planName)}</b>`,
    `• រយៈពេល៖ <b>${p.durationDays} ថ្ងៃ</b>`,
    `• កាលបរិច្ឆេទចាប់ផ្តើម៖ <b>${dateStr}</b>`,
    `• កាលបរិច្ឆេទផុតកំណត់៖ <b>${expiryDateStr}</b> (ម៉ោងនៅកម្ពុជា)`,
    `• ទឹកប្រាក់បានបង់៖ <b>${money.kh}</b>`,
    `• លេខយោងទូទាត់៖ <code>${escapeHtml(p.paymentReference)}</code>`,
    `• ការបន្តដោយស្វ័យប្រវត្តិ៖ <b>${p.autoRenew ? 'បើកដំណើរការ' : 'បិទ'}</b>`,
    ``,
    `🌟 <b>អត្ថប្រយោជន៍ពិសេស</b>`,
    `• សិទ្ធិកក់កន្លែងចតមុន ១៥ នាទី`,
    `• បញ្ចុះតម្លៃពិសេសនៅចំណតដែលចូលរួម`,
    `• រក្សាទុកទីតាំងពេញចិត្ត និងកក់ឡើងវិញរហ័ស`,
    `• សាររំលឹកមុនផុតកំណត់តាម Telegram`,
    ``,
    `សូមអរគុណសម្រាប់ការជាវ ParkEase Premium!`,
  ].join('\n');

  return buildBilingualLayout(
    '👑 PARKEASE PREMIUM — SUBSCRIPTION ACTIVATED',
    englishBody,
    khmerBody,
    'គម្រោងជាវពិសេសត្រូវបានធ្វើឱ្យសកម្ម'
  );
}

export function renderSubscriptionRenewal(
  p: SubscriptionNotificationPayload,
  lang: NotificationLanguage = 'bilingual'
): string {
  const expiryDateStr = formatCambodiaDate(p.expirationDate);
  const money = formatUsdKhr(p.amountUsd);
  const greetingEn = p.driverName ? `Hello <b>${escapeHtml(p.driverName)}</b>!\n\n` : '';
  const greetingKh = p.driverName ? `សួស្តី <b>${escapeHtml(p.driverName)}</b>!\n\n` : '';

  const englishBody = [
    `${greetingEn}Your ParkEase Premium subscription has been renewed successfully.`,
    ``,
    `👑 <b>RENEWAL DETAILS</b>`,
    `• Plan: <b>${escapeHtml(p.planName)}</b>`,
    `• Extension: <b>+${p.durationDays} Days</b>`,
    `• New Expiration Date: <b>${expiryDateStr}</b> (Cambodia Time)`,
    `• Renewal Amount: <b>${money.en}</b>`,
    `• Payment Reference: <code>${escapeHtml(p.paymentReference)}</code>`,
    ``,
    `All your premium parking benefits remain active and uninterrupted.`,
    ``,
    `Thank you for continuing with ParkEase!`,
  ].join('\n');

  const khmerBody = [
    `${greetingKh}គម្រោងជាវ ParkEase Premium របស់អ្នកត្រូវបានបន្តដោយជោគជ័យ។`,
    ``,
    `👑 <b>ព័ត៌មានអំពីការបន្តគម្រោង</b>`,
    `• គម្រោង៖ <b>${escapeHtml(p.planName)}</b>`,
    `• បន្ថែមរយៈពេល៖ <b>+${p.durationDays} ថ្ងៃ</b>`,
    `• កាលបរិច្ឆេទផុតកំណត់ថ្មី៖ <b>${expiryDateStr}</b> (ម៉ោងនៅកម្ពុជា)`,
    `• ទឹកប្រាក់បន្ត៖ <b>${money.kh}</b>`,
    `• លេខយោងទូទាត់៖ <code>${escapeHtml(p.paymentReference)}</code>`,
    ``,
    `អត្ថប្រយោជន៍ទាំងអស់របស់អ្នកនៅតែបន្តដំណើរការជាប្រក្រតី។`,
    ``,
    `សូមអរគុណសម្រាប់ការបន្តប្រើប្រាស់ ParkEase!`,
  ].join('\n');

  return buildBilingualLayout(
    '🔄 PARKEASE PREMIUM — SUBSCRIPTION RENEWED',
    englishBody,
    khmerBody,
    'គម្រោងជាវត្រូវបានបន្តដោយជោគជ័យ'
  );
}
