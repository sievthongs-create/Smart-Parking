import React, { useState, useMemo } from 'react';
import { useParking } from '../../context/ParkingContext';
import {
  SubscriptionPaymentRecord,
  SubscriptionPlanDefinition,
  ParkingLot,
} from '../../types';
import { SUBSCRIPTION_PLANS } from '../../data/subscriptionPlans';
import {
  Calendar,
  Clock,
  AlertTriangle,
  RotateCw,
  CheckCircle2,
  ChevronRight,
  ArrowUpRight,
  ExternalLink,
  Receipt,
  Download,
  AlertCircle,
  Smartphone,
  Heart,
  TrendingUp,
  Tag,
  Navigation,
  FileSpreadsheet,
  Trash2,
  Compass,
  Check,
  Headphones,
  Send,
  ArrowDown,
  ArrowUp,
  Phone,
  Mail,
  QrCode,
  Copy,
  ShieldCheck,
} from 'lucide-react';

interface MySubscriptionDashboardProps {
  onUpgradePlan: () => void;
  onSelectPlanForCheckout: (plan: SubscriptionPlanDefinition) => void;
}

export const MySubscriptionDashboard: React.FC<MySubscriptionDashboardProps> = ({
  onUpgradePlan,
  onSelectPlanForCheckout,
}) => {
  const {
    userSubscription,
    subscriptionPayments,
    cancelUserSubscription,
    toggleAutoRenew,
    telegramSettings,
    favoriteLotIds,
    toggleFavoriteLot,
    maxFavoritesAllowed,
    lots,
    bookings,
    startNavigationToLot,
    premiumReminderSettings,
    updatePremiumReminderSettings,
    partnerDiscounts,
    savedSearchPreferences,
    updateSavedSearchPreferences,
    extendBooking,
    activeBooking,
    repeatBooking,
    sendCustomAlert,
  } = useParking();

  const [activeSubTab, setActiveSubTab] = useState<
    'overview' | 'favorites' | 'expenses' | 'alerts' | 'discounts' | 'recommendations' | 'bookings' | 'support'
  >('overview');

  const [isCancelDialogOpen, setIsCancelDialogOpen] = useState<boolean>(false);
  const [cancelReason, setCancelReason] = useState<string>('Temporary travel / no longer in city');
  const [isCancelling, setIsCancelling] = useState<boolean>(false);
  const [feedbackMessage, setFeedbackMessage] = useState<string | null>(null);

  // In-Dashboard Booking Extension
  const [extensionHours, setExtensionHours] = useState<number>(1);
  const [isExtending, setIsExtending] = useState<boolean>(false);
  const [extendResultMsg, setExtendResultMsg] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  // Duration Preference State
  const [defaultDuration, setDefaultDuration] = useState<number>(() => {
    const saved = localStorage.getItem('spc_pref_default_duration');
    return saved ? Number(saved) : savedSearchPreferences?.defaultDurationHours || 2;
  });

  // Support Ticket Form State
  const [supportCategory, setSupportCategory] = useState<string>('booking_assistance');
  const [supportBookingRef, setSupportBookingRef] = useState<string>('');
  const [supportMessage, setSupportMessage] = useState<string>('');
  const [supportSubmitted, setSupportSubmitted] = useState<boolean>(false);
  const [supportTicketRef, setSupportTicketRef] = useState<string>('');
  const [isSubmittingSupport, setIsSubmittingSupport] = useState<boolean>(false);

  const [repeatingBookingId, setRepeatingBookingId] = useState<string | null>(null);
  const [copiedPromoId, setCopiedPromoId] = useState<string | null>(null);

  const activeUserProfile = useMemo(() => {
    try {
      const raw = localStorage.getItem('spc_auth_user');
      const parsed = raw ? JSON.parse(raw) : null;
      return {
        name: parsed?.name || userSubscription?.userName || 'Verified Driver',
        email: parsed?.email || userSubscription?.userEmail || 'driver@smartparking.kh',
        phone: parsed?.phone || userSubscription?.userPhone || 'registered Telegram / email',
      };
    } catch {
      return {
        name: userSubscription?.userName || 'Verified Driver',
        email: userSubscription?.userEmail || 'driver@smartparking.kh',
        phone: userSubscription?.userPhone || 'registered Telegram / email',
      };
    }
  }, [userSubscription]);

  const handleRepeatBooking = async (bookingId: string) => {
    setRepeatingBookingId(bookingId);
    setFeedbackMessage(null);
    try {
      const res = await repeatBooking(bookingId);
      if (res.success && res.booking) {
        setFeedbackMessage(
          `Repeat reservation confirmed: Bay ${res.booking.spaceNumber} at ${res.booking.lotName} (Ref ${res.booking.id}).`
        );
      } else {
        setFeedbackMessage(res.error || 'Unable to repeat this booking.');
      }
    } catch (e: unknown) {
      const msg = e instanceof Error ? e.message : 'Error repeating booking.';
      setFeedbackMessage(msg);
    } finally {
      setRepeatingBookingId(null);
    }
  };

  const handleDownloadPaymentReceipt = (payment: SubscriptionPaymentRecord, planName: string) => {
    const content = [
      'PARKEASE CAMBODIA — SUBSCRIPTION RECEIPT',
      '========================================',
      `Transaction Ref : ${payment.transactionReference}`,
      `Subscription ID : ${payment.subscriptionId}`,
      `Member          : ${activeUserProfile.name}`,
      `Plan            : ${planName}`,
      `Amount          : $${payment.amount.toFixed(2)} ${payment.currency}`,
      `Payment Gateway : ${payment.paymentMethod.replace(/_/g, ' ').toUpperCase()}`,
      `Status          : ${payment.paymentStatus.toUpperCase()}`,
      `Paid At         : ${new Date(payment.paidAt).toLocaleString()}`,
      '========================================',
    ].join('\n');

    const blob = new Blob([content], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `parkease-receipt-${payment.transactionReference}.txt`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
  };

  // Free / Expired Tier Empty/Upgrade View
  if (!userSubscription || userSubscription.status === 'expired' || userSubscription.planType === 'free') {
    const isActuallyExpired = userSubscription?.status === 'expired';
    return (
      <div className="space-y-6">
        {feedbackMessage && (
          <div className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-900 text-xs flex items-center justify-between">
            <div className="flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-[#0D6B4E] shrink-0" />
              <span>{feedbackMessage}</span>
            </div>
            <button
              type="button"
              onClick={() => setFeedbackMessage(null)}
              className="text-emerald-800 hover:text-emerald-950 font-semibold px-2 cursor-pointer"
            >
              Dismiss
            </button>
          </div>
        )}

        {/* Executive Split Card for Free / Expired Status */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
          <div className="lg:col-span-5 rounded-xl bg-slate-900 text-white p-6 flex flex-col justify-between space-y-6">
            <div className="flex items-start justify-between">
              <div>
                <span className="text-[11px] font-semibold tracking-wider text-slate-400 uppercase block">
                  ParkEase Pass
                </span>
                <h2 className="text-xl font-bold tracking-wide mt-1">
                  {isActuallyExpired ? 'Expired Pass' : 'Free Driver Tier'}
                </h2>
              </div>
              <span
                className={`text-xs font-semibold px-2.5 py-1 rounded-md ${
                  isActuallyExpired
                    ? 'bg-rose-500/20 text-rose-200'
                    : 'bg-white/10 text-slate-200'
                }`}
              >
                {isActuallyExpired ? 'Expired' : 'Active Free'}
              </span>
            </div>

            <div className="space-y-1">
              <span className="text-[11px] text-slate-400 block">Member</span>
              <div className="text-sm font-semibold tracking-wide">{activeUserProfile.name}</div>
              <div className="text-xs text-slate-400 font-mono">{activeUserProfile.email}</div>
            </div>

            <div className="pt-4 border-t border-white/10 grid grid-cols-3 gap-3 text-xs">
              <div>
                <span className="text-[10px] text-slate-400 block">Discount</span>
                <span className="font-mono tabular-nums font-semibold">0%</span>
              </div>
              <div>
                <span className="text-[10px] text-slate-400 block">Early Access</span>
                <span className="font-semibold">Standard</span>
              </div>
              <div>
                <span className="text-[10px] text-slate-400 block">Favorites</span>
                <span className="font-mono tabular-nums font-semibold">
                  {favoriteLotIds.length} / 1
                </span>
              </div>
            </div>
          </div>

          <div className="lg:col-span-7 bg-white rounded-xl border border-slate-200 p-6 flex flex-col justify-between space-y-5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-100">
              <div>
                <h3 className="text-base font-bold text-slate-900">
                  {isActuallyExpired ? 'Renew to Restore Pass Benefits' : 'Upgrade to ParkEase Pass'}
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  {isActuallyExpired
                    ? `Expired on ${new Date(userSubscription.expirationDate).toLocaleDateString()}. Past booking history remains preserved.`
                    : 'Unlock 15-minute early bay access, 5–10% garage discounts, and unlimited favorites.'}
                </p>
              </div>
              <button
                type="button"
                onClick={onUpgradePlan}
                className="px-4 py-2.5 rounded-lg bg-[#0D6B4E] hover:bg-[#09533C] text-white font-semibold text-xs transition-colors whitespace-nowrap shrink-0 cursor-pointer flex items-center gap-1.5 self-start sm:self-auto"
              >
                <span>Compare Pass Plans</span>
                <ChevronRight className="w-3.5 h-3.5" />
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
              <div className="space-y-2">
                <span className="font-semibold text-slate-900 block">Included Free</span>
                <ul className="space-y-1.5 text-slate-600">
                  <li className="flex items-center gap-2">
                    <Check className="w-3.5 h-3.5 text-slate-500 shrink-0" />
                    <span>Live maps &amp; bay availability</span>
                  </li>
                  <li className="flex items-center gap-2">
                    <Check className="w-3.5 h-3.5 text-slate-500 shrink-0" />
                    <span>Standard published hourly rates</span>
                  </li>
                  <li className="flex items-center gap-2">
                    <Check className="w-3.5 h-3.5 text-slate-500 shrink-0" />
                    <span>1 saved favorite garage</span>
                  </li>
                </ul>
              </div>
              <div className="space-y-2">
                <span className="font-semibold text-[#0D6B4E] block">With Paid Pass (from $2.99/wk)</span>
                <ul className="space-y-1.5 text-slate-700">
                  <li className="flex items-center gap-2">
                    <CheckCircle2 className="w-3.5 h-3.5 text-[#0D6B4E] shrink-0" />
                    <span>15-min priority early bay booking</span>
                  </li>
                  <li className="flex items-center gap-2">
                    <CheckCircle2 className="w-3.5 h-3.5 text-[#0D6B4E] shrink-0" />
                    <span>5–10% partner garage discounts</span>
                  </li>
                  <li className="flex items-center gap-2">
                    <CheckCircle2 className="w-3.5 h-3.5 text-[#0D6B4E] shrink-0" />
                    <span>Multi-stage Telegram expiry alerts</span>
                  </li>
                </ul>
              </div>
            </div>
          </div>
        </div>

        {/* Recent Bookings & Quick Re-Booking */}
        <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between">
            <div>
              <h3 className="text-sm font-bold text-slate-900">Recent Bookings</h3>
              <p className="text-xs text-slate-500">
                Repeat any past reservation subject to real-time bay availability.
              </p>
            </div>
            <span className="text-xs font-mono tabular-nums text-slate-500">
              {bookings.length} total
            </span>
          </div>

          {bookings.length === 0 ? (
            <div className="text-center py-10 text-xs text-slate-400">
              No previous bookings found. Select any facility on the map to reserve a bay.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs border-collapse">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-200 text-slate-500 text-[11px] font-semibold">
                    <th className="py-3 px-4">Date</th>
                    <th className="py-3 px-4">Facility</th>
                    <th className="py-3 px-4">Bay</th>
                    <th className="py-3 px-4">Plate</th>
                    <th className="py-3 px-4 text-right">Duration</th>
                    <th className="py-3 px-4 text-right">Amount</th>
                    <th className="py-3 px-4">Status</th>
                    <th className="py-3 px-4 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {bookings.slice(0, 6).map((b) => (
                    <tr key={b.id} className="hover:bg-slate-50/70 transition-colors">
                      <td className="py-2.5 px-4 text-slate-600 font-mono tabular-nums whitespace-nowrap">
                        {new Date(b.createdAt).toLocaleDateString()}
                      </td>
                      <td className="py-2.5 px-4 font-semibold text-slate-900">{b.lotName}</td>
                      <td className="py-2.5 px-4 font-mono tabular-nums text-slate-700">{b.spaceNumber}</td>
                      <td className="py-2.5 px-4 font-mono text-slate-800 whitespace-nowrap">{b.vehiclePlate}</td>
                      <td className="py-2.5 px-4 text-right font-mono tabular-nums text-slate-600">{b.durationHours}h</td>
                      <td className="py-2.5 px-4 text-right font-mono tabular-nums font-semibold text-slate-900">
                        ${b.totalAmount.toFixed(2)}
                      </td>
                      <td className="py-2.5 px-4 capitalize text-slate-600">{b.status}</td>
                      <td className="py-2.5 px-4 text-right">
                        <button
                          type="button"
                          onClick={() => handleRepeatBooking(b.id)}
                          disabled={repeatingBookingId === b.id}
                          className="px-2.5 py-1 rounded-md border border-slate-200 hover:bg-slate-100 text-slate-800 font-semibold text-[11px] transition-colors cursor-pointer inline-flex items-center gap-1 disabled:opacity-50 whitespace-nowrap"
                        >
                          <RotateCw className={`w-3 h-3 text-[#0D6B4E] ${repeatingBookingId === b.id ? 'animate-spin' : ''}`} />
                          <span>{repeatingBookingId === b.id ? 'Booking...' : 'Repeat'}</span>
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    );
  }

  // Active / Paid Member Calculations
  const now = Date.now();
  const startTs = new Date(userSubscription.startDate).getTime();
  const endTs = new Date(userSubscription.expirationDate).getTime();
  const totalDurationMs = Math.max(1, endTs - startTs);
  const remainingMs = Math.max(0, endTs - now);
  const daysRemaining = Math.ceil(remainingMs / (1000 * 60 * 60 * 24));
  const progressPercent = Math.min(100, Math.max(0, Math.round(((now - startTs) / totalDurationMs) * 100)));

  const isExpired =
    (userSubscription.status as string) === 'expired' ||
    (userSubscription.status === 'active' && now > endTs);
  const isCancelled = userSubscription.status === 'cancelled';
  const isActive = userSubscription.status === 'active' && !isExpired;

  const activePlanDef = SUBSCRIPTION_PLANS.find((p) => p.id === userSubscription.planType);
  const discountRate = activePlanDef?.parkingDiscountPercent ?? (userSubscription.planType === 'yearly' ? 10 : userSubscription.planType === 'monthly' ? 8 : 5);
  const isWeekly = userSubscription.planType === 'weekly';
  const isMonthlyOrYearly = userSubscription.planType === 'monthly' || userSubscription.planType === 'yearly';

  const favoriteLots = useMemo(() => {
    return lots.filter((lot) => favoriteLotIds.includes(lot.id));
  }, [lots, favoriteLotIds]);

  const expenseAnalytics = useMemo(() => {
    const completedBookings = bookings.filter((b) => b.paymentStatus === 'paid' && b.status !== 'cancelled');
    const totalSpent = completedBookings.reduce((sum, b) => sum + b.totalAmount, 0);
    const totalSessions = completedBookings.length;
    const avgCostPerSession = totalSessions > 0 ? totalSpent / totalSessions : 0;

    const oneWeekMs = 7 * 86400000;
    const oneMonthMs = 30 * 86400000;
    const currentWeekStart = now - oneWeekMs;
    const previousWeekStart = now - 2 * oneWeekMs;
    const currentMonthStart = now - oneMonthMs;
    const previousMonthStart = now - 2 * oneMonthMs;

    const thisWeekSpent = completedBookings
      .filter((b) => new Date(b.createdAt).getTime() >= currentWeekStart)
      .reduce((sum, b) => sum + b.totalAmount, 0);

    const prevWeekSpent = completedBookings
      .filter((b) => {
        const time = new Date(b.createdAt).getTime();
        return time >= previousWeekStart && time < currentWeekStart;
      })
      .reduce((sum, b) => sum + b.totalAmount, 0);

    const thisMonthSpent = completedBookings
      .filter((b) => new Date(b.createdAt).getTime() >= currentMonthStart)
      .reduce((sum, b) => sum + b.totalAmount, 0);

    const prevMonthSpent = completedBookings
      .filter((b) => {
        const time = new Date(b.createdAt).getTime();
        return time >= previousMonthStart && time < currentMonthStart;
      })
      .reduce((sum, b) => sum + b.totalAmount, 0);

    const weekChangePercent =
      prevWeekSpent > 0
        ? Math.round(((thisWeekSpent - prevWeekSpent) / prevWeekSpent) * 100)
        : thisWeekSpent > 0
        ? 100
        : 0;

    const monthChangePercent =
      prevMonthSpent > 0
        ? Math.round(((thisMonthSpent - prevMonthSpent) / prevMonthSpent) * 100)
        : thisMonthSpent > 0
        ? 100
        : 0;

    const lotUsageCount: Record<string, { lot: ParkingLot; count: number; spent: number }> = {};
    completedBookings.forEach((b) => {
      const targetLot = lots.find((l) => l.id === b.lotId);
      if (targetLot) {
        if (!lotUsageCount[b.lotId]) {
          lotUsageCount[b.lotId] = { lot: targetLot, count: 0, spent: 0 };
        }
        lotUsageCount[b.lotId].count += 1;
        lotUsageCount[b.lotId].spent += b.totalAmount;
      }
    });

    const topLots = Object.values(lotUsageCount).sort((a, b) => b.spent - a.spent);

    return {
      totalSpent,
      totalSessions,
      avgCostPerSession,
      thisWeekSpent,
      prevWeekSpent,
      weekChangePercent,
      thisMonthSpent,
      prevMonthSpent,
      monthChangePercent,
      topLots,
      completedBookings,
    };
  }, [bookings, lots, now]);

  const recommendations = useMemo(() => {
    const favoriteCategories = new Set(favoriteLots.map((l) => l.category));
    return lots
      .filter((l) => !favoriteLotIds.includes(l.id))
      .map((l) => {
        let score = 55;
        if (favoriteCategories.has(l.category)) score += 20;
        if (l.availableSpaces > 20) score += 15;
        if (l.hourlyRate <= 1.0) score += 8;
        return { lot: l, matchScore: Math.min(98, score) };
      })
      .sort((a, b) => b.matchScore - a.matchScore)
      .slice(0, 4);
  }, [lots, favoriteLots, favoriteLotIds]);

  const handleCancelConfirm = async () => {
    setIsCancelling(true);
    const res = await cancelUserSubscription(cancelReason);
    setIsCancelling(false);
    setIsCancelDialogOpen(false);
    if (res.success) {
      setFeedbackMessage(
        'Your subscription has been cancelled. All booking records and payment receipts remain preserved.'
      );
    }
  };

  const handleRenewClick = () => {
    const matchedPlan =
      SUBSCRIPTION_PLANS.find((p) => p.id === userSubscription.planType) || SUBSCRIPTION_PLANS[2];
    onSelectPlanForCheckout(matchedPlan);
  };

  const handleExtendBookingSubmit = async (bookingId: string) => {
    setIsExtending(true);
    setExtendResultMsg(null);
    try {
      const res = await extendBooking(bookingId, extensionHours);
      if (res.success) {
        setExtendResultMsg({
          type: 'success',
          text: `Booking extended by +${extensionHours}h. New departure: ${new Date(
            res.newEndTime
          ).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}.`,
        });
      } else {
        setExtendResultMsg({
          type: 'error',
          text: res.message || 'Extension failed due to bay availability.',
        });
      }
    } catch {
      setExtendResultMsg({ type: 'error', text: 'Error communicating with reservation server.' });
    } finally {
      setIsExtending(false);
    }
  };

  // Fixed: updateSavedSearchPreferences already sends an alert in ParkingContext
  const handleSaveDurationPreference = (hours: number) => {
    setDefaultDuration(hours);
    localStorage.setItem('spc_pref_default_duration', hours.toString());
    updateSavedSearchPreferences({ defaultDurationHours: hours });
    setFeedbackMessage(`Default parking duration updated to ${hours} hour${hours > 1 ? 's' : ''}.`);
  };

  const handleSupportSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!supportMessage.trim()) return;

    setIsSubmittingSupport(true);
    setTimeout(() => {
      setIsSubmittingSupport(false);
      setSupportTicketRef(`SPT-${Date.now().toString().slice(-5)}`);
      setSupportSubmitted(true);
      setSupportMessage('');
      sendCustomAlert(
        'Support Ticket Dispatched',
        'Your priority ticket has been routed to our duty agent. Expected reply within 15 minutes.',
        'system'
      );
    }, 600);
  };

  const handleExportExpensesCSV = () => {
    if (expenseAnalytics.completedBookings.length === 0) return;
    const headers = [
      'Booking ID',
      'Date',
      'Parking Location',
      'Bay',
      'Plate Number',
      'Duration (Hours)',
      'Amount Paid (USD)',
      'Payment Method',
      'Status',
    ];
    const rows = expenseAnalytics.completedBookings.map((b) => [
      b.id,
      new Date(b.createdAt).toISOString(),
      `"${b.lotName.replace(/"/g, '""')}"`,
      b.spaceNumber,
      `"${b.vehiclePlate}"`,
      b.durationHours,
      b.totalAmount.toFixed(2),
      b.paymentMethod,
      b.status,
    ]);
    const csvContent =
      'data:text/csv;charset=utf-8,' + [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');
    const link = document.createElement('a');
    link.setAttribute('href', encodeURI(csvContent));
    link.setAttribute('download', `parkease_expense_report_${Date.now()}.csv`);
    document.body.appendChild(link);
    link.click();
    link.remove();
  };

  const handleExportExpensesJSON = () => {
    if (expenseAnalytics.completedBookings.length === 0) return;
    const dataStr =
      'data:text/json;charset=utf-8,' + encodeURIComponent(JSON.stringify(expenseAnalytics, null, 2));
    const link = document.createElement('a');
    link.setAttribute('href', dataStr);
    link.setAttribute('download', `parkease_expenses_${Date.now()}.json`);
    document.body.appendChild(link);
    link.click();
    link.remove();
  };

  const handleCopyPromo = (id: string, code: string) => {
    navigator.clipboard?.writeText(code);
    setCopiedPromoId(id);
    setTimeout(() => setCopiedPromoId(null), 2000);
  };

  const getStatusText = () => {
    if (isActive) return { label: 'Active', cls: 'bg-emerald-500/20 text-emerald-300' };
    if (isExpired) return { label: 'Expired', cls: 'bg-rose-500/20 text-rose-200' };
    if (isCancelled) return { label: 'Cancelled', cls: 'bg-slate-700 text-slate-300' };
    return { label: 'Pending', cls: 'bg-amber-500/20 text-amber-200' };
  };

  const statusMeta = getStatusText();

  const subTabs: Array<{ id: typeof activeSubTab; label: string; icon: React.ReactNode }> = [
    { id: 'overview', label: 'Overview & Receipts', icon: <Receipt className="w-3.5 h-3.5" /> },
    { id: 'favorites', label: `Favorites (${favoriteLots.length})`, icon: <Heart className="w-3.5 h-3.5" /> },
    { id: 'expenses', label: 'Expenses', icon: <TrendingUp className="w-3.5 h-3.5" /> },
    { id: 'alerts', label: 'Reminders', icon: <Smartphone className="w-3.5 h-3.5" /> },
    { id: 'discounts', label: `Partner Offers (${partnerDiscounts.length})`, icon: <Tag className="w-3.5 h-3.5" /> },
    { id: 'recommendations', label: 'Recommendations', icon: <Compass className="w-3.5 h-3.5" /> },
    { id: 'bookings', label: 'Bookings', icon: <Calendar className="w-3.5 h-3.5" /> },
    { id: 'support', label: 'Support', icon: <Headphones className="w-3.5 h-3.5" /> },
  ];

  const maxLotSpend = expenseAnalytics.topLots[0]?.spent || 1;

  return (
    <div className="space-y-6">
      {feedbackMessage && (
        <div className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-900 text-xs flex items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-[#0D6B4E] shrink-0" />
            <span>{feedbackMessage}</span>
          </div>
          <button
            type="button"
            onClick={() => setFeedbackMessage(null)}
            className="text-emerald-800 hover:text-emerald-950 font-semibold whitespace-nowrap cursor-pointer"
          >
            Dismiss
          </button>
        </div>
      )}

      {/* Executive Digital Pass Hero Split */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
        {/* Digital Mobility Pass Card (Left 5 cols) */}
        <div className="lg:col-span-5 rounded-xl bg-slate-900 text-white p-6 flex flex-col justify-between space-y-6 relative overflow-hidden">
          <div className="flex items-start justify-between gap-3">
            <div>
              <span className="text-[11px] font-semibold tracking-wider text-emerald-400 uppercase block">
                ParkEase Pass
              </span>
              <h2 className="text-xl font-bold tracking-wide mt-1">{userSubscription.planName}</h2>
            </div>
            <div className="flex items-center gap-2">
              <span className={`px-2.5 py-1 rounded-md text-[11px] font-semibold ${statusMeta.cls}`}>
                {statusMeta.label}
              </span>
              <QrCode className="w-5 h-5 text-slate-400" />
            </div>
          </div>

          <div className="space-y-1">
            <div className="text-xs text-slate-400">Cardholder</div>
            <div className="text-sm font-semibold tracking-wide text-white">{activeUserProfile.name}</div>
            <div className="text-[11px] font-mono tabular-nums text-slate-400">
              ID: {userSubscription.id}
            </div>
          </div>

          <div className="pt-4 border-t border-white/10 grid grid-cols-3 gap-3 text-xs">
            <div>
              <span className="text-[10px] text-slate-400 block">Bay Discount</span>
              <span className="font-mono tabular-nums font-semibold text-emerald-400">
                {discountRate}% Off
              </span>
            </div>
            <div>
              <span className="text-[10px] text-slate-400 block">Priority Gate</span>
              <span className="font-semibold text-white">15m Early</span>
            </div>
            <div className="text-right">
              <span className="text-[10px] text-slate-400 block">Valid Through</span>
              <span className="font-mono tabular-nums font-semibold text-white">
                {new Date(userSubscription.expirationDate).toLocaleDateString()}
              </span>
            </div>
          </div>
        </div>

        {/* Billing Cycle & Controls Panel (Right 7 cols) */}
        <div className="lg:col-span-7 bg-white rounded-xl border border-slate-200 p-6 flex flex-col justify-between space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-slate-100">
            <div>
              <span className="text-xs text-slate-500 block">Billing &amp; Cycle</span>
              <div className="flex items-baseline gap-2 mt-0.5">
                <span className="text-2xl font-bold text-slate-900 font-mono tabular-nums">
                  ${userSubscription.price.toFixed(2)}
                </span>
                <span className="text-xs text-slate-500 font-mono tabular-nums">
                  / {userSubscription.durationDays} days
                </span>
              </div>
            </div>
            <div className="text-xs font-medium text-slate-600 flex items-center gap-1.5">
              <Clock className="w-4 h-4 text-[#0D6B4E]" />
              <span className="font-mono tabular-nums">
                {isActive
                  ? `${daysRemaining} day${daysRemaining !== 1 ? 's' : ''} remaining (${100 - progressPercent}%)`
                  : isExpired
                  ? 'Membership expired'
                  : 'Membership cancelled'}
              </span>
            </div>
          </div>

          {/* Cycle Progress */}
          <div className="space-y-2">
            <div className="w-full h-2 bg-slate-100 rounded-full overflow-hidden">
              <div
                className={`h-full transition-all duration-300 ${
                  isExpired
                    ? 'bg-rose-500'
                    : isCancelled
                    ? 'bg-slate-400'
                    : daysRemaining <= 3
                    ? 'bg-amber-500'
                    : 'bg-[#0D6B4E]'
                }`}
                style={{ width: `${isActive ? 100 - progressPercent : 100}%` }}
              />
            </div>
            <div className="flex items-center justify-between text-[11px] font-mono tabular-nums text-slate-400">
              <span>Start: {new Date(userSubscription.startDate).toLocaleDateString()}</span>
              <span>End: {new Date(userSubscription.expirationDate).toLocaleDateString()}</span>
            </div>
          </div>

          {isExpired && (
            <div className="p-3.5 rounded-lg bg-rose-50 border border-rose-200 text-rose-900 text-xs flex items-start gap-2.5">
              <AlertCircle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
              <p className="leading-relaxed">
                Pass benefits are paused until renewed. Past bookings and payment receipts remain intact.
              </p>
            </div>
          )}

          {/* 3 Clean Hairline Metadata Cells */}
          <div className="grid grid-cols-1 sm:grid-cols-3 divide-y sm:divide-y-0 sm:divide-x divide-slate-200 border border-slate-200 rounded-lg bg-slate-50/60 text-xs">
            <div className="p-3">
              <span className="text-[11px] text-slate-500 block">Payment Status</span>
              <span className="font-semibold text-slate-900 capitalize mt-0.5 flex items-center gap-1.5">
                <ShieldCheck className="w-3.5 h-3.5 text-[#0D6B4E]" />
                <span>{userSubscription.paymentStatus}</span>
              </span>
            </div>
            <div className="p-3 flex items-center justify-between gap-2">
              <div>
                <span className="text-[11px] text-slate-500 block">Auto-Renewal</span>
                <span className="font-semibold text-slate-900 mt-0.5 block">
                  {userSubscription.autoRenew ? 'Enabled' : 'Manual'}
                </span>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={userSubscription.autoRenew}
                onClick={() => toggleAutoRenew(!userSubscription.autoRenew)}
                className={`px-2.5 py-1 rounded-md text-[11px] font-semibold border transition-colors cursor-pointer whitespace-nowrap ${
                  userSubscription.autoRenew
                    ? 'bg-emerald-50 border-emerald-200 text-[#0D6B4E]'
                    : 'bg-white border-slate-200 text-slate-600 hover:text-slate-900'
                }`}
              >
                {userSubscription.autoRenew ? 'On' : 'Off'}
              </button>
            </div>
            <div className="p-3">
              <span className="text-[11px] text-slate-500 block">Telegram Bot</span>
              <span className="font-semibold text-slate-900 mt-0.5 block">
                {telegramSettings.enabled ? 'Connected' : 'Not linked'}
              </span>
            </div>
          </div>

          {/* Action Row */}
          <div className="flex flex-wrap items-center justify-between gap-2.5 pt-1">
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={handleRenewClick}
                className="px-4 py-2 rounded-lg bg-[#0D6B4E] hover:bg-[#09533C] text-white font-semibold text-xs transition-colors cursor-pointer flex items-center gap-1.5 whitespace-nowrap shrink-0"
              >
                <RotateCw className="w-3.5 h-3.5" />
                <span>Renew Pass</span>
              </button>
              <button
                type="button"
                onClick={onUpgradePlan}
                className="px-4 py-2 rounded-lg bg-slate-900 hover:bg-slate-800 text-white font-semibold text-xs transition-colors cursor-pointer flex items-center gap-1.5 whitespace-nowrap shrink-0"
              >
                <ArrowUpRight className="w-3.5 h-3.5 text-emerald-400" />
                <span>Switch Plan</span>
              </button>
            </div>

            {!isCancelled && (
              <button
                type="button"
                onClick={() => setIsCancelDialogOpen(true)}
                className="text-xs font-medium text-slate-500 hover:text-rose-600 transition-colors cursor-pointer px-2 py-1.5 whitespace-nowrap"
              >
                Cancel Membership
              </button>
            )}
          </div>
        </div>
      </div>

      {/* SaaS Underline Sub-Navigation */}
      <div className="border-b border-slate-200 overflow-x-auto">
        <nav aria-label="Member Pass sections" className="flex items-center gap-5 min-w-max">
          {subTabs.map((tab) => {
            const isActiveTab = activeSubTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveSubTab(tab.id)}
                className={`flex items-center gap-1.5 py-3 text-xs font-semibold border-b-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  isActiveTab
                    ? 'border-[#0D6B4E] text-[#0D6B4E]'
                    : 'border-transparent text-slate-500 hover:text-slate-900'
                }`}
              >
                {tab.icon}
                <span>{tab.label}</span>
              </button>
            );
          })}
        </nav>
      </div>

      {/* TAB 1: OVERVIEW & PAYMENT RECEIPTS */}
      {activeSubTab === 'overview' && (
        <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between">
            <div>
              <h3 className="text-sm font-bold text-slate-900">Payment Receipts</h3>
              <p className="text-xs text-slate-500">
                Verified membership transactions with downloadable statements.
              </p>
            </div>
            <span className="text-xs font-mono tabular-nums text-slate-500">
              {subscriptionPayments.length} record{subscriptionPayments.length === 1 ? '' : 's'}
            </span>
          </div>

          {subscriptionPayments.length === 0 ? (
            <div className="text-center py-10 text-xs text-slate-400">
              No subscription payments recorded yet.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs border-collapse">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-200 text-slate-500 text-[11px] font-semibold">
                    <th className="py-3 px-4">Date</th>
                    <th className="py-3 px-4">Reference</th>
                    <th className="py-3 px-4">Plan</th>
                    <th className="py-3 px-4">Gateway</th>
                    <th className="py-3 px-4 text-right">Amount</th>
                    <th className="py-3 px-4">Status</th>
                    <th className="py-3 px-4 text-right">Receipt</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {subscriptionPayments.map((p) => (
                    <tr key={p.id} className="hover:bg-slate-50/70 transition-colors">
                      <td className="py-3 px-4 text-slate-600 font-mono tabular-nums whitespace-nowrap">
                        {new Date(p.paidAt).toLocaleDateString()}
                      </td>
                      <td className="py-3 px-4 font-mono tabular-nums text-slate-800 font-medium whitespace-nowrap">
                        {p.transactionReference}
                      </td>
                      <td className="py-3 px-4 font-semibold text-slate-900">
                        {userSubscription.planName}
                      </td>
                      <td className="py-3 px-4 text-slate-600 capitalize whitespace-nowrap">
                        {p.paymentMethod.replace(/_/g, ' ')}
                      </td>
                      <td className="py-3 px-4 text-right font-mono tabular-nums font-semibold text-slate-900 whitespace-nowrap">
                        ${p.amount.toFixed(2)} {p.currency}
                      </td>
                      <td className="py-3 px-4 capitalize text-[#0D6B4E] font-medium whitespace-nowrap">
                        {p.paymentStatus}
                      </td>
                      <td className="py-3 px-4 text-right">
                        <button
                          type="button"
                          onClick={() => handleDownloadPaymentReceipt(p, userSubscription.planName)}
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md border border-slate-200 hover:bg-slate-100 text-slate-700 font-medium text-[11px] cursor-pointer whitespace-nowrap"
                        >
                          <Download className="w-3 h-3" />
                          <span>Save</span>
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* TAB 2: FAVORITE LOCATIONS */}
      {activeSubTab === 'favorites' && (
        <div className="bg-white rounded-xl border border-slate-200 p-5 sm:p-6 space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-slate-100">
            <div>
              <h3 className="text-sm font-bold text-slate-900">Favorite Parking Locations</h3>
              <p className="text-xs text-slate-500 mt-0.5">
                Quick navigation and live bay availability for your pinned garages.
              </p>
            </div>

            <div className="flex items-center gap-2.5">
              <span className="text-xs font-mono tabular-nums font-semibold text-slate-600">
                {maxFavoritesAllowed === Infinity
                  ? `${favoriteLots.length} Saved · Unlimited`
                  : `${favoriteLots.length} / ${maxFavoritesAllowed} Used`}
              </span>
              {isWeekly && favoriteLots.length >= maxFavoritesAllowed && (
                <button
                  type="button"
                  onClick={onUpgradePlan}
                  className="text-xs font-semibold text-[#0D6B4E] hover:text-emerald-900 border border-emerald-200 bg-emerald-50 px-3 py-1.5 rounded-lg transition-colors cursor-pointer whitespace-nowrap"
                >
                  Unlock Unlimited
                </button>
              )}
            </div>
          </div>

          {favoriteLots.length === 0 ? (
            <div className="text-center py-12 text-slate-400 space-y-2">
              <Heart className="w-10 h-10 text-slate-200 mx-auto" />
              <p className="text-sm font-semibold text-slate-700">No favorite locations saved</p>
              <p className="text-xs text-slate-500 max-w-sm mx-auto">
                Tap the heart icon on any parking facility on the map to pin it here for one-tap routing.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {favoriteLots.map((lot) => (
                <div
                  key={lot.id}
                  className="p-4 rounded-xl border border-slate-200 bg-slate-50/40 flex flex-col justify-between space-y-3"
                >
                  <div className="flex gap-3.5">
                    <img
                      src={lot.imageUrl}
                      alt={lot.name}
                      referrerPolicy="no-referrer"
                      className="w-20 h-20 rounded-lg object-cover shrink-0 border border-slate-200 bg-slate-100"
                      onError={(e) => {
                        (e.currentTarget as HTMLImageElement).src =
                          '/src/assets/images/modern_parking_facility_1793253326759.jpg';
                      }}
                    />
                    <div className="min-w-0 flex-1 space-y-1">
                      <div className="flex items-center justify-between gap-2 text-[11px]">
                        <span className="font-medium text-slate-500 capitalize">{lot.category}</span>
                        <span className="font-semibold text-[#0D6B4E] font-mono tabular-nums">
                          ${lot.hourlyRate.toFixed(2)}/hr
                        </span>
                      </div>
                      <h4 className="font-bold text-slate-900 text-sm truncate">{lot.name}</h4>
                      <p className="text-xs text-slate-500 truncate">{lot.address}</p>
                      <div className="text-xs font-mono tabular-nums text-slate-700 pt-0.5">
                        <strong className="text-slate-900">{lot.availableSpaces}</strong>
                        <span className="text-slate-400"> / {lot.totalSpaces} bays open</span>
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center justify-between pt-2.5 border-t border-slate-200/70 gap-2">
                    <button
                      type="button"
                      onClick={() => toggleFavoriteLot(lot.id)}
                      className="text-xs text-slate-500 hover:text-rose-600 font-medium flex items-center gap-1 transition-colors cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      <span>Remove</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => startNavigationToLot(lot)}
                      className="px-3.5 py-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold transition-colors flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
                    >
                      <Navigation className="w-3.5 h-3.5 text-emerald-400" />
                      <span>Navigate</span>
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* TAB 3: EXPENSE DASHBOARD */}
      {activeSubTab === 'expenses' && (
        <div className="space-y-5">
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="bg-white p-4 sm:p-5 rounded-xl border border-slate-200 space-y-1">
              <span className="text-xs text-slate-500 block">Total Parking Spend</span>
              <span className="text-2xl font-bold text-slate-900 font-mono tabular-nums block">
                ${expenseAnalytics.totalSpent.toFixed(2)}
              </span>
              <span className="text-[11px] font-mono tabular-nums text-slate-500 block">
                {expenseAnalytics.totalSessions} paid session{expenseAnalytics.totalSessions === 1 ? '' : 's'}
              </span>
            </div>

            <div className="bg-white p-4 sm:p-5 rounded-xl border border-slate-200 space-y-1">
              <span className="text-xs text-slate-500 block">Average / Session</span>
              <span className="text-2xl font-bold text-slate-900 font-mono tabular-nums block">
                ${expenseAnalytics.avgCostPerSession.toFixed(2)}
              </span>
              <span className="text-[11px] text-slate-500 block">Per stay</span>
            </div>

            <div className="bg-white p-4 sm:p-5 rounded-xl border border-slate-200 space-y-1">
              <span className="text-xs text-slate-500 block">Last 7 Days</span>
              <div className="flex items-baseline gap-2">
                <span className="text-2xl font-bold text-slate-900 font-mono tabular-nums">
                  ${expenseAnalytics.thisWeekSpent.toFixed(2)}
                </span>
                <span
                  className={`text-[11px] font-mono tabular-nums font-semibold flex items-center ${
                    expenseAnalytics.weekChangePercent > 0 ? 'text-amber-600' : 'text-[#0D6B4E]'
                  }`}
                >
                  {expenseAnalytics.weekChangePercent >= 0 ? (
                    <ArrowUp className="w-3 h-3" />
                  ) : (
                    <ArrowDown className="w-3 h-3" />
                  )}
                  {Math.abs(expenseAnalytics.weekChangePercent)}%
                </span>
              </div>
              <span className="text-[11px] font-mono tabular-nums text-slate-400 block">
                Prev 7d: ${expenseAnalytics.prevWeekSpent.toFixed(2)}
              </span>
            </div>

            <div className="bg-white p-4 sm:p-5 rounded-xl border border-slate-200 space-y-1">
              <span className="text-xs text-slate-500 block">Last 30 Days</span>
              <div className="flex items-baseline gap-2">
                <span className="text-2xl font-bold text-slate-900 font-mono tabular-nums">
                  ${expenseAnalytics.thisMonthSpent.toFixed(2)}
                </span>
                <span
                  className={`text-[11px] font-mono tabular-nums font-semibold flex items-center ${
                    expenseAnalytics.monthChangePercent > 0 ? 'text-amber-600' : 'text-[#0D6B4E]'
                  }`}
                >
                  {expenseAnalytics.monthChangePercent >= 0 ? (
                    <ArrowUp className="w-3 h-3" />
                  ) : (
                    <ArrowDown className="w-3 h-3" />
                  )}
                  {Math.abs(expenseAnalytics.monthChangePercent)}%
                </span>
              </div>
              <span className="text-[11px] font-mono tabular-nums text-slate-400 block">
                Prev 30d: ${expenseAnalytics.prevMonthSpent.toFixed(2)}
              </span>
            </div>
          </div>

          <div className="bg-white p-4 sm:p-5 rounded-xl border border-slate-200 flex flex-wrap items-center justify-between gap-3">
            <div>
              <h4 className="text-sm font-bold text-slate-900">Accounting Exports</h4>
              <p className="text-xs text-slate-500">
                Download itemized parking statements for reimbursement or tax records.
              </p>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handleExportExpensesCSV}
                disabled={expenseAnalytics.completedBookings.length === 0}
                className="px-3.5 py-2 rounded-lg bg-slate-900 hover:bg-slate-800 disabled:opacity-40 text-white text-xs font-semibold transition-colors flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
              >
                <Download className="w-3.5 h-3.5 text-emerald-400" />
                <span>Download CSV</span>
              </button>

              <button
                type="button"
                onClick={handleExportExpensesJSON}
                disabled={expenseAnalytics.completedBookings.length === 0}
                className="px-3.5 py-2 rounded-lg border border-slate-200 hover:bg-slate-50 disabled:opacity-40 text-slate-700 text-xs font-semibold transition-colors flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
              >
                <FileSpreadsheet className="w-3.5 h-3.5 text-slate-600" />
                <span>Export JSON</span>
              </button>
            </div>
          </div>

          <div className="bg-white rounded-xl p-5 border border-slate-200 space-y-4">
            <h4 className="text-sm font-bold text-slate-900">Spend by Facility</h4>
            {expenseAnalytics.topLots.length === 0 ? (
              <p className="text-xs text-slate-400">No completed parking sessions yet.</p>
            ) : (
              <div className="space-y-3">
                {expenseAnalytics.topLots.slice(0, 5).map((item, idx) => {
                  const pct = Math.round((item.spent / maxLotSpend) * 100);
                  return (
                    <div key={item.lot.id} className="space-y-1.5 text-xs">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2.5 min-w-0">
                          <span className="font-mono tabular-nums text-slate-400 w-4">
                            {idx + 1}.
                          </span>
                          <span className="font-semibold text-slate-900 truncate">{item.lot.name}</span>
                          <span className="text-slate-400 hidden sm:inline">· {item.lot.district}</span>
                        </div>
                        <div className="text-right font-mono tabular-nums whitespace-nowrap shrink-0">
                          <span className="font-semibold text-slate-900">${item.spent.toFixed(2)}</span>
                          <span className="text-slate-400 ml-2">
                            ({item.count} {item.count === 1 ? 'stay' : 'stays'})
                          </span>
                        </div>
                      </div>
                      <div className="w-full h-1.5 bg-slate-100 rounded-full overflow-hidden">
                        <div className="h-full bg-[#0D6B4E] rounded-full" style={{ width: `${pct}%` }} />
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      )}

      {/* TAB 4: SMART TELEGRAM ALERTS */}
      {activeSubTab === 'alerts' && (
        <div className="bg-white rounded-xl p-5 sm:p-6 border border-slate-200 space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-4 border-b border-slate-100">
            <div>
              <h3 className="text-sm font-bold text-slate-900">Parking Expiry Reminders</h3>
              <p className="text-xs text-slate-500">
                Choose when ParkEase alerts you in-app and via Telegram before your session expires.
              </p>
            </div>
            <span className="text-xs font-medium text-slate-600">
              Telegram: <strong className="text-slate-900">{telegramSettings.enabled ? 'Connected' : 'In-App Only'}</strong>
            </span>
          </div>

          <div className="divide-y divide-slate-100 border border-slate-200 rounded-xl overflow-hidden">
            {[
              {
                key: 'before30m' as const,
                title: '30 Minutes Before Expiration',
                desc: 'Early heads-up to wrap up meetings or walk back to the garage.',
                checked: premiumReminderSettings.before30m,
              },
              {
                key: 'before15m' as const,
                title: '15 Minutes Before Expiration',
                desc: 'Recommended reminder with a quick extend option.',
                checked: premiumReminderSettings.before15m,
              },
              {
                key: 'before5m' as const,
                title: '5 Minutes Before Expiration',
                desc: 'Final alert before overstay grace period begins.',
                checked: premiumReminderSettings.before5m,
              },
            ].map((item) => (
              <label
                key={item.key}
                className="flex items-center justify-between gap-4 p-4 hover:bg-slate-50 cursor-pointer transition-colors"
              >
                <div>
                  <span className="text-xs font-semibold text-slate-900 block">{item.title}</span>
                  <span className="text-xs text-slate-500">{item.desc}</span>
                </div>
                <input
                  type="checkbox"
                  checked={item.checked}
                  onChange={(e) => updatePremiumReminderSettings({ [item.key]: e.target.checked })}
                  className="w-4 h-4 accent-[#0D6B4E] rounded cursor-pointer shrink-0"
                />
              </label>
            ))}
          </div>

          <div className="p-3.5 rounded-lg bg-slate-50 border border-slate-200 text-xs text-slate-600 flex items-start gap-2.5">
            <CheckCircle2 className="w-4 h-4 text-[#0D6B4E] shrink-0 mt-0.5" />
            <p className="leading-relaxed">
              Extending an active booking automatically recalibrates all pending reminders to your updated departure time.
            </p>
          </div>
        </div>
      )}

      {/* TAB 5: PARTNER PARKING DISCOUNTS */}
      {activeSubTab === 'discounts' && (
        <div className="space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div>
              <h3 className="text-sm font-bold text-slate-900">Verified Partner Garage Discounts</h3>
              <p className="text-xs text-slate-500">
                Commercial member rates applied automatically during booking checkout.
              </p>
            </div>
            <span className="text-xs font-medium text-[#0D6B4E]">Auto-applied at checkout</span>
          </div>

          {partnerDiscounts.length === 0 ? (
            <div className="bg-white rounded-xl border border-slate-200 p-8 text-center text-xs text-slate-500">
              No partner discounts currently active.
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {partnerDiscounts.map((discount) => (
                <div
                  key={discount.id}
                  className="bg-white rounded-xl border border-slate-200 p-5 space-y-4 flex flex-col justify-between"
                >
                  <div className="space-y-2.5">
                    <div className="flex items-center justify-between gap-2 text-xs">
                      <span className="font-semibold text-[#0D6B4E] font-mono tabular-nums">
                        {discount.discountPercent}% OFF · Member Rate
                      </span>
                      {discount.promoCode && (
                        <button
                          type="button"
                          onClick={() => handleCopyPromo(discount.id, discount.promoCode!)}
                          className="inline-flex items-center gap-1 font-mono text-[11px] text-slate-600 hover:text-slate-900 bg-slate-50 border border-slate-200 px-2 py-0.5 rounded cursor-pointer"
                        >
                          <span>{discount.promoCode}</span>
                          {copiedPromoId === discount.id ? (
                            <Check className="w-3 h-3 text-[#0D6B4E]" />
                          ) : (
                            <Copy className="w-3 h-3" />
                          )}
                        </button>
                      )}
                    </div>

                    <div>
                      <h4 className="text-base font-bold text-slate-900">{discount.lotName}</h4>
                      <p className="text-xs text-slate-500">Operator: {discount.operatorName}</p>
                    </div>

                    <div className="p-3 bg-slate-50 border border-slate-100 rounded-lg flex items-center justify-between text-xs">
                      <div>
                        <span className="text-[11px] text-slate-400 block">Standard Rate</span>
                        <span className="line-through font-mono tabular-nums text-slate-500">
                          ${discount.normalPrice.toFixed(2)}/hr
                        </span>
                      </div>
                      <div className="text-right">
                        <span className="text-[11px] text-[#0D6B4E] block font-medium">Pass Rate</span>
                        <span className="font-bold font-mono tabular-nums text-slate-900 text-sm">
                          ${discount.discountedPrice.toFixed(2)}/hr
                        </span>
                      </div>
                    </div>

                    <p className="text-xs text-slate-600 leading-relaxed">
                      {discount.redemptionInstructions}
                    </p>
                  </div>

                  <div className="pt-3 border-t border-slate-100 flex items-center justify-between text-[11px] font-mono tabular-nums text-slate-400">
                    <span>Valid until {new Date(discount.expirationDate).toLocaleDateString()}</span>
                    <span className="text-[#0D6B4E] font-sans font-semibold">Active</span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* TAB 6: RECOMMENDATIONS & SAVED SEARCH */}
      {activeSubTab === 'recommendations' && (
        <div className="space-y-5">
          <div className="bg-white p-5 rounded-xl border border-slate-200 space-y-4">
            <div>
              <h3 className="text-sm font-bold text-slate-900">Saved Commute Criteria</h3>
              <p className="text-xs text-slate-500">
                Default preferences applied during repeat reservations and recommendations.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 divide-y sm:divide-y-0 sm:divide-x divide-slate-200 border border-slate-200 rounded-lg bg-slate-50/50 text-xs">
              <div className="p-3.5">
                <span className="text-[11px] text-slate-500 block">Max Proximity</span>
                <span className="font-bold font-mono tabular-nums text-slate-900 text-sm mt-0.5 block">
                  {savedSearchPreferences.maxDistanceKm} km radius
                </span>
              </div>
              <div className="p-3.5">
                <span className="text-[11px] text-slate-500 block">Default Duration</span>
                <span className="font-bold font-mono tabular-nums text-slate-900 text-sm mt-0.5 block">
                  {savedSearchPreferences.defaultDurationHours} hours
                </span>
              </div>
              <div className="p-3.5">
                <span className="text-[11px] text-slate-500 block">Vehicle Type</span>
                <span className="font-bold text-slate-900 text-sm mt-0.5 block">
                  {savedSearchPreferences.preferredVehicleType}
                </span>
              </div>
            </div>
          </div>

          <div className="space-y-3">
            <h4 className="text-sm font-bold text-slate-900">Recommended Garages Near Your Routine</h4>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {recommendations.map((rec) => (
                <div
                  key={rec.lot.id}
                  className="bg-white p-4 rounded-xl border border-slate-200 flex items-center justify-between gap-4"
                >
                  <div className="min-w-0 space-y-1">
                    <div className="flex items-center gap-2 text-[11px]">
                      <span className="font-semibold text-[#0D6B4E] font-mono tabular-nums">
                        {rec.matchScore}% match
                      </span>
                      <span className="text-slate-300" aria-hidden="true">·</span>
                      <span className="text-slate-500 capitalize">{rec.lot.category}</span>
                    </div>
                    <h5 className="font-bold text-slate-900 text-sm truncate">{rec.lot.name}</h5>
                    <p className="text-xs text-slate-500 truncate">{rec.lot.address}</p>
                    <div className="text-xs font-mono tabular-nums text-slate-700">
                      ${rec.lot.hourlyRate.toFixed(2)}/hr · {rec.lot.availableSpaces} bays free
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => startNavigationToLot(rec.lot)}
                    aria-label={`Navigate to ${rec.lot.name}`}
                    className="px-3 py-2 rounded-lg bg-slate-900 hover:bg-slate-800 text-white font-semibold text-xs transition-colors flex items-center gap-1.5 cursor-pointer shrink-0 whitespace-nowrap"
                  >
                    <Navigation className="w-3.5 h-3.5 text-emerald-400" />
                    <span>Route</span>
                  </button>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* TAB 7: BOOKING MANAGEMENT */}
      {activeSubTab === 'bookings' && (
        <div className="space-y-5">
          <div className="bg-white p-5 rounded-xl border border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h3 className="text-sm font-bold text-slate-900">Default Parking Duration</h3>
              <p className="text-xs text-slate-500">
                Pre-select duration when reserving a bay across Phnom Penh.
              </p>
            </div>
            <div className="inline-flex items-center gap-1 bg-slate-100 p-1 rounded-lg text-xs font-semibold self-start sm:self-auto">
              {[1, 2, 3, 4, 8].map((hrs) => (
                <button
                  key={hrs}
                  type="button"
                  onClick={() => handleSaveDurationPreference(hrs)}
                  className={`px-3 py-1.5 rounded-md font-mono tabular-nums transition-colors cursor-pointer ${
                    defaultDuration === hrs
                      ? 'bg-white text-slate-900 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {hrs}h
                </button>
              ))}
            </div>
          </div>

          {activeBooking ? (
            <div className="bg-slate-900 text-white p-5 sm:p-6 rounded-xl space-y-4">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-semibold text-emerald-400">Active Session</span>
                <span className="font-mono tabular-nums text-xs text-slate-400">
                  {activeBooking.id}
                </span>
              </div>

              <div>
                <h4 className="text-lg font-bold">{activeBooking.lotName}</h4>
                <p className="text-xs text-slate-300 mt-0.5 font-mono tabular-nums">
                  Bay {activeBooking.spaceNumber} · {activeBooking.vehiclePlate} · Ends{' '}
                  {new Date(activeBooking.endTime).toLocaleTimeString([], {
                    hour: '2-digit',
                    minute: '2-digit',
                  })}
                </p>
              </div>

              <div className="pt-3 border-t border-white/10 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-3 text-xs">
                  <span className="text-slate-300">Extend current session</span>
                  <div className="flex items-center gap-1.5">
                    {[1, 2, 3].map((h) => (
                      <button
                        key={h}
                        type="button"
                        onClick={() => setExtensionHours(h)}
                        className={`px-3 py-1 rounded-md text-xs font-mono tabular-nums font-semibold transition-colors cursor-pointer ${
                          extensionHours === h
                            ? 'bg-emerald-500 text-slate-950'
                            : 'bg-white/10 text-white hover:bg-white/20'
                        }`}
                      >
                        +{h}h
                      </button>
                    ))}
                  </div>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-3">
                  <span className="text-xs text-slate-300 font-mono tabular-nums">
                    Estimated extension: ${(activeBooking.hourlyRate * extensionHours).toFixed(2)}
                  </span>
                  <button
                    type="button"
                    onClick={() => handleExtendBookingSubmit(activeBooking.id)}
                    disabled={isExtending}
                    className="px-4 py-2 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-semibold text-xs transition-colors cursor-pointer disabled:opacity-50 whitespace-nowrap"
                  >
                    {isExtending ? 'Confirming...' : `Confirm +${extensionHours}h Extension`}
                  </button>
                </div>

                {extendResultMsg && (
                  <div
                    className={`p-3 rounded-lg text-xs ${
                      extendResultMsg.type === 'success'
                        ? 'bg-emerald-500/20 text-emerald-200 border border-emerald-500/30'
                        : 'bg-rose-500/20 text-rose-200 border border-rose-500/30'
                    }`}
                  >
                    {extendResultMsg.text}
                  </div>
                )}
              </div>
            </div>
          ) : (
            <div className="bg-white p-6 rounded-xl border border-slate-200 text-center py-8 space-y-1.5">
              <Calendar className="w-8 h-8 text-slate-300 mx-auto" />
              <h5 className="font-semibold text-slate-800 text-sm">No Active Booking</h5>
              <p className="text-xs text-slate-500 max-w-sm mx-auto">
                Active stays can be extended directly from this panel.
              </p>
            </div>
          )}

          <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
            <div className="px-5 py-4 border-b border-slate-200">
              <h4 className="text-sm font-bold text-slate-900">Recent Bookings</h4>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs border-collapse">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-200 text-slate-500 text-[11px] font-semibold">
                    <th className="py-3 px-4">Date</th>
                    <th className="py-3 px-4">Facility</th>
                    <th className="py-3 px-4">Bay</th>
                    <th className="py-3 px-4">Plate</th>
                    <th className="py-3 px-4 text-right">Duration</th>
                    <th className="py-3 px-4 text-right">Paid</th>
                    <th className="py-3 px-4">Status</th>
                    <th className="py-3 px-4 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {bookings.slice(0, 8).map((b) => (
                    <tr key={b.id} className="hover:bg-slate-50/70 transition-colors">
                      <td className="py-2.5 px-4 text-slate-600 font-mono tabular-nums whitespace-nowrap">
                        {new Date(b.createdAt).toLocaleDateString()}
                      </td>
                      <td className="py-2.5 px-4 font-semibold text-slate-900">{b.lotName}</td>
                      <td className="py-2.5 px-4 font-mono tabular-nums text-slate-700">{b.spaceNumber}</td>
                      <td className="py-2.5 px-4 font-mono text-slate-800 whitespace-nowrap">{b.vehiclePlate}</td>
                      <td className="py-2.5 px-4 text-right font-mono tabular-nums text-slate-600">{b.durationHours}h</td>
                      <td className="py-2.5 px-4 text-right font-mono tabular-nums font-semibold text-slate-900">
                        ${b.totalAmount.toFixed(2)}
                      </td>
                      <td className="py-2.5 px-4 capitalize text-slate-600">{b.status}</td>
                      <td className="py-2.5 px-4 text-right">
                        <button
                          type="button"
                          onClick={() => handleRepeatBooking(b.id)}
                          disabled={repeatingBookingId === b.id}
                          className="px-2.5 py-1 rounded-md border border-slate-200 hover:bg-slate-100 text-slate-800 font-semibold text-[11px] transition-colors cursor-pointer inline-flex items-center gap-1 disabled:opacity-50 whitespace-nowrap"
                        >
                          <RotateCw className={`w-3 h-3 text-[#0D6B4E] ${repeatingBookingId === b.id ? 'animate-spin' : ''}`} />
                          <span>{repeatingBookingId === b.id ? 'Booking...' : 'Repeat'}</span>
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* TAB 8: PRIORITY CUSTOMER SUPPORT */}
      {activeSubTab === 'support' && (
        <div className="space-y-5">
          <div className="bg-white p-5 rounded-xl border border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <div className="flex items-center gap-2 text-xs text-slate-500">
                <span>Member Support</span>
                <span aria-hidden="true">·</span>
                <span className={isMonthlyOrYearly ? 'font-semibold text-[#0D6B4E]' : 'text-slate-600'}>
                  {isMonthlyOrYearly ? 'Priority Queue Enabled' : 'Standard Queue'}
                </span>
              </div>
              <h3 className="text-base font-bold text-slate-900 mt-0.5">ParkEase Member Concierge</h3>
              <p className="text-xs text-slate-500">
                Gate access help, billing verification, and partner garage assistance.
              </p>
            </div>
            <div className="text-xs sm:text-right font-mono tabular-nums text-slate-600">
              <div className="font-semibold text-slate-900">07:00 – 22:00 ICT</div>
              <div>Target reply: {isMonthlyOrYearly ? '< 15 mins' : '< 1 hr'}</div>
            </div>
          </div>

          {isWeekly && (
            <div className="p-3.5 rounded-xl bg-amber-50 border border-amber-200 text-xs text-amber-900 flex flex-wrap items-center justify-between gap-2">
              <span>Weekly Pass uses standard queue routing. Upgrade to Monthly or Yearly for 15-minute VIP routing.</span>
              <button
                type="button"
                onClick={onUpgradePlan}
                className="font-semibold text-amber-950 underline cursor-pointer whitespace-nowrap"
              >
                Upgrade Plan
              </button>
            </div>
          )}

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="bg-white p-5 rounded-xl border border-slate-200 flex flex-col justify-between space-y-4">
              <div className="space-y-1.5">
                <Smartphone className="w-5 h-5 text-[#0D6B4E]" />
                <h4 className="text-sm font-bold text-slate-900">Telegram Dispatch</h4>
                <p className="text-xs text-slate-500">Direct chat with duty supervisors in Phnom Penh.</p>
              </div>
              <a
                href="https://t.me/ParkEaseKHbot"
                target="_blank"
                rel="noopener noreferrer"
                className="w-full py-2 px-3 rounded-lg bg-slate-900 hover:bg-slate-800 text-white font-semibold text-xs transition-colors flex items-center justify-center gap-1.5 whitespace-nowrap"
              >
                <span>Open @ParkEaseKHbot</span>
                <ExternalLink className="w-3.5 h-3.5" />
              </a>
            </div>

            <div className="bg-white p-5 rounded-xl border border-slate-200 flex flex-col justify-between space-y-4">
              <div className="space-y-1.5">
                <Mail className="w-5 h-5 text-[#0D6B4E]" />
                <h4 className="text-sm font-bold text-slate-900">Operations Email</h4>
                <p className="text-xs text-slate-500">Receipts, corporate billing, or dispute documentation.</p>
              </div>
              <a
                href="mailto:support@smartparking.com.kh?subject=ParkEase%20Pass%20Member%20Assistance"
                className="w-full py-2 px-3 rounded-lg border border-slate-200 hover:bg-slate-50 text-slate-800 font-semibold text-xs transition-colors text-center whitespace-nowrap"
              >
                support@smartparking.com.kh
              </a>
            </div>

            <div className="bg-white p-5 rounded-xl border border-slate-200 flex flex-col justify-between space-y-4">
              <div className="space-y-1.5">
                <Phone className="w-5 h-5 text-[#0D6B4E]" />
                <h4 className="text-sm font-bold text-slate-900">Gate Emergency Line</h4>
                <p className="text-xs text-slate-500">Immediate barrier clearance or ALPR plate assistance.</p>
              </div>
              <a
                href="tel:+85523999888"
                className="w-full py-2 px-3 rounded-lg bg-[#0D6B4E] hover:bg-[#09533C] text-white font-semibold text-xs font-mono tabular-nums transition-colors text-center whitespace-nowrap"
              >
                +855 23 999 888
              </a>
            </div>
          </div>

          <div className="bg-white p-5 sm:p-6 rounded-xl border border-slate-200 space-y-4">
            <div>
              <h4 className="text-sm font-bold text-slate-900">Submit Tracked Ticket</h4>
              <p className="text-xs text-slate-500">
                Updates will be sent to {activeUserProfile.email}
                {telegramSettings.enabled ? ' and your linked Telegram bot.' : '.'}
              </p>
            </div>

            {supportSubmitted ? (
              <div className="p-5 rounded-xl bg-emerald-50 border border-emerald-200 text-center space-y-2">
                <CheckCircle2 className="w-7 h-7 text-[#0D6B4E] mx-auto" />
                <h5 className="font-bold text-slate-900 text-sm">Ticket Logged</h5>
                <p className="text-xs text-slate-600 max-w-md mx-auto">
                  Reference <span className="font-mono font-semibold text-slate-900">#{supportTicketRef}</span> created for{' '}
                  <strong>{activeUserProfile.name}</strong>. Our specialist team will follow up via{' '}
                  {telegramSettings.enabled ? 'Telegram and ' : ''}
                  {activeUserProfile.email}.
                </p>
                <button
                  type="button"
                  onClick={() => setSupportSubmitted(false)}
                  className="text-xs font-semibold text-[#0D6B4E] underline cursor-pointer"
                >
                  Submit another ticket
                </button>
              </div>
            ) : (
              <form onSubmit={handleSupportSubmit} className="space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label htmlFor="support-cat" className="text-xs font-semibold text-slate-700 block mb-1">
                      Category
                    </label>
                    <select
                      id="support-cat"
                      value={supportCategory}
                      onChange={(e) => setSupportCategory(e.target.value)}
                      className="w-full text-xs p-2.5 rounded-lg border border-slate-300 bg-slate-50 focus:bg-white outline-none"
                    >
                      <option value="booking_assistance">Booking Assistance / Bay Access</option>
                      <option value="gate_barrier">Gate Barrier Recognition</option>
                      <option value="payment_dispute">Payment / Billing Inquiry</option>
                      <option value="partner_offer">Partner Discount Eligibility</option>
                      <option value="account_subscription">Pass Plan Adjustment</option>
                    </select>
                  </div>

                  <div>
                    <label htmlFor="support-ref" className="text-xs font-semibold text-slate-700 block mb-1">
                      Booking Reference (Optional)
                    </label>
                    <input
                      id="support-ref"
                      type="text"
                      placeholder="e.g. BK-KH-2026-8821"
                      value={supportBookingRef}
                      onChange={(e) => setSupportBookingRef(e.target.value)}
                      className="w-full text-xs p-2.5 rounded-lg border border-slate-300 bg-slate-50 focus:bg-white outline-none font-mono"
                    />
                  </div>
                </div>

                <div>
                  <label htmlFor="support-msg" className="text-xs font-semibold text-slate-700 block mb-1">
                    Details
                  </label>
                  <textarea
                    id="support-msg"
                    rows={3}
                    required
                    placeholder="Include the parking facility, plate number, and issue description..."
                    value={supportMessage}
                    onChange={(e) => setSupportMessage(e.target.value)}
                    className="w-full text-xs p-2.5 rounded-lg border border-slate-300 bg-slate-50 focus:bg-white outline-none resize-none"
                  />
                </div>

                <div className="flex justify-end">
                  <button
                    type="submit"
                    disabled={isSubmittingSupport}
                    className="px-5 py-2.5 rounded-lg bg-slate-900 hover:bg-slate-800 text-white font-semibold text-xs transition-colors cursor-pointer flex items-center gap-1.5 disabled:opacity-50 whitespace-nowrap"
                  >
                    <Send className="w-3.5 h-3.5 text-emerald-400" />
                    <span>{isSubmittingSupport ? 'Submitting...' : 'Submit Ticket'}</span>
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}

      {/* CANCELLATION DIALOG */}
      {isCancelDialogOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Cancel Membership"
          className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-4"
        >
          <div className="bg-white rounded-2xl border border-slate-200 shadow-xl max-w-md w-full p-6 space-y-4">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 flex items-center justify-center shrink-0">
                <AlertTriangle className="w-5 h-5" />
              </div>
              <div>
                <h4 className="text-base font-bold text-slate-900">Cancel ParkEase Pass?</h4>
                <p className="text-xs text-slate-500">Review cancellation terms below.</p>
              </div>
            </div>

            <div className="p-3.5 rounded-xl bg-amber-50 border border-amber-200 text-xs text-amber-900 space-y-1">
              <strong className="block font-semibold text-amber-950">Cancellation Terms</strong>
              <ul className="list-disc list-inside space-y-1 text-amber-800 text-[11px]">
                <li>Auto-renewal stops immediately with no future charges.</li>
                <li>Pass fees are separate from parking charges and non-refundable.</li>
                <li>All receipts and past booking records remain accessible.</li>
              </ul>
            </div>

            <div className="space-y-1">
              <label htmlFor="cancel-reason" className="text-xs font-semibold text-slate-700 block">
                Reason
              </label>
              <select
                id="cancel-reason"
                value={cancelReason}
                onChange={(e) => setCancelReason(e.target.value)}
                className="w-full text-xs p-2.5 rounded-lg border border-slate-300 bg-slate-50 focus:bg-white outline-none"
              >
                <option value="Temporary travel / no longer in city">Temporary travel / no longer in city</option>
                <option value="Switching to a different plan">Switching to a different plan</option>
                <option value="Prefer pay-per-use bookings">Prefer pay-per-use bookings</option>
                <option value="Other feedback">Other feedback</option>
              </select>
            </div>

            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setIsCancelDialogOpen(false)}
                disabled={isCancelling}
                className="px-4 py-2 rounded-lg border border-slate-200 text-xs font-semibold text-slate-700 hover:bg-slate-50 transition-colors cursor-pointer whitespace-nowrap"
              >
                Keep Pass
              </button>
              <button
                type="button"
                onClick={handleCancelConfirm}
                disabled={isCancelling}
                className="px-4 py-2 rounded-lg bg-rose-600 hover:bg-rose-700 text-white text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap"
              >
                {isCancelling ? 'Cancelling...' : 'Confirm Cancellation'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
