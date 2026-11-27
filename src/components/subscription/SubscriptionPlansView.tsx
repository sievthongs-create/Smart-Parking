import React, { useMemo, useState } from 'react';
import { SUBSCRIPTION_PLANS, COMPARISON_ROWS } from '../../data/subscriptionPlans';
import { SubscriptionPlanDefinition } from '../../types';
import { useParking } from '../../context/ParkingContext';
import {
  Check,
  ShieldCheck,
  ArrowRight,
  CheckCircle2,
  Calculator,
  Clock,
  Tag,
} from 'lucide-react';

interface SubscriptionPlansViewProps {
  onSelectPlan: (plan: SubscriptionPlanDefinition) => void;
  onOpenMySubscription?: () => void;
}

const KHR_PER_USD = 4000;

export const SubscriptionPlansView: React.FC<SubscriptionPlansViewProps> = ({
  onSelectPlan,
  onOpenMySubscription,
}) => {
  const { userSubscription } = useParking();

  const isPaidActiveSubscriber = Boolean(
    userSubscription && userSubscription.status === 'active' && userSubscription.planType !== 'free'
  );

  // Interactive Savings Estimator state
  const [tripsPerWeek, setTripsPerWeek] = useState<number>(5);
  const [hoursPerTrip, setHoursPerTrip] = useState<number>(3);
  const [hourlyRateUsd, setHourlyRateUsd] = useState<number>(1.0);

  const estimator = useMemo(() => {
    const monthlyHours = tripsPerWeek * 4.33 * hoursPerTrip;
    const baseMonthlySpend = monthlyHours * hourlyRateUsd;
    const monthlyPassCost = 7.99;
    const monthlyDiscountSavings = baseMonthlySpend * 0.08;
    const monthlyNetSavings = monthlyDiscountSavings - monthlyPassCost;

    const yearlyEffectiveMonthlyCost = 59.99 / 12;
    const yearlyDiscountSavingsMonthly = baseMonthlySpend * 0.1;
    const yearlyNetMonthlySavings = yearlyDiscountSavingsMonthly - yearlyEffectiveMonthlyCost;

    const weeklyEffectiveMonthlyCost = 2.99 * 4.33;
    const weeklyDiscountSavingsMonthly = baseMonthlySpend * 0.05;

    let recommendedPlanId: 'free' | 'weekly' | 'monthly' | 'yearly' = 'free';
    if (baseMonthlySpend >= 65) {
      recommendedPlanId = 'yearly';
    } else if (baseMonthlySpend >= 28) {
      recommendedPlanId = 'monthly';
    } else if (tripsPerWeek >= 2) {
      recommendedPlanId = 'weekly';
    }

    return {
      baseMonthlySpend,
      monthlyDiscountSavings,
      monthlyNetSavings,
      yearlyDiscountSavingsMonthly,
      yearlyNetMonthlySavings,
      weeklyDiscountSavingsMonthly,
      weeklyEffectiveMonthlyCost,
      recommendedPlanId,
    };
  }, [tripsPerWeek, hoursPerTrip, hourlyRateUsd]);

  const recommendedPlan = useMemo(
    () => SUBSCRIPTION_PLANS.find((p) => p.id === estimator.recommendedPlanId) || SUBSCRIPTION_PLANS[2],
    [estimator.recommendedPlanId]
  );

  return (
    <div className="space-y-10 pb-10">
      {/* Executive Intro & Fair-Policy Strip (Unboxed, No Stacked Banners) */}
      <section className="space-y-6">
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
          <div className="max-w-2xl space-y-2">
            <h2 className="text-xl sm:text-2xl font-bold text-slate-900 tracking-tight text-balance">
              Measurable parking savings and 15-minute priority access across Phnom Penh
            </h2>
            <p className="text-sm text-slate-600 leading-relaxed">
              Core search, live maps, and standard bookings remain free forever. Upgrade only when priority bays, partner garage discounts, and automated Telegram alerts save you more than the pass fee.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3 text-xs shrink-0">
            {isPaidActiveSubscriber && userSubscription ? (
              <div className="flex items-center gap-3 px-4 py-2.5 rounded-lg bg-white border border-slate-200">
                <CheckCircle2 className="w-4 h-4 text-[#0D6B4E] shrink-0" />
                <div className="text-slate-700">
                  <span className="font-semibold text-slate-900">{userSubscription.planName}</span>
                  <span className="mx-1.5 text-slate-300" aria-hidden="true">·</span>
                  <span className="font-mono tabular-nums text-slate-500">
                    Exp {new Date(userSubscription.expirationDate).toLocaleDateString()}
                  </span>
                </div>
                {onOpenMySubscription && (
                  <button
                    type="button"
                    onClick={onOpenMySubscription}
                    className="ml-1 text-[#0D6B4E] hover:text-emerald-900 font-semibold whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    Manage Pass →
                  </button>
                )}
              </div>
            ) : (
              <div className="flex items-center gap-2 px-3.5 py-2 rounded-lg bg-white border border-slate-200 text-slate-600">
                <ShieldCheck className="w-4 h-4 text-slate-500 shrink-0" />
                <span>Current tier: <strong className="font-semibold text-slate-900">Free Driver</strong></span>
                <span className="text-slate-300" aria-hidden="true">·</span>
                <span className="font-mono tabular-nums">$0.00</span>
              </div>
            )}
          </div>
        </div>

        {/* 3-Column Hairline Policy Strip (Replaces Double Stacked Banners) */}
        <div className="grid grid-cols-1 md:grid-cols-3 bg-white border border-slate-200 rounded-xl divide-y md:divide-y-0 md:divide-x divide-slate-200">
          <div className="p-4 flex items-start gap-3">
            <ShieldCheck className="w-4 h-4 text-[#0D6B4E] shrink-0 mt-0.5" />
            <div className="space-y-0.5">
              <div className="text-xs font-semibold text-slate-900">Core Tools Always Free</div>
              <p className="text-xs text-slate-500 leading-relaxed">
                Maps, live bay counts, route comparisons, and standard published-rate bookings never require a paid pass.
              </p>
            </div>
          </div>
          <div className="p-4 flex items-start gap-3">
            <Clock className="w-4 h-4 text-[#0D6B4E] shrink-0 mt-0.5" />
            <div className="space-y-0.5">
              <div className="text-xs font-semibold text-slate-900">Fixed Billing Windows</div>
              <p className="text-xs text-slate-500 leading-relaxed">
                7, 30, or 365 full days from activation. Auto-renewal is opt-in and can be paused without losing paid days.
              </p>
            </div>
          </div>
          <div className="p-4 flex items-start gap-3">
            <Tag className="w-4 h-4 text-[#0D6B4E] shrink-0 mt-0.5" />
            <div className="space-y-0.5">
              <div className="text-xs font-semibold text-slate-900">Verified Capacity &amp; Discounts</div>
              <p className="text-xs text-slate-500 leading-relaxed">
                Early-access priority respects real bay sensors; 5–10% member discounts apply automatically at checkout.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* 4-Column Subscription Tier Grid */}
      <section aria-label="Subscription plans" className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5 items-stretch">
        {SUBSCRIPTION_PLANS.map((plan) => {
          const isFree = plan.id === 'free';
          const isPopular = Boolean(plan.popular);
          const isYearly = plan.id === 'yearly';
          const isCurrentPlan =
            (isFree && !isPaidActiveSubscriber) ||
            (isPaidActiveSubscriber && userSubscription?.planType === plan.id);
          const khrAmount = Math.round(plan.price * KHR_PER_USD).toLocaleString();

          return (
            <div
              key={plan.id}
              className={`rounded-xl flex flex-col justify-between transition-colors ${
                isPopular
                  ? 'bg-white border-2 border-[#0D6B4E] shadow-sm'
                  : isCurrentPlan
                  ? 'bg-white border border-slate-300'
                  : 'bg-white border border-slate-200 hover:border-slate-300'
              }`}
            >
              {/* Integrated Top Tier Accent Bar (No Floating Pills) */}
              {isPopular ? (
                <div className="px-5 py-2 bg-[#0D6B4E] text-white rounded-t-[10px] flex items-center justify-between text-[11px] font-semibold">
                  <span>Most Popular</span>
                  <span className="text-emerald-100">8% Garage Discount</span>
                </div>
              ) : isYearly ? (
                <div className="px-5 py-2 bg-slate-900 text-white rounded-t-[11px] flex items-center justify-between text-[11px] font-semibold">
                  <span>Best Annual Value</span>
                  <span className="text-emerald-400">37% Off Monthly</span>
                </div>
              ) : (
                <div className="px-5 py-2 bg-slate-50 border-b border-slate-100 rounded-t-[11px] flex items-center justify-between text-[11px] font-medium text-slate-500">
                  <span>{plan.audience || 'Standard'}</span>
                  {isCurrentPlan && (
                    <span className="font-semibold text-slate-800">Active Plan</span>
                  )}
                </div>
              )}

              <div className="p-5 flex-1 flex flex-col justify-between space-y-5">
                <div className="space-y-4">
                  {/* Name & Audience */}
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <h3 className="text-base font-bold text-slate-900">{plan.name}</h3>
                      <span className="text-xs font-mono tabular-nums text-slate-500 whitespace-nowrap shrink-0">
                        {isFree ? 'Lifetime' : `${plan.durationDays}d`}
                      </span>
                    </div>
                    <p className="text-xs text-slate-500 mt-1 leading-relaxed min-h-[36px]">
                      {plan.description}
                    </p>
                  </div>

                  {/* Price Block */}
                  <div className="pb-4 border-b border-slate-100">
                    <div className="flex items-baseline gap-1.5">
                      <span className="text-3xl font-bold tracking-tight text-slate-900 font-mono tabular-nums">
                        ${plan.price.toFixed(2)}
                      </span>
                      <span className="text-xs font-medium text-slate-500">
                        {isFree
                          ? '/ forever'
                          : plan.id === 'weekly'
                          ? '/ 7 days'
                          : plan.id === 'monthly'
                          ? '/ 30 days'
                          : '/ 365 days'}
                      </span>
                    </div>
                    <div className="mt-1.5 flex items-center justify-between text-[11px] font-mono tabular-nums text-slate-500">
                      <span>{plan.dailyEquivalent}</span>
                      {!isFree && <span>≈ {khrAmount} KHR</span>}
                    </div>
                    {plan.savingsText && (
                      <div className={`mt-1.5 text-xs font-semibold ${isFree ? 'text-slate-500' : 'text-[#0D6B4E]'}`}>
                        {plan.savingsText}
                      </div>
                    )}
                  </div>

                  {/* Key Limits Summary */}
                  <div className="grid grid-cols-2 gap-2 text-[11px] bg-slate-50 rounded-lg p-2.5 border border-slate-100">
                    <div>
                      <span className="text-slate-400 block">Bay Discount</span>
                      <span className="font-semibold text-slate-900 font-mono tabular-nums">
                        {plan.parkingDiscountPercent ? `${plan.parkingDiscountPercent}% off` : '0%'}
                      </span>
                    </div>
                    <div>
                      <span className="text-slate-400 block">Favorites</span>
                      <span className="font-semibold text-slate-900 font-mono tabular-nums">
                        {plan.favoriteLocationsLimit && plan.favoriteLocationsLimit >= 999
                          ? 'Unlimited'
                          : `${plan.favoriteLocationsLimit || 1} lot${(plan.favoriteLocationsLimit || 1) > 1 ? 's' : ''}`}
                      </span>
                    </div>
                  </div>

                  {/* Included Features */}
                  <ul className="space-y-2 text-xs text-slate-600">
                    {plan.features.map((feature, idx) => (
                      <li key={idx} className="flex items-start gap-2">
                        <Check className="w-3.5 h-3.5 text-[#0D6B4E] shrink-0 mt-0.5 stroke-[2.5]" />
                        <span className="leading-snug">{feature}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                {/* Single-Line CTA */}
                <div className="pt-2">
                  {isFree ? (
                    <button
                      type="button"
                      disabled={!isPaidActiveSubscriber}
                      onClick={() => {
                        if (isPaidActiveSubscriber && onOpenMySubscription) {
                          onOpenMySubscription();
                        }
                      }}
                      className="w-full py-2.5 px-4 rounded-lg text-xs font-semibold border border-slate-200 bg-slate-50 text-slate-600 disabled:text-slate-400 disabled:cursor-default hover:bg-slate-100 transition-colors whitespace-nowrap shrink-0 flex items-center justify-center gap-1.5 cursor-pointer"
                    >
                      <span>{isPaidActiveSubscriber ? 'Manage Active Pass' : 'Current Free Plan'}</span>
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => (isCurrentPlan && onOpenMySubscription ? onOpenMySubscription() : onSelectPlan(plan))}
                      className={`w-full py-2.5 px-4 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap shrink-0 flex items-center justify-center gap-1.5 cursor-pointer ${
                        isCurrentPlan
                          ? 'bg-emerald-50 text-[#0D6B4E] border border-emerald-200 hover:bg-emerald-100'
                          : isPopular
                          ? 'bg-[#0D6B4E] hover:bg-[#09533C] text-white'
                          : 'bg-slate-900 hover:bg-slate-800 text-white'
                      }`}
                    >
                      <span>{isCurrentPlan ? 'Manage Active Plan' : plan.buttonText}</span>
                      <ArrowRight className="w-3.5 h-3.5 shrink-0" />
                    </button>
                  )}
                </div>
              </div>
            </div>
          );
        })}
      </section>

      {/* Interactive Pass Savings Estimator */}
      <section className="bg-white border border-slate-200 rounded-xl p-5 sm:p-6 space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-4 border-b border-slate-100">
          <div className="flex items-center gap-2.5">
            <Calculator className="w-4 h-4 text-[#0D6B4E] shrink-0" />
            <div>
              <h3 className="text-sm font-bold text-slate-900">Parking Savings Estimator</h3>
              <p className="text-xs text-slate-500">
                Estimate whether a Weekly, Monthly, or Yearly Pass pays for itself based on your weekly trips.
              </p>
            </div>
          </div>
          <div className="text-xs font-mono tabular-nums text-slate-500">
            Recommended: <strong className="text-[#0D6B4E]">{recommendedPlan.name}</strong>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
          {/* Controls */}
          <div className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="space-y-1.5">
              <div className="flex items-center justify-between text-xs">
                <label htmlFor="est-trips" className="font-medium text-slate-700">Trips / week</label>
                <span className="font-mono tabular-nums font-bold text-slate-900">{tripsPerWeek}</span>
              </div>
              <input
                id="est-trips"
                type="range"
                min={1}
                max={14}
                value={tripsPerWeek}
                onChange={(e) => setTripsPerWeek(Number(e.target.value))}
                className="w-full accent-[#0D6B4E] cursor-pointer"
              />
              <div className="flex justify-between text-[10px] font-mono tabular-nums text-slate-400">
                <span>1 trip</span>
                <span>14 trips</span>
              </div>
            </div>

            <div className="space-y-1.5">
              <div className="flex items-center justify-between text-xs">
                <label htmlFor="est-hours" className="font-medium text-slate-700">Avg stay</label>
                <span className="font-mono tabular-nums font-bold text-slate-900">{hoursPerTrip}h</span>
              </div>
              <input
                id="est-hours"
                type="range"
                min={1}
                max={8}
                value={hoursPerTrip}
                onChange={(e) => setHoursPerTrip(Number(e.target.value))}
                className="w-full accent-[#0D6B4E] cursor-pointer"
              />
              <div className="flex justify-between text-[10px] font-mono tabular-nums text-slate-400">
                <span>1 hr</span>
                <span>8 hrs</span>
              </div>
            </div>

            <div className="space-y-1.5">
              <span className="text-xs font-medium text-slate-700 block">Avg hourly rate</span>
              <div className="grid grid-cols-3 gap-1 bg-slate-100 p-1 rounded-lg">
                {[0.75, 1.0, 1.5].map((rate) => (
                  <button
                    key={rate}
                    type="button"
                    onClick={() => setHourlyRateUsd(rate)}
                    className={`py-1.5 rounded-md text-xs font-mono tabular-nums font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                      hourlyRateUsd === rate
                        ? 'bg-white text-slate-900 shadow-xs'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    ${rate.toFixed(2)}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Real-time Output Metrics */}
          <div className="lg:col-span-5 grid grid-cols-3 gap-3 bg-slate-50 border border-slate-200 rounded-lg p-4">
            <div>
              <span className="text-[11px] text-slate-500 block">Est. Parking / mo</span>
              <span className="text-base font-bold text-slate-900 font-mono tabular-nums mt-0.5 block">
                ${estimator.baseMonthlySpend.toFixed(2)}
              </span>
            </div>
            <div>
              <span className="text-[11px] text-slate-500 block">Monthly 8% Off</span>
              <span className="text-base font-bold text-[#0D6B4E] font-mono tabular-nums mt-0.5 block">
                -${estimator.monthlyDiscountSavings.toFixed(2)}
              </span>
              <span className="text-[10px] font-mono tabular-nums text-slate-500">
                {estimator.monthlyNetSavings >= 0
                  ? `+$${estimator.monthlyNetSavings.toFixed(2)} net`
                  : 'For priority perks'}
              </span>
            </div>
            <div>
              <span className="text-[11px] text-slate-500 block">Yearly 10% Off</span>
              <span className="text-base font-bold text-[#0D6B4E] font-mono tabular-nums mt-0.5 block">
                -${estimator.yearlyDiscountSavingsMonthly.toFixed(2)}
              </span>
              <span className="text-[10px] font-mono tabular-nums text-slate-500">
                {estimator.yearlyNetMonthlySavings >= 0
                  ? `+$${estimator.yearlyNetMonthlySavings.toFixed(2)}/mo net`
                  : '$5.00/mo cost'}
              </span>
            </div>
          </div>
        </div>

        {recommendedPlan.id !== 'free' && (
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-3 border-t border-slate-100 text-xs">
            <span className="text-slate-600">
              At <strong className="font-mono tabular-nums text-slate-900">${estimator.baseMonthlySpend.toFixed(2)}/mo</strong> in parking spend,{' '}
              <strong className="text-slate-900">{recommendedPlan.name}</strong> provides the best balance of discount rate and priority bay access.
            </span>
            <button
              type="button"
              onClick={() => onSelectPlan(recommendedPlan)}
              className="px-4 py-2 rounded-lg bg-[#0D6B4E] hover:bg-[#09533C] text-white font-semibold text-xs whitespace-nowrap shrink-0 self-start sm:self-auto flex items-center gap-1.5 cursor-pointer"
            >
              <span>Select {recommendedPlan.name}</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        )}
      </section>

      {/* 5-Column Feature Comparison Matrix */}
      <section className="space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2">
          <div>
            <h3 className="text-lg font-bold text-slate-900 tracking-tight">
              Feature &amp; Allowance Comparison
            </h3>
            <p className="text-xs text-slate-500">
              Concrete limits and functional entitlements across every membership tier.
            </p>
          </div>
          <span className="text-xs font-mono tabular-nums text-slate-400">
            Exchange reference: $1.00 = 4,000 KHR
          </span>
        </div>

        <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-slate-600">
                  <th className="py-3.5 px-4 font-semibold text-slate-900 w-[26%] sticky left-0 bg-slate-50 z-10">
                    Capability / Limit
                  </th>
                  <th className="py-3.5 px-4 font-semibold w-[18%] text-slate-600">
                    Free Driver
                  </th>
                  <th className="py-3.5 px-4 font-semibold w-[18%] text-slate-800">
                    Weekly (<span className="font-mono tabular-nums">$2.99</span>)
                  </th>
                  <th className="py-3.5 px-4 font-semibold w-[19%] text-[#0D6B4E] bg-emerald-50/40">
                    Monthly (<span className="font-mono tabular-nums">$7.99</span>)
                  </th>
                  <th className="py-3.5 px-4 font-semibold w-[19%] text-slate-900">
                    Yearly (<span className="font-mono tabular-nums">$59.99</span>)
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {COMPARISON_ROWS.map((row, idx) => (
                  <tr key={idx} className="hover:bg-slate-50/70 transition-colors">
                    <td className="py-3 px-4 font-medium text-slate-900 sticky left-0 bg-white">
                      {row.feature}
                    </td>
                    <td className="py-3 px-4 text-slate-500 tabular-nums">
                      {row.free}
                    </td>
                    <td className="py-3 px-4 text-slate-700 tabular-nums">
                      {row.weekly}
                    </td>
                    <td className="py-3 px-4 font-medium text-slate-900 bg-emerald-50/25 tabular-nums">
                      {row.monthly}
                    </td>
                    <td className="py-3 px-4 font-medium text-slate-900 tabular-nums">
                      {row.yearly}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </section>

      {/* Verified Partner Garage Promotions */}
      <section className="space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2 pb-3 border-b border-slate-200">
          <div>
            <h3 className="text-lg font-bold text-slate-900 tracking-tight">
              Participating Partner Garage Offers
            </h3>
            <p className="text-xs text-slate-500">
              Active Q4 2026 commercial promotions applied automatically for Pass holders.
            </p>
          </div>
          <div className="text-xs font-medium">
            {isPaidActiveSubscriber ? (
              <span className="text-[#0D6B4E] flex items-center gap-1.5">
                <CheckCircle2 className="w-4 h-4" />
                <span>Unlocked on your Pass</span>
              </span>
            ) : (
              <span className="text-slate-500">Upgrade to Weekly, Monthly, or Yearly to redeem</span>
            )}
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          {/* Offer 1: AEON Mall */}
          <div className="rounded-xl border border-slate-200 bg-white p-5 flex flex-col justify-between space-y-4">
            <div className="space-y-2.5">
              <div className="flex items-center justify-between text-[11px] text-slate-500">
                <span>AEON Mall Phnom Penh · B1</span>
                <span className="font-semibold text-[#0D6B4E]">Active</span>
              </div>
              <h4 className="text-base font-bold text-slate-900">Weekend Free 1st Hour</h4>
              <p className="text-xs text-slate-600 leading-relaxed">
                Complimentary first hour on weekend reservations of 2 hours or longer at Basement 1 bays.
              </p>
              <div className="pt-2 border-t border-slate-100 space-y-1 text-[11px] text-slate-500">
                <div className="flex justify-between">
                  <span>Validity</span>
                  <span className="font-mono tabular-nums text-slate-700">Oct 1 – Dec 31, 2026</span>
                </div>
                <div className="flex justify-between">
                  <span>Eligibility</span>
                  <span className="font-medium text-slate-700">All Paid Pass Tiers</span>
                </div>
              </div>
            </div>
            {isPaidActiveSubscriber ? (
              <div className="w-full py-2 px-3 rounded-lg bg-emerald-50 text-[#0D6B4E] text-xs font-semibold text-center border border-emerald-200">
                Eligible · Auto-Applies at Checkout
              </div>
            ) : (
              <button
                type="button"
                onClick={() => {
                  const monthly = SUBSCRIPTION_PLANS.find((p) => p.id === 'monthly') || SUBSCRIPTION_PLANS[2];
                  onSelectPlan(monthly);
                }}
                className="w-full py-2.5 px-3 rounded-lg bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer"
              >
                Unlock with Monthly Pass
              </button>
            )}
          </div>

          {/* Offer 2: Vattanac Capital */}
          <div className="rounded-xl border border-slate-200 bg-white p-5 flex flex-col justify-between space-y-4">
            <div className="space-y-2.5">
              <div className="flex items-center justify-between text-[11px] text-slate-500">
                <span>Vattanac Capital Tower · B2</span>
                <span className="font-semibold text-[#0D6B4E]">Active</span>
              </div>
              <h4 className="text-base font-bold text-slate-900">EV Fast-Charge Pass (15 kWh)</h4>
              <p className="text-xs text-slate-600 leading-relaxed">
                Receive one complimentary 15 kWh EV fast-charging session per month at Level B2 automated EV bays.
              </p>
              <div className="pt-2 border-t border-slate-100 space-y-1 text-[11px] text-slate-500">
                <div className="flex justify-between">
                  <span>Validity</span>
                  <span className="font-mono tabular-nums text-slate-700">Nov 1 – Dec 31, 2026</span>
                </div>
                <div className="flex justify-between">
                  <span>Eligibility</span>
                  <span className="font-medium text-slate-700">Monthly &amp; Yearly</span>
                </div>
              </div>
            </div>
            {isPaidActiveSubscriber &&
            (userSubscription?.planType === 'monthly' || userSubscription?.planType === 'yearly') ? (
              <div className="w-full py-2 px-3 rounded-lg bg-emerald-50 text-[#0D6B4E] text-xs font-semibold text-center border border-emerald-200 font-mono">
                Active · Code: VATTANAC-EV-PREM
              </div>
            ) : (
              <button
                type="button"
                onClick={() => {
                  const monthly = SUBSCRIPTION_PLANS.find((p) => p.id === 'monthly') || SUBSCRIPTION_PLANS[2];
                  onSelectPlan(monthly);
                }}
                className="w-full py-2.5 px-3 rounded-lg bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer"
              >
                Upgrade to Monthly / Yearly
              </button>
            )}
          </div>

          {/* Offer 3: Exchange Square */}
          <div className="rounded-xl border border-slate-200 bg-white p-5 flex flex-col justify-between space-y-4">
            <div className="space-y-2.5">
              <div className="flex items-center justify-between text-[11px] text-slate-500">
                <span>Exchange Square · CBD</span>
                <span className="font-semibold text-[#0D6B4E]">Active</span>
              </div>
              <h4 className="text-base font-bold text-slate-900">10% Evening Dining Discount</h4>
              <p className="text-xs text-slate-600 leading-relaxed">
                Additional 10% off standard hourly parking for reservations starting after 18:00 on weekdays.
              </p>
              <div className="pt-2 border-t border-slate-100 space-y-1 text-[11px] text-slate-500">
                <div className="flex justify-between">
                  <span>Validity</span>
                  <span className="font-mono tabular-nums text-slate-700">Nov 1 – Dec 31, 2026</span>
                </div>
                <div className="flex justify-between">
                  <span>Eligibility</span>
                  <span className="font-medium text-slate-700">All Paid Pass Tiers</span>
                </div>
              </div>
            </div>
            {isPaidActiveSubscriber ? (
              <div className="w-full py-2 px-3 rounded-lg bg-emerald-50 text-[#0D6B4E] text-xs font-semibold text-center border border-emerald-200">
                Eligible · Auto-Applies After 18:00
              </div>
            ) : (
              <button
                type="button"
                onClick={() => {
                  const weekly = SUBSCRIPTION_PLANS.find((p) => p.id === 'weekly') || SUBSCRIPTION_PLANS[1];
                  onSelectPlan(weekly);
                }}
                className="w-full py-2.5 px-3 rounded-lg bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer"
              >
                Unlock from $2.99 / wk
              </button>
            )}
          </div>
        </div>
      </section>
    </div>
  );
};
