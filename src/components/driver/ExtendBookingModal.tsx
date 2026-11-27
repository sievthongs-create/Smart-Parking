import React, { useState, useMemo, useEffect } from 'react';
import {
  X,
  Clock,
  Calendar,
  Plus,
  Minus,
  CheckCircle2,
  AlertTriangle,
  CreditCard,
  QrCode,
  Sparkles,
  ArrowRight,
  ShieldCheck,
  Building,
  Car,
  Wallet,
  Check,
  Send,
  Zap,
  Tag,
  Ticket,
  CalendarDays
} from 'lucide-react';
import { Booking, ParkingLot } from '../../types';
import { useParking } from '../../context/ParkingContext';
import {
  calculateMultiDurationFee,
  calculateDurationEnd,
  checkSpaceAvailability,
  getDurationLabel,
  formatCurrency
} from '../../utils/pricingCalculator';
import confetti from 'canvas-confetti';

interface ExtendBookingModalProps {
  booking: Booking;
  onClose: () => void;
  onSuccess: () => void;
}

export const ExtendBookingModal: React.FC<ExtendBookingModalProps> = ({
  booking,
  onClose,
  onSuccess
}) => {
  const {
    extendBooking,
    currency,
    lots,
    bookings,
    userSubscription,
    premierSubscription,
    telegramSettings
  } = useParking();

  // Step state: 'adjust' -> 'payment' -> 'success'
  const [step, setStep] = useState<'adjust' | 'payment' | 'success'>('adjust');

  // Multi-duration extension options: 'hourly' | 'daily' | 'weekly' | 'monthly'
  const [extensionType, setExtensionType] = useState<'hourly' | 'daily' | 'weekly' | 'monthly'>('hourly');
  const [extensionCount, setExtensionCount] = useState<number>(2);

  // Payment Method
  const [paymentMethod, setPaymentMethod] = useState<'khqr' | 'aba_pay' | 'wing' | 'card'>('khqr');
  const [khqrCountdown, setKhqrCountdown] = useState<number>(299);
  const [isVerifyingPayment, setIsVerifyingPayment] = useState<boolean>(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  // Target Lot info
  const targetLot: ParkingLot = useMemo(() => {
    return lots.find((l) => l.id === booking.lotId) || {
      id: booking.lotId,
      name: booking.lotName,
      nameKh: booking.lotName,
      address: 'Phnom Penh City Center',
      addressKh: 'រាជធានីភ្នំពេញ',
      district: 'Daun Penh',
      lat: 11.5564,
      lng: 104.9282,
      totalSpaces: 100,
      availableSpaces: 20,
      hourlyRate: booking.hourlyRate,
      hourlyRateKhr: Math.round(booking.hourlyRate * 4000),
      dailyRate: booking.dailyRate || Math.round(booking.hourlyRate * 12 * 100) / 100,
      weeklyRate: booking.weeklyRate,
      monthlyRate: booking.monthlyRate,
      additionalHourRate: booking.hourlyRate,
      maxBookingDays: 14,
      category: 'mall',
      features: ['covered', 'security_24_7'],
      levels: [booking.level],
      operatorId: 'op-01',
      contactPhone: '+855 12 345 678',
      imageUrl: '/src/assets/images/shopping_mall_parking_1793253327173.jpg',
      operatingHours: '24/7'
    };
  }, [lots, booking]);

  const isSubscriber = userSubscription?.status === 'active' || premierSubscription?.status === 'active';

  // Timeframe Calculations
  const originalStartDate = useMemo(() => new Date(booking.startTime), [booking.startTime]);
  const currentEndDate = useMemo(() => new Date(booking.endTime), [booking.endTime]);

  // Projected new end date computed with precise duration arithmetic (weekly 7 days, monthly calendar arithmetic)
  const projectedEndDate = useMemo(() => {
    return calculateDurationEnd(currentEndDate, extensionType, extensionCount);
  }, [currentEndDate, extensionType, extensionCount]);

  const totalAddedHours = useMemo(() => {
    return Math.max(1, Math.round((projectedEndDate.getTime() - currentEndDate.getTime()) / (3600 * 1000)));
  }, [projectedEndDate, currentEndDate]);

  // Combined total session hours
  const combinedTotalHours = (booking.durationHours || 0) + totalAddedHours;
  const combinedDays = Math.floor(combinedTotalHours / 24);
  const combinedRemainingHours = combinedTotalHours % 24;

  // Real-time Availability & Conflict Detection
  const availabilityResult = useMemo(() => {
    return checkSpaceAvailability(
      booking.spaceId,
      currentEndDate.getTime(),
      projectedEndDate.getTime(),
      bookings,
      booking.id
    );
  }, [booking.spaceId, booking.id, currentEndDate, projectedEndDate, bookings]);

  // Pricing Calculation using facility rates
  const pricingBreakdown = useMemo(() => {
    return calculateMultiDurationFee(targetLot, extensionType, extensionCount, isSubscriber);
  }, [targetLot, extensionType, extensionCount, isSubscriber]);

  // Currency formatters
  const formatMoney = (usd: number) => {
    if (currency === 'KHR') {
      return `${Math.round(usd * 4000).toLocaleString()} ៛`;
    }
    return `$${usd.toFixed(2)}`;
  };

  const totalUsd = pricingBreakdown.totalAmount;
  const totalKhr = pricingBreakdown.totalKhr;

  // KHQR Timer
  useEffect(() => {
    if (step !== 'payment' || paymentMethod !== 'khqr') return;
    const interval = setInterval(() => {
      setKhqrCountdown((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);
    return () => clearInterval(interval);
  }, [step, paymentMethod]);

  const handleExtensionTypeChange = (type: 'hourly' | 'daily' | 'weekly' | 'monthly') => {
    setExtensionType(type);
    setErrorMessage(null);
    if (type === 'hourly' && extensionCount > 24) setExtensionCount(2);
    else if (type === 'daily' && extensionCount > 14) setExtensionCount(1);
    else if (type === 'weekly' && extensionCount > 4) setExtensionCount(1);
    else if (type === 'monthly' && extensionCount > 3) setExtensionCount(1);
  };

  const handleProceedToPayment = () => {
    if (!pricingBreakdown.hasConfiguredRate) {
      setErrorMessage(pricingBreakdown.rateErrorMessage || 'The selected extension duration is not supported.');
      return;
    }
    if (!availabilityResult.isAvailable) {
      setErrorMessage(
        availabilityResult.message ||
          `Space ${booking.spaceNumber} is reserved during this extension window. Please choose a shorter duration.`
      );
      return;
    }
    setErrorMessage(null);
    setStep('payment');
  };

  // Payment Verification & Confirmation
  const handleConfirmAndPay = async () => {
    setIsVerifyingPayment(true);
    setErrorMessage(null);

    // Call extension with multi-duration payload
    setTimeout(async () => {
      try {
        const res = await extendBooking(booking.id, {
          durationType: extensionType,
          count: extensionCount,
          paymentMethod
        });

        setIsVerifyingPayment(false);

        if (res.success) {
          setStep('success');
          confetti({
            particleCount: 80,
            spread: 70,
            origin: { y: 0.6 }
          });
        } else {
          setErrorMessage(res.message || 'Payment verification failed. Please try again.');
          setStep('adjust');
        }
      } catch (err: any) {
        setIsVerifyingPayment(false);
        setErrorMessage(err?.message || 'Transaction error occurred during extension confirmation.');
      }
    }, 1000);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-slate-950/70 backdrop-blur-xs select-none animate-in fade-in duration-150"
      onClick={(e) => {
        if (e.target === e.currentTarget && !isVerifyingPayment) onClose();
      }}
    >
      <div
        className="bg-white rounded-[32px] max-w-lg w-full overflow-hidden shadow-2xl border border-slate-200 flex flex-col max-h-[92vh] animate-in zoom-in-95 duration-150"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="bg-gradient-to-r from-emerald-800 to-[#0D6B4E] text-white p-5 flex items-center justify-between shrink-0 shadow-md">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-white/15 flex items-center justify-center text-emerald-200 shadow-inner">
              <Clock className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-1.5">
                <span className="text-[10px] font-mono uppercase tracking-widest text-emerald-200 font-bold">
                  Flexible Booking Extension
                </span>
                <span className="text-[10px] font-mono px-2 py-0.2 rounded-full bg-white/15 text-white">
                  Ref: {booking.id}
                </span>
              </div>
              <h3 className="font-extrabold text-base sm:text-lg text-white">
                {step === 'adjust' && 'Extend Parking Duration'}
                {step === 'payment' && 'Confirm Extension Payment'}
                {step === 'success' && 'Extension Confirmed!'}
              </h3>
            </div>
          </div>
          <button
            onClick={onClose}
            disabled={isVerifyingPayment}
            className="w-8 h-8 rounded-full bg-white/10 hover:bg-white/20 text-white flex items-center justify-center transition cursor-pointer disabled:opacity-40"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Scrollable Body */}
        <div className="p-5 sm:p-6 overflow-y-auto space-y-5 text-slate-800 text-xs flex-1">
          {/* STEP 1: DURATION ADJUSTMENT & PRICE PREVIEW */}
          {step === 'adjust' && (
            <div className="space-y-4">
              {/* 1. Original Booking Card */}
              <div className="bg-slate-50 rounded-2xl p-4 border border-slate-200/90 space-y-2.5">
                <div className="flex items-center justify-between">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500">
                    Current Active Session
                  </span>
                  <span className="text-[11px] font-mono font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-full border border-emerald-200">
                    Spot {booking.spaceNumber} ({booking.level})
                  </span>
                </div>

                <div className="flex items-start justify-between gap-3">
                  <div className="space-y-1 min-w-0">
                    <h4 className="font-extrabold text-sm text-slate-900 truncate">
                      {booking.lotName}
                    </h4>
                    <p className="text-[11px] text-slate-600 font-mono font-bold flex items-center gap-1.5">
                      <Car className="w-3.5 h-3.5 text-slate-400" />
                      <span>{booking.vehiclePlate}</span>
                    </p>
                  </div>
                  <div className="text-right shrink-0">
                    <span className="text-[10px] text-slate-400 block uppercase font-bold">Current Rate</span>
                    <span className="font-bold text-slate-800 text-xs">${booking.hourlyRate.toFixed(2)}/hr</span>
                  </div>
                </div>

                {/* Original Timeline */}
                <div className="grid grid-cols-2 gap-2 pt-2 border-t border-slate-200 text-slate-700">
                  <div className="bg-white p-2 rounded-xl border border-slate-200">
                    <span className="text-[10px] text-slate-400 block font-semibold">Start Time</span>
                    <span className="font-bold text-slate-800 text-xs">
                      {originalStartDate.toLocaleDateString([], { month: 'short', day: 'numeric' })},{' '}
                      {originalStartDate.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                    </span>
                  </div>
                  <div className="bg-white p-2 rounded-xl border border-slate-200">
                    <span className="text-[10px] text-slate-400 block font-semibold">Current Expiry</span>
                    <span className="font-bold text-slate-900 text-xs">
                      {currentEndDate.toLocaleDateString([], { month: 'short', day: 'numeric' })},{' '}
                      {currentEndDate.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                    </span>
                  </div>
                </div>
              </div>

              {/* 2. Error message banner if any */}
              {errorMessage && (
                <div className="bg-rose-50 border border-rose-300 rounded-2xl p-3 text-xs text-rose-900 flex items-start gap-2.5">
                  <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
                  <p className="text-[11px] leading-relaxed font-semibold">{errorMessage}</p>
                </div>
              )}

              {/* 3. Duration Type Segmented Control (Hourly, Daily, Weekly, Monthly) */}
              <div className="bg-white rounded-2xl p-4 border border-slate-200 shadow-xs space-y-3.5">
                <div className="flex items-center justify-between">
                  <label className="font-extrabold text-slate-900 flex items-center gap-1.5 text-xs">
                    <Calendar className="w-4 h-4 text-[#0D6B4E]" />
                    <span>Choose Extension Duration</span>
                  </label>
                  <span className="text-[11px] font-mono font-bold text-[#0D6B4E] bg-emerald-50 px-2 py-0.5 rounded-full border border-emerald-200">
                    +{getDurationLabel(extensionType, extensionCount, totalAddedHours)}
                  </span>
                </div>

                {/* 4 Tabs */}
                <div className="grid grid-cols-4 gap-1 p-1 bg-slate-100 rounded-xl border border-slate-200">
                  {(['hourly', 'daily', 'weekly', 'monthly'] as const).map((type) => (
                    <button
                      key={type}
                      type="button"
                      onClick={() => handleExtensionTypeChange(type)}
                      className={`py-1.5 px-1 rounded-lg text-xs font-bold transition capitalize cursor-pointer text-center ${
                        extensionType === type
                          ? 'bg-[#0D6B4E] text-white shadow-xs'
                          : 'text-slate-700 hover:bg-slate-200'
                      }`}
                    >
                      {type}
                    </button>
                  ))}
                </div>

                {/* Stepper Grid */}
                <div className="bg-slate-50 p-3 rounded-2xl border border-slate-200 space-y-2">
                  <div className="flex justify-between items-center text-xs">
                    <span className="font-bold text-slate-700 capitalize">
                      {extensionType} Extension Count
                    </span>
                    <span className="text-[10px] text-slate-500 font-mono">
                      {getDurationLabel(extensionType, extensionCount)}
                    </span>
                  </div>

                  <div className="flex items-center justify-between bg-white rounded-xl p-1 border border-slate-200">
                    <button
                      type="button"
                      onClick={() => setExtensionCount((c) => Math.max(1, c - 1))}
                      disabled={extensionCount <= 1}
                      className="w-9 h-9 rounded-lg bg-slate-100 hover:bg-slate-200 disabled:opacity-30 text-slate-700 flex items-center justify-center font-bold text-sm transition cursor-pointer"
                    >
                      <Minus className="w-4 h-4" />
                    </button>

                    <div className="text-center px-4">
                      <span className="text-lg font-black text-slate-900 font-mono">
                        {extensionCount}
                      </span>
                      <span className="text-[10px] text-slate-500 capitalize block font-medium">
                        {extensionType === 'hourly'
                          ? `Hour${extensionCount > 1 ? 's' : ''}`
                          : extensionType === 'daily'
                          ? `Day${extensionCount > 1 ? 's' : ''}`
                          : extensionType === 'weekly'
                          ? `Week${extensionCount > 1 ? 's' : ''} (${extensionCount * 7}d)`
                          : `Month${extensionCount > 1 ? 's' : ''}`}
                      </span>
                    </div>

                    <button
                      type="button"
                      onClick={() => setExtensionCount((c) => c + 1)}
                      className="w-9 h-9 rounded-lg bg-emerald-50 hover:bg-emerald-100 text-emerald-800 flex items-center justify-center font-bold text-sm transition cursor-pointer"
                    >
                      <Plus className="w-4 h-4" />
                    </button>
                  </div>

                  {/* Quick Pills */}
                  <div className="flex items-center gap-1 pt-1">
                    {extensionType === 'hourly' &&
                      [1, 2, 3, 4, 8].map((h) => (
                        <button
                          key={h}
                          type="button"
                          onClick={() => setExtensionCount(h)}
                          className={`flex-1 py-1 rounded-lg text-[10px] font-bold transition cursor-pointer border ${
                            extensionCount === h
                              ? 'bg-emerald-700 border-emerald-700 text-white'
                              : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-100'
                          }`}
                        >
                          +{h}h
                        </button>
                      ))}
                    {extensionType === 'daily' &&
                      [1, 2, 3, 5, 7].map((d) => (
                        <button
                          key={d}
                          type="button"
                          onClick={() => setExtensionCount(d)}
                          className={`flex-1 py-1 rounded-lg text-[10px] font-bold transition cursor-pointer border ${
                            extensionCount === d
                              ? 'bg-emerald-700 border-emerald-700 text-white'
                              : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-100'
                          }`}
                        >
                          +{d}d
                        </button>
                      ))}
                    {extensionType === 'weekly' &&
                      [1, 2, 3, 4].map((w) => (
                        <button
                          key={w}
                          type="button"
                          onClick={() => setExtensionCount(w)}
                          className={`flex-1 py-1 rounded-lg text-[10px] font-bold transition cursor-pointer border ${
                            extensionCount === w
                              ? 'bg-emerald-700 border-emerald-700 text-white'
                              : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-100'
                          }`}
                        >
                          +{w}w
                        </button>
                      ))}
                    {extensionType === 'monthly' &&
                      [1, 2, 3].map((m) => (
                        <button
                          key={m}
                          type="button"
                          onClick={() => setExtensionCount(m)}
                          className={`flex-1 py-1 rounded-lg text-[10px] font-bold transition cursor-pointer border ${
                            extensionCount === m
                              ? 'bg-emerald-700 border-emerald-700 text-white'
                              : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-100'
                          }`}
                        >
                          +{m}m
                        </button>
                      ))}
                  </div>
                </div>
              </div>

              {/* 4. New Departure Date & Time Preview */}
              <div className="bg-emerald-50/70 rounded-2xl p-4 border border-emerald-200 space-y-2">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-extrabold text-emerald-950 flex items-center gap-1">
                    <Sparkles className="w-3.5 h-3.5 text-emerald-600" />
                    <span>Projected New Departure Time</span>
                  </span>
                  <span className="text-[10px] font-mono font-bold text-emerald-800 bg-emerald-100 px-2 py-0.5 rounded-full">
                    +{totalAddedHours} Hours Added
                  </span>
                </div>

                <div className="flex items-center justify-between pt-1">
                  <div>
                    <span className="text-[10px] text-emerald-800 uppercase block font-semibold">New End Time</span>
                    <h4 className="font-black text-sm sm:text-base text-emerald-950 font-mono">
                      {projectedEndDate.toLocaleDateString([], {
                        weekday: 'short',
                        month: 'short',
                        day: 'numeric',
                        year: 'numeric'
                      })}{' '}
                      · {projectedEndDate.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                    </h4>
                  </div>
                  <div className="text-right">
                    <span className="text-[10px] text-emerald-800 uppercase block font-semibold">Total Session</span>
                    <span className="text-xs font-bold text-emerald-900 font-mono">
                      {combinedDays > 0 ? `${combinedDays}d ${combinedRemainingHours}h` : `${combinedTotalHours}h`}
                    </span>
                  </div>
                </div>
              </div>

              {/* 5. Real-time Space Availability Indicator */}
              <div
                className={`p-3.5 rounded-2xl border flex items-start gap-2.5 ${
                  availabilityResult.isAvailable
                    ? 'bg-emerald-50/80 border-emerald-200 text-emerald-900'
                    : 'bg-rose-50 border-rose-200 text-rose-900'
                }`}
              >
                {availabilityResult.isAvailable ? (
                  <>
                    <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                    <div>
                      <strong className="block text-xs font-bold">
                        Space {booking.spaceNumber} is Available
                      </strong>
                      <p className="text-[11px] text-emerald-800 leading-relaxed">
                        No upcoming reservation conflicts detected for this bay through {projectedEndDate.toLocaleDateString([], { month: 'short', day: 'numeric' })} {projectedEndDate.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}.
                      </p>
                    </div>
                  </>
                ) : (
                  <>
                    <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
                    <div>
                      <strong className="block text-xs font-bold">Space Schedule Conflict</strong>
                      <p className="text-[11px] text-rose-800 leading-relaxed">
                        {availabilityResult.message ||
                          `Another driver has reserved Space ${booking.spaceNumber} during this period. Please choose a shorter extension.`}
                      </p>
                    </div>
                  </>
                )}
              </div>

              {/* 6. Unconfigured Rate Warning */}
              {!pricingBreakdown.hasConfiguredRate && (
                <div className="bg-amber-50 border border-amber-300 rounded-2xl p-3.5 text-xs text-amber-950 flex items-start gap-2.5">
                  <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
                  <div>
                    <strong className="block text-xs font-bold text-amber-900">Rate Not Configured</strong>
                    <p className="text-[11px] text-amber-800">
                      {pricingBreakdown.rateErrorMessage || `This facility does not offer ${extensionType} extension rates.`}
                    </p>
                  </div>
                </div>
              )}

              {/* 7. Pricing Summary */}
              <div className="bg-white rounded-2xl p-4 border border-slate-200 space-y-2.5">
                <div className="flex items-center justify-between text-xs border-b border-slate-100 pb-2">
                  <span className="font-extrabold text-slate-900 flex items-center gap-1.5">
                    <Tag className="w-3.5 h-3.5 text-[#0D6B4E]" />
                    <span>Extension Fee Calculation</span>
                  </span>
                  <span className="text-[11px] text-slate-500 font-medium">
                    Rate: ${pricingBreakdown.rateApplied.toFixed(2)} / {pricingBreakdown.rateUnit}
                  </span>
                </div>

                <div className="flex justify-between text-xs text-slate-600">
                  <span>
                    Subtotal ({getDurationLabel(extensionType, extensionCount)})
                  </span>
                  <span className="font-mono font-bold text-slate-900">
                    ${pricingBreakdown.subtotal.toFixed(2)}
                  </span>
                </div>

                {isSubscriber && pricingBreakdown.discountAmount > 0 && (
                  <div className="flex justify-between text-xs text-emerald-800 bg-emerald-50 px-2 py-1 rounded-lg font-bold border border-emerald-200">
                    <span>VIP Subscriber Discount (15%)</span>
                    <span className="font-mono">-${pricingBreakdown.discountAmount.toFixed(2)}</span>
                  </div>
                )}

                <div className="flex justify-between items-center pt-2 border-t border-slate-200">
                  <div>
                    <span className="font-black text-sm text-slate-900 block">Total Extension Charge</span>
                    <span className="text-[10px] text-slate-400 font-mono">
                      ≈ {totalKhr.toLocaleString()} KHR
                    </span>
                  </div>
                  <div className="text-right">
                    <span className="text-lg font-black text-[#0D6B4E] font-mono">
                      ${totalUsd.toFixed(2)}
                    </span>
                  </div>
                </div>
              </div>

              {/* Proceed Button */}
              <button
                type="button"
                onClick={handleProceedToPayment}
                disabled={!availabilityResult.isAvailable || !pricingBreakdown.hasConfiguredRate}
                className="w-full py-4 px-6 rounded-full bg-[#0D6B4E] hover:bg-[#094F39] text-white font-black text-sm shadow-md transition flex items-center justify-center gap-2 cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
              >
                {!pricingBreakdown.hasConfiguredRate ? (
                  <span>Rate Not Available for this Duration</span>
                ) : !availabilityResult.isAvailable ? (
                  <span>Unavailable (Schedule Conflict)</span>
                ) : (
                  <>
                    <span>Proceed to Confirm Extension (${totalUsd.toFixed(2)})</span>
                    <ArrowRight className="w-4 h-4" />
                  </>
                )}
              </button>
            </div>
          )}

          {/* STEP 2: PAYMENT CONFIRMATION */}
          {step === 'payment' && (
            <div className="space-y-4">
              <div className="bg-slate-50 p-4 rounded-2xl border border-slate-200 space-y-2">
                <span className="text-[10px] font-bold uppercase text-slate-400 block">Extension Summary</span>
                <div className="flex justify-between items-center text-xs">
                  <span>Additional Duration:</span>
                  <span className="font-black text-slate-900">{getDurationLabel(extensionType, extensionCount)}</span>
                </div>
                <div className="flex justify-between items-center text-xs">
                  <span>New Valid Until:</span>
                  <span className="font-bold text-slate-900">
                    {projectedEndDate.toLocaleDateString([], { month: 'short', day: 'numeric' })},{' '}
                    {projectedEndDate.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                  </span>
                </div>
                <div className="flex justify-between items-center text-xs border-t border-slate-200 pt-2">
                  <span className="font-bold">Total Due:</span>
                  <span className="font-mono font-black text-[#0D6B4E] text-base">${totalUsd.toFixed(2)}</span>
                </div>
              </div>

              {/* Payment selector */}
              <div className="grid grid-cols-3 gap-2">
                {[
                  { id: 'khqr', label: 'Bakong KHQR' },
                  { id: 'aba_pay', label: 'ABA Pay' },
                  { id: 'wing', label: 'Wing Bank' }
                ].map((pm) => (
                  <button
                    key={pm.id}
                    type="button"
                    onClick={() => setPaymentMethod(pm.id as any)}
                    className={`py-2 px-1 rounded-2xl text-xs font-bold transition cursor-pointer border ${
                      paymentMethod === pm.id
                        ? 'bg-emerald-50 border-emerald-600 text-emerald-900'
                        : 'bg-white border-slate-200 text-slate-600'
                    }`}
                  >
                    {pm.label}
                  </button>
                ))}
              </div>

              {/* KHQR display */}
              <div className="bg-white rounded-2xl p-4 border border-slate-200 text-center space-y-3">
                <QrCode className="w-36 h-36 mx-auto text-slate-800" />
                <p className="text-[11px] text-slate-500">
                  Scan to approve ${totalUsd.toFixed(2)} extension fee.
                </p>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setStep('adjust')}
                  className="py-3 px-4 rounded-full border border-slate-300 hover:bg-slate-100 text-slate-700 font-bold text-xs cursor-pointer"
                >
                  Back
                </button>
                <button
                  type="button"
                  onClick={handleConfirmAndPay}
                  disabled={isVerifyingPayment}
                  className="flex-1 py-4 px-6 rounded-full bg-[#0D6B4E] hover:bg-[#094F39] text-white font-black text-sm shadow-md transition flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
                >
                  {isVerifyingPayment ? (
                    <span>Verifying Extension...</span>
                  ) : (
                    <>
                      <Check className="w-4 h-4" />
                      <span>Confirm & Pay (${totalUsd.toFixed(2)})</span>
                    </>
                  )}
                </button>
              </div>
            </div>
          )}

          {/* STEP 3: SUCCESS CONFIRMATION */}
          {step === 'success' && (
            <div className="space-y-4 text-center animate-in fade-in">
              <div className="w-14 h-14 rounded-full bg-emerald-100 text-emerald-700 flex items-center justify-center mx-auto">
                <CheckCircle2 className="w-8 h-8" />
              </div>
              <div>
                <h4 className="font-black text-lg text-slate-900">Parking Pass Extended!</h4>
                <p className="text-xs text-slate-600 mt-1">
                  Your reservation at {booking.lotName} (Bay {booking.spaceNumber}) has been extended until:
                </p>
                <p className="text-base font-black text-emerald-800 font-mono mt-1">
                  {projectedEndDate.toLocaleDateString([], { month: 'short', day: 'numeric', year: 'numeric' })},{' '}
                  {projectedEndDate.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                </p>
              </div>

              <button
                type="button"
                onClick={() => {
                  onSuccess();
                  onClose();
                }}
                className="w-full py-4 px-6 rounded-full bg-[#0D6B4E] hover:bg-[#094F39] text-white font-black text-sm shadow-md cursor-pointer"
              >
                Close & Return to Bookings
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
