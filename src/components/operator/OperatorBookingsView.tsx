import React, { useState, useMemo } from 'react';
import { useParking } from '../../context/ParkingContext';
import { Booking } from '../../types';
import {
  Calendar,
  CheckCircle2,
  Clock,
  Car,
  Search,
  Filter,
  ArrowRight,
  ShieldCheck,
  QrCode,
  DollarSign,
  AlertCircle,
  LogIn,
  LogOut,
  RefreshCw,
  Eye,
  Lock,
  X,
  CreditCard,
  Check
} from 'lucide-react';

interface OperatorBookingsViewProps {
  facilityId?: string;
}

export const OperatorBookingsView: React.FC<OperatorBookingsViewProps> = ({ facilityId }) => {
  const {
    bookings,
    checkInBooking,
    checkoutBooking,
    currency,
    platformCommissionRate,
    operatorAccounts,
    currentOperatorId
  } = useParking();

  const [statusFilter, setStatusFilter] = useState<'all' | 'active' | 'upcoming' | 'completed' | 'cancelled'>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedBooking, setSelectedBooking] = useState<Booking | null>(null);
  const [actionConfirm, setActionConfirm] = useState<{
    booking: Booking;
    type: 'check_in' | 'check_out';
  } | null>(null);
  const [actionFeedback, setActionFeedback] = useState<string | null>(null);

  const currentOperator = operatorAccounts.find((op) => op.id === currentOperatorId) || operatorAccounts[0];

  // Filter bookings for this facility / operator
  const facilityBookings = useMemo(() => {
    return bookings.filter((b) => {
      if (facilityId) return b.lotId === facilityId;
      if (currentOperator) {
        return (
          b.operatorId === currentOperator.id ||
          currentOperator.assignedLotIds?.includes(b.lotId) ||
          (b.lotId === 'lot-aeon-1' && currentOperator.id === 'op-aeon')
        );
      }
      return true;
    });
  }, [bookings, facilityId, currentOperator]);

  const filteredBookings = useMemo(() => {
    return facilityBookings.filter((b) => {
      const matchStatus = statusFilter === 'all' || b.status === statusFilter;
      const matchSearch =
        searchQuery === '' ||
        b.id.toLowerCase().includes(searchQuery.toLowerCase()) ||
        b.vehiclePlate.toLowerCase().includes(searchQuery.toLowerCase()) ||
        b.spaceNumber.toLowerCase().includes(searchQuery.toLowerCase()) ||
        (b.vehicleType && b.vehicleType.toLowerCase().includes(searchQuery.toLowerCase()));
      return matchStatus && matchSearch;
    });
  }, [facilityBookings, statusFilter, searchQuery]);

  const formatMoney = (usd: number) => {
    if (currency === 'KHR') {
      return `${Math.round(usd * 4000).toLocaleString()} ៛`;
    }
    return `$${usd.toFixed(2)}`;
  };

  const handleExecuteAction = () => {
    if (!actionConfirm) return;
    const { booking, type } = actionConfirm;

    if (type === 'check_in') {
      checkInBooking(booking.id, 'manual_attendant');
      setActionFeedback(`Vehicle ${booking.vehiclePlate} successfully checked in at Bay ${booking.spaceNumber}.`);
    } else {
      checkoutBooking(booking.id);
      setActionFeedback(`Booking ${booking.id} completed. Operator payout ledger credited.`);
    }

    setActionConfirm(null);
    setTimeout(() => setActionFeedback(null), 4000);
  };

  return (
    <div className="space-y-6">
      {/* Search and Filters Bar */}
      <div className="bg-white rounded-3xl p-5 border border-slate-200 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        {/* Status Filter Tabs */}
        <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-0.5">
          {[
            { id: 'all', label: 'All Bookings', count: facilityBookings.length },
            { id: 'active', label: 'Active', count: facilityBookings.filter((b) => b.status === 'active').length },
            { id: 'upcoming', label: 'Upcoming', count: facilityBookings.filter((b) => b.status === 'upcoming').length },
            { id: 'completed', label: 'Completed', count: facilityBookings.filter((b) => b.status === 'completed').length },
            { id: 'cancelled', label: 'Cancelled', count: facilityBookings.filter((b) => b.status === 'cancelled').length }
          ].map((tab) => (
            <button
              key={tab.id}
              onClick={() => setStatusFilter(tab.id as any)}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold whitespace-nowrap cursor-pointer transition flex items-center gap-1.5 ${
                statusFilter === tab.id
                  ? 'bg-[#0D6B4E] text-white shadow-xs'
                  : 'bg-slate-100 hover:bg-slate-200 text-slate-700'
              }`}
            >
              <span>{tab.label}</span>
              <span
                className={`text-[10px] px-1.5 py-0.2 rounded-md ${
                  statusFilter === tab.id ? 'bg-[#0A5C43] text-white' : 'bg-slate-200 text-slate-600'
                }`}
              >
                {tab.count}
              </span>
            </button>
          ))}
        </div>

        {/* Search Input */}
        <div className="relative">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
          <input
            type="text"
            placeholder="Search plate, bay, or booking ID..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="pl-9 pr-4 py-2 rounded-xl border border-slate-200 text-xs text-slate-800 outline-none w-full sm:w-64 focus:border-[#0D6B4E]"
          />
        </div>
      </div>

      {actionFeedback && (
        <div className="p-4 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-semibold flex items-center gap-2.5">
          <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
          <span>{actionFeedback}</span>
        </div>
      )}

      {/* Bookings Table */}
      <div className="bg-white rounded-3xl border border-slate-200 shadow-xs overflow-hidden">
        <div className="p-4 sm:p-5 border-b border-slate-100 flex items-center justify-between">
          <div>
            <h3 className="font-extrabold text-sm sm:text-base text-slate-900">
              Facility Bookings & Gate Operations ({filteredBookings.length})
            </h3>
            <p className="text-xs text-slate-500">
              Real-time driver arrivals, check-in validation, barrier actions, and gross-to-net payout breakdown.
            </p>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs border-collapse">
            <thead>
              <tr className="border-b border-slate-200 text-slate-400 font-bold uppercase text-[10px] bg-slate-50/50">
                <th className="py-3 px-4">Ref & Plate</th>
                <th className="py-3 px-4">Bay & Level</th>
                <th className="py-3 px-4">Time Window</th>
                <th className="py-3 px-4">Gross Paid</th>
                <th className="py-3 px-4">Platform Fee</th>
                <th className="py-3 px-4">Operator Net</th>
                <th className="py-3 px-4">Status</th>
                <th className="py-3 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredBookings.length === 0 ? (
                <tr>
                  <td colSpan={8} className="py-12 text-center text-slate-400">
                    <Car className="w-8 h-8 mx-auto text-slate-300 mb-2" />
                    <p className="font-semibold text-xs text-slate-600">No booking records found.</p>
                    <p className="text-[11px] text-slate-400">Try adjusting your status or search query.</p>
                  </td>
                </tr>
              ) : (
                filteredBookings.map((b) => {
                  const commRate = b.financials?.commissionRate ?? currentOperator?.commissionRate ?? platformCommissionRate;
                  const isCompleted = b.status === 'completed';
                  const commVal = isCompleted
                    ? (b.financials?.platformCommission ?? Math.round(b.totalAmount * commRate * 100) / 100)
                    : Math.round(b.totalAmount * commRate * 100) / 100;
                  const netVal = isCompleted
                    ? (b.financials?.operatorNet ?? Math.round((b.totalAmount - commVal) * 100) / 100)
                    : Math.round((b.totalAmount - commVal) * 100) / 100;

                  return (
                    <tr key={b.id} className="hover:bg-slate-50/80 transition">
                      <td className="py-3.5 px-4">
                        <div className="font-mono font-bold text-slate-900">{b.id}</div>
                        <div className="text-xs font-black text-slate-900 mt-0.5">{b.vehiclePlate}</div>
                        <div className="text-[10px] text-slate-500">{b.vehicleType || 'Sedan'}</div>
                      </td>
                      <td className="py-3.5 px-4">
                        <div className="font-bold text-slate-900">Bay {b.spaceNumber}</div>
                        <div className="text-[11px] text-slate-500">{b.level}</div>
                        <div className="text-[10px] text-slate-400 truncate max-w-[140px]">{b.lotName}</div>
                      </td>
                      <td className="py-3.5 px-4 font-mono text-[11px] text-slate-600">
                        <div>{new Date(b.startTime).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</div>
                        <div className="text-slate-400 text-[10px]">to {new Date(b.endTime).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</div>
                        <div className="text-[10px] text-[#0D6B4E] font-bold mt-0.5">{b.durationHours}h duration</div>
                      </td>
                      <td className="py-3.5 px-4 font-mono font-bold text-slate-900 text-sm">
                        {formatMoney(b.totalAmount)}
                      </td>
                      <td className="py-3.5 px-4 font-mono text-emerald-700 font-bold">
                        -{formatMoney(commVal)}
                        <span className="text-[9px] text-slate-400 font-normal ml-1">({(commRate * 100).toFixed(0)}%)</span>
                      </td>
                      <td className="py-3.5 px-4 font-mono font-bold text-[#0D6B4E] text-sm">
                        {formatMoney(netVal)}
                      </td>
                      <td className="py-3.5 px-4">
                        <span
                          className={`px-2.5 py-1 rounded-full text-[10px] font-bold ${
                            b.status === 'completed'
                              ? 'bg-emerald-50 text-emerald-800 border border-emerald-200'
                              : b.status === 'active'
                              ? 'bg-blue-50 text-blue-800 border border-blue-200'
                              : b.status === 'upcoming'
                              ? 'bg-amber-50 text-amber-800 border border-amber-200'
                              : 'bg-rose-50 text-rose-800 border border-rose-200'
                          }`}
                        >
                          {b.status.toUpperCase()}
                        </span>
                        {b.checkInStatus === 'checked_in' && (
                          <div className="text-[9px] font-bold text-emerald-600 mt-1 flex items-center gap-1">
                            <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                            Checked In
                          </div>
                        )}
                      </td>
                      <td className="py-3.5 px-4 text-right">
                        <div className="flex items-center justify-end gap-1.5">
                          <button
                            onClick={() => setSelectedBooking(b)}
                            className="p-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 transition cursor-pointer"
                            title="Review Booking Details"
                          >
                            <Eye className="w-3.5 h-3.5" />
                          </button>

                          {b.status === 'upcoming' && (
                            <button
                              onClick={() => setActionConfirm({ booking: b, type: 'check_in' })}
                              className="px-2.5 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 font-bold text-[11px] transition cursor-pointer flex items-center gap-1"
                              title="Perform Gate Check-In"
                            >
                              <LogIn className="w-3.5 h-3.5 text-[#0D6B4E]" />
                              <span>Check-In</span>
                            </button>
                          )}

                          {b.status === 'active' && (
                            <button
                              onClick={() => setActionConfirm({ booking: b, type: 'check_out' })}
                              className="px-2.5 py-1.5 rounded-xl bg-[#0D6B4E] hover:bg-[#0A5C43] text-white font-bold text-[11px] shadow-xs transition cursor-pointer flex items-center gap-1"
                              title="Complete and Check-Out"
                            >
                              <LogOut className="w-3.5 h-3.5" />
                              <span>Check-Out</span>
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Confirmation Dialog for Destructive / Financial Actions */}
      {actionConfirm && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl p-6 max-w-sm w-full shadow-2xl border border-slate-200 space-y-4">
            <div className="flex items-center gap-3">
              <div className={`w-10 h-10 rounded-2xl flex items-center justify-center ${
                actionConfirm.type === 'check_in' ? 'bg-emerald-50 text-[#0D6B4E]' : 'bg-blue-50 text-blue-700'
              }`}>
                {actionConfirm.type === 'check_in' ? <LogIn className="w-5 h-5" /> : <LogOut className="w-5 h-5" />}
              </div>
              <div>
                <h3 className="font-extrabold text-sm text-slate-900">
                  {actionConfirm.type === 'check_in' ? 'Confirm Gate Check-In' : 'Confirm Vehicle Check-Out'}
                </h3>
                <p className="text-[11px] text-slate-500">
                  Plate: <span className="font-mono font-bold text-slate-900">{actionConfirm.booking.vehiclePlate}</span>
                </p>
              </div>
            </div>

            <p className="text-xs text-slate-600 leading-relaxed">
              {actionConfirm.type === 'check_in'
                ? `Vehicle ${actionConfirm.booking.vehiclePlate} will be marked as physically present in Bay ${actionConfirm.booking.spaceNumber}. Status will change to ACTIVE.`
                : `Booking ${actionConfirm.booking.id} will be completed and Bay ${actionConfirm.booking.spaceNumber} released. Net operator earnings will be credited to your payout balance.`}
            </p>

            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                onClick={() => setActionConfirm(null)}
                className="px-4 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold cursor-pointer"
              >
                Cancel
              </button>
              <button
                onClick={handleExecuteAction}
                className="px-4 py-2 rounded-xl bg-[#0D6B4E] hover:bg-[#0A5C43] text-white text-xs font-bold shadow-xs cursor-pointer"
              >
                Confirm {actionConfirm.type === 'check_in' ? 'Check-In' : 'Check-Out'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Booking Details Modal */}
      {selectedBooking && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl p-6 max-w-lg w-full shadow-2xl border border-slate-200 space-y-4 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <div>
                <span className="text-[10px] font-mono text-slate-400 uppercase tracking-wider block">Booking Details</span>
                <h3 className="font-black text-lg text-slate-900">{selectedBooking.id}</h3>
              </div>
              <button
                onClick={() => setSelectedBooking(null)}
                className="p-1 rounded-xl text-slate-400 hover:text-slate-600 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="grid grid-cols-2 gap-3 text-xs">
              <div className="bg-slate-50 p-3 rounded-2xl border border-slate-200 space-y-1">
                <span className="text-[10px] text-slate-400 uppercase font-bold">Vehicle</span>
                <div className="font-mono font-bold text-sm text-slate-900">{selectedBooking.vehiclePlate}</div>
                <div className="text-[11px] text-slate-500">{selectedBooking.vehicleType || 'Sedan'}</div>
              </div>

              <div className="bg-slate-50 p-3 rounded-2xl border border-slate-200 space-y-1">
                <span className="text-[10px] text-slate-400 uppercase font-bold">Location & Bay</span>
                <div className="font-bold text-slate-900">Bay {selectedBooking.spaceNumber} ({selectedBooking.level})</div>
                <div className="text-[11px] text-slate-500 truncate">{selectedBooking.lotName}</div>
              </div>
            </div>

            {/* Time Window */}
            <div className="bg-slate-50 p-3.5 rounded-2xl border border-slate-200 text-xs space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-slate-500">Reserved Window:</span>
                <span className="font-bold text-slate-800">
                  {new Date(selectedBooking.startTime).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })} - {new Date(selectedBooking.endTime).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })} ({selectedBooking.durationHours} hrs)
                </span>
              </div>
              {selectedBooking.gateCheckInTime && (
                <div className="flex items-center justify-between text-[11px] text-emerald-700">
                  <span>Gate Check-In Timestamp:</span>
                  <span className="font-mono font-bold">{new Date(selectedBooking.gateCheckInTime).toLocaleTimeString()}</span>
                </div>
              )}
              {selectedBooking.gateCheckOutTime && (
                <div className="flex items-center justify-between text-[11px] text-blue-700">
                  <span>Gate Check-Out Timestamp:</span>
                  <span className="font-mono font-bold">{new Date(selectedBooking.gateCheckOutTime).toLocaleTimeString()}</span>
                </div>
              )}
            </div>

            {/* Financial Ledger Breakdown (Read-Only) */}
            <div className="bg-slate-50 p-4 rounded-2xl border border-slate-200 space-y-2 text-xs">
              <div className="flex items-center justify-between font-bold text-slate-900 border-b border-slate-200/60 pb-2">
                <span>Financial Ledger Entry</span>
                <span className="text-[10px] uppercase px-2 py-0.5 rounded bg-emerald-100 text-emerald-800 font-mono">
                  {selectedBooking.paymentMethod.replace('_', ' ').toUpperCase()}
                </span>
              </div>
              <div className="flex items-center justify-between text-slate-600">
                <span>Gross Parking Fee Paid by Driver:</span>
                <span className="font-mono font-bold text-slate-900">{formatMoney(selectedBooking.totalAmount)}</span>
              </div>
              <div className="flex items-center justify-between text-emerald-700">
                <span>Platform Commission ({((selectedBooking.financials?.commissionRate ?? 0.05) * 100).toFixed(1)}%):</span>
                <span className="font-mono font-bold">-{formatMoney(selectedBooking.financials?.platformCommission ?? Math.round(selectedBooking.totalAmount * 0.05 * 100) / 100)}</span>
              </div>
              <div className="flex items-center justify-between border-t border-slate-200/60 pt-2 text-sm font-black text-[#0D6B4E]">
                <span>Operator Net Payout Amount:</span>
                <span className="font-mono">{formatMoney(selectedBooking.financials?.operatorNet ?? Math.round(selectedBooking.totalAmount * 0.95 * 100) / 100)}</span>
              </div>
            </div>

            {/* Close / Action Footer */}
            <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-100">
              <button
                onClick={() => setSelectedBooking(null)}
                className="px-5 py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold cursor-pointer"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
