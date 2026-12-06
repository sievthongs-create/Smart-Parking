import React, { useState, useMemo } from 'react';
import {
  ChevronLeft,
  Calendar as CalendarIcon,
  Clock,
  Car,
  ShieldCheck,
  Check,
  X,
  Plus,
  Minus,
  MapPin,
  AlertCircle,
  Building,
  CheckCircle2,
  Navigation,
  ArrowRight,
  Ticket
} from 'lucide-react';
import { ParkingLot, ParkingSpace, Booking } from '../../types';
import { useParking } from '../../context/ParkingContext';
import {
  calculateBookingTimeframe,
  calculateParkingFee,
  checkSpaceAvailability
} from '../../utils/pricingCalculator';
import confetti from 'canvas-confetti';

interface BookingDetailsModalProps {
  isOpen: boolean;
  onClose: () => void;
  lot: ParkingLot;
  space?: ParkingSpace | null;
  selectedVehiclePlate: string;
  onSuccessBooking: (booking: Booking) => void;
  onExtendBooking?: (booking: Booking) => void;
}

const DURATION_PRESETS = [
  { label: '1 hr', hours: 1 },
  { label: '2 hrs', hours: 2 },
  { label: '3 hrs', hours: 3 },
  { label: '4 hrs', hours: 4 },
  { label: '8 hrs', hours: 8 },
  { label: 'Full Day', hours: 24 }
];

export const BookingDetailsModal: React.FC<BookingDetailsModalProps> = ({
  isOpen,
  onClose,
  lot: initialLot,
  space: initialSpace,
  selectedVehiclePlate: initialPlate,
  onSuccessBooking,
  onExtendBooking
}) => {
  const {
    spaces,
    bookings,
    createBooking,
    currency,
    lang,
    t,
    userSubscription,
    premierSubscription,
    startNavigationToLot,
    setDriverTab
  } = useParking();

  const activeLot = initialLot;

  const lotSpaces = useMemo(() => {
    return spaces.filter((s) => s.lotId === activeLot.id);
  }, [spaces, activeLot.id]);

  // Pre-select first available space automatically so user has zero extra taps
  const [selectedSpaceId, setSelectedSpaceId] = useState<string>(
    initialSpace?.id || 
    lotSpaces.find((s) => s.status === 'available')?.id || 
    lotSpaces[0]?.id || 
    `${activeLot.id}-sp-1`
  );

  const activeSpace = lotSpaces.find((s) => s.id === selectedSpaceId) || {
    id: selectedSpaceId,
    spaceNumber: 'A-01',
    level: activeLot.levels[0] || 'Level 1',
    type: 'standard'
  };

  // Date Selection: default today
  const todayStr = new Date().toISOString().split('T')[0];
  const tomorrowDate = new Date();
  tomorrowDate.setDate(tomorrowDate.getDate() + 1);
  const tomorrowStr = tomorrowDate.toISOString().split('T')[0];

  // Helper to format Date to "HH:mm" 24-hr string for HTML time input
  const formatTimeHHmm = (d: Date) => {
    const hh = String(d.getHours()).padStart(2, '0');
    const mm = String(d.getMinutes()).padStart(2, '0');
    return `${hh}:${mm}`;
  };

  const getInitialStartTimeStr = () => {
    const d = new Date(Date.now() + 5 * 60 * 1000); // 5-minute buffer
    const remainder = d.getMinutes() % 5;
    if (remainder !== 0) {
      d.setMinutes(d.getMinutes() + (5 - remainder));
    }
    return formatTimeHHmm(d);
  };

  const [startDateStr, setStartDateStr] = useState<string>(todayStr);
  const [startTimeStr, setStartTimeStr] = useState<string>(getInitialStartTimeStr);

  // Quick 1-tap start time presets for mobile drivers
  const handleQuickTimePreset = (offsetMinutes: number) => {
    const target = new Date(Date.now() + offsetMinutes * 60 * 1000);
    const yyyy = target.getFullYear();
    const mm = String(target.getMonth() + 1).padStart(2, '0');
    const dd = String(target.getDate()).padStart(2, '0');
    setStartDateStr(`${yyyy}-${mm}-${dd}`);
    setStartTimeStr(formatTimeHHmm(target));
  };

  // Duration
  const [hours, setHours] = useState<number>(2); // Default 2 hours

  // Vehicle info
  const [vehiclePlate, setVehiclePlate] = useState<string>(initialPlate || '2AX-1234 PP');

  // Multi-step: details → review_pay → confirmed
  const [step, setStep] = useState<'details' | 'review_pay' | 'confirmed'>('details');
  const [paymentMethod, setPaymentMethod] = useState<'khqr' | 'aba_pay' | 'wing' | 'card'>('khqr');
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);
  const [availabilityError, setAvailabilityError] = useState<string | null>(null);
  const [createdBookingResult, setCreatedBookingResult] = useState<Booking | null>(null);

  // Timeframe and pricing calculations
  const timeframe = useMemo(() => {
    return calculateBookingTimeframe(startDateStr, startTimeStr, 0, hours);
  }, [startDateStr, startTimeStr, hours]);

  const isSubscriber = (userSubscription?.status === 'active') || (premierSubscription?.status === 'active');

  const pricing = useMemo(() => {
    return calculateParkingFee(activeLot, 0, hours, isSubscriber);
  }, [activeLot, hours, isSubscriber]);

  const isFreeLot = Boolean(activeLot.isFreeParking || activeLot.hourlyRate === 0);

  // Real-time space availability verification
  const spaceConflict = useMemo(() => {
    return checkSpaceAvailability(
      selectedSpaceId,
      timeframe.startDate.getTime(),
      timeframe.endDate.getTime(),
      bookings
    );
  }, [selectedSpaceId, timeframe, bookings]);

  if (!isOpen) return null;

  const formatPrice = (usd: number) => {
    if (isFreeLot || usd === 0) {
      return lang === 'kh' ? 'ឥតគិតថ្លៃ ($0.00)' : 'FREE ($0.00)';
    }
    if (currency === 'KHR') {
      return `${Math.round(usd * 4000).toLocaleString()} ៛`;
    }
    return `$${usd.toFixed(2)}`;
  };

  const handleProceedToReview = () => {
    if (!spaceConflict.isAvailable) {
      setAvailabilityError(spaceConflict.message || 'Selected bay is occupied during this time. Please adjust duration or choose another bay.');
      return;
    }
    setAvailabilityError(null);
    setStep('review_pay');
  };

  const handleConfirmBooking = async () => {
    if (isSubmitting) return;
    setIsSubmitting(true);
    setAvailabilityError(null);

    try {
      const res = await createBooking({
        lotId: activeLot.id,
        lotName: activeLot.name,
        spaceId: selectedSpaceId,
        spaceNumber: activeSpace.spaceNumber,
        level: activeSpace.level || 'Level 1',
        vehiclePlate: vehiclePlate.trim().toUpperCase(),
        vehicleType: 'Sedan',
        durationHours: hours,
        durationDays: 0,
        durationAdditionalHours: hours,
        hourlyRate: pricing.hourlyRate,
        dailyRate: pricing.dailyRate,
        paymentMethod,
        startTime: timeframe.startDate.toISOString(),
        endTime: timeframe.endDate.toISOString()
      });

      if (res.success && res.booking) {
        setCreatedBookingResult(res.booking);
        setStep('confirmed');
        onSuccessBooking(res.booking);
        try {
          confetti({ particleCount: 70, spread: 65, origin: { y: 0.6 } });
        } catch {
          // ignore
        }
      } else {
        setAvailabilityError(res.error || 'Unable to confirm reservation. Please try again.');
      }
    } catch {
      setAvailabilityError('Network error while processing reservation. Please retry.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4 bg-black/65 backdrop-blur-xs select-none animate-in fade-in duration-150">
      <div 
        className="w-full sm:max-w-lg bg-white rounded-t-3xl sm:rounded-3xl shadow-2xl overflow-hidden border border-slate-200 flex flex-col max-h-[92vh] sm:max-h-[85vh] animate-in slide-in-from-bottom duration-200"
        onClick={(e) => e.stopPropagation()}
      >
        
        {/* Header */}
        <div className="bg-[#0F2A4A] text-white px-5 py-3.5 flex items-center justify-between shrink-0">
          <div className="flex items-center gap-2.5">
            {step === 'review_pay' && (
              <button
                type="button"
                onClick={() => setStep('details')}
                className="p-1.5 -ml-1.5 rounded-lg text-sky-200 hover:text-white hover:bg-white/10 transition cursor-pointer"
                aria-label="Back to booking details"
              >
                <ChevronLeft className="w-5 h-5" />
              </button>
            )}
            <div>
              <div className="flex items-center gap-2">
                <span className="w-2 h-2 rounded-full bg-sky-400" />
                <h2 className="text-sm sm:text-base font-black tracking-tight">
                  {step === 'details' && (isFreeLot ? 'Select Free Parking Space' : 'Reserve Parking')}
                  {step === 'review_pay' && (isFreeLot ? 'Confirm Free Parking Pass' : 'Review & Payment')}
                  {step === 'confirmed' && 'Reservation Confirmed!'}
                </h2>
              </div>
              <p className="text-[11px] text-sky-200/80 truncate max-w-[240px] sm:max-w-xs mt-0.5">
                {activeLot.name} · Bay {activeSpace.spaceNumber} ({activeSpace.level})
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-full text-slate-400 hover:text-white hover:bg-white/10 transition cursor-pointer"
            aria-label="Close booking modal"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* ========================================================================= */}
        {/* STEP 2: CHOOSE BOOKING DETAILS */}
        {/* ========================================================================= */}
        {step === 'details' && (
          <div className="p-4 sm:p-5 overflow-y-auto space-y-4 text-xs text-slate-800">
            
            {/* Facility Banner */}
            <div className="p-3 bg-slate-50 border border-slate-200/90 rounded-2xl flex items-center justify-between gap-3">
              <div className="min-w-0">
                <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block">
                  Location &amp; Bay
                </span>
                <p className="font-extrabold text-slate-900 text-xs truncate">
                  {lang === 'kh' && activeLot.nameKh ? activeLot.nameKh : activeLot.name}
                </p>
                <p className="text-[11px] text-slate-500 truncate mt-0.5">
                  {activeLot.address} · {activeSpace.level}
                </p>
              </div>

              <div className={`text-right shrink-0 px-2.5 py-1 rounded-xl border ${isFreeLot ? 'bg-green-50 border-green-200' : 'bg-white border-slate-200'}`}>
                <span className={`text-xs font-black font-mono block ${isFreeLot ? 'text-green-700' : 'text-[#0F2A4A]'}`}>
                  {formatPrice(activeLot.hourlyRate)}
                </span>
                <span className="text-[9px] text-slate-400">{isFreeLot ? 'public free' : 'per hr'}</span>
              </div>
            </div>

            {/* ================= SIMPLE TIME & DURATION SELECTOR ================= */}
            <div className="bg-slate-50/70 rounded-2xl p-4 border border-slate-200/90 space-y-4">
              
              {/* 1. BOOKING START TIME */}
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <label className="text-[11px] font-extrabold uppercase tracking-wider text-slate-700 flex items-center gap-1.5">
                    <Clock className="w-3.5 h-3.5 text-[#0D6B4E]" />
                    Booking Start Time
                  </label>
                  <span className="text-[11px] font-bold text-[#0D6B4E]">
                    {timeframe.formattedStart}
                  </span>
                </div>

                {/* Quick 1-tap Start Time Presets (Mobile Friendly, min 44px height) */}
                <div className="grid grid-cols-4 gap-1.5">
                  {[
                    { label: '⚡ Now', offset: 0 },
                    { label: '+15 min', offset: 15 },
                    { label: '+30 min', offset: 30 },
                    { label: '+1 hour', offset: 60 },
                  ].map((preset) => (
                    <button
                      key={preset.label}
                      type="button"
                      onClick={() => handleQuickTimePreset(preset.offset)}
                      className="min-h-[44px] py-2 px-1 rounded-xl text-xs font-bold border border-slate-200 bg-white hover:bg-emerald-50/70 hover:border-[#0D6B4E] hover:text-[#0D6B4E] text-slate-700 transition cursor-pointer text-center active:scale-95 shadow-2xs"
                    >
                      {preset.label}
                    </button>
                  ))}
                </div>

                {/* Date & Time Input Pickers (Side by Side) */}
                <div className="grid grid-cols-2 gap-2 pt-1">
                  {/* Date Input with icon */}
                  <div className="bg-white p-2.5 rounded-xl border border-slate-200 focus-within:border-[#0D6B4E] focus-within:ring-1 focus-within:ring-[#0D6B4E]/20 transition">
                    <label className="text-[10px] text-slate-400 block font-bold mb-1 flex items-center gap-1">
                      <CalendarIcon className="w-3 h-3 text-slate-400" />
                      Date
                    </label>
                    <input
                      type="date"
                      value={startDateStr}
                      min={todayStr}
                      onChange={(e) => setStartDateStr(e.target.value)}
                      className="w-full text-xs font-extrabold text-slate-900 bg-transparent outline-none cursor-pointer min-h-[32px]"
                    />
                  </div>

                  {/* Time Input with icon */}
                  <div className="bg-white p-2.5 rounded-xl border border-slate-200 focus-within:border-[#0D6B4E] focus-within:ring-1 focus-within:ring-[#0D6B4E]/20 transition">
                    <label className="text-[10px] text-slate-400 block font-bold mb-1 flex items-center gap-1">
                      <Clock className="w-3 h-3 text-slate-400" />
                      Start Time
                    </label>
                    <input
                      type="time"
                      value={startTimeStr}
                      onChange={(e) => setStartTimeStr(e.target.value)}
                      className="w-full text-xs font-extrabold text-slate-900 bg-transparent outline-none cursor-pointer min-h-[32px]"
                    />
                  </div>
                </div>

                {/* Quick Date Presets (Today / Tomorrow) */}
                <div className="flex items-center gap-2 pt-0.5">
                  <button
                    type="button"
                    onClick={() => setStartDateStr(todayStr)}
                    className={`flex-1 py-1.5 px-2 rounded-lg text-[11px] font-bold border transition text-center cursor-pointer ${
                      startDateStr === todayStr
                        ? 'border-[#0D6B4E] bg-emerald-50 text-[#0D6B4E] ring-1 ring-emerald-500/20'
                        : 'border-slate-200 bg-white hover:bg-slate-50 text-slate-600'
                    }`}
                  >
                    Today
                  </button>
                  <button
                    type="button"
                    onClick={() => setStartDateStr(tomorrowStr)}
                    className={`flex-1 py-1.5 px-2 rounded-lg text-[11px] font-bold border transition text-center cursor-pointer ${
                      startDateStr === tomorrowStr
                        ? 'border-[#0D6B4E] bg-emerald-50 text-[#0D6B4E] ring-1 ring-emerald-500/20'
                        : 'border-slate-200 bg-white hover:bg-slate-50 text-slate-600'
                    }`}
                  >
                    Tomorrow
                  </button>
                </div>
              </div>

              {/* 2. PARKING DURATION */}
              <div className="space-y-2 pt-2 border-t border-slate-200">
                <div className="flex items-center justify-between">
                  <label className="text-[11px] font-extrabold uppercase tracking-wider text-slate-700">
                    Parking Duration
                  </label>
                  {/* Stepper with comfortable >=44px touch targets */}
                  <div className="flex items-center gap-2 bg-white px-2 py-1 rounded-xl border border-slate-200">
                    <button
                      type="button"
                      onClick={() => setHours(Math.max(1, hours - 1))}
                      disabled={hours <= 1}
                      aria-label="Decrease duration by 1 hour"
                      className="w-8 h-8 rounded-lg bg-slate-100 hover:bg-slate-200 disabled:opacity-40 text-slate-700 font-black flex items-center justify-center cursor-pointer active:scale-95 transition"
                    >
                      <Minus className="w-4 h-4" />
                    </button>
                    <span className="font-mono font-black text-sm text-slate-900 w-16 text-center">
                      {hours} {hours === 1 ? 'hr' : 'hrs'}
                    </span>
                    <button
                      type="button"
                      onClick={() => setHours(Math.min(24, hours + 1))}
                      aria-label="Increase duration by 1 hour"
                      className="w-8 h-8 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 font-black flex items-center justify-center cursor-pointer active:scale-95 transition"
                    >
                      <Plus className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                {/* Quick Duration Chips (Touch Friendly, min 44px) */}
                <div className="grid grid-cols-3 sm:grid-cols-6 gap-1.5">
                  {DURATION_PRESETS.map((preset) => {
                    const isSelected = hours === preset.hours;
                    return (
                      <button
                        key={preset.label}
                        type="button"
                        onClick={() => setHours(preset.hours)}
                        className={`min-h-[44px] py-2 px-1 rounded-xl text-xs font-bold border transition text-center cursor-pointer active:scale-95 shadow-2xs ${
                          isSelected
                            ? 'border-[#0D6B4E] bg-[#0D6B4E] text-white shadow-xs'
                            : 'border-slate-200 bg-white hover:bg-slate-50 text-slate-700'
                        }`}
                      >
                        {preset.label}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* 3. AUTOMATICALLY CALCULATED END TIME & SESSION WINDOW */}
              <div className="p-3.5 bg-gradient-to-br from-emerald-50 via-teal-50/50 to-emerald-50/30 rounded-2xl border border-emerald-200/90 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-[10px] font-extrabold uppercase tracking-wider text-emerald-800 flex items-center gap-1.5">
                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                    Calculated Parking Window
                  </span>
                  <span className="text-[10px] font-mono font-black text-emerald-700 bg-white/90 px-2 py-0.5 rounded-full border border-emerald-200 shadow-2xs">
                    {hours} {hours === 1 ? 'Hour' : 'Hours'} Total
                  </span>
                </div>

                <div className="grid grid-cols-[1fr_auto_1fr] gap-2 items-center pt-1 border-t border-emerald-200/60">
                  <div className="min-w-0">
                    <span className="text-[10px] text-emerald-700/80 block font-medium">Arrival Time</span>
                    <span className="font-extrabold text-slate-900 text-xs block truncate">
                      {timeframe.formattedStart}
                    </span>
                  </div>

                  <div className="flex items-center justify-center px-1 text-emerald-500">
                    <ArrowRight className="w-4 h-4" />
                  </div>

                  <div className="text-right min-w-0">
                    <span className="text-[10px] text-emerald-700/80 block font-medium">Calculated End Time</span>
                    <span className="font-black text-[#0D6B4E] text-xs block truncate">
                      {timeframe.formattedEnd}
                    </span>
                  </div>
                </div>

                <div className="text-[10px] text-emerald-700/90 flex items-center gap-1 pt-0.5">
                  <span>⏱️ Parking session ends automatically at <b>{timeframe.formattedEnd}</b>.</span>
                </div>
              </div>

            </div>

            {/* Vehicle Plate Input */}
            <div>
              <label className="text-[11px] font-bold uppercase tracking-wider text-slate-500 block mb-1">
                Vehicle Plate Number
              </label>
              <input
                type="text"
                value={vehiclePlate}
                onChange={(e) => setVehiclePlate(e.target.value.toUpperCase())}
                placeholder="e.g. 2AX-1234 PP"
                className="w-full p-2.5 bg-slate-50 border border-slate-300 rounded-xl font-mono font-bold text-xs text-slate-900 outline-none uppercase focus:border-[#0D6B4E] focus:bg-white"
              />
              <p className="text-[10px] text-slate-400 mt-1">
                Used for automatic license plate recognition (LPR) barrier access.
              </p>
            </div>

            {/* Rules & Policy Note */}
            <div className="p-3 rounded-xl bg-emerald-50/70 border border-emerald-200/70 text-[11px] text-emerald-900 space-y-1">
              <span className="font-bold block">Smart Guarantee:</span>
              <p className="leading-relaxed">
                Free cancellation up to 15 minutes before booking start. Gate barrier scans license plate for touchless entry.
              </p>
            </div>

            {/* Error banner if space occupied */}
            {availabilityError && (
              <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-[11px] flex items-center gap-2">
                <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
                <span>{availabilityError}</span>
              </div>
            )}

            {/* Next Action Button */}
            <button
              type="button"
              onClick={handleProceedToReview}
              className="w-full py-3.5 px-4 rounded-xl bg-[#16A34A] hover:bg-[#15803D] active:bg-[#166534] text-white font-bold text-xs uppercase tracking-wider transition shadow-md flex items-center justify-center gap-2 cursor-pointer"
            >
              <span>{isFreeLot ? 'Confirm Free Space ($0.00)' : `Review Price (${formatPrice(pricing.totalAmount)})`}</span>
              <ArrowRight className="w-4 h-4" />
            </button>

          </div>
        )}

        {/* ========================================================================= */}
        {/* STEP 3 & 4: REVIEW PRICE, SELECT PAYMENT & CONFIRM */}
        {/* ========================================================================= */}
        {step === 'review_pay' && (
          <div className="p-4 sm:p-5 overflow-y-auto space-y-4 text-xs text-slate-800">
            
            {/* Transparent Price Summary Breakdown */}
            <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200/90 space-y-2.5">
              <h3 className="font-extrabold text-slate-900 text-xs uppercase tracking-wider pb-1 border-b border-slate-200">
                Payment Summary
              </h3>

              {/* Scheduled Time & Calculated End Time Banner */}
              <div className="bg-white p-2.5 rounded-xl border border-slate-200 text-[11px] grid grid-cols-2 gap-2">
                <div>
                  <span className="text-[10px] text-slate-400 block font-semibold">Start Time</span>
                  <span className="font-extrabold text-slate-900">{timeframe.formattedStart}</span>
                </div>
                <div className="text-right">
                  <span className="text-[10px] text-slate-400 block font-semibold">Calculated Expiry</span>
                  <span className="font-extrabold text-[#0D6B4E]">{timeframe.formattedEnd}</span>
                </div>
              </div>

              <div className="flex justify-between">
                <span className="text-slate-500">Parking Fee ({hours}h × ${pricing.hourlyRate.toFixed(2)}):</span>
                <span className="font-mono font-bold text-slate-900">${(hours * pricing.hourlyRate).toFixed(2)}</span>
              </div>

              <div className="flex justify-between">
                <span className="text-slate-500">Service Fee:</span>
                <span className="font-mono font-bold text-slate-900">
                  {pricing.serviceFee === 0 ? 'FREE ($0.00)' : '$0.20'}
                </span>
              </div>

              {pricing.discountAmount > 0 && (
                <div className="flex justify-between text-emerald-700 font-bold">
                  <span>Smart Pass Discount (15%):</span>
                  <span className="font-mono">-${pricing.discountAmount.toFixed(2)}</span>
                </div>
              )}

              <div className="pt-2 border-t border-slate-200 flex justify-between items-center">
                <div>
                  <span className="font-extrabold text-slate-900 block text-xs">Total Payable</span>
                  <span className="text-[10px] text-slate-400">All taxes included</span>
                </div>
                <div className="text-right">
                  <span className="text-lg font-black font-mono text-[#0D6B4E] block leading-tight">
                    {formatPrice(pricing.totalAmount)}
                  </span>
                  <span className="text-[10px] text-slate-500 font-mono">
                    {Math.round(pricing.totalAmount * 4000).toLocaleString()} ៛
                  </span>
                </div>
              </div>
            </div>

            {/* Payment Method Selector (skipped / optional for $0.00 FREE public spaces) */}
            {isFreeLot ? (
              <div className="p-3.5 rounded-2xl bg-green-50 border border-green-200 text-xs text-green-900 flex items-start gap-2.5">
                <CheckCircle2 className="w-4 h-4 text-[#16A34A] shrink-0 mt-0.5" />
                <div>
                  <p className="font-extrabold">No Payment Required — Public Free Parking</p>
                  <p className="text-[11px] text-green-800 mt-0.5">
                    This Phnom Penh public parking space is $0.00. Confirm below to reserve Bay {activeSpace.spaceNumber} and start navigation immediately.
                  </p>
                </div>
              </div>
            ) : (
            <div>
              <label className="text-[11px] font-bold uppercase tracking-wider text-slate-500 block mb-1.5">
                Select Payment Method
              </label>
              <div className="grid grid-cols-2 gap-2">
                {[
                  { id: 'khqr', label: 'Bakong KHQR', sub: 'Scan with any bank' },
                  { id: 'aba_pay', label: 'ABA PAY', sub: 'Instant mobile push' },
                  { id: 'wing', label: 'Wing Bank', sub: 'Wing Money App' },
                  { id: 'card', label: 'Credit Card', sub: 'Visa / Mastercard' }
                ].map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setPaymentMethod(item.id as any)}
                    className={`p-2.5 rounded-xl border text-left transition flex items-center gap-2 cursor-pointer ${
                      paymentMethod === item.id
                        ? 'border-[#0284C7] bg-sky-50/70 ring-1 ring-sky-500/20'
                        : 'border-slate-200 bg-white hover:bg-slate-50'
                    }`}
                  >
                    <div className="w-7 h-7 rounded-lg bg-[#0F2A4A] text-white flex items-center justify-center font-bold text-[10px] shrink-0">
                      {item.id === 'khqr' ? 'QR' : item.id === 'aba_pay' ? 'ABA' : item.id === 'wing' ? 'W' : 'CC'}
                    </div>
                    <div className="min-w-0">
                      <div className="text-xs font-bold text-slate-900 truncate">{item.label}</div>
                      <div className="text-[10px] text-slate-400 truncate">{item.sub}</div>
                    </div>
                  </button>
                ))}
              </div>
            </div>
            )}

            {/* Cancellation Terms */}
            <div className="text-[11px] text-slate-500 bg-slate-50 p-2.5 rounded-xl border border-slate-100">
              <span className="font-semibold text-slate-700 block">Cancellation Policy:</span>
              Cancel free of charge anytime prior to your scheduled check-in time.
            </div>

            {/* Availability / Submission Error Banner */}
            {availabilityError && (
              <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-[11px] flex items-center gap-2">
                <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
                <span>{availabilityError}</span>
              </div>
            )}

            {/* Confirm & Pay Button */}
            <button
              type="button"
              disabled={isSubmitting}
              onClick={handleConfirmBooking}
              className="w-full py-3.5 px-4 rounded-xl bg-[#16A34A] hover:bg-[#15803D] active:bg-[#166534] text-white font-bold text-xs uppercase tracking-wider transition shadow-md flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
            >
              {isSubmitting ? (
                <>
                  <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                  <span>Processing Reservation...</span>
                </>
              ) : (
                <>
                  <ShieldCheck className="w-4 h-4 text-emerald-100" />
                  <span>{isFreeLot ? 'Confirm Free Space ($0.00)' : `Confirm & Pay ${formatPrice(pricing.totalAmount)}`}</span>
                </>
              )}
            </button>

          </div>
        )}

        {/* ========================================================================= */}
        {/* STEP 5: BOOKING CONFIRMATION & NAVIGATION HANDOFF */}
        {/* ========================================================================= */}
        {step === 'confirmed' && createdBookingResult && (
          <div className="p-5 overflow-y-auto space-y-4 text-center text-slate-800 text-xs">
            
            <div className="w-14 h-14 rounded-full bg-emerald-100 text-emerald-600 flex items-center justify-center mx-auto shadow-xs">
              <CheckCircle2 className="w-9 h-9" />
            </div>

            <div>
              <span className="text-[10px] font-mono font-bold uppercase tracking-wider text-emerald-700 bg-emerald-50 px-2.5 py-0.5 rounded-full border border-emerald-200">
                Reservation Active
              </span>
              <h3 className="text-lg font-black text-slate-900 mt-1">
                You're Ready to Park!
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                Ref: <span className="font-mono font-bold text-slate-800">{createdBookingResult.id}</span>
              </p>
            </div>

            {/* Confirmation Details Card */}
            <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200 text-left space-y-2 text-xs">
              <div className="flex justify-between">
                <span className="text-slate-500">Location:</span>
                <span className="font-bold text-slate-900">{createdBookingResult.lotName}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Assigned Bay:</span>
                <span className="font-bold text-emerald-800 font-mono">
                  Bay {createdBookingResult.spaceNumber} ({createdBookingResult.level})
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Vehicle Plate:</span>
                <span className="font-mono font-bold text-slate-900">{createdBookingResult.vehiclePlate}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Check-in:</span>
                <span className="font-bold text-slate-900">
                  {new Date(createdBookingResult.startTime).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Duration:</span>
                <span className="font-bold text-slate-900">{createdBookingResult.durationHours} hours</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Calculated Expiry:</span>
                <span className="font-bold text-[#0D6B4E]">
                  {new Date(createdBookingResult.endTime).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                </span>
              </div>
              <div className="flex justify-between pt-1 border-t border-slate-200">
                <span className="text-slate-500">Status:</span>
                <span className="font-bold text-green-700">{isFreeLot ? 'Confirmed (Free Pass)' : 'Confirmed & Paid'}</span>
              </div>
            </div>

            {/* Navigation & Bookings Actions */}
            <div className="space-y-2 pt-1">
              <button
                type="button"
                onClick={() => {
                  onClose();
                  startNavigationToLot(activeLot);
                }}
                className="w-full py-3.5 px-4 rounded-xl bg-[#16A34A] hover:bg-[#15803D] text-white font-bold text-xs uppercase tracking-wider transition shadow-md flex items-center justify-center gap-2 cursor-pointer"
              >
                <Navigation className="w-4 h-4 fill-current text-emerald-100" />
                <span>Get Directions to {activeLot.name.split(' ')[0]}</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  onClose();
                  setDriverTab('bookings');
                }}
                className="w-full py-2.5 px-4 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs transition cursor-pointer flex items-center justify-center gap-1.5"
              >
                <Ticket className="w-4 h-4 text-slate-500" />
                <span>Go to My Bookings</span>
              </button>
            </div>

          </div>
        )}

      </div>
    </div>
  );
};
