import React, { useState } from 'react';
import {
  X,
  AlertTriangle,
  FileText,
  Send,
  CheckCircle2,
  ShieldCheck,
  Camera,
  Car,
  Clock
} from 'lucide-react';
import { Booking } from '../../types';
import { authClient } from '../../services/authClient';

interface OverstayDisputeModalProps {
  isOpen: boolean;
  onClose: () => void;
  booking: Booking;
  overstayMinutes?: number;
  assessedFee?: number;
  onDisputeSubmitted?: () => void;
}

export const OverstayDisputeModal: React.FC<OverstayDisputeModalProps> = ({
  isOpen,
  onClose,
  booking,
  overstayMinutes = 14,
  assessedFee = 2.0,
  onDisputeSubmitted,
}) => {
  const [disputeReason, setDisputeReason] = useState<string>('barrier_malfunction');
  const [detailedExplanation, setDetailedExplanation] = useState<string>('');
  const [evidenceNotes, setEvidenceNotes] = useState<string>('');
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);
  const [isSuccess, setIsSuccess] = useState<boolean>(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!detailedExplanation.trim() || detailedExplanation.trim().length < 10) {
      setErrorMessage('Please provide a detailed explanation of at least 10 characters.');
      return;
    }

    setIsSubmitting(true);
    setErrorMessage(null);

    try {
      const token = authClient.getToken();
      const reasonLabel =
        disputeReason === 'barrier_malfunction'
          ? 'Exit gate barrier or QR scanner malfunction'
          : disputeReason === 'attendant_delay'
          ? 'Attendant booth was unattended or delayed manual checkout'
          : disputeReason === 'already_exited'
          ? 'Vehicle had already departed before timer expired'
          : 'Emergency situation or medical delay';

      const fullReason = `${reasonLabel}: ${detailedExplanation.trim()}`;

      const res = await fetch('/api/overstay/driver/dispute', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: token ? `Bearer ${token}` : '',
        },
        body: JSON.stringify({
          bookingId: booking.id,
          reason: fullReason,
          evidence: evidenceNotes.trim() || 'Driver testimonial provided via ParkEase dispute console.',
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Failed to submit dispute');
      }

      setIsSuccess(true);
      if (onDisputeSubmitted) {
        onDisputeSubmitted();
      }
    } catch (err: any) {
      setErrorMessage(err.message || 'Unable to submit dispute appeal');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-sm">
      <div className="bg-white rounded-3xl w-full max-w-lg overflow-hidden shadow-2xl border border-slate-200">
        {/* Header */}
        <div className="bg-[#1C2C21] text-white p-5 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-amber-500/20 flex items-center justify-center border border-amber-500/40">
              <AlertTriangle className="w-5 h-5 text-amber-300" />
            </div>
            <div>
              <h3 className="text-base font-bold text-white">Dispute Overstay Charge</h3>
              <p className="text-xs text-slate-300 font-mono">Ref: {booking.id}</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="w-8 h-8 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center text-slate-300 hover:text-white transition"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {isSuccess ? (
          <div className="p-8 text-center space-y-4">
            <div className="w-16 h-16 rounded-full bg-emerald-100 text-emerald-600 flex items-center justify-center mx-auto">
              <CheckCircle2 className="w-10 h-10" />
            </div>
            <div className="space-y-1">
              <h4 className="text-lg font-bold text-slate-900">Dispute Filed Successfully</h4>
              <p className="text-xs text-slate-600 leading-relaxed max-w-sm mx-auto">
                Your appeal has been received. Overstay penalty charges are temporarily paused while the parking manager reviews gate logs and sensor data.
              </p>
            </div>
            <div className="pt-2">
              <button
                onClick={onClose}
                className="w-full py-2.5 px-4 bg-[#0D6B4E] hover:bg-[#094F39] text-white font-bold text-xs rounded-xl transition"
              >
                Return to Dashboard
              </button>
            </div>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="p-6 space-y-5">
            {/* Charge Summary Box */}
            <div className="bg-slate-50 border border-slate-200 p-4 rounded-2xl flex items-center justify-between text-xs font-mono">
              <div>
                <span className="text-slate-500 block text-[10px]">VEHICLE & LOCATION</span>
                <span className="font-bold text-slate-900 font-sans">{booking.vehiclePlate}</span>
                <span className="text-slate-400 block text-[11px] font-sans">{booking.lotName}</span>
              </div>
              <div className="text-right">
                <span className="text-slate-500 block text-[10px]">CONTESTED PENALTY</span>
                <span className="text-base font-bold text-rose-600 font-mono tabular-nums">
                  ${assessedFee.toFixed(2)}
                </span>
                <span className="text-[10px] text-slate-500 block">+{overstayMinutes}m overdue</span>
              </div>
            </div>

            {errorMessage && (
              <div className="bg-rose-50 border border-rose-200 text-rose-700 p-3 rounded-xl text-xs flex items-center gap-2">
                <AlertTriangle className="w-4 h-4 text-rose-500 shrink-0" />
                <span>{errorMessage}</span>
              </div>
            )}

            {/* Dispute Category */}
            <div className="space-y-1.5">
              <label className="text-xs font-bold text-slate-700 block">
                Reason for Dispute *
              </label>
              <select
                value={disputeReason}
                onChange={(e) => setDisputeReason(e.target.value)}
                className="w-full bg-slate-50 border border-slate-300 rounded-xl p-2.5 text-xs text-slate-800 font-medium focus:outline-none focus:border-[#0D6B4E]"
              >
                <option value="barrier_malfunction">Optical gate barrier / QR scanner was not working</option>
                <option value="attendant_delay">Attendant booth queue or checkout verification delay</option>
                <option value="already_exited">I already exited before paid time or during grace period</option>
                <option value="emergency">Emergency / medical circumstance</option>
              </select>
            </div>

            {/* Detailed Explanation */}
            <div className="space-y-1.5">
              <label className="text-xs font-bold text-slate-700 block">
                Detailed Explanation *
              </label>
              <textarea
                rows={3}
                required
                placeholder="Explain what happened at the facility (e.g., Gate 2 barrier arm did not rise; had to wait 15 minutes for security assistance)."
                value={detailedExplanation}
                onChange={(e) => setDetailedExplanation(e.target.value)}
                className="w-full bg-slate-50 border border-slate-300 rounded-xl p-3 text-xs text-slate-800 placeholder:text-slate-400 focus:outline-none focus:border-[#0D6B4E] leading-relaxed"
              />
              <span className="text-[10px] text-slate-500 block font-mono">
                Minimum 10 characters. Fair review guaranteed under published parking guidelines.
              </span>
            </div>

            {/* Evidence Description */}
            <div className="space-y-1.5">
              <label className="text-xs font-bold text-slate-700 block">
                Supporting Evidence / Dashcam Notes (Optional)
              </label>
              <input
                type="text"
                placeholder="e.g., Dashcam footage available timestamped 14:15 at Gate 2."
                value={evidenceNotes}
                onChange={(e) => setEvidenceNotes(e.target.value)}
                className="w-full bg-slate-50 border border-slate-300 rounded-xl p-2.5 text-xs text-slate-800 focus:outline-none focus:border-[#0D6B4E]"
              />
            </div>

            {/* Footer Buttons */}
            <div className="flex items-center justify-end gap-3 pt-3 border-t border-slate-100">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2 text-xs font-bold text-slate-500 hover:text-slate-700"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={isSubmitting || detailedExplanation.trim().length < 10}
                className="px-5 py-2.5 bg-[#0D6B4E] hover:bg-[#094F39] text-white font-bold text-xs rounded-xl transition flex items-center gap-2 shadow-sm disabled:opacity-50"
              >
                {isSubmitting ? 'Submitting Dispute...' : 'Submit Dispute Appeal'}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
};
