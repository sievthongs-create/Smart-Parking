import React, { useState } from 'react';
import {
  X,
  MapPin,
  Calendar,
  Clock,
  Car,
  QrCode,
  ShieldCheck,
  CreditCard,
  DollarSign,
  AlertTriangle,
  RotateCcw,
  Navigation,
  CheckCircle2,
  Share2,
  Info
} from 'lucide-react';
import { Booking, ParkingLot } from '../../types';
import { useParking } from '../../context/ParkingContext';
import { getDurationLabel } from '../../utils/pricingCalculator';

interface BookingDetailViewModalProps {
  booking: Booking;
  lot?: ParkingLot;
  onClose: () => void;
  onOpenCancel: (booking: Booking) => void;
  onOpenExtend: (booking: Booking) => void;
  onOpenPassQr: (booking: Booking) => void;
}

export const BookingDetailViewModal: React.FC<BookingDetailViewModalProps> = ({
  booking,
  lot,
  onClose,
  onOpenCancel,
  onOpenExtend,
  onOpenPassQr
}) => {
  const { currency, calculateCancellationRefund, startNavigationToLot } = useParking();

  const formatMoney = (usd: number) => {
    if (currency === 'KHR') {
      return `${Math.round(usd * 4000).toLocaleString()} ៛`;
    }
    return `$${usd.toFixed(2)}`;
  };

  const refundCalc = calculateCancellationRefund(booking.id);

  const getStatusBadge = () => {
    switch (booking.status) {
      case 'active':
        return (
          <span className="px-3 py-1 rounded-full text-xs font-bold uppercase tracking-wider bg-emerald-50 text-emerald-700 border border-emerald-200 flex items-center gap-1.5">
            <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
            <span>Active Parking</span>
          </span>
        );
      case 'upcoming':
        return (
          <span className="px-3 py-1 rounded-full text-xs font-bold uppercase tracking-wider bg-indigo-50 text-indigo-700 border border-indigo-200 flex items-center gap-1.5">
            <span className="w-2 h-2 rounded-full bg-indigo-500" />
            <span>Upcoming Reservation</span>
          </span>
        );
      case 'completed':
        return (
          <span className="px-3 py-1 rounded-full text-xs font-bold uppercase tracking-wider bg-blue-50 text-blue-700 border border-blue-200 flex items-center gap-1.5">
            <CheckCircle2 className="w-3.5 h-3.5 text-blue-600" />
            <span>Completed</span>
          </span>
        );
      case 'cancelled':
        return (
          <span className="px-3 py-1 rounded-full text-xs font-bold uppercase tracking-wider bg-rose-50 text-rose-700 border border-rose-200 flex items-center gap-1.5">
            <span className="w-2 h-2 rounded-full bg-rose-500" />
            <span>Cancelled</span>
          </span>
        );
      case 'expired':
        return (
          <span className="px-3 py-1 rounded-full text-xs font-bold uppercase tracking-wider bg-slate-100 text-slate-700 border border-slate-200 flex items-center gap-1.5">
            <span className="w-2 h-2 rounded-full bg-slate-400" />
            <span>Expired</span>
          </span>
        );
      default:
        return null;
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-slate-950/70 backdrop-blur-xs select-none animate-in fade-in duration-150"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        className="bg-white rounded-3xl max-w-lg w-full overflow-hidden shadow-2xl border border-slate-200 flex flex-col max-h-[92vh] animate-in zoom-in-95 duration-150"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="bg-slate-900 text-white p-5 flex items-center justify-between">
          <div>
            <div className="flex items-center gap-2">
              <span className="text-[10px] font-mono uppercase tracking-wider text-slate-400">
                Reservation Pass
              </span>
              <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-white/10 text-white">
                {booking.id}
              </span>
            </div>
            <h3 className="font-extrabold text-base text-white mt-0.5">{booking.lotName}</h3>
          </div>
          <button
            onClick={onClose}
            className="w-8 h-8 rounded-full bg-white/10 hover:bg-white/20 text-white flex items-center justify-center transition cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Content */}
        <div className="p-5 sm:p-6 overflow-y-auto space-y-5 text-slate-800 text-xs">
          {/* Status & Timing Banner */}
          <div className="flex items-center justify-between pb-3 border-b border-slate-100">
            <div>
              <span className="text-[10px] text-slate-400 font-bold block uppercase">Current Status</span>
              <div className="mt-1">{getStatusBadge()}</div>
            </div>
            <div className="text-right">
              <span className="text-[10px] text-slate-400 font-bold block uppercase">Payment Status</span>
              <span className="text-xs font-bold text-slate-800 capitalize mt-1 block">
                {booking.paymentStatus} via {booking.paymentMethod.replace('_', ' ').toUpperCase()}
              </span>
            </div>
          </div>

          {/* Bay & Vehicle Details */}
          <div className="grid grid-cols-3 gap-2 bg-slate-50 p-3.5 rounded-2xl border border-slate-200/80">
            <div>
              <span className="text-[10px] font-bold text-slate-400 uppercase block">Parking Space</span>
              <span className="font-black text-sm text-slate-900">{booking.spaceNumber}</span>
              <span className="text-[10px] text-slate-500 block">{booking.level}</span>
            </div>
            <div>
              <span className="text-[10px] font-bold text-slate-400 uppercase block">Vehicle Plate</span>
              <span className="font-black text-xs font-mono text-slate-900 block truncate">
                {booking.vehiclePlate}
              </span>
              <span className="text-[10px] text-slate-500 block">Registered Auto</span>
            </div>
            <div>
              <span className="text-[10px] font-bold text-slate-400 uppercase block">Duration Plan</span>
              <span className="font-black text-sm text-slate-900 block truncate">
                {booking.bookingDurationType
                  ? getDurationLabel(booking.bookingDurationType, booking.durationCount || 1, booking.durationHours)
                  : `${booking.durationHours} hrs`}
              </span>
              {booking.extendedCount && booking.extendedCount > 0 ? (
                <span className="text-[10px] text-indigo-600 font-bold block">
                  +{booking.extendedCount} Extended
                </span>
              ) : null}
            </div>
          </div>

          {/* Schedule Window */}
          <div className="space-y-2 bg-white rounded-2xl p-4 border border-slate-200">
            <h4 className="font-bold text-slate-900 flex items-center gap-1.5 text-xs">
              <Clock className="w-4 h-4 text-indigo-600" />
              <span>Time Schedule & Access</span>
            </h4>
            <div className="grid grid-cols-2 gap-3 text-xs pt-1">
              <div>
                <span className="text-[10px] text-slate-400 block font-medium">Valid From</span>
                <span className="font-bold text-slate-800">
                  {new Date(booking.startTime).toLocaleDateString([], { month: 'short', day: 'numeric', year: 'numeric' })}{' '}
                  · {new Date(booking.startTime).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                </span>
              </div>
              <div>
                <span className="text-[10px] text-slate-400 block font-medium">Expires At</span>
                <span className="font-bold text-slate-800">
                  {new Date(booking.endTime).toLocaleDateString([], { month: 'short', day: 'numeric', year: 'numeric' })}{' '}
                  · {new Date(booking.endTime).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                </span>
              </div>
            </div>
            {booking.gateCheckInTime && (
              <div className="pt-2 border-t border-slate-100 flex items-center justify-between text-[11px] text-slate-600">
                <span>Gate Barrier Optical Check-in:</span>
                <span className="font-mono font-bold text-emerald-700">{booking.gateCheckInTime}</span>
              </div>
            )}
          </div>

          {/* Billing & Fees */}
          <div className="space-y-2 bg-slate-50 rounded-2xl p-4 border border-slate-200">
            <h4 className="font-bold text-slate-900 flex items-center gap-1.5 text-xs">
              <CreditCard className="w-4 h-4 text-indigo-600" />
              <span>Billing Breakdown</span>
            </h4>
            <div className="space-y-1.5 pt-1 text-xs">
              <div className="flex justify-between text-slate-600">
                <span>
                  {booking.rateApplied && booking.rateUnit
                    ? `Parking Fee (${booking.rateUnit}: ${formatMoney(booking.rateApplied)})`
                    : `Parking Fee (${booking.durationHours}h × ${formatMoney(booking.hourlyRate)})`}
                </span>
                <span className="font-mono">
                  {formatMoney(booking.totalAmount - (booking.serviceFee || 0))}
                </span>
              </div>
              <div className="flex justify-between text-slate-600">
                <span>Smart Gate & AI Processing Fee</span>
                <span className="font-mono">{formatMoney(booking.serviceFee || 0)}</span>
              </div>
              <div className="pt-2 border-t border-slate-200 flex justify-between font-extrabold text-sm text-slate-900">
                <span>Total Amount Paid</span>
                <span className="font-mono text-indigo-700">{formatMoney(booking.totalAmount)}</span>
              </div>
            </div>
          </div>

          {/* Cancellation Details section (if cancelled) */}
          {booking.status === 'cancelled' && (
            <div className="bg-rose-50 border border-rose-200 rounded-2xl p-4 space-y-2 text-rose-900">
              <h4 className="font-bold text-xs flex items-center gap-1.5 text-rose-950">
                <RotateCcw className="w-4 h-4 text-rose-600" />
                <span>Cancellation Audit Summary</span>
              </h4>
              <p className="text-[11px] text-rose-800">
                Cancelled on {new Date(booking.cancellationTime || booking.createdAt).toLocaleString()}.
              </p>
              <div className="grid grid-cols-3 gap-2 text-xs pt-1 border-t border-rose-200/80">
                <div>
                  <span className="text-[10px] text-rose-700 font-bold block uppercase">Reason</span>
                  <span className="font-medium text-rose-950 truncate block">{booking.cancellationReason || 'User request'}</span>
                </div>
                <div>
                  <span className="text-[10px] text-rose-700 font-bold block uppercase">Fee (40%)</span>
                  <span className="font-mono font-bold text-rose-700">
                    {formatMoney(booking.cancellationFee || (booking.totalAmount * 0.40))}
                  </span>
                </div>
                <div>
                  <span className="text-[10px] text-emerald-700 font-bold block uppercase">Refund (60%)</span>
                  <span className="font-mono font-black text-emerald-700">
                    {formatMoney(booking.refundAmount || (booking.totalAmount * 0.60))}
                  </span>
                </div>
              </div>
            </div>
          )}

          {/* Cancellation Policy summary (if upcoming or active) */}
          {(booking.status === 'upcoming' || booking.status === 'active') && (
            <div className="p-3 bg-indigo-50/60 border border-indigo-100 rounded-xl text-[11px] text-indigo-900 flex items-start gap-2">
              <Info className="w-4 h-4 text-indigo-600 shrink-0 mt-0.5" />
              <div>
                <strong className="block">Cancellation Policy:</strong>
                <span>{refundCalc.policyExplanation}</span>
              </div>
            </div>
          )}
        </div>

        {/* Footer Actions */}
        <div className="p-4 sm:p-5 bg-slate-50 border-t border-slate-100 flex flex-wrap items-center justify-between gap-2">
          {/* Left: View QR Pass */}
          <button
            onClick={() => onOpenPassQr(booking)}
            className="px-3.5 py-2 rounded-xl bg-white border border-slate-200 hover:bg-slate-50 text-slate-800 text-xs font-bold transition flex items-center gap-1.5 cursor-pointer shadow-2xs"
          >
            <QrCode className="w-4 h-4 text-indigo-600" />
            <span>Digital QR Pass</span>
          </button>

          {/* Right: Directions & Cancel / Extend */}
          <div className="flex items-center gap-2">
            {lot && (
              <button
                onClick={() => {
                  onClose();
                  startNavigationToLot(lot);
                }}
                className="px-3.5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold transition flex items-center gap-1.5 cursor-pointer shadow-xs"
                title="Get Driving Directions"
              >
                <Navigation className="w-3.5 h-3.5 text-white" />
                <span>Directions</span>
              </button>
            )}

            {booking.status === 'active' && (
              <button
                onClick={() => onOpenExtend(booking)}
                className="px-3.5 py-2 rounded-xl bg-indigo-700 hover:bg-indigo-800 text-white text-xs font-bold transition cursor-pointer"
              >
                Extend Parking
              </button>
            )}

            {(booking.status === 'upcoming' || booking.status === 'active') && (
              <button
                onClick={() => onOpenCancel(booking)}
                className="px-3.5 py-2 rounded-xl text-rose-600 hover:bg-rose-50 border border-rose-200 text-xs font-bold transition cursor-pointer"
              >
                Cancel Booking
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
