import React, { useState, useEffect, useMemo } from 'react';
import confetti from 'canvas-confetti';
import { ParkingLot, ParkingSpace, Booking } from '../../types';
import { useParking } from '../../context/ParkingContext';
import {
  X,
  Clock,
  Car,
  ShieldCheck,
  CreditCard,
  QrCode,
  CheckCircle,
  Copy,
  ArrowRight,
  Sparkles,
  Calendar,
  ChevronRight,
  Check,
  Crown,
  AlertTriangle,
  AlertOctagon,
  Loader2,
  CalendarDays
} from 'lucide-react';
import { authClient } from '../../services/authClient';
import { SUBSCRIPTION_PLANS } from '../../data/subscriptionPlans';
import {
  calculateMultiDurationFee,
  calculateDurationEnd,
  getDurationLabel,
  formatCurrency
} from '../../utils/pricingCalculator';
import { BookingTimeTablePicker } from './BookingTimeTablePicker';

interface BookingModalProps {
  lot: ParkingLot;
  space: ParkingSpace;
  onClose: () => void;
  onSuccess: (booking: Booking) => void;
}

export const BookingModal: React.FC<BookingModalProps> = ({
  lot,
  space,
  onClose,
  onSuccess
}) => {
  const {
    createBooking,
    currency,
    t,
    premierSubscription,
    userSubscription,
    openSubscriptionCheckout,
    bookings
  } = useParking();

  const [step, setStep] = useState<'details' | 'payment' | 'confirmed'>('details');

  // Booking duration type: 'hourly' | 'daily' | 'weekly' | 'monthly'
  const [durationType, setDurationType] = useState<'hourly' | 'daily' | 'weekly' | 'monthly'>('hourly');
  const [durationCount, setDurationCount] = useState<number>(2);
  const [scheduleViewMode, setScheduleViewMode] = useState<'simple' | 'timetable'>('simple');

  // Start Date & Time
  const now = useMemo(() => new Date(), []);
  const defaultStartDate = useMemo(() => {
    const yyyy = now.getFullYear();
    const mm = String(now.getMonth() + 1).padStart(2, '0');
    const dd = String(now.getDate()).padStart(2, '0');
    return `${yyyy}-${mm}-${dd}`;
  }, [now]);

  const defaultStartTime = useMemo(() => {
    const rounded = new Date(now.getTime() + 10 * 60 * 1000); // 10 mins from now
    const hh = String(rounded.getHours()).padStart(2, '0');
    const mm = String(rounded.getMinutes()).padStart(2, '0');
    return `${hh}:${mm}`;
  }, [now]);

  const [startDateStr, setStartDateStr] = useState<string>(defaultStartDate);
  const [startTimeStr, setStartTimeStr] = useState<string>(defaultStartTime);

  // Quick 1-tap start time preset helper for mobile drivers
  const handleQuickTimePreset = (offsetMinutes: number) => {
    const target = new Date(Date.now() + offsetMinutes * 60 * 1000);
    const yyyy = target.getFullYear();
    const mm = String(target.getMonth() + 1).padStart(2, '0');
    const dd = String(target.getDate()).padStart(2, '0');
    const hh = String(target.getHours()).padStart(2, '0');
    const min = String(target.getMinutes()).padStart(2, '0');
    setStartDateStr(`${yyyy}-${mm}-${dd}`);
    setStartTimeStr(`${hh}:${min}`);
    setBookingErrorMessage(null);
  };

  const [vehiclePlate, setVehiclePlate] = useState<string>('2BL-8888 PHNOM PENH');
  const [paymentMethod, setPaymentMethod] = useState<'khqr' | 'aba_pay' | 'wing' | 'card'>('khqr');
  const [khqrCountdown, setKhqrCountdown] = useState<number>(299);
  const [isProcessing, setIsProcessing] = useState<boolean>(false);
  const [createdBooking, setCreatedBooking] = useState<Booking | null>(null);
  const [bookingErrorMessage, setBookingErrorMessage] = useState<string | null>(null);

  // Overstay Enforcement & Unpaid Balance Checks
  const [unpaidOverstay, setUnpaidOverstay] = useState<{
    hasOutstandingCharges: boolean;
    totalOutstandingUsd: number;
    bookingRestricted: boolean;
    restrictionReason?: string;
    outstandingCharges?: any[];
  } | null>(null);
  const [isCheckingPlate, setIsCheckingPlate] = useState<boolean>(false);
  const [isSettlingOverstay, setIsSettlingOverstay] = useState<boolean>(false);
  const [settleSuccessMsg, setSettleSuccessMsg] = useState<string | null>(null);
  const [settleErrorMsg, setSettleErrorMsg] = useState<string | null>(null);

  // Parse start date & time
  const startDateTime = useMemo(() => {
    try {
      const [year, month, day] = startDateStr.split('-').map(Number);
      const [hour, minute] = startTimeStr.split(':').map(Number);
      const d = new Date(year, month - 1, day, hour || 0, minute || 0, 0);
      return isNaN(d.getTime()) ? new Date() : d;
    } catch {
      return new Date();
    }
  }, [startDateStr, startTimeStr]);

  // Calculate projected end date & time using accurate arithmetic
  const calculatedEnd = useMemo(() => {
    return calculateDurationEnd(startDateTime, durationType, durationCount);
  }, [startDateTime, durationType, durationCount]);

  // Live Check Plate for Outstanding Overstay Penalties
  useEffect(() => {
    if (!vehiclePlate.trim()) {
      setUnpaidOverstay(null);
      return;
    }

    const timer = setTimeout(async () => {
      try {
        setIsCheckingPlate(true);
        const res = await fetch(`/api/overstay/vehicles/check/${encodeURIComponent(vehiclePlate.trim())}`);
        if (res.ok) {
          const data = await res.json();
          if (data.hasOutstandingCharges && data.totalOutstandingUsd > 0) {
            setUnpaidOverstay(data);
          } else {
            setUnpaidOverstay(null);
          }
        }
      } catch {
        // Tolerant of offline sandbox
      } finally {
        setIsCheckingPlate(false);
      }
    }, 350);

    return () => clearTimeout(timer);
  }, [vehiclePlate]);

  const handleSettleOverstay = async () => {
    if (!unpaidOverstay) return;
    setIsSettlingOverstay(true);
    setSettleSuccessMsg(null);
    setSettleErrorMsg(null);
    try {
      const token = authClient.getToken();
      const chargeId = unpaidOverstay.outstandingCharges?.[0]?.chargeId;
      const res = await fetch('/api/overstay/vehicles/pay-charge', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: token ? `Bearer ${token}` : '',
        },
        body: JSON.stringify({
          chargeId,
          vehiclePlate: vehiclePlate.trim(),
          paymentMethod: 'khqr',
        }),
      });
      const data = await res.json();
      if (res.ok && data.success) {
        setUnpaidOverstay(null);
        setSettleSuccessMsg(data.message || 'Overstay charge settled. Reservation privileges restored!');
      } else {
        setSettleErrorMsg(data.error || 'Failed to settle charge');
      }
    } catch {
      setSettleErrorMsg('Network error while settling charge');
    } finally {
      setIsSettlingOverstay(false);
    }
  };

  const isSubscriber = (userSubscription?.status === 'active') || (premierSubscription?.status === 'active');

  // Dynamic Multi-Duration Pricing Calculation
  const pricing = useMemo(() => {
    return calculateMultiDurationFee(lot, durationType, durationCount, isSubscriber);
  }, [lot, durationType, durationCount, isSubscriber]);

  const rawParkingFee = pricing.subtotal;
  const discountAmount = pricing.discountAmount;
  const serviceFee = pricing.serviceFee;
  const totalUsd = pricing.totalAmount;
  const totalKhr = pricing.totalKhr;

  const formatMoney = (usd: number) => {
    if (currency === 'KHR') {
      return `${Math.round(usd * 4000).toLocaleString()} ៛`;
    }
    return `$${usd.toFixed(2)}`;
  };

  useEffect(() => {
    if (step !== 'payment' || paymentMethod !== 'khqr') return;
    const interval = setInterval(() => {
      setKhqrCountdown((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);
    return () => clearInterval(interval);
  }, [step, paymentMethod]);

  // Adjust count when switching tabs
  const handleDurationTypeChange = (type: 'hourly' | 'daily' | 'weekly' | 'monthly') => {
    setDurationType(type);
    setBookingErrorMessage(null);
    if (type === 'hourly' && durationCount > 24) setDurationCount(2);
    else if (type === 'daily' && durationCount > 30) setDurationCount(1);
    else if (type === 'weekly' && durationCount > 8) setDurationCount(1);
    else if (type === 'monthly' && durationCount > 12) setDurationCount(1);
  };

  const handleTimetableSelect = (
    dateStr: string,
    timeStr: string,
    count: number,
    type: 'hourly' | 'daily' | 'weekly' | 'monthly'
  ) => {
    setStartDateStr(dateStr);
    setStartTimeStr(timeStr);
    setDurationCount(count);
    setDurationType(type);
    setBookingErrorMessage(null);
  };

  const handleProceedToPayment = (e: React.FormEvent) => {
    e.preventDefault();
    setBookingErrorMessage(null);
    if (!vehiclePlate.trim()) return;
    if (unpaidOverstay?.bookingRestricted) {
      return; // Blocked until settled
    }
    if (!pricing.hasConfiguredRate) {
      setBookingErrorMessage(pricing.rateErrorMessage || 'The selected duration rate is not available.');
      return;
    }
    setStep('payment');
  };

  const handleSimulatePayment = () => {
    setIsProcessing(true);
    setBookingErrorMessage(null);

    setTimeout(async () => {
      const res = await createBooking({
        lotId: lot.id,
        lotName: lot.name,
        spaceId: space.id,
        spaceNumber: space.spaceNumber,
        level: space.level,
        vehiclePlate: vehiclePlate.toUpperCase().trim(),
        bookingDurationType: durationType,
        durationCount,
        startTime: startDateTime.toISOString(),
        endTime: calculatedEnd.toISOString(),
        paymentMethod
      });

      setIsProcessing(false);

      if (res.success && res.booking) {
        setCreatedBooking(res.booking);
        setStep('confirmed');
        confetti({
          particleCount: 80,
          spread: 70,
          origin: { y: 0.6 }
        });
      } else {
        setBookingErrorMessage(res.error || 'Failed to complete booking. Please try again.');
        setStep('details');
      }
    }, 1000);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-2 sm:p-4 bg-black/65 backdrop-blur-sm animate-in fade-in duration-200"
      onClick={(e) => {
        if (e.target === e.currentTarget && !isProcessing) onClose();
      }}
    >
      <div className="bg-[#F5F7F3] rounded-[32px] shadow-[0_20px_60px_rgba(0,0,0,0.2)] border border-[#E0E6E1] w-full max-w-md overflow-hidden flex flex-col max-h-[92vh] relative select-none">
        {/* Top Header */}
        <div className="bg-[#3D5A45] text-white p-4 sm:p-5 flex items-center justify-between shrink-0">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-2xl bg-white/15 flex items-center justify-center text-emerald-200">
              <Sparkles className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-extrabold text-base sm:text-lg text-white">
                {step === 'details' && 'Book Smart Space'}
                {step === 'payment' && 'KHQR Secure Payment'}
                {step === 'confirmed' && 'Reservation Confirmed!'}
              </h3>
              <p className="text-xs text-emerald-100/90 truncate max-w-[220px]">
                {lot.name} · Spot {space.spaceNumber}
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="w-8 h-8 rounded-full bg-white/10 hover:bg-white/20 text-white flex items-center justify-center transition cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Scrollable Body */}
        <div className="p-4 sm:p-5 overflow-y-auto space-y-4 flex-1">
          {/* STEP 1: Details */}
          {step === 'details' && (
            <form onSubmit={handleProceedToPayment} className="space-y-4">
              {/* Facility & Spot Summary Card */}
              <div className="bg-white rounded-[24px] p-4 border border-[#E2EAE4] shadow-sm flex items-center gap-3.5">
                <img
                  src={lot.imageUrl}
                  alt={lot.name}
                  className="w-16 h-16 rounded-2xl object-cover border border-[#E8EEE8] shrink-0"
                />
                <div className="min-w-0 flex-1">
                  <span className="text-[10px] font-bold text-[#738879] uppercase">Reserved Bay</span>
                  <h4 className="font-black text-[#1C2C21] text-base truncate">{lot.name}</h4>
                  <div className="flex items-center gap-2 mt-0.5">
                    <span className="text-xs font-mono font-black text-[#4A6B53] bg-[#EAF2EC] px-2 py-0.5 rounded-full">
                      Space {space.spaceNumber}
                    </span>
                    <span className="text-xs text-[#697E6E]">{space.level}</span>
                  </div>
                </div>
              </div>

              {/* Priority Booking Early Access Badge (Only shown if facility participates) */}
              {lot.supportsEarlyAccess && (
                <div className={`p-3.5 rounded-2xl border text-xs flex items-center justify-between gap-3 ${
                  isSubscriber
                    ? 'bg-amber-50/90 border-amber-200 text-amber-950'
                    : 'bg-slate-50 border-slate-200 text-slate-700'
                }`}>
                  <div className="flex items-center gap-2.5 min-w-0">
                    <Crown className={`w-4 h-4 shrink-0 ${isSubscriber ? 'text-amber-500 fill-amber-400' : 'text-slate-400'}`} />
                    <div className="min-w-0">
                      <span className="font-extrabold text-xs block truncate">
                        {isSubscriber ? '⭐ 15-Min Priority Early Access Active' : '⭐ Priority Booking Participating Facility'}
                      </span>
                      <span className="text-[11px] text-slate-500 block leading-tight">
                        {isSubscriber
                          ? 'Your Premium subscription entitles you to book available spaces 15 minutes before general access opens.'
                          : 'Premium members receive 15-minute early access window. General booking is also open.'}
                      </span>
                    </div>
                  </div>
                  {!isSubscriber && (
                    <button
                      type="button"
                      onClick={() => {
                        onClose();
                        const weeklyPlan = SUBSCRIPTION_PLANS.find((p) => p.id === 'weekly') || SUBSCRIPTION_PLANS[1];
                        openSubscriptionCheckout(weeklyPlan);
                      }}
                      className="px-3 py-1.5 rounded-xl bg-amber-500 hover:bg-amber-600 text-slate-950 font-black text-[10px] uppercase shrink-0 transition cursor-pointer shadow-xs"
                    >
                      Upgrade
                    </button>
                  )}
                </div>
              )}

              {/* Error banner if booking failed or scheduling conflict */}
              {bookingErrorMessage && (
                <div className="bg-rose-50 border border-rose-300 rounded-2xl p-3 text-xs text-rose-900 flex items-start gap-2.5">
                  <AlertOctagon className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
                  <div className="space-y-0.5">
                    <span className="font-bold text-xs">Booking Notice</span>
                    <p className="text-[11px] text-rose-800 leading-relaxed">{bookingErrorMessage}</p>
                  </div>
                </div>
              )}

              {/* DURATION TYPE SELECTOR: Hourly, Daily, Weekly, Monthly */}
              <div className="bg-white rounded-[24px] p-4 border border-[#E2EAE4] shadow-sm space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-[#35523E] flex items-center gap-1.5">
                    <Clock className="w-3.5 h-3.5 text-[#4A6B53]" />
                    Booking Duration Type
                  </span>
                  <span className="text-[11px] font-bold text-[#4A6B53]">
                    {getDurationLabel(durationType, durationCount)}
                  </span>
                </div>

                {/* 4 Segmented Duration Tabs */}
                <div className="grid grid-cols-4 gap-1 p-1 bg-[#F1F5F2] rounded-2xl border border-[#E0E9E2]">
                  {(['hourly', 'daily', 'weekly', 'monthly'] as const).map((type) => {
                    const isSelected = durationType === type;
                    const labels = {
                      hourly: 'Hourly',
                      daily: 'Daily',
                      weekly: 'Weekly',
                      monthly: 'Monthly'
                    };
                    return (
                      <button
                        key={type}
                        type="button"
                        onClick={() => handleDurationTypeChange(type)}
                        className={`py-2 px-1 rounded-xl text-xs font-extrabold transition cursor-pointer capitalize text-center ${
                          isSelected
                            ? 'bg-[#4A6B53] text-white shadow-xs'
                            : 'text-[#4A6B53] hover:bg-white/60'
                        }`}
                      >
                        {labels[type]}
                      </button>
                    );
                  })}
                </div>

                {/* Duration Count Selector based on type */}
                <div className="space-y-2 pt-1">
                  {durationType === 'hourly' && (
                    <div className="space-y-2">
                      <div className="flex items-center justify-between text-xs text-[#697E6E]">
                        <span>Select Hours:</span>
                        <span className="font-bold text-[#1C2C21]">{durationCount} Hours</span>
                      </div>
                      <div className="grid grid-cols-5 gap-1.5">
                        {[1, 2, 3, 4, 8].map((h) => (
                          <button
                            key={h}
                            type="button"
                            onClick={() => setDurationCount(h)}
                            className={`py-1.5 rounded-xl text-xs font-bold transition cursor-pointer ${
                              durationCount === h
                                ? 'bg-[#3D5A45] text-white shadow-xs'
                                : 'bg-[#F2F6F3] text-[#3D5A45] hover:bg-[#E2ECE4]'
                            }`}
                          >
                            {h}h
                          </button>
                        ))}
                      </div>
                      <div className="flex items-center justify-between pt-1">
                        <span className="text-[11px] text-[#7A8E80]">Custom Hours:</span>
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => setDurationCount((c) => Math.max(1, c - 1))}
                            className="w-7 h-7 rounded-lg bg-[#EAEFEA] text-[#3D5A45] font-black text-sm flex items-center justify-center hover:bg-[#DDE7DE] cursor-pointer"
                          >
                            -
                          </button>
                          <span className="font-mono font-bold text-xs w-6 text-center">{durationCount}</span>
                          <button
                            type="button"
                            onClick={() => setDurationCount((c) => Math.min(48, c + 1))}
                            className="w-7 h-7 rounded-lg bg-[#EAEFEA] text-[#3D5A45] font-black text-sm flex items-center justify-center hover:bg-[#DDE7DE] cursor-pointer"
                          >
                            +
                          </button>
                        </div>
                      </div>
                    </div>
                  )}

                  {durationType === 'daily' && (
                    <div className="space-y-2">
                      <div className="flex items-center justify-between text-xs text-[#697E6E]">
                        <span>Select Days:</span>
                        <span className="font-bold text-[#1C2C21]">{durationCount} Days</span>
                      </div>
                      <div className="grid grid-cols-5 gap-1.5">
                        {[1, 2, 3, 5, 7].map((d) => (
                          <button
                            key={d}
                            type="button"
                            onClick={() => setDurationCount(d)}
                            className={`py-1.5 rounded-xl text-xs font-bold transition cursor-pointer ${
                              durationCount === d
                                ? 'bg-[#3D5A45] text-white shadow-xs'
                                : 'bg-[#F2F6F3] text-[#3D5A45] hover:bg-[#E2ECE4]'
                            }`}
                          >
                            {d}d
                          </button>
                        ))}
                      </div>
                      <div className="flex items-center justify-between pt-1">
                        <span className="text-[11px] text-[#7A8E80]">Custom Days:</span>
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => setDurationCount((c) => Math.max(1, c - 1))}
                            className="w-7 h-7 rounded-lg bg-[#EAEFEA] text-[#3D5A45] font-black text-sm flex items-center justify-center hover:bg-[#DDE7DE] cursor-pointer"
                          >
                            -
                          </button>
                          <span className="font-mono font-bold text-xs w-6 text-center">{durationCount}</span>
                          <button
                            type="button"
                            onClick={() => setDurationCount((c) => Math.min(30, c + 1))}
                            className="w-7 h-7 rounded-lg bg-[#EAEFEA] text-[#3D5A45] font-black text-sm flex items-center justify-center hover:bg-[#DDE7DE] cursor-pointer"
                          >
                            +
                          </button>
                        </div>
                      </div>
                    </div>
                  )}

                  {durationType === 'weekly' && (
                    <div className="space-y-2">
                      <div className="flex items-center justify-between text-xs text-[#697E6E]">
                        <span>Select Weeks (7 days/week):</span>
                        <span className="font-bold text-[#1C2C21]">{durationCount} {durationCount === 1 ? 'Week' : 'Weeks'} ({durationCount * 7} Days)</span>
                      </div>
                      <div className="grid grid-cols-4 gap-1.5">
                        {[1, 2, 3, 4].map((w) => (
                          <button
                            key={w}
                            type="button"
                            onClick={() => setDurationCount(w)}
                            className={`py-1.5 rounded-xl text-xs font-bold transition cursor-pointer ${
                              durationCount === w
                                ? 'bg-[#3D5A45] text-white shadow-xs'
                                : 'bg-[#F2F6F3] text-[#3D5A45] hover:bg-[#E2ECE4]'
                            }`}
                          >
                            {w}w ({w * 7}d)
                          </button>
                        ))}
                      </div>
                      <div className="flex items-center justify-between pt-1">
                        <span className="text-[11px] text-[#7A8E80]">Custom Weeks:</span>
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => setDurationCount((c) => Math.max(1, c - 1))}
                            className="w-7 h-7 rounded-lg bg-[#EAEFEA] text-[#3D5A45] font-black text-sm flex items-center justify-center hover:bg-[#DDE7DE] cursor-pointer"
                          >
                            -
                          </button>
                          <span className="font-mono font-bold text-xs w-6 text-center">{durationCount}</span>
                          <button
                            type="button"
                            onClick={() => setDurationCount((c) => Math.min(12, c + 1))}
                            className="w-7 h-7 rounded-lg bg-[#EAEFEA] text-[#3D5A45] font-black text-sm flex items-center justify-center hover:bg-[#DDE7DE] cursor-pointer"
                          >
                            +
                          </button>
                        </div>
                      </div>
                    </div>
                  )}

                  {durationType === 'monthly' && (
                    <div className="space-y-2">
                      <div className="flex items-center justify-between text-xs text-[#697E6E]">
                        <span>Select Months (Calendar arithmetic):</span>
                        <span className="font-bold text-[#1C2C21]">{durationCount} {durationCount === 1 ? 'Month' : 'Months'}</span>
                      </div>
                      <div className="grid grid-cols-4 gap-1.5">
                        {[1, 2, 3, 6].map((m) => (
                          <button
                            key={m}
                            type="button"
                            onClick={() => setDurationCount(m)}
                            className={`py-1.5 rounded-xl text-xs font-bold transition cursor-pointer ${
                              durationCount === m
                                ? 'bg-[#3D5A45] text-white shadow-xs'
                                : 'bg-[#F2F6F3] text-[#3D5A45] hover:bg-[#E2ECE4]'
                            }`}
                          >
                            {m} {m === 1 ? 'Mo' : 'Mos'}
                          </button>
                        ))}
                      </div>
                      <div className="flex items-center justify-between pt-1">
                        <span className="text-[11px] text-[#7A8E80]">Custom Months:</span>
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => setDurationCount((c) => Math.max(1, c - 1))}
                            className="w-7 h-7 rounded-lg bg-[#EAEFEA] text-[#3D5A45] font-black text-sm flex items-center justify-center hover:bg-[#DDE7DE] cursor-pointer"
                          >
                            -
                          </button>
                          <span className="font-mono font-bold text-xs w-6 text-center">{durationCount}</span>
                          <button
                            type="button"
                            onClick={() => setDurationCount((c) => Math.min(12, c + 1))}
                            className="w-7 h-7 rounded-lg bg-[#EAEFEA] text-[#3D5A45] font-black text-sm flex items-center justify-center hover:bg-[#DDE7DE] cursor-pointer"
                          >
                            +
                          </button>
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              </div>

              {/* DATE & TIME SCHEDULE CARD WITH INTERACTIVE TIMETABLE */}
              <div className="space-y-3">
                {/* Mode Switcher: Simple Selector vs Timetable View */}
                <div className="flex items-center justify-between px-1">
                  <span className="text-xs font-bold text-[#35523E] flex items-center gap-1.5">
                    <Calendar className="w-3.5 h-3.5 text-[#4A6B53]" />
                    Booking Start Time & Schedule
                  </span>
                  <div className="flex items-center gap-1 p-0.5 bg-[#F1F5F2] rounded-xl border border-[#E0E9E2]">
                    <button
                      type="button"
                      onClick={() => setScheduleViewMode('simple')}
                      className={`px-2.5 py-1 rounded-lg text-[10px] font-bold transition cursor-pointer ${
                        scheduleViewMode === 'simple'
                          ? 'bg-[#4A6B53] text-white shadow-xs'
                          : 'text-[#5B7062] hover:text-[#1C2C21]'
                      }`}
                    >
                      Simple Selector
                    </button>
                    <button
                      type="button"
                      onClick={() => setScheduleViewMode('timetable')}
                      className={`px-2.5 py-1 rounded-lg text-[10px] font-bold transition cursor-pointer ${
                        scheduleViewMode === 'timetable'
                          ? 'bg-[#4A6B53] text-white shadow-xs'
                          : 'text-[#5B7062] hover:text-[#1C2C21]'
                      }`}
                    >
                      Timetable
                    </button>
                  </div>
                </div>

                {scheduleViewMode === 'timetable' ? (
                  /* Interactive Timetable Grid */
                  <BookingTimeTablePicker
                    lot={lot}
                    space={space}
                    existingBookings={bookings}
                    startDateStr={startDateStr}
                    startTimeStr={startTimeStr}
                    durationCount={durationCount}
                    durationType={durationType}
                    currency={currency}
                    onTimeSelect={handleTimetableSelect}
                  />
                ) : (
                  /* Simple Time Selector */
                  <div className="bg-white rounded-[24px] p-4 border border-[#E2EAE4] shadow-sm space-y-3">
                    {/* Quick 1-tap Start Time Presets (Mobile Friendly, min 44px height) */}
                    <div>
                      <span className="text-[10px] text-[#7A8E80] font-bold block mb-1.5 uppercase tracking-wider">
                        Quick Start Presets
                      </span>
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
                            className="min-h-[44px] py-2 px-1 rounded-xl text-xs font-bold border border-[#DFE7E1] bg-[#F7F9F7] hover:bg-emerald-50 hover:border-[#4A6B53] hover:text-[#3D5A45] text-[#2C4233] transition cursor-pointer text-center active:scale-95 shadow-2xs"
                          >
                            {preset.label}
                          </button>
                        ))}
                      </div>
                    </div>

                    {/* Date & Time Picker Inputs */}
                    <div className="grid grid-cols-2 gap-2">
                      <div className="bg-[#F6F8F6] p-2.5 rounded-2xl border border-[#E3ECE5] focus-within:border-[#4A6B53] transition">
                        <label className="text-[10px] text-[#7A8E80] block font-bold mb-1 flex items-center gap-1">
                          <Calendar className="w-3 h-3 text-[#4A6B53]" />
                          Start Date
                        </label>
                        <input
                          type="date"
                          value={startDateStr}
                          min={defaultStartDate}
                          onChange={(e) => setStartDateStr(e.target.value)}
                          className="w-full text-xs font-extrabold text-[#1C2C21] bg-transparent outline-none cursor-pointer min-h-[32px]"
                        />
                      </div>
                      <div className="bg-[#F6F8F6] p-2.5 rounded-2xl border border-[#E3ECE5] focus-within:border-[#4A6B53] transition">
                        <label className="text-[10px] text-[#7A8E80] block font-bold mb-1 flex items-center gap-1">
                          <Clock className="w-3 h-3 text-[#4A6B53]" />
                          Arrival Time
                        </label>
                        <input
                          type="time"
                          value={startTimeStr}
                          onChange={(e) => setStartTimeStr(e.target.value)}
                          className="w-full text-xs font-extrabold text-[#1C2C21] bg-transparent outline-none cursor-pointer min-h-[32px]"
                        />
                      </div>
                    </div>

                    {/* Quick Date Presets (Today / Tomorrow) */}
                    <div className="flex items-center gap-2 pt-0.5">
                      <button
                        type="button"
                        onClick={() => setStartDateStr(defaultStartDate)}
                        className={`flex-1 py-1.5 px-2 rounded-xl text-xs font-bold border transition text-center cursor-pointer ${
                          startDateStr === defaultStartDate
                            ? 'border-[#4A6B53] bg-emerald-50 text-[#3D5A45] ring-1 ring-emerald-500/20'
                            : 'border-[#E0E9E2] bg-[#F7F9F7] hover:bg-white text-[#5B7062]'
                        }`}
                      >
                        Today
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          const tom = new Date();
                          tom.setDate(tom.getDate() + 1);
                          const yyyy = tom.getFullYear();
                          const mm = String(tom.getMonth() + 1).padStart(2, '0');
                          const dd = String(tom.getDate()).padStart(2, '0');
                          setStartDateStr(`${yyyy}-${mm}-${dd}`);
                        }}
                        className={`flex-1 py-1.5 px-2 rounded-xl text-xs font-bold border transition text-center cursor-pointer ${
                          startDateStr !== defaultStartDate
                            ? 'border-[#4A6B53] bg-emerald-50 text-[#3D5A45] ring-1 ring-emerald-500/20'
                            : 'border-[#E0E9E2] bg-[#F7F9F7] hover:bg-white text-[#5B7062]'
                        }`}
                      >
                        Tomorrow
                      </button>
                    </div>
                  </div>
                )}

                {/* Automatically Calculated Reservation Period & Expiry Banner */}
                <div className="bg-[#F4F8F5] p-3.5 rounded-2xl border border-[#DCE8DE] space-y-2">
                  <div className="flex items-center justify-between text-xs">
                    <div>
                      <span className="text-[10px] font-bold text-[#738879] uppercase block">Arrival Time</span>
                      <span className="font-extrabold text-[#1C2C21] block text-xs">
                        {startDateTime.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })} ·{' '}
                        {startDateTime.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                      </span>
                    </div>

                    <ArrowRight className="w-4 h-4 text-[#4A6B53] shrink-0" />

                    <div className="text-right">
                      <span className="text-[10px] font-bold text-[#738879] uppercase block">Calculated Expiry</span>
                      <span className="font-black text-[#3D5A45] block text-xs">
                        {calculatedEnd.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })} ·{' '}
                        {calculatedEnd.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                      </span>
                    </div>
                  </div>

                  <div className="pt-1 border-t border-[#DCE8DE]/70 flex items-center justify-between text-[11px] text-[#5B7062]">
                    <span>Total Duration: <b>{getDurationLabel(durationType, durationCount)}</b></span>
                    <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-[#4A6B53] text-white">
                      {durationType.toUpperCase()}
                    </span>
                  </div>
                </div>
              </div>

              {/* Vehicle License Plate Input */}
              <div className="bg-white rounded-[24px] p-4 border border-[#E2EAE4] shadow-sm space-y-2">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-bold text-[#35523E] flex items-center gap-1.5">
                    <Car className="w-3.5 h-3.5 text-[#4A6B53]" />
                    Vehicle Plate (Auto LPR Gate Recognition)
                  </label>
                  {isCheckingPlate && (
                    <span className="text-[10px] text-slate-400 flex items-center gap-1">
                      <Loader2 className="w-3 h-3 animate-spin" /> Verifying...
                    </span>
                  )}
                </div>
                <input
                  type="text"
                  value={vehiclePlate}
                  onChange={(e) => setVehiclePlate(e.target.value)}
                  placeholder="e.g. 2BL-8888 PHNOM PENH"
                  className={`w-full bg-[#F6F8F6] border rounded-2xl py-2.5 px-3.5 text-xs font-mono font-bold text-[#1C2C21] outline-none transition ${
                    unpaidOverstay?.bookingRestricted
                      ? 'border-rose-400 bg-rose-50/50 text-rose-950'
                      : 'border-[#DCE5DE] focus:border-[#4A6B53]'
                  }`}
                  required
                />

                {/* Outstanding Overstay Restriction Alert */}
                {unpaidOverstay && unpaidOverstay.hasOutstandingCharges && (
                  <div className="bg-rose-50 border-2 border-rose-300 rounded-2xl p-3.5 text-xs space-y-2 mt-2">
                    <div className="flex items-start gap-2.5">
                      <AlertOctagon className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
                      <div className="space-y-0.5">
                        <div className="font-extrabold text-rose-950 text-xs flex items-center gap-2">
                          <span>Outstanding Overstay Penalty Due</span>
                          <span className="bg-rose-200 text-rose-800 text-[10px] px-1.5 py-0.2 rounded font-bold">
                            Policy Restricted
                          </span>
                        </div>
                        <p className="text-rose-800 text-[11px] leading-relaxed">
                          Vehicle <b>{unpaidOverstay.outstandingCharges?.[0]?.vehiclePlate || vehiclePlate}</b> has an unpaid overstay fee of <b>${unpaidOverstay.totalOutstandingUsd.toFixed(2)}</b>. Parking policies require settling overdue fees before creating new reservations.
                        </p>
                      </div>
                    </div>

                    <div className="pt-2 border-t border-rose-200/80 flex items-center justify-between gap-2">
                      <span className="text-rose-900 font-mono font-bold text-xs">
                        Amount: ${unpaidOverstay.totalOutstandingUsd.toFixed(2)}
                      </span>
                      <button
                        type="button"
                        disabled={isSettlingOverstay}
                        onClick={handleSettleOverstay}
                        className="px-3.5 py-1.5 rounded-full bg-rose-700 hover:bg-rose-800 text-white font-extrabold text-[11px] transition shadow-xs cursor-pointer disabled:opacity-50 flex items-center gap-1.5"
                      >
                        {isSettlingOverstay ? (
                          <>
                            <Loader2 className="w-3 h-3 animate-spin" />
                            <span>Processing...</span>
                          </>
                        ) : (
                          <span>Settle Fee Now (${unpaidOverstay.totalOutstandingUsd.toFixed(2)})</span>
                        )}
                      </button>
                    </div>
                  </div>
                )}

                {/* Settle Success Feedback */}
                {settleSuccessMsg && (
                  <div className="bg-emerald-50 border border-emerald-300 rounded-2xl p-2.5 text-xs text-emerald-900 flex items-center gap-2">
                    <CheckCircle className="w-4 h-4 text-emerald-600 shrink-0" />
                    <span className="font-semibold text-[11px]">{settleSuccessMsg}</span>
                  </div>
                )}

                {/* Settle Error Feedback */}
                {settleErrorMsg && (
                  <div className="bg-rose-50 border border-rose-300 rounded-2xl p-2.5 text-xs text-rose-900 flex items-center gap-2">
                    <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0" />
                    <span className="font-semibold text-[11px]">{settleErrorMsg}</span>
                  </div>
                )}
              </div>

              {/* UNCONFIGURED RATE WARNING BANNER */}
              {!pricing.hasConfiguredRate && (
                <div className="bg-amber-50 border-2 border-amber-300 rounded-2xl p-3.5 text-xs text-amber-950 flex items-start gap-2.5">
                  <AlertTriangle className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
                  <div className="space-y-1">
                    <span className="font-extrabold text-amber-900 text-xs block">Duration Rate Unavailable</span>
                    <p className="text-[11px] text-amber-800 leading-relaxed">
                      {pricing.rateErrorMessage || `This parking facility does not have a configured ${durationType} rate.`}
                    </p>
                    <p className="text-[10px] text-amber-700 font-medium">
                      Please switch to Hourly or Daily booking to proceed.
                    </p>
                  </div>
                </div>
              )}

              {/* Price Breakdown */}
              <div className="bg-white rounded-[24px] p-4 border border-[#E2EAE4] shadow-sm space-y-2">
                <div className="flex justify-between text-xs text-[#697E6E]">
                  <span>
                    Configured Rate ({getDurationLabel(durationType, durationCount)})
                  </span>
                  <span className="font-bold text-[#1C2C21]">
                    {pricing.hasConfiguredRate ? `$${pricing.rateApplied.toFixed(2)} / ${pricing.rateUnit}` : 'N/A'}
                  </span>
                </div>

                <div className="flex justify-between text-xs text-[#697E6E]">
                  <span>Subtotal</span>
                  <span className="font-bold text-[#1C2C21]">${rawParkingFee.toFixed(2)}</span>
                </div>

                {isSubscriber && discountAmount > 0 ? (
                  <div className="flex justify-between text-xs text-amber-900 bg-amber-50/90 -mx-1 px-2.5 py-1.5 rounded-xl font-bold border border-amber-200/80">
                    <span className="flex items-center gap-1.5">
                      <Crown className="w-3.5 h-3.5 text-amber-500 fill-amber-400" />
                      Exclusive Premium Discount ({pricing.discountPercent || 8}%)
                    </span>
                    <span className="text-emerald-700 font-extrabold">-${discountAmount.toFixed(2)}</span>
                  </div>
                ) : !isSubscriber && lot.premiumDiscountEligible ? (
                  <div className="flex justify-between items-center text-xs text-slate-600 bg-slate-50 -mx-1 px-2.5 py-1.5 rounded-xl border border-slate-200">
                    <span className="text-[11px]">
                      💡 Premium members save {lot.premiumDiscountPercent || 8}% (${((rawParkingFee * (lot.premiumDiscountPercent || 8)) / 100).toFixed(2)}) here
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        onClose();
                        const weeklyPlan = SUBSCRIPTION_PLANS.find((p) => p.id === 'weekly') || SUBSCRIPTION_PLANS[1];
                        openSubscriptionCheckout(weeklyPlan);
                      }}
                      className="text-[10px] font-bold text-emerald-700 hover:underline cursor-pointer"
                    >
                      Subscribe
                    </button>
                  </div>
                ) : null}

                <div className="flex justify-between text-xs text-[#697E6E]">
                  <span>Smart Gate LPR Service</span>
                  {isSubscriber ? (
                    <span className="flex items-center gap-1">
                      <span className="line-through text-slate-400 text-[10px]">$0.20</span>
                      <span className="font-bold text-emerald-700">$0.00 (Subscriber Free)</span>
                    </span>
                  ) : (
                    <span className="font-bold text-[#1C2C21]">${serviceFee.toFixed(2)}</span>
                  )}
                </div>

                <div className="border-t border-[#EDF2EE] pt-2 flex justify-between items-center">
                  <div>
                    <span className="text-xs font-extrabold text-[#1C2C21] block">Total Amount</span>
                    {isSubscriber && (
                      <span className="text-[10px] font-bold text-emerald-700 flex items-center gap-1">
                        <Check className="w-3 h-3" /> Premium Member Pricing Applied
                      </span>
                    )}
                  </div>
                  <div className="text-right">
                    <span className="text-base font-black text-[#4A6B53]">${totalUsd.toFixed(2)}</span>
                    <span className="text-[11px] text-[#7A8E80] block font-mono">{totalKhr.toLocaleString()} ៛</span>
                  </div>
                </div>
              </div>

              {/* Confirm & Proceed Button */}
              <button
                type="submit"
                disabled={Boolean(unpaidOverstay?.bookingRestricted) || !pricing.hasConfiguredRate}
                className={`w-full py-4 px-6 rounded-full font-black text-sm shadow-md transition flex items-center justify-center gap-2 ${
                  unpaidOverstay?.bookingRestricted || !pricing.hasConfiguredRate
                    ? 'bg-slate-300 text-slate-500 cursor-not-allowed shadow-none'
                    : 'bg-[#4A6B53] hover:bg-[#3D5A45] text-white shadow-[#4A6B53]/25 cursor-pointer active:scale-95'
                }`}
              >
                {unpaidOverstay?.bookingRestricted ? (
                  <span>Settle Outstanding Balance to Continue</span>
                ) : !pricing.hasConfiguredRate ? (
                  <span>Rate Not Configured for this Duration</span>
                ) : (
                  <>
                    <span>Proceed to Payment (${totalUsd.toFixed(2)})</span>
                    <ArrowRight className="w-4 h-4" />
                  </>
                )}
              </button>
            </form>
          )}

          {/* STEP 2: KHQR Payment */}
          {step === 'payment' && (
            <div className="space-y-4">
              {/* Payment Method Selector */}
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
                        ? 'bg-[#EAF2EC] border-[#4A6B53] text-[#35543D]'
                        : 'bg-white border-[#E2EAE4] text-[#697E6E]'
                    }`}
                  >
                    {pm.label}
                  </button>
                ))}
              </div>

              {/* KHQR Card */}
              <div className="bg-white rounded-[28px] p-5 border border-[#E2EAE4] shadow-sm text-center space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-bold text-[#E1251B] uppercase tracking-wider bg-red-50 px-2.5 py-0.5 rounded-full">
                    KHQR BAKONG
                  </span>
                  <span className="text-xs font-mono font-bold text-[#4A6B53]">
                    {Math.floor(khqrCountdown / 60)}:{String(khqrCountdown % 60).padStart(2, '0')}
                  </span>
                </div>

                <div className="bg-[#FAFBF9] p-4 rounded-2xl border border-[#E3ECE5] inline-block shadow-inner">
                  <QrCode className="w-44 h-44 mx-auto text-[#1C2C21]" />
                </div>

                <div>
                  <h4 className="font-extrabold text-base text-[#1C2C21]">${totalUsd.toFixed(2)} USD</h4>
                  <p className="text-xs text-[#697E6E] font-mono">≈ {totalKhr.toLocaleString()} KHR</p>
                </div>

                <div className="bg-[#F6F8F6] p-2.5 rounded-xl border border-[#E5EBE6] text-[11px] text-slate-700">
                  <span>Duration: <strong>{getDurationLabel(durationType, durationCount)}</strong></span>
                  <span className="block text-[10px] text-slate-500 mt-0.5">
                    Valid from {startDateTime.toLocaleDateString([], { month: 'short', day: 'numeric' })} to{' '}
                    {calculatedEnd.toLocaleDateString([], { month: 'short', day: 'numeric' })}
                  </span>
                </div>

                <p className="text-[11px] text-[#7A8E80]">
                  Scan with ABA Mobile, Bakong, Wing, ACLEDA, or any KHQR banking app.
                </p>
              </div>

              {/* Sandbox Test Mode Callout */}
              <div className="bg-amber-500/10 border border-amber-500/30 rounded-2xl p-3 text-center text-xs text-amber-950 space-y-1">
                <div className="flex items-center justify-center gap-1.5 font-extrabold uppercase tracking-wider text-[10px] text-amber-900">
                  <span className="bg-amber-200 px-2 py-0.5 rounded-full">Simulation Sandbox</span>
                  <span>Prototype Demonstration</span>
                </div>
                <p className="text-[11px] text-amber-800 leading-snug">
                  No actual bank funds are transferred. In production, space activation requires server-side webhook signature verification from the payment provider (Bakong KHQR / ABA Pay).
                </p>
              </div>

              {/* Action Buttons */}
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setStep('details')}
                  className="py-3 px-4 rounded-full border border-slate-300 hover:bg-slate-100 text-slate-700 font-bold text-xs transition cursor-pointer"
                >
                  Back
                </button>
                <button
                  type="button"
                  onClick={handleSimulatePayment}
                  disabled={isProcessing}
                  className="flex-1 py-4 px-6 rounded-full bg-[#4A6B53] hover:bg-[#3D5A45] text-white font-black text-sm shadow-md shadow-[#4A6B53]/25 transition flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
                >
                  {isProcessing ? (
                    <span>Verifying Reservation...</span>
                  ) : (
                    <>
                      <Check className="w-4 h-4" />
                      <span>Confirm & Reserve Spot</span>
                    </>
                  )}
                </button>
              </div>
            </div>
          )}

          {/* STEP 3: Confirmed Boarding Pass */}
          {step === 'confirmed' && createdBooking && (
            <div className="space-y-4 animate-in fade-in">
              <div className="bg-[#EBF2EC] rounded-[26px] p-4 border border-[#CFDFD1] text-center space-y-2">
                <div className="w-12 h-12 rounded-full bg-[#4A6B53] text-white flex items-center justify-center mx-auto shadow-md">
                  <Check className="w-6 h-6" />
                </div>
                <div>
                  <h4 className="font-black text-lg text-[#1C2C21]">Pass Activated!</h4>
                  <p className="text-xs text-[#4A6B53] font-semibold">
                    Simulated gate barrier opening for {createdBooking.vehiclePlate}
                  </p>
                </div>
                <div className="mt-2 text-[10px] font-mono text-slate-500 bg-white/70 py-1 px-2.5 rounded-full inline-block border border-slate-200">
                  {getDurationLabel(createdBooking.bookingDurationType || durationType, createdBooking.durationCount || durationCount)} pass confirmed
                </div>
              </div>

              <div className="bg-white rounded-[26px] p-4 border border-[#E2EAE4] shadow-sm space-y-3">
                <div className="flex justify-between items-center border-b border-[#EDF2EE] pb-2">
                  <span className="text-xs text-[#7A8E80]">Facility</span>
                  <span className="text-xs font-bold text-[#1C2C21]">{createdBooking.lotName}</span>
                </div>
                <div className="flex justify-between items-center border-b border-[#EDF2EE] pb-2">
                  <span className="text-xs text-[#7A8E80]">Space Number</span>
                  <span className="text-xs font-mono font-black text-[#4A6B53]">{createdBooking.spaceNumber} ({createdBooking.level})</span>
                </div>
                <div className="flex justify-between items-center border-b border-[#EDF2EE] pb-2">
                  <span className="text-xs text-[#7A8E80]">Duration Type</span>
                  <span className="text-xs font-bold text-[#1C2C21] capitalize">
                    {getDurationLabel(createdBooking.bookingDurationType || durationType, createdBooking.durationCount || durationCount)}
                  </span>
                </div>
                <div className="flex justify-between items-center border-b border-[#EDF2EE] pb-2">
                  <span className="text-xs text-[#7A8E80]">Valid From</span>
                  <span className="text-xs font-bold text-[#1C2C21]">
                    {new Date(createdBooking.startTime).toLocaleString([], { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' })}
                  </span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-xs text-[#7A8E80]">Pass Expiry</span>
                  <span className="text-xs font-bold text-[#1C2C21]">
                    {new Date(createdBooking.endTime).toLocaleString([], { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' })}
                  </span>
                </div>
              </div>

              <button
                onClick={() => {
                  onSuccess(createdBooking);
                  onClose();
                }}
                className="w-full py-4 px-6 rounded-full bg-[#4A6B53] hover:bg-[#3D5A45] text-white font-black text-sm shadow-md transition cursor-pointer"
              >
                View Parking Pass in Bookings
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
