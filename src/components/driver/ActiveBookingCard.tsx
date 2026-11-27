import React, { useState, useEffect } from 'react';
import { Booking } from '../../types';
import { useParking } from '../../context/ParkingContext';
import {
  Clock,
  QrCode,
  MapPin,
  Car,
  CheckCircle2,
  Share2,
  Download,
  Sun,
  CloudSun,
  ShieldCheck,
  ChevronRight,
  PlusCircle,
  LogOut,
  Navigation,
  AlertTriangle,
  AlertOctagon,
  HelpCircle
} from 'lucide-react';
import { OverstayDisputeModal } from './OverstayDisputeModal';

interface ActiveBookingCardProps {
  booking: Booking;
  onExtend?: () => void;
}

export const ActiveBookingCard: React.FC<ActiveBookingCardProps> = ({ booking, onExtend }) => {
  const { checkoutBooking, lots, t, startNavigationToLot, currency } = useParking();
  const [nowMs, setNowMs] = useState<number>(Date.now());
  const [showQrExpanded, setShowQrExpanded] = useState<boolean>(false);
  const [showExitConfirm, setShowExitConfirm] = useState<boolean>(false);
  const [extensionNotice, setExtensionNotice] = useState<string | null>(null);
  const [isDisputeModalOpen, setIsDisputeModalOpen] = useState<boolean>(false);

  useEffect(() => {
    const timer = setInterval(() => {
      setNowMs(Date.now());
    }, 1000);
    return () => clearInterval(timer);
  }, []);

  const lotInfo = lots.find((l) => l.id === booking.lotId) || lots[0];
  const graceMinutes = lotInfo?.gracePeriodMinutes || 10;
  const graceSeconds = graceMinutes * 60;

  const endTimeMs = new Date(booking.endTime).getTime();
  const diffSeconds = Math.floor((endTimeMs - nowMs) / 1000);

  // States: 'active' | 'grace_period' | 'overstay'
  const isGracePeriod = diffSeconds <= 0 && Math.abs(diffSeconds) < graceSeconds;
  const isOverstay = diffSeconds <= -graceSeconds;
  const isActive = diffSeconds > 0;

  const graceSecondsLeft = isGracePeriod ? graceSeconds - Math.abs(diffSeconds) : 0;
  const overstaySeconds = isOverstay ? Math.abs(diffSeconds) - graceSeconds : 0;
  const overstayMinutes = Math.max(1, Math.floor(overstaySeconds / 60));

  // Compute live penalty fee based on lot policy
  const basePenalty = 1.5;
  const hourlyRate = lotInfo?.overtimeHourlyFee || (lotInfo?.hourlyRate ? lotInfo.hourlyRate * 1.5 : 2.0);
  const timeCharge = Math.ceil(overstayMinutes / 15) * 0.25 * hourlyRate;
  const liveOverstayFee = isOverstay ? Math.round((basePenalty + timeCharge) * 100) / 100 : 0;

  // Countdown displays
  const displaySeconds = isActive
    ? diffSeconds
    : isGracePeriod
    ? graceSecondsLeft
    : overstaySeconds;

  const days = Math.floor(displaySeconds / 86400);
  const remHours = Math.floor((displaySeconds % 86400) / 3600);
  const hours = Math.floor(displaySeconds / 3600);
  const minutes = Math.floor((displaySeconds % 3600) / 60);
  const seconds = displaySeconds % 60;

  const countdownText = days > 0
    ? `${days}d ${remHours}h ${minutes}m`
    : `${String(hours).padStart(2, '0')}:${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;

  const totalSessionSeconds = Math.max(3600, (booking.durationHours || 1) * 3600);
  const progressPercent = isActive
    ? Math.min(100, Math.max(5, Math.round((diffSeconds / totalSessionSeconds) * 100)))
    : 0;

  const handleCheckout = () => {
    setShowExitConfirm(true);
  };

  const handleExtend = () => {
    if (onExtend) {
      onExtend();
      return;
    }
  };

  return (
    <div className="space-y-4 select-none">
      {/* 1. Iconic Boarding Pass Card */}
      <div className="bg-white rounded-[28px] overflow-hidden shadow-[0_12px_36px_rgba(30,45,35,0.08)] border border-[#E3EAE4]">
        {/* Header Band */}
        <div
          className={`text-white px-5 py-3.5 flex items-center justify-between transition-colors ${
            isOverstay
              ? 'bg-rose-800'
              : isGracePeriod
              ? 'bg-amber-700'
              : 'bg-[#3D5A45]'
          }`}
        >
          <div className="flex items-center gap-2">
            <span className="text-[11px] font-extrabold uppercase tracking-widest text-emerald-100">
              PARKING PASS
            </span>
            <span className="text-[10px] text-white/70 font-mono">· Ref: {booking.id}</span>
          </div>
          <div className="flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-white/15 text-[11px] font-bold text-white backdrop-blur-sm">
            <span>
              {isOverstay
                ? 'OVERSTAY DETECTED'
                : isGracePeriod
                ? 'GRACE PERIOD'
                : 'Session Active'}
            </span>
            {isOverstay ? (
              <AlertOctagon className="w-3.5 h-3.5 text-rose-300" />
            ) : isGracePeriod ? (
              <AlertTriangle className="w-3.5 h-3.5 text-amber-300" />
            ) : (
              <Car className="w-3.5 h-3.5 text-emerald-300" />
            )}
          </div>
        </div>

        {/* Origin -> Destination Route Flow */}
        <div className="p-5 sm:p-6 space-y-4">
          <div className="flex items-center justify-between">
            {/* Left Origin */}
            <div className="space-y-0.5">
              <span className="text-[10px] font-extrabold uppercase text-[#738879] tracking-wider">
                ENTRY GATE
              </span>
              <h3 className="text-2xl font-black text-[#1C2C21] font-mono tracking-tight">
                PPH
              </h3>
              <p className="text-xs font-bold text-[#35523E]">
                {booking.gateCheckInTime || 'Checked In'}
              </p>
              <p className="text-[11px] text-[#7A8E80]">Gate North</p>
            </div>

            {/* Center Transit Graphic */}
            <div className="flex-1 px-4 flex flex-col items-center">
              <div className="w-full flex items-center gap-1">
                <span className="w-2 h-2 rounded-full bg-[#4A6B53]"></span>
                <div className="flex-1 border-t-2 border-dashed border-[#B8D0BC] relative">
                  <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 bg-white px-1.5 text-[#4A6B53]">
                    <Car className="w-4 h-4" />
                  </div>
                </div>
                <span className="w-2 h-2 rounded-full bg-[#4A6B53]"></span>
              </div>
              <span className="text-[11px] font-bold text-[#556F5C] mt-2 font-mono">
                Bay {booking.spaceNumber} ({booking.level})
              </span>
            </div>

            {/* Right Expiry Destination */}
            <div className="space-y-0.5 text-right">
              <span className="text-[10px] font-extrabold uppercase text-[#738879] tracking-wider">
                {booking.bookingDurationType ? `${booking.bookingDurationType.toUpperCase()} EXPIRY` : 'PAID EXPIRY'}
              </span>
              <h3 className="text-xl font-black text-[#1C2C21] font-mono tracking-tight">
                {new Date(booking.endTime).toLocaleDateString([], { month: 'short', day: 'numeric' })}
              </h3>
              <p className="text-xs font-bold text-[#35523E]">
                {new Date(booking.endTime).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
              </p>
              <p className="text-[10px] text-[#7A8E80] font-mono">{booking.vehiclePlate}</p>
            </div>
          </div>

          {/* Dotted Tear-Off Line */}
          <div className="relative py-2 flex items-center justify-between">
            <div className="w-5 h-10 rounded-r-full bg-slate-50 -ml-6 border-r border-y border-[#E3EAE4]" />
            <div className="flex-1 border-t-2 border-dashed border-[#D2DFD5] mx-2" />
            <div className="w-5 h-10 rounded-l-full bg-slate-50 -mr-6 border-l border-y border-[#E3EAE4]" />
          </div>

          {/* Ticket Information Grid */}
          <div className="grid grid-cols-3 gap-2 text-center text-xs">
            <div className="bg-[#F4F7F4] p-2.5 rounded-2xl">
              <span className="text-[10px] font-bold text-[#738879] uppercase block">Plate</span>
              <span className="font-extrabold text-[#1C2C21] font-mono">{booking.vehiclePlate}</span>
            </div>
            <div className="bg-[#F4F7F4] p-2.5 rounded-2xl">
              <span className="text-[10px] font-bold text-[#738879] uppercase block">Space</span>
              <span className="font-extrabold text-[#1C2C21] font-mono">{booking.spaceNumber}</span>
            </div>
            <div className="bg-[#F4F7F4] p-2.5 rounded-2xl">
              <span className="text-[10px] font-bold text-[#738879] uppercase block">Facility</span>
              <span className="font-extrabold text-[#1C2C21] truncate block">{booking.lotName}</span>
            </div>
          </div>
        </div>
      </div>

      {/* OVERSTAY / GRACE WARNING BANNER */}
      {isOverstay && (
        <div className="bg-rose-50 border border-rose-300 rounded-2xl p-4 space-y-3 animate-in fade-in">
          <div className="flex items-start gap-3">
            <div className="w-9 h-9 rounded-xl bg-rose-100 flex items-center justify-center shrink-0">
              <AlertOctagon className="w-5 h-5 text-rose-600" />
            </div>
            <div className="space-y-1">
              <h4 className="text-sm font-bold text-rose-900">
                Overstay Detected (+{overstayMinutes} minutes overdue)
              </h4>
              <p className="text-xs text-rose-700 leading-relaxed">
                Your paid parking time and {graceMinutes}-minute grace period have elapsed. An overstay fee of{' '}
                <strong className="font-mono text-rose-900 font-bold">${liveOverstayFee.toFixed(2)}</strong> has been assessed by the facility.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 pt-1 border-t border-rose-200">
            <button
              onClick={handleExtend}
              className="px-4 py-2 bg-[#0D6B4E] hover:bg-[#094F39] text-white text-xs font-bold rounded-xl transition flex items-center gap-1.5 shadow-sm"
            >
              <PlusCircle className="w-3.5 h-3.5" />
              <span>Extend Session Now</span>
            </button>
            <button
              onClick={() => setIsDisputeModalOpen(true)}
              className="px-3.5 py-2 bg-white hover:bg-rose-100 text-rose-800 border border-rose-300 text-xs font-semibold rounded-xl transition flex items-center gap-1.5"
            >
              <HelpCircle className="w-3.5 h-3.5" />
              <span>Dispute / Appeal Charge</span>
            </button>
          </div>
        </div>
      )}

      {isGracePeriod && (
        <div className="bg-amber-50 border border-amber-300 rounded-2xl p-4 space-y-2 animate-in fade-in">
          <div className="flex items-center gap-2.5">
            <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0" />
            <h4 className="text-xs font-bold text-amber-900">
              Paid Time Expired — Grace Period Active
            </h4>
          </div>
          <p className="text-xs text-amber-800 leading-relaxed">
            You have <strong className="font-mono">{Math.ceil(graceSecondsLeft / 60)} minutes</strong> remaining to exit the facility or extend your reservation before overstay penalties take effect.
          </p>
          <div className="pt-1">
            <button
              onClick={handleExtend}
              className="px-3.5 py-1.5 bg-amber-600 hover:bg-amber-500 text-white text-xs font-bold rounded-xl transition flex items-center gap-1"
            >
              <PlusCircle className="w-3.5 h-3.5" />
              <span>Extend Reservation</span>
            </button>
          </div>
        </div>
      )}

      {/* 2. Weather & Parking Progress Metrics */}
      <div className="grid grid-cols-2 gap-3">
        {/* Weather Card */}
        <div className="bg-white rounded-[24px] p-4 shadow-[0_4px_20px_rgba(0,0,0,0.04)] border border-[#E5EBE6] space-y-1">
          <span className="text-[10px] font-bold text-[#738879] uppercase">Facility Weather</span>
          <div className="flex items-center justify-between pt-1">
            <div>
              <h3 className="text-2xl font-black text-[#1C2C21]">29°</h3>
              <p className="text-[11px] text-[#697E6E]">Partly Cloudy</p>
            </div>
            <CloudSun className="w-8 h-8 text-amber-500" />
          </div>
        </div>

        {/* Parking Progress / Countdown Card */}
        <div className={`bg-white rounded-[24px] p-4 shadow-[0_4px_20px_rgba(0,0,0,0.04)] border space-y-1 ${
          isOverstay ? 'border-rose-300 bg-rose-50/30' : isGracePeriod ? 'border-amber-300 bg-amber-50/30' : 'border-[#E5EBE6]'
        }`}>
          <span className="text-[10px] font-bold text-[#738879] uppercase">
            {isOverstay ? 'Overstay Elapsed' : isGracePeriod ? 'Grace Period Left' : 'Time Remaining'}
          </span>
          <div className="flex items-center justify-between pt-1">
            <div>
              <h3 className={`text-base sm:text-lg font-black font-mono tabular-nums ${
                isOverstay ? 'text-rose-600' : isGracePeriod ? 'text-amber-600' : 'text-[#4A6B53]'
              }`}>
                {countdownText}
              </h3>
              <p className="text-[11px] text-[#697E6E]">
                {isOverstay ? 'Penalty Accruing' : isGracePeriod ? 'Exit or Extend' : `${progressPercent}% Remaining`}
              </p>
            </div>

            {/* Circular progress indicator */}
            <div className="relative w-10 h-10 flex items-center justify-center">
              <svg className="w-full h-full -rotate-90" viewBox="0 0 36 36">
                <path
                  className="text-[#E8EEE8]"
                  strokeWidth="3.5"
                  stroke="currentColor"
                  fill="none"
                  d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831"
                />
                <path
                  className={isOverstay ? 'text-rose-600' : isGracePeriod ? 'text-amber-500' : 'text-[#4A6B53]'}
                  strokeDasharray={`${progressPercent}, 100`}
                  strokeWidth="3.5"
                  strokeLinecap="round"
                  stroke="currentColor"
                  fill="none"
                  d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831"
                />
              </svg>
            </div>
          </div>
        </div>
      </div>

      {/* Extension Notice */}
      {extensionNotice && (
        <div className="bg-[#EBF2EC] text-[#2D4A35] p-3 rounded-2xl text-xs font-bold text-center border border-[#CFDFD1] animate-in fade-in">
          {extensionNotice}
        </div>
      )}

      {/* 3. Action Buttons */}
      <div className="flex items-center gap-2.5 pt-1">
        <button
          onClick={() => setShowQrExpanded(!showQrExpanded)}
          className="flex-1 py-3.5 px-4 rounded-full bg-[#4A6B53] hover:bg-[#3D5A45] text-white font-extrabold text-xs sm:text-sm shadow-md shadow-[#4A6B53]/25 flex items-center justify-center gap-2 transition cursor-pointer"
        >
          <Download className="w-4 h-4" />
          <span>{showQrExpanded ? 'Hide Pass' : 'View Gate QR'}</span>
        </button>

        <button
          onClick={handleExtend}
          className="flex-1 py-3.5 px-4 rounded-full bg-[#1C2C21] hover:bg-black text-white font-extrabold text-xs sm:text-sm shadow-md flex items-center justify-center gap-2 transition cursor-pointer"
        >
          <PlusCircle className="w-4 h-4 text-emerald-400" />
          <span>Extend Time</span>
        </button>
      </div>

      {/* Expanded QR Code Modal */}
      {showQrExpanded && (
        <div className="bg-white p-6 rounded-3xl border border-slate-200 shadow-xl text-center space-y-4 animate-in fade-in">
          <div className="space-y-1">
            <h4 className="text-sm font-bold text-slate-900">Digital Gate Pass</h4>
            <p className="text-xs text-slate-500">Scan at optical barrier readers on exit</p>
          </div>
          <div className="w-48 h-48 bg-slate-900 text-white rounded-2xl mx-auto flex flex-col items-center justify-center p-4 shadow-inner">
            <QrCode className="w-32 h-32 text-white" />
            <span className="text-[10px] font-mono mt-1 text-slate-400">{booking.id}</span>
          </div>
          <div className="text-[11px] text-slate-500 font-mono">
            Plate: {booking.vehiclePlate} · Space: {booking.spaceNumber}
          </div>
        </div>
      )}

      {/* Dispute Modal */}
      <OverstayDisputeModal
        isOpen={isDisputeModalOpen}
        onClose={() => setIsDisputeModalOpen(false)}
        booking={booking}
        overstayMinutes={overstayMinutes}
        assessedFee={liveOverstayFee}
        onDisputeSubmitted={() => {
          setIsDisputeModalOpen(false);
          setExtensionNotice('✓ Dispute submitted. Penalty escalation paused.');
        }}
      />
    </div>
  );
};
