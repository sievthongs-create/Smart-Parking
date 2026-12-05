import { ParkingLot, Booking } from '../types';

export type BookingDurationType = 'hourly' | 'daily' | 'weekly' | 'monthly';

export interface DurationBreakdown {
  days: number;
  hours: number;
  totalHours: number;
  startDate: Date;
  endDate: Date;
  formattedStart: string;
  formattedEnd: string;
}

export interface PricingBreakdown {
  days: number;
  hours: number;
  totalHours: number;
  dailyRate: number;
  hourlyRate: number;
  daysCost: number;
  hoursCost: number;
  subtotal: number;
  serviceFee: number;
  discountAmount: number;
  totalAmount: number;
  savingsVsHourlyOnly: number;
}

export interface MultiDurationPricingResult {
  durationType: BookingDurationType;
  count: number;
  totalHours: number;
  days: number;
  hours: number;
  startDate: Date;
  endDate: Date;
  formattedStart: string;
  formattedEnd: string;
  durationLabel: string;
  rateApplied: number;
  rateUnit: 'hourly' | 'daily' | 'weekly' | 'monthly';
  hasConfiguredRate: boolean;
  rateErrorMessage?: string;
  subtotal: number;
  originalSubtotal?: number;
  serviceFee: number;
  discountPercent: number;
  discountAmount: number;
  isEligibleForDiscount: boolean;
  totalAmount: number;
  totalKhr: number;
  currency: 'USD' | 'KHR';
  formattedRate: string;
  formattedTotal: string;
  formattedTotalKhr: string;
}

/**
 * Robust calendar-month arithmetic handling month-end dates accurately.
 * E.g., Jan 31 + 1 month -> Feb 28 (or Feb 29 on leap year)
 * March 31 + 1 month -> April 30
 * Jan 15 + 1 month -> Feb 15
 * Preserves time of day precisely.
 */
export function addCalendarMonths(startDate: Date, months: number): Date {
  const result = new Date(startDate.getTime());
  const originalDay = result.getDate();
  const targetYear = result.getFullYear();
  const targetMonth = result.getMonth() + months;

  // Set to day 1 first to prevent month overflow
  result.setDate(1);
  result.setFullYear(targetYear);
  result.setMonth(targetMonth);

  // Compute number of days in target month
  const actualYear = result.getFullYear();
  const actualMonth = result.getMonth();
  const daysInTargetMonth = new Date(actualYear, actualMonth + 1, 0).getDate();

  // Clamp to maximum days in target month
  const clampedDay = Math.min(originalDay, daysInTargetMonth);
  result.setDate(clampedDay);

  return result;
}

/**
 * Calculates the exact end date based on duration type and count.
 * - Hourly: + N hours
 * - Daily: + N * 24 hours
 * - Weekly: + N * 7 days (7 days per week)
 * - Monthly: + N calendar months (with month-end clamping)
 */
export function calculateDurationEnd(
  startDateInput: Date | string | number = new Date(),
  durationType: BookingDurationType,
  count: number
): Date {
  const startDate = startDateInput instanceof Date ? startDateInput : new Date(startDateInput);
  const safeCount = Math.max(1, count);
  switch (durationType) {
    case 'hourly':
      return new Date(startDate.getTime() + safeCount * 3600 * 1000);
    case 'daily':
      return new Date(startDate.getTime() + safeCount * 24 * 3600 * 1000);
    case 'weekly':
      return new Date(startDate.getTime() + safeCount * 7 * 24 * 3600 * 1000);
    case 'monthly':
      return addCalendarMonths(startDate, safeCount);
    default:
      return new Date(startDate.getTime() + safeCount * 3600 * 1000);
  }
}

/**
 * Consistent currency formatting
 */
export function formatCurrency(amount: number, currency: 'USD' | 'KHR' = 'USD'): string {
  const safeAmount = isNaN(amount) ? 0 : amount;
  if (currency === 'KHR') {
    return `${Math.round(safeAmount * 4000).toLocaleString('en-US')} ៛`;
  }
  return `$${safeAmount.toFixed(2)}`;
}

/**
 * Calculates start and end timestamps and formatted labels
 */
export function calculateBookingTimeframe(
  startDateStr: string, // YYYY-MM-DD
  startTimeStr: string, // HH:mm or e.g. "08:00 AM"
  days: number,
  additionalHours: number
): DurationBreakdown {
  const safeDays = Math.max(0, days);
  const safeHours = Math.max(0, Math.min(23, additionalHours));
  const totalHours = Math.max(1, safeDays * 24 + safeHours);

  // Parse date & time
  const [year, month, day] = startDateStr.split('-').map(Number);
  
  let hours = 8;
  let minutes = 0;
  
  if (startTimeStr.includes(':')) {
    const parts = startTimeStr.split(' ');
    const timeParts = parts[0].split(':').map(Number);
    hours = timeParts[0];
    minutes = timeParts[1] || 0;
    
    if (parts[1] && parts[1].toUpperCase() === 'PM' && hours < 12) {
      hours += 12;
    } else if (parts[1] && parts[1].toUpperCase() === 'AM' && hours === 12) {
      hours = 0;
    }
  }

  const startDate = new Date(year, month - 1, day, hours, minutes, 0, 0);
  const endDate = new Date(startDate.getTime() + totalHours * 3600 * 1000);

  const formattedStart = startDate.toLocaleString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
    hour12: true
  });

  const formattedEnd = endDate.toLocaleString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
    hour12: true
  });

  return {
    days: safeDays,
    hours: safeHours,
    totalHours,
    startDate,
    endDate,
    formattedStart,
    formattedEnd
  };
}

/**
 * Helper to build readable duration label
 */
export function getDurationLabel(type: BookingDurationType, count: number, totalHours?: number): string {
  const c = Math.max(1, count);
  switch (type) {
    case 'hourly':
      return `${c} ${c === 1 ? 'Hour' : 'Hours'}`;
    case 'daily':
      return `${c} ${c === 1 ? 'Day' : 'Days'}`;
    case 'weekly':
      return `${c} ${c === 1 ? 'Week (7 Days)' : `Weeks (${c * 7} Days)`}`;
    case 'monthly':
      return `${c} ${c === 1 ? 'Month (Calendar Month)' : 'Months'}`;
    default:
      return `${c} Units`;
  }
}

/**
 * Master multi-duration dynamic pricing calculator.
 * Supports hourly, daily, weekly, and monthly rates.
 * Validates that facility has configured rate; if not, returns clear message.
 */
export function calculateMultiDurationFee(
  lot: ParkingLot,
  durationType: BookingDurationType,
  count: number,
  startDateOrSubscriber: Date | boolean = new Date(),
  maybeSubscriber: boolean = false,
  currency: 'USD' | 'KHR' = 'USD'
): MultiDurationPricingResult {
  let startDate: Date;
  let isSubscriber: boolean;

  if (typeof startDateOrSubscriber === 'boolean') {
    isSubscriber = startDateOrSubscriber;
    startDate = new Date();
  } else if (startDateOrSubscriber instanceof Date && !isNaN(startDateOrSubscriber.getTime())) {
    startDate = startDateOrSubscriber;
    isSubscriber = maybeSubscriber;
  } else {
    startDate = new Date();
    isSubscriber = maybeSubscriber;
  }

  const safeCount = Math.max(1, count);
  const endDate = calculateDurationEnd(startDate, durationType, safeCount);
  const totalHours = Math.max(1, Math.round((endDate.getTime() - startDate.getTime()) / 3600000));

  let rateApplied = 0;
  let hasConfiguredRate = true;
  let rateErrorMessage: string | undefined;
  let rateUnit: 'hourly' | 'daily' | 'weekly' | 'monthly' = durationType;

  const isFreeLot = Boolean(lot.isFreeParking) || (typeof lot.hourlyRate === 'number' && lot.hourlyRate === 0);

  switch (durationType) {
    case 'hourly':
      if (isFreeLot) {
        rateApplied = 0;
      } else if (typeof lot.hourlyRate === 'number' && lot.hourlyRate > 0) {
        rateApplied = lot.hourlyRate;
      } else {
        hasConfiguredRate = false;
        rateErrorMessage = `Hourly parking rate is not configured for ${lot.name}.`;
      }
      break;

    case 'daily':
      if (isFreeLot) {
        rateApplied = 0;
      } else if (typeof lot.dailyRate === 'number' && lot.dailyRate > 0) {
        rateApplied = lot.dailyRate;
      } else {
        hasConfiguredRate = false;
        rateErrorMessage = `Daily parking pass is not available for ${lot.name}. Please select an hourly booking instead.`;
      }
      break;

    case 'weekly':
      if (typeof lot.weeklyRate === 'number' && lot.weeklyRate > 0) {
        rateApplied = lot.weeklyRate;
      } else {
        hasConfiguredRate = false;
        rateErrorMessage = `Weekly parking pass is not configured for ${lot.name}. Please choose hourly or daily booking.`;
      }
      break;

    case 'monthly':
      if (typeof lot.monthlyRate === 'number' && lot.monthlyRate > 0) {
        rateApplied = lot.monthlyRate;
      } else {
        hasConfiguredRate = false;
        rateErrorMessage = `Monthly parking pass is not available at ${lot.name}. Please select hourly, daily, or weekly duration.`;
      }
      break;
  }

  let subtotal = 0;
  if (hasConfiguredRate) {
    subtotal = Math.round(rateApplied * safeCount * 100) / 100;
  }

  // Check if lot is eligible for premium discount
  const isFacilityEligible = lot.premiumDiscountEligible ?? true;
  const facilityDiscountPercent = typeof lot.premiumDiscountPercent === 'number'
    ? lot.premiumDiscountPercent
    : 8; // Default 8% (within 5-10% range)

  const discountPercent = (!isFreeLot && isSubscriber && isFacilityEligible) ? facilityDiscountPercent : 0;
  const discountAmount = discountPercent > 0 ? Math.round(subtotal * (discountPercent / 100) * 100) / 100 : 0;
  const serviceFee = (isFreeLot || isSubscriber) ? 0 : 0.20;
  const totalAmount = hasConfiguredRate
    ? Math.max(0, Math.round((subtotal - discountAmount + serviceFee) * 100) / 100)
    : 0;

  const durationLabel = getDurationLabel(durationType, safeCount);
  const formattedStart = startDate.toLocaleString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
    hour12: true
  });
  const formattedEnd = endDate.toLocaleString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
    hour12: true
  });

  const rateUnitSuffix =
    durationType === 'hourly'
      ? '/hr'
      : durationType === 'daily'
      ? '/day'
      : durationType === 'weekly'
      ? '/week'
      : '/month';

  const formattedRate = hasConfiguredRate
    ? `${formatCurrency(rateApplied, currency)} ${rateUnitSuffix}`
    : 'Not configured';

  const formattedTotal = formatCurrency(totalAmount, currency);
  const formattedTotalKhr = formatCurrency(totalAmount, 'KHR');

  const days = Math.floor(totalHours / 24);
  const hours = totalHours % 24;
  const totalKhr = Math.round(totalAmount * 4000);

  return {
    durationType,
    count: safeCount,
    totalHours,
    days,
    hours,
    startDate,
    endDate,
    formattedStart,
    formattedEnd,
    durationLabel,
    rateApplied,
    rateUnit,
    hasConfiguredRate,
    rateErrorMessage,
    subtotal,
    originalSubtotal: subtotal,
    serviceFee,
    discountPercent,
    discountAmount,
    isEligibleForDiscount: discountPercent > 0,
    totalAmount,
    totalKhr,
    currency,
    formattedRate,
    formattedTotal,
    formattedTotalKhr
  };
}

/**
 * Calculates the exact fee based on lot configuration (Legacy support)
 */
export function calculateParkingFee(
  lot: ParkingLot,
  days: number,
  additionalHours: number,
  isSubscriber: boolean = false
): PricingBreakdown {
  const safeDays = Math.max(0, days);
  const safeHours = Math.max(0, additionalHours);
  const totalHours = Math.max(1, safeDays * 24 + safeHours);

  const hourlyRate = lot.hourlyRate;
  const dailyRate = lot.dailyRate || Math.round(lot.hourlyRate * 12 * 100) / 100;
  const additionalHourRate = lot.additionalHourRate || lot.hourlyRate;

  let daysCost = 0;
  let hoursCost = 0;

  if (safeDays > 0) {
    daysCost = safeDays * dailyRate;
    hoursCost = safeHours * additionalHourRate;
  } else {
    // Pure hourly booking
    hoursCost = totalHours * hourlyRate;
  }

  const subtotal = daysCost + hoursCost;
  const standardHourlyOnlyCost = totalHours * hourlyRate;
  const savingsVsHourlyOnly = Math.max(0, standardHourlyOnlyCost - subtotal);

  const isFreeLot = Boolean(lot.isFreeParking) || (typeof lot.hourlyRate === 'number' && lot.hourlyRate === 0);
  const serviceFee = (isFreeLot || isSubscriber) ? 0 : 0.20;
  const discountAmount = (!isFreeLot && isSubscriber) ? Math.round(subtotal * 0.15 * 100) / 100 : 0;
  const totalAmount = isFreeLot ? 0 : Math.max(0, Math.round((subtotal - discountAmount + serviceFee) * 100) / 100);

  return {
    days: safeDays,
    hours: safeHours,
    totalHours,
    dailyRate,
    hourlyRate,
    daysCost,
    hoursCost,
    subtotal,
    serviceFee,
    discountAmount,
    totalAmount,
    savingsVsHourlyOnly
  };
}

/**
 * Validates real-time availability of a space for a timeframe
 */
export function checkSpaceAvailability(
  spaceId: string,
  startMs: number,
  endMs: number,
  bookings: Booking[],
  excludeBookingId?: string
): { isAvailable: boolean; conflictBooking?: Booking; message?: string } {
  const overlapping = bookings.find((b) => {
    if (b.spaceId !== spaceId) return false;
    if (excludeBookingId && b.id === excludeBookingId) return false;
    if (b.status === 'cancelled' || b.status === 'completed' || b.status === 'expired') return false;

    const bStart = new Date(b.startTime).getTime();
    const bEnd = new Date(b.endTime).getTime();

    // Check overlap: !(bEnd <= startMs || bStart >= endMs)
    return !(bEnd <= startMs || bStart >= endMs);
  });

  if (overlapping) {
    const conflictStart = new Date(overlapping.startTime).toLocaleString([], {
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
    const conflictEnd = new Date(overlapping.endTime).toLocaleString([], {
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });

    return {
      isAvailable: false,
      conflictBooking: overlapping,
      message: `Bay ${overlapping.spaceNumber} is already occupied by vehicle ${overlapping.vehiclePlate} from ${conflictStart} to ${conflictEnd}. Please pick another space or adjust duration.`
    };
  }

  return { isAvailable: true };
}

/**
 * Validates facility total capacity for a given timeframe to prevent overselling.
 */
export function checkLotCapacityAvailability(
  lotId: string,
  arg2: number,
  arg3: number,
  arg4: number,
  bookings: Booking[],
  excludeBookingId?: string
): { isAvailable: boolean; currentOverlappingCount: number; message?: string } {
  let totalCapacity: number;
  let startMs: number;
  let endMs: number;

  if (arg2 > 1000000000) {
    // order is (lotId, startMs, endMs, totalCapacity, bookings)
    startMs = arg2;
    endMs = arg3;
    totalCapacity = arg4;
  } else {
    // order is (lotId, totalCapacity, startMs, endMs, bookings)
    totalCapacity = arg2;
    startMs = arg3;
    endMs = arg4;
  }

  const overlappingBookings = bookings.filter((b) => {
    if (b.lotId !== lotId) return false;
    if (excludeBookingId && b.id === excludeBookingId) return false;
    if (b.status === 'cancelled' || b.status === 'completed' || b.status === 'expired') return false;

    const bStart = new Date(b.startTime).getTime();
    const bEnd = new Date(b.endTime).getTime();

    return !(bEnd <= startMs || bStart >= endMs);
  });

  const count = overlappingBookings.length;
  if (count >= totalCapacity) {
    return {
      isAvailable: false,
      currentOverlappingCount: count,
      message: `Facility is at maximum reservation capacity (${count}/${totalCapacity} bays reserved) for the selected timeframe. Please choose alternative dates or nearby lots.`
    };
  }

  return { isAvailable: true, currentOverlappingCount: count };
}
