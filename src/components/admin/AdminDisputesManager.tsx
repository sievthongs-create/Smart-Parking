import React, { useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  DollarSign,
  ShieldAlert,
  Clock,
  Car,
  Filter,
  Check,
  X,
  ArrowRight,
  MessageSquare,
  FileText
} from 'lucide-react';

interface BookingDispute {
  id: string;
  bookingId: string;
  driverId: string;
  driverName: string;
  driverPlate: string;
  operatorId: string;
  lotName: string;
  disputeReason: string;
  requestedRefundAmount: number;
  totalPaid: number;
  status: 'open' | 'refunded_full' | 'refunded_partial' | 'upheld_operator' | 'dismissed';
  resolutionNotes?: string;
  createdAt: string;
}

const INITIAL_DISPUTES: BookingDispute[] = [
  {
    id: 'DSP-2026-01',
    bookingId: 'BK-KH-2026-8821',
    driverId: 'drv-001',
    driverName: 'Vireak Dara',
    driverPlate: '2BC-9812',
    operatorId: 'op-aeon',
    lotName: 'AEON Mall Phnom Penh (Basement 1)',
    disputeReason: 'Barrier gate reader timeout prevented entry for 20 minutes during reserved window.',
    requestedRefundAmount: 2.5,
    totalPaid: 2.5,
    status: 'open',
    createdAt: '2026-10-16T14:30:00Z',
  },
  {
    id: 'DSP-2026-02',
    bookingId: 'BK-KH-2026-7910',
    driverId: 'drv-002',
    driverName: 'Sokha Meng',
    driverPlate: '2AC-4419',
    operatorId: 'op-vattanac',
    lotName: 'Vattanac Capital Tower (P2)',
    disputeReason: 'Space was blocked by maintenance cone upon arrival. Attendant took 15 mins to reassign.',
    requestedRefundAmount: 3.0,
    totalPaid: 3.0,
    status: 'open',
    createdAt: '2026-10-15T09:15:00Z',
  },
  {
    id: 'DSP-2026-03',
    bookingId: 'BK-KH-2026-6411',
    driverId: 'drv-003',
    driverName: 'Rithy Panh',
    driverPlate: '2BB-1123',
    operatorId: 'op-chipmong',
    lotName: 'The Bridge Commercial Garage',
    disputeReason: 'Overstay penalty was assessed due to heavy garage exit congestion.',
    requestedRefundAmount: 2.0,
    totalPaid: 4.5,
    status: 'refunded_partial',
    resolutionNotes: 'Granted 50% penalty waiver due to verified traffic bottleneck at exit ramp.',
    createdAt: '2026-10-14T18:00:00Z',
  },
];

export const AdminDisputesManager: React.FC = () => {
  const [disputes, setDisputes] = useState<BookingDispute[]>(INITIAL_DISPUTES);
  const [filterStatus, setFilterStatus] = useState<string>('open');

  // Resolution modal state
  const [selectedDispute, setSelectedDispute] = useState<BookingDispute | null>(null);
  const [resolutionType, setResolutionType] = useState<'refund_full' | 'refund_partial' | 'uphold_operator'>('refund_full');
  const [partialRefundAmount, setPartialRefundAmount] = useState<number>(1.5);
  const [notes, setNotes] = useState('');
  const [feedback, setFeedback] = useState<string | null>(null);

  const filteredDisputes = disputes.filter((d) => {
    if (filterStatus === 'all') return true;
    return d.status === filterStatus;
  });

  const handleApplyResolution = () => {
    if (!selectedDispute) return;

    let targetStatus: BookingDispute['status'] = 'open';
    let refundVal = 0;

    if (resolutionType === 'refund_full') {
      targetStatus = 'refunded_full';
      refundVal = selectedDispute.totalPaid;
    } else if (resolutionType === 'refund_partial') {
      targetStatus = 'refunded_partial';
      refundVal = partialRefundAmount;
    } else {
      targetStatus = 'upheld_operator';
      refundVal = 0;
    }

    setDisputes((prev) =>
      prev.map((d) =>
        d.id === selectedDispute.id
          ? {
              ...d,
              status: targetStatus,
              resolutionNotes: notes || `Resolved via administrative review: ${resolutionType.replace('_', ' ')}`,
            }
          : d
      )
    );

    setFeedback(
      `Dispute ${selectedDispute.id} resolved. ${
        refundVal > 0 ? `$${refundVal.toFixed(2)} refunded to driver wallet.` : 'Operator retention fee upheld.'
      }`
    );

    setSelectedDispute(null);
    setNotes('');
    setTimeout(() => setFeedback(null), 4000);
  };

  return (
    <div className="space-y-6">
      {/* Header and Summary */}
      <div className="bg-white rounded-3xl p-6 border border-slate-200 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <span className="px-2.5 py-1 rounded-full text-[10px] font-bold bg-amber-50 text-amber-700 border border-amber-200">
              Dispute Resolution Desk
            </span>
            <span className="px-2.5 py-1 rounded-full text-[10px] font-bold bg-slate-100 text-slate-700">
              Authoritative Reconciliation
            </span>
          </div>
          <h2 className="text-xl font-extrabold text-slate-900 mt-1">
            Booking Disputes & Refund Appeals
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Resolve driver cancellation grievances, barrier malfunctions, and contested overstay penalties.
          </p>
        </div>

        {/* Status Counters */}
        <div className="flex items-center gap-2">
          <div className="bg-slate-50 px-3.5 py-2 rounded-2xl border border-slate-200 text-center">
            <div className="text-[10px] text-slate-400 font-bold uppercase">Open Disputes</div>
            <div className="text-lg font-bold text-amber-600 font-mono">
              {disputes.filter((d) => d.status === 'open').length}
            </div>
          </div>
          <div className="bg-slate-50 px-3.5 py-2 rounded-2xl border border-slate-200 text-center">
            <div className="text-[10px] text-slate-400 font-bold uppercase">Resolved</div>
            <div className="text-lg font-bold text-emerald-600 font-mono">
              {disputes.filter((d) => d.status !== 'open').length}
            </div>
          </div>
        </div>
      </div>

      {feedback && (
        <div className="p-4 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-semibold flex items-center gap-2.5">
          <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
          <span>{feedback}</span>
        </div>
      )}

      {/* Filter Tabs */}
      <div className="flex items-center gap-2">
        {[
          { id: 'open', label: 'Open Disputes', count: disputes.filter((d) => d.status === 'open').length },
          { id: 'refunded_full', label: 'Full Refunds', count: disputes.filter((d) => d.status === 'refunded_full').length },
          { id: 'refunded_partial', label: 'Partial Refunds', count: disputes.filter((d) => d.status === 'refunded_partial').length },
          { id: 'upheld_operator', label: 'Upheld Fee', count: disputes.filter((d) => d.status === 'upheld_operator').length },
          { id: 'all', label: 'All Disputes', count: disputes.length }
        ].map((tab) => (
          <button
            key={tab.id}
            onClick={() => setFilterStatus(tab.id)}
            className={`px-3 py-1.5 rounded-xl text-xs font-bold transition cursor-pointer flex items-center gap-1.5 ${
              filterStatus === tab.id
                ? 'bg-indigo-600 text-white shadow-xs'
                : 'bg-white hover:bg-slate-100 text-slate-700 border border-slate-200'
            }`}
          >
            <span>{tab.label}</span>
            <span
              className={`text-[10px] px-1.5 py-0.2 rounded-md ${
                filterStatus === tab.id ? 'bg-indigo-700 text-white' : 'bg-slate-100 text-slate-600'
              }`}
            >
              {tab.count}
            </span>
          </button>
        ))}
      </div>

      {/* Disputes Table */}
      <div className="bg-white rounded-3xl border border-slate-200 shadow-xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs border-collapse">
            <thead>
              <tr className="border-b border-slate-200 text-slate-400 font-bold uppercase text-[10px] bg-slate-50/50">
                <th className="py-3 px-4">Dispute & Booking Ref</th>
                <th className="py-3 px-4">Driver & Vehicle</th>
                <th className="py-3 px-4">Facility & Operator</th>
                <th className="py-3 px-4">Claimed Reason</th>
                <th className="py-3 px-4">Amount Paid / Claimed</th>
                <th className="py-3 px-4">Resolution Status</th>
                <th className="py-3 px-4 text-right">Review Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredDisputes.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-8 text-center text-slate-400">
                    No disputes matching this filter.
                  </td>
                </tr>
              ) : (
                filteredDisputes.map((dispute) => (
                  <tr key={dispute.id} className="hover:bg-slate-50/80 transition">
                    <td className="py-3.5 px-4">
                      <div className="font-mono font-bold text-slate-900">{dispute.id}</div>
                      <div className="text-[11px] text-slate-500 font-mono mt-0.5">{dispute.bookingId}</div>
                    </td>
                    <td className="py-3.5 px-4">
                      <div className="font-bold text-slate-800">{dispute.driverName}</div>
                      <div className="text-xs font-mono font-bold text-indigo-700">{dispute.driverPlate}</div>
                    </td>
                    <td className="py-3.5 px-4">
                      <div className="font-bold text-slate-800 max-w-[180px] truncate">{dispute.lotName}</div>
                      <div className="text-[10px] text-slate-400">{dispute.operatorId}</div>
                    </td>
                    <td className="py-3.5 px-4 max-w-xs">
                      <p className="text-slate-600 text-[11px] leading-relaxed line-clamp-2">
                        {dispute.disputeReason}
                      </p>
                      {dispute.resolutionNotes && (
                        <div className="text-[10px] text-emerald-700 font-semibold mt-1">
                          Note: {dispute.resolutionNotes}
                        </div>
                      )}
                    </td>
                    <td className="py-3.5 px-4 font-mono">
                      <div className="font-bold text-slate-900 text-sm">${dispute.totalPaid.toFixed(2)} paid</div>
                      <div className="text-[10px] text-rose-600 font-semibold">
                        Claim: ${dispute.requestedRefundAmount.toFixed(2)}
                      </div>
                    </td>
                    <td className="py-3.5 px-4">
                      <span
                        className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                          dispute.status === 'open'
                            ? 'bg-amber-50 text-amber-800 border border-amber-200'
                            : dispute.status === 'refunded_full'
                            ? 'bg-emerald-50 text-emerald-800 border border-emerald-200'
                            : dispute.status === 'refunded_partial'
                            ? 'bg-blue-50 text-blue-800 border border-blue-200'
                            : 'bg-slate-100 text-slate-700 border border-slate-200'
                        }`}
                      >
                        {dispute.status.replace('_', ' ').toUpperCase()}
                      </span>
                    </td>
                    <td className="py-3.5 px-4 text-right">
                      {dispute.status === 'open' ? (
                        <button
                          onClick={() => {
                            setSelectedDispute(dispute);
                            setPartialRefundAmount(dispute.requestedRefundAmount);
                          }}
                          className="px-3 py-1.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold shadow-2xs transition cursor-pointer"
                        >
                          Resolve Claim
                        </button>
                      ) : (
                        <span className="text-xs text-slate-400 font-medium">Reconciled</span>
                      )}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Resolution Confirmation Modal */}
      {selectedDispute && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl p-6 max-w-md w-full shadow-2xl border border-slate-200 space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <div>
                <h3 className="font-extrabold text-base text-slate-900">
                  Resolve Dispute: {selectedDispute.id}
                </h3>
                <span className="text-xs text-slate-500 font-mono">{selectedDispute.bookingId}</span>
              </div>
              <button
                onClick={() => setSelectedDispute(null)}
                className="text-slate-400 hover:text-slate-600 cursor-pointer text-sm font-bold p-1"
              >
                ✕
              </button>
            </div>

            <div className="bg-slate-50 p-3.5 rounded-2xl border border-slate-200 text-xs space-y-1">
              <div className="font-bold text-slate-900">Driver Complaint:</div>
              <p className="text-slate-600 leading-relaxed">{selectedDispute.disputeReason}</p>
              <div className="flex justify-between pt-1 font-mono text-[11px] text-slate-500">
                <span>Total Paid: ${selectedDispute.totalPaid.toFixed(2)}</span>
                <span>Claimed: ${selectedDispute.requestedRefundAmount.toFixed(2)}</span>
              </div>
            </div>

            <div className="space-y-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Determination Decision
                </label>
                <div className="space-y-2">
                  <label className="flex items-center gap-2.5 p-2.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 cursor-pointer">
                    <input
                      type="radio"
                      name="decision"
                      checked={resolutionType === 'refund_full'}
                      onChange={() => setResolutionType('refund_full')}
                      className="text-indigo-600"
                    />
                    <div>
                      <div className="text-xs font-bold text-slate-900">Issue Full Refund ($ {selectedDispute.totalPaid.toFixed(2)})</div>
                      <div className="text-[10px] text-slate-500">Reverses commission and refunds 100% to driver.</div>
                    </div>
                  </label>

                  <label className="flex items-center gap-2.5 p-2.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 cursor-pointer">
                    <input
                      type="radio"
                      name="decision"
                      checked={resolutionType === 'refund_partial'}
                      onChange={() => setResolutionType('refund_partial')}
                      className="text-indigo-600"
                    />
                    <div>
                      <div className="text-xs font-bold text-slate-900">Issue Partial Refund</div>
                      <div className="text-[10px] text-slate-500">Refund a custom compromised settlement amount.</div>
                    </div>
                  </label>

                  {resolutionType === 'refund_partial' && (
                    <div className="pl-6">
                      <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                        Settlement Amount ($)
                      </label>
                      <input
                        type="number"
                        step="0.5"
                        max={selectedDispute.totalPaid}
                        min="0.5"
                        value={partialRefundAmount}
                        onChange={(e) => setPartialRefundAmount(parseFloat(e.target.value) || 0)}
                        className="w-full text-xs px-3 py-1.5 rounded-xl border border-slate-200 font-mono"
                      />
                    </div>
                  )}

                  <label className="flex items-center gap-2.5 p-2.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 cursor-pointer">
                    <input
                      type="radio"
                      name="decision"
                      checked={resolutionType === 'uphold_operator'}
                      onChange={() => setResolutionType('uphold_operator')}
                      className="text-indigo-600"
                    />
                    <div>
                      <div className="text-xs font-bold text-slate-900">Uphold Operator Retention Fee</div>
                      <div className="text-[10px] text-slate-500">Deny driver claim; preserve operator booking earnings.</div>
                    </div>
                  </label>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Determination Notes (Required for financial audit)
                </label>
                <textarea
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  rows={2}
                  placeholder="Reason for administrative refund determination..."
                  className="w-full text-xs px-3 py-2 rounded-xl border border-slate-200 outline-none"
                  required
                />
              </div>
            </div>

            <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-100">
              <button
                type="button"
                onClick={() => setSelectedDispute(null)}
                className="px-4 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleApplyResolution}
                className="px-5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold cursor-pointer transition"
              >
                Execute Determination
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
