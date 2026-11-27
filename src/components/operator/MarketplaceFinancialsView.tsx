import React, { useState, useMemo } from 'react';
import { useParking } from '../../context/ParkingContext';
import {
  DollarSign,
  TrendingUp,
  Percent,
  CheckCircle2,
  Clock,
  ArrowUpRight,
  Send,
  Building,
  CreditCard,
  QrCode,
  AlertCircle,
  FileText,
  Search,
  Filter,
  Info,
  Check,
  X,
  Sparkles
} from 'lucide-react';
import { Booking, OperatorPayoutRecord } from '../../types';

export const MarketplaceFinancialsView: React.FC = () => {
  const {
    bookings,
    lots,
    operatorAccounts,
    currentOperatorId,
    setCurrentOperatorId,
    operatorPayouts,
    requestOperatorPayout,
    operatorPlans,
    promotedListings,
    currency,
    t
  } = useParking();

  // Active operator
  const currentOperator = useMemo(() => {
    return operatorAccounts.find((op) => op.id === currentOperatorId) || operatorAccounts[0];
  }, [operatorAccounts, currentOperatorId]);

  // Bookings associated with this operator's lots
  const operatorBookings = useMemo(() => {
    if (!currentOperator) return [];
    return bookings.filter(
      (b) =>
        b.operatorId === currentOperator.id ||
        currentOperator.assignedLotIds?.includes(b.lotId) ||
        (b.lotId === 'lot-aeon-1' && currentOperator.id === 'op-aeon')
    );
  }, [bookings, currentOperator]);

  // Financial aggregates strictly tracking the 6 separate metrics
  const financials = useMemo(() => {
    const completed = operatorBookings.filter((b) => b.status === 'completed');
    const active = operatorBookings.filter((b) => b.status === 'active' || b.status === 'upcoming');
    const cancelled = operatorBookings.filter((b) => b.status === 'cancelled');

    // 1. Gross parking booking value (completed only)
    const completedGross = completed.reduce((sum, b) => sum + (b.financials?.grossFee ?? b.totalAmount), 0);

    // 2. Platform commission (completed only, respecting subscription_only terms)
    const isSubscriptionOnly = currentOperator?.pricingModel === 'subscription_only';
    const commRate = isSubscriptionOnly ? 0 : (currentOperator?.commissionRate ?? 0.05);
    const completedCommission = isSubscriptionOnly
      ? 0
      : completed.reduce(
          (sum, b) => sum + (b.financials?.platformCommission ?? Math.round(b.totalAmount * commRate * 100) / 100),
          0
        );

    const completedNet = completedGross - completedCommission;

    // 3. Refunds and chargebacks (strictly from cancelled/refunded bookings)
    const totalRefunds = cancelled.reduce((sum, b) => sum + (b.refundAmount || 0), 0);

    // 4. Operator payout balance
    const unpaidBalance = currentOperator?.payoutBalance ?? 0;

    // 5. Operator subscription cost/revenue (from configured plan definitions)
    const plan = operatorPlans.find((p) => p.id === currentOperator?.subscriptionPlan);
    const monthlySubscriptionCost = plan ? plan.monthlyPrice : (currentOperator?.subscriptionPlan === 'pro' ? 24 : currentOperator?.subscriptionPlan === 'basic' ? 8 : 0);

    // 6. Promoted listing cost/revenue for this operator's lots
    const activePromos = promotedListings.filter(
      (p) => p.operatorId === currentOperator?.id && p.status === 'active'
    );
    const promotedListingCost = activePromos.reduce((sum, p) => sum + (p.monthlyFee || 15), 0);

    const settledPayouts = operatorPayouts
      .filter((p) => p.operatorId === currentOperator?.id && p.status === 'completed')
      .reduce((sum, p) => sum + p.amount, 0);

    return {
      completedCount: completed.length,
      activeCount: active.length,
      cancelledCount: cancelled.length,
      completedGross,
      completedCommission,
      completedNet,
      totalRefunds,
      unpaidBalance,
      monthlySubscriptionCost,
      promotedListingCost,
      settledPayouts,
      isSubscriptionOnly,
      commRate
    };
  }, [operatorBookings, currentOperator, operatorPayouts, operatorPlans, promotedListings]);

  // Payout Modal State
  const [isPayoutModalOpen, setIsPayoutModalOpen] = useState(false);
  const [payoutAmount, setPayoutAmount] = useState<string>('');
  const [payoutMethod, setPayoutMethod] = useState<'bakong_khqr' | 'aba_pay' | 'bank_transfer'>('bakong_khqr');
  const [accountRef, setAccountRef] = useState<string>('');
  const [payoutNotes, setPayoutNotes] = useState<string>('');
  const [payoutFeedback, setPayoutFeedback] = useState<{ success: boolean; message: string } | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Filter bookings
  const [statusFilter, setStatusFilter] = useState<'all' | 'completed' | 'active' | 'cancelled'>('all');
  const [searchQuery, setSearchQuery] = useState('');

  const filteredBookings = useMemo(() => {
    return operatorBookings.filter((b) => {
      const matchStatus = statusFilter === 'all' || b.status === statusFilter;
      const matchSearch =
        searchQuery === '' ||
        b.id.toLowerCase().includes(searchQuery.toLowerCase()) ||
        b.vehiclePlate.toLowerCase().includes(searchQuery.toLowerCase()) ||
        b.spaceNumber.toLowerCase().includes(searchQuery.toLowerCase()) ||
        b.lotName.toLowerCase().includes(searchQuery.toLowerCase());
      return matchStatus && matchSearch;
    });
  }, [operatorBookings, statusFilter, searchQuery]);

  const handleOpenPayoutModal = () => {
    setPayoutAmount((currentOperator?.payoutBalance ?? 0).toFixed(2));
    setPayoutMethod(currentOperator?.payoutMethod || 'bakong_khqr');
    setAccountRef(currentOperator?.payoutAccountDetails || '');
    setPayoutFeedback(null);
    setIsPayoutModalOpen(true);
  };

  const handleSubmitPayout = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentOperator) return;

    const amt = parseFloat(payoutAmount);
    if (isNaN(amt) || amt <= 0) {
      setPayoutFeedback({ success: false, message: 'Please enter a valid payout amount greater than $0.' });
      return;
    }
    if (amt > currentOperator.payoutBalance) {
      setPayoutFeedback({
        success: false,
        message: `Amount exceeds unpaid balance of $${currentOperator.payoutBalance.toFixed(2)}.`
      });
      return;
    }
    if (!accountRef.trim()) {
      setPayoutFeedback({ success: false, message: 'Please enter your Bakong ID or bank account details.' });
      return;
    }

    setIsSubmitting(true);
    const res = await requestOperatorPayout({
      operatorId: currentOperator.id,
      amount: amt,
      payoutMethod,
      accountReference: accountRef.trim(),
      notes: payoutNotes
    });
    setIsSubmitting(false);

    if (res.success) {
      setPayoutFeedback({
        success: true,
        message: `Payout request ${res.payout?.id} for $${amt.toFixed(2)} submitted successfully! It is now pending admin disbursement.`
      });
      setTimeout(() => {
        setIsPayoutModalOpen(false);
      }, 2000);
    } else {
      setPayoutFeedback({ success: false, message: res.error || 'Failed to submit payout request.' });
    }
  };

  const formatAmount = (usd: number) => {
    if (currency === 'KHR') {
      return `${(usd * 4000).toLocaleString()} ៛`;
    }
    return `$${usd.toFixed(2)}`;
  };

  return (
    <div className="space-y-6">
      {/* Operator Selector Header (Allows selecting active operator profile) */}
      <div className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <span className="text-[10px] font-black uppercase tracking-wider text-indigo-700 bg-indigo-50 px-2 py-0.5 rounded-md">
              Marketplace Revenue Ledger
            </span>
            <span className="text-[10px] font-bold bg-amber-100 text-amber-800 px-2 py-0.5 rounded-md border border-amber-300">
              DEMO DATA
            </span>
            <span className="text-xs text-slate-500">• Phnom Penh Market</span>
          </div>
          <h2 className="text-xl font-bold text-slate-900 mt-1">
            {currentOperator ? currentOperator.name : 'Operator Financials'}
          </h2>
          <p className="text-xs text-slate-500">
            Contract: <span className="font-semibold text-slate-700">{((currentOperator?.commissionRate ?? 0.05) * 100).toFixed(1)}% Platform Commission</span> on completed bookings.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <label className="text-xs text-slate-500 font-semibold shrink-0">Operator Account:</label>
          <select
            value={currentOperatorId}
            onChange={(e) => setCurrentOperatorId(e.target.value)}
            className="bg-slate-100 text-xs font-bold text-slate-800 px-3 py-2 rounded-xl border border-slate-200 outline-none cursor-pointer"
          >
            {operatorAccounts.map((op) => (
              <option key={op.id} value={op.id}>
                {op.name} ({((op.commissionRate ?? 0.05) * 100).toFixed(1)}%)
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Agreed Contract Terms & Pricing Model Notice */}
      <div className="bg-slate-900 text-white p-5 rounded-2xl shadow-sm border border-slate-800 space-y-3">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 pb-3 border-b border-slate-800">
          <div>
            <div className="text-[10px] font-bold uppercase tracking-wider text-indigo-400">
              Commercial Contract &amp; Pricing Model
            </div>
            <div className="text-sm font-bold text-white mt-0.5 flex items-center gap-2">
              <span>{currentOperator?.name}</span>
              <span className="text-[10px] px-2 py-0.5 rounded-full bg-slate-800 text-slate-300 font-mono">
                Ref: {currentOperator?.agreementRef || 'SPC-AGR-STANDARD'}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <span className="text-xs px-2.5 py-1 rounded-lg font-bold bg-indigo-500/20 text-indigo-300 border border-indigo-500/40 capitalize">
              {currentOperator?.pricingModel.replace(/_/g, ' ')}
            </span>
            <button
              onClick={handleOpenPayoutModal}
              disabled={financials.unpaidBalance <= 0}
              className={`px-3.5 py-1.5 rounded-xl font-bold text-xs flex items-center gap-1.5 transition shrink-0 ${
                financials.unpaidBalance > 0
                  ? 'bg-emerald-500 hover:bg-emerald-600 text-white shadow-md cursor-pointer'
                  : 'bg-slate-800 text-slate-500 cursor-not-allowed'
              }`}
            >
              <Send className="w-3.5 h-3.5" />
              <span>Request Payout ({formatAmount(financials.unpaidBalance)})</span>
            </button>
          </div>
        </div>

        <p className="text-xs text-slate-300 leading-relaxed">
          {currentOperator?.pricingModel === 'commission_plus_subscription' && (
            <>
              <strong className="text-white">Authorized Hybrid Terms: </strong>
              Under signed agreement <span className="font-mono text-indigo-300">{currentOperator.agreementRef}</span>, this operator is contracted for <span className="text-emerald-300 font-bold">{((currentOperator.commissionRate ?? 0.05) * 100).toFixed(1)}% platform commission</span> on eligible completed bookings AND a monthly <span className="text-indigo-300 font-bold">{currentOperator.subscriptionPlan.toUpperCase()} Dashboard (${financials.monthlySubscriptionCost}/mo)</span>. Commission is only earned on completed sessions ($0 on cancelled).
            </>
          )}
          {currentOperator?.pricingModel === 'commission_only' && (
            <>
              <strong className="text-white">Commission Only Agreement: </strong>
              This operator pays <span className="text-emerald-300 font-bold">{((currentOperator.commissionRate ?? 0.05) * 100).toFixed(1)}% platform commission</span> strictly on eligible completed bookings. Dashboard subscription is Free ($0/mo).
            </>
          )}
          {currentOperator?.pricingModel === 'subscription_only' && (
            <>
              <strong className="text-white">Subscription Only Agreement: </strong>
              This operator pays a flat monthly dashboard subscription (${financials.monthlySubscriptionCost}/mo). No booking commission is charged on driver transactions (0.0%).
            </>
          )}
          {currentOperator?.pricingModel === 'custom' && (
            <>
              <strong className="text-white">Custom Agreement: </strong>
              {currentOperator.agreementNotes || 'Bespoke corporate contract.'}
            </>
          )}
        </p>

        {/* Test Data Disclaimer */}
        <div className="bg-slate-950/80 p-2.5 rounded-xl border border-slate-800 text-[11px] text-amber-300/90 flex items-center gap-2">
          <Info className="w-4 h-4 shrink-0 text-amber-400" />
          <span><strong>Sandbox Benchmark Data:</strong> These financial figures and booking tallies are simulated test records for revenue model validation and do not constitute actual fiscal tax receipts.</span>
        </div>
      </div>

      {/* 6 Separate Financial Metric Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {/* Track 1: Gross Parking Booking Value */}
        <div className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-xs flex flex-col justify-between">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wider text-slate-500">Gross Booking Value</span>
            <div className="w-8 h-8 rounded-lg bg-blue-50 text-blue-600 flex items-center justify-center">
              <TrendingUp className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-2">
            <div className="text-2xl font-black font-mono text-slate-900">
              {formatAmount(financials.completedGross)}
            </div>
            <span className="text-[11px] text-slate-500 mt-0.5 block">
              {financials.completedCount} completed sessions (cancelled excluded)
            </span>
          </div>
        </div>

        {/* Track 2: Platform Commission */}
        <div className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-xs flex flex-col justify-between">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wider text-slate-500">
              Platform Commission {financials.isSubscriptionOnly ? '(0%)' : `(${((financials.commRate) * 100).toFixed(1)}%)`}
            </span>
            <div className="w-8 h-8 rounded-lg bg-indigo-50 text-indigo-600 flex items-center justify-center">
              <Percent className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-2">
            <div className="text-2xl font-black font-mono text-indigo-700">
              {formatAmount(financials.completedCommission)}
            </div>
            <span className="text-[11px] text-slate-500 mt-0.5 block">
              {financials.isSubscriptionOnly ? 'Exempt under Subscription-Only terms' : 'Deducted only on completed bookings'}
            </span>
          </div>
        </div>

        {/* Track 3: Refunds and Chargebacks */}
        <div className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-xs flex flex-col justify-between">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wider text-slate-500">Refunds &amp; Chargebacks</span>
            <div className="w-8 h-8 rounded-lg bg-rose-50 text-rose-600 flex items-center justify-center">
              <AlertCircle className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-2">
            <div className="text-2xl font-black font-mono text-rose-700">
              {formatAmount(financials.totalRefunds)}
            </div>
            <span className="text-[11px] text-slate-500 mt-0.5 block">
              From {financials.cancelledCount} cancelled sessions ($0 commission)
            </span>
          </div>
        </div>

        {/* Track 4: Operator Payout Balance */}
        <div className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-xs flex flex-col justify-between">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wider text-slate-500">Operator Payout Balance</span>
            <div className="w-8 h-8 rounded-lg bg-emerald-50 text-emerald-600 flex items-center justify-center">
              <DollarSign className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-2">
            <div className="text-2xl font-black font-mono text-emerald-600">
              {formatAmount(financials.unpaidBalance)}
            </div>
            <span className="text-[11px] text-slate-500 mt-0.5 block">
              Available for Bakong KHQR / ABA payout
            </span>
          </div>
        </div>

        {/* Track 5: Operator Subscription Revenue */}
        <div className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-xs flex flex-col justify-between">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wider text-slate-500">Operator Plan Fee</span>
            <div className="w-8 h-8 rounded-lg bg-purple-50 text-purple-600 flex items-center justify-center">
              <CreditCard className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-2">
            <div className="text-2xl font-black font-mono text-purple-700">
              {formatAmount(financials.monthlySubscriptionCost)}
              <span className="text-xs text-slate-400 font-normal">/mo</span>
            </div>
            <span className="text-[11px] text-slate-500 mt-0.5 block capitalize">
              {currentOperator?.subscriptionPlan} Tier Dashboard
            </span>
          </div>
        </div>

        {/* Track 6: Promoted-Listing Revenue */}
        <div className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-xs flex flex-col justify-between">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wider text-slate-500">Promoted Listings</span>
            <div className="w-8 h-8 rounded-lg bg-amber-50 text-amber-600 flex items-center justify-center">
              <Sparkles className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-2">
            <div className="text-2xl font-black font-mono text-amber-700">
              {formatAmount(financials.promotedListingCost)}
              <span className="text-xs text-slate-400 font-normal">/mo</span>
            </div>
            <span className="text-[11px] text-slate-500 mt-0.5 block">
              Featured placement on driver search
            </span>
          </div>
        </div>
      </div>

      {/* Bookings & Commission Ledger Table */}
      <div className="bg-white rounded-2xl border border-slate-200/80 shadow-xs overflow-hidden">
        <div className="p-4 sm:p-5 border-b border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h3 className="text-sm sm:text-base font-bold text-slate-900">
              Completed Bookings &amp; Commission Ledger
            </h3>
            <p className="text-xs text-slate-500">
              Detailed breakdown of gross fees, platform deductions, and net operator payout per session.
            </p>
          </div>

          {/* Filters & Search */}
          <div className="flex flex-wrap items-center gap-2">
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                placeholder="Search plate, ID, bay..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-8 pr-3 py-1.5 text-xs bg-slate-50 rounded-xl border border-slate-200 outline-none w-44"
              />
            </div>

            <div className="flex items-center bg-slate-100 rounded-xl p-0.5 text-xs font-semibold">
              <button
                onClick={() => setStatusFilter('all')}
                className={`px-2.5 py-1 rounded-lg transition cursor-pointer ${
                  statusFilter === 'all' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600'
                }`}
              >
                All ({operatorBookings.length})
              </button>
              <button
                onClick={() => setStatusFilter('completed')}
                className={`px-2.5 py-1 rounded-lg transition cursor-pointer ${
                  statusFilter === 'completed' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600'
                }`}
              >
                Completed
              </button>
              <button
                onClick={() => setStatusFilter('active')}
                className={`px-2.5 py-1 rounded-lg transition cursor-pointer ${
                  statusFilter === 'active' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600'
                }`}
              >
                Active
              </button>
              <button
                onClick={() => setStatusFilter('cancelled')}
                className={`px-2.5 py-1 rounded-lg transition cursor-pointer ${
                  statusFilter === 'cancelled' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600'
                }`}
              >
                Cancelled ($0 Fee)
              </button>
            </div>
          </div>
        </div>

        {/* Table */}
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 text-[11px] font-bold uppercase tracking-wider text-slate-500 border-b border-slate-200">
              <tr>
                <th className="py-3 px-4">Booking Ref</th>
                <th className="py-3 px-4">Facility &amp; Bay</th>
                <th className="py-3 px-4">Vehicle Plate</th>
                <th className="py-3 px-4 text-right">Gross Parking Fee</th>
                <th className="py-3 px-4 text-center">Comm. Rate</th>
                <th className="py-3 px-4 text-right">Platform Cut</th>
                <th className="py-3 px-4 text-right font-black text-slate-900">Operator Net</th>
                <th className="py-3 px-4 text-center">Commission Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredBookings.length === 0 ? (
                <tr>
                  <td colSpan={8} className="py-8 text-center text-xs text-slate-400">
                    No bookings found matching current filter.
                  </td>
                </tr>
              ) : (
                filteredBookings.map((b) => {
                  const gross = b.financials?.grossFee ?? b.totalAmount;
                  const rate = b.financials?.commissionRate ?? (currentOperator?.commissionRate ?? 0.05);
                  const isEarned = b.status === 'completed';
                  const comm = isEarned
                    ? (b.financials?.platformCommission ?? Math.round(gross * rate * 100) / 100)
                    : 0;
                  const net = isEarned ? gross - comm : 0;

                  return (
                    <tr key={b.id} className="hover:bg-slate-50/80 transition">
                      <td className="py-3 px-4 font-mono font-bold text-indigo-700">
                        {b.id}
                        <div className="text-[10px] text-slate-400 font-sans">
                          {new Date(b.createdAt).toLocaleDateString([], { month: 'short', day: 'numeric' })}
                        </div>
                      </td>
                      <td className="py-3 px-4 font-medium text-slate-800">
                        <div className="font-semibold text-slate-900 truncate max-w-[150px]">{b.lotName}</div>
                        <div className="text-[10px] text-slate-500 font-mono">Bay {b.spaceNumber} • {b.level}</div>
                      </td>
                      <td className="py-3 px-4 font-mono font-semibold text-slate-700">
                        {b.vehiclePlate}
                      </td>
                      <td className="py-3 px-4 text-right font-mono font-bold text-slate-900">
                        ${gross.toFixed(2)}
                      </td>
                      <td className="py-3 px-4 text-center font-mono text-slate-500">
                        {(rate * 100).toFixed(1)}%
                      </td>
                      <td className="py-3 px-4 text-right font-mono font-medium text-indigo-700">
                        {isEarned ? `-$${comm.toFixed(2)}` : '$0.00'}
                      </td>
                      <td className="py-3 px-4 text-right font-mono font-black text-emerald-700">
                        {isEarned ? `$${net.toFixed(2)}` : '$0.00'}
                      </td>
                      <td className="py-3 px-4 text-center">
                        {b.status === 'completed' && (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
                            <Check className="w-2.5 h-2.5" /> Earned
                          </span>
                        )}
                        {b.status === 'active' && (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-50 text-amber-700 border border-amber-200">
                            <Clock className="w-2.5 h-2.5" /> In-Progress
                          </span>
                        )}
                        {b.status === 'upcoming' && (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-blue-50 text-blue-700 border border-blue-200">
                            Upcoming
                          </span>
                        )}
                        {b.status === 'cancelled' && (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-rose-50 text-rose-700 border border-rose-200" title="Cancelled sessions generate $0 platform commission">
                            $0 (Refunded)
                          </span>
                        )}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Payout History Ledger */}
      <div className="bg-white rounded-2xl border border-slate-200/80 shadow-xs p-5 space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h3 className="text-sm sm:text-base font-bold text-slate-900">
              Disbursement &amp; Payout History
            </h3>
            <p className="text-xs text-slate-500">
              Audit trail of payments disbursed to {currentOperator?.name} via Bakong KHQR / ABA Pay.
            </p>
          </div>
          <button
            onClick={handleOpenPayoutModal}
            className="text-xs font-bold text-indigo-700 hover:text-indigo-900 flex items-center gap-1 cursor-pointer"
          >
            <span>+ Request New Payout</span>
          </button>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 text-[11px] font-bold uppercase tracking-wider text-slate-500 border-b border-slate-200">
              <tr>
                <th className="py-2.5 px-3">Payout ID</th>
                <th className="py-2.5 px-3">Requested Date</th>
                <th className="py-2.5 px-3">Method &amp; Account</th>
                <th className="py-2.5 px-3 text-right">Amount</th>
                <th className="py-2.5 px-3">Transaction Reference</th>
                <th className="py-2.5 px-3 text-center">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {operatorPayouts
                .filter((p) => p.operatorId === currentOperator?.id)
                .map((p) => (
                  <tr key={p.id} className="hover:bg-slate-50/70">
                    <td className="py-3 px-3 font-mono font-bold text-slate-900">{p.id}</td>
                    <td className="py-3 px-3 text-slate-600">
                      {new Date(p.requestedAt).toLocaleDateString([], { month: 'short', day: 'numeric', year: 'numeric' })}
                    </td>
                    <td className="py-3 px-3">
                      <span className="font-semibold text-slate-800 uppercase text-[10px] bg-slate-100 px-1.5 py-0.5 rounded mr-1">
                        {p.payoutMethod.replace('_', ' ')}
                      </span>
                      <span className="font-mono text-slate-600">{p.accountReference}</span>
                    </td>
                    <td className="py-3 px-3 text-right font-mono font-black text-emerald-700">
                      ${p.amount.toFixed(2)}
                    </td>
                    <td className="py-3 px-3 font-mono text-[11px] text-slate-500">
                      {p.transactionRef || 'Pending Settlement'}
                    </td>
                    <td className="py-3 px-3 text-center">
                      {p.status === 'completed' && (
                        <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
                          Completed
                        </span>
                      )}
                      {p.status === 'pending' && (
                        <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-50 text-amber-700 border border-amber-200">
                          Pending Review
                        </span>
                      )}
                      {p.status === 'rejected' && (
                        <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-rose-50 text-rose-700 border border-rose-200">
                          Rejected
                        </span>
                      )}
                    </td>
                  </tr>
                ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Request Payout Modal */}
      {isPayoutModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-md w-full p-6 shadow-2xl border border-slate-200 animate-in fade-in zoom-in-95">
            <div className="flex items-center justify-between pb-4 border-b border-slate-100">
              <div>
                <h3 className="text-base font-bold text-slate-900">Request Operator Payout</h3>
                <p className="text-xs text-slate-500">
                  Disburse your net earnings to your Cambodian bank account.
                </p>
              </div>
              <button
                onClick={() => setIsPayoutModalOpen(false)}
                className="w-8 h-8 rounded-full bg-slate-100 hover:bg-slate-200 flex items-center justify-center text-slate-500 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSubmitPayout} className="space-y-4 pt-4">
              {payoutFeedback && (
                <div
                  className={`p-3 rounded-xl text-xs font-medium flex items-center gap-2 ${
                    payoutFeedback.success
                      ? 'bg-emerald-50 text-emerald-800 border border-emerald-200'
                      : 'bg-rose-50 text-rose-800 border border-rose-200'
                  }`}
                >
                  {payoutFeedback.success ? <Check className="w-4 h-4 shrink-0" /> : <AlertCircle className="w-4 h-4 shrink-0" />}
                  <span>{payoutFeedback.message}</span>
                </div>
              )}

              {/* Amount */}
              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="text-xs font-bold text-slate-700">Payout Amount (USD)</label>
                  <span className="text-[11px] text-slate-500">
                    Max: <span className="font-bold text-emerald-700">${(currentOperator?.payoutBalance ?? 0).toFixed(2)}</span>
                  </span>
                </div>
                <div className="relative">
                  <span className="absolute left-3 top-1/2 -translate-y-1/2 font-bold text-slate-400">$</span>
                  <input
                    type="number"
                    step="0.01"
                    min="1"
                    max={currentOperator?.payoutBalance ?? 0}
                    value={payoutAmount}
                    onChange={(e) => setPayoutAmount(e.target.value)}
                    className="w-full pl-8 pr-4 py-2.5 rounded-xl border border-slate-200 bg-slate-50 text-sm font-bold font-mono outline-none focus:border-indigo-600 focus:bg-white"
                    required
                  />
                </div>
              </div>

              {/* Payment Method */}
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1.5">Disbursement Method</label>
                <div className="grid grid-cols-3 gap-2">
                  <button
                    type="button"
                    onClick={() => setPayoutMethod('bakong_khqr')}
                    className={`p-2.5 rounded-xl border text-xs font-bold flex flex-col items-center gap-1 cursor-pointer transition ${
                      payoutMethod === 'bakong_khqr'
                        ? 'border-indigo-600 bg-indigo-50 text-indigo-700'
                        : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
                    }`}
                  >
                    <QrCode className="w-4 h-4 text-rose-600" />
                    <span>Bakong KHQR</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setPayoutMethod('aba_pay')}
                    className={`p-2.5 rounded-xl border text-xs font-bold flex flex-col items-center gap-1 cursor-pointer transition ${
                      payoutMethod === 'aba_pay'
                        ? 'border-indigo-600 bg-indigo-50 text-indigo-700'
                        : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
                    }`}
                  >
                    <CreditCard className="w-4 h-4 text-sky-600" />
                    <span>ABA Bank</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setPayoutMethod('bank_transfer')}
                    className={`p-2.5 rounded-xl border text-xs font-bold flex flex-col items-center gap-1 cursor-pointer transition ${
                      payoutMethod === 'bank_transfer'
                        ? 'border-indigo-600 bg-indigo-50 text-indigo-700'
                        : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
                    }`}
                  >
                    <Building className="w-4 h-4 text-emerald-600" />
                    <span>Bank Wire</span>
                  </button>
                </div>
              </div>

              {/* Account Reference */}
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  {payoutMethod === 'bakong_khqr' ? 'Bakong Account ID / Phone' : 'Account Number & Account Name'}
                </label>
                <input
                  type="text"
                  placeholder={payoutMethod === 'bakong_khqr' ? 'e.g. aeon_mall@aclb or +855 12 888 888' : 'e.g. 001 889 231 (AEON MALL KH)'}
                  value={accountRef}
                  onChange={(e) => setAccountRef(e.target.value)}
                  className="w-full px-3 py-2.5 rounded-xl border border-slate-200 bg-slate-50 text-xs font-mono outline-none focus:border-indigo-600 focus:bg-white"
                  required
                />
              </div>

              {/* Notes */}
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Reference Notes (Optional)</label>
                <input
                  type="text"
                  placeholder="e.g. Weekly parking payout cycle"
                  value={payoutNotes}
                  onChange={(e) => setPayoutNotes(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-slate-50 text-xs outline-none focus:border-indigo-600 focus:bg-white"
                />
              </div>

              {/* Submit Buttons */}
              <div className="pt-2 flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setIsPayoutModalOpen(false)}
                  className="px-4 py-2.5 rounded-xl border border-slate-200 text-xs font-bold text-slate-600 hover:bg-slate-50 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="px-5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold shadow-md cursor-pointer disabled:opacity-50"
                >
                  {isSubmitting ? 'Submitting...' : 'Confirm Payout Request'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
