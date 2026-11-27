import React, { useState, useMemo } from 'react';
import { useParking } from '../../context/ParkingContext';
import {
  Building2,
  DollarSign,
  TrendingUp,
  Users,
  ShieldCheck,
  CheckCircle,
  XCircle,
  Clock,
  Sparkles,
  Sliders,
  CreditCard,
  FileSpreadsheet,
  Download,
  Search,
  Filter,
  AlertTriangle,
  Radio,
  Eye,
  RefreshCw,
  ArrowUpRight,
  ExternalLink,
  ChevronDown,
  Layers,
  MapPin,
  Car,
  Receipt,
  Plus,
  Trash2,
  Activity,
  History,
  ShieldAlert,
  HelpCircle,
  Lock,
  Send,
  MessageSquare,
  LogOut
} from 'lucide-react';
import {
  OperatorAccount,
  OperatorPlanType,
  ParkingLot,
  Booking,
  PromotedListing,
  PlatformExpense
} from '../../types';
import { AICameraStudio } from '../ai/AICameraStudio';
import { AdminDriversManager } from './AdminDriversManager';
import { AdminDisputesManager } from './AdminDisputesManager';
import { AdminDiagnosticsView } from './AdminDiagnosticsView';
import { AdminAuditHistoryView } from './AdminAuditHistoryView';

export const AdminDashboard: React.FC = () => {
  const {
    lots,
    updateLot,
    bookings,
    operatorAccounts,
    updateOperatorCommissionRate,
    updateOperatorPlan,
    updateOperatorPlanPricing,
    operatorPlans,
    promotedListings,
    toggleLotPromotion,
    operatorPayouts,
    approveOperatorPayout,
    rejectOperatorPayout,
    platformCommissionRate,
    setPlatformCommissionRate,
    approveOperatorAccount,
    suspendOperatorAccount,
    reactivateOperatorAccount,
    updateOperatorAgreement,
    approvePromotedListing,
    rejectPromotedListing,
    promotedListingDefaultPrice,
    setPromotedListingDefaultPrice,
    platformExpenses,
    addPlatformExpense,
    deletePlatformExpense,
    currency,
    setRole
  } = useParking();

  const [activeTab, setActiveTab] = useState<
    'overview' | 'operators' | 'drivers' | 'listings' | 'bookings' | 'disputes' | 'payouts' | 'promotions' | 'plans' | 'ledger' | 'diagnostics' | 'audit' | 'ai'
  >('overview');

  // Search & Filter States
  const [operatorSearch, setOperatorSearch] = useState('');
  const [listingSearch, setListingSearch] = useState('');
  const [bookingFilterStatus, setBookingFilterStatus] = useState<string>('all');
  const [bookingFilterOperator, setBookingFilterOperator] = useState<string>('all');
  const [bookingSearch, setBookingSearch] = useState('');
  const [excludeDemoData, setExcludeDemoData] = useState<boolean>(false);

  // Payout action modal
  const [selectedPayoutId, setSelectedPayoutId] = useState<string | null>(null);
  const [payoutModalAction, setPayoutModalAction] = useState<'approve' | 'reject'>('approve');
  const [payoutTxRef, setPayoutTxRef] = useState<string>('');
  const [rejectReason, setRejectReason] = useState<string>('');
  const [isProcessingPayout, setIsProcessingPayout] = useState(false);
  const [payoutFeedback, setPayoutFeedback] = useState<string | null>(null);

  // Agreement Configuration Modal State
  const [editingOperator, setEditingOperator] = useState<OperatorAccount | null>(null);
  const [editCommissionRate, setEditCommissionRate] = useState<number>(0.05);
  const [editPricingModel, setEditPricingModel] = useState<OperatorAccount['pricingModel']>('commission_only');
  const [editAgreementRef, setEditAgreementRef] = useState<string>('');
  const [editAgreementNotes, setEditAgreementNotes] = useState<string>('');

  // Record Expense Modal State
  const [isExpenseModalOpen, setIsExpenseModalOpen] = useState(false);
  const [expenseCategory, setExpenseCategory] = useState<PlatformExpense['category']>('cloud_infra');
  const [expenseDesc, setExpenseDesc] = useState('');
  const [expenseAmount, setExpenseAmount] = useState<string>('');
  const [expenseVendor, setExpenseVendor] = useState('');
  const [expenseReceiptRef, setExpenseReceiptRef] = useState('');

  // Filtered dataset considering demo toggle
  const effectiveBookings = useMemo(() => {
    if (excludeDemoData) {
      // In production mode, exclude simulated test transactions
      return bookings.filter((b) => !b.id.includes('DEMO') && b.paymentStatus !== 'failed');
    }
    return bookings;
  }, [bookings, excludeDemoData]);

  const effectiveOperators = useMemo(() => {
    if (excludeDemoData) {
      return operatorAccounts.filter((op) => !op.isTestData);
    }
    return operatorAccounts;
  }, [operatorAccounts, excludeDemoData]);

  // Authoritative Financial Calculations
  const metrics = useMemo(() => {
    // 1. Bookings breakdown
    const completedBookings = effectiveBookings.filter((b) => b.status === 'completed');
    const activeBookings = effectiveBookings.filter((b) => b.status === 'active' || b.status === 'upcoming');
    const cancelledBookings = effectiveBookings.filter((b) => b.status === 'cancelled');

    // 1. Gross completed parking fee
    const grossCompletedValue = completedBookings.reduce(
      (sum, b) => sum + (b.financials?.grossFee ?? b.totalAmount),
      0
    );

    // 2. Platform booking commission earned (strictly earned on completed bookings)
    const commissionEarned = completedBookings.reduce((sum, b) => {
      if (b.financials?.platformCommission !== undefined) {
        return sum + b.financials.platformCommission;
      }
      const rate = b.financials?.commissionRate ?? platformCommissionRate;
      return sum + Math.round(b.totalAmount * rate * 100) / 100;
    }, 0);

    // Operator payouts due from completed bookings
    const operatorNetPayable = grossCompletedValue - commissionEarned;

    // 3. Operator subscriptions revenue (active paid operator SaaS plans)
    const operatorSubscriptionRevenue = effectiveOperators.reduce((sum, op) => {
      if (op.subscriptionStatus === 'active') {
        const plan = operatorPlans.find((p) => p.id === op.subscriptionPlan);
        return sum + (plan ? plan.monthlyPrice : 0);
      }
      return sum;
    }, 0);

    // 4. Promoted listings revenue
    const activePromotions = promotedListings.filter((p) => p.status === 'active' && (!excludeDemoData || !p.isTestData));
    const promotedListingRevenue = activePromotions.reduce((sum, p) => sum + (p.monthlyFee || 15), 0);

    // 5. Total refunds and chargebacks issued to drivers
    const totalRefunds = cancelledBookings.reduce((sum, b) => sum + (b.refundAmount || 0), 0);

    // 6. Outstanding unpaid operator payouts
    const totalOutstandingPayouts = effectiveOperators.reduce((sum, op) => sum + op.payoutBalance, 0);

    // Total gross platform revenue
    const totalPlatformRevenue = commissionEarned + operatorSubscriptionRevenue + promotedListingRevenue;

    // 7. Operating expenses
    const filteredExpenses = excludeDemoData ? platformExpenses.filter((e) => !e.isTestData) : platformExpenses;
    const totalOperatingExpenses = filteredExpenses.reduce((sum, e) => sum + e.amount, 0);

    // 8. Net platform profit = Total Platform Revenue - Operating Expenses
    const netPlatformProfit = totalPlatformRevenue - totalOperatingExpenses;
    const hasSufficientExpenseData = filteredExpenses.length > 0;

    return {
      totalBookings: effectiveBookings.length,
      completedCount: completedBookings.length,
      activeCount: activeBookings.length,
      cancelledCount: cancelledBookings.length,
      grossCompletedValue,
      commissionEarned,
      operatorNetPayable,
      operatorSubscriptionRevenue,
      promotedListingRevenue,
      totalPlatformRevenue,
      totalRefunds,
      totalOutstandingPayouts,
      totalOperatingExpenses,
      netPlatformProfit,
      hasSufficientExpenseData,
      totalOperators: effectiveOperators.length,
      verifiedLots: lots.filter((l) => l.verificationStatus !== 'pending' && l.verificationStatus !== 'suspended').length,
      pendingLots: lots.filter((l) => l.verificationStatus === 'pending').length
    };
  }, [effectiveBookings, effectiveOperators, operatorPlans, promotedListings, lots, platformCommissionRate, platformExpenses, excludeDemoData]);

  const formatMoney = (usd: number) => {
    if (currency === 'KHR') {
      return `${Math.round(usd * 4000).toLocaleString()} ៛`;
    }
    return `$${usd.toFixed(2)}`;
  };

  const handleApprovePayoutConfirm = () => {
    if (!selectedPayoutId) return;
    setIsProcessingPayout(true);
    setTimeout(() => {
      approveOperatorPayout(selectedPayoutId, payoutTxRef || `ABA-TX-${Date.now().toString().slice(-6)}`);
      setIsProcessingPayout(false);
      setPayoutFeedback(`Payout ${selectedPayoutId} disbursed successfully.`);
      setSelectedPayoutId(null);
      setPayoutTxRef('');
      setTimeout(() => setPayoutFeedback(null), 4000);
    }, 400);
  };

  const handleRejectPayoutConfirm = () => {
    if (!selectedPayoutId) return;
    setIsProcessingPayout(true);
    setTimeout(() => {
      rejectOperatorPayout(selectedPayoutId, rejectReason || 'Administrative compliance review requires verification.');
      setIsProcessingPayout(false);
      setPayoutFeedback(`Payout ${selectedPayoutId} rejected and returned to operator balance.`);
      setSelectedPayoutId(null);
      setRejectReason('');
      setTimeout(() => setPayoutFeedback(null), 4000);
    }, 400);
  };

  const handleAddExpenseSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const amt = parseFloat(expenseAmount);
    if (!amt || isNaN(amt)) return;

    const labels: Record<PlatformExpense['category'], string> = {
      cloud_infra: 'Cloud Infrastructure',
      maps_api: 'Google Maps Platform',
      sms_telecom: 'SMS & Telegram Gateway',
      gateway_fees: 'Payment Acquiring Fees',
      operations: 'Operational Support'
    };

    addPlatformExpense({
      category: expenseCategory,
      categoryLabel: labels[expenseCategory],
      description: expenseDesc || `${labels[expenseCategory]} operational cost`,
      amount: amt,
      currency: 'USD',
      date: new Date().toISOString().slice(0, 10),
      vendor: expenseVendor || 'Platform Operations',
      receiptRef: expenseReceiptRef || `REC-${Date.now().toString().slice(-5)}`,
      isTestData: false
    });

    setIsExpenseModalOpen(false);
    setExpenseDesc('');
    setExpenseAmount('');
    setExpenseVendor('');
    setExpenseReceiptRef('');
  };

  // CSV Export for Financial Audit
  const handleExportAuditCSV = () => {
    const headers = [
      'Record Type',
      'Identifier',
      'Party / Vendor',
      'Gross Amount ($)',
      'Earned Commission ($)',
      'Refunds ($)',
      'Net Operator ($)',
      'Timestamp',
      'Status'
    ];

    const bookingRows = effectiveBookings.map((b) => [
      'Booking',
      b.id,
      `"${b.vehiclePlate} (${b.lotName})"`,
      (b.financials?.grossFee ?? b.totalAmount).toFixed(2),
      (b.status === 'completed' ? (b.financials?.platformCommission ?? 0) : 0).toFixed(2),
      (b.refundAmount || 0).toFixed(2),
      (b.status === 'completed' ? (b.financials?.operatorNet ?? 0) : 0).toFixed(2),
      b.createdAt,
      b.status
    ]);

    const expenseRows = platformExpenses.map((exp) => [
      'Operating Expense',
      exp.id,
      `"${exp.vendor} (${exp.categoryLabel})"`,
      `-${exp.amount.toFixed(2)}`,
      '0.00',
      '0.00',
      '0.00',
      exp.date,
      'Settled Expense'
    ]);

    const csvContent = [headers.join(','), ...bookingRows.map((r) => r.join(',')), ...expenseRows.map((r) => r.join(','))].join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `financial_audit_ledger_${new Date().toISOString().slice(0, 10)}.csv`;
    link.click();
  };

  return (
    <div className="flex h-[calc(100vh-4rem)] bg-slate-50 overflow-hidden font-sans">
      {/* Admin Sidebar */}
      <aside className="w-64 bg-slate-900 text-slate-300 flex flex-col justify-between shrink-0 border-r border-slate-800 hidden md:flex">
        <div className="p-4 space-y-5 overflow-y-auto max-h-[calc(100vh-7rem)]">
          {/* Header Title */}
          <div className="px-1">
            <div className="flex items-center gap-2 text-emerald-400 font-bold text-xs uppercase tracking-wider mb-1">
              <ShieldCheck className="w-4 h-4 text-[#0D6B4E]" />
              <span>Administration HQ</span>
            </div>
            <h2 className="text-sm font-black text-white">Smart Parking Phnom Penh</h2>
            <span className="text-[10px] text-slate-400">Authoritative Platform Controller</span>
          </div>

          {/* Navigation Links Grouped */}
          <nav className="space-y-4 text-xs font-semibold">
            {/* Section: Overview */}
            <div className="space-y-1">
              <button
                onClick={() => setActiveTab('overview')}
                className={`w-full flex items-center gap-3 px-3 py-2 rounded-xl transition cursor-pointer ${
                  activeTab === 'overview' ? 'bg-[#0D6B4E] text-white shadow-xs' : 'hover:bg-slate-800 text-slate-300'
                }`}
              >
                <TrendingUp className="w-4 h-4" />
                <span>Marketplace Overview</span>
              </button>

              <button
                onClick={() => setActiveTab('ledger')}
                className={`w-full flex items-center gap-3 px-3 py-2 rounded-xl transition cursor-pointer ${
                  activeTab === 'ledger' ? 'bg-[#0D6B4E] text-white shadow-xs' : 'hover:bg-slate-800 text-slate-300'
                }`}
              >
                <FileSpreadsheet className="w-4 h-4 text-emerald-400" />
                <span>Financial Ledger &amp; Expenses</span>
              </button>
            </div>

            {/* Section: Users & Operators */}
            <div>
              <div className="px-3 pb-1 text-[10px] uppercase font-bold text-slate-500 tracking-wider">
                User &amp; Operator Directory
              </div>
              <div className="space-y-0.5">
                <button
                  onClick={() => setActiveTab('operators')}
                  className={`w-full flex items-center justify-between px-3 py-2 rounded-xl transition cursor-pointer ${
                    activeTab === 'operators' ? 'bg-[#0D6B4E] text-white shadow-xs' : 'hover:bg-slate-800 text-slate-300'
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <Users className="w-4 h-4" />
                    <span>Operator Accounts</span>
                  </div>
                  <span className="text-[10px] font-mono px-1.5 py-0.2 rounded bg-slate-800 text-slate-300">
                    {effectiveOperators.length}
                  </span>
                </button>

                <button
                  onClick={() => setActiveTab('drivers')}
                  className={`w-full flex items-center gap-3 px-3 py-2 rounded-xl transition cursor-pointer ${
                    activeTab === 'drivers' ? 'bg-[#0D6B4E] text-white shadow-xs' : 'hover:bg-slate-800 text-slate-300'
                  }`}
                >
                  <Car className="w-4 h-4" />
                  <span>Registered Drivers</span>
                </button>
              </div>
            </div>

            {/* Section: Parking & Bookings */}
            <div>
              <div className="px-3 pb-1 text-[10px] uppercase font-bold text-slate-500 tracking-wider">
                Facilities &amp; Bookings
              </div>
              <div className="space-y-0.5">
                <button
                  onClick={() => setActiveTab('listings')}
                  className={`w-full flex items-center justify-between px-3 py-2 rounded-xl transition cursor-pointer ${
                    activeTab === 'listings' ? 'bg-[#0D6B4E] text-white shadow-xs' : 'hover:bg-slate-800 text-slate-300'
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <Building2 className="w-4 h-4" />
                    <span>Facility Listings</span>
                  </div>
                  {metrics.pendingLots > 0 && (
                    <span className="text-[10px] font-bold px-1.5 py-0.2 rounded bg-amber-400 text-slate-950 font-mono">
                      {metrics.pendingLots} Pending
                    </span>
                  )}
                </button>

                <button
                  onClick={() => setActiveTab('bookings')}
                  className={`w-full flex items-center justify-between px-3 py-2 rounded-xl transition cursor-pointer ${
                    activeTab === 'bookings' ? 'bg-[#0D6B4E] text-white shadow-xs' : 'hover:bg-slate-800 text-slate-300'
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <Clock className="w-4 h-4" />
                    <span>Live Bookings Monitor</span>
                  </div>
                  <span className="text-[10px] font-mono px-1.5 py-0.2 rounded bg-slate-800 text-slate-300">
                    {effectiveBookings.length}
                  </span>
                </button>

                <button
                  onClick={() => setActiveTab('disputes')}
                  className={`w-full flex items-center gap-3 px-3 py-2 rounded-xl transition cursor-pointer ${
                    activeTab === 'disputes' ? 'bg-[#0D6B4E] text-white shadow-xs' : 'hover:bg-slate-800 text-slate-300'
                  }`}
                >
                  <ShieldAlert className="w-4 h-4 text-amber-400" />
                  <span>Disputes &amp; Refunds</span>
                </button>
              </div>
            </div>

            {/* Section: Money & Subscriptions */}
            <div>
              <div className="px-3 pb-1 text-[10px] uppercase font-bold text-slate-500 tracking-wider">
                Monetization &amp; Payouts
              </div>
              <div className="space-y-0.5">
                <button
                  onClick={() => setActiveTab('payouts')}
                  className={`w-full flex items-center justify-between px-3 py-2 rounded-xl transition cursor-pointer ${
                    activeTab === 'payouts' ? 'bg-[#0D6B4E] text-white shadow-xs' : 'hover:bg-slate-800 text-slate-300'
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <DollarSign className="w-4 h-4" />
                    <span>Operator Payouts</span>
                  </div>
                  {operatorPayouts.filter((p) => p.status === 'pending').length > 0 && (
                    <span className="text-[10px] font-bold px-1.5 py-0.2 rounded bg-rose-500 text-white animate-pulse">
                      {operatorPayouts.filter((p) => p.status === 'pending').length}
                    </span>
                  )}
                </button>

                <button
                  onClick={() => setActiveTab('promotions')}
                  className={`w-full flex items-center gap-3 px-3 py-2 rounded-xl transition cursor-pointer ${
                    activeTab === 'promotions' ? 'bg-[#0D6B4E] text-white shadow-xs' : 'hover:bg-slate-800 text-slate-300'
                  }`}
                >
                  <Sparkles className="w-4 h-4 text-amber-400" />
                  <span>Promoted Listings</span>
                </button>

                <button
                  onClick={() => setActiveTab('plans')}
                  className={`w-full flex items-center gap-3 px-3 py-2 rounded-xl transition cursor-pointer ${
                    activeTab === 'plans' ? 'bg-[#0D6B4E] text-white shadow-xs' : 'hover:bg-slate-800 text-slate-300'
                  }`}
                >
                  <CreditCard className="w-4 h-4" />
                  <span>Subscription Tiers</span>
                </button>
              </div>
            </div>

            {/* Section: System Governance */}
            <div>
              <div className="px-3 pb-1 text-[10px] uppercase font-bold text-slate-500 tracking-wider">
                Operations &amp; Security
              </div>
              <div className="space-y-0.5">
                <button
                  onClick={() => setActiveTab('diagnostics')}
                  className={`w-full flex items-center gap-3 px-3 py-2 rounded-xl transition cursor-pointer ${
                    activeTab === 'diagnostics' ? 'bg-[#0D6B4E] text-white shadow-xs' : 'hover:bg-slate-800 text-slate-300'
                  }`}
                >
                  <Activity className="w-4 h-4 text-sky-400" />
                  <span>Gateways &amp; Integration</span>
                </button>

                <button
                  onClick={() => setActiveTab('audit')}
                  className={`w-full flex items-center gap-3 px-3 py-2 rounded-xl transition cursor-pointer ${
                    activeTab === 'audit' ? 'bg-[#0D6B4E] text-white shadow-xs' : 'hover:bg-slate-800 text-slate-300'
                  }`}
                >
                  <History className="w-4 h-4" />
                  <span>Administrative Audit</span>
                </button>

                <button
                  onClick={() => setActiveTab('ai')}
                  className={`w-full flex items-center justify-between px-3 py-2 rounded-xl transition cursor-pointer ${
                    activeTab === 'ai' ? 'bg-[#0D6B4E] text-white shadow-xs' : 'hover:bg-slate-800 text-slate-300'
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <Radio className="w-4 h-4 text-emerald-400" />
                    <span>AI Camera Calibration</span>
                  </div>
                  <span className="text-[9px] font-mono px-1 rounded bg-slate-800 text-emerald-400">RTSP</span>
                </button>
              </div>
            </div>
          </nav>
        </div>

        {/* Global Commission Setting Quick Control */}
        <div className="p-4 border-t border-slate-800 bg-slate-950/60">
          <div className="text-[11px] font-bold text-slate-400 mb-1 flex items-center justify-between">
            <span>Default Platform Rate</span>
            <span className="text-emerald-400 font-mono font-bold">{(platformCommissionRate * 100).toFixed(0)}%</span>
          </div>
          <input
            type="range"
            min="0.01"
            max="0.15"
            step="0.01"
            value={platformCommissionRate}
            onChange={(e) => setPlatformCommissionRate(parseFloat(e.target.value))}
            className="w-full accent-[#0D6B4E] cursor-pointer"
          />
          <p className="text-[10px] text-slate-500 mt-1">Managed exclusively by platform administration.</p>
          <button
            type="button"
            onClick={() => {
              window.dispatchEvent(new CustomEvent('spc-user-logout'));
            }}
            className="mt-3 w-full py-2 px-3 bg-slate-900 hover:bg-rose-950/40 text-slate-400 hover:text-rose-400 border border-slate-800 hover:border-rose-900/50 rounded-xl text-xs font-bold transition flex items-center justify-center gap-2 cursor-pointer"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span>Sign Out Admin</span>
          </button>
        </div>
      </aside>

      {/* Main Content Area */}
      <main className="flex-1 overflow-y-auto p-4 sm:p-6 lg:p-8 space-y-6">
        {payoutFeedback && (
          <div className="p-4 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-semibold flex items-center gap-2.5">
            <CheckCircle className="w-4 h-4 text-emerald-600 shrink-0" />
            <span>{payoutFeedback}</span>
          </div>
        )}

        {/* Top Control Bar with Demo Data Filter */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white p-4 sm:p-5 rounded-3xl border border-slate-200 shadow-xs">
          <div>
            <div className="flex items-center gap-2">
              <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-emerald-50 text-[#0D6B4E] border border-emerald-200">
                Marketplace Operating Console
              </span>
              <span className="text-xs text-slate-500">Phnom Penh Interbank Settlement Hub</span>
            </div>
            <h1 className="text-xl sm:text-2xl font-black text-slate-900 mt-1">
              {activeTab === 'overview' && 'Marketplace Performance & Authoritative Metrics'}
              {activeTab === 'operators' && 'Parking Operator Accounts & Commercial Contracts'}
              {activeTab === 'drivers' && 'Driver Accounts & Parking Utilization'}
              {activeTab === 'listings' && 'Parking Facility Verification & Compliance'}
              {activeTab === 'bookings' && 'Real-Time Driver Bookings & Gate Sessions'}
              {activeTab === 'disputes' && 'Dispute Resolution & Arbitrated Refunds'}
              {activeTab === 'payouts' && 'Operator Net Payout Disbursements'}
              {activeTab === 'promotions' && 'Promoted Facility Placement Management'}
              {activeTab === 'plans' && 'Subscription Plans & SaaS Pricing Rules'}
              {activeTab === 'ledger' && 'Authoritative Financial Ledger & Operating Costs'}
              {activeTab === 'diagnostics' && 'Payment Gateways & Telemetry Health'}
              {activeTab === 'audit' && 'Security & Administration Audit Trail'}
              {activeTab === 'ai' && 'AI Computer Vision Camera Calibration'}
            </h1>
          </div>

          <div className="flex items-center gap-3 flex-wrap">
            {/* Demo Data Isolation Toggle */}
            <label className="flex items-center gap-2 text-xs font-bold text-slate-700 bg-slate-100 hover:bg-slate-200/80 px-3 py-2 rounded-xl border border-slate-200 cursor-pointer transition">
              <input
                type="checkbox"
                checked={excludeDemoData}
                onChange={(e) => setExcludeDemoData(e.target.checked)}
                className="rounded accent-[#0D6B4E]"
              />
              <span>Exclude Demo Records</span>
            </label>

            <button
              onClick={handleExportAuditCSV}
              className="flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#0D6B4E] hover:bg-[#0A5C43] text-white text-xs font-bold shadow-xs transition cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Export Audit CSV</span>
            </button>
          </div>
        </div>

        {/* TAB 1: OVERVIEW & 8 AUTHORITATIVE FINANCIAL METRICS */}
        {activeTab === 'overview' && (
          <div className="space-y-6">
            {/* 8 Authoritative Financial Metric Cards */}
            <div>
              <div className="flex items-center justify-between mb-3">
                <h3 className="font-extrabold text-sm text-slate-900">
                  Authoritative Backend Financial Records
                </h3>
                <span className="text-[11px] text-slate-500 font-medium">
                  {excludeDemoData ? 'Live verified transactions only' : 'Including simulated test records'}
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                {/* 1. Gross completed parking value */}
                <div className="bg-white p-5 rounded-3xl border border-slate-200 shadow-xs space-y-1">
                  <div className="flex items-center justify-between text-xs font-bold text-slate-500 uppercase tracking-wider">
                    <span>Gross Parking Value</span>
                    <TrendingUp className="w-4 h-4 text-blue-600" />
                  </div>
                  <div className="text-2xl font-black font-mono text-slate-900 mt-1">
                    {formatMoney(metrics.grossCompletedValue)}
                  </div>
                  <p className="text-[11px] text-slate-500">
                    From {metrics.completedCount} completed sessions (cancelled excluded)
                  </p>
                </div>

                {/* 2. Earned platform commission */}
                <div className="bg-white p-5 rounded-3xl border border-slate-200 shadow-xs space-y-1">
                  <div className="flex items-center justify-between text-xs font-bold text-slate-500 uppercase tracking-wider">
                    <span>Earned Commission</span>
                    <DollarSign className="w-4 h-4 text-[#0D6B4E]" />
                  </div>
                  <div className="text-2xl font-black font-mono text-[#0D6B4E] mt-1">
                    +{formatMoney(metrics.commissionEarned)}
                  </div>
                  <p className="text-[11px] text-emerald-700 font-semibold">
                    Earned strictly upon session completion
                  </p>
                </div>

                {/* 3. Operator subscription revenue */}
                <div className="bg-white p-5 rounded-3xl border border-slate-200 shadow-xs space-y-1">
                  <div className="flex items-center justify-between text-xs font-bold text-slate-500 uppercase tracking-wider">
                    <span>Operator SaaS Revenue</span>
                    <CreditCard className="w-4 h-4 text-indigo-600" />
                  </div>
                  <div className="text-2xl font-black font-mono text-indigo-700 mt-1">
                    +{formatMoney(metrics.operatorSubscriptionRevenue)}
                  </div>
                  <p className="text-[11px] text-slate-500">
                    From active Pro ($24) &amp; Basic ($8) tiers
                  </p>
                </div>

                {/* 4. Promoted listing revenue */}
                <div className="bg-white p-5 rounded-3xl border border-slate-200 shadow-xs space-y-1">
                  <div className="flex items-center justify-between text-xs font-bold text-slate-500 uppercase tracking-wider">
                    <span>Promoted Listings</span>
                    <Sparkles className="w-4 h-4 text-amber-500" />
                  </div>
                  <div className="text-2xl font-black font-mono text-amber-700 mt-1">
                    +{formatMoney(metrics.promotedListingRevenue)}
                  </div>
                  <p className="text-[11px] text-slate-500">
                    Monthly placement sponsorships
                  </p>
                </div>

                {/* 5. Refunds & chargebacks */}
                <div className="bg-white p-5 rounded-3xl border border-slate-200 shadow-xs space-y-1">
                  <div className="flex items-center justify-between text-xs font-bold text-slate-500 uppercase tracking-wider">
                    <span>Refunds &amp; Cancellations</span>
                    <AlertTriangle className="w-4 h-4 text-rose-600" />
                  </div>
                  <div className="text-2xl font-black font-mono text-rose-600 mt-1">
                    -{formatMoney(metrics.totalRefunds)}
                  </div>
                  <p className="text-[11px] text-rose-700">
                    {metrics.cancelledCount} refunded / cancelled driver sessions
                  </p>
                </div>

                {/* 6. Outstanding operator payouts */}
                <div className="bg-white p-5 rounded-3xl border border-slate-200 shadow-xs space-y-1">
                  <div className="flex items-center justify-between text-xs font-bold text-slate-500 uppercase tracking-wider">
                    <span>Owed Operator Payouts</span>
                    <Clock className="w-4 h-4 text-amber-600" />
                  </div>
                  <div className="text-2xl font-black font-mono text-amber-600 mt-1">
                    {formatMoney(metrics.totalOutstandingPayouts)}
                  </div>
                  <p className="text-[11px] text-slate-500">
                    Net balances pending withdrawal
                  </p>
                </div>

                {/* 7. Recorded Operating Expenses */}
                <div className="bg-white p-5 rounded-3xl border border-slate-200 shadow-xs space-y-1">
                  <div className="flex items-center justify-between text-xs font-bold text-slate-500 uppercase tracking-wider">
                    <span>Operating Expenses</span>
                    <Receipt className="w-4 h-4 text-slate-600" />
                  </div>
                  <div className="text-2xl font-black font-mono text-slate-800 mt-1">
                    -{formatMoney(metrics.totalOperatingExpenses)}
                  </div>
                  <p className="text-[11px] text-slate-500">
                    Cloud servers, Maps API, SMS gateway
                  </p>
                </div>

                {/* 8. Net platform profit */}
                <div className="bg-emerald-900 text-white p-5 rounded-3xl shadow-sm space-y-1 border border-emerald-800">
                  <div className="flex items-center justify-between text-xs font-bold text-emerald-300 uppercase tracking-wider">
                    <span>Net Platform Profit</span>
                    <ShieldCheck className="w-4 h-4 text-emerald-300" />
                  </div>
                  <div className="text-2xl font-black font-mono text-emerald-100 mt-1">
                    {formatMoney(metrics.netPlatformProfit)}
                  </div>
                  <p className="text-[11px] text-emerald-200/80">
                    Gross Platform Revenue minus Operating Expenses
                  </p>
                </div>
              </div>
            </div>

            {/* Quick Actions & Operational Pipeline */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              {/* Card 1: Facility Approvals */}
              <div className="bg-white p-6 rounded-3xl border border-slate-200 shadow-xs space-y-3">
                <div className="flex items-center justify-between">
                  <span className="font-extrabold text-sm text-slate-900">Facility Approvals</span>
                  <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-100 text-amber-800">
                    {metrics.pendingLots} Pending
                  </span>
                </div>
                <p className="text-xs text-slate-500 leading-relaxed">
                  Operators have submitted municipal permits and floor plans. Review before approving driver bookings.
                </p>
                <button
                  onClick={() => setActiveTab('listings')}
                  className="w-full py-2.5 px-4 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 font-bold text-xs transition cursor-pointer"
                >
                  Inspect Facility Queue →
                </button>
              </div>

              {/* Card 2: Payout Disbursements */}
              <div className="bg-white p-6 rounded-3xl border border-slate-200 shadow-xs space-y-3">
                <div className="flex items-center justify-between">
                  <span className="font-extrabold text-sm text-slate-900">Disbursements Queue</span>
                  <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-rose-100 text-rose-800">
                    {operatorPayouts.filter((p) => p.status === 'pending').length} Pending
                  </span>
                </div>
                <p className="text-xs text-slate-500 leading-relaxed">
                  Review Bakong KHQR and ABA PayWay operator settlement requests. Verify booking completion before signing.
                </p>
                <button
                  onClick={() => setActiveTab('payouts')}
                  className="w-full py-2.5 px-4 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 font-bold text-xs transition cursor-pointer"
                >
                  Review Payout Requests →
                </button>
              </div>

              {/* Card 3: Dispute Arbitrations */}
              <div className="bg-white p-6 rounded-3xl border border-slate-200 shadow-xs space-y-3">
                <div className="flex items-center justify-between">
                  <span className="font-extrabold text-sm text-slate-900">Dispute Handling</span>
                  <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-indigo-100 text-indigo-800">
                    Active Cases
                  </span>
                </div>
                <p className="text-xs text-slate-500 leading-relaxed">
                  Arbitrate driver complaints regarding barrier timeouts or blocked spaces. Issue full or partial refunds.
                </p>
                <button
                  onClick={() => setActiveTab('disputes')}
                  className="w-full py-2.5 px-4 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 font-bold text-xs transition cursor-pointer"
                >
                  Manage Disputes &amp; Refunds →
                </button>
              </div>
            </div>
          </div>
        )}

        {/* TAB 2: OPERATOR ACCOUNTS & AGREEMENTS */}
        {activeTab === 'operators' && (
          <div className="bg-white rounded-3xl p-6 border border-slate-200 shadow-xs space-y-5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h3 className="text-base font-extrabold text-slate-900">Parking Operator Accounts</h3>
                <p className="text-xs text-slate-500">
                  Manage commercial contracts, customize commission rates, review payout balances, and enforce suspension.
                </p>
              </div>

              <div className="relative">
                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
                <input
                  type="text"
                  placeholder="Search operators..."
                  value={operatorSearch}
                  onChange={(e) => setOperatorSearch(e.target.value)}
                  className="pl-9 pr-4 py-1.5 rounded-xl border border-slate-200 text-xs text-slate-800 outline-none w-56 focus:border-[#0D6B4E]"
                />
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs border-collapse">
                <thead>
                  <tr className="border-b border-slate-200 text-slate-400 font-bold uppercase text-[10px]">
                    <th className="py-3 px-3">Company &amp; Contact</th>
                    <th className="py-3 px-3">Pricing Model</th>
                    <th className="py-3 px-3">Commission Rate</th>
                    <th className="py-3 px-3">SaaS Tier</th>
                    <th className="py-3 px-3">Payout Balance</th>
                    <th className="py-3 px-3">Status</th>
                    <th className="py-3 px-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {effectiveOperators
                    .filter(
                      (op) =>
                        op.name.toLowerCase().includes(operatorSearch.toLowerCase()) ||
                        op.company.toLowerCase().includes(operatorSearch.toLowerCase())
                    )
                    .map((op) => (
                      <tr key={op.id} className="hover:bg-slate-50/80 transition">
                        <td className="py-3.5 px-3">
                          <div className="font-extrabold text-slate-900">{op.name}</div>
                          <div className="text-[11px] text-slate-500">{op.company}</div>
                          <div className="text-[10px] text-slate-400 font-mono mt-0.5">Ref: {op.agreementRef || 'Standard'}</div>
                        </td>
                        <td className="py-3.5 px-3">
                          <span className="capitalize font-medium text-slate-700">
                            {op.pricingModel.replace(/_/g, ' ')}
                          </span>
                        </td>
                        <td className="py-3.5 px-3 font-mono font-bold text-slate-900">
                          {((op.commissionRate ?? 0.05) * 100).toFixed(1)}%
                        </td>
                        <td className="py-3.5 px-3">
                          <span className="uppercase text-[10px] font-bold px-2 py-0.5 rounded bg-slate-100 text-slate-700">
                            {op.subscriptionPlan}
                          </span>
                        </td>
                        <td className="py-3.5 px-3 font-mono font-bold text-[#0D6B4E]">
                          {formatMoney(op.payoutBalance)}
                        </td>
                        <td className="py-3.5 px-3">
                          <span
                            className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                              op.status === 'verified'
                                ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                                : op.status === 'suspended'
                                ? 'bg-rose-50 text-rose-700 border border-rose-200'
                                : 'bg-amber-50 text-amber-700 border border-amber-200'
                            }`}
                          >
                            {op.status}
                          </span>
                        </td>
                        <td className="py-3.5 px-3 text-right">
                          <div className="flex items-center justify-end gap-1.5">
                            <button
                              onClick={() => {
                                setEditingOperator(op);
                                setEditCommissionRate(op.commissionRate ?? 0.05);
                                setEditPricingModel(op.pricingModel || 'commission_only');
                                setEditAgreementRef(op.agreementRef || '');
                                setEditAgreementNotes(op.agreementNotes || '');
                              }}
                              className="px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-800 font-bold text-[11px] transition cursor-pointer"
                            >
                              Edit Terms
                            </button>
                            {op.status === 'pending' && (
                              <button
                                onClick={() => approveOperatorAccount(op.id)}
                                className="px-2.5 py-1 rounded-lg bg-[#0D6B4E] hover:bg-[#0A5C43] text-white font-bold text-[11px] transition cursor-pointer"
                              >
                                Approve
                              </button>
                            )}
                            {op.status === 'verified' && (
                              <button
                                onClick={() => suspendOperatorAccount(op.id)}
                                className="px-2.5 py-1 rounded-lg bg-rose-50 hover:bg-rose-100 text-rose-700 font-bold text-[11px] transition cursor-pointer"
                              >
                                Suspend
                              </button>
                            )}
                            {op.status === 'suspended' && (
                              <button
                                onClick={() => reactivateOperatorAccount(op.id)}
                                className="px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-900 text-white font-bold text-[11px] transition cursor-pointer"
                              >
                                Reactivate
                              </button>
                            )}
                          </div>
                        </td>
                      </tr>
                    ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* TAB 3: REGISTERED DRIVERS */}
        {activeTab === 'drivers' && <AdminDriversManager />}

        {/* TAB 4: FACILITY LISTINGS */}
        {activeTab === 'listings' && (
          <div className="bg-white rounded-3xl p-6 border border-slate-200 shadow-xs space-y-5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h3 className="text-base font-extrabold text-slate-900">Parking Facility Verification Center</h3>
                <p className="text-xs text-slate-500">
                  Verify, approve, or suspend parking facilities submitted by operators in Phnom Penh.
                </p>
              </div>

              <div className="relative">
                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
                <input
                  type="text"
                  placeholder="Search facilities..."
                  value={listingSearch}
                  onChange={(e) => setListingSearch(e.target.value)}
                  className="pl-9 pr-4 py-1.5 rounded-xl border border-slate-200 text-xs text-slate-800 outline-none w-56 focus:border-[#0D6B4E]"
                />
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs border-collapse">
                <thead>
                  <tr className="border-b border-slate-200 text-slate-400 font-bold uppercase text-[10px]">
                    <th className="py-3 px-3">Facility Name</th>
                    <th className="py-3 px-3">District</th>
                    <th className="py-3 px-3">Capacity</th>
                    <th className="py-3 px-3">Hourly Rate</th>
                    <th className="py-3 px-3">Verification</th>
                    <th className="py-3 px-3">Promoted</th>
                    <th className="py-3 px-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {lots
                    .filter((l) => l.name.toLowerCase().includes(listingSearch.toLowerCase()) || l.district.toLowerCase().includes(listingSearch.toLowerCase()))
                    .map((lot) => {
                      const isPending = lot.verificationStatus === 'pending';
                      const isSuspended = lot.verificationStatus === 'suspended';

                      return (
                        <tr key={lot.id} className="hover:bg-slate-50/80 transition">
                          <td className="py-3 px-3">
                            <div className="flex items-center gap-2.5">
                              <img
                                src={lot.imageUrl}
                                alt={lot.name}
                                className="w-10 h-10 rounded-xl object-cover shrink-0 border border-slate-200"
                              />
                              <div>
                                <div className="font-extrabold text-slate-900">{lot.name}</div>
                                <div className="text-[11px] text-slate-500 truncate max-w-[200px]">{lot.address}</div>
                              </div>
                            </div>
                          </td>
                          <td className="py-3 px-3 font-medium text-slate-700">{lot.district}</td>
                          <td className="py-3 px-3">
                            <span className="font-bold text-slate-900 tabular-nums">{lot.availableSpaces}</span>
                            <span className="text-slate-400"> / {lot.totalSpaces} bays</span>
                          </td>
                          <td className="py-3 px-3 font-mono font-bold text-slate-900">
                            {formatMoney(lot.hourlyRate)}/hr
                          </td>
                          <td className="py-3 px-3">
                            <span
                              className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                                isPending
                                  ? 'bg-amber-50 text-amber-800 border border-amber-300'
                                  : isSuspended
                                  ? 'bg-rose-50 text-rose-800 border border-rose-300'
                                  : 'bg-emerald-50 text-emerald-800 border border-emerald-300'
                              }`}
                            >
                              {lot.verificationStatus || 'verified'}
                            </span>
                          </td>
                          <td className="py-3 px-3">
                            {lot.isPromoted ? (
                              <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-50 text-amber-900 flex items-center gap-1 w-fit border border-amber-200">
                                <Sparkles className="w-3 h-3 text-amber-600" />
                                Featured
                              </span>
                            ) : (
                              <span className="text-[11px] text-slate-400">Standard</span>
                            )}
                          </td>
                          <td className="py-3 px-3 text-right">
                            <div className="flex items-center justify-end gap-1.5">
                              {isPending && (
                                <button
                                  onClick={() => updateLot(lot.id, { verificationStatus: 'verified' })}
                                  className="px-2.5 py-1 rounded-lg bg-[#0D6B4E] hover:bg-[#0A5C43] text-white font-bold text-[11px] transition cursor-pointer"
                                >
                                  Approve
                                </button>
                              )}
                              {!isSuspended && !isPending && (
                                <button
                                  onClick={() => updateLot(lot.id, { verificationStatus: 'suspended' })}
                                  className="px-2.5 py-1 rounded-lg bg-rose-50 hover:bg-rose-100 text-rose-700 font-bold text-[11px] transition cursor-pointer"
                                >
                                  Suspend
                                </button>
                              )}
                              {isSuspended && (
                                <button
                                  onClick={() => updateLot(lot.id, { verificationStatus: 'verified' })}
                                  className="px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-900 text-white font-bold text-[11px] transition cursor-pointer"
                                >
                                  Reactivate
                                </button>
                              )}
                              <button
                                onClick={() => toggleLotPromotion(lot.id)}
                                className={`px-2 py-1 rounded-lg font-bold text-[10px] transition cursor-pointer ${
                                  lot.isPromoted
                                    ? 'bg-amber-50 text-amber-800 border border-amber-200'
                                    : 'bg-slate-100 hover:bg-slate-200 text-slate-700'
                                }`}
                              >
                                {lot.isPromoted ? 'Unpromote' : '+ Promote'}
                              </button>
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* TAB 5: LIVE BOOKINGS MONITOR */}
        {activeTab === 'bookings' && (
          <div className="bg-white rounded-3xl p-6 border border-slate-200 shadow-xs space-y-5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h3 className="text-base font-extrabold text-slate-900">
                  Live Platform Bookings ({effectiveBookings.length})
                </h3>
                <p className="text-xs text-slate-500">
                  Global feed of all active, upcoming, completed, and cancelled parking reservations.
                </p>
              </div>

              <div className="flex items-center gap-2 flex-wrap">
                <div className="relative">
                  <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-2.5" />
                  <input
                    type="text"
                    placeholder="Search plate or ID..."
                    value={bookingSearch}
                    onChange={(e) => setBookingSearch(e.target.value)}
                    className="pl-8 pr-3 py-1.5 text-xs rounded-xl border border-slate-200 outline-none w-48"
                  />
                </div>

                <select
                  value={bookingFilterStatus}
                  onChange={(e) => setBookingFilterStatus(e.target.value)}
                  className="text-xs px-3 py-1.5 rounded-xl border border-slate-200 bg-slate-50 text-slate-700 outline-none font-medium"
                >
                  <option value="all">All Statuses</option>
                  <option value="active">Active</option>
                  <option value="upcoming">Upcoming</option>
                  <option value="completed">Completed</option>
                  <option value="cancelled">Cancelled</option>
                </select>
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs border-collapse">
                <thead>
                  <tr className="border-b border-slate-200 text-slate-400 font-bold uppercase text-[10px]">
                    <th className="py-3 px-3">Ref ID</th>
                    <th className="py-3 px-3">Facility</th>
                    <th className="py-3 px-3">Vehicle</th>
                    <th className="py-3 px-3">Window</th>
                    <th className="py-3 px-3 font-mono">Gross Paid</th>
                    <th className="py-3 px-3 font-mono">Platform Comm.</th>
                    <th className="py-3 px-3 font-mono">Net Operator</th>
                    <th className="py-3 px-3">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {effectiveBookings
                    .filter((b) => (bookingFilterStatus === 'all' ? true : b.status === bookingFilterStatus))
                    .filter((b) => {
                      if (!bookingSearch) return true;
                      const q = bookingSearch.toLowerCase();
                      return b.id.toLowerCase().includes(q) || b.vehiclePlate.toLowerCase().includes(q);
                    })
                    .map((b) => {
                      const comm = b.financials?.platformCommission ?? Math.round(b.totalAmount * 0.05 * 100) / 100;
                      const net = b.financials?.operatorNet ?? Math.round(b.totalAmount * 0.95 * 100) / 100;

                      return (
                        <tr key={b.id} className="hover:bg-slate-50/80 transition">
                          <td className="py-3 px-3 font-mono font-bold text-slate-900">{b.id}</td>
                          <td className="py-3 px-3">
                            <div className="font-bold text-slate-900">{b.lotName}</div>
                            <div className="text-[10px] text-slate-400">Bay {b.spaceNumber} ({b.level})</div>
                          </td>
                          <td className="py-3 px-3">
                            <div className="font-mono font-bold text-slate-900">{b.vehiclePlate}</div>
                            <div className="text-[10px] text-slate-500">{b.vehicleType || 'Sedan'}</div>
                          </td>
                          <td className="py-3 px-3 font-mono text-[11px] text-slate-600">
                            {new Date(b.startTime).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })} - {new Date(b.endTime).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                          </td>
                          <td className="py-3 px-3 font-mono font-bold text-slate-900">{formatMoney(b.totalAmount)}</td>
                          <td className="py-3 px-3 font-mono text-[#0D6B4E] font-bold">+{formatMoney(comm)}</td>
                          <td className="py-3 px-3 font-mono text-slate-800 font-bold">{formatMoney(net)}</td>
                          <td className="py-3 px-3">
                            <span
                              className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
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
                          </td>
                        </tr>
                      );
                    })}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* TAB 6: DISPUTES & REFUND MANAGEMENT */}
        {activeTab === 'disputes' && <AdminDisputesManager />}

        {/* TAB 7: OPERATOR PAYOUT SETTLEMENTS */}
        {activeTab === 'payouts' && (
          <div className="bg-white rounded-3xl p-6 border border-slate-200 shadow-xs space-y-5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h3 className="text-base font-extrabold text-slate-900">Operator Payout Disbursements</h3>
                <p className="text-xs text-slate-500">
                  Review and settle pending net earnings withdrawal requests to Bakong KHQR and ABA Bank accounts.
                </p>
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs border-collapse">
                <thead>
                  <tr className="border-b border-slate-200 text-slate-400 font-bold uppercase text-[10px]">
                    <th className="py-3 px-3">Payout Ref</th>
                    <th className="py-3 px-3">Operator Name</th>
                    <th className="py-3 px-3">Requested Amount</th>
                    <th className="py-3 px-3">Method &amp; Account</th>
                    <th className="py-3 px-3">Requested Date</th>
                    <th className="py-3 px-3">Status</th>
                    <th className="py-3 px-3 text-right">Settlement Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {operatorPayouts.map((p) => {
                    const isPending = p.status === 'pending';

                    return (
                      <tr key={p.id} className="hover:bg-slate-50/80 transition">
                        <td className="py-3.5 px-3 font-mono font-bold text-slate-900">{p.id}</td>
                        <td className="py-3.5 px-3 font-bold text-slate-900">{p.operatorName}</td>
                        <td className="py-3.5 px-3 font-mono font-black text-sm text-[#0D6B4E]">
                          {formatMoney(p.amount)}
                        </td>
                        <td className="py-3.5 px-3">
                          <div className="font-semibold text-slate-800 uppercase text-[11px]">
                            {p.payoutMethod.replace('_', ' ')}
                          </div>
                          <div className="text-[10px] font-mono text-slate-500">{p.accountReference}</div>
                        </td>
                        <td className="py-3.5 px-3 text-slate-600 font-mono text-[11px]">
                          {new Date(p.requestedAt).toLocaleDateString()}
                        </td>
                        <td className="py-3.5 px-3">
                          <span
                            className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                              p.status === 'completed'
                                ? 'bg-emerald-50 text-emerald-800 border border-emerald-200'
                                : p.status === 'pending'
                                ? 'bg-amber-50 text-amber-800 border border-amber-200'
                                : 'bg-rose-50 text-rose-800 border border-rose-200'
                            }`}
                          >
                            {p.status.toUpperCase()}
                          </span>
                        </td>
                        <td className="py-3.5 px-3 text-right">
                          {isPending ? (
                            <div className="flex items-center justify-end gap-1.5">
                              <button
                                onClick={() => {
                                  setSelectedPayoutId(p.id);
                                  setPayoutModalAction('approve');
                                }}
                                className="px-3 py-1 rounded-xl bg-[#0D6B4E] hover:bg-[#0A5C43] text-white font-bold text-[11px] shadow-xs cursor-pointer transition"
                              >
                                Approve Payout
                              </button>
                              <button
                                onClick={() => {
                                  setSelectedPayoutId(p.id);
                                  setPayoutModalAction('reject');
                                }}
                                className="px-3 py-1 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-700 font-bold text-[11px] cursor-pointer transition"
                              >
                                Reject
                              </button>
                            </div>
                          ) : (
                            <span className="text-[11px] text-slate-400 font-mono">
                              {p.transactionRef || 'Settled'}
                            </span>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* TAB 8: PROMOTED LISTINGS */}
        {activeTab === 'promotions' && (
          <div className="bg-white rounded-3xl p-6 border border-slate-200 shadow-xs space-y-5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h3 className="text-base font-extrabold text-slate-900">Promoted Listings Configuration</h3>
                <p className="text-xs text-slate-500">
                  Review featured facility applications and set default monthly promotion fees.
                </p>
              </div>

              <div className="flex items-center gap-2">
                <span className="text-xs font-semibold text-slate-600">Default Monthly Fee:</span>
                <input
                  type="number"
                  min="5"
                  max="50"
                  value={promotedListingDefaultPrice}
                  onChange={(e) => setPromotedListingDefaultPrice(parseFloat(e.target.value) || 15)}
                  className="w-20 p-1.5 text-xs font-bold rounded-xl border border-slate-200 font-mono"
                />
                <span className="text-xs font-bold text-slate-700">USD/mo</span>
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs border-collapse">
                <thead>
                  <tr className="border-b border-slate-200 text-slate-400 font-bold uppercase text-[10px]">
                    <th className="py-3 px-3">Listing Name</th>
                    <th className="py-3 px-3">Operator</th>
                    <th className="py-3 px-3">Monthly Sponsorship</th>
                    <th className="py-3 px-3">Window</th>
                    <th className="py-3 px-3">Status</th>
                    <th className="py-3 px-3 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {promotedListings.map((p) => (
                    <tr key={p.id} className="hover:bg-slate-50/80 transition">
                      <td className="py-3.5 px-3 font-bold text-slate-900">{p.lotName}</td>
                      <td className="py-3.5 px-3 text-slate-600">{p.operatorName}</td>
                      <td className="py-3.5 px-3 font-mono font-bold text-[#0D6B4E]">{formatMoney(p.monthlyFee)}/mo</td>
                      <td className="py-3.5 px-3 font-mono text-[11px] text-slate-500">
                        {p.startDate.slice(0, 10)} to {p.endDate.slice(0, 10)}
                      </td>
                      <td className="py-3.5 px-3">
                        <span
                          className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                            p.status === 'active'
                              ? 'bg-emerald-50 text-emerald-800 border border-emerald-200'
                              : p.status === 'pending_approval'
                              ? 'bg-amber-50 text-amber-800 border border-amber-200'
                              : 'bg-rose-50 text-rose-800 border border-rose-200'
                          }`}
                        >
                          {p.status}
                        </span>
                      </td>
                      <td className="py-3.5 px-3 text-right">
                        {p.status === 'pending_approval' && (
                          <button
                            onClick={() => approvePromotedListing(p.id)}
                            className="px-2.5 py-1 rounded-lg bg-[#0D6B4E] hover:bg-[#0A5C43] text-white font-bold text-[11px] transition cursor-pointer"
                          >
                            Approve
                          </button>
                        )}
                        {p.status === 'active' && (
                          <button
                            onClick={() => rejectPromotedListing(p.id, 'Admin revoked')}
                            className="px-2.5 py-1 rounded-lg bg-rose-50 hover:bg-rose-100 text-rose-700 font-bold text-[11px] transition cursor-pointer"
                          >
                            Deactivate
                          </button>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* TAB 9: SUBSCRIPTION PLANS PRICING */}
        {activeTab === 'plans' && (
          <div className="bg-white rounded-3xl p-6 border border-slate-200 shadow-xs space-y-6">
            <div>
              <h3 className="text-base font-extrabold text-slate-900">Operator Subscription Plans Configuration</h3>
              <p className="text-xs text-slate-500">
                Configure monthly pricing and privileges for operator tiers. Free plan allows initial zero-friction onboarding.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {operatorPlans.map((plan) => (
                <div key={plan.id} className="p-5 rounded-3xl border border-slate-200 bg-slate-50 flex flex-col justify-between space-y-4">
                  <div className="space-y-3">
                    <div className="flex items-center justify-between">
                      <span className="font-extrabold text-sm uppercase tracking-wider text-slate-500">{plan.id}</span>
                      <span className="text-xs font-bold px-2 py-0.5 rounded-md bg-slate-200 text-slate-700">
                        {plan.id === 'free' ? 'Initial Onboarding' : 'Paid SaaS Tier'}
                      </span>
                    </div>

                    <h4 className="text-lg font-black text-slate-900">{plan.name}</h4>
                    <p className="text-xs text-slate-500 leading-relaxed">{plan.description}</p>

                    <div className="flex items-baseline gap-1 font-mono pt-2">
                      <span className="text-2xl font-black text-slate-900">${plan.monthlyPrice}</span>
                      <span className="text-xs text-slate-500 font-normal">/ month</span>
                    </div>

                    <div className="space-y-1 pt-3 border-t border-slate-200">
                      <span className="text-[10px] uppercase font-bold text-slate-400">Included Capabilities:</span>
                      <ul className="text-xs text-slate-600 space-y-1 list-disc pl-4">
                        {plan.features.slice(0, 5).map((f, i) => (
                          <li key={i}>{f}</li>
                        ))}
                      </ul>
                    </div>
                  </div>

                  <div className="pt-4 border-t border-slate-200">
                    <label className="block text-[11px] font-bold text-slate-600 mb-1">Update Monthly Price ($ USD):</label>
                    <div className="flex items-center gap-2">
                      <input
                        type="number"
                        min="0"
                        max="100"
                        value={plan.monthlyPrice}
                        onChange={(e) => updateOperatorPlanPricing(plan.id, parseFloat(e.target.value) || 0)}
                        className="w-24 p-1.5 rounded-xl border border-slate-300 font-mono text-xs font-bold text-slate-900 bg-white"
                      />
                      <span className="text-xs text-slate-400">USD/mo</span>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* TAB 10: FINANCIAL LEDGER & OPERATING EXPENSES */}
        {activeTab === 'ledger' && (
          <div className="space-y-6">
            {/* Operating Expenses Section */}
            <div className="bg-white rounded-3xl p-6 border border-slate-200 shadow-xs space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-slate-100">
                <div>
                  <h3 className="text-base font-extrabold text-slate-900">Platform Operating Expenses</h3>
                  <p className="text-xs text-slate-500">
                    Recorded operational infrastructure costs required for authoritative net profit calculation.
                  </p>
                </div>

                <div className="flex items-center gap-2">
                  <div className="text-xs font-bold text-slate-700 bg-slate-100 px-3 py-1.5 rounded-xl border border-slate-200 font-mono">
                    Total: {formatMoney(metrics.totalOperatingExpenses)}
                  </div>
                  <button
                    onClick={() => setIsExpenseModalOpen(true)}
                    className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#0D6B4E] hover:bg-[#0A5C43] text-white text-xs font-bold shadow-xs transition cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Record Expense</span>
                  </button>
                </div>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs border-collapse">
                  <thead>
                    <tr className="border-b border-slate-200 text-slate-400 font-bold uppercase text-[10px]">
                      <th className="py-2.5 px-3">Expense ID</th>
                      <th className="py-2.5 px-3">Category</th>
                      <th className="py-2.5 px-3">Description &amp; Vendor</th>
                      <th className="py-2.5 px-3">Date</th>
                      <th className="py-2.5 px-3 font-mono">Amount ($)</th>
                      <th className="py-2.5 px-3 text-right">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 font-mono">
                    {platformExpenses.map((exp) => (
                      <tr key={exp.id} className="hover:bg-slate-50/80 transition">
                        <td className="py-3 px-3 font-bold text-slate-900">{exp.id}</td>
                        <td className="py-3 px-3 font-sans">
                          <span className="px-2 py-0.5 rounded bg-slate-100 text-slate-700 font-bold text-[10px]">
                            {exp.categoryLabel}
                          </span>
                        </td>
                        <td className="py-3 px-3 font-sans">
                          <div className="font-bold text-slate-800">{exp.description}</div>
                          <div className="text-[10px] text-slate-400">{exp.vendor} · Ref: {exp.receiptRef}</div>
                        </td>
                        <td className="py-3 px-3 text-slate-600">{exp.date}</td>
                        <td className="py-3 px-3 font-bold text-rose-600">-{formatMoney(exp.amount)}</td>
                        <td className="py-3 px-3 text-right">
                          <button
                            onClick={() => deletePlatformExpense(exp.id)}
                            className="p-1 rounded text-slate-400 hover:text-rose-600 cursor-pointer"
                            title="Remove Expense"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Bookings Ledger */}
            <div className="bg-white rounded-3xl p-6 border border-slate-200 shadow-xs space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-slate-100">
                <div>
                  <h3 className="text-base font-extrabold text-slate-900">Authoritative Master Booking Ledger</h3>
                  <p className="text-xs text-slate-500">
                    Gross driver receipts, platform commission, refunds, and net operator credits.
                  </p>
                </div>

                <div className="flex items-center gap-2">
                  <select
                    value={bookingFilterStatus}
                    onChange={(e) => setBookingFilterStatus(e.target.value)}
                    className="bg-slate-50 border border-slate-200 text-xs font-bold text-slate-700 p-2 rounded-xl outline-none cursor-pointer"
                  >
                    <option value="all">All Statuses</option>
                    <option value="completed">Completed (Earned)</option>
                    <option value="active">Active</option>
                    <option value="upcoming">Upcoming</option>
                    <option value="cancelled">Cancelled (Refunded)</option>
                  </select>

                  <select
                    value={bookingFilterOperator}
                    onChange={(e) => setBookingFilterOperator(e.target.value)}
                    className="bg-slate-50 border border-slate-200 text-xs font-bold text-slate-700 p-2 rounded-xl outline-none cursor-pointer"
                  >
                    <option value="all">All Operators</option>
                    {operatorAccounts.map((op) => (
                      <option key={op.id} value={op.id}>
                        {op.name}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs border-collapse">
                  <thead>
                    <tr className="border-b border-slate-200 text-slate-400 font-bold uppercase text-[10px]">
                      <th className="py-3 px-3">Ref ID</th>
                      <th className="py-3 px-3">Facility &amp; Bay</th>
                      <th className="py-3 px-3">Plate</th>
                      <th className="py-3 px-3">Gross Paid</th>
                      <th className="py-3 px-3">Rate</th>
                      <th className="py-3 px-3">Platform Comm.</th>
                      <th className="py-3 px-3">Operator Net</th>
                      <th className="py-3 px-3">Refund</th>
                      <th className="py-3 px-3">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 font-mono">
                    {effectiveBookings
                      .filter((b) => (bookingFilterStatus === 'all' ? true : b.status === bookingFilterStatus))
                      .filter((b) => (bookingFilterOperator === 'all' ? true : b.operatorId === bookingFilterOperator))
                      .map((b) => {
                        const commRate = b.financials?.commissionRate ?? platformCommissionRate;
                        const isCompleted = b.status === 'completed';
                        const commVal = isCompleted
                          ? (b.financials?.platformCommission ?? Math.round(b.totalAmount * commRate * 100) / 100)
                          : 0;
                        const opNet = isCompleted
                          ? (b.financials?.operatorNet ?? Math.round((b.totalAmount - commVal) * 100) / 100)
                          : 0;

                        return (
                          <tr key={b.id} className="hover:bg-slate-50/80 transition">
                            <td className="py-3 px-3 font-bold text-slate-900">{b.id}</td>
                            <td className="py-3 px-3 font-sans">
                              <div className="font-bold text-slate-900">{b.lotName}</div>
                              <div className="text-[10px] text-slate-400 font-mono">Bay {b.spaceNumber} ({b.level})</div>
                            </td>
                            <td className="py-3 px-3 font-bold text-slate-700">{b.vehiclePlate}</td>
                            <td className="py-3 px-3 font-bold text-slate-900">{formatMoney(b.totalAmount)}</td>
                            <td className="py-3 px-3 text-slate-600">{(commRate * 100).toFixed(1)}%</td>
                            <td className="py-3 px-3 font-bold text-emerald-600">
                              {commVal > 0 ? `+${formatMoney(commVal)}` : '—'}
                            </td>
                            <td className="py-3 px-3 font-bold text-blue-600">
                              {opNet > 0 ? formatMoney(opNet) : '—'}
                            </td>
                            <td className="py-3 px-3 text-rose-600">
                              {b.refundAmount && b.refundAmount > 0 ? `-${formatMoney(b.refundAmount)}` : '—'}
                            </td>
                            <td className="py-3 px-3 font-sans">
                              <span
                                className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                                  b.status === 'completed'
                                    ? 'bg-emerald-50 text-emerald-800 border border-emerald-200'
                                    : b.status === 'cancelled'
                                    ? 'bg-rose-50 text-rose-800 border border-rose-200'
                                    : 'bg-blue-50 text-blue-800 border border-blue-200'
                                }`}
                              >
                                {b.status}
                              </span>
                            </td>
                          </tr>
                        );
                      })}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {/* TAB 11: DIAGNOSTICS & INTEGRATION STATUS */}
        {activeTab === 'diagnostics' && <AdminDiagnosticsView />}

        {/* TAB 12: AUDIT HISTORY */}
        {activeTab === 'audit' && <AdminAuditHistoryView />}

        {/* TAB 13: AI VISION STUDIO */}
        {activeTab === 'ai' && <AICameraStudio />}
      </main>

      {/* Payout Approval / Rejection Modal */}
      {selectedPayoutId && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl p-6 max-w-md w-full shadow-2xl border border-slate-200 space-y-4">
            <div className="flex items-center gap-3">
              <div className={`w-10 h-10 rounded-2xl flex items-center justify-center ${
                payoutModalAction === 'approve' ? 'bg-emerald-50 text-[#0D6B4E]' : 'bg-rose-50 text-rose-700'
              }`}>
                {payoutModalAction === 'approve' ? <CheckCircle className="w-5 h-5" /> : <XCircle className="w-5 h-5" />}
              </div>
              <div>
                <h3 className="font-extrabold text-base text-slate-900">
                  {payoutModalAction === 'approve' ? 'Authorize Operator Disbursement' : 'Reject Operator Payout'}
                </h3>
                <span className="text-xs text-slate-500 font-mono">Ref: {selectedPayoutId}</span>
              </div>
            </div>

            {payoutModalAction === 'approve' ? (
              <div className="space-y-3 text-xs">
                <div>
                  <label className="block text-slate-700 font-bold mb-1">
                    Bank Transaction Reference / Hash (e.g. ABA / Bakong)
                  </label>
                  <input
                    type="text"
                    value={payoutTxRef}
                    onChange={(e) => setPayoutTxRef(e.target.value)}
                    placeholder="e.g. ABA-TX-8821901"
                    className="w-full bg-slate-50 border border-slate-200 text-xs font-mono font-bold text-slate-900 p-2.5 rounded-xl outline-none"
                  />
                  <p className="text-[11px] text-slate-400 mt-1">
                    Recorded in the permanent interbank settlement audit ledger.
                  </p>
                </div>
              </div>
            ) : (
              <div className="space-y-3 text-xs">
                <div>
                  <label className="block text-slate-700 font-bold mb-1">
                    Reason for Rejection
                  </label>
                  <textarea
                    rows={3}
                    value={rejectReason}
                    onChange={(e) => setRejectReason(e.target.value)}
                    placeholder="e.g. Discrepancy in municipal permit or bank account name..."
                    className="w-full bg-slate-50 border border-slate-200 text-xs text-slate-900 p-2.5 rounded-xl outline-none resize-none"
                  />
                </div>
              </div>
            )}

            <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-100">
              <button
                type="button"
                onClick={() => setSelectedPayoutId(null)}
                className="px-4 py-2 rounded-xl text-slate-600 hover:bg-slate-100 font-bold text-xs cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={payoutModalAction === 'approve' ? handleApprovePayoutConfirm : handleRejectPayoutConfirm}
                disabled={isProcessingPayout}
                className={`px-5 py-2 rounded-xl font-bold text-xs text-white shadow-xs cursor-pointer disabled:opacity-50 ${
                  payoutModalAction === 'approve' ? 'bg-[#0D6B4E] hover:bg-[#0A5C43]' : 'bg-rose-600 hover:bg-rose-700'
                }`}
              >
                {isProcessingPayout ? 'Processing...' : payoutModalAction === 'approve' ? 'Confirm Disbursement' : 'Reject Request'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Record Operating Expense Modal */}
      {isExpenseModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl p-6 max-w-md w-full shadow-2xl border border-slate-200 space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <div>
                <h3 className="font-extrabold text-base text-slate-900">Record Operating Expense</h3>
                <span className="text-xs text-slate-500">Authoritative Platform Cost Entry</span>
              </div>
              <button
                onClick={() => setIsExpenseModalOpen(false)}
                className="p-1 rounded text-slate-400 hover:text-slate-600"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleAddExpenseSubmit} className="space-y-3 text-xs">
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Expense Category</label>
                <select
                  value={expenseCategory}
                  onChange={(e) => setExpenseCategory(e.target.value as any)}
                  className="w-full bg-slate-50 border border-slate-200 p-2.5 rounded-xl outline-none text-slate-800 font-medium"
                >
                  <option value="cloud_infra">Cloud Run &amp; Database Hosting</option>
                  <option value="maps_api">Google Maps Platform Telemetry</option>
                  <option value="sms_telecom">SMS &amp; Telegram Push Gateway</option>
                  <option value="gateway_fees">Bakong / ABA Acquiring Fees</option>
                  <option value="operations">Operational Support &amp; Audit</option>
                </select>
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">Amount ($ USD)</label>
                <input
                  type="number"
                  step="0.01"
                  min="0.01"
                  required
                  value={expenseAmount}
                  onChange={(e) => setExpenseAmount(e.target.value)}
                  placeholder="e.g. 45.00"
                  className="w-full bg-slate-50 border border-slate-200 p-2.5 rounded-xl outline-none font-mono font-bold"
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">Vendor / Provider</label>
                <input
                  type="text"
                  required
                  value={expenseVendor}
                  onChange={(e) => setExpenseVendor(e.target.value)}
                  placeholder="e.g. Google Cloud Platform / Smart Telecom"
                  className="w-full bg-slate-50 border border-slate-200 p-2.5 rounded-xl outline-none"
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">Description</label>
                <input
                  type="text"
                  value={expenseDesc}
                  onChange={(e) => setExpenseDesc(e.target.value)}
                  placeholder="e.g. Monthly server capacity and Redis cluster"
                  className="w-full bg-slate-50 border border-slate-200 p-2.5 rounded-xl outline-none"
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">Invoice / Receipt Reference</label>
                <input
                  type="text"
                  value={expenseReceiptRef}
                  onChange={(e) => setExpenseReceiptRef(e.target.value)}
                  placeholder="e.g. INV-GCP-2026-10"
                  className="w-full bg-slate-50 border border-slate-200 p-2.5 rounded-xl outline-none font-mono"
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setIsExpenseModalOpen(false)}
                  className="px-4 py-2 rounded-xl text-slate-600 hover:bg-slate-100 font-bold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-xl bg-[#0D6B4E] hover:bg-[#0A5C43] text-white font-bold shadow-xs cursor-pointer"
                >
                  Record Expense
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Operator Agreement Configuration Modal */}
      {editingOperator && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-lg w-full p-6 shadow-2xl border border-slate-200 space-y-5 animate-in fade-in zoom-in-95 duration-150">
            <div className="flex items-start justify-between pb-4 border-b border-slate-100">
              <div>
                <div className="flex items-center gap-2">
                  <span className="text-[10px] font-black uppercase tracking-wider text-[#0D6B4E] bg-emerald-50 px-2 py-0.5 rounded-md">
                    Commercial Terms &amp; Agreement
                  </span>
                  <span className="text-[10px] font-bold text-slate-500 font-mono">
                    ID: {editingOperator.id}
                  </span>
                </div>
                <h3 className="text-lg font-black text-slate-900 mt-1">
                  {editingOperator.name}
                </h3>
                <p className="text-xs text-slate-500">{editingOperator.company}</p>
              </div>

              <button
                onClick={() => setEditingOperator(null)}
                className="p-1 rounded-xl text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition cursor-pointer"
              >
                <XCircle className="w-5 h-5" />
              </button>
            </div>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                updateOperatorAgreement(editingOperator.id, {
                  commissionRate: editPricingModel === 'subscription_only' ? 0 : editCommissionRate,
                  pricingModel: editPricingModel,
                  agreementRef: editAgreementRef.trim(),
                  notes: editAgreementNotes.trim()
                });
                setEditingOperator(null);
              }}
              className="space-y-4 text-xs"
            >
              <div>
                <label className="block text-slate-700 font-bold mb-1.5 uppercase text-[10px] tracking-wider">
                  Agreed Pricing Model
                </label>
                <select
                  value={editPricingModel}
                  onChange={(e) => setEditPricingModel(e.target.value as OperatorAccount['pricingModel'])}
                  className="w-full bg-slate-50 border border-slate-200 text-xs font-bold text-slate-800 p-2.5 rounded-xl outline-none cursor-pointer"
                >
                  <option value="commission_only">Commission Only (Free listing + commission on completed bookings)</option>
                  <option value="subscription_only">Subscription Only (Flat monthly dashboard fee, 0% commission)</option>
                  <option value="commission_plus_subscription">Hybrid Agreement (Commission + Paid Dashboard Plan)</option>
                  <option value="custom">Custom Commercial Agreement (Bespoke institutional terms)</option>
                </select>
              </div>

              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label className="text-slate-700 font-bold uppercase text-[10px] tracking-wider">
                    Booking Commission Rate
                  </label>
                  <span className="font-mono font-bold text-[#0D6B4E] text-sm">
                    {editPricingModel === 'subscription_only' ? '0.0% (Exempt)' : `${(editCommissionRate * 100).toFixed(1)}%`}
                  </span>
                </div>

                {editPricingModel === 'subscription_only' ? (
                  <div className="p-2.5 rounded-xl bg-slate-100 text-slate-500 text-[11px] font-medium">
                    Commission is waived (0%) under Subscription-Only pricing terms.
                  </div>
                ) : (
                  <div className="space-y-2">
                    <input
                      type="range"
                      min="0"
                      max="0.20"
                      step="0.005"
                      value={editCommissionRate}
                      onChange={(e) => setEditCommissionRate(parseFloat(e.target.value))}
                      className="w-full accent-[#0D6B4E] cursor-pointer"
                    />
                    <div className="flex items-center justify-between gap-1.5">
                      <button
                        type="button"
                        onClick={() => setEditCommissionRate(0.045)}
                        className="px-2 py-1 rounded bg-slate-100 hover:bg-slate-200 text-slate-700 text-[10px] font-bold cursor-pointer"
                      >
                        4.5% (Corporate)
                      </button>
                      <button
                        type="button"
                        onClick={() => setEditCommissionRate(0.05)}
                        className="px-2 py-1 rounded bg-emerald-50 hover:bg-emerald-100 text-[#0D6B4E] text-[10px] font-bold cursor-pointer"
                      >
                        5.0% (Standard)
                      </button>
                      <button
                        type="button"
                        onClick={() => setEditCommissionRate(0.075)}
                        className="px-2 py-1 rounded bg-slate-100 hover:bg-slate-200 text-slate-700 text-[10px] font-bold cursor-pointer"
                      >
                        7.5% (High Demand)
                      </button>
                    </div>
                  </div>
                )}
              </div>

              <div>
                <label className="block text-slate-700 font-bold mb-1 uppercase text-[10px] tracking-wider">
                  Contract Agreement Reference
                </label>
                <input
                  type="text"
                  value={editAgreementRef}
                  onChange={(e) => setEditAgreementRef(e.target.value)}
                  placeholder="e.g. SPC-AGR-2026-001"
                  className="w-full bg-slate-50 border border-slate-200 text-xs font-mono font-bold text-slate-800 p-2.5 rounded-xl outline-none"
                  required
                />
              </div>

              <div>
                <label className="block text-slate-700 font-bold mb-1 uppercase text-[10px] tracking-wider">
                  Agreement Notes
                </label>
                <textarea
                  rows={3}
                  value={editAgreementNotes}
                  onChange={(e) => setEditAgreementNotes(e.target.value)}
                  placeholder="e.g. Commercial parking agreement authorizing 5.0% commission..."
                  className="w-full bg-slate-50 border border-slate-200 text-xs text-slate-800 p-2.5 rounded-xl outline-none resize-none"
                />
              </div>

              <div className="pt-2 flex items-center justify-end gap-2.5 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setEditingOperator(null)}
                  className="px-4 py-2 rounded-xl text-slate-600 hover:bg-slate-100 font-bold transition cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-xl bg-[#0D6B4E] hover:bg-[#0A5C43] text-white font-bold transition shadow-xs cursor-pointer"
                >
                  Save Agreement Terms
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
