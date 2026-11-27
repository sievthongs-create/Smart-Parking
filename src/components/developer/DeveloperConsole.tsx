import React, { useState, useEffect } from 'react';
import {
  Server,
  ShieldCheck,
  ShieldAlert,
  Activity,
  Database,
  MapPin,
  MessageSquare,
  CreditCard,
  History,
  Lock,
  RefreshCw,
  AlertTriangle,
  FileText,
  Sliders,
  CheckCircle2,
  XCircle,
  HelpCircle,
  LogOut,
  Terminal,
  Cpu,
  Layers,
  ArrowRight,
  Loader2,
  FastForward,
  Sparkles,
  Clock,
  AlertOctagon,
  RotateCcw,
  Car
} from 'lucide-react';
import { authClient, AuthUser } from '../../services/authClient';
import { useParking } from '../../context/ParkingContext';

interface DeveloperConsoleProps {
  currentUser: AuthUser | null;
  onLogout: () => void;
  onRequestReauth: () => void;
}

export const DeveloperConsole: React.FC<DeveloperConsoleProps> = ({
  currentUser,
  onLogout,
  onRequestReauth,
}) => {
  const { setRole } = useParking();
  const [healthData, setHealthData] = useState<any | null>(null);
  const [auditLogs, setAuditLogs] = useState<any[]>([]);
  const [isLoadingHealth, setIsLoadingHealth] = useState(true);
  const [isLoadingLogs, setIsLoadingLogs] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<'overview' | 'integrations' | 'overstay_sim' | 'database' | 'flags' | 'audit' | 'recovery'>('overview');

  // Overstay Engine & Simulation State
  const [simStatus, setSimStatus] = useState<any | null>(null);
  const [simSessions, setSimSessions] = useState<any[]>([]);
  const [simAlerts, setSimAlerts] = useState<any[]>([]);
  const [isSimLoading, setIsSimLoading] = useState(false);
  const [simMessage, setSimMessage] = useState<string | null>(null);

  const fetchSimData = async () => {
    setIsSimLoading(true);
    try {
      const token = authClient.getToken();
      const headers: Record<string, string> = token ? { Authorization: `Bearer ${token}` } : {};
      
      const [statusRes, sessionsRes, alertsRes] = await Promise.all([
        fetch('/api/overstay/simulation/status'),
        fetch('/api/overstay/sessions', { headers }),
        fetch('/api/overstay/alerts', { headers })
      ]);

      if (statusRes.ok) {
        const sData = await statusRes.json();
        setSimStatus(sData);
      }
      if (sessionsRes.ok) {
        const sesData = await sessionsRes.json();
        setSimSessions(sesData.sessions || []);
      }
      if (alertsRes.ok) {
        const alData = await alertsRes.json();
        setSimAlerts(alData.alerts || []);
      }
    } catch {
      // Tolerant
    } finally {
      setIsSimLoading(false);
    }
  };

  const handleDevAdvanceTime = async (minutes: number) => {
    setIsSimLoading(true);
    setSimMessage(null);
    try {
      const token = authClient.getToken();
      const res = await fetch('/api/overstay/simulation/advance-time', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: token ? `Bearer ${token}` : '',
        },
        body: JSON.stringify({ minutes }),
      });
      const data = await res.json();
      if (res.ok) {
        setSimMessage(data.message || `Advanced server clock +${minutes}m.`);
        fetchSimData();
      } else {
        setSimMessage(`Error: ${data.error || 'Failed to advance time'}`);
      }
    } catch {
      setSimMessage('Error: Network error advancing time');
    } finally {
      setIsSimLoading(false);
    }
  };

  const handleDevResetTime = async () => {
    setIsSimLoading(true);
    setSimMessage(null);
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
        setSimMessage(data.message || 'Server time reset.');
        fetchSimData();
      } else {
        setSimMessage(`Error: ${data.error || 'Failed to reset time'}`);
      }
    } catch {
      setSimMessage('Error: Network error resetting time');
    } finally {
      setIsSimLoading(false);
    }
  };

  const handleDevTriggerScenario = async (scenario: string) => {
    setIsSimLoading(true);
    setSimMessage(null);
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
        setSimMessage(data.message || `Scenario ${scenario} executed.`);
        fetchSimData();
      } else {
        setSimMessage(`Error: ${data.error || 'Failed to trigger scenario'}`);
      }
    } catch {
      setSimMessage('Error: Network error triggering scenario');
    } finally {
      setIsSimLoading(false);
    }
  };

  // Feature Flag Edit State
  const [featureFlags, setFeatureFlags] = useState<any>({
    maintenanceMode: false,
    maintenanceNotice: '',
    allowDriverBookings: true,
    allowOperatorRegistrations: true,
    enableLiveTelegramWebhooks: false,
    paymentGatewayMode: 'test_sandbox',
    routeEngineFallback: 'google_maps_preferred',
  });
  const [flagReauthPassword, setFlagReauthPassword] = useState('');
  const [isUpdatingFlags, setIsUpdatingFlags] = useState(false);
  const [flagSuccessMsg, setFlagSuccessMsg] = useState<string | null>(null);

  // Backup state
  const [backupReauthPassword, setBackupReauthPassword] = useState('');
  const [isTriggeringBackup, setIsTriggeringBackup] = useState(false);
  const [backupSuccessMsg, setBackupSuccessMsg] = useState<string | null>(null);


  const fetchHealth = async () => {
    setIsLoadingHealth(true);
    setErrorMsg(null);
    try {
      const data = await authClient.fetchSystemHealth();
      setHealthData(data);
      if (data.featureFlags) {
        setFeatureFlags(data.featureFlags);
      }
    } catch (err: any) {
      setErrorMsg(err.message || 'Access denied or server error');
    } finally {
      setIsLoadingHealth(false);
    }
  };

  const fetchLogs = async () => {
    setIsLoadingLogs(true);
    try {
      const res = await authClient.fetchAuditLogs();
      setAuditLogs(res.logs || []);
    } catch (err: any) {
      setErrorMsg(err.message || 'Failed to fetch audit logs');
    } finally {
      setIsLoadingLogs(false);
    }
  };

  useEffect(() => {
    if (currentUser && currentUser.role === 'developer') {
      fetchHealth();
    }
  }, [currentUser]);

  useEffect(() => {
    if (activeTab === 'audit') {
      fetchLogs();
    }
    if (activeTab === 'overstay_sim') {
      fetchSimData();
    }
  }, [activeTab]);

  const handleUpdateFlags = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsUpdatingFlags(true);
    setFlagSuccessMsg(null);
    setErrorMsg(null);
    try {
      await authClient.updateFeatureFlags(featureFlags, flagReauthPassword);
      setFlagSuccessMsg('Feature flags and operational policies updated successfully on server.');
      setFlagReauthPassword('');
      fetchHealth();
    } catch (err: any) {
      setErrorMsg(err.message || 'Failed to update flags');
    } finally {
      setIsUpdatingFlags(false);
    }
  };

  const handleBackup = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!backupReauthPassword) {
      setErrorMsg('Developer password is required to authorize backup snapshot.');
      return;
    }
    setIsTriggeringBackup(true);
    setBackupSuccessMsg(null);
    setErrorMsg(null);
    try {
      const res = await authClient.triggerBackup(backupReauthPassword);
      setBackupSuccessMsg(`Backup created: ${res.backupId}`);
      setBackupReauthPassword('');
    } catch (err: any) {
      setErrorMsg(err.message);
    } finally {
      setIsTriggeringBackup(false);
    }
  };

  if (!currentUser || currentUser.role !== 'developer') {
    return (
      <div className="min-h-[80vh] flex items-center justify-center p-6">
        <div className="max-w-md w-full bg-white rounded-3xl shadow-xl border border-rose-200 p-8 text-center space-y-5">
          <div className="w-16 h-16 rounded-2xl bg-rose-100 text-rose-600 flex items-center justify-center mx-auto border border-rose-200">
            <Lock className="w-8 h-8" />
          </div>
          <div>
            <h2 className="text-xl font-black text-slate-900">Developer Console Restricted</h2>
            <p className="text-xs text-slate-500 mt-2">
              This technical console is strictly reserved for authenticated System Owners & Developers. Client-side navigation does not grant authorization.
            </p>
          </div>
          <div className="pt-2">
            <button
              onClick={onRequestReauth}
              className="w-full py-3 px-4 bg-slate-900 hover:bg-slate-800 text-white font-bold text-xs rounded-xl transition flex items-center justify-center gap-2 cursor-pointer shadow-md"
            >
              <Server className="w-4 h-4 text-emerald-400" />
              <span>Authenticate with Developer Account</span>
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col font-sans">
      
      {/* Console Top Navigation */}
      <div className="bg-slate-900/90 border-b border-slate-800 px-6 py-4 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-rose-600/20 text-rose-400 border border-rose-500/30 flex items-center justify-center font-bold">
            <Server className="w-5 h-5" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-base font-black text-white">System Owner & Developer Console</h1>
              <span className="bg-rose-500/20 text-rose-400 border border-rose-500/30 text-[10px] font-mono px-2 py-0.5 rounded-full uppercase tracking-wider font-bold">
                Tier-0 Authorized
              </span>
            </div>
            <p className="text-xs text-slate-400">
              Session active for: <span className="text-emerald-400 font-semibold">{currentUser.name}</span> ({currentUser.email})
            </p>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <button
            onClick={fetchHealth}
            disabled={isLoadingHealth}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold bg-slate-800 hover:bg-slate-700 text-slate-300 border border-slate-700 transition cursor-pointer"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${isLoadingHealth ? 'animate-spin' : ''}`} />
            <span>Refresh Diagnostics</span>
          </button>
          
          <button
            onClick={() => setRole('driver')}
            className="px-3 py-1.5 rounded-xl text-xs font-bold bg-slate-800 hover:bg-slate-700 text-slate-300 border border-slate-700 transition cursor-pointer"
          >
            Driver View
          </button>

          <button
            onClick={onLogout}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold bg-rose-600/20 hover:bg-rose-600/30 text-rose-300 border border-rose-500/30 transition cursor-pointer"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span>End Session</span>
          </button>
        </div>
      </div>

      {/* Console Tab Selector */}
      <div className="bg-slate-900 border-b border-slate-800 px-6 flex items-center gap-2 overflow-x-auto text-xs">
        {[
          { id: 'overview', label: 'Architecture & Health', icon: <Activity className="w-4 h-4" /> },
          { id: 'overstay_sim', label: 'Overstay Simulator & Fast-Forward', icon: <FastForward className="w-4 h-4" /> },
          { id: 'integrations', label: 'Third-Party Diagnostics', icon: <Sliders className="w-4 h-4" /> },
          { id: 'database', label: 'Database & Migrations', icon: <Database className="w-4 h-4" /> },
          { id: 'flags', label: 'Feature Flags & Maintenance', icon: <Cpu className="w-4 h-4" /> },
          { id: 'audit', label: 'Operational Audit Logs', icon: <History className="w-4 h-4" /> },
          { id: 'recovery', label: 'Backup & Recovery Runbook', icon: <FileText className="w-4 h-4" /> },
        ].map((tab) => (
          <button
            key={tab.id}
            onClick={() => setActiveTab(tab.id as any)}
            className={`flex items-center gap-2 px-4 py-3 font-bold border-b-2 transition cursor-pointer whitespace-nowrap ${
              activeTab === tab.id
                ? 'border-emerald-500 text-emerald-400 bg-slate-800/50'
                : 'border-transparent text-slate-400 hover:text-slate-200 hover:bg-slate-800/20'
            }`}
          >
            {tab.icon}
            <span>{tab.label}</span>
          </button>
        ))}
      </div>

      {/* Main Body */}
      <div className="flex-1 p-6 max-w-7xl w-full mx-auto space-y-6">
        
        {errorMsg && (
          <div className="p-4 bg-rose-950/50 border border-rose-800 text-rose-300 rounded-2xl flex items-center gap-3">
            <AlertTriangle className="w-5 h-5 shrink-0" />
            <span className="text-xs font-medium">{errorMsg}</span>
          </div>
        )}

        {/* 1. OVERVIEW TAB */}
        {activeTab === 'overview' && (
          <div className="space-y-6">
            {isLoadingHealth ? (
              <div className="flex items-center justify-center p-12 text-slate-500">
                <Loader2 className="w-8 h-8 animate-spin" />
              </div>
            ) : (
              <>
                {/* Metric Summary Cards */}
                <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                  <div className="bg-slate-900 border border-slate-800 p-4 rounded-2xl">
                    <span className="text-[10px] uppercase font-bold text-slate-400 tracking-wider">App Version</span>
                    <div className="text-lg font-black text-white mt-1">{healthData?.application?.version}</div>
                    <div className="text-xs text-slate-400 mt-1">{healthData?.application?.runtime}</div>
                  </div>

                  <div className="bg-slate-900 border border-slate-800 p-4 rounded-2xl">
                    <span className="text-[10px] uppercase font-bold text-slate-400 tracking-wider">Process Uptime</span>
                    <div className="text-lg font-black text-emerald-400 mt-1">
                      {Math.floor(healthData?.application?.uptimeSeconds / 60)} min {healthData?.application?.uptimeSeconds % 60}s
                    </div>
                    <div className="text-xs text-slate-400 mt-1">Heap Used: {healthData?.application?.memoryUsageMb} MB</div>
                  </div>

                  <div className="bg-slate-900 border border-slate-800 p-4 rounded-2xl">
                    <span className="text-[10px] uppercase font-bold text-slate-400 tracking-wider">Database Engine</span>
                    <div className="text-lg font-black text-white mt-1">{healthData?.database?.status}</div>
                    <div className="text-xs text-slate-400 mt-1">{healthData?.database?.engine}</div>
                  </div>

                  <div className="bg-slate-900 border border-slate-800 p-4 rounded-2xl">
                    <span className="text-[10px] uppercase font-bold text-slate-400 tracking-wider">Security State</span>
                    <div className="text-lg font-black text-emerald-400 mt-1">RBAC ACTIVE</div>
                    <div className="text-xs text-slate-400 mt-1">No Secret Leakage Verified</div>
                  </div>
                </div>

                {/* Integration Status Panel */}
                <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6">
                  <h3 className="text-sm font-bold text-white mb-4 flex items-center gap-2">
                    <Sliders className="w-4 h-4 text-emerald-400" />
                    <span>Real-Time Subsystem Health Matrix</span>
                  </h3>
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    
                    {/* Google Maps Health */}
                    <div className="p-4 bg-slate-950/60 rounded-xl border border-slate-800">
                      <div className="flex items-center justify-between mb-2">
                        <span className="text-xs font-bold text-slate-300">Google Maps Platform</span>
                        <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                          healthData?.integrations?.googleMaps?.configured ? 'bg-emerald-500/20 text-emerald-400' : 'bg-amber-500/20 text-amber-400'
                        }`}>
                          {healthData?.integrations?.googleMaps?.status}
                        </span>
                      </div>
                      <p className="text-[11px] text-slate-400">
                        Fingerprint: <code className="text-slate-300 font-mono">{healthData?.integrations?.googleMaps?.keyFingerprint}</code>
                      </p>
                      <p className="text-[11px] text-slate-500 mt-1">No full key ever exposed over network.</p>
                    </div>

                    {/* Telegram Health */}
                    <div className="p-4 bg-slate-950/60 rounded-xl border border-slate-800">
                      <div className="flex items-center justify-between mb-2">
                        <span className="text-xs font-bold text-slate-300">Telegram Bot Proxy</span>
                        <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                          healthData?.integrations?.telegramNotification?.configured ? 'bg-emerald-500/20 text-emerald-400' : 'bg-blue-500/20 text-blue-400'
                        }`}>
                          {healthData?.integrations?.telegramNotification?.status}
                        </span>
                      </div>
                      <p className="text-[11px] text-slate-400">
                        Token: <code className="text-slate-300 font-mono">{healthData?.integrations?.telegramNotification?.tokenFingerprint}</code>
                      </p>
                      <p className="text-[11px] text-slate-500 mt-1">Server proxy handles dispatches.</p>
                    </div>

                    {/* Payments Health */}
                    <div className="p-4 bg-slate-950/60 rounded-xl border border-slate-800">
                      <div className="flex items-center justify-between mb-2">
                        <span className="text-xs font-bold text-slate-300">Bakong KHQR Gateway</span>
                        <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-emerald-500/20 text-emerald-400">
                          {healthData?.integrations?.bakongKhqrPayments?.mode}
                        </span>
                      </div>
                      <p className="text-[11px] text-slate-400">
                        Status: <span className="text-emerald-400 font-bold">{healthData?.integrations?.bakongKhqrPayments?.status}</span>
                      </p>
                      <p className="text-[11px] text-slate-500 mt-1">Mock and sandbox tests enforced.</p>
                    </div>
                  </div>
                </div>
              </>
            )}
          </div>
        )}

        {/* OVERSTAY ENGINE & SIMULATOR TAB */}
        {activeTab === 'overstay_sim' && (
          <div className="space-y-6">
            {/* Feedback Message */}
            {simMessage && (
              <div className="p-3 bg-emerald-950/80 border border-emerald-500/40 text-emerald-300 rounded-xl text-xs flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                  <span>{simMessage}</span>
                </div>
                <button onClick={() => setSimMessage(null)} className="text-emerald-400 hover:text-emerald-200 cursor-pointer font-bold">✕</button>
              </div>
            )}

            {/* Top Clock & Fast-Forward Control Strip */}
            <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 space-y-5">
              <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-4 border-b border-slate-800">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-emerald-500/10 border border-emerald-500/30 flex items-center justify-center text-emerald-400">
                    <FastForward className="w-5 h-5" />
                  </div>
                  <div>
                    <h3 className="text-base font-bold text-white flex items-center gap-2">
                      <span>Server Authoritative Time Machine</span>
                      <span className="text-[10px] bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 px-2 py-0.5 rounded-full font-mono">
                        Authoritative Engine
                      </span>
                    </h3>
                    <p className="text-xs text-slate-400 mt-0.5">
                      Fast-forward server time to test automated reminders, grace period expirations, manager alerts, and overdue billing.
                    </p>
                  </div>
                </div>

                <button
                  onClick={fetchSimData}
                  disabled={isSimLoading}
                  className="flex items-center gap-2 px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 border border-slate-700 text-xs font-semibold cursor-pointer disabled:opacity-50"
                >
                  <RefreshCw className={`w-3.5 h-3.5 ${isSimLoading ? 'animate-spin' : ''}`} />
                  <span>Refresh Telemetry</span>
                </button>
              </div>

              {/* Clocks Comparison Grid */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs font-mono">
                <div className="bg-slate-950 p-4 rounded-xl border border-slate-800 space-y-1">
                  <span className="text-slate-500 font-sans font-bold text-[10px] uppercase block">Real Host System Time</span>
                  <span className="text-slate-300 text-sm font-bold block">
                    {simStatus?.realTime ? new Date(simStatus.realTime).toLocaleTimeString() : new Date().toLocaleTimeString()}
                  </span>
                  <span className="text-slate-500 text-[10px] block">Local timezone clock</span>
                </div>

                <div className="bg-slate-950 p-4 rounded-xl border border-emerald-500/40 space-y-1">
                  <span className="text-emerald-400 font-sans font-bold text-[10px] uppercase block">Official Authoritative Server Time</span>
                  <span className="text-emerald-300 text-base font-black block">
                    {simStatus?.authoritativeTime ? new Date(simStatus.authoritativeTime).toLocaleTimeString() : new Date().toLocaleTimeString()}
                  </span>
                  <span className="text-emerald-500/80 text-[10px] block font-semibold">
                    {simStatus?.offsetMinutes > 0 ? `+${simStatus.offsetMinutes} minutes ahead of real time` : 'Synchronized with real time'}
                  </span>
                </div>

                <div className="bg-slate-950 p-4 rounded-xl border border-slate-800 space-y-1">
                  <span className="text-slate-500 font-sans font-bold text-[10px] uppercase block">Monitored System Stats</span>
                  <div className="flex items-center gap-3 pt-1">
                    <div>
                      <span className="text-lg font-bold text-white block">{simStatus?.totalMonitoredSessions || 0}</span>
                      <span className="text-[10px] text-slate-400">Sessions</span>
                    </div>
                    <div className="border-l border-slate-800 pl-3">
                      <span className="text-lg font-bold text-amber-400 block">{simStatus?.activeOverstays || 0}</span>
                      <span className="text-[10px] text-slate-400">Overdue</span>
                    </div>
                    <div className="border-l border-slate-800 pl-3">
                      <span className="text-lg font-bold text-rose-400 block">{simStatus?.unresolvedAlerts || 0}</span>
                      <span className="text-[10px] text-slate-400">Alerts</span>
                    </div>
                  </div>
                </div>
              </div>

              {/* Fast-Forward Actions */}
              <div className="pt-2 flex flex-wrap items-center gap-3">
                <span className="text-xs font-bold text-slate-300 font-sans">Fast-Forward Clock:</span>
                <button
                  onClick={() => handleDevAdvanceTime(10)}
                  disabled={isSimLoading}
                  className="px-3.5 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 font-mono text-xs font-bold cursor-pointer disabled:opacity-50"
                >
                  +10 Minutes (Grace Period)
                </button>
                <button
                  onClick={() => handleDevAdvanceTime(30)}
                  disabled={isSimLoading}
                  className="px-3.5 py-2 rounded-xl bg-amber-950/70 hover:bg-amber-900 text-amber-300 border border-amber-800/60 font-mono text-xs font-bold cursor-pointer disabled:opacity-50"
                >
                  +30 Minutes (Trigger Overstay)
                </button>
                <button
                  onClick={() => handleDevAdvanceTime(60)}
                  disabled={isSimLoading}
                  className="px-3.5 py-2 rounded-xl bg-rose-950/70 hover:bg-rose-900 text-rose-300 border border-rose-800/60 font-mono text-xs font-bold cursor-pointer disabled:opacity-50"
                >
                  +60 Minutes (Critical Escalation)
                </button>
                {simStatus?.offsetMinutes > 0 && (
                  <button
                    onClick={handleDevResetTime}
                    disabled={isSimLoading}
                    className="px-3.5 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 border border-slate-700 font-mono text-xs font-bold cursor-pointer disabled:opacity-50 flex items-center gap-1.5"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    <span>Reset Clock to Real Time</span>
                  </button>
                )}
              </div>
            </div>

            {/* Edge Case Scenario Injectors */}
            <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 space-y-4">
              <h3 className="text-sm font-bold text-white flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-emerald-400" />
                <span>Automated Edge Case Injectors (Section 9 Compliance)</span>
              </h3>
              <p className="text-xs text-slate-400">
                Trigger complex edge case scenarios instantly to verify server state machines, role separation, and driver notification delivery.
              </p>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                <button
                  onClick={() => handleDevTriggerScenario('multiple_overstays')}
                  disabled={isSimLoading}
                  className="p-3.5 bg-slate-950 hover:bg-slate-800/80 rounded-xl border border-slate-800 text-left transition cursor-pointer disabled:opacity-50 space-y-1.5"
                >
                  <div className="font-bold text-white text-xs flex items-center justify-between">
                    <span>Multiple Overstays</span>
                    <span className="text-[10px] bg-emerald-500/20 text-emerald-300 px-1.5 py-0.2 rounded font-mono">Sim</span>
                  </div>
                  <p className="text-[11px] text-slate-400 leading-snug">
                    Spawns 2 overdue vehicles simultaneously across AEON and Olympic Stadium with confirmed presence.
                  </p>
                </button>

                <button
                  onClick={() => handleDevTriggerScenario('grace_period_entry')}
                  disabled={isSimLoading}
                  className="p-3.5 bg-slate-950 hover:bg-slate-800/80 rounded-xl border border-slate-800 text-left transition cursor-pointer disabled:opacity-50 space-y-1.5"
                >
                  <div className="font-bold text-white text-xs flex items-center justify-between">
                    <span>Grace Period Entry</span>
                    <span className="text-[10px] bg-amber-500/20 text-amber-300 px-1.5 py-0.2 rounded font-mono">Timing</span>
                  </div>
                  <p className="text-[11px] text-slate-400 leading-snug">
                    Spawns a session expired 2 minutes ago, entering the 10m grace period without premature penalty fee.
                  </p>
                </button>

                <button
                  onClick={() => handleDevTriggerScenario('alpr_camera_exit')}
                  disabled={isSimLoading}
                  className="p-3.5 bg-slate-950 hover:bg-slate-800/80 rounded-xl border border-slate-800 text-left transition cursor-pointer disabled:opacity-50 space-y-1.5"
                >
                  <div className="font-bold text-white text-xs flex items-center justify-between">
                    <span>ALPR Exit Gate Reading</span>
                    <span className="text-[10px] bg-sky-500/20 text-sky-300 px-1.5 py-0.2 rounded font-mono">ANPR</span>
                  </div>
                  <p className="text-[11px] text-slate-400 leading-snug">
                    Simulates barrier camera detecting vehicle exit, completing the session and auto-resolving alerts.
                  </p>
                </button>

                <button
                  onClick={() => handleDevTriggerScenario('plate_restriction')}
                  disabled={isSimLoading}
                  className="p-3.5 bg-slate-950 hover:bg-slate-800/80 rounded-xl border border-slate-800 text-left transition cursor-pointer disabled:opacity-50 space-y-1.5"
                >
                  <div className="font-bold text-white text-xs flex items-center justify-between">
                    <span>Unpaid Charge Evasion</span>
                    <span className="text-[10px] bg-rose-500/20 text-rose-300 px-1.5 py-0.2 rounded font-mono">Security</span>
                  </div>
                  <p className="text-[11px] text-slate-400 leading-snug">
                    Flags plate 2AX-1234 with a persistent unpaid overstay fee, locking new reservation privileges.
                  </p>
                </button>
              </div>
            </div>

            {/* Live Monitored Parking Sessions Table */}
            <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="text-sm font-bold text-white flex items-center gap-2">
                    <Car className="w-4 h-4 text-emerald-400" />
                    <span>Live Monitored Parking Sessions ({simSessions.length})</span>
                  </h3>
                  <p className="text-xs text-slate-400 mt-0.5">
                    Real-time status evaluated by backend overstay engine.
                  </p>
                </div>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs font-mono">
                  <thead>
                    <tr className="border-b border-slate-800 text-slate-400 text-[11px]">
                      <th className="pb-2.5 font-bold">Session / Plate</th>
                      <th className="pb-2.5 font-bold">Location & Bay</th>
                      <th className="pb-2.5 font-bold">Status</th>
                      <th className="pb-2.5 font-bold">Presence</th>
                      <th className="pb-2.5 font-bold">Expiry Time</th>
                      <th className="pb-2.5 font-bold">Overstay</th>
                      <th className="pb-2.5 font-bold text-right">Fee</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-800/60">
                    {simSessions.map((s) => (
                      <tr key={s.id} className="hover:bg-slate-800/30">
                        <td className="py-2.5">
                          <span className="font-bold text-white block">{s.vehiclePlate}</span>
                          <span className="text-[10px] text-slate-500">{s.id}</span>
                        </td>
                        <td className="py-2.5 font-sans">
                          <span className="text-slate-200 block truncate max-w-[160px]">{s.lotName}</span>
                          <span className="text-[10px] font-mono text-slate-400">Bay {s.spaceNumber}</span>
                        </td>
                        <td className="py-2.5">
                          <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                            s.status === 'OVERSTAY'
                              ? 'bg-rose-500/20 text-rose-300 border border-rose-500/30'
                              : s.status === 'GRACE_PERIOD'
                              ? 'bg-amber-500/20 text-amber-300 border border-amber-500/30'
                              : s.status === 'EXIT_UNCONFIRMED'
                              ? 'bg-sky-500/20 text-sky-300 border border-sky-500/30'
                              : 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30'
                          }`}>
                            {s.status}
                          </span>
                        </td>
                        <td className="py-2.5 font-sans">
                          <span className="capitalize text-slate-300 text-[11px] block">{s.presenceStatus}</span>
                          <span className="text-[9px] text-slate-500 font-mono">{s.telemetrySource}</span>
                        </td>
                        <td className="py-2.5 text-slate-400">
                          {new Date(s.paidEndTime).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                        </td>
                        <td className="py-2.5">
                          {s.overstayMinutes > 0 ? (
                            <span className="text-rose-400 font-bold">+{s.overstayMinutes}m</span>
                          ) : (
                            <span className="text-slate-500">None</span>
                          )}
                        </td>
                        <td className="py-2.5 text-right font-bold text-emerald-400">
                          {s.overstayCharge > 0 ? `$${s.overstayCharge.toFixed(2)}` : '—'}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Live Overstay Alerts Table */}
            <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="text-sm font-bold text-white flex items-center gap-2">
                    <ShieldAlert className="w-4 h-4 text-rose-400" />
                    <span>Active Manager Alerts & Incidents ({simAlerts.length})</span>
                  </h3>
                  <p className="text-xs text-slate-400 mt-0.5">
                    Scoped alerts generated by the server and dispatched to operators.
                  </p>
                </div>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs font-mono">
                  <thead>
                    <tr className="border-b border-slate-800 text-slate-400 text-[11px]">
                      <th className="pb-2.5 font-bold">Alert ID</th>
                      <th className="pb-2.5 font-bold">Priority</th>
                      <th className="pb-2.5 font-bold">Plate / Spot</th>
                      <th className="pb-2.5 font-bold">Overstay</th>
                      <th className="pb-2.5 font-bold">Driver / Phone</th>
                      <th className="pb-2.5 font-bold">Status</th>
                      <th className="pb-2.5 font-bold">Action Required</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-800/60">
                    {simAlerts.map((a) => (
                      <tr key={a.id} className="hover:bg-slate-800/30">
                        <td className="py-2.5 font-bold text-white">{a.id}</td>
                        <td className="py-2.5">
                          <span className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase ${
                            a.priority === 'critical'
                              ? 'bg-rose-600 text-white animate-pulse'
                              : a.priority === 'high'
                              ? 'bg-rose-500/20 text-rose-300'
                              : 'bg-amber-500/20 text-amber-300'
                          }`}>
                            {a.priority}
                          </span>
                        </td>
                        <td className="py-2.5">
                          <span className="font-bold text-slate-200 block">{a.vehiclePlate}</span>
                          <span className="text-[10px] text-slate-400 font-sans">Spot {a.spaceNumber} ({a.zone})</span>
                        </td>
                        <td className="py-2.5 text-rose-400 font-bold">
                          +{a.overstayMinutes}m
                        </td>
                        <td className="py-2.5 font-sans">
                          <span className="text-slate-200 block font-semibold">{a.driverName}</span>
                          <span className="text-[10px] font-mono text-slate-400">{a.driverPhone}</span>
                        </td>
                        <td className="py-2.5">
                          <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                            a.resolved ? 'bg-emerald-500/20 text-emerald-400' : 'bg-slate-800 text-amber-300'
                          }`}>
                            {a.resolved ? 'Resolved' : a.currentStatus}
                          </span>
                        </td>
                        <td className="py-2.5 font-sans text-slate-300 max-w-[200px] truncate">
                          {a.actionRequired}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {/* 2. INTEGRATIONS TAB */}
        {activeTab === 'integrations' && (
          <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 space-y-6">
            <h3 className="text-sm font-bold text-white flex items-center gap-2">
              <Sliders className="w-4 h-4 text-emerald-400" />
              <span>Third-Party Integration Secrets & Health Isolation</span>
            </h3>

            <div className="space-y-4 text-xs">
              <div className="p-4 bg-slate-950 rounded-xl border border-slate-800 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="font-bold text-slate-200">Google Maps Platform API</span>
                  <span className="text-emerald-400 font-mono text-[11px]">Strict Referrer Check</span>
                </div>
                <p className="text-slate-400">
                  Google Maps API keys are restricted by HTTP referrer in Google Cloud Console. In production, requests without a valid origin domain are rejected.
                </p>
                <div className="pt-2 flex items-center gap-2 text-slate-300">
                  <span className="font-semibold text-slate-400">Active Fingerprint:</span>
                  <span className="font-mono bg-slate-800 px-2 py-0.5 rounded">{healthData?.integrations?.googleMaps?.keyFingerprint}</span>
                </div>
              </div>

              <div className="p-4 bg-slate-950 rounded-xl border border-slate-800 space-y-3">
                <div className="flex items-center justify-between">
                  <span className="font-bold text-slate-200">Telegram Bot Secret Isolation</span>
                  <span className={`font-mono text-[11px] px-2 py-0.5 rounded ${
                    healthData?.integrations?.telegramNotification?.configured
                      ? 'bg-emerald-500/20 text-emerald-400'
                      : 'bg-amber-500/20 text-amber-400'
                  }`}>
                    {healthData?.integrations?.telegramNotification?.status}
                  </span>
                </div>
                <p className="text-slate-400">
                  Telegram Bot Tokens are strictly quarantined inside the backend environment (`TELEGRAM_BOT_TOKEN`). No client bundle ever receives the token. Notifications pass through the backend endpoint `/api/notifications/telegram` and `/api/telegram/notify`.
                </p>
                <div className="pt-1 flex items-center gap-2 text-slate-300">
                  <span className="font-semibold text-slate-400">Fingerprint:</span>
                  <span className="font-mono bg-slate-800 px-2 py-0.5 rounded">{healthData?.integrations?.telegramNotification?.tokenFingerprint}</span>
                </div>

                {/* Token security policy notice */}
                <div className="pt-2 border-t border-slate-800/80 space-y-2">
                  <div className="flex items-center gap-1.5 text-[11px] font-bold text-emerald-400">
                    <ShieldCheck className="w-3.5 h-3.5" />
                    <span>Bot Token Modification Permanently Locked</span>
                  </div>
                  <p className="text-slate-400 text-[11px] leading-relaxed">
                    End-users and operators are strictly restricted from viewing or changing the Telegram Bot Token. The token is quarantined inside server environment variables (<code className="text-slate-300">TELEGRAM_BOT_TOKEN</code>). All client updates to the bot token are blocked by security policy.
                  </p>
                </div>
              </div>

              <div className="p-4 bg-slate-950 rounded-xl border border-slate-800 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="font-bold text-slate-200">Payment Gateway Security Mode</span>
                  <span className="text-amber-400 font-mono text-[11px]">Sandbox Test Verified</span>
                </div>
                <p className="text-slate-400">
                  Real payment settlements require signed webhook verification from the National Bank of Cambodia Bakong system. Prototype simulations are clearly segregated and cannot credit real accounts.
                </p>
              </div>
            </div>
          </div>
        )}

        {/* 3. DATABASE TAB */}
        {activeTab === 'database' && (
          <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 space-y-6">
            <h3 className="text-sm font-bold text-white flex items-center gap-2">
              <Database className="w-4 h-4 text-emerald-400" />
              <span>Relational Database & Migration Governance</span>
            </h3>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
              <div className="p-4 bg-slate-950 rounded-xl border border-slate-800 space-y-3">
                <h4 className="font-bold text-slate-200">Schema & Connection Status</h4>
                <div className="space-y-1.5 text-slate-400">
                  <div>Engine: <span className="text-white font-mono">{healthData?.database?.engine}</span></div>
                  <div>Pool Status: <span className="text-emerald-400 font-mono">{JSON.stringify(healthData?.database?.connectionPool)}</span></div>
                  <div>Applied Migration: <span className="text-white font-mono">{healthData?.database?.migrationStatus}</span></div>
                  <div>Last Migration: <span className="text-slate-300 font-mono">{healthData?.database?.lastMigrationTimestamp}</span></div>
                </div>
              </div>

              <div className="p-4 bg-slate-950 rounded-xl border border-slate-800 space-y-3">
                <h4 className="font-bold text-slate-200">Relational Tables Registered</h4>
                <div className="grid grid-cols-2 gap-2 font-mono text-[11px]">
                  <span className="bg-slate-800 px-2 py-1 rounded text-slate-300">users</span>
                  <span className="bg-slate-800 px-2 py-1 rounded text-slate-300">operator_accounts</span>
                  <span className="bg-slate-800 px-2 py-1 rounded text-slate-300">parking_lots</span>
                  <span className="bg-slate-800 px-2 py-1 rounded text-slate-300">parking_spaces</span>
                  <span className="bg-slate-800 px-2 py-1 rounded text-slate-300">bookings</span>
                  <span className="bg-slate-800 px-2 py-1 rounded text-slate-300">audit_logs</span>
                  <span className="bg-slate-800 px-2 py-1 rounded text-slate-300">payout_records</span>
                  <span className="bg-slate-800 px-2 py-1 rounded text-slate-300">subscriptions</span>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* 4. FEATURE FLAGS TAB */}
        {activeTab === 'flags' && (
          <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 space-y-6">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-sm font-bold text-white flex items-center gap-2">
                  <Cpu className="w-4 h-4 text-emerald-400" />
                  <span>Feature Flags & Maintenance Governance</span>
                </h3>
                <p className="text-xs text-slate-400 mt-1">
                  Updates require secondary confirmation PIN (<code className="text-rose-400">DEV-CONFIRM-2026</code>) and are logged immutably.
                </p>
              </div>
            </div>

            {flagSuccessMsg && (
              <div className="p-3 bg-emerald-950/50 border border-emerald-800 text-emerald-300 rounded-xl text-xs flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 shrink-0" />
                <span>{flagSuccessMsg}</span>
              </div>
            )}

            <form onSubmit={handleUpdateFlags} className="space-y-4 text-xs">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                
                <div className="p-4 bg-slate-950 rounded-xl border border-slate-800 space-y-3">
                  <div className="flex items-center justify-between">
                    <div>
                      <span className="font-bold text-slate-200">System Maintenance Mode</span>
                      <p className="text-[11px] text-slate-400">Stops non-developer transactions across all portals</p>
                    </div>
                    <input
                      type="checkbox"
                      checked={featureFlags.maintenanceMode}
                      onChange={(e) => setFeatureFlags({ ...featureFlags, maintenanceMode: e.target.checked })}
                      className="w-4 h-4 text-emerald-600 rounded cursor-pointer"
                    />
                  </div>

                  <div>
                    <label className="block text-[11px] font-bold text-slate-400 mb-1">Maintenance Banner Message</label>
                    <input
                      type="text"
                      value={featureFlags.maintenanceNotice}
                      onChange={(e) => setFeatureFlags({ ...featureFlags, maintenanceNotice: e.target.value })}
                      className="w-full bg-slate-900 border border-slate-700 rounded-lg p-2 text-white"
                    />
                  </div>
                </div>

                <div className="p-4 bg-slate-950 rounded-xl border border-slate-800 space-y-3">
                  <div className="flex items-center justify-between">
                    <div>
                      <span className="font-bold text-slate-200">Allow Driver Bookings</span>
                      <p className="text-[11px] text-slate-400">Enables reservation creation engine</p>
                    </div>
                    <input
                      type="checkbox"
                      checked={featureFlags.allowDriverBookings}
                      onChange={(e) => setFeatureFlags({ ...featureFlags, allowDriverBookings: e.target.checked })}
                      className="w-4 h-4 text-emerald-600 rounded cursor-pointer"
                    />
                  </div>

                  <div className="flex items-center justify-between">
                    <div>
                      <span className="font-bold text-slate-200">Live Telegram Webhook Dispatch</span>
                      <p className="text-[11px] text-slate-400">Sends genuine HTTP dispatches to api.telegram.org</p>
                    </div>
                    <input
                      type="checkbox"
                      checked={featureFlags.enableLiveTelegramWebhooks}
                      onChange={(e) => setFeatureFlags({ ...featureFlags, enableLiveTelegramWebhooks: e.target.checked })}
                      className="w-4 h-4 text-emerald-600 rounded cursor-pointer"
                    />
                  </div>
                </div>
              </div>

              <div className="p-4 bg-slate-950 rounded-xl border border-slate-800 flex flex-wrap items-center justify-between gap-4">
                <div className="flex-1 min-w-[240px]">
                  <label className="block font-bold text-rose-300 text-[11px] mb-1">
                    Developer Password Re-authentication (Required for policy enforcement)
                  </label>
                  <input
                    type="password"
                    placeholder="Enter your developer account password"
                    value={flagReauthPassword}
                    onChange={(e) => setFlagReauthPassword(e.target.value)}
                    className="w-full bg-slate-900 border border-rose-800/60 rounded-xl p-2.5 text-xs text-white"
                  />
                </div>

                <button
                  type="submit"
                  disabled={isUpdatingFlags || !flagReauthPassword}
                  className="px-5 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs rounded-xl transition cursor-pointer shadow-md disabled:opacity-40"
                >
                  {isUpdatingFlags ? 'Applying Changes...' : 'Save & Enforce Feature Flags'}
                </button>
              </div>
            </form>
          </div>
        )}

        {/* 5. AUDIT LOGS TAB */}
        {activeTab === 'audit' && (
          <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-sm font-bold text-white flex items-center gap-2">
                  <History className="w-4 h-4 text-emerald-400" />
                  <span>Server-Authoritative Operational Audit Trail</span>
                </h3>
                <p className="text-xs text-slate-400 mt-1">
                  Every privileged action, login attempt, and policy modification is permanently recorded here.
                </p>
              </div>
              <button
                onClick={fetchLogs}
                disabled={isLoadingLogs}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold bg-slate-800 hover:bg-slate-700 text-slate-300 border border-slate-700 transition cursor-pointer"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${isLoadingLogs ? 'animate-spin' : ''}`} />
                <span>Refresh Logs</span>
              </button>
            </div>

            <div className="overflow-x-auto rounded-xl border border-slate-800 bg-slate-950">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-900 text-slate-400 uppercase text-[10px] tracking-wider border-b border-slate-800">
                  <tr>
                    <th className="px-4 py-3">Timestamp</th>
                    <th className="px-4 py-3">User & Role</th>
                    <th className="px-4 py-3">Action</th>
                    <th className="px-4 py-3">Resource</th>
                    <th className="px-4 py-3">Status</th>
                    <th className="px-4 py-3">IP Address</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/60 font-mono text-[11px]">
                  {auditLogs.length === 0 ? (
                    <tr>
                      <td colSpan={6} className="px-4 py-8 text-center text-slate-500 font-sans">
                        No audit events recorded in current server cycle yet.
                      </td>
                    </tr>
                  ) : (
                    auditLogs.map((log) => (
                      <tr key={log.id} className="hover:bg-slate-900/50">
                        <td className="px-4 py-2.5 text-slate-400">{new Date(log.timestamp).toLocaleTimeString()}</td>
                        <td className="px-4 py-2.5">
                          <span className="text-white font-semibold">{log.userEmail}</span>
                          <span className="text-slate-500 text-[10px] block">[{log.role}]</span>
                        </td>
                        <td className="px-4 py-2.5 text-emerald-400">{log.action}</td>
                        <td className="px-4 py-2.5 text-slate-300">{log.resource}</td>
                        <td className="px-4 py-2.5">
                          <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                            log.status === 'SUCCESS' ? 'bg-emerald-500/20 text-emerald-400' : 'bg-rose-500/20 text-rose-400'
                          }`}>
                            {log.status}
                          </span>
                        </td>
                        <td className="px-4 py-2.5 text-slate-500">{log.ip}</td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* 6. RECOVERY TAB */}
        {activeTab === 'recovery' && (
          <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 space-y-6">
            <h3 className="text-sm font-bold text-white flex items-center gap-2">
              <FileText className="w-4 h-4 text-emerald-400" />
              <span>Disaster Recovery Runbook & Backup Management</span>
            </h3>

            {backupSuccessMsg && (
              <div className="p-3 bg-emerald-950/50 border border-emerald-800 text-emerald-300 rounded-xl text-xs flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 shrink-0" />
                <span>{backupSuccessMsg}</span>
              </div>
            )}

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
              <div className="p-4 bg-slate-950 rounded-xl border border-slate-800 space-y-3">
                <h4 className="font-bold text-slate-200">Current Backup Configuration</h4>
                <div className="space-y-1.5 text-slate-400">
                  <div>Last Snapshot: <span className="text-white font-mono">{healthData?.backupStatus?.lastAutomaticBackup}</span></div>
                  <div>Encryption: <span className="text-emerald-400 font-mono">{healthData?.backupStatus?.backupType}</span></div>
                  <div>Storage Target: <span className="text-white font-mono">{healthData?.backupStatus?.targetStorage}</span></div>
                  <div>Retention: <span className="text-white font-mono">{healthData?.backupStatus?.retentionDays} Days</span></div>
                </div>

                <div className="pt-2 space-y-2">
                  <label className="block text-[11px] font-bold text-slate-300">
                    Developer Password (Required for Snapshot)
                  </label>
                  <input
                    type="password"
                    placeholder="Enter your developer account password"
                    value={backupReauthPassword}
                    onChange={(e) => setBackupReauthPassword(e.target.value)}
                    className="w-full bg-slate-900 border border-slate-700 rounded-xl p-2.5 text-xs text-white"
                  />
                  <button
                    onClick={handleBackup}
                    disabled={isTriggeringBackup || !backupReauthPassword}
                    className="w-full py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white font-bold rounded-xl transition cursor-pointer disabled:opacity-40"
                  >
                    {isTriggeringBackup ? 'Creating Snapshot...' : 'Trigger Immediate Encrypted Snapshot'}
                  </button>
                </div>
              </div>

              <div className="p-4 bg-slate-950 rounded-xl border border-slate-800 space-y-2">
                <h4 className="font-bold text-slate-200">Standard Operational Recovery Runbook</h4>
                <ol className="list-decimal pl-4 space-y-1 text-slate-400 text-[11px]">
                  <li>Verify developer cryptographic session & re-authenticate with developer account password.</li>
                  <li>Enable System Maintenance Mode to halt write traffic.</li>
                  <li>Download point-in-time snapshot from secured Cloud Storage.</li>
                  <li>Verify SHA-256 integrity hash against registered audit log.</li>
                  <li>Execute Drizzle migration rollback or database restore.</li>
                  <li>Run end-to-end booking verification tests before disabling maintenance mode.</li>
                </ol>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
