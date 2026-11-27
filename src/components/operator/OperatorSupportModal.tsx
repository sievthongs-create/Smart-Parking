import React, { useState } from 'react';
import {
  ShieldAlert,
  FileCheck,
  Upload,
  CheckCircle2,
  AlertTriangle,
  X,
  Send,
  MessageSquare,
  HelpCircle,
  FileText
} from 'lucide-react';
import { ParkingLot } from '../../types';

interface OperatorSupportModalProps {
  lot: ParkingLot;
  onClose: () => void;
}

export const OperatorSupportModal: React.FC<OperatorSupportModalProps> = ({ lot, onClose }) => {
  const [ticketType, setTicketType] = useState<'verification' | 'dispute' | 'technical'>('verification');
  const [subject, setSubject] = useState(`Listing Verification Inquiry for ${lot.name}`);
  const [message, setMessage] = useState('');
  const [submitted, setSubmitted] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setTimeout(() => {
      setSubmitting(false);
      setSubmitted(true);
      setTimeout(() => {
        onClose();
      }, 2500);
    }, 600);
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="bg-white rounded-3xl p-6 max-w-lg w-full shadow-2xl border border-slate-200 space-y-4">
        <div className="flex items-center justify-between pb-3 border-b border-slate-100">
          <div>
            <h3 className="font-extrabold text-base text-slate-900">
              Listing Compliance & Marketplace Support
            </h3>
            <span className="text-xs text-slate-500">{lot.name}</span>
          </div>
          <button
            onClick={onClose}
            className="text-slate-400 hover:text-slate-600 cursor-pointer text-sm font-bold p-1"
          >
            ✕
          </button>
        </div>

        {/* Verification Status Overview */}
        <div
          className={`p-4 rounded-2xl border text-xs space-y-1.5 ${
            lot.verificationStatus === 'verified'
              ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
              : 'bg-amber-50 border-amber-200 text-amber-800'
          }`}
        >
          <div className="flex items-center gap-2 font-bold">
            {lot.verificationStatus === 'verified' ? (
              <>
                <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                <span>Verified Facility Listing</span>
              </>
            ) : (
              <>
                <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0" />
                <span>Pending Compliance Review</span>
              </>
            )}
          </div>
          <p className="text-[11px] leading-relaxed">
            {lot.verificationStatus === 'verified'
              ? 'Your commercial license and safety certification are approved. This facility is actively displayed to all drivers on Google Maps and search results.'
              : 'Submit your municipal commercial parking permit and fire safety clearance to complete verification and receive driver bookings.'}
          </p>
        </div>

        {submitted ? (
          <div className="py-8 text-center space-y-2">
            <CheckCircle2 className="w-12 h-12 text-emerald-600 mx-auto" />
            <h4 className="font-extrabold text-base text-slate-900">Inquiry Received</h4>
            <p className="text-xs text-slate-500">
              Reference #TCK-2026-981 has been opened. Our compliance team will review your submission within 1 business day.
            </p>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Inquiry Type</label>
              <select
                value={ticketType}
                onChange={(e) => setTicketType(e.target.value as any)}
                className="w-full text-xs px-3.5 py-2.5 rounded-xl border border-slate-200 bg-slate-50 text-slate-700 outline-none"
              >
                <option value="verification">Listing Verification / Document Submission</option>
                <option value="dispute">Driver Dispute / Booking Fee Adjustment</option>
                <option value="technical">Barrier Gate Telemetry / Camera Issue</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Subject</label>
              <input
                type="text"
                value={subject}
                onChange={(e) => setSubject(e.target.value)}
                required
                className="w-full text-xs px-3.5 py-2.5 rounded-xl border border-slate-200 outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Message & Details</label>
              <textarea
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                required
                rows={3}
                placeholder="Describe your documentation or inquiry..."
                className="w-full text-xs px-3.5 py-2.5 rounded-xl border border-slate-200 outline-none"
              />
            </div>

            <div className="p-3 rounded-xl border border-dashed border-slate-300 bg-slate-50 text-center cursor-pointer hover:bg-slate-100">
              <Upload className="w-5 h-5 text-slate-400 mx-auto mb-1" />
              <span className="text-xs font-semibold text-slate-700 block">Attach Business Permit / PDF</span>
              <span className="text-[10px] text-slate-400">PDF, PNG, JPG up to 10MB</span>
            </div>

            <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-100">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={submitting}
                className="flex items-center gap-1.5 px-5 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold cursor-pointer disabled:opacity-50"
              >
                <Send className="w-3.5 h-3.5" />
                <span>{submitting ? 'Submitting...' : 'Submit to Operations Desk'}</span>
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
};
