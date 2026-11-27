import React, { useState, useMemo } from 'react';
import { useParking } from '../../context/ParkingContext';
import {
  Check,
  Building,
  Shield,
  CreditCard,
  Sparkles,
  ArrowRight,
  Info,
  Calendar,
  Layers,
  Users,
  FileSpreadsheet,
  BarChart3,
  AlertCircle,
  Receipt,
  Download,
  Printer,
  CheckCircle2,
  Clock
} from 'lucide-react';
import { OperatorPlanType, OperatorInvoice } from '../../types';
import { AdminSubscriptionManagement } from '../subscription/AdminSubscriptionManagement';

export const SubscriptionsView: React.FC = () => {
  const {
    operatorAccounts,
    currentOperatorId,
    setCurrentOperatorId,
    operatorPlans,
    updateOperatorPlan,
    lots,
    updateLot,
    sendCustomAlert,
    promotedListings,
    toggleLotPromotion,
    promotedListingDefaultPrice,
    currency
  } = useParking();

  const [activeSubTab, setActiveSubTab] = useState<'operator_tier' | 'driver_directory' | 'facility_rules'>('operator_tier');
  const [selectedInvoice, setSelectedInvoice] = useState<OperatorInvoice | null>(null);
  const [savingLotId, setSavingLotId] = useState<string | null>(null);
  const [ruleFeedback, setRuleFeedback] = useState<{ lotId: string; type: 'success' | 'error'; message: string } | null>(null);

  // Currently active operator
  const currentOperator = useMemo(() => {
    return operatorAccounts.find((op) => op.id === currentOperatorId) || operatorAccounts[0];
  }, [operatorAccounts, currentOperatorId]);

  // Current operator's assigned lots
  const operatorLots = useMemo(() => {
    if (!currentOperator) return [];
    return lots.filter((l) =>
      currentOperator.assignedLotIds?.includes(l.id) || l.operatorId === currentOperator.id
    );
  }, [lots, currentOperator]);

  const formatPrice = (usd: number) => {
    if (currency === 'KHR') {
      return `${Math.round(usd * 4000).toLocaleString()} ៛`;
    }
    return `$${usd.toFixed(0)}`;
  };

  const handleSelectPlan = (planId: OperatorPlanType) => {
    if (!currentOperator) return;
    updateOperatorPlan(currentOperator.id, planId);
  };

  return (
    <div className="space-y-6">
      {/* Top Header & Operator Selector */}
      <div className="bg-white p-5 rounded-3xl border border-slate-200/80 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <span className="text-[10px] font-black uppercase tracking-wider text-blue-700 bg-blue-50 px-2 py-0.5 rounded-md">
              Operator SaaS &amp; Commercial Terms
            </span>
            <span className="text-[10px] font-bold bg-amber-100 text-amber-800 px-2 py-0.5 rounded-md border border-amber-300">
              DEMO BENCHMARK DATA
            </span>
          </div>
          <h2 className="text-xl font-bold text-slate-900 mt-1">
            Facility Plan &amp; Monetization Tiers
          </h2>
          <p className="text-xs text-slate-500">
            Free initial onboarding, optional Basic ($8/mo) &amp; Professional ($24/mo) management dashboards, and featured facility promotions.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <div className="flex items-center gap-2">
            <label className="text-xs text-slate-500 font-semibold shrink-0">Operator:</label>
            <select
              value={currentOperatorId}
              onChange={(e) => setCurrentOperatorId(e.target.value)}
              className="bg-slate-100 text-xs font-bold text-slate-800 px-3 py-2 rounded-xl border border-slate-200 outline-none cursor-pointer"
            >
              {operatorAccounts.map((op) => (
                <option key={op.id} value={op.id}>
                  {op.name} ({op.subscriptionPlan.toUpperCase()})
                </option>
              ))}
            </select>
          </div>

          <div className="flex items-center bg-slate-100 rounded-xl p-0.5 text-xs font-semibold">
            <button
              onClick={() => setActiveSubTab('operator_tier')}
              className={`px-3 py-1.5 rounded-lg transition cursor-pointer ${
                activeSubTab === 'operator_tier'
                  ? 'bg-white text-slate-900 shadow-xs font-bold'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Operator Plans
            </button>
            <button
              onClick={() => setActiveSubTab('facility_rules')}
              className={`px-3 py-1.5 rounded-lg transition cursor-pointer ${
                activeSubTab === 'facility_rules'
                  ? 'bg-white text-slate-900 shadow-xs font-bold'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Facility Discounts &amp; Early Booking
            </button>
            <button
              onClick={() => setActiveSubTab('driver_directory')}
              className={`px-3 py-1.5 rounded-lg transition cursor-pointer ${
                activeSubTab === 'driver_directory'
                  ? 'bg-white text-slate-900 shadow-xs font-bold'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Driver Directory
            </button>
          </div>
        </div>
      </div>

      {activeSubTab === 'driver_directory' ? (
        <AdminSubscriptionManagement />
      ) : activeSubTab === 'facility_rules' ? (
        <FacilitySubscriptionRulesView
          currentOperator={currentOperator}
          operatorLots={operatorLots}
          updateLot={updateLot}
          sendCustomAlert={sendCustomAlert}
          savingLotId={savingLotId}
          setSavingLotId={setSavingLotId}
          ruleFeedback={ruleFeedback}
          setRuleFeedback={setRuleFeedback}
        />
      ) : (
        <>
          {/* Driver Free Service & Postponed Premium Clarification Banner */}
          <div className="bg-emerald-50 border border-emerald-200 p-4 rounded-2xl flex items-start gap-3 text-xs text-emerald-950">
            <div className="w-8 h-8 rounded-xl bg-emerald-100 text-emerald-700 flex items-center justify-center shrink-0 mt-0.5">
              <Shield className="w-4 h-4" />
            </div>
            <div className="space-y-0.5">
              <div className="font-extrabold text-emerald-900">
                Core Driver Experience is Always Free · Parking Fees Charged Separately
              </div>
              <p className="text-emerald-800 text-[11px] leading-relaxed">
                Parking search, live turn-by-turn route comparison, basic space booking, and essential Telegram notifications are 100% free for drivers. Drivers only pay the standard parking fee charged by the facility operator. Paid driver memberships are postponed until real user willingness to pay is demonstrated in the market.
              </p>
            </div>
          </div>

          {/* Current Operator Agreement & Pricing Model Card */}
          {currentOperator && (
            <div className="bg-gradient-to-r from-slate-900 via-indigo-950 to-slate-900 text-white p-6 rounded-3xl shadow-sm border border-slate-800 space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-slate-800">
                <div>
                  <div className="text-[10px] font-bold uppercase tracking-wider text-indigo-400">
                    Active Commercial Agreement
                  </div>
                  <h3 className="text-lg font-bold text-white flex items-center gap-2 mt-0.5">
                    <span>{currentOperator.name}</span>
                    <span className="text-xs px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 uppercase font-mono">
                      {currentOperator.status}
                    </span>
                  </h3>
                </div>

                <div className="text-right sm:text-right">
                  <div className="text-[10px] text-slate-400 font-mono">Agreement Reference</div>
                  <div className="text-xs font-mono font-bold text-indigo-300">
                    {currentOperator.agreementRef || 'SPC-AGR-STANDARD'}
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
                {/* Pricing Model */}
                <div className="p-3.5 rounded-xl bg-slate-800/60 border border-slate-700/60">
                  <span className="text-[10px] font-bold uppercase text-slate-400 block mb-1">
                    Agreed Pricing Model
                  </span>
                  <div className="text-sm font-bold text-white capitalize">
                    {currentOperator.pricingModel.replace(/_/g, ' ')}
                  </div>
                  <p className="text-[11px] text-slate-400 mt-1 leading-snug">
                    {currentOperator.pricingModel === 'commission_only' &&
                      'Standard 5% commission on completed bookings; zero monthly subscription fee.'}
                    {currentOperator.pricingModel === 'subscription_only' &&
                      'Flat monthly subscription fee; zero booking commission.'}
                    {currentOperator.pricingModel === 'commission_plus_subscription' &&
                      'Explicitly authorized hybrid contract: standard booking commission plus dashboard subscription.'}
                    {currentOperator.pricingModel === 'custom' &&
                      'Bespoke institutional arrangement with custom contract terms.'}
                  </p>
                </div>

                {/* Booking Commission */}
                <div className="p-3.5 rounded-xl bg-slate-800/60 border border-slate-700/60">
                  <span className="text-[10px] font-bold uppercase text-slate-400 block mb-1">
                    Booking Commission Rate
                  </span>
                  <div className="text-2xl font-black font-mono text-emerald-400">
                    {((currentOperator.commissionRate ?? 0.05) * 100).toFixed(1)}%
                  </div>
                  <span className="text-[11px] text-slate-400 block mt-1">
                    Applies strictly to verified completed driver bookings ($0 on cancelled).
                  </span>
                </div>

                {/* Active SaaS Plan */}
                <div className="p-3.5 rounded-xl bg-slate-800/60 border border-slate-700/60">
                  <span className="text-[10px] font-bold uppercase text-slate-400 block mb-1">
                    Current Dashboard Tier
                  </span>
                  <div className="text-lg font-bold text-indigo-300 capitalize flex items-center gap-2">
                    <span>{currentOperator.subscriptionPlan} Plan</span>
                    {currentOperator.subscriptionPlan !== 'free' && (
                      <span className="text-xs font-mono font-normal text-slate-400">
                        ({currentOperator.subscriptionPlan === 'basic' ? '$8' : '$24'}/mo)
                      </span>
                    )}
                  </div>
                  <span className="text-[11px] text-slate-400 block mt-1">
                    Renewal: {currentOperator.subscriptionRenewalDate || 'No expiration (Free)'}
                  </span>
                </div>
              </div>

              {currentOperator.agreementNotes && (
                <div className="text-[11px] text-slate-400 bg-slate-800/40 p-2.5 rounded-xl border border-slate-700/40">
                  <span className="font-semibold text-slate-300">Contract Notes: </span>
                  {currentOperator.agreementNotes}
                </div>
              )}
            </div>
          )}

          {/* 3 Operator Subscription Tier Cards */}
          <div className="space-y-3">
            <div>
              <h3 className="text-base font-bold text-slate-900">
                Operator Dashboard Subscription Plans
              </h3>
              <p className="text-xs text-slate-500">
                Choose the operational level that fits your facility. Free onboarding with optional reporting and analytics tiers.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6 items-stretch">
              {operatorPlans.map((plan) => {
                const isCurrent = currentOperator?.subscriptionPlan === plan.id;
                const isPro = plan.id === 'pro';
                const isBasic = plan.id === 'basic';

                return (
                  <div
                    key={plan.id}
                    className={`rounded-3xl p-6 flex flex-col justify-between transition border ${
                      isCurrent
                        ? 'bg-white border-2 border-indigo-600 shadow-md ring-2 ring-indigo-600/10'
                        : isPro
                        ? 'bg-white border-slate-200 hover:border-slate-300 shadow-sm'
                        : 'bg-white border-slate-200 hover:border-slate-300 shadow-xs'
                    }`}
                  >
                    <div>
                      {/* Plan Header */}
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-black uppercase tracking-wider text-slate-400">
                          {plan.id === 'free' ? 'Zero Cost' : plan.id === 'basic' ? 'Growth' : 'Enterprise'}
                        </span>
                        {isCurrent && (
                          <span className="text-[10px] font-black uppercase tracking-wider bg-indigo-50 text-indigo-700 px-2 py-0.5 rounded-full border border-indigo-200">
                            Current Active Plan
                          </span>
                        )}
                      </div>

                      <h4 className="text-xl font-black text-slate-900 mt-2">{plan.name}</h4>
                      <p className="text-xs text-slate-500 mt-1.5 min-h-[32px] leading-relaxed">
                        {plan.description}
                      </p>

                      {/* Pricing */}
                      <div className="my-5 pb-5 border-b border-slate-100">
                        <div className="flex items-baseline gap-1">
                          <span className="text-4xl font-black text-slate-900 tracking-tight font-mono">
                            {formatPrice(plan.monthlyPrice)}
                          </span>
                          <span className="text-xs font-semibold text-slate-500">
                            {plan.monthlyPrice === 0 ? 'forever' : '/ month'}
                          </span>
                        </div>
                        <span className="text-[11px] text-slate-400 mt-0.5 block">
                          {plan.id === 'free'
                            ? 'Free initial listing and onboarding'
                            : 'Test pricing configurable by Admin'}
                        </span>
                      </div>

                      {/* Verified Implemented Features List */}
                      <div className="space-y-2.5">
                        <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block">
                          Included Features:
                        </span>
                        <ul className="space-y-2 text-xs text-slate-700">
                          {plan.features.map((feature, idx) => (
                            <li key={idx} className="flex items-start gap-2">
                              <div className="w-4 h-4 rounded-full bg-emerald-100 text-emerald-700 flex items-center justify-center shrink-0 mt-0.5">
                                <Check className="w-2.5 h-2.5 stroke-[3]" />
                              </div>
                              <span className="leading-snug text-[11px]">{feature}</span>
                            </li>
                          ))}
                        </ul>
                      </div>
                    </div>

                    {/* Action Button */}
                    <div className="pt-6 mt-6 border-t border-slate-100">
                      <button
                        onClick={() => handleSelectPlan(plan.id)}
                        disabled={isCurrent}
                        className={`w-full py-2.5 px-4 rounded-xl font-bold text-xs uppercase tracking-wider transition cursor-pointer flex items-center justify-center gap-2 ${
                          isCurrent
                            ? 'bg-slate-100 text-slate-400 cursor-default'
                            : isPro
                            ? 'bg-indigo-600 hover:bg-indigo-700 text-white shadow-xs'
                            : 'bg-slate-900 hover:bg-slate-800 text-white'
                        }`}
                      >
                        <span>
                          {isCurrent
                            ? 'Active Tier'
                            : plan.id === 'free'
                            ? 'Switch to Free ($0)'
                            : `Select ${plan.name} (${formatPrice(plan.monthlyPrice)}/mo)`}
                        </span>
                        {!isCurrent && <ArrowRight className="w-3.5 h-3.5" />}
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Promoted / Featured Parking Listings Section ($5–$20/mo) */}
          <div className="bg-white rounded-3xl p-6 border border-slate-200/80 shadow-xs space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <div className="flex items-center gap-1.5 text-amber-700 font-bold text-xs">
                  <Sparkles className="w-4 h-4 text-amber-500" />
                  <span>Promoted Parking Listings (Optional Add-on)</span>
                </div>
                <h3 className="text-base font-extrabold text-slate-900 mt-0.5">
                  Boost Your Facility Visibility on Driver Search
                </h3>
                <p className="text-xs text-slate-500">
                  Test price: ${promotedListingDefaultPrice}/month (standard test range $5–$20/mo). Featured facilities appear highlighted in driver search without misrepresenting distance or capacity.
                </p>
              </div>
            </div>

            <div className="divide-y divide-slate-100 text-xs">
              {operatorLots.length === 0 ? (
                <div className="py-4 text-center text-slate-400">
                  No parking facilities assigned to this operator.
                </div>
              ) : (
                operatorLots.map((lot) => {
                  const promo = promotedListings.find(
                    (p) => p.lotId === lot.id && (p.status === 'active' || p.status === 'pending_approval')
                  );
                  const isPromoted = lot.isPromoted || promo?.status === 'active';

                  return (
                    <div key={lot.id} className="py-3 flex items-center justify-between gap-4">
                      <div className="flex items-center gap-3">
                        <img
                          src={lot.imageUrl}
                          alt={lot.name}
                          className="w-12 h-12 rounded-xl object-cover shrink-0 border border-slate-200"
                        />
                        <div>
                          <div className="font-bold text-slate-900 flex items-center gap-2">
                            <span>{lot.name}</span>
                            {isPromoted && (
                              <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-100 text-amber-800 border border-amber-300 flex items-center gap-1">
                                <Sparkles className="w-2.5 h-2.5 text-amber-600" />
                                Featured Active
                              </span>
                            )}
                            {promo?.status === 'pending_approval' && (
                              <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-blue-100 text-blue-800">
                                Pending Approval
                              </span>
                            )}
                          </div>
                          <div className="text-[11px] text-slate-500 mt-0.5">
                            {lot.district} · {lot.totalSpaces} spaces · Rate: ${lot.hourlyRate.toFixed(2)}/hr
                          </div>
                        </div>
                      </div>

                      <div className="flex items-center gap-2">
                        <span className="text-xs font-mono font-bold text-slate-700">
                          ${promotedListingDefaultPrice}/mo
                        </span>
                        <button
                          onClick={() => toggleLotPromotion(lot.id, promotedListingDefaultPrice)}
                          className={`px-3 py-1.5 rounded-xl text-xs font-bold transition cursor-pointer ${
                            isPromoted
                              ? 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                              : 'bg-amber-500 hover:bg-amber-600 text-white shadow-xs'
                          }`}
                        >
                          {isPromoted ? 'Remove Promotion' : '+ Promote Lot'}
                        </button>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </div>

          {/* Billing History & Invoices Section */}
          <div className="bg-white p-6 rounded-3xl border border-slate-200/80 shadow-xs space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 border-b border-slate-100">
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-xl bg-emerald-50 text-[#0D6B4E] flex items-center justify-center shrink-0">
                  <Receipt className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-base font-bold text-slate-900">
                    Subscription Billing History &amp; Invoices
                  </h3>
                  <p className="text-xs text-slate-500">
                    Official tax invoices and payment receipts for your facility SaaS dashboard subscription.
                  </p>
                </div>
              </div>

              {currentOperator?.billingHistory && currentOperator.billingHistory.length > 0 && (
                <span className="text-xs font-semibold px-2.5 py-1 rounded-full bg-slate-100 text-slate-700">
                  {currentOperator.billingHistory.length} Invoices on Record
                </span>
              )}
            </div>

            {(!currentOperator?.billingHistory || currentOperator.billingHistory.length === 0) ? (
              <div className="py-8 text-center bg-slate-50 rounded-2xl border border-dashed border-slate-200">
                <Receipt className="w-8 h-8 text-slate-400 mx-auto mb-2 opacity-50" />
                <div className="text-xs font-bold text-slate-700">No subscription invoices yet</div>
                <p className="text-[11px] text-slate-500 mt-1 max-w-sm mx-auto">
                  {currentOperator?.subscriptionPlan === 'free'
                    ? 'You are currently on the Free Operator Tier ($0/month). Invoices will appear here if you upgrade to Basic or Pro.'
                    : 'Your initial invoice is currently processing and will be visible shortly.'}
                </p>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-xs text-left">
                  <thead className="bg-slate-50 text-slate-500 font-bold uppercase text-[10px] tracking-wider border-y border-slate-100">
                    <tr>
                      <th className="py-3 px-3">Invoice #</th>
                      <th className="py-3 px-3">Plan &amp; Period</th>
                      <th className="py-3 px-3">Amount</th>
                      <th className="py-3 px-3">Payment Method</th>
                      <th className="py-3 px-3">Paid Date</th>
                      <th className="py-3 px-3">Status</th>
                      <th className="py-3 px-3 text-right">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 font-medium">
                    {currentOperator.billingHistory.map((inv) => (
                      <tr key={inv.id} className="hover:bg-slate-50/60 transition">
                        <td className="py-3.5 px-3 font-mono font-bold text-slate-900">
                          {inv.invoiceNumber}
                        </td>
                        <td className="py-3.5 px-3">
                          <div className="font-semibold text-slate-900">{inv.planName}</div>
                          <div className="text-[11px] text-slate-500 flex items-center gap-1 mt-0.5">
                            <Clock className="w-3 h-3 text-slate-400" />
                            <span>{inv.billingPeriod}</span>
                          </div>
                        </td>
                        <td className="py-3.5 px-3 font-mono font-bold text-slate-900">
                          {formatPrice(inv.amount)}
                        </td>
                        <td className="py-3.5 px-3">
                          <div className="text-slate-800">{inv.paymentMethod}</div>
                          {inv.receiptNumber && (
                            <div className="text-[10px] text-slate-400 font-mono">
                              Ref: {inv.receiptNumber}
                            </div>
                          )}
                        </td>
                        <td className="py-3.5 px-3 text-slate-600">
                          {new Date(inv.paidAt).toLocaleDateString('en-US', {
                            year: 'numeric',
                            month: 'short',
                            day: 'numeric'
                          })}
                        </td>
                        <td className="py-3.5 px-3">
                          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-emerald-100 text-emerald-800 border border-emerald-300">
                            <CheckCircle2 className="w-3 h-3 text-emerald-600" />
                            Paid
                          </span>
                        </td>
                        <td className="py-3.5 px-3 text-right">
                          <button
                            onClick={() => setSelectedInvoice(inv)}
                            className="px-2.5 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 font-semibold text-[11px] transition cursor-pointer flex items-center gap-1 ml-auto"
                          >
                            <Receipt className="w-3.5 h-3.5 text-slate-500" />
                            <span>Receipt</span>
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </>
      )}

      {/* Invoice Receipt Modal */}
      {selectedInvoice && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-xs p-4">
          <div className="bg-white rounded-3xl max-w-lg w-full p-6 shadow-2xl border border-slate-100 space-y-5 animate-in fade-in zoom-in-95 duration-150">
            {/* Header */}
            <div className="flex items-start justify-between pb-4 border-b border-slate-100">
              <div>
                <div className="flex items-center gap-2">
                  <span className="text-[10px] font-mono uppercase tracking-wider text-[#0D6B4E] bg-emerald-50 px-2 py-0.5 rounded font-black">
                    Official Tax Receipt
                  </span>
                  <span className="text-[10px] font-bold text-emerald-700 bg-emerald-100 px-2 py-0.5 rounded-full">
                    PAID
                  </span>
                </div>
                <h4 className="text-lg font-bold text-slate-900 mt-1">
                  Smart Parking Platform KH
                </h4>
                <p className="text-[11px] text-slate-500">
                  Phnom Penh, Kingdom of Cambodia · Tax ID: K001-90223847
                </p>
              </div>
              <button
                onClick={() => setSelectedInvoice(null)}
                className="w-8 h-8 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-600 flex items-center justify-center font-bold text-sm cursor-pointer transition"
              >
                ✕
              </button>
            </div>

            {/* Receipt Details Box */}
            <div className="bg-slate-50 p-4 rounded-2xl border border-slate-200/80 space-y-3 text-xs">
              <div className="grid grid-cols-2 gap-3 pb-3 border-b border-slate-200/60">
                <div>
                  <span className="text-[10px] font-bold uppercase text-slate-400 block">Billed To</span>
                  <div className="font-bold text-slate-900">{currentOperator?.company || currentOperator?.name}</div>
                  <div className="text-[11px] text-slate-500">{currentOperator?.email}</div>
                  <div className="text-[11px] text-slate-500">{currentOperator?.phone}</div>
                </div>
                <div className="text-right">
                  <span className="text-[10px] font-bold uppercase text-slate-400 block">Invoice Number</span>
                  <div className="font-mono font-bold text-slate-900">{selectedInvoice.invoiceNumber}</div>
                  <span className="text-[10px] font-bold uppercase text-slate-400 block mt-2">Date Paid</span>
                  <div className="text-slate-700">
                    {new Date(selectedInvoice.paidAt).toLocaleString('en-US', {
                      dateStyle: 'medium',
                      timeStyle: 'short'
                    })}
                  </div>
                </div>
              </div>

              {/* Line items */}
              <div className="space-y-1.5 pt-1">
                <div className="flex items-center justify-between font-semibold text-slate-900">
                  <span>{selectedInvoice.planName}</span>
                  <span className="font-mono">{formatPrice(selectedInvoice.amount)}</span>
                </div>
                <div className="text-[11px] text-slate-500 flex items-center justify-between">
                  <span>Billing Cycle: {selectedInvoice.billingPeriod}</span>
                  <span>1 Month</span>
                </div>
                <div className="text-[11px] text-slate-500 flex items-center justify-between">
                  <span>Payment Gateway: {selectedInvoice.paymentMethod}</span>
                  <span className="font-mono">{selectedInvoice.receiptNumber}</span>
                </div>
              </div>

              <div className="pt-3 border-t border-slate-200/80 flex items-center justify-between font-bold text-slate-900">
                <span className="text-sm">Total Paid</span>
                <span className="text-base font-mono text-[#0D6B4E]">
                  {formatPrice(selectedInvoice.amount)}
                </span>
              </div>
            </div>

            {/* Action buttons */}
            <div className="flex items-center justify-end gap-3 pt-2">
              <button
                onClick={() => setSelectedInvoice(null)}
                className="px-4 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold cursor-pointer transition"
              >
                Close
              </button>
              <button
                onClick={() => window.print()}
                className="px-4 py-2 rounded-xl bg-[#0D6B4E] hover:bg-[#0A563E] text-white text-xs font-bold shadow-xs flex items-center gap-1.5 cursor-pointer transition"
              >
                <Printer className="w-3.5 h-3.5" />
                <span>Print Receipt</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

interface FacilitySubscriptionRulesViewProps {
  currentOperator: any;
  operatorLots: any[];
  updateLot: (id: string, updates: any) => void;
  sendCustomAlert: (title: string, message: string, type?: any) => void;
  savingLotId: string | null;
  setSavingLotId: (id: string | null) => void;
  ruleFeedback: { lotId: string; type: 'success' | 'error'; message: string } | null;
  setRuleFeedback: (fb: { lotId: string; type: 'success' | 'error'; message: string } | null) => void;
}

const FacilitySubscriptionRulesView: React.FC<FacilitySubscriptionRulesViewProps> = ({
  currentOperator,
  operatorLots,
  updateLot,
  sendCustomAlert,
  savingLotId,
  setSavingLotId,
  ruleFeedback,
  setRuleFeedback
}) => {
  const [lotFormStates, setLotFormStates] = useState<Record<string, {
    supportsEarlyAccess: boolean;
    earlyAccessMinutes: number;
    premiumDiscountEligible: boolean;
    premiumDiscountPercent: number;
  }>>(() => {
    const map: Record<string, any> = {};
    operatorLots.forEach((l) => {
      map[l.id] = {
        supportsEarlyAccess: l.supportsEarlyAccess ?? true,
        earlyAccessMinutes: l.earlyAccessMinutes ?? 15,
        premiumDiscountEligible: l.premiumDiscountEligible ?? true,
        premiumDiscountPercent: l.premiumDiscountPercent ?? 8,
      };
    });
    return map;
  });

  const handleToggleEarlyAccess = (lotId: string) => {
    setLotFormStates((prev) => ({
      ...prev,
      [lotId]: {
        ...prev[lotId],
        supportsEarlyAccess: !prev[lotId]?.supportsEarlyAccess,
      },
    }));
  };

  const handleToggleDiscount = (lotId: string) => {
    setLotFormStates((prev) => ({
      ...prev,
      [lotId]: {
        ...prev[lotId],
        premiumDiscountEligible: !prev[lotId]?.premiumDiscountEligible,
      },
    }));
  };

  const handlePercentChange = (lotId: string, percent: number) => {
    setLotFormStates((prev) => ({
      ...prev,
      [lotId]: {
        ...prev[lotId],
        premiumDiscountPercent: percent,
      },
    }));
  };

  const handleSaveRule = async (lot: any) => {
    const state = lotFormStates[lot.id] || {
      supportsEarlyAccess: lot.supportsEarlyAccess ?? true,
      earlyAccessMinutes: 15,
      premiumDiscountEligible: lot.premiumDiscountEligible ?? true,
      premiumDiscountPercent: 8,
    };

    setSavingLotId(lot.id);
    setRuleFeedback(null);

    try {
      const token = localStorage.getItem('spc_auth_token');
      const res = await fetch('/api/subscriptions/operator/rules/update', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: JSON.stringify({
          lotId: lot.id,
          discountEnabled: state.premiumDiscountEligible,
          discountPercent: state.premiumDiscountPercent,
          supportsEarlyAccess: state.supportsEarlyAccess,
          earlyAccessMinutes: state.earlyAccessMinutes,
        }),
      });

      const data = await res.json();
      if (res.ok && data.success) {
        updateLot(lot.id, {
          supportsEarlyAccess: state.supportsEarlyAccess,
          earlyAccessMinutes: state.earlyAccessMinutes,
          premiumDiscountEligible: state.premiumDiscountEligible,
          premiumDiscountPercent: state.premiumDiscountPercent,
        });

        setRuleFeedback({
          lotId: lot.id,
          type: 'success',
          message: data.message || `Rules saved successfully for ${lot.name}.`,
        });

        sendCustomAlert(
          'Facility Benefits Saved',
          `Subscriber discounts (${state.premiumDiscountPercent}%) and priority access updated for ${lot.name}.`,
          'system'
        );
      } else {
        setRuleFeedback({
          lotId: lot.id,
          type: 'error',
          message: data.error || 'Failed to update facility rules. Access check failed.',
        });
      }
    } catch (e: any) {
      setRuleFeedback({
        lotId: lot.id,
        type: 'error',
        message: e?.message || 'Network error saving facility rules.',
      });
    } finally {
      setSavingLotId(null);
    }
  };

  return (
    <div className="space-y-6">
      <div className="bg-white p-6 rounded-3xl border border-slate-200/80 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <span className="text-[10px] font-black uppercase tracking-wider text-emerald-800 bg-emerald-50 px-2 py-0.5 rounded-md border border-emerald-200">
              Operator Facility Access Controls
            </span>
          </div>
          <h3 className="text-lg font-black text-slate-900 mt-1">
            {currentOperator?.name} Facilities — Subscription Benefits &amp; Discount Rates
          </h3>
          <p className="text-xs text-slate-500">
            Configure exclusive early booking windows (15m) and member discount percentages (5–10%) for each facility you manage.
          </p>
        </div>
        <div className="text-right">
          <span className="text-xs font-mono font-bold text-slate-600 bg-slate-100 px-3 py-1.5 rounded-xl block">
            {operatorLots.length} Assigned Facilities
          </span>
        </div>
      </div>

      <div className="bg-amber-50 border border-amber-200 p-4 rounded-2xl text-xs text-amber-950 flex items-start gap-3">
        <div className="w-8 h-8 rounded-xl bg-amber-100 text-amber-800 flex items-center justify-center shrink-0 mt-0.5">
          <Shield className="w-4 h-4" />
        </div>
        <div className="space-y-0.5">
          <span className="font-extrabold text-amber-900 text-xs block">
            Strict Operator Tenancy Security Active
          </span>
          <p className="text-amber-800 text-[11px] leading-relaxed">
            Per platform architecture, parking operators can strictly manage facilities registered under their account. Cross-tenant tampering attempts are recorded in the audit log and rejected with 403 Forbidden.
          </p>
        </div>
      </div>

      {operatorLots.length === 0 ? (
        <div className="bg-white p-8 rounded-3xl border border-slate-200 text-center text-xs text-slate-500">
          No parking facilities currently assigned to {currentOperator?.name}. Select another operator or assign facilities in Admin mode.
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {operatorLots.map((lot) => {
            const state = lotFormStates[lot.id] || {
              supportsEarlyAccess: lot.supportsEarlyAccess ?? true,
              earlyAccessMinutes: 15,
              premiumDiscountEligible: lot.premiumDiscountEligible ?? true,
              premiumDiscountPercent: 8,
            };
            const feedback = ruleFeedback?.lotId === lot.id ? ruleFeedback : null;

            return (
              <div
                key={lot.id}
                className="bg-white rounded-3xl p-6 border border-slate-200/90 shadow-xs space-y-5 flex flex-col justify-between"
              >
                <div className="space-y-4">
                  <div className="flex items-start justify-between gap-3 pb-3 border-b border-slate-100">
                    <div>
                      <span className="text-[10px] font-mono uppercase tracking-wider text-slate-400">
                        {lot.id} · {lot.district}
                      </span>
                      <h4 className="font-bold text-slate-900 text-base">{lot.name}</h4>
                      <span className="text-xs font-mono font-semibold text-slate-600">
                        Base Rate: ${lot.hourlyRate.toFixed(2)}/hr · {lot.totalSpaces} Bays
                      </span>
                    </div>
                    <span className="px-2.5 py-1 rounded-xl text-[10px] font-bold bg-slate-100 text-slate-700">
                      {lot.category}
                    </span>
                  </div>

                  {feedback && (
                    <div className={`p-3 rounded-2xl text-xs font-semibold ${
                      feedback.type === 'success'
                        ? 'bg-emerald-50 text-emerald-800 border border-emerald-200'
                        : 'bg-rose-50 text-rose-800 border border-rose-200'
                    }`}>
                      {feedback.message}
                    </div>
                  )}

                  {/* Priority Booking Control */}
                  <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 space-y-2">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <Clock className="w-4 h-4 text-amber-600" />
                        <div>
                          <span className="font-bold text-xs text-slate-900 block">
                            Priority Early Booking Access
                          </span>
                          <span className="text-[11px] text-slate-500">
                            15-minute exclusive early booking window for Premium members.
                          </span>
                        </div>
                      </div>
                      <input
                        type="checkbox"
                        checked={state.supportsEarlyAccess}
                        onChange={() => handleToggleEarlyAccess(lot.id)}
                        className="w-4 h-4 text-emerald-600 rounded cursor-pointer"
                      />
                    </div>
                    {state.supportsEarlyAccess && (
                      <div className="pt-2 border-t border-slate-200/80 text-[11px] text-amber-900 font-semibold flex items-center justify-between">
                        <span>Early Booking Window:</span>
                        <span className="font-mono font-bold bg-amber-100 px-2 py-0.5 rounded">
                          {state.earlyAccessMinutes} Minutes Before General
                        </span>
                      </div>
                    )}
                  </div>

                  {/* Discount Rate Control (5% - 10%) */}
                  <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 space-y-3">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <Sparkles className="w-4 h-4 text-emerald-600" />
                        <div>
                          <span className="font-bold text-xs text-slate-900 block">
                            Premium Member Parking Discount
                          </span>
                          <span className="text-[11px] text-slate-500">
                            Configurable 5% to 10% discount on driver reservations.
                          </span>
                        </div>
                      </div>
                      <input
                        type="checkbox"
                        checked={state.premiumDiscountEligible}
                        onChange={() => handleToggleDiscount(lot.id)}
                        className="w-4 h-4 text-emerald-600 rounded cursor-pointer"
                      />
                    </div>

                    {state.premiumDiscountEligible && (
                      <div className="space-y-2 pt-2 border-t border-slate-200/80">
                        <div className="flex items-center justify-between text-xs font-semibold">
                          <span className="text-slate-600">Configured Discount Rate:</span>
                          <span className="font-mono font-black text-emerald-700 text-sm">
                            {state.premiumDiscountPercent}% OFF
                          </span>
                        </div>
                        <div className="grid grid-cols-6 gap-1">
                          {[5, 6, 7, 8, 9, 10].map((pct) => (
                            <button
                              key={pct}
                              type="button"
                              onClick={() => handlePercentChange(lot.id, pct)}
                              className={`py-1.5 rounded-xl text-xs font-bold transition cursor-pointer ${
                                state.premiumDiscountPercent === pct
                                  ? 'bg-emerald-600 text-white shadow-xs'
                                  : 'bg-white text-slate-700 hover:bg-slate-100 border border-slate-200'
                              }`}
                            >
                              {pct}%
                            </button>
                          ))}
                        </div>
                        <div className="text-[11px] text-slate-500 font-mono flex items-center justify-between pt-1">
                          <span>Hourly with Discount:</span>
                          <span className="font-bold text-emerald-700">
                            ${(lot.hourlyRate * (1 - state.premiumDiscountPercent / 100)).toFixed(2)}/hr
                          </span>
                        </div>
                      </div>
                    )}
                  </div>
                </div>

                <div className="pt-3 border-t border-slate-100 flex items-center justify-end">
                  <button
                    type="button"
                    onClick={() => handleSaveRule(lot)}
                    disabled={savingLotId === lot.id}
                    className="px-5 py-2.5 rounded-2xl bg-slate-900 hover:bg-slate-800 text-white font-bold text-xs uppercase tracking-wider transition shadow-sm cursor-pointer disabled:opacity-50 flex items-center gap-1.5"
                  >
                    {savingLotId === lot.id ? (
                      <span>Saving Rules...</span>
                    ) : (
                      <>
                        <Check className="w-3.5 h-3.5 text-emerald-400" />
                        <span>Save Facility Rules</span>
                      </>
                    )}
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
