import React, { useState, useEffect, useMemo } from 'react';
import {
  AlertTriangle,
  Clock,
  Car,
  Search,
  Filter,
  RefreshCw,
  Phone,
  Send,
  CheckCircle2,
  XCircle,
  Eye,
  Sliders,
  ShieldAlert,
  ArrowUpRight,
  FileText,
  UserCheck,
  Building,
  Check,
  X,
  MessageSquare,
  AlertOctagon,
  ChevronRight,
  Info,
  DollarSign,
  FastForward,
  RotateCcw,
  Sparkles
} from 'lucide-react';
import { OverstayAlert, AlertPriority } from '../../types';
import { useParking } from '../../context/ParkingContext';
import { authClient } from '../../services/authClient';

export const OverstayAlertsView: React.FC = () => {
  const { currentOperatorId, lots, currency } = useParking();
  const [alerts, setAlerts] = useState<OverstayAlert[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [isRefreshing, setIsRefreshing] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);

  // Filters
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [priorityFilter, setPriorityFilter] = useState<string>('all');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [showResolved, setShowResolved] = useState<boolean>(false);

  // Modals & Action States
  const [selectedAlert, setSelectedAlert] = useState<OverstayAlert | null>(null);
  const [actionType, setActionType] = useState<
    | 'view'
    | 'confirm_present'
    | 'record_exit'
    | 'notify_driver'
    | 'allow_extension'
    | 'waive_charge'
    | 'mark_disputed'
    | 'escalate'
    | 'resolve'
    | null
  >(null);

  // Action form states
  const [actionNotes, setActionNotes] = useState<string>('');
  const [customNotifyMsg, setCustomNotifyMsg] = useState<string>('');
  const [extensionHours, setExtensionHours] = useState<number>(1);
  const [waiveReason, setWaiveReason] = useState<string>('');
  const [adjustedAmount, setAdjustedAmount] = useState<number>(0);
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 4000);
  };

  // Time Jump & Edge Case Simulation State
  const [simStatus, setSimStatus] = useState<any | null>(null);
  const [isSimulating, setIsSimulating] = useState<boolean>(false);

  const fetchSimStatus = async () => {
    try {
      const res = await fetch('/api/overstay/simulation/status');
      if (res.ok) {
        const data = await res.json();
        setSimStatus(data);
      }
    } catch {
      // Tolerant
    }
  };

  const handleAdvanceTime = async (mins: number) => {
    setIsSimulating(true);
    try {
      const token = authClient.getToken();
      const res = await fetch('/api/overstay/simulation/advance-time', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: token ? `Bearer ${token}` : '',
        },
        body: JSON.stringify({ minutes: mins }),
      });
      const data = await res.json();
      if (res.ok) {
        setSimStatus(data);
        showToast(data.message || `Server clock advanced +${mins}m.`);
        fetchAlerts();
      } else {
        showToast(data.error || 'Failed to advance time');
      }
    } catch {
      showToast('Network error advancing server time');
    } finally {
      setIsSimulating(false);
    }
  };

  const handleResetTime = async () => {
    setIsSimulating(true);
    try {
      const token = authClient.getToken();
      const res = await fetch('/api/overstay/simulation/reset-time', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: token ? `Bearer ${token}` : '',
        },
      });
      const data = await res.json();
      if (res.ok) {
        setSimStatus(data);
        showToast(data.message || 'Server time reset to live clock.');
        fetchAlerts();
      } else {
        showToast(data.error || 'Failed to reset time');
      }
    } catch {
      showToast('Network error resetting server time');
    } finally {
      setIsSimulating(false);
    }
  };

  const handleTriggerScenario = async (scenario: string) => {
    setIsSimulating(true);
    try {
      const token = authClient.getToken();
      const res = await fetch('/api/overstay/simulation/trigger-scenario', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: token ? `Bearer ${token}` : '',
        },
        body: JSON.stringify({ scenario }),
      });
      const data = await res.json();
      if (res.ok) {
        setSimStatus(data);
        showToast(data.message || `Scenario ${scenario} triggered.`);
        fetchAlerts();
      } else {
        showToast(data.error || 'Failed to trigger scenario');
      }
    } catch {
      showToast('Network error triggering scenario');
    } finally {
      setIsSimulating(false);
    }
  };

  const fetchAlerts = async (silent = false) => {
    if (!silent) setIsRefreshing(true);
    try {
      const token = authClient.getToken();
      const res = await fetch('/api/overstay/alerts', {
        headers: token ? { Authorization: `Bearer ${token}` } : {},
      });
      if (!res.ok) {
        throw new Error(`Failed to load overstay alerts (${res.status})`);
      }
      const data = await res.json();
      setAlerts(data.alerts || []);
      setError(null);
    } catch (err: any) {
      console.error('Error fetching overstay alerts:', err);
      setError(err.message || 'Unable to connect to alert monitoring server');
    } finally {
      setIsLoading(false);
      setIsRefreshing(false);
    }
  };

  useEffect(() => {
    fetchAlerts();
    fetchSimStatus();
    // Poll every 5 seconds for near-real-time synchronization
    const timer = setInterval(() => {
      fetchAlerts(true);
    }, 5000);
    return () => clearInterval(timer);
  }, []);

  // Filtered Alerts
  const filteredAlerts = useMemo(() => {
    return alerts.filter((a) => {
      if (!showResolved && a.resolved) return false;
      if (showResolved && !a.resolved) return false;

      if (priorityFilter !== 'all' && a.priority !== priorityFilter) return false;
      if (statusFilter !== 'all' && a.currentStatus !== statusFilter) return false;

      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase().trim();
        const matchPlate = a.vehiclePlate.toLowerCase().includes(q);
        const matchBooking = a.bookingId.toLowerCase().includes(q);
        const matchDriver = a.driverName.toLowerCase().includes(q);
        const matchSpace = a.spaceNumber.toLowerCase().includes(q);
        if (!matchPlate && !matchBooking && !matchDriver && !matchSpace) return false;
      }

      return true;
    });
  }, [alerts, showResolved, priorityFilter, statusFilter, searchQuery]);

  // Summary Metrics
  const metrics = useMemo(() => {
    const unresolved = alerts.filter((a) => !a.resolved);
    const critical = unresolved.filter((a) => a.priority === 'critical');
    const high = unresolved.filter((a) => a.priority === 'high');
    const unconfirmed = unresolved.filter((a) => a.currentStatus === 'EXIT_UNCONFIRMED');
    const disputed = alerts.filter((a) => a.currentStatus === 'DISPUTED' || a.presenceStatus === 'disputed');
    const totalPotentialFees = unresolved.reduce((sum, a) => sum + (a.overstayFee || 0), 0);

    return {
      unresolvedCount: unresolved.length,
      criticalCount: critical.length,
      highCount: high.length,
      unconfirmedCount: unconfirmed.length,
      disputedCount: disputed.length,
      totalPotentialFees,
    };
  }, [alerts]);

  // Execute Action Handler
  const handleExecuteAction = async () => {
    if (!selectedAlert || !actionType) return;
    setIsSubmitting(true);

    try {
      const token = authClient.getToken();
      let body: any = { action: actionType, notes: actionNotes };

      if (actionType === 'confirm_present') {
        body = { action: 'confirm_present', notes: actionNotes || 'Attendant confirmed vehicle present in bay.' };
      } else if (actionType === 'record_exit') {
        body = { action: 'record_exit', notes: actionNotes || 'Vehicle departure confirmed by attendant.' };
      } else if (actionType === 'notify_driver') {
        body = { action: 'notify_driver', notes: customNotifyMsg || 'Please return to your vehicle or extend your session.' };
      } else if (actionType === 'allow_extension') {
        body = { action: 'allow_extension', additionalHours: extensionHours, notes: actionNotes };
      } else if (actionType === 'waive_charge') {
        if (!waiveReason.trim() || waiveReason.trim().length < 5) {
          showToast('A documented reason of at least 5 characters is required to waive or adjust fees.');
          setIsSubmitting(false);
          return;
        }
        body = { action: 'waive_adjust_charge', newAmount: adjustedAmount, reason: waiveReason.trim() };
      } else if (actionType === 'mark_disputed') {
        body = { action: 'mark_disputed', notes: actionNotes || 'Flagged for formal dispute review.' };
      } else if (actionType === 'escalate') {
        body = { action: 'escalate_admin', notes: actionNotes || 'Prolonged overstay escalated to administrator.' };
      } else if (actionType === 'resolve') {
        body = { action: 'resolve_alert', notes: actionNotes || 'Resolved by parking manager.' };
      }

      const res = await fetch(`/api/overstay/alerts/${selectedAlert.id}/action`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: token ? `Bearer ${token}` : '',
        },
        body: JSON.stringify(body),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Failed to execute action');
      }

      showToast(`Action "${actionType.replace('_', ' ')}" executed successfully!`);
      setActionType(null);
      setSelectedAlert(null);
      setActionNotes('');
      setWaiveReason('');
      setCustomNotifyMsg('');
      await fetchAlerts(true);
    } catch (err: any) {
      showToast(`Error: ${err.message}`);
    } finally {
      setIsSubmitting(false);
    }
  };

  const formatPrice = (usd: number) => {
    if (currency === 'KHR') {
      return `${Math.round(usd * 4000).toLocaleString()} ៛`;
    }
    return `$${usd.toFixed(2)}`;
  };

  const getPriorityBadge = (priority: AlertPriority) => {
    switch (priority) {
      case 'critical':
        return (
          <span className="flex items-center gap-1.5 px-2.5 py-1 rounded text-xs font-bold bg-rose-950 text-rose-300 border border-rose-800 uppercase tracking-wider font-mono">
            <AlertOctagon className="w-3.5 h-3.5 text-rose-400" />
            Critical
          </span>
        );
      case 'high':
        return (
          <span className="flex items-center gap-1.5 px-2.5 py-1 rounded text-xs font-bold bg-amber-950 text-amber-300 border border-amber-800 uppercase tracking-wider font-mono">
            <AlertTriangle className="w-3.5 h-3.5 text-amber-400" />
            High
          </span>
        );
      case 'medium':
        return (
          <span className="flex items-center gap-1.5 px-2.5 py-1 rounded text-xs font-medium bg-blue-950 text-blue-300 border border-blue-800 uppercase tracking-wider font-mono">
            <Info className="w-3.5 h-3.5 text-blue-400" />
            Medium
          </span>
        );
      default:
        return (
          <span className="flex items-center gap-1.5 px-2.5 py-1 rounded text-xs font-medium bg-slate-800 text-slate-300 border border-slate-700 uppercase tracking-wider font-mono">
            Warning
          </span>
        );
    }
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'OVERSTAY':
        return (
          <span className="text-xs font-bold text-rose-400 font-mono">
            ● VERIFIED OVERSTAY
          </span>
        );
      case 'EXIT_UNCONFIRMED':
        return (
          <span className="text-xs font-bold text-amber-400 font-mono">
            ◌ EXIT UNCONFIRMED
          </span>
        );
      case 'GRACE_PERIOD':
        return (
          <span className="text-xs font-bold text-sky-400 font-mono">
            ⏱ GRACE PERIOD ACTIVE
          </span>
        );
      case 'DISPUTED':
        return (
          <span className="text-xs font-bold text-purple-400 font-mono">
            ⚖ DISPUTE UNDER REVIEW
          </span>
        );
      case 'COMPLETED':
        return (
          <span className="text-xs font-bold text-emerald-400 font-mono">
            ✓ VEHICLE EXITED
          </span>
        );
      default:
        return (
          <span className="text-xs font-bold text-slate-400 font-mono">
            {status}
          </span>
        );
    }
  };

  return (
    <div className="space-y-6">
      {/* Toast Notification */}
      {toastMessage && (
        <div className="fixed bottom-6 right-6 z-50 bg-slate-900 border border-emerald-500/60 text-emerald-300 px-4 py-3 rounded-lg shadow-xl text-xs flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
          <span>{toastMessage}</span>
        </div>
      )}

      {/* Header Title & Live Refresh */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-800">
        <div>
          <div className="flex items-center gap-2">
            <span className="text-xs font-mono uppercase tracking-widest text-emerald-400">
              Operations Center
            </span>
            <span className="text-xs text-slate-500">·</span>
            <span className="text-xs text-slate-400 font-mono">Automated Overstay Detection Active</span>
          </div>
          <h2 className="text-xl sm:text-2xl font-bold text-white tracking-tight mt-1">
            Overstay Monitoring & Incident Dispatch
          </h2>
          <p className="text-xs text-slate-400 mt-0.5">
            Real-time server telemetry tracking expired sessions, vehicle presence, and manager interventions.
          </p>
        </div>

        <div className="flex items-center gap-3 shrink-0">
          <button
            onClick={() => fetchAlerts()}
            disabled={isRefreshing}
            className="px-3.5 py-1.5 text-xs font-semibold text-slate-300 bg-slate-800 hover:bg-slate-700 rounded-lg border border-slate-700 transition flex items-center gap-2 cursor-pointer disabled:opacity-50"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${isRefreshing ? 'animate-spin' : ''}`} />
            <span>{isRefreshing ? 'Polling Server...' : 'Refresh Telemetry'}</span>
          </button>
        </div>
      </div>

      {/* Simulation & Edge Case Fast-Forward Bar */}
      <div className="bg-slate-900 border border-slate-800 rounded-xl p-3 flex flex-wrap items-center justify-between gap-3 text-xs">
        <div className="flex items-center gap-2.5">
          <div className="w-7 h-7 rounded-lg bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center text-emerald-400 shrink-0">
            <FastForward className="w-3.5 h-3.5" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="font-bold text-white text-xs">Server Authoritative Time:</span>
              <span className="font-mono text-emerald-400 font-bold">
                {simStatus?.authoritativeTime
                  ? new Date(simStatus.authoritativeTime).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' })
                  : new Date().toLocaleTimeString()}
              </span>
              {simStatus?.offsetMinutes > 0 && (
                <span className="px-2 py-0.5 rounded bg-amber-500/20 text-amber-300 font-mono text-[10px] font-bold border border-amber-500/30">
                  +{simStatus.offsetMinutes}m Offset
                </span>
              )}
            </div>
            <p className="text-[10px] text-slate-400 mt-0.5">
              Official time source for automatic overstay evaluation and grace period triggers.
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          <span className="text-[10px] text-slate-400 uppercase font-mono mr-1">Fast-Forward:</span>
          <button
            onClick={() => handleAdvanceTime(10)}
            disabled={isSimulating}
            className="px-2.5 py-1 bg-slate-800 hover:bg-slate-700 text-slate-200 rounded border border-slate-700 font-mono text-xs font-semibold cursor-pointer disabled:opacity-50"
            title="Fast-forward server clock by 10 minutes to test grace period"
          >
            +10m (Grace)
          </button>
          <button
            onClick={() => handleAdvanceTime(30)}
            disabled={isSimulating}
            className="px-2.5 py-1 bg-amber-950/60 hover:bg-amber-900/80 text-amber-300 rounded border border-amber-800/60 font-mono text-xs font-semibold cursor-pointer disabled:opacity-50"
            title="Fast-forward server clock by 30 minutes to trigger overstay alert"
          >
            +30m (Overstay)
          </button>
          <button
            onClick={() => handleAdvanceTime(60)}
            disabled={isSimulating}
            className="px-2.5 py-1 bg-rose-950/60 hover:bg-rose-900/80 text-rose-300 rounded border border-rose-800/60 font-mono text-xs font-semibold cursor-pointer disabled:opacity-50"
            title="Fast-forward server clock by 60 minutes to escalate to critical"
          >
            +60m (Critical)
          </button>
          {simStatus?.offsetMinutes > 0 && (
            <button
              onClick={handleResetTime}
              disabled={isSimulating}
              className="px-2 py-1 bg-slate-800 hover:bg-slate-700 text-slate-400 hover:text-slate-200 rounded border border-slate-700 font-mono text-xs cursor-pointer disabled:opacity-50 flex items-center gap-1"
              title="Reset server clock to real system time"
            >
              <RotateCcw className="w-3 h-3" />
              <span>Reset</span>
            </button>
          )}

          <div className="h-4 w-px bg-slate-800 mx-1 hidden sm:block" />

          {/* Quick Edge Case Injections */}
          <button
            onClick={() => handleTriggerScenario('multiple_overstays')}
            disabled={isSimulating}
            className="px-2.5 py-1 bg-slate-800 hover:bg-slate-700 text-emerald-400 rounded border border-slate-700 font-mono text-[11px] font-semibold cursor-pointer disabled:opacity-50 flex items-center gap-1"
            title="Inject two new overdue vehicles to test multiple overstays"
          >
            <Sparkles className="w-3 h-3" />
            <span>+2 Test Overstays</span>
          </button>
          <button
            onClick={() => handleTriggerScenario('alpr_camera_exit')}
            disabled={isSimulating}
            className="px-2.5 py-1 bg-slate-800 hover:bg-slate-700 text-sky-400 rounded border border-slate-700 font-mono text-[11px] font-semibold cursor-pointer disabled:opacity-50"
            title="Simulate ALPR camera gate reading vehicle exit"
          >
            Simulate Gate Exit
          </button>
        </div>
      </div>

      {/* Metric Cards Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Metric 1: Unresolved Incidents */}
        <div className="bg-slate-900/90 border border-slate-800 p-4 rounded-xl space-y-1">
          <div className="flex items-center justify-between text-slate-400 text-xs font-mono">
            <span>UNRESOLVED ALERTS</span>
            <ShieldAlert className="w-4 h-4 text-amber-400" />
          </div>
          <div className="text-2xl font-bold text-white font-mono tabular-nums">
            {metrics.unresolvedCount}
          </div>
          <div className="text-[11px] text-slate-400">
            {metrics.criticalCount > 0 ? (
              <span className="text-rose-400 font-semibold">{metrics.criticalCount} Critical Escalations</span>
            ) : (
              <span>All active facilities monitored</span>
            )}
          </div>
        </div>

        {/* Metric 2: Verified Overstays */}
        <div className="bg-slate-900/90 border border-slate-800 p-4 rounded-xl space-y-1">
          <div className="flex items-center justify-between text-slate-400 text-xs font-mono">
            <span>VERIFIED OVERSTAY</span>
            <Car className="w-4 h-4 text-rose-400" />
          </div>
          <div className="text-2xl font-bold text-rose-400 font-mono tabular-nums">
            {metrics.highCount + metrics.criticalCount}
          </div>
          <div className="text-[11px] text-slate-400">
            Present in bay beyond grace period
          </div>
        </div>

        {/* Metric 3: Exit Unconfirmed */}
        <div className="bg-slate-900/90 border border-slate-800 p-4 rounded-xl space-y-1">
          <div className="flex items-center justify-between text-slate-400 text-xs font-mono">
            <span>AWAITING VERIFICATION</span>
            <Eye className="w-4 h-4 text-blue-400" />
          </div>
          <div className="text-2xl font-bold text-blue-400 font-mono tabular-nums">
            {metrics.unconfirmedCount}
          </div>
          <div className="text-[11px] text-slate-400">
            Physical bay check requested
          </div>
        </div>

        {/* Metric 4: Accrued Overstay Fees */}
        <div className="bg-slate-900/90 border border-slate-800 p-4 rounded-xl space-y-1">
          <div className="flex items-center justify-between text-slate-400 text-xs font-mono">
            <span>ACCRUED OVERSTAY FEES</span>
            <DollarSign className="w-4 h-4 text-emerald-400" />
          </div>
          <div className="text-2xl font-bold text-emerald-400 font-mono tabular-nums">
            {formatPrice(metrics.totalPotentialFees)}
          </div>
          <div className="text-[11px] text-slate-400">
            {metrics.disputedCount > 0 ? `${metrics.disputedCount} disputed cases paused` : 'Calculated by facility policy'}
          </div>
        </div>
      </div>

      {/* Filter and Search Bar */}
      <div className="bg-slate-900/70 border border-slate-800 p-4 rounded-xl flex flex-wrap items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-3">
          {/* Search Box */}
          <div className="relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
            <input
              type="text"
              placeholder="Search plate, booking ID, bay..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="bg-slate-950 border border-slate-800 rounded-lg pl-9 pr-3 py-1.5 text-xs text-white placeholder:text-slate-500 focus:outline-none focus:border-emerald-500 w-64"
            />
          </div>

          {/* Priority Filter */}
          <div className="flex items-center gap-1.5 text-xs">
            <span className="text-slate-400 font-mono">Priority:</span>
            <select
              value={priorityFilter}
              onChange={(e) => setPriorityFilter(e.target.value)}
              className="bg-slate-950 border border-slate-800 rounded px-2.5 py-1 text-slate-200 text-xs font-medium focus:outline-none"
            >
              <option value="all">All Priorities</option>
              <option value="critical">Critical Only</option>
              <option value="high">High Only</option>
              <option value="medium">Medium Only</option>
              <option value="warning">Warning Only</option>
            </select>
          </div>

          {/* Status Filter */}
          <div className="flex items-center gap-1.5 text-xs">
            <span className="text-slate-400 font-mono">Status:</span>
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="bg-slate-950 border border-slate-800 rounded px-2.5 py-1 text-slate-200 text-xs font-medium focus:outline-none"
            >
              <option value="all">All Incidents</option>
              <option value="OVERSTAY">Confirmed Overstay</option>
              <option value="EXIT_UNCONFIRMED">Exit Unconfirmed</option>
              <option value="GRACE_PERIOD">Grace Period</option>
              <option value="DISPUTED">Disputed</option>
              <option value="COMPLETED">Completed / Exited</option>
            </select>
          </div>
        </div>

        {/* Active vs Resolved Toggle */}
        <div className="flex items-center gap-2">
          <button
            onClick={() => setShowResolved(false)}
            className={`px-3 py-1.5 rounded text-xs font-semibold transition ${
              !showResolved
                ? 'bg-emerald-600 text-white'
                : 'bg-slate-800 text-slate-400 hover:text-white'
            }`}
          >
            Active Incidents ({alerts.filter((a) => !a.resolved).length})
          </button>
          <button
            onClick={() => setShowResolved(true)}
            className={`px-3 py-1.5 rounded text-xs font-semibold transition ${
              showResolved
                ? 'bg-slate-700 text-white'
                : 'bg-slate-800 text-slate-400 hover:text-white'
            }`}
          >
            Resolved History ({alerts.filter((a) => a.resolved).length})
          </button>
        </div>
      </div>

      {/* Incidents Table / Cards Grid */}
      {isLoading ? (
        <div className="bg-slate-900 border border-slate-800 rounded-xl p-12 text-center text-slate-400 space-y-3">
          <RefreshCw className="w-8 h-8 mx-auto animate-spin text-emerald-400" />
          <p className="text-sm">Connecting to overstay telemetry prober...</p>
        </div>
      ) : filteredAlerts.length === 0 ? (
        <div className="bg-slate-900 border border-slate-800 rounded-xl p-12 text-center text-slate-400 space-y-2">
          <CheckCircle2 className="w-10 h-10 mx-auto text-emerald-400" />
          <h3 className="text-base font-bold text-white">No Matching Incidents</h3>
          <p className="text-xs text-slate-500">
            {showResolved
              ? 'No resolved overstay records matching the selected filter criteria.'
              : 'All monitored parking spaces are currently operating within paid reservation limits.'}
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {filteredAlerts.map((alert) => (
            <div
              key={alert.id}
              className={`bg-slate-900 border rounded-xl p-5 space-y-4 transition ${
                alert.priority === 'critical'
                  ? 'border-rose-700/80 bg-rose-950/20'
                  : alert.priority === 'high'
                  ? 'border-amber-700/70 bg-amber-950/15'
                  : 'border-slate-800'
              }`}
            >
              {/* Card Header Row */}
              <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-slate-800/80">
                <div className="flex flex-wrap items-center gap-3">
                  {getPriorityBadge(alert.priority)}
                  <div className="flex items-center gap-2">
                    <span className="text-base font-bold text-white font-mono tracking-tight">
                      {alert.vehiclePlate}
                    </span>
                    <span className="text-xs text-slate-400">·</span>
                    <span className="text-xs text-slate-300 font-semibold">
                      Bay {alert.spaceNumber} ({alert.zone})
                    </span>
                  </div>
                </div>

                <div className="flex items-center gap-3">
                  {getStatusBadge(alert.currentStatus)}
                  <span className="text-xs font-mono text-slate-500">
                    Ref: {alert.id}
                  </span>
                </div>
              </div>

              {/* Core Telemetry Strip */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 text-xs font-mono">
                <div>
                  <span className="text-slate-500 block mb-0.5">LOCATION</span>
                  <span className="text-slate-200 font-sans font-medium">
                    {alert.lotName}
                  </span>
                </div>

                <div>
                  <span className="text-slate-500 block mb-0.5">PAID EXPIRY</span>
                  <span className="text-slate-200 tabular-nums">
                    {new Date(alert.scheduledExpiryTime).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                  </span>
                  <span className="text-[10px] text-slate-500 block">
                    Grace: +{alert.gracePeriodMinutes}m
                  </span>
                </div>

                <div>
                  <span className="text-slate-500 block mb-0.5">OVERSTAY DURATION</span>
                  <span className={`text-sm font-bold tabular-nums ${
                    alert.overstayMinutes > 20 ? 'text-rose-400' : 'text-amber-400'
                  }`}>
                    {alert.overstayMinutes} minutes
                  </span>
                  <span className="text-[10px] text-slate-500 block">
                    Source: {alert.telemetrySource.replace('_', ' ')}
                  </span>
                </div>

                <div>
                  <span className="text-slate-500 block mb-0.5">OVERSTAY FEE</span>
                  <span className="text-sm font-bold text-emerald-400 tabular-nums">
                    {formatPrice(alert.overstayFee)}
                  </span>
                  <span className="text-[10px] text-slate-400 block font-sans">
                    Status: {alert.feeStatus.toUpperCase()}
                  </span>
                </div>
              </div>

              {/* Action Prompt Banner */}
              <div className="bg-slate-950/70 p-3 rounded-lg border border-slate-800/80 flex flex-wrap items-center justify-between gap-3 text-xs">
                <div className="flex items-center gap-2 text-slate-300">
                  <span className="font-semibold text-slate-400">Driver:</span>
                  <span>{alert.driverName}</span>
                  <span className="text-slate-500">·</span>
                  <span className="font-mono text-slate-400">{alert.driverPhone}</span>
                  {alert.actionRequired && (
                    <>
                      <span className="text-slate-600">|</span>
                      <span className="text-amber-300 italic">{alert.actionRequired}</span>
                    </>
                  )}
                </div>

                {/* Direct Action Buttons */}
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    onClick={() => {
                      setSelectedAlert(alert);
                      setActionType('view');
                    }}
                    className="px-2.5 py-1 text-xs font-medium text-slate-300 bg-slate-800 hover:bg-slate-700 rounded transition cursor-pointer flex items-center gap-1"
                  >
                    <Eye className="w-3.5 h-3.5" />
                    <span>Audit Trail</span>
                  </button>

                  {/* If Exit Unconfirmed: Allow Verify Present or Record Exit */}
                  {alert.currentStatus === 'EXIT_UNCONFIRMED' && (
                    <button
                      onClick={() => {
                        setSelectedAlert(alert);
                        setActionType('confirm_present');
                      }}
                      className="px-2.5 py-1 text-xs font-semibold text-amber-950 bg-amber-400 hover:bg-amber-300 rounded transition cursor-pointer flex items-center gap-1"
                    >
                      <UserCheck className="w-3.5 h-3.5" />
                      <span>Confirm Present</span>
                    </button>
                  )}

                  {/* Record Vehicle Exit */}
                  {!alert.resolved && (
                    <button
                      onClick={() => {
                        setSelectedAlert(alert);
                        setActionType('record_exit');
                      }}
                      className="px-2.5 py-1 text-xs font-semibold text-emerald-950 bg-emerald-400 hover:bg-emerald-300 rounded transition cursor-pointer flex items-center gap-1"
                    >
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      <span>Record Exit</span>
                    </button>
                  )}

                  {/* Notify Driver */}
                  <button
                    onClick={() => {
                      setSelectedAlert(alert);
                      setActionType('notify_driver');
                    }}
                    className="px-2.5 py-1 text-xs font-medium text-sky-300 bg-sky-950/80 hover:bg-sky-900 border border-sky-800 rounded transition cursor-pointer flex items-center gap-1"
                  >
                    <Send className="w-3.5 h-3.5" />
                    <span>Notify Driver</span>
                  </button>

                  {/* Call Driver */}
                  <a
                    href={`tel:${alert.driverPhone}`}
                    className="px-2.5 py-1 text-xs font-medium text-slate-300 bg-slate-800 hover:bg-slate-700 rounded transition flex items-center gap-1"
                    title={`Call ${alert.driverPhone}`}
                  >
                    <Phone className="w-3.5 h-3.5" />
                    <span>Call</span>
                  </a>

                  {/* Waive / Adjust Fee */}
                  <button
                    onClick={() => {
                      setSelectedAlert(alert);
                      setAdjustedAmount(alert.overstayFee);
                      setActionType('waive_charge');
                    }}
                    className="px-2.5 py-1 text-xs font-medium text-slate-300 bg-slate-800 hover:bg-slate-700 rounded transition cursor-pointer"
                  >
                    Waive/Adjust
                  </button>

                  {/* Allow Extension */}
                  <button
                    onClick={() => {
                      setSelectedAlert(alert);
                      setActionType('allow_extension');
                    }}
                    className="px-2.5 py-1 text-xs font-medium text-slate-300 bg-slate-800 hover:bg-slate-700 rounded transition cursor-pointer"
                  >
                    + Extend
                  </button>

                  {/* Escalate or Resolve */}
                  {!alert.resolved && (
                    <button
                      onClick={() => {
                        setSelectedAlert(alert);
                        setActionType('escalate');
                      }}
                      className="px-2 py-1 text-xs text-rose-400 hover:text-rose-300 transition"
                      title="Escalate to Platform Administrator"
                    >
                      Escalate
                    </button>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* ========================================================= */}
      {/* ACTION DIALOG / AUDIT TRAIL MODAL                         */}
      {/* ========================================================= */}
      {selectedAlert && actionType && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-sm">
          <div className="bg-slate-900 border border-slate-700 rounded-2xl w-full max-w-xl shadow-2xl p-6 space-y-6 max-h-[90vh] overflow-y-auto">
            {/* Modal Header */}
            <div className="flex items-center justify-between pb-3 border-b border-slate-800">
              <div className="flex items-center gap-2">
                <span className="text-xs font-mono uppercase text-emerald-400 font-bold">
                  Action Console
                </span>
                <span className="text-slate-500">·</span>
                <span className="text-xs font-mono text-white">
                  {selectedAlert.vehiclePlate} (Bay {selectedAlert.spaceNumber})
                </span>
              </div>
              <button
                onClick={() => {
                  setActionType(null);
                  setSelectedAlert(null);
                }}
                className="text-slate-400 hover:text-white text-lg font-mono px-2"
              >
                ✕
              </button>
            </div>

            {/* Action 1: View Audit Trail */}
            {actionType === 'view' && (
              <div className="space-y-4">
                <h3 className="text-base font-bold text-white">Incident Timeline & Audit Records</h3>
                <div className="space-y-3 max-h-72 overflow-y-auto pr-2">
                  {selectedAlert.history.map((h, i) => (
                    <div key={i} className="bg-slate-950 p-3 rounded-lg border border-slate-800 text-xs space-y-1">
                      <div className="flex items-center justify-between text-slate-400 font-mono">
                        <span className="text-emerald-400 font-semibold">{h.action}</span>
                        <span>{new Date(h.timestamp).toLocaleTimeString()}</span>
                      </div>
                      <p className="text-slate-300 font-sans">{h.details}</p>
                      <span className="text-[10px] text-slate-500 font-mono block">By: {h.actor}</span>
                    </div>
                  ))}
                </div>
                <div className="pt-2 flex justify-end">
                  <button
                    onClick={() => {
                      setActionType(null);
                      setSelectedAlert(null);
                    }}
                    className="px-4 py-2 bg-slate-800 text-white rounded-lg text-xs font-semibold hover:bg-slate-700"
                  >
                    Close
                  </button>
                </div>
              </div>
            )}

            {/* Action 2: Confirm Vehicle Present */}
            {actionType === 'confirm_present' && (
              <div className="space-y-4">
                <h3 className="text-base font-bold text-white">Confirm Vehicle Presence in Bay</h3>
                <p className="text-xs text-slate-300 leading-relaxed">
                  You are confirming that vehicle <strong className="text-white font-mono">{selectedAlert.vehiclePlate}</strong> is physically occupying space {selectedAlert.spaceNumber}. The case will transition to <strong className="text-rose-400 font-mono">OVERSTAY</strong> and policy penalty charges will be assessed.
                </p>
                <div>
                  <label className="text-xs text-slate-400 block mb-1 font-mono">Attendant Verification Notes:</label>
                  <textarea
                    rows={3}
                    placeholder="e.g. Physically verified vehicle parked at 14:15. Black sedan in space A-01."
                    value={actionNotes}
                    onChange={(e) => setActionNotes(e.target.value)}
                    className="w-full bg-slate-950 border border-slate-800 rounded-lg p-2.5 text-xs text-white focus:outline-none focus:border-emerald-500"
                  />
                </div>
                <div className="flex justify-end gap-3 pt-2">
                  <button
                    onClick={() => setActionType(null)}
                    className="px-4 py-2 text-xs text-slate-400 hover:text-white"
                  >
                    Cancel
                  </button>
                  <button
                    onClick={handleExecuteAction}
                    disabled={isSubmitting}
                    className="px-4 py-2 bg-amber-400 hover:bg-amber-300 text-slate-950 text-xs font-bold rounded-lg transition disabled:opacity-50"
                  >
                    {isSubmitting ? 'Confirming...' : 'Confirm Present & Assess Penalty'}
                  </button>
                </div>
              </div>
            )}

            {/* Action 3: Record Vehicle Exit */}
            {actionType === 'record_exit' && (
              <div className="space-y-4">
                <h3 className="text-base font-bold text-white">Record Vehicle Departure & Clear Bay</h3>
                <p className="text-xs text-slate-300 leading-relaxed">
                  Mark vehicle <strong className="text-white font-mono">{selectedAlert.vehiclePlate}</strong> as departed. The parking space will immediately return to available status, the session marked completed, and this alert resolved.
                </p>
                <div>
                  <label className="text-xs text-slate-400 block mb-1 font-mono">Exit Notes / Gate Reference:</label>
                  <input
                    type="text"
                    placeholder="e.g. Departed via Gate A barcode scanner. Driver settled fee at exit booth."
                    value={actionNotes}
                    onChange={(e) => setActionNotes(e.target.value)}
                    className="w-full bg-slate-950 border border-slate-800 rounded-lg p-2.5 text-xs text-white focus:outline-none focus:border-emerald-500"
                  />
                </div>
                <div className="flex justify-end gap-3 pt-2">
                  <button
                    onClick={() => setActionType(null)}
                    className="px-4 py-2 text-xs text-slate-400 hover:text-white"
                  >
                    Cancel
                  </button>
                  <button
                    onClick={handleExecuteAction}
                    disabled={isSubmitting}
                    className="px-4 py-2 bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-xs font-bold rounded-lg transition disabled:opacity-50"
                  >
                    {isSubmitting ? 'Saving Exit...' : 'Record Departure & Resolve Alert'}
                  </button>
                </div>
              </div>
            )}

            {/* Action 4: Notify Driver */}
            {actionType === 'notify_driver' && (
              <div className="space-y-4">
                <h3 className="text-base font-bold text-white">Send Direct Manager Dispatch</h3>
                <p className="text-xs text-slate-300">
                  Sends an immediate high-priority alert to driver <strong className="text-white">{selectedAlert.driverName}</strong> via in-app notification and Telegram (if linked).
                </p>
                <div>
                  <label className="text-xs text-slate-400 block mb-1 font-mono">Custom Message to Driver:</label>
                  <textarea
                    rows={3}
                    placeholder="e.g. Attention: Your parking time at AEON Mall has ended. Please proceed to your vehicle or extend session immediately to prevent towing."
                    value={customNotifyMsg}
                    onChange={(e) => setCustomNotifyMsg(e.target.value)}
                    className="w-full bg-slate-950 border border-slate-800 rounded-lg p-2.5 text-xs text-white focus:outline-none focus:border-emerald-500"
                  />
                </div>
                <div className="flex justify-end gap-3 pt-2">
                  <button
                    onClick={() => setActionType(null)}
                    className="px-4 py-2 text-xs text-slate-400 hover:text-white"
                  >
                    Cancel
                  </button>
                  <button
                    onClick={handleExecuteAction}
                    disabled={isSubmitting}
                    className="px-4 py-2 bg-sky-500 hover:bg-sky-400 text-slate-950 text-xs font-bold rounded-lg transition disabled:opacity-50"
                  >
                    {isSubmitting ? 'Dispatching...' : 'Dispatch Notification'}
                  </button>
                </div>
              </div>
            )}

            {/* Action 5: Allow Emergency Extension */}
            {actionType === 'allow_extension' && (
              <div className="space-y-4">
                <h3 className="text-base font-bold text-white">Grant Parking Extension</h3>
                <p className="text-xs text-slate-300">
                  Permits an emergency manual extension for vehicle <strong className="text-white font-mono">{selectedAlert.vehiclePlate}</strong>.
                </p>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="text-xs text-slate-400 block mb-1 font-mono">Hours to Extend:</label>
                    <select
                      value={extensionHours}
                      onChange={(e) => setExtensionHours(Number(e.target.value))}
                      className="w-full bg-slate-950 border border-slate-800 rounded-lg p-2 text-xs text-white focus:outline-none"
                    >
                      <option value={1}>+1 Hour</option>
                      <option value={2}>+2 Hours</option>
                      <option value={4}>+4 Hours</option>
                      <option value={24}>+24 Hours (Full Day Pass)</option>
                    </select>
                  </div>
                  <div>
                    <label className="text-xs text-slate-400 block mb-1 font-mono">Reason / Auth Note:</label>
                    <input
                      type="text"
                      placeholder="e.g. Authorized by customer request."
                      value={actionNotes}
                      onChange={(e) => setActionNotes(e.target.value)}
                      className="w-full bg-slate-950 border border-slate-800 rounded-lg p-2 text-xs text-white focus:outline-none"
                    />
                  </div>
                </div>
                <div className="flex justify-end gap-3 pt-2">
                  <button
                    onClick={() => setActionType(null)}
                    className="px-4 py-2 text-xs text-slate-400 hover:text-white"
                  >
                    Cancel
                  </button>
                  <button
                    onClick={handleExecuteAction}
                    disabled={isSubmitting}
                    className="px-4 py-2 bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-xs font-bold rounded-lg transition disabled:opacity-50"
                  >
                    {isSubmitting ? 'Updating...' : 'Grant Extension'}
                  </button>
                </div>
              </div>
            )}

            {/* Action 6: Waive or Adjust Charge (Enforcing Mandatory Reason) */}
            {actionType === 'waive_charge' && (
              <div className="space-y-4">
                <h3 className="text-base font-bold text-white">Waive or Adjust Overstay Penalty</h3>
                <p className="text-xs text-slate-300">
                  Current assessed fee: <strong className="text-emerald-400">{formatPrice(selectedAlert.overstayFee)}</strong>. Enter $0.00 to waive entirely, or input an adjusted penalty figure. A mandatory documented reason is required by security policy.
                </p>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="text-xs text-slate-400 block mb-1 font-mono">Adjusted Fee (USD):</label>
                    <input
                      type="number"
                      min={0}
                      step={0.5}
                      value={adjustedAmount}
                      onChange={(e) => setAdjustedAmount(Number(e.target.value))}
                      className="w-full bg-slate-950 border border-slate-800 rounded-lg p-2 text-xs text-white font-mono"
                    />
                  </div>
                  <div className="flex items-end">
                    <button
                      type="button"
                      onClick={() => setAdjustedAmount(0)}
                      className="w-full py-2 px-3 text-xs font-semibold bg-slate-800 hover:bg-slate-700 text-amber-300 rounded-lg transition"
                    >
                      Set to $0 (Waive Full Fee)
                    </button>
                  </div>
                </div>

                <div>
                  <label className="text-xs text-slate-400 block mb-1 font-mono">
                    Mandatory Reason (Logged in Authoritative Audit Trail) *:
                  </label>
                  <textarea
                    rows={3}
                    required
                    placeholder="e.g. Optical gate scanner malfunction delayed driver exit; confirmed via CCTV footage."
                    value={waiveReason}
                    onChange={(e) => setWaiveReason(e.target.value)}
                    className="w-full bg-slate-950 border border-slate-800 rounded-lg p-2.5 text-xs text-white focus:outline-none focus:border-amber-400"
                  />
                  <span className="text-[10px] text-slate-500 font-mono mt-1 block">
                    Minimum 5 characters. This decision is immutably recorded in the platform compliance audit log.
                  </span>
                </div>

                <div className="flex justify-end gap-3 pt-2">
                  <button
                    onClick={() => setActionType(null)}
                    className="px-4 py-2 text-xs text-slate-400 hover:text-white"
                  >
                    Cancel
                  </button>
                  <button
                    onClick={handleExecuteAction}
                    disabled={isSubmitting || waiveReason.trim().length < 5}
                    className="px-4 py-2 bg-amber-400 hover:bg-amber-300 text-slate-950 text-xs font-bold rounded-lg transition disabled:opacity-50"
                  >
                    {isSubmitting ? 'Processing Waiver...' : 'Submit Fee Determination'}
                  </button>
                </div>
              </div>
            )}

            {/* Action 7: Escalate to Admin */}
            {actionType === 'escalate' && (
              <div className="space-y-4">
                <h3 className="text-base font-bold text-white">Escalate Incident to Platform Admin</h3>
                <p className="text-xs text-slate-300">
                  Escalates vehicle <strong className="text-white font-mono">{selectedAlert.vehiclePlate}</strong> to Critical priority for senior administrator review and towing/enforcement coordination.
                </p>
                <div>
                  <label className="text-xs text-slate-400 block mb-1 font-mono">Escalation Justification:</label>
                  <textarea
                    rows={3}
                    placeholder="e.g. Vehicle has remained parked for over 1 hour past grace period. Driver phone unreachable."
                    value={actionNotes}
                    onChange={(e) => setActionNotes(e.target.value)}
                    className="w-full bg-slate-950 border border-slate-800 rounded-lg p-2.5 text-xs text-white focus:outline-none focus:border-rose-500"
                  />
                </div>
                <div className="flex justify-end gap-3 pt-2">
                  <button
                    onClick={() => setActionType(null)}
                    className="px-4 py-2 text-xs text-slate-400 hover:text-white"
                  >
                    Cancel
                  </button>
                  <button
                    onClick={handleExecuteAction}
                    disabled={isSubmitting}
                    className="px-4 py-2 bg-rose-500 hover:bg-rose-400 text-white text-xs font-bold rounded-lg transition disabled:opacity-50"
                  >
                    {isSubmitting ? 'Escalating...' : 'Confirm Escalation'}
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
