import React, { useState } from 'react';
import {
  X,
  AlertTriangle,
  ShieldAlert,
  Clock,
  ArrowRight,
  RotateCcw,
  Info,
  DollarSign,
  Car,
  CheckCircle2
} from 'lucide-react';
import { Booking, ParkingLot } from '../../types';
import { useParking } from '../../context/ParkingContext';

interface CancelBookingModalProps {
  booking: Booking;
  lot?: ParkingLot;
  onClose: () => void;
  onSuccess: (result: { refundAmount: number; cancellationFee: number; message: string }) => void;
}

export const CancelBookingModal: React.FC<CancelBookingModalProps> = ({
  booking,
  lot,
  onClose,
  onSuccess
}) => {
  const { calculateCancellationRefund, cancelBooking, currency, telegramSettings } = useParking();
  const [reason, setReason] = useState<string>('Change of travel plans');
  const [customReason, setCustomReason] = useState<string>('');
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const refundCalc = calculateCancellationRefund(booking.id);

  const formatMoney = (usd: number) => {
    if (currency === 'KHR') {
      return `${Math.round(usd * 4000).toLocaleString()} ៛`;
    }
    return `$${usd.toFixed(2)}`;
  };

  const handleConfirmCancel = async () => {
    setIsSubmitting(true);
    setErrorMessage(null);

    const finalReason = reason === 'Other' ? (customReason.trim() || 'Other reason') : reason;

    try {
      const result = await cancelBooking(booking.id, finalReason);
      setIsSubmitting(false);

      if (result.success) {
        onSuccess(result);
      } else {
        setErrorMessage(result.message);
      }
    } catch (err: any) {
      setIsSubmitting(false);
      setErrorMessage(err?.message || 'Cancellation request encountered an unexpected error.');
    }
  };

  const REASON_OPTIONS = [
    'Change of travel plans',
    'Found free street or hotel parking',
    'Arrived too late / traffic delay',
    'Booked wrong parking facility or date',
    'Vehicle breakdown or mechanical issue',
    'Other'
  ];

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/70 backdrop-blur-xs animate-in fade-in duration-150 select-none"
      onClick={(e) => {
        if (e.target === e.currentTarget && !isSubmitting) onClose();
      }}
    >
      <div
        className="bg-white rounded-3xl max-w-lg w-full overflow-hidden shadow-2xl border border-slate-200 flex flex-col max-h-[92vh] animate-in zoom-in-95 duration-150"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="bg-rose-50 border-b border-rose-100 p-5 flex items-center justify-between text-rose-900">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-rose-100 text-rose-600 flex items-center justify-center shrink-0">
              <ShieldAlert className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base font-black text-rose-950">Cancel Parking Reservation</h3>
              <p className="text-xs text-rose-700 font-mono">Ref: {booking.id}</p>
            </div>
          </div>
          <button
            onClick={onClose}
            disabled={isSubmitting}
            className="w-8 h-8 rounded-full bg-rose-100/80 hover:bg-rose-200 text-rose-700 flex items-center justify-center transition cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Modal Body */}
        <div className="p-5 sm:p-6 overflow-y-auto space-y-5 flex-1 text-slate-800">
          {/* Reservation Summary */}
          <div className="bg-slate-50 rounded-2xl p-4 border border-slate-200/90 space-y-2.5">
            <div className="flex items-start justify-between gap-2">
              <div>
                <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                  Target Parking Facility
                </span>
                <h4 className="font-extrabold text-sm text-slate-900">{booking.lotName}</h4>
              </div>
              <span className="text-xs font-mono font-bold text-slate-700 bg-white px-2.5 py-1 rounded-lg border border-slate-200">
                Bay {booking.spaceNumber} ({booking.level})
              </span>
            </div>

            <div className="grid grid-cols-2 gap-2 text-xs pt-1 border-t border-slate-200/60">
              <div>
                <span className="text-[10px] text-slate-400 block font-medium">Scheduled Start</span>
                <span className="font-semibold text-slate-800">
                  {new Date(booking.startTime).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                </span>
              </div>
              <div>
                <span className="text-[10px] text-slate-400 block font-medium">Vehicle License</span>
                <span className="font-semibold font-mono text-slate-800">{booking.vehiclePlate}</span>
              </div>
            </div>
          </div>

          {/* Cancellation Policy & Refund Calculation Card */}
          <div className="bg-emerald-50/70 rounded-2xl p-4 border border-emerald-200/90 space-y-3">
            <div className="flex items-center justify-between text-emerald-900 font-bold text-xs">
              <div className="flex items-center gap-2">
                <Info className="w-4 h-4 text-emerald-600 shrink-0" />
                <span>Facility Cancellation & Refund Policy</span>
              </div>
              <span className="text-[10px] font-black uppercase px-2.5 py-0.5 rounded-full bg-emerald-200/80 text-emerald-900 border border-emerald-300">
                {refundCalc.refundPercent}% Refund Policy
              </span>
            </div>

            <p className="text-xs text-slate-700 leading-relaxed bg-white/80 p-2.5 rounded-xl border border-emerald-100">
              {refundCalc.policyExplanation}
            </p>

            <div className="bg-white rounded-xl p-3 border border-emerald-200 grid grid-cols-3 gap-2 text-center shadow-2xs">
              <div>
                <span className="text-[10px] text-slate-400 uppercase font-bold block">Paid Total</span>
                <span className="text-xs font-bold font-mono text-slate-800">
                  {formatMoney(booking.totalAmount)}
                </span>
                <span className="text-[9px] text-slate-400 block">100%</span>
              </div>
              <div>
                <span className="text-[10px] text-rose-500 uppercase font-bold block">Retention Fee</span>
                <span className="text-xs font-bold font-mono text-rose-600">
                  {refundCalc.cancellationFee > 0 ? `-${formatMoney(refundCalc.cancellationFee)}` : '$0.00'}
                </span>
                <span className="text-[9px] text-rose-500 block font-bold">{refundCalc.cancellationFeePercent}% Fee</span>
              </div>
              <div className="bg-emerald-50/60 rounded-lg py-1 border border-emerald-200/60">
                <span className="text-[10px] text-emerald-700 uppercase font-bold block">Refund to User</span>
                <span className="text-sm font-extrabold font-mono text-emerald-700">
                  {formatMoney(refundCalc.refundAmount)}
                </span>
                <span className="text-[9px] text-emerald-600 block font-black">{refundCalc.refundPercent}% Refund</span>
              </div>
            </div>

            {refundCalc.refundAmount > 0 && (
              <p className="text-[11px] text-slate-600 flex items-center gap-1.5 pt-0.5">
                <RotateCcw className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                <span>
                  <strong>{refundCalc.refundPercent}% refund ({formatMoney(refundCalc.refundAmount)})</strong> will return to your original payment method (
                  <strong className="capitalize">{booking.paymentMethod.replace('_', ' ')}</strong>) upon confirmation.
                </span>
              </p>
            )}
          </div>

          {/* Cancellation Reason Selection */}
          <div className="space-y-2">
            <label className="text-xs font-bold text-slate-700 block">
              Reason for Cancellation <span className="text-rose-500">*</span>
            </label>
            <div className="grid grid-cols-1 gap-1.5">
              {REASON_OPTIONS.map((opt) => (
                <button
                  key={opt}
                  type="button"
                  onClick={() => setReason(opt)}
                  className={`px-3 py-2 text-left rounded-xl text-xs font-medium border transition cursor-pointer flex items-center justify-between ${
                    reason === opt
                      ? 'bg-rose-50 text-rose-900 border-rose-300 font-bold shadow-xs'
                      : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
                  }`}
                >
                  <span>{opt}</span>
                  {reason === opt && <CheckCircle2 className="w-3.5 h-3.5 text-rose-600" />}
                </button>
              ))}
            </div>

            {reason === 'Other' && (
              <input
                type="text"
                value={customReason}
                onChange={(e) => setCustomReason(e.target.value)}
                placeholder="Enter specific reason..."
                className="w-full mt-2 px-3 py-2 text-xs rounded-xl border border-slate-300 focus:border-rose-500 outline-none text-slate-900"
              />
            )}
          </div>

          {/* Telegram notification notice */}
          {telegramSettings.enabled && (
            <div className="p-3 bg-indigo-50 border border-indigo-100 rounded-xl text-xs text-indigo-900 flex items-center gap-2">
              <span className="text-base">✈️</span>
              <p className="text-[11px]">
                A cancellation confirmation receipt will also be dispatched to your linked Telegram account.
              </p>
            </div>
          )}

          {/* Error Banner */}
          {errorMessage && (
            <div className="p-3 bg-rose-100 border border-rose-200 text-rose-800 rounded-xl text-xs flex items-center gap-2 font-medium">
              <AlertTriangle className="w-4 h-4 shrink-0 text-rose-600" />
              <span>{errorMessage}</span>
            </div>
          )}
        </div>

        {/* Modal Footer */}
        <div className="p-4 sm:p-5 bg-slate-50 border-t border-slate-100 flex items-center justify-end gap-2.5">
          <button
            type="button"
            onClick={onClose}
            disabled={isSubmitting}
            className="px-4 py-2.5 rounded-xl border border-slate-200 hover:bg-slate-100 text-slate-700 text-xs font-bold transition cursor-pointer"
          >
            Keep Reservation
          </button>
          <button
            type="button"
            onClick={handleConfirmCancel}
            disabled={isSubmitting}
            className="px-5 py-2.5 rounded-xl bg-rose-600 hover:bg-rose-700 disabled:opacity-60 text-white text-xs font-black shadow-sm transition flex items-center gap-2 cursor-pointer"
          >
            {isSubmitting ? (
              <>
                <div className="w-3.5 h-3.5 border-2 border-white/40 border-t-white rounded-full animate-spin" />
                <span>Processing Cancellation...</span>
              </>
            ) : (
              <>
                <span>Confirm & Release Spot</span>
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
};
