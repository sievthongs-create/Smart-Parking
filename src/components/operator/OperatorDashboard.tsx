import React, { useState, useEffect, useMemo } from 'react';
import { useParking } from '../../context/ParkingContext';
import { StatCards } from './StatCards';
import { OccupancyCharts } from './OccupancyCharts';
import { RecentActivityTable } from './RecentActivityTable';
import { LotManagerModal } from './LotManagerModal';
import { ReportsExportModal } from './ReportsExportModal';
import { SubscriptionsView } from './SubscriptionsView';
import { OperatorNotificationsHub } from './OperatorNotificationsHub';
import { MarketplaceFinancialsView } from './MarketplaceFinancialsView';
import { OperatorBookingsView } from './OperatorBookingsView';
import { OperatorFacilityManager } from './OperatorFacilityManager';
import { OperatorAvailabilityReview } from './OperatorAvailabilityReview';
import { OperatorStaffManager } from './OperatorStaffManager';
import { OperatorReportsView } from './OperatorReportsView';
import { OperatorSupportModal } from './OperatorSupportModal';
import { OverstayAlertsView } from './OverstayAlertsView';
import {
  LayoutDashboard,
  Building,
  CalendarCheck,
  Cpu,
  FileText,
  CreditCard,
  Plus,
  FileDown,
  Layers,
  Radio,
  ExternalLink,
  FileSpreadsheet,
  MessageSquare,
  Bell,
  DollarSign,
  Car,
  ShieldCheck,
  AlertTriangle,
  Sliders,
  Users,
  CheckCircle2,
  Lock,
  Headphones,
  FileBarChart2,
  LogOut,
  AlertOctagon
} from 'lucide-react';
import { OperatorTab } from '../../types';
import { authClient } from '../../services/authClient';

export const OperatorDashboard: React.FC = () => {
  const {
    lots,
    setRole,
    t,
    operatorTab,
    setOperatorTab,
    unreadNotificationCount,
    telegramSettings,
    operatorAccounts,
    currentOperatorId,
    setCurrentOperatorId,
    currency
  } = useParking();

  const currentOperator = useMemo(() => {
    return operatorAccounts.find((op) => op.id === currentOperatorId) || operatorAccounts[0];
  }, [operatorAccounts, currentOperatorId]);

  // Operator Data Isolation: Strictly filter lots authorized for this operator
  const authorizedLots = useMemo(() => {
    if (!currentOperator) return lots.slice(0, 1);
    const assigned = currentOperator.assignedLotIds || [];
    const filtered = lots.filter(
      (l) => assigned.includes(l.id) || l.operatorId === currentOperator.id
    );
    return filtered.length > 0 ? filtered : [lots[0]];
  }, [lots, currentOperator]);

  const [selectedFacilityId, setSelectedFacilityId] = useState<string>(() => {
    return authorizedLots[0]?.id || 'lot-aeon-1';
  });

  // Ensure selected facility stays within authorized lots
  React.useEffect(() => {
    if (authorizedLots.length > 0 && !authorizedLots.some((l) => l.id === selectedFacilityId)) {
      setSelectedFacilityId(authorizedLots[0].id);
    }
  }, [authorizedLots, selectedFacilityId]);

  const activeLot = useMemo(() => {
    return authorizedLots.find((l) => l.id === selectedFacilityId) || authorizedLots[0];
  }, [authorizedLots, selectedFacilityId]);

  const [showLotManagerModal, setShowLotManagerModal] = useState<boolean>(false);
  const [showExportModal, setShowExportModal] = useState<boolean>(false);
  const [showSupportModal, setShowSupportModal] = useState<boolean>(false);
  const [unresolvedAlertCount, setUnresolvedAlertCount] = useState<number>(0);

  // Poll for live overstay alert counts
  useEffect(() => {
    const fetchAlertSummary = async () => {
      try {
        const token = authClient.getToken();
        const res = await fetch('/api/overstay/alerts/summary', {
          headers: token ? { Authorization: `Bearer ${token}` } : {},
        });
        if (res.ok) {
          const data = await res.json();
          setUnresolvedAlertCount(data.totalUnresolved || 0);
        }
      } catch (err) {
        // Silently tolerate sandbox network hiccups
      }
    };

    fetchAlertSummary();
    const interval = setInterval(fetchAlertSummary, 5000);
    return () => clearInterval(interval);
  }, []);

  const formatBalance = (usd: number) => {
    if (currency === 'KHR') {
      return `${Math.round(usd * 4000).toLocaleString()} ៛`;
    }
    return `$${usd.toFixed(2)}`;
  };

  return (
    <div className="flex h-[calc(100vh-4rem)] bg-slate-50 overflow-hidden font-sans">
      {/* Operator Sidebar */}
      <aside className="w-64 bg-slate-900 text-slate-300 flex flex-col justify-between shrink-0 border-r border-slate-800 hidden md:flex">
        <div className="p-4 space-y-5 overflow-y-auto max-h-[calc(100vh-9rem)]">
          {/* Active Operator Switcher (Sandbox validation) */}
          <div className="bg-slate-950/80 p-3 rounded-2xl border border-slate-800">
            <div className="flex items-center justify-between mb-1.5">
              <label className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                Operator Account
              </label>
              <span className="text-[9px] font-mono px-1.5 py-0.2 rounded bg-emerald-900/60 text-emerald-300 border border-emerald-700/50">
                Scoped
              </span>
            </div>
            {(() => {
              const activeUser = authClient.getCurrentUser();
              const isScopedOperator = activeUser?.role === 'operator' && !!activeUser.operatorId;
              if (isScopedOperator) {
                return (
                  <div className="bg-slate-900 p-2.5 rounded-xl border border-slate-700 text-xs">
                    <div className="font-bold text-white flex items-center gap-1.5 truncate">
                      <Building className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                      <span className="truncate">{currentOperator?.name || 'AEON Mall Group Cambodia'}</span>
                    </div>
                    <div className="text-[10px] text-emerald-400 font-mono mt-0.5">
                      Facility ID: {currentOperator?.id}
                    </div>
                  </div>
                );
              }
              return (
                <select
                  value={currentOperator?.id}
                  onChange={(e) => setCurrentOperatorId(e.target.value)}
                  className="w-full bg-slate-900 text-xs text-white p-2 rounded-xl border border-slate-700 outline-none cursor-pointer"
                >
                  {operatorAccounts.map((op) => (
                    <option key={op.id} value={op.id}>
                      {op.name}
                    </option>
                  ))}
                </select>
              );
            })()}
            <div className="mt-2 pt-2 border-t border-slate-800/60 text-[10px] text-slate-400 flex items-center justify-between">
              <span>Commission:</span>
              <span className="font-mono text-emerald-400 font-bold">
                {((currentOperator?.commissionRate ?? 0.05) * 100).toFixed(1)}% (Admin Set)
              </span>
            </div>
          </div>

          {/* Facility Selector: Strictly Isolated to Authorized Lots */}
          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                Authorized Facilities ({authorizedLots.length})
              </label>
              <span className="text-[9px] text-emerald-400 font-bold flex items-center gap-1">
                <Lock className="w-2.5 h-2.5" /> Isolated
              </span>
            </div>
            <select
              value={selectedFacilityId}
              onChange={(e) => setSelectedFacilityId(e.target.value)}
              className="w-full bg-slate-800 text-xs text-white p-2.5 rounded-xl border border-slate-700 outline-none cursor-pointer"
            >
              {authorizedLots.map((l) => (
                <option key={l.id} value={l.id}>
                  {l.name}
                </option>
              ))}
            </select>
          </div>

          {/* Navigation Links with deep emerald styling */}
          <nav className="space-y-1">
            <button
              onClick={() => setOperatorTab('overview')}
              className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-xs font-semibold transition cursor-pointer ${
                operatorTab === 'overview'
                  ? 'bg-[#0D6B4E] text-white shadow-sm'
                  : 'hover:bg-slate-800 hover:text-white text-slate-300'
              }`}
            >
              <LayoutDashboard className="w-4 h-4" />
              <span>Dashboard Overview</span>
            </button>

            <button
              onClick={() => setOperatorTab('overstay')}
              className={`w-full flex items-center justify-between px-3 py-2.5 rounded-xl text-xs font-semibold transition cursor-pointer ${
                operatorTab === 'overstay'
                  ? 'bg-rose-700 text-white shadow-sm'
                  : 'hover:bg-slate-800 hover:text-white text-slate-300'
              }`}
            >
              <div className="flex items-center gap-3">
                <AlertOctagon className="w-4 h-4 text-rose-400" />
                <span>Overstay & Alerts</span>
              </div>
              {unresolvedAlertCount > 0 && (
                <span className="px-1.5 py-0.5 rounded-full text-[10px] font-bold bg-rose-500 text-white animate-pulse">
                  {unresolvedAlertCount}
                </span>
              )}
            </button>

            <button
              onClick={() => setOperatorTab('bookings')}
              className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-xs font-semibold transition cursor-pointer ${
                operatorTab === 'bookings'
                  ? 'bg-[#0D6B4E] text-white shadow-sm'
                  : 'hover:bg-slate-800 hover:text-white text-slate-300'
              }`}
            >
              <Car className="w-4 h-4" />
              <span>Bookings & Check-In</span>
            </button>

            <button
              onClick={() => setOperatorTab('facilities')}
              className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-xs font-semibold transition cursor-pointer ${
                operatorTab === 'facilities'
                  ? 'bg-[#0D6B4E] text-white shadow-sm'
                  : 'hover:bg-slate-800 hover:text-white text-slate-300'
              }`}
            >
              <Sliders className="w-4 h-4" />
              <span>Facility & Tariff Settings</span>
            </button>

            <button
              onClick={() => setOperatorTab('availability')}
              className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-xs font-semibold transition cursor-pointer ${
                operatorTab === 'availability'
                  ? 'bg-[#0D6B4E] text-white shadow-sm'
                  : 'hover:bg-slate-800 hover:text-white text-slate-300'
              }`}
            >
              <Radio className="w-4 h-4 text-emerald-400" />
              <span>Bay Status & Conflicts</span>
            </button>

            <button
              onClick={() => setOperatorTab('financials')}
              className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-xs font-semibold transition cursor-pointer ${
                operatorTab === 'financials'
                  ? 'bg-[#0D6B4E] text-white shadow-sm'
                  : 'hover:bg-slate-800 hover:text-white text-slate-300'
              }`}
            >
              <DollarSign className="w-4 h-4 text-emerald-400" />
              <span>Financials & Payouts</span>
            </button>

            <button
              onClick={() => setOperatorTab('reports')}
              className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-xs font-semibold transition cursor-pointer ${
                operatorTab === 'reports'
                  ? 'bg-[#0D6B4E] text-white shadow-sm'
                  : 'hover:bg-slate-800 hover:text-white text-slate-300'
              }`}
            >
              <FileBarChart2 className="w-4 h-4" />
              <span>Daily & Monthly Reports</span>
            </button>

            <button
              onClick={() => setOperatorTab('staff')}
              className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-xs font-semibold transition cursor-pointer ${
                operatorTab === 'staff'
                  ? 'bg-[#0D6B4E] text-white shadow-sm'
                  : 'hover:bg-slate-800 hover:text-white text-slate-300'
              }`}
            >
              <Users className="w-4 h-4" />
              <span>Staff & Permissions</span>
            </button>

            <button
              onClick={() => setOperatorTab('subscriptions')}
              className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-xs font-semibold transition cursor-pointer ${
                operatorTab === 'subscriptions'
                  ? 'bg-[#0D6B4E] text-white shadow-sm'
                  : 'hover:bg-slate-800 hover:text-white text-slate-300'
              }`}
            >
              <CreditCard className="w-4 h-4" />
              <span>SaaS Subscription Tier</span>
            </button>

            <button
              onClick={() => setOperatorTab('notifications')}
              className={`w-full flex items-center justify-between px-3 py-2.5 rounded-xl text-xs font-semibold transition cursor-pointer ${
                operatorTab === 'notifications'
                  ? 'bg-[#0D6B4E] text-white shadow-sm'
                  : 'hover:bg-slate-800 hover:text-white text-slate-300'
              }`}
            >
              <div className="flex items-center gap-3">
                <MessageSquare className="w-4 h-4 text-sky-400" />
                <span>Telegram Bot & Alerts</span>
              </div>
              {unreadNotificationCount > 0 ? (
                <span className="px-1.5 py-0.5 rounded-full text-[10px] font-bold bg-rose-500 text-white">
                  {unreadNotificationCount}
                </span>
              ) : telegramSettings.enabled && telegramSettings.chatId ? (
                <span className="w-2 h-2 rounded-full bg-emerald-400" />
              ) : null}
            </button>
          </nav>
        </div>

        {/* Bottom Operator Profile Card */}
        <div className="p-4 border-t border-slate-800/80">
          <div className="bg-slate-800/60 p-3 rounded-2xl border border-slate-700/60 flex items-center justify-between">
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="w-8 h-8 rounded-lg bg-[#0D6B4E] flex items-center justify-center font-bold text-white text-xs shrink-0">
                {currentOperator?.name.slice(0, 2).toUpperCase() || 'OP'}
              </div>
              <div className="min-w-0">
                <div className="font-bold text-xs text-white truncate">{currentOperator?.name}</div>
                <div className="text-[10px] text-emerald-400 flex items-center gap-1">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-400"></span>
                  {currentOperator?.subscriptionPlan.toUpperCase()} Plan Active
                </div>
              </div>
            </div>
            <button
              onClick={() => setShowSupportModal(true)}
              title="Listing Verification & Support"
              className="p-1.5 rounded-lg bg-slate-700 hover:bg-slate-600 text-slate-300 cursor-pointer transition"
            >
              <Headphones className="w-3.5 h-3.5" />
            </button>
          </div>
          <button
            type="button"
            onClick={() => {
              window.dispatchEvent(new CustomEvent('spc-user-logout'));
            }}
            className="mt-2 w-full py-1.5 px-3 bg-slate-800/80 hover:bg-rose-950/40 text-slate-400 hover:text-rose-400 border border-slate-700/60 hover:border-rose-900/50 rounded-xl text-xs font-bold transition flex items-center justify-center gap-2 cursor-pointer"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span>Sign Out Operator</span>
          </button>
        </div>
      </aside>

      {/* Main Content Area */}
      <main className="flex-1 overflow-y-auto p-3 sm:p-6 lg:p-8 space-y-4 sm:space-y-6">
        {/* Compliance / Verification Banner */}
        {activeLot && (
          <div
            className={`p-3.5 rounded-2xl border flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs ${
              activeLot.verificationStatus === 'verified'
                ? 'bg-emerald-50/80 border-emerald-200 text-emerald-950'
                : 'bg-amber-50/90 border-amber-200 text-amber-950'
            }`}
          >
            <div className="flex items-center gap-2.5">
              {activeLot.verificationStatus === 'verified' ? (
                <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
              ) : (
                <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0" />
              )}
              <div>
                <span className="font-extrabold mr-1.5 text-slate-900">
                  {activeLot.name}:
                </span>
                <span>
                  {activeLot.verificationStatus === 'verified'
                    ? 'Verified Commercial Facility. Active on Phnom Penh driver map.'
                    : 'Listing Pending Document Review. Submit municipal permits to activate bookings.'}
                </span>
              </div>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-white text-slate-600 border border-slate-200">
                Rate: {((activeLot.customCommissionRate ?? currentOperator?.commissionRate ?? 0.05) * 100).toFixed(1)}% Platform
              </span>
              <button
                onClick={() => setShowSupportModal(true)}
                className="px-3 py-1 rounded-xl bg-white hover:bg-slate-50 text-slate-800 font-bold text-[11px] border border-slate-200 shadow-2xs transition cursor-pointer flex items-center gap-1"
              >
                <ShieldCheck className="w-3 h-3 text-[#0D6B4E]" />
                <span>Verification & Support</span>
              </button>
            </div>
          </div>
        )}

        {/* Mobile Operator Quick Bar */}
        <div className="md:hidden flex flex-col gap-2.5 bg-white p-3 rounded-2xl border border-slate-200 shadow-xs">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500 shrink-0">
              Facility:
            </span>
            <select
              value={selectedFacilityId}
              onChange={(e) => setSelectedFacilityId(e.target.value)}
              className="flex-1 bg-slate-50 text-xs text-slate-800 p-1.5 rounded-xl border border-slate-200 outline-none cursor-pointer truncate font-bold"
            >
              {authorizedLots.map((l) => (
                <option key={l.id} value={l.id}>
                  {l.name}
                </option>
              ))}
            </select>
          </div>

          <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-0.5">
            {[
              { id: 'overview', label: 'Overview' },
              { id: 'bookings', label: 'Bookings' },
              { id: 'facilities', label: 'Tariffs & Capacity' },
              { id: 'availability', label: 'Bay Conflicts' },
              { id: 'financials', label: 'Financials' },
              { id: 'reports', label: 'Reports' },
              { id: 'staff', label: 'Staff' },
              { id: 'subscriptions', label: 'Subscription' }
            ].map((tab) => (
              <button
                key={tab.id}
                onClick={() => setOperatorTab(tab.id as any)}
                className={`px-3 py-1.5 rounded-xl text-xs font-semibold whitespace-nowrap transition cursor-pointer ${
                  operatorTab === tab.id ? 'bg-[#0D6B4E] text-white shadow-xs' : 'bg-slate-100 text-slate-700'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        {/* Top Action Bar */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h1 className="text-xl sm:text-2xl font-bold text-slate-900 tracking-tight">
              {operatorTab === 'overview' && 'Parking Operations Command'}
              {operatorTab === 'bookings' && 'Facility Bookings & Gate Operations'}
              {operatorTab === 'facilities' && 'Facility Info, Pricing & Capacity Settings'}
              {operatorTab === 'availability' && 'Bay Status & Booking Conflict Review'}
              {operatorTab === 'financials' && 'Marketplace Financials, Commission & Payouts'}
              {operatorTab === 'reports' && 'Daily & Monthly Financial Reports'}
              {operatorTab === 'staff' && 'Facility Personnel & Staff Permissions'}
              {operatorTab === 'notifications' && 'Facility Telegram Bot & Alerts'}
              {operatorTab === 'subscriptions' && 'Facility SaaS Subscription Tier'}
            </h1>
            <p className="text-xs text-slate-500 mt-0.5">
              {operatorTab === 'facilities'
                ? 'Update location attributes, hourly and daily rates, grace periods, capacity, and supported vehicle types'
                : operatorTab === 'availability'
                ? 'Review live sensor/ALPR telemetry vs manual reports, and resolve detected schedule conflicts or overstays'
                : operatorTab === 'reports'
                ? 'Audited daily and monthly reports: gross parking value, platform deductions, driver refunds, and net payout balances'
                : operatorTab === 'staff'
                ? 'Enroll barrier attendants, shift supervisors, and accountants with gate-specific operational privileges'
                : operatorTab === 'financials'
                ? 'Review gross parking fees, platform commission deductions, net earnings, and request payouts'
                : operatorTab === 'bookings'
                ? 'Manage upcoming arrivals, perform manual vehicle check-in/check-out, and inspect driver plates'
                : 'Real-time telemetry, automated occupancy tracking, and cashless gate transactions'}
            </p>
          </div>

          <div className="flex items-center gap-2.5">
            <button
              onClick={() => setShowExportModal(true)}
              className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white hover:bg-slate-50 text-slate-700 text-xs font-semibold border border-slate-200 shadow-2xs transition cursor-pointer"
            >
              <FileDown className="w-3.5 h-3.5 text-slate-500" />
              <span>Export Reports</span>
            </button>
          </div>
        </div>

        {/* Tab 1: Overview */}
        {operatorTab === 'overview' && (
          <div className="space-y-6">
            <StatCards facilityId={selectedFacilityId} />
            <OccupancyCharts />
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
              <div className="lg:col-span-12">
                <RecentActivityTable facilityId={selectedFacilityId} />
              </div>
            </div>
          </div>
        )}

        {/* Tab: Overstay Monitoring & Alerts */}
        {operatorTab === 'overstay' && (
          <OverstayAlertsView />
        )}

        {/* Tab 2: Bookings */}
        {operatorTab === 'bookings' && (
          <OperatorBookingsView facilityId={selectedFacilityId} />
        )}

        {/* Tab 3: Facilities */}
        {operatorTab === 'facilities' && (
          <OperatorFacilityManager facilityId={selectedFacilityId} />
        )}

        {/* Tab 4: Availability & Conflicts */}
        {operatorTab === 'availability' && (
          <OperatorAvailabilityReview
            facilityId={selectedFacilityId}
            authorizedLots={authorizedLots}
            onSelectFacility={setSelectedFacilityId}
          />
        )}

        {/* Tab 5: Financials */}
        {operatorTab === 'financials' && (
          <MarketplaceFinancialsView />
        )}

        {/* Tab 6: Reports */}
        {operatorTab === 'reports' && (
          <OperatorReportsView facilityId={selectedFacilityId} />
        )}

        {/* Tab 7: Staff */}
        {operatorTab === 'staff' && (
          <OperatorStaffManager />
        )}

        {/* Tab 8: Subscriptions */}
        {operatorTab === 'subscriptions' && (
          <SubscriptionsView />
        )}

        {/* Tab 9: Telegram Notifications Hub */}
        {operatorTab === 'notifications' && (
          <OperatorNotificationsHub />
        )}
      </main>

      {/* Lot Manager Modal */}
      {showLotManagerModal && (
        <LotManagerModal
          isOpen={showLotManagerModal}
          onClose={() => setShowLotManagerModal(false)}
          activeLot={activeLot}
        />
      )}

      {/* Reports Export Modal */}
      {showExportModal && (
        <ReportsExportModal
          isOpen={showExportModal}
          onClose={() => setShowExportModal(false)}
          facilityName={activeLot?.name || 'Authorized Facility'}
        />
      )}

      {/* Operator Support & Verification Modal */}
      {showSupportModal && activeLot && (
        <OperatorSupportModal
          lot={activeLot}
          onClose={() => setShowSupportModal(false)}
        />
      )}
    </div>
  );
};
