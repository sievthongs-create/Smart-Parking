import React, { useState, useMemo } from 'react';
import { useParking } from '../../context/ParkingContext';
import {
  SmartParkingSubscription,
  SubscriptionPlanType,
  SubscriptionStatus,
  PartnerParkingDiscount
} from '../../types';
import { SUBSCRIPTION_PLANS } from '../../data/subscriptionPlans';
import {
  Search,
  Filter,
  Download,
  DollarSign,
  Users,
  CheckCircle2,
  XCircle,
  Clock,
  Calendar,
  AlertTriangle,
  RotateCw,
  ArrowUpDown,
  FileSpreadsheet,
  ShieldCheck,
  CreditCard,
  Sliders,
  Tag,
  Plus,
  Trash2,
  UserCheck,
  Award,
  Sparkles,
  Edit2,
  Save,
  Check
} from 'lucide-react';

export const AdminSubscriptionManagement: React.FC = () => {
  const {
    allSubscriptions,
    allSubscriptionPayments,
    partnerDiscounts,
    addPartnerDiscount,
    updatePartnerDiscount,
    deletePartnerDiscount,
    userSubscription,
    lots,
    sendCustomAlert
  } = useParking();

  const [activeAdminTab, setActiveAdminTab] = useState<
    'directory' | 'pricing' | 'discounts' | 'grant'
  >('directory');

  const [searchTerm, setSearchTerm] = useState<string>('');
  const [selectedPlanFilter, setSelectedPlanFilter] = useState<'all' | SubscriptionPlanType>('all');
  const [selectedStatusFilter, setSelectedStatusFilter] = useState<'all' | SubscriptionStatus>('all');

  // Pricing configuration local overrides
  const [planPrices, setPlanPrices] = useState<Record<SubscriptionPlanType, number>>(() => {
    const saved = localStorage.getItem('spc_admin_plan_prices');
    if (saved) {
      try {
        return JSON.parse(saved);
      } catch {}
    }
    return {
      weekly: 2.99,
      monthly: 7.99,
      yearly: 59.99
    };
  });
  const [isSavingPrices, setIsSavingPrices] = useState(false);
  const [priceSaveNotice, setPriceSaveNotice] = useState<string | null>(null);

  // New Partner Discount Form
  const [isAddingDiscount, setIsAddingDiscount] = useState(false);
  const [newDiscountOperator, setNewDiscountOperator] = useState('');
  const [newDiscountLotId, setNewDiscountLotId] = useState(lots[0]?.id || 'lot-aeon-1');
  const [newDiscountNormalPrice, setNewDiscountNormalPrice] = useState('1.00');
  const [newDiscountPercent, setNewDiscountPercent] = useState('20');
  const [newDiscountPromoCode, setNewDiscountPromoCode] = useState('SPECIAL20');
  const [newDiscountEligibility, setNewDiscountEligibility] = useState('Active Monthly and Yearly Premium Members');
  const [newDiscountExpiry, setNewDiscountExpiry] = useState('2026-12-31');

  // Manual Grant / Adjust Form
  const [grantUserName, setGrantUserName] = useState('Sokha Chan');
  const [grantUserPhone, setGrantUserPhone] = useState('+855 12 888 999');
  const [grantPlanType, setGrantPlanType] = useState<SubscriptionPlanType>('monthly');
  const [grantDurationDays, setGrantDurationDays] = useState(30);
  const [grantReason, setGrantReason] = useState('Customer Support Resolution / Goodwill Waiver');
  const [grantSuccessMsg, setGrantSuccessMsg] = useState<string | null>(null);

  // Metrics
  const metrics = useMemo(() => {
    const totalRevenue = allSubscriptionPayments
      .filter((p) => p.paymentStatus === 'successful')
      .reduce((sum, p) => sum + p.amount, 0);

    const activeSubs = allSubscriptions.filter((s) => s.status === 'active');
    const weeklyActive = activeSubs.filter((s) => s.planType === 'weekly').length;
    const monthlyActive = activeSubs.filter((s) => s.planType === 'monthly').length;
    const yearlyActive = activeSubs.filter((s) => s.planType === 'yearly').length;

    const expiredCount = allSubscriptions.filter((s) => s.status === 'expired').length;
    const cancelledCount = allSubscriptions.filter((s) => s.status === 'cancelled').length;

    // Monthly Recurring Revenue Estimate (MRR)
    const mrr = monthlyActive * (planPrices.monthly || 7.99) +
      yearlyActive * ((planPrices.yearly || 59.99) / 12) +
      weeklyActive * ((planPrices.weekly || 2.99) * 4);

    return {
      totalRevenue,
      activeCount: activeSubs.length,
      weeklyActive,
      monthlyActive,
      yearlyActive,
      expiredCount,
      cancelledCount,
      mrr: Math.round(mrr)
    };
  }, [allSubscriptions, allSubscriptionPayments, planPrices]);

  // Filtered subscriptions
  const filteredSubscriptions = useMemo(() => {
    return allSubscriptions.filter((sub) => {
      const matchSearch =
        sub.userName.toLowerCase().includes(searchTerm.toLowerCase()) ||
        sub.id.toLowerCase().includes(searchTerm.toLowerCase()) ||
        sub.userPhone.includes(searchTerm) ||
        (sub.userEmail && sub.userEmail.toLowerCase().includes(searchTerm.toLowerCase()));

      const matchPlan = selectedPlanFilter === 'all' || sub.planType === selectedPlanFilter;
      const matchStatus = selectedStatusFilter === 'all' || sub.status === selectedStatusFilter;

      return matchSearch && matchPlan && matchStatus;
    });
  }, [allSubscriptions, searchTerm, selectedPlanFilter, selectedStatusFilter]);

  // Save Pricing Changes
  const handleSavePricing = () => {
    setIsSavingPrices(true);
    localStorage.setItem('spc_admin_plan_prices', JSON.stringify(planPrices));

    // Update in-memory plans
    SUBSCRIPTION_PLANS.forEach((p) => {
      if (planPrices[p.id]) {
        p.price = planPrices[p.id];
      }
    });

    setTimeout(() => {
      setIsSavingPrices(false);
      setPriceSaveNotice('Subscription plan pricing published to client storefront successfully.');
      sendCustomAlert('Pricing Updated', 'Updated subscription plan prices have been saved.', 'system');
      setTimeout(() => setPriceSaveNotice(null), 3500);
    }, 600);
  };

  // Create Partner Discount
  const handleCreatePartnerDiscount = (e: React.FormEvent) => {
    e.preventDefault();
    const targetLot = lots.find((l) => l.id === newDiscountLotId) || lots[0];
    const normal = parseFloat(newDiscountNormalPrice) || targetLot.hourlyRate;
    const pct = parseInt(newDiscountPercent, 10) || 20;
    const discounted = Math.round((normal * (1 - pct / 100)) * 100) / 100;

    addPartnerDiscount({
      operatorId: targetLot.operatorId,
      operatorName: newDiscountOperator || `${targetLot.name} Operator`,
      lotId: targetLot.id,
      lotName: targetLot.name,
      normalPrice: normal,
      discountedPrice: discounted,
      discountPercent: pct,
      startDate: new Date().toISOString(),
      expirationDate: new Date(newDiscountExpiry).toISOString(),
      eligibility: newDiscountEligibility,
      redemptionInstructions: 'Auto-applied at booking checkout for active subscribers.',
      active: true,
      promoCode: newDiscountPromoCode.toUpperCase()
    });

    setIsAddingDiscount(false);
    sendCustomAlert('Partner Discount Created', `Active offer added for ${targetLot.name}.`, 'system');
  };

  // Manual Grant / Adjust Subscription
  const handleGrantSubscription = (e: React.FormEvent) => {
    e.preventDefault();
    const now = new Date();
    const expiry = new Date(now.getTime() + grantDurationDays * 86400000);
    const subId = `sub-comp-${Date.now().toString().slice(-6)}`;
    const planName = grantPlanType === 'weekly' ? 'Weekly Premium' : grantPlanType === 'monthly' ? 'Monthly Premium' : 'Yearly Premium';

    const newSub: SmartParkingSubscription = {
      id: subId,
      userId: `usr-${grantUserName.toLowerCase().replace(/\s+/g, '-')}`,
      userName: grantUserName,
      userPhone: grantUserPhone,
      planType: grantPlanType,
      planName,
      price: 0,
      currency: 'USD',
      durationDays: grantDurationDays,
      startDate: now.toISOString(),
      expirationDate: expiry.toISOString(),
      status: 'active',
      paymentStatus: 'paid',
      autoRenew: false,
      features: ['Complimentary VIP Pass', 'Telegram Expiration Alerts', 'Unlimited Favorites', 'Partner Discounts'],
      createdAt: now.toISOString(),
      updatedAt: now.toISOString()
    };

    // Update in all subscriptions
    const existingList = JSON.parse(localStorage.getItem('smart_parking_all_subs') || '[]');
    const updatedList = [newSub, ...existingList.filter((s: any) => s.id !== subId)];
    localStorage.setItem('smart_parking_all_subs', JSON.stringify(updatedList));

    // If grant is for the current demo driver (Sokha Chan)
    if (grantUserName.toLowerCase().includes('sokha')) {
      localStorage.setItem('smart_parking_user_sub', JSON.stringify(newSub));
    }

    setGrantSuccessMsg(`Successfully granted ${grantDurationDays}-day ${planName} access to ${grantUserName}! Expiration: ${expiry.toLocaleDateString()}.`);
    sendCustomAlert('Member Access Granted', `${planName} access granted to ${grantUserName}.`, 'system');
  };

  // Export to CSV
  const handleExportCSV = () => {
    const headers = [
      'Subscription ID',
      'User Name',
      'User Phone',
      'User Email',
      'Plan Type',
      'Price (USD)',
      'Duration (Days)',
      'Start Date',
      'Expiration Date',
      'Status',
      'Payment Status',
      'Auto Renew'
    ];

    const rows = filteredSubscriptions.map((s) => [
      s.id,
      `"${s.userName}"`,
      `"${s.userPhone}"`,
      `"${s.userEmail || ''}"`,
      s.planType,
      s.price,
      s.durationDays,
      s.startDate,
      s.expirationDate,
      s.status,
      s.paymentStatus,
      s.autoRenew ? 'Yes' : 'No'
    ]);

    const csvContent = [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.setAttribute('href', url);
    link.setAttribute('download', `smart_parking_subscriptions_${new Date().toISOString().slice(0, 10)}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div className="space-y-8">
      {/* Top Header & Export */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 text-xs font-bold text-emerald-700 uppercase tracking-wider">
            <ShieldCheck className="w-4 h-4 text-emerald-600" />
            <span>Administrator Portal · Subscriptions Management</span>
          </div>
          <h2 className="text-2xl font-black text-slate-900 tracking-tight mt-0.5">
            Subscriber Directory &amp; Revenue Ledger
          </h2>
          <p className="text-xs text-slate-500">
            Monitor plan activations, user expirations, configure pricing, manage partner garage discounts, and grant support waivers.
          </p>
        </div>

        <button
          onClick={handleExportCSV}
          className="self-start sm:self-auto px-4 py-2.5 rounded-2xl bg-slate-900 hover:bg-slate-800 text-white font-bold text-xs uppercase tracking-wider transition shadow-sm flex items-center gap-2 cursor-pointer"
        >
          <FileSpreadsheet className="w-4 h-4 text-emerald-400" />
          <span>Export CSV Report</span>
        </button>
      </div>

      {/* KPI Metric Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white p-5 rounded-3xl border border-slate-200 shadow-xs space-y-1.5">
          <div className="flex items-center justify-between text-slate-500 text-xs font-bold uppercase tracking-wider">
            <span>Total Revenue</span>
            <DollarSign className="w-4 h-4 text-emerald-600" />
          </div>
          <div className="text-2xl sm:text-3xl font-black text-slate-900">
            ${metrics.totalRevenue.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
          </div>
          <div className="text-[11px] text-slate-400 font-medium">
            Verified subscription charges
          </div>
        </div>

        <div className="bg-white p-5 rounded-3xl border border-slate-200 shadow-xs space-y-1.5">
          <div className="flex items-center justify-between text-slate-500 text-xs font-bold uppercase tracking-wider">
            <span>Active Subscribers</span>
            <Users className="w-4 h-4 text-blue-600" />
          </div>
          <div className="text-2xl sm:text-3xl font-black text-slate-900">
            {metrics.activeCount}
          </div>
          <div className="text-[11px] text-emerald-700 font-bold">
            {metrics.weeklyActive} W · {metrics.monthlyActive} M · {metrics.yearlyActive} Y
          </div>
        </div>

        <div className="bg-white p-5 rounded-3xl border border-slate-200 shadow-xs space-y-1.5">
          <div className="flex items-center justify-between text-slate-500 text-xs font-bold uppercase tracking-wider">
            <span>Estimated MRR</span>
            <RotateCw className="w-4 h-4 text-indigo-600" />
          </div>
          <div className="text-2xl sm:text-3xl font-black text-slate-900">
            ${metrics.mrr.toLocaleString()}
          </div>
          <div className="text-[11px] text-slate-400 font-medium">
            Normalized monthly recurring
          </div>
        </div>

        <div className="bg-white p-5 rounded-3xl border border-slate-200 shadow-xs space-y-1.5">
          <div className="flex items-center justify-between text-slate-500 text-xs font-bold uppercase tracking-wider">
            <span>Churn / Inactive</span>
            <AlertTriangle className="w-4 h-4 text-amber-600" />
          </div>
          <div className="text-2xl sm:text-3xl font-black text-slate-900">
            {metrics.expiredCount + metrics.cancelledCount}
          </div>
          <div className="text-[11px] text-slate-400 font-medium">
            {metrics.expiredCount} Expired · {metrics.cancelledCount} Cancelled
          </div>
        </div>
      </div>

      {/* Admin Feature Tabs */}
      <div className="flex items-center gap-2 overflow-x-auto pb-2 border-b border-slate-200 text-xs">
        {[
          { id: 'directory', label: `Subscriber Directory (${allSubscriptions.length})`, icon: <Users className="w-4 h-4" /> },
          { id: 'pricing', label: 'Plans & Pricing Config', icon: <Sliders className="w-4 h-4" /> },
          { id: 'discounts', label: `Partner Garage Discounts (${partnerDiscounts.length})`, icon: <Tag className="w-4 h-4" /> },
          { id: 'grant', label: 'Customer Support Access Grant', icon: <UserCheck className="w-4 h-4" /> }
        ].map((tab) => {
          const isActive = activeAdminTab === tab.id;
          return (
            <button
              key={tab.id}
              onClick={() => setActiveAdminTab(tab.id as any)}
              className={`flex items-center gap-2 px-4 py-2.5 rounded-2xl font-bold whitespace-nowrap transition cursor-pointer ${
                isActive
                  ? 'bg-slate-900 text-white shadow-xs'
                  : 'bg-white text-slate-600 hover:text-slate-900 hover:bg-slate-100 border border-slate-200'
              }`}
            >
              {tab.icon}
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      {/* TAB 1: SUBSCRIBER DIRECTORY & REVENUE LEDGER */}
      {activeAdminTab === 'directory' && (
        <div className="space-y-6">
          {/* Filter & Search Bar */}
          <div className="bg-white p-4 rounded-3xl border border-slate-200 shadow-xs flex flex-col md:flex-row gap-3 items-center justify-between">
            <div className="relative w-full md:w-80">
              <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                placeholder="Search by subscriber name, phone, or ID..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full pl-10 pr-4 py-2 bg-slate-50 border border-slate-200 rounded-2xl text-xs font-medium focus:bg-white focus:ring-2 focus:ring-slate-900 outline-none"
              />
            </div>

            <div className="flex flex-wrap items-center gap-2 w-full md:w-auto">
              {/* Plan Filter */}
              <div className="flex items-center gap-1 bg-slate-100 p-1 rounded-2xl text-xs">
                <span className="text-[11px] font-bold text-slate-500 px-2">Plan:</span>
                {(['all', 'weekly', 'monthly', 'yearly'] as const).map((p) => (
                  <button
                    key={p}
                    onClick={() => setSelectedPlanFilter(p)}
                    className={`px-2.5 py-1 rounded-xl font-bold capitalize transition cursor-pointer ${
                      selectedPlanFilter === p
                        ? 'bg-white text-slate-900 shadow-xs'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    {p}
                  </button>
                ))}
              </div>

              {/* Status Filter */}
              <div className="flex items-center gap-1 bg-slate-100 p-1 rounded-2xl text-xs">
                <span className="text-[11px] font-bold text-slate-500 px-2">Status:</span>
                {(['all', 'active', 'expired', 'cancelled'] as const).map((st) => (
                  <button
                    key={st}
                    onClick={() => setSelectedStatusFilter(st)}
                    className={`px-2.5 py-1 rounded-xl font-bold capitalize transition cursor-pointer ${
                      selectedStatusFilter === st
                        ? 'bg-white text-slate-900 shadow-xs'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    {st}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Main Subscriptions Table */}
          <div className="bg-white rounded-3xl border border-slate-200 overflow-hidden shadow-xs">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs border-collapse">
                <thead>
                  <tr className="bg-slate-50/80 border-b border-slate-200 text-slate-500 uppercase text-[10px] tracking-wider font-bold">
                    <th className="py-3.5 px-4">Subscriber</th>
                    <th className="py-3.5 px-4">Plan &amp; Rate</th>
                    <th className="py-3.5 px-4">Start Date</th>
                    <th className="py-3.5 px-4">Expiration Date</th>
                    <th className="py-3.5 px-4">Auto-Renew</th>
                    <th className="py-3.5 px-4">Status</th>
                    <th className="py-3.5 px-4 text-right">Subscription ID</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filteredSubscriptions.map((sub) => {
                    const isSubActive = sub.status === 'active';
                    const isSubExpired = sub.status === 'expired';

                    return (
                      <tr key={sub.id} className="hover:bg-slate-50/60 transition-colors">
                        <td className="py-3.5 px-4">
                          <div className="font-bold text-slate-900">{sub.userName}</div>
                          <div className="text-[11px] text-slate-500">{sub.userPhone}</div>
                        </td>

                        <td className="py-3.5 px-4">
                          <div className="font-semibold text-slate-900 capitalize">
                            {sub.planName}
                          </div>
                          <div className="text-[11px] text-slate-500 font-mono">
                            ${sub.price.toFixed(2)} / {sub.durationDays}d
                          </div>
                        </td>

                        <td className="py-3.5 px-4 text-slate-600 font-mono">
                          {new Date(sub.startDate).toLocaleDateString()}
                        </td>

                        <td className="py-3.5 px-4 text-slate-600 font-mono">
                          {new Date(sub.expirationDate).toLocaleDateString()}
                        </td>

                        <td className="py-3.5 px-4">
                          <span
                            className={`px-2 py-0.5 rounded-md text-[10px] font-bold ${
                              sub.autoRenew
                                ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                                : 'bg-slate-100 text-slate-600'
                            }`}
                          >
                            {sub.autoRenew ? 'Enabled' : 'Manual'}
                          </span>
                        </td>

                        <td className="py-3.5 px-4">
                          <span
                            className={`px-2.5 py-1 rounded-full text-[10px] font-black uppercase tracking-wider ${
                              isSubActive
                                ? 'bg-emerald-100 text-emerald-800 border border-emerald-300'
                                : isSubExpired
                                ? 'bg-rose-100 text-rose-800 border border-rose-300'
                                : 'bg-slate-100 text-slate-700 border border-slate-300'
                            }`}
                          >
                            {sub.status}
                          </span>
                        </td>

                        <td className="py-3.5 px-4 text-right font-mono text-[11px] text-slate-400">
                          {sub.id}
                        </td>
                      </tr>
                    );
                  })}

                  {filteredSubscriptions.length === 0 && (
                    <tr>
                      <td colSpan={7} className="text-center py-8 text-xs text-slate-400 italic">
                        No subscriptions matching current search criteria.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>

          {/* Payment Transactions Sub-Table */}
          <div className="bg-white rounded-3xl p-6 border border-slate-200 shadow-xs space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-base font-black text-slate-900">
                  Verified Gateway Transactions
                </h3>
                <p className="text-xs text-slate-500">
                  Payment transaction audit trail from ABA PAY, Bakong KHQR, and Card processors.
                </p>
              </div>
              <span className="text-xs font-bold font-mono text-slate-500 bg-slate-100 px-3 py-1 rounded-lg">
                {allSubscriptionPayments.length} Transactions
              </span>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs border-collapse">
                <thead>
                  <tr className="border-b border-slate-200 text-slate-400 uppercase text-[10px] tracking-wider font-bold">
                    <th className="py-3 px-3">Transaction Reference</th>
                    <th className="py-3 px-3">Subscriber</th>
                    <th className="py-3 px-3">Gateway</th>
                    <th className="py-3 px-3">Amount</th>
                    <th className="py-3 px-3">Date</th>
                    <th className="py-3 px-3 text-right">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 font-medium">
                  {allSubscriptionPayments.map((p) => (
                    <tr key={p.id} className="hover:bg-slate-50/60">
                      <td className="py-3 px-3 font-mono text-slate-800 font-semibold">
                        {p.transactionReference}
                      </td>
                      <td className="py-3 px-3 text-slate-900 font-bold">{p.userName}</td>
                      <td className="py-3 px-3 capitalize text-slate-600">
                        {p.paymentMethod.replace(/_/g, ' ')}
                      </td>
                      <td className="py-3 px-3 font-bold text-slate-900">
                        ${p.amount.toFixed(2)} {p.currency}
                      </td>
                      <td className="py-3 px-3 font-mono text-slate-500">
                        {new Date(p.paidAt).toLocaleString()}
                      </td>
                      <td className="py-3 px-3 text-right">
                        <span className="px-2 py-0.5 rounded-full text-[10px] font-black uppercase tracking-wider bg-emerald-50 text-emerald-700 border border-emerald-200">
                          {p.paymentStatus}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: PLANS & PRICING CONFIGURATOR */}
      {activeAdminTab === 'pricing' && (
        <div className="bg-white rounded-3xl p-6 sm:p-8 border border-slate-200 shadow-xs space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-slate-100">
            <div>
              <h3 className="text-lg font-black text-slate-900">Subscription Plans &amp; Tariff Configuration</h3>
              <p className="text-xs text-slate-500">
                Adjust baseline retail prices and duration parameters for driver subscription plans.
              </p>
            </div>

            <button
              onClick={handleSavePricing}
              disabled={isSavingPrices}
              className="px-5 py-2.5 rounded-2xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs uppercase tracking-wider transition shadow-sm flex items-center gap-2 cursor-pointer disabled:opacity-50"
            >
              <Save className="w-4 h-4" />
              <span>{isSavingPrices ? 'Saving...' : 'Save & Publish Pricing'}</span>
            </button>
          </div>

          {priceSaveNotice && (
            <div className="p-3.5 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
              <span>{priceSaveNotice}</span>
            </div>
          )}

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {/* Weekly Plan Card */}
            <div className="p-6 rounded-3xl border border-slate-200 bg-slate-50/50 space-y-4">
              <div className="flex items-center justify-between">
                <span className="text-xs font-black uppercase tracking-wider text-slate-600">Weekly Tier</span>
                <span className="text-xs font-bold bg-slate-200 text-slate-700 px-2.5 py-0.5 rounded-lg">7 Days</span>
              </div>
              <h4 className="text-lg font-black text-slate-900">Weekly Premium</h4>
              <div>
                <label className="text-xs font-bold text-slate-600 block mb-1">Price (USD)</label>
                <div className="relative">
                  <span className="absolute left-3.5 top-1/2 -translate-y-1/2 font-bold text-slate-500">$</span>
                  <input
                    type="number"
                    step="0.01"
                    value={planPrices.weekly}
                    onChange={(e) => setPlanPrices({ ...planPrices, weekly: parseFloat(e.target.value) || 0 })}
                    className="w-full pl-8 pr-3 py-2.5 rounded-xl border border-slate-300 bg-white text-sm font-bold text-slate-900 outline-none focus:ring-2 focus:ring-emerald-500"
                  />
                </div>
              </div>
              <p className="text-[11px] text-slate-500 leading-relaxed">
                Occasional commuters exploring Telegram reminders and saving up to 3 favorites.
              </p>
            </div>

            {/* Monthly Plan Card */}
            <div className="p-6 rounded-3xl border-2 border-emerald-500 bg-emerald-50/20 space-y-4 relative">
              <div className="absolute -top-3 left-1/2 -translate-x-1/2 bg-emerald-600 text-white text-[10px] font-black uppercase px-3 py-0.5 rounded-full">
                Most Popular
              </div>
              <div className="flex items-center justify-between">
                <span className="text-xs font-black uppercase tracking-wider text-emerald-800">Monthly Tier</span>
                <span className="text-xs font-bold bg-emerald-100 text-emerald-800 px-2.5 py-0.5 rounded-lg">30 Days</span>
              </div>
              <h4 className="text-lg font-black text-slate-900">Monthly Premium</h4>
              <div>
                <label className="text-xs font-bold text-slate-600 block mb-1">Price (USD)</label>
                <div className="relative">
                  <span className="absolute left-3.5 top-1/2 -translate-y-1/2 font-bold text-slate-500">$</span>
                  <input
                    type="number"
                    step="0.01"
                    value={planPrices.monthly}
                    onChange={(e) => setPlanPrices({ ...planPrices, monthly: parseFloat(e.target.value) || 0 })}
                    className="w-full pl-8 pr-3 py-2.5 rounded-xl border border-emerald-300 bg-white text-sm font-bold text-slate-900 outline-none focus:ring-2 focus:ring-emerald-500"
                  />
                </div>
              </div>
              <p className="text-[11px] text-slate-500 leading-relaxed">
                Regular daily drivers with unlimited favorites, priority support, and partner garage discounts.
              </p>
            </div>

            {/* Yearly Plan Card */}
            <div className="p-6 rounded-3xl border border-indigo-200 bg-indigo-50/20 space-y-4 relative">
              <div className="absolute -top-3 left-1/2 -translate-x-1/2 bg-indigo-600 text-white text-[10px] font-black uppercase px-3 py-0.5 rounded-full">
                Best Value
              </div>
              <div className="flex items-center justify-between">
                <span className="text-xs font-black uppercase tracking-wider text-indigo-900">Yearly Tier</span>
                <span className="text-xs font-bold bg-indigo-100 text-indigo-800 px-2.5 py-0.5 rounded-lg">365 Days</span>
              </div>
              <h4 className="text-lg font-black text-slate-900">Yearly Premium</h4>
              <div>
                <label className="text-xs font-bold text-slate-600 block mb-1">Price (USD)</label>
                <div className="relative">
                  <span className="absolute left-3.5 top-1/2 -translate-y-1/2 font-bold text-slate-500">$</span>
                  <input
                    type="number"
                    step="0.01"
                    value={planPrices.yearly}
                    onChange={(e) => setPlanPrices({ ...planPrices, yearly: parseFloat(e.target.value) || 0 })}
                    className="w-full pl-8 pr-3 py-2.5 rounded-xl border border-indigo-300 bg-white text-sm font-bold text-slate-900 outline-none focus:ring-2 focus:ring-indigo-500"
                  />
                </div>
              </div>
              <p className="text-[11px] text-slate-500 leading-relaxed">
                Full annual access offering max savings (~$5.00/mo equivalent) with dedicated VIP support.
              </p>
            </div>
          </div>
        </div>
      )}

      {/* TAB 3: PARTNER PARKING DISCOUNTS MANAGER */}
      {activeAdminTab === 'discounts' && (
        <div className="space-y-6">
          <div className="bg-white p-6 rounded-3xl border border-slate-200 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h3 className="text-lg font-black text-slate-900">Commercial Partner Parking Agreements</h3>
              <p className="text-xs text-slate-500">
                Manage negotiated member discounts with facility operators across Phnom Penh.
              </p>
            </div>

            <button
              onClick={() => setIsAddingDiscount(!isAddingDiscount)}
              className="px-4 py-2.5 rounded-2xl bg-slate-900 hover:bg-slate-800 text-white font-bold text-xs uppercase tracking-wider transition shadow-sm flex items-center gap-1.5 cursor-pointer self-start sm:self-auto"
            >
              <Plus className="w-4 h-4 text-emerald-400" />
              <span>{isAddingDiscount ? 'Cancel' : 'Add Partner Agreement'}</span>
            </button>
          </div>

          {/* Add Partner Discount Form Modal/Drawer */}
          {isAddingDiscount && (
            <form
              onSubmit={handleCreatePartnerDiscount}
              className="bg-white p-6 rounded-3xl border-2 border-indigo-200 shadow-md space-y-4 animate-scale-in"
            >
              <h4 className="text-sm font-black text-slate-900 uppercase tracking-wider">
                Create New Partner Garage Agreement
              </h4>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label className="text-xs font-bold text-slate-700 block mb-1">Target Facility</label>
                  <select
                    value={newDiscountLotId}
                    onChange={(e) => {
                      setNewDiscountLotId(e.target.value);
                      const lot = lots.find((l) => l.id === e.target.value);
                      if (lot) {
                        setNewDiscountNormalPrice(lot.hourlyRate.toFixed(2));
                      }
                    }}
                    className="w-full text-xs p-2.5 rounded-xl border border-slate-300 bg-slate-50 outline-none"
                  >
                    {lots.map((l) => (
                      <option key={l.id} value={l.id}>{l.name}</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="text-xs font-bold text-slate-700 block mb-1">Operator Company Name</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. AEON Mall Cambodia Co., Ltd."
                    value={newDiscountOperator}
                    onChange={(e) => setNewDiscountOperator(e.target.value)}
                    className="w-full text-xs p-2.5 rounded-xl border border-slate-300 bg-slate-50 outline-none"
                  />
                </div>

                <div>
                  <label className="text-xs font-bold text-slate-700 block mb-1">Promo / Contract Code</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. PROMO25"
                    value={newDiscountPromoCode}
                    onChange={(e) => setNewDiscountPromoCode(e.target.value)}
                    className="w-full text-xs p-2.5 rounded-xl border border-slate-300 bg-slate-50 outline-none uppercase font-mono"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label className="text-xs font-bold text-slate-700 block mb-1">Standard Rate ($/hr)</label>
                  <input
                    type="number"
                    step="0.05"
                    value={newDiscountNormalPrice}
                    onChange={(e) => setNewDiscountNormalPrice(e.target.value)}
                    className="w-full text-xs p-2.5 rounded-xl border border-slate-300 bg-slate-50 outline-none"
                  />
                </div>

                <div>
                  <label className="text-xs font-bold text-slate-700 block mb-1">Discount Percentage (%)</label>
                  <input
                    type="number"
                    min="5"
                    max="90"
                    value={newDiscountPercent}
                    onChange={(e) => setNewDiscountPercent(e.target.value)}
                    className="w-full text-xs p-2.5 rounded-xl border border-slate-300 bg-slate-50 outline-none"
                  />
                </div>

                <div>
                  <label className="text-xs font-bold text-slate-700 block mb-1">Expiration Date</label>
                  <input
                    type="date"
                    value={newDiscountExpiry}
                    onChange={(e) => setNewDiscountExpiry(e.target.value)}
                    className="w-full text-xs p-2.5 rounded-xl border border-slate-300 bg-slate-50 outline-none"
                  />
                </div>
              </div>

              <div className="flex items-center justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setIsAddingDiscount(false)}
                  className="px-4 py-2 rounded-xl border border-slate-300 text-xs font-bold text-slate-600 hover:bg-slate-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold transition shadow-sm"
                >
                  Save &amp; Activate Offer
                </button>
              </div>
            </form>
          )}

          {/* Discounts Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {partnerDiscounts.map((discount) => (
              <div
                key={discount.id}
                className={`p-6 rounded-3xl border transition-all bg-white shadow-xs space-y-4 ${
                  discount.active ? 'border-slate-200' : 'border-slate-200 opacity-60'
                }`}
              >
                <div className="flex items-center justify-between">
                  <span className="text-[10px] font-black uppercase tracking-wider text-emerald-800 bg-emerald-50 px-2.5 py-0.5 rounded-full border border-emerald-200">
                    {discount.discountPercent}% OFF
                  </span>
                  <span className="font-mono text-xs text-slate-400 font-bold">{discount.promoCode}</span>
                </div>

                <div>
                  <h4 className="text-base font-bold text-slate-900">{discount.lotName}</h4>
                  <p className="text-xs text-slate-500">Operator: {discount.operatorName}</p>
                </div>

                <div className="p-3 bg-slate-50 rounded-2xl flex items-center justify-between text-xs">
                  <div>
                    <span className="text-[10px] text-slate-400 block uppercase font-bold">Standard</span>
                    <span className="text-slate-500 font-bold">${discount.normalPrice.toFixed(2)}/hr</span>
                  </div>
                  <div className="text-right">
                    <span className="text-[10px] text-emerald-700 block uppercase font-bold">Member Rate</span>
                    <span className="text-emerald-700 font-black text-sm">${discount.discountedPrice.toFixed(2)}/hr</span>
                  </div>
                </div>

                <div className="flex items-center justify-between pt-2 border-t border-slate-100 text-xs">
                  <button
                    onClick={() => updatePartnerDiscount(discount.id, { active: !discount.active })}
                    className={`px-3 py-1 rounded-xl text-xs font-bold transition cursor-pointer ${
                      discount.active
                        ? 'bg-emerald-100 text-emerald-800 hover:bg-emerald-200'
                        : 'bg-slate-200 text-slate-700 hover:bg-slate-300'
                    }`}
                  >
                    {discount.active ? 'Status: Active' : 'Status: Inactive'}
                  </button>

                  <button
                    onClick={() => deletePartnerDiscount(discount.id)}
                    className="text-xs text-rose-600 hover:text-rose-800 font-semibold flex items-center gap-1 cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>Delete</span>
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* TAB 4: CUSTOMER SUPPORT ACCESS GRANT */}
      {activeAdminTab === 'grant' && (
        <div className="bg-white rounded-3xl p-6 sm:p-8 border border-slate-200 shadow-xs space-y-6">
          <div className="pb-4 border-b border-slate-100">
            <h3 className="text-lg font-black text-slate-900">Manually Grant or Adjust Member Subscription</h3>
            <p className="text-xs text-slate-500">
              For customer support resolutions, courtesy extensions, and VIP driver onboardings.
            </p>
          </div>

          {grantSuccessMsg && (
            <div className="p-4 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
              <span>{grantSuccessMsg}</span>
            </div>
          )}

          <form onSubmit={handleGrantSubscription} className="space-y-4 max-w-2xl">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="text-xs font-bold text-slate-700 block mb-1">Target Driver / Member Name</label>
                <input
                  type="text"
                  required
                  value={grantUserName}
                  onChange={(e) => setGrantUserName(e.target.value)}
                  className="w-full text-xs p-3 rounded-xl border border-slate-300 bg-slate-50 outline-none"
                />
              </div>

              <div>
                <label className="text-xs font-bold text-slate-700 block mb-1">Driver Phone Number</label>
                <input
                  type="text"
                  required
                  value={grantUserPhone}
                  onChange={(e) => setGrantUserPhone(e.target.value)}
                  className="w-full text-xs p-3 rounded-xl border border-slate-300 bg-slate-50 outline-none"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="text-xs font-bold text-slate-700 block mb-1">Subscription Plan Tier</label>
                <select
                  value={grantPlanType}
                  onChange={(e) => {
                    const p = e.target.value as SubscriptionPlanType;
                    setGrantPlanType(p);
                    setGrantDurationDays(p === 'weekly' ? 7 : p === 'monthly' ? 30 : 365);
                  }}
                  className="w-full text-xs p-3 rounded-xl border border-slate-300 bg-slate-50 outline-none"
                >
                  <option value="weekly">Weekly Premium (7 Days)</option>
                  <option value="monthly">Monthly Premium (30 Days)</option>
                  <option value="yearly">Yearly Premium (365 Days)</option>
                </select>
              </div>

              <div>
                <label className="text-xs font-bold text-slate-700 block mb-1">Access Duration (Days)</label>
                <input
                  type="number"
                  min="1"
                  max="730"
                  value={grantDurationDays}
                  onChange={(e) => setGrantDurationDays(parseInt(e.target.value, 10) || 30)}
                  className="w-full text-xs p-3 rounded-xl border border-slate-300 bg-slate-50 outline-none"
                />
              </div>
            </div>

            <div>
              <label className="text-xs font-bold text-slate-700 block mb-1">Administrative Reason / Case Reference</label>
              <input
                type="text"
                required
                value={grantReason}
                onChange={(e) => setGrantReason(e.target.value)}
                placeholder="e.g. Case #SPT-10492: Barrier failure compensation waiver"
                className="w-full text-xs p-3 rounded-xl border border-slate-300 bg-slate-50 outline-none"
              />
            </div>

            <div className="pt-2">
              <button
                type="submit"
                className="px-6 py-3 rounded-2xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs uppercase tracking-wider transition shadow-sm cursor-pointer flex items-center gap-2"
              >
                <Award className="w-4 h-4 text-emerald-200" />
                <span>Grant Complimentary Membership Access</span>
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};
