import React, { useState } from 'react';
import { useParking } from '../../context/ParkingContext';
import { simulateBotCommand } from '../../services/telegramService';
import {
  MessageSquare,
  Bell,
  Send,
  ShieldCheck,
  CheckCircle2,
  AlertTriangle,
  RotateCcw,
  Sparkles,
  Clock,
  XCircle,
  Trash2,
  Check,
  Eye,
  EyeOff,
  RefreshCw,
  Sliders,
  Radio,
  Share2,
  Settings,
  HelpCircle,
  ExternalLink,
  ChevronRight,
  Zap,
  Filter,
  CheckCheck,
  AlertCircle,
  Key,
  Terminal,
  Bot,
  Lock
} from 'lucide-react';
import { NotificationAlert } from '../../types';
import { TelegramLinkModal } from '../common/TelegramLinkModal';

export const OperatorNotificationsHub: React.FC = () => {
  const {
    notifications,
    unreadNotificationCount,
    markNotificationAsRead,
    markAllNotificationsAsRead,
    clearAllNotifications,
    telegramSettings,
    updateTelegramSettings,
    refreshTelegramStatus,
    testTelegramConnection,
    sendCustomAlert,
    lots
  } = useParking();

  // Active sub-tab
  const [subTab, setSubTab] = useState<'bot_config' | 'broadcast' | 'audit_log'>('bot_config');

  // Telegram Link Modal for Operator Connection
  const [isLinkModalOpen, setIsLinkModalOpen] = useState(false);

  const [chatId, setChatId] = useState(telegramSettings.chatId || '');
  const [enabled, setEnabled] = useState(telegramSettings.enabled || false);
  const [isTesting, setIsTesting] = useState(false);
  const [testResult, setTestResult] = useState<{ success: boolean; message: string } | null>(null);
  const [saveSuccessNotice, setSaveSuccessNotice] = useState(false);

  React.useEffect(() => {
    setChatId(telegramSettings.chatId || '');
    setEnabled(Boolean(telegramSettings.enabled));
  }, [telegramSettings.chatId, telegramSettings.enabled]);

  // Command simulator state
  const [simulatorCommand, setSimulatorCommand] = useState('/start');
  const [simulatorReply, setSimulatorReply] = useState<string | null>(null);
  const [isSimulatingCommand, setIsSimulatingCommand] = useState(false);

  // Broadcast Form State
  const [broadcastCategory, setBroadcastCategory] = useState<'announcement' | 'occupancy' | 'maintenance' | 'hardware' | 'vip'>('announcement');
  const [broadcastChannel, setBroadcastChannel] = useState<'both' | 'telegram' | 'in_app'>('both');
  const [broadcastTitle, setBroadcastTitle] = useState('');
  const [broadcastMessage, setBroadcastMessage] = useState('');
  const [isSendingBroadcast, setIsSendingBroadcast] = useState(false);
  const [broadcastSuccessNotice, setBroadcastSuccessNotice] = useState(false);
  const [broadcastErrorNotice, setBroadcastErrorNotice] = useState<string | null>(null);

  // Audit Log Filter State
  const [logFilterType, setLogFilterType] = useState<string>('all');
  const [logFilterChannel, setLogFilterChannel] = useState<string>('all');
  const [searchLog, setSearchLog] = useState('');

  // Automation triggers state
  const [autoTriggers, setAutoTriggers] = useState({
    bookingCreated: true,
    upcomingReminder: true,
    expiryWarning: true,
    expiredAlert: true,
    highOccupancy: true,
    cancellation: true,
    premierVipArrival: true
  });

  const handleSaveBotSettings = async () => {
    const cleanChatId = chatId.trim();
    updateTelegramSettings({
      chatId: cleanChatId,
      enabled
    });

    try {
      const token = localStorage.getItem('spc_auth_token');
      if (token) {
        const res = await fetch('/api/overstay/operator/telegram/config', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({ opsChatId: cleanChatId, enabled }),
        });
        if (!res.ok) {
          const errData = await res.json().catch(() => ({}));
          setTestResult({
            success: false,
            message: errData.error || 'Failed to persist operator Telegram config on server.',
          });
          return;
        }
      }
    } catch {
      // Allow local fallback save if offline
    }

    setSaveSuccessNotice(true);
    setTimeout(() => setSaveSuccessNotice(false), 3000);
  };

  const handleRunBotTest = async () => {
    const cleanChatId = chatId.trim();
    setIsTesting(true);
    setTestResult(null);

    updateTelegramSettings({
      chatId: cleanChatId,
      enabled: true
    });
    setEnabled(true);

    const res = await testTelegramConnection(cleanChatId);
    setIsTesting(false);
    setTestResult(res);
  };

  const handleApplyDemoCredentials = () => {
    const demoChatId = '-1002245918231';
    setChatId(demoChatId);
    setEnabled(true);
    updateTelegramSettings({
      chatId: demoChatId,
      enabled: true,
      verifiedUsername: 'ParkEaseKHbot'
    });
    setTestResult({
      success: true,
      message: 'Demo Operations Channel ID populated (-1002245918231). Dispatch is active in Sandbox Simulation mode.'
    });
  };

  const handleRunBotCommand = async (cmdToRun?: string) => {
    const cmd = cmdToRun || simulatorCommand;
    setSimulatorCommand(cmd);
    setIsSimulatingCommand(true);
    try {
      const res = await simulateBotCommand(cmd, chatId.trim() || '-1002245918231');
      setIsSimulatingCommand(false);
      if (res.success && res.replyText) {
        setSimulatorReply(res.replyText);
      }
    } catch {
      setIsSimulatingCommand(false);
    }
  };

  const handleTriggerSampleAlert = async (type: 'confirmation' | 'upcoming_reminder' | 'expiry_warning' | 'expired' | 'cancellation') => {
    let title = '';
    let msg = '';
    if (type === 'confirmation') {
      title = 'Booking Confirmed: AEON Mall Bay A-01';
      msg = 'Reservation BK-KH-2026-8821 confirmed. 2 hours ($2.00) paid via NBC Bakong KHQR. Plate: 2BC-9812.';
    } else if (type === 'upcoming_reminder') {
      title = 'Upcoming Parking Reminder: 30 Minutes';
      msg = 'Your reserved parking at AEON Mall begins in 30 minutes. Real-time GPS navigation is ready in ParkEase.';
    } else if (type === 'expiry_warning') {
      title = '⚠️ Parking Expiring Soon: 15 Minutes Remaining';
      msg = 'Your parking session in Bay A-01 expires in 15 minutes. Tap in ParkEase to extend or return to your vehicle.';
    } else if (type === 'expired') {
      title = '🔴 Parking Expired: AEON Mall Bay A-01';
      msg = 'Your parking reservation has expired. Please proceed to the ANPR exit barrier checkout.';
    } else if (type === 'cancellation') {
      title = '❌ Booking Cancelled: Bay A-01 Released';
      msg = 'Reservation BK-KH-2026-8821 cancelled. 60% refund ($1.20) credited to your Bakong account.';
    }
    const alertRes = await sendCustomAlert(title, msg, type);
    setTestResult(
      alertRes.telegramSuccess === false
        ? {
            success: false,
            message: alertRes.error || `Sample alert logged in-app, but Telegram delivery failed.`,
          }
        : {
            success: true,
            message: `Sample alert "${title}" dispatched across Telegram proxy and driver notification feeds!`,
          }
    );
  };

  const handleApplyTemplate = (category: typeof broadcastCategory) => {
    setBroadcastCategory(category);
    switch (category) {
      case 'occupancy':
        setBroadcastTitle('🅿️ Peak Traffic Notice: 90%+ Occupancy at Central Facilities');
        setBroadcastMessage('AEON Mall & Vattanac Tower parking decks are approaching full capacity. Drivers are advised to reserve bays in advance via ParkEase to guarantee entry.');
        break;
      case 'maintenance':
        setBroadcastTitle('🚧 Facility Advisory: Level B1 Section C Resurfacing');
        setBroadcastMessage('Bay line marking and fast EV charger calibration is underway on Level B1. Alternative reserved spaces have been rerouted to Level B2.');
        break;
      case 'hardware':
        setBroadcastTitle('🚨 ANPR Gate Optical Scanner Maintenance Completed');
        setBroadcastMessage('Barrier entry gate 2 optical ALPR license plate scanner has resumed live automatic plate detection. Fast-pass barrier clearance is operational.');
        break;
      case 'vip':
        setBroadcastTitle('👑 ParkEase Premier VIP Member Priority Advisory');
        setBroadcastMessage('Reserved VIP bays on Level Ground floor are reserved exclusively for active Premier VIP passes. Automated barrier fast-pass active.');
        break;
      default:
        setBroadcastTitle('📢 Smart Parking Cambodia City Mobility Update');
        setBroadcastMessage('New cashless NBC Bakong KHQR checkout is active across all 12 Phnom Penh commercial garages. Zero transaction fees on all hourly reservations.');
        break;
    }
  };

  const handleDispatchBroadcast = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!broadcastTitle.trim() || !broadcastMessage.trim()) return;

    setIsSendingBroadcast(true);
    setBroadcastErrorNotice(null);
    setBroadcastSuccessNotice(false);

    const alertType = broadcastCategory === 'occupancy' || broadcastCategory === 'hardware'
      ? 'expiry_warning'
      : broadcastCategory === 'maintenance'
      ? 'system'
      : 'confirmation';

    const dispatchRes = await sendCustomAlert(
      broadcastTitle.trim(),
      broadcastMessage.trim(),
      alertType as any,
      broadcastChannel
    );

    setIsSendingBroadcast(false);
    if ((broadcastChannel === 'telegram' || broadcastChannel === 'both') && dispatchRes.telegramSuccess === false) {
      setBroadcastErrorNotice(
        dispatchRes.error || 'Telegram broadcast could not be delivered. Check your linked Chat ID.'
      );
      return;
    }

    setBroadcastSuccessNotice(true);
    setBroadcastTitle('');
    setBroadcastMessage('');
    setTimeout(() => setBroadcastSuccessNotice(false), 3500);
  };

  const filteredLogs = notifications.filter((n) => {
    const matchType = logFilterType === 'all' || n.type === logFilterType;
    const matchChannel =
      logFilterChannel === 'all' ||
      (logFilterChannel === 'telegram' && (n.channel === 'telegram' || n.channel === 'both')) ||
      (logFilterChannel === 'in_app' && (n.channel === 'in_app' || n.channel === 'both'));

    const query = searchLog.toLowerCase();
    const matchSearch =
      !query ||
      n.title.toLowerCase().includes(query) ||
      n.message.toLowerCase().includes(query) ||
      (n.bookingId && n.bookingId.toLowerCase().includes(query));

    return matchType && matchChannel && matchSearch;
  });

  const getIconForType = (type: string) => {
    switch (type) {
      case 'confirmation':
      case 'payment_success':
        return <CheckCircle2 className="w-4 h-4 text-emerald-600" />;
      case 'cancellation':
        return <RotateCcw className="w-4 h-4 text-rose-600" />;
      case 'expiry_warning':
        return <AlertTriangle className="w-4 h-4 text-amber-600" />;
      case 'upcoming_reminder':
        return <Clock className="w-4 h-4 text-indigo-600" />;
      case 'expired':
        return <XCircle className="w-4 h-4 text-slate-500" />;
      case 'extension':
        return <Sparkles className="w-4 h-4 text-blue-600" />;
      default:
        return <Bell className="w-4 h-4 text-slate-600" />;
    }
  };

  return (
    <div className="space-y-6">
      {/* Top Banner / Header */}
      <div className="bg-white rounded-2xl p-5 border border-slate-200/80 shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex items-center gap-3.5">
          <div className="w-12 h-12 rounded-2xl bg-sky-500 text-white flex items-center justify-center shadow-md shadow-sky-500/20 shrink-0">
            <MessageSquare className="w-6 h-6" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h2 className="text-xl font-black text-slate-900 tracking-tight">
                Facility Telegram Bot & Notification Center
              </h2>
              {telegramSettings.enabled && telegramSettings.chatId ? (
                <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-emerald-100 text-emerald-800 border border-emerald-200 flex items-center gap-1">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse"></span>
                  Bot Online
                </span>
              ) : (
                <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-amber-100 text-amber-800 border border-amber-200">
                  Bot Inactive
                </span>
              )}
            </div>
            <p className="text-xs text-slate-500 mt-0.5">
              Automated Telegram dispatch for booking confirmations, 15-min expiry warnings, overstay alerts & facility broadcasts
            </p>
          </div>
        </div>

        {/* Quick Actions */}
        <div className="flex items-center gap-2">
          <button
            onClick={() => setSubTab('broadcast')}
            className={`px-3.5 py-2 rounded-xl text-xs font-bold transition flex items-center gap-1.5 cursor-pointer ${
              subTab === 'broadcast'
                ? 'bg-sky-600 text-white shadow-sm'
                : 'bg-sky-50 text-sky-700 hover:bg-sky-100 border border-sky-200'
            }`}
          >
            <Send className="w-3.5 h-3.5" />
            <span>New Broadcast</span>
          </button>

          <button
            onClick={() => setSubTab('bot_config')}
            className={`px-3.5 py-2 rounded-xl text-xs font-bold transition flex items-center gap-1.5 cursor-pointer ${
              subTab === 'bot_config'
                ? 'bg-slate-900 text-white shadow-sm'
                : 'bg-slate-100 text-slate-700 hover:bg-slate-200 border border-slate-200'
            }`}
          >
            <Settings className="w-3.5 h-3.5" />
            <span>Bot Credentials</span>
          </button>
        </div>
      </div>

      {/* KPI Stats Row */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Telegram Status */}
        <div className="bg-white rounded-2xl p-4 border border-slate-200/80 shadow-xs flex items-center justify-between">
          <div>
            <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400 block">
              Telegram Bot Status
            </span>
            <div className="text-lg font-black text-slate-900 mt-1 flex items-center gap-1.5">
              {telegramSettings.enabled && telegramSettings.chatId ? (
                <>
                  <span className="text-emerald-600">Connected</span>
                  {telegramSettings.verifiedUsername && (
                    <span className="text-xs text-slate-500 font-medium">(@{telegramSettings.verifiedUsername})</span>
                  )}
                </>
              ) : (
                <span className="text-amber-600">Setup Required</span>
              )}
            </div>
            <span className="text-[11px] text-slate-500 mt-0.5 block truncate max-w-[170px]">
              Chat ID: {telegramSettings.chatId || 'Not linked'}
            </span>
          </div>
          <div className="w-10 h-10 rounded-xl bg-sky-50 text-sky-600 flex items-center justify-center shrink-0">
            <MessageSquare className="w-5 h-5" />
          </div>
        </div>

        {/* Total Notifications Dispatched */}
        <div className="bg-white rounded-2xl p-4 border border-slate-200/80 shadow-xs flex items-center justify-between">
          <div>
            <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400 block">
              Alerts Dispatched
            </span>
            <div className="text-2xl font-black font-mono tabular-nums text-slate-900 mt-1">
              {notifications.length}
            </div>
            <span className="text-[11px] text-slate-500 mt-0.5 block">
              Across all 12 facilities
            </span>
          </div>
          <div className="w-10 h-10 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center shrink-0">
            <Bell className="w-5 h-5" />
          </div>
        </div>

        {/* Unread Alerts */}
        <div className="bg-white rounded-2xl p-4 border border-slate-200/80 shadow-xs flex items-center justify-between">
          <div>
            <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400 block">
              Pending Active Alerts
            </span>
            <div className="text-2xl font-black font-mono tabular-nums text-indigo-700 mt-1">
              {unreadNotificationCount}
            </div>
            <span className="text-[11px] text-slate-500 mt-0.5 block">
              Requires attendant review
            </span>
          </div>
          <div className="w-10 h-10 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center shrink-0">
            <AlertTriangle className="w-5 h-5" />
          </div>
        </div>

        {/* Automated Rules */}
        <div className="bg-white rounded-2xl p-4 border border-slate-200/80 shadow-xs flex items-center justify-between">
          <div>
            <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400 block">
              Auto Rules Active
            </span>
            <div className="text-2xl font-black font-mono tabular-nums text-emerald-600 mt-1">
              7 / 7 Active
            </div>
            <span className="text-[11px] text-emerald-700 font-medium mt-0.5 block">
              Real-time webhook triggers
            </span>
          </div>
          <div className="w-10 h-10 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center shrink-0">
            <Zap className="w-5 h-5" />
          </div>
        </div>
      </div>

      {/* Main Navigation Sub-tabs */}
      <div className="flex items-center gap-2 border-b border-slate-200 pb-2">
        <button
          onClick={() => setSubTab('bot_config')}
          className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold transition cursor-pointer ${
            subTab === 'bot_config'
              ? 'bg-slate-900 text-white shadow-xs'
              : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
          }`}
        >
          <Settings className="w-4 h-4" />
          <span>Telegram Bot Configuration</span>
        </button>

        <button
          onClick={() => setSubTab('broadcast')}
          className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold transition cursor-pointer ${
            subTab === 'broadcast'
              ? 'bg-slate-900 text-white shadow-xs'
              : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
          }`}
        >
          <Send className="w-4 h-4" />
          <span>Instant Broadcast Tool</span>
        </button>

        <button
          onClick={() => setSubTab('audit_log')}
          className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold transition cursor-pointer relative ${
            subTab === 'audit_log'
              ? 'bg-slate-900 text-white shadow-xs'
              : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
          }`}
        >
          <Bell className="w-4 h-4" />
          <span>Alerts Audit Feed</span>
          {unreadNotificationCount > 0 && (
            <span className="w-2 h-2 rounded-full bg-rose-500 animate-pulse" />
          )}
        </button>
      </div>

      {/* ========================================================================= */}
      {/* SUB-TAB 1: BOT CONFIGURATION */}
      {/* ========================================================================= */}
      {subTab === 'bot_config' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Left 2 Cols: Form */}
          <div className="lg:col-span-2 space-y-5">
            <div className="bg-white rounded-2xl p-5 border border-slate-200/80 shadow-xs space-y-5">
              <div className="flex items-center justify-between border-b border-slate-100 pb-4">
                <div>
                  <h3 className="text-base font-black text-slate-900">Telegram Bot Service &amp; Integration</h3>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Official ParkEase automated messaging gateway powered by Telegram Bot API
                  </p>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setIsLinkModalOpen(true)}
                    className="px-3 py-1.5 rounded-xl bg-[#0088cc] hover:bg-[#0077b5] text-white text-xs font-bold transition cursor-pointer flex items-center gap-1.5 shadow-2xs"
                  >
                    <MessageSquare className="w-3.5 h-3.5" />
                    <span>Connect Telegram</span>
                  </button>
                  <button
                    type="button"
                    onClick={handleApplyDemoCredentials}
                    className="px-3 py-1.5 rounded-xl bg-sky-50 hover:bg-sky-100 text-sky-800 text-xs font-bold border border-sky-200 transition cursor-pointer flex items-center gap-1.5"
                  >
                    <Sparkles className="w-3.5 h-3.5 text-sky-600" />
                    <span>Demo Channel</span>
                  </button>
                </div>
              </div>

              {/* Master Toggle */}
              <div className="flex items-center justify-between p-4 rounded-xl bg-slate-50 border border-slate-200">
                <div>
                  <span className="font-black text-slate-900 block text-xs">
                    Enable Telegram Alert Dispatch
                  </span>
                  <span className="text-[11px] text-slate-500">
                    When active, all parking booking confirmations, 15-min warnings, and gate alerts are posted in real-time
                  </span>
                </div>
                <label className="relative inline-flex items-center cursor-pointer">
                  <input
                    type="checkbox"
                    checked={enabled}
                    onChange={(e) => setEnabled(e.target.checked)}
                    className="sr-only peer"
                  />
                  <div className="w-11 h-6 bg-slate-200 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-sky-600"></div>
                </label>
              </div>

              {/* Secure Telegram Bot Server Integration (Protected Bot Token) */}
              <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-3">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2.5">
                    <div className="w-8 h-8 rounded-lg bg-sky-100 text-[#0088cc] flex items-center justify-center shrink-0">
                      <Bot className="w-4 h-4" />
                    </div>
                    <div>
                      <div className="flex items-center gap-1.5">
                        <span className="font-bold text-slate-800 text-xs">Official Telegram Bot Gateway</span>
                        <span className="inline-flex items-center gap-1 text-[10px] font-bold px-2 py-0.5 rounded-full bg-slate-200 text-slate-700">
                          <Lock className="w-3 h-3 text-slate-500" />
                          <span>Bot Token Protected</span>
                        </span>
                      </div>
                      <p className="text-[11px] text-slate-500">
                        @{telegramSettings.verifiedUsername || 'ParkEaseKHbot'} · Server-side authenticated
                      </p>
                    </div>
                  </div>

                  <span className={`text-[10px] font-bold px-2.5 py-1 rounded-full flex items-center gap-1.5 ${
                    telegramSettings.isServerConfigured || telegramSettings.mode === 'LIVE_API'
                      ? 'bg-emerald-100 text-emerald-800 border border-emerald-200'
                      : 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                  }`}>
                    <span className="w-2 h-2 rounded-full bg-emerald-500"></span>
                    <span>Ready &amp; Connected</span>
                  </span>
                </div>

                {/* Clear explanation of bot token security */}
                <div className="p-3 bg-white rounded-xl border border-slate-200/80 text-xs space-y-1.5">
                  <div className="flex items-center justify-between text-slate-700">
                    <span className="font-medium text-slate-500">Bot Handle:</span>
                    <a
                      href={`https://t.me/${telegramSettings.verifiedUsername || 'ParkEaseKHbot'}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="font-mono font-bold text-[#0088cc] hover:underline flex items-center gap-1"
                    >
                      <span>@{telegramSettings.verifiedUsername || 'ParkEaseKHbot'}</span>
                      <ExternalLink className="w-3 h-3" />
                    </a>
                  </div>

                  <div className="flex items-center justify-between text-slate-700">
                    <span className="font-medium text-slate-500">Bot Token Status:</span>
                    <span className="font-mono text-[11px] text-slate-600 flex items-center gap-1">
                      <Lock className="w-3 h-3 text-emerald-600" />
                      <span>Encrypted &amp; Managed on Server</span>
                    </span>
                  </div>

                  <div className="pt-1.5 border-t border-slate-100 text-[11px] text-slate-500 leading-relaxed">
                    ℹ️ <strong>Security Policy:</strong> The Telegram Bot API Token is locked and managed exclusively via secure server environment configuration. End-users and facility operators can connect to the bot and link alerts, but cannot view or alter the bot token.
                  </div>
                </div>

                <div className="flex flex-col sm:flex-row items-center justify-between gap-2 pt-1">
                  <span className="text-[11px] text-slate-500">
                    Link your Telegram to receive 1-on-1 operational notifications &amp; escalation passes.
                  </span>
                  <button
                    type="button"
                    onClick={() => setIsLinkModalOpen(true)}
                    className="w-full sm:w-auto px-3.5 py-1.5 rounded-xl bg-[#0088cc] hover:bg-[#0077b5] text-white text-xs font-bold transition flex items-center justify-center gap-1.5 cursor-pointer shadow-2xs"
                  >
                    <MessageSquare className="w-3.5 h-3.5" />
                    <span>Open Connection Setup</span>
                    <ChevronRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>

              {/* Target Chat ID (Optional) */}
              <div className="space-y-1.5">
                <div className="flex items-center justify-between">
                  <label className="font-bold text-slate-700 block text-xs">
                    Facility Operations Chat ID <span className="text-slate-400 font-normal">(Optional)</span>
                  </label>
                  <span className="text-[10px] text-slate-400 font-mono">Operations desk or manager chat</span>
                </div>
                <input
                  type="text"
                  value={chatId}
                  onChange={(e) => setChatId(e.target.value)}
                  placeholder="e.g. 987654321 or -1002245918231 (optional)"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 font-mono text-xs text-slate-900 outline-none focus:border-sky-500 focus:ring-2 focus:ring-sky-100 transition"
                />
                <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-200 text-[11px] text-slate-600 space-y-1">
                  <p className="font-semibold text-slate-700">
                    ℹ️ Driver Alerts Do Not Require This Chat:
                  </p>
                  <p>
                    All driver alerts (booking confirmations, 15m &amp; 5m expiry countdowns, overstay warnings, extensions, and cancellations) are delivered <strong>privately and directly to each individual driver</strong>.
                  </p>
                  <p className="text-slate-500">
                    This operations chat is only used for internal facility escalation and manager broadcasts.
                  </p>
                </div>
              </div>

              {/* Test Status Banner */}
              {testResult && (
                <div
                  className={`p-4 rounded-xl border text-xs flex items-start gap-3 ${
                    testResult.success
                      ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
                      : 'bg-amber-50 border-amber-200 text-amber-900'
                  }`}
                >
                  {testResult.success ? (
                    <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" />
                  ) : (
                    <AlertCircle className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
                  )}
                  <div className="flex-1">
                    <span className="font-black block text-xs">
                      {testResult.success ? 'Dispatch Verified!' : 'Dispatch Notice'}
                    </span>
                    <span className="text-[11px] mt-0.5 block leading-relaxed">
                      {testResult.message}
                    </span>
                  </div>
                </div>
              )}

              {saveSuccessNotice && (
                <div className="p-3 bg-emerald-50 text-emerald-900 border border-emerald-200 rounded-xl text-xs font-bold flex items-center gap-2">
                  <Check className="w-4 h-4 text-emerald-600" />
                  <span>Operations configuration saved successfully!</span>
                </div>
              )}

              {/* Action Buttons */}
              <div className="flex flex-col sm:flex-row items-center justify-between gap-3 pt-2 border-t border-slate-100">
                <button
                  type="button"
                  onClick={handleRunBotTest}
                  disabled={isTesting || !chatId.trim()}
                  className="w-full sm:w-auto px-4 py-2.5 rounded-xl bg-sky-50 hover:bg-sky-100 text-sky-800 font-bold text-xs border border-sky-200 transition flex items-center justify-center gap-2 disabled:opacity-50 cursor-pointer"
                >
                  {isTesting ? (
                    <>
                      <RefreshCw className="w-4 h-4 animate-spin text-sky-600" />
                      <span>Dispatching Test via Proxy...</span>
                    </>
                  ) : (
                    <>
                      <Send className="w-4 h-4 text-sky-600" />
                      <span>Test Backend Notification Dispatch</span>
                    </>
                  )}
                </button>

                <button
                  type="button"
                  onClick={handleSaveBotSettings}
                  className="w-full sm:w-auto px-6 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-black text-xs shadow-sm transition cursor-pointer"
                >
                  Save Bot Configuration
                </button>
              </div>
            </div>

            {/* Quick Sample Alert Triggers Bar */}
            <div className="bg-white rounded-2xl p-5 border border-slate-200/80 shadow-xs space-y-3">
              <div className="flex items-center justify-between border-b border-slate-100 pb-2">
                <div>
                  <h4 className="font-black text-slate-900 text-sm flex items-center gap-1.5">
                    <Zap className="w-4 h-4 text-amber-500" />
                    <span>Trigger Sample Parking Alerts</span>
                  </h4>
                  <p className="text-[11px] text-slate-500">
                    Instantly simulate real operations events and verify notification delivery
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => handleTriggerSampleAlert('confirmation')}
                  className="p-2.5 rounded-xl border border-emerald-200 bg-emerald-50/50 hover:bg-emerald-100/70 text-left transition cursor-pointer text-xs group"
                >
                  <span className="font-bold text-emerald-900 block flex items-center gap-1">
                    <span>🎟️ Booking Confirmed</span>
                  </span>
                  <span className="text-[10px] text-emerald-700">Bay reservation &amp; KHQR receipt</span>
                </button>

                <button
                  type="button"
                  onClick={() => handleTriggerSampleAlert('upcoming_reminder')}
                  className="p-2.5 rounded-xl border border-indigo-200 bg-indigo-50/50 hover:bg-indigo-100/70 text-left transition cursor-pointer text-xs group"
                >
                  <span className="font-bold text-indigo-900 block flex items-center gap-1">
                    <span>⏳ 30-Min Reminder</span>
                  </span>
                  <span className="text-[10px] text-indigo-700">Pre-arrival directions</span>
                </button>

                <button
                  type="button"
                  onClick={() => handleTriggerSampleAlert('expiry_warning')}
                  className="p-2.5 rounded-xl border border-amber-200 bg-amber-50/50 hover:bg-amber-100/70 text-left transition cursor-pointer text-xs group"
                >
                  <span className="font-bold text-amber-900 block flex items-center gap-1">
                    <span>⚠️ 15-Min Expiry</span>
                  </span>
                  <span className="text-[10px] text-amber-700">Extend or return to vehicle</span>
                </button>

                <button
                  type="button"
                  onClick={() => handleTriggerSampleAlert('expired')}
                  className="p-2.5 rounded-xl border border-rose-200 bg-rose-50/50 hover:bg-rose-100/70 text-left transition cursor-pointer text-xs group"
                >
                  <span className="font-bold text-rose-900 block flex items-center gap-1">
                    <span>🔴 Overstay Alert</span>
                  </span>
                  <span className="text-[10px] text-rose-700">ANPR exit barrier checkout</span>
                </button>

                <button
                  type="button"
                  onClick={() => handleTriggerSampleAlert('cancellation')}
                  className="p-2.5 rounded-xl border border-slate-200 bg-slate-50 hover:bg-slate-100 text-left transition cursor-pointer text-xs group"
                >
                  <span className="font-bold text-slate-800 block flex items-center gap-1">
                    <span>❌ Cancellation</span>
                  </span>
                  <span className="text-[10px] text-slate-600">60% refund receipt</span>
                </button>

                <button
                  type="button"
                  onClick={handleRunBotTest}
                  className="p-2.5 rounded-xl border border-sky-200 bg-sky-50/50 hover:bg-sky-100/70 text-left transition cursor-pointer text-xs group"
                >
                  <span className="font-bold text-sky-900 block flex items-center gap-1">
                    <span>📢 Channel Handshake</span>
                  </span>
                  <span className="text-[10px] text-sky-700">Test operations group alert</span>
                </button>
              </div>
            </div>

            {/* Interactive Telegram Bot Command Simulator */}
            <div className="bg-white rounded-2xl p-5 border border-slate-200/80 shadow-xs space-y-3">
              <div className="flex items-center justify-between border-b border-slate-100 pb-2">
                <div>
                  <h4 className="font-black text-slate-900 text-sm flex items-center gap-1.5">
                    <Terminal className="w-4 h-4 text-sky-600" />
                    <span>Telegram Bot Command Simulator</span>
                  </h4>
                  <p className="text-[11px] text-slate-500">
                    Test how the bot replies to driver commands directly in the browser
                  </p>
                </div>
              </div>

              {/* Command quick chips */}
              <div className="flex flex-wrap gap-1.5">
                {['/start', '/find', '/bookings', '/status', '/myid', '/extend', '/help'].map((cmd) => (
                  <button
                    key={cmd}
                    type="button"
                    onClick={() => handleRunBotCommand(cmd)}
                    className="px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-sky-50 hover:text-sky-700 text-slate-700 font-mono text-[11px] font-bold transition cursor-pointer"
                  >
                    {cmd}
                  </button>
                ))}
              </div>

              {/* Input + Run */}
              <div className="flex gap-2">
                <input
                  type="text"
                  value={simulatorCommand}
                  onChange={(e) => setSimulatorCommand(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      handleRunBotCommand();
                    }
                  }}
                  placeholder="Type a command (e.g. /find or /bookings)..."
                  className="flex-1 px-3 py-2 rounded-xl border border-slate-300 font-mono text-xs text-slate-900 outline-none focus:border-sky-500 transition"
                />
                <button
                  type="button"
                  onClick={() => handleRunBotCommand()}
                  disabled={isSimulatingCommand}
                  className="px-4 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-bold text-xs flex items-center gap-1.5 transition cursor-pointer disabled:opacity-50"
                >
                  {isSimulatingCommand ? (
                    <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <Send className="w-3.5 h-3.5" />
                  )}
                  <span>Send</span>
                </button>
              </div>

              {/* Simulator Output Bubble */}
              {simulatorReply && (
                <div className="p-3.5 bg-slate-900 text-slate-100 rounded-xl text-xs font-mono space-y-2 border border-slate-800">
                  <div className="flex items-center justify-between text-[10px] text-slate-400 border-b border-slate-800 pb-1.5">
                    <span className="flex items-center gap-1 text-sky-400">
                      <Bot className="w-3.5 h-3.5" />
                      <span>{telegramSettings.verifiedBotName || 'ParkEase Bot'} Reply</span>
                    </span>
                    <span>HTML Rendered</span>
                  </div>
                  <div
                    className="text-[11px] leading-relaxed whitespace-pre-line text-slate-200"
                    dangerouslySetInnerHTML={{ __html: simulatorReply }}
                  />
                </div>
              )}
            </div>

            {/* Automation Event Rules */}
            <div className="bg-white rounded-2xl p-5 border border-slate-200/80 shadow-xs space-y-4">
              <div className="border-b border-slate-100 pb-3">
                <h4 className="font-black text-slate-900 text-sm">Automated Facility Telegram Triggers</h4>
                <p className="text-xs text-slate-500 mt-0.5">
                  Select which operations events will automatically dispatch Telegram messages
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                {[
                  { key: 'bookingCreated', label: '🎟️ Booking Confirmed', desc: 'Space reserved & KHQR payment receipt' },
                  { key: 'upcomingReminder', label: '⏳ 30-Min Pre-Arrival Reminder', desc: 'Driver approach and bay directions' },
                  { key: 'expiryWarning', label: '⚠️ 15-Min Expiry Warning', desc: 'Prevent overstay penalty notice' },
                  { key: 'expiredAlert', label: '🔴 Overstay & Expired Alert', desc: 'Alert attendants for barrier exit checks' },
                  { key: 'highOccupancy', label: '📊 High Occupancy Alert (>90%)', desc: 'Alert ops team when facility is near capacity' },
                  { key: 'cancellation', label: '❌ Reservation Cancellation', desc: 'Space released to live availability pool' },
                  { key: 'premierVipArrival', label: '👑 Premier VIP Driver Entry', desc: 'Fast-pass entry notification at ANPR camera' }
                ].map((item) => (
                  <label
                    key={item.key}
                    className="p-3 rounded-xl border border-slate-200 hover:border-slate-300 flex items-start gap-3 bg-slate-50/50 cursor-pointer"
                  >
                    <input
                      type="checkbox"
                      checked={(autoTriggers as any)[item.key]}
                      onChange={(e) => setAutoTriggers({ ...autoTriggers, [item.key]: e.target.checked })}
                      className="mt-0.5 rounded text-sky-600 focus:ring-sky-500 cursor-pointer"
                    />
                    <div>
                      <span className="font-bold text-slate-900 block text-xs">{item.label}</span>
                      <span className="text-[11px] text-slate-500 leading-tight block">{item.desc}</span>
                    </div>
                  </label>
                ))}
              </div>
            </div>
          </div>

          {/* Right Col: Setup Instructions & Live Status */}
          <div className="space-y-5">
            {/* Live Bot Card */}
            <div className="bg-gradient-to-br from-[#0088cc] to-sky-700 rounded-2xl p-5 text-white shadow-md space-y-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="w-11 h-11 rounded-xl bg-white/20 backdrop-blur-md flex items-center justify-center">
                    <MessageSquare className="w-6 h-6 text-white" />
                  </div>
                  <div>
                    <h4 className="font-black text-sm text-white">
                      {telegramSettings.verifiedBotName || 'ParkEase Facility Bot'}
                    </h4>
                    <p className="text-[11px] text-sky-100 font-mono">
                      {telegramSettings.verifiedUsername ? `@${telegramSettings.verifiedUsername}` : '@ParkEaseKHbot'}
                    </p>
                  </div>
                </div>

                {telegramSettings.verifiedUsername && (
                  <a
                    href={`https://t.me/${telegramSettings.verifiedUsername}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="px-2.5 py-1 rounded-lg bg-white/20 hover:bg-white/30 text-white text-[11px] font-bold flex items-center gap-1 transition"
                  >
                    <span>Open</span>
                    <ExternalLink className="w-3 h-3" />
                  </a>
                )}
              </div>

              <div className="p-3 rounded-xl bg-white/10 backdrop-blur-xs space-y-2 text-xs">
                <div className="flex justify-between items-center text-[11px]">
                  <span className="text-sky-100">Status:</span>
                  <span className="font-bold text-white flex items-center gap-1.5">
                    <span className={`w-2 h-2 rounded-full ${telegramSettings.isServerConfigured ? 'bg-emerald-400' : 'bg-amber-300'}`}></span>
                    {telegramSettings.isServerConfigured ? 'Live Telegram API' : 'Sandbox Simulation'}
                  </span>
                </div>
                <div className="flex justify-between items-center text-[11px]">
                  <span className="text-sky-100">Target Chat:</span>
                  <span className="font-mono text-white text-[10px] truncate max-w-[140px]">
                    {telegramSettings.chatId || 'Not set'}
                  </span>
                </div>
                <div className="flex justify-between items-center text-[11px]">
                  <span className="text-sky-100">Formatting:</span>
                  <span className="text-white font-medium">HTML &amp; Emojis</span>
                </div>
              </div>

              <p className="text-[11px] text-sky-100/90 leading-relaxed">
                Connects through secure server proxy. All alerts include Google Maps GPS coordinates, bay numbers, and vehicle plates.
              </p>
            </div>

            {/* Step-by-Step BotFather Guide */}
            <div className="bg-white rounded-2xl p-5 border border-slate-200/80 shadow-xs space-y-3">
              <h4 className="font-black text-slate-900 text-xs uppercase tracking-wider flex items-center gap-2">
                <ShieldCheck className="w-4 h-4 text-sky-600" />
                <span>How to Create a Custom Bot (2 min)</span>
              </h4>

              <ol className="list-decimal pl-4 space-y-2 text-xs text-slate-600 leading-relaxed">
                <li>
                  Open Telegram and search for <strong>@BotFather</strong>.
                </li>
                <li>
                  Send <code>/newbot</code>, give your parking facility a name (e.g. <em>AEON Mall Smart Parking</em>) and choose a username ending in <code>_bot</code>.
                </li>
                <li>
                  Copy the generated <strong>HTTP API Token</strong> and paste it in the <strong>Telegram Bot Token</strong> field above.
                </li>
                <li>
                  Create an operations group with your security &amp; attendants, add the bot as admin, and invite <strong>@userinfobot</strong> to get the numerical Chat ID.
                </li>
              </ol>
            </div>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* SUB-TAB 2: INSTANT BROADCAST TOOL */}
      {/* ========================================================================= */}
      {subTab === 'broadcast' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Left 2 Cols: Form */}
          <div className="lg:col-span-2 space-y-5">
            <form onSubmit={handleDispatchBroadcast} className="bg-white rounded-2xl p-5 border border-slate-200/80 shadow-xs space-y-5">
              <div>
                <h3 className="text-base font-black text-slate-900">Broadcast Alert Dispatcher</h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  Publish immediate facility notices to the Telegram operations channel and drivers in-app feed
                </p>
              </div>

              {/* Template Chips */}
              <div className="space-y-1.5">
                <label className="text-xs font-bold text-slate-700 block">Quick Facility Templates</label>
                <div className="flex flex-wrap gap-2">
                  {[
                    { id: 'announcement', label: '📢 General City Notice' },
                    { id: 'occupancy', label: '🅿️ 90%+ High Occupancy' },
                    { id: 'maintenance', label: '🚧 Bay Maintenance Closure' },
                    { id: 'hardware', label: '🚨 Gate Hardware Notice' },
                    { id: 'vip', label: '👑 Premier VIP Reserved' }
                  ].map((tpl) => (
                    <button
                      key={tpl.id}
                      type="button"
                      onClick={() => handleApplyTemplate(tpl.id as any)}
                      className={`px-3 py-1.5 rounded-xl text-xs font-bold transition cursor-pointer border ${
                        broadcastCategory === tpl.id
                          ? 'bg-sky-600 text-white border-sky-600 shadow-xs'
                          : 'bg-slate-50 text-slate-700 hover:bg-slate-100 border-slate-200'
                      }`}
                    >
                      {tpl.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Channel Selector */}
              <div className="space-y-1.5">
                <label className="text-xs font-bold text-slate-700 block">Dispatch Channel</label>
                <div className="grid grid-cols-3 gap-2">
                  {[
                    { id: 'both', label: 'Telegram & In-App' },
                    { id: 'telegram', label: 'Telegram Only' },
                    { id: 'in_app', label: 'In-App Only' }
                  ].map((ch) => (
                    <button
                      key={ch.id}
                      type="button"
                      onClick={() => setBroadcastChannel(ch.id as any)}
                      className={`p-2.5 rounded-xl text-xs font-bold border text-center transition cursor-pointer ${
                        broadcastChannel === ch.id
                          ? 'bg-sky-50 text-sky-800 border-sky-300 ring-1 ring-sky-300'
                          : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
                      }`}
                    >
                      {ch.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Title Input */}
              <div className="space-y-1.5">
                <label className="text-xs font-bold text-slate-700 block">
                  Broadcast Alert Title <span className="text-rose-500">*</span>
                </label>
                <input
                  type="text"
                  required
                  value={broadcastTitle}
                  onChange={(e) => setBroadcastTitle(e.target.value)}
                  placeholder="e.g. 🅿️ High Occupancy Alert: AEON Mall Lot Filled"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-xs text-slate-900 outline-none focus:border-sky-500 focus:ring-2 focus:ring-sky-100 transition font-medium"
                />
              </div>

              {/* Message Body */}
              <div className="space-y-1.5">
                <label className="text-xs font-bold text-slate-700 block">
                  Detailed Notification Message <span className="text-rose-500">*</span>
                </label>
                <textarea
                  rows={4}
                  required
                  value={broadcastMessage}
                  onChange={(e) => setBroadcastMessage(e.target.value)}
                  placeholder="Type the message body that will be delivered to Telegram and the user feed..."
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-xs text-slate-900 outline-none focus:border-sky-500 focus:ring-2 focus:ring-sky-100 transition leading-relaxed"
                />
              </div>

              {broadcastErrorNotice && (
                <div className="p-3 bg-rose-50 text-rose-900 border border-rose-200 rounded-xl text-xs font-bold flex items-center gap-2 animate-in fade-in">
                  <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0" />
                  <span>{broadcastErrorNotice}</span>
                </div>
              )}

              {broadcastSuccessNotice && (
                <div className="p-3 bg-emerald-50 text-emerald-900 border border-emerald-200 rounded-xl text-xs font-bold flex items-center gap-2 animate-in fade-in">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                  <span>Broadcast alert dispatched successfully across selected channels!</span>
                </div>
              )}

              {/* Submit Button */}
              <div className="flex items-center justify-end gap-3 pt-2 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => {
                    setBroadcastTitle('');
                    setBroadcastMessage('');
                  }}
                  className="px-4 py-2 text-xs font-bold text-slate-500 hover:text-slate-800 cursor-pointer"
                >
                  Clear Form
                </button>

                <button
                  type="submit"
                  disabled={isSendingBroadcast || !broadcastTitle.trim() || !broadcastMessage.trim()}
                  className="px-6 py-2.5 rounded-xl bg-sky-600 hover:bg-sky-700 text-white font-black text-xs shadow-sm transition flex items-center gap-2 disabled:opacity-50 cursor-pointer"
                >
                  {isSendingBroadcast ? (
                    <>
                      <RefreshCw className="w-4 h-4 animate-spin" />
                      <span>Dispatching Broadcast...</span>
                    </>
                  ) : (
                    <>
                      <Send className="w-4 h-4" />
                      <span>Dispatch Broadcast Alert</span>
                    </>
                  )}
                </button>
              </div>
            </form>
          </div>

          {/* Right Col: Live Preview */}
          <div className="space-y-4">
            <div className="bg-slate-900 rounded-2xl p-4 text-white shadow-md space-y-3">
              <div className="flex items-center justify-between border-b border-slate-800 pb-2">
                <div className="flex items-center gap-2">
                  <div className="w-2.5 h-2.5 rounded-full bg-emerald-400"></div>
                  <span className="text-xs font-bold text-slate-300">Live Telegram Preview</span>
                </div>
                <span className="text-[10px] text-slate-500 font-mono">HTML Render</span>
              </div>

              <div className="bg-slate-800/80 rounded-xl p-3.5 border border-slate-700 text-xs space-y-2">
                <div className="flex items-center gap-1.5 text-sky-400 font-bold text-[11px]">
                  <span>🔔 PARKIR ALERT</span>
                </div>
                <div className="font-black text-white text-xs">
                  {broadcastTitle || 'Title will appear here...'}
                </div>
                <p className="text-[11px] text-slate-300 leading-relaxed">
                  {broadcastMessage || 'Message body preview will render here with full emoji support and instant Telegram styling...'}
                </p>
                <div className="pt-2 text-[10px] text-slate-500 border-t border-slate-700 flex justify-between">
                  <span>SmartPark Bot</span>
                  <span>{new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
                </div>
              </div>

              <p className="text-[11px] text-slate-400">
                Delivered instantly to Telegram chat <code>{telegramSettings.chatId || 'ops-channel'}</code> and saved to driver notification feeds.
              </p>
            </div>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* SUB-TAB 3: AUDIT LOG & ALERT HISTORY */}
      {/* ========================================================================= */}
      {subTab === 'audit_log' && (
        <div className="bg-white rounded-2xl border border-slate-200/80 shadow-xs overflow-hidden">
          {/* Header Controls */}
          <div className="p-4 sm:p-5 border-b border-slate-200/80 flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div>
              <h3 className="font-black text-base text-slate-900">Notifications & Alert History</h3>
              <p className="text-xs text-slate-500 mt-0.5">
                Complete audit trail of all messages sent to drivers and facility operations
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {notifications.length > 0 && (
                <>
                  <button
                    onClick={markAllNotificationsAsRead}
                    className="px-3 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold transition cursor-pointer flex items-center gap-1.5"
                  >
                    <CheckCheck className="w-3.5 h-3.5 text-emerald-600" />
                    <span>Mark All Read</span>
                  </button>
                  <button
                    onClick={clearAllNotifications}
                    className="px-3 py-1.5 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-700 text-xs font-bold transition cursor-pointer flex items-center gap-1.5"
                  >
                    <Trash2 className="w-3.5 h-3.5 text-rose-600" />
                    <span>Clear Log</span>
                  </button>
                </>
              )}
            </div>
          </div>

          {/* Filter Bar */}
          <div className="p-3 bg-slate-50 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3 text-xs">
            {/* Search Input */}
            <input
              type="text"
              value={searchLog}
              onChange={(e) => setSearchLog(e.target.value)}
              placeholder="Filter by keyword, bay number, booking ID..."
              className="px-3 py-1.5 rounded-xl border border-slate-300 text-xs bg-white text-slate-900 outline-none w-64"
            />

            {/* Type Filter */}
            <div className="flex items-center gap-2">
              <span className="text-[11px] font-bold text-slate-500">Type:</span>
              <select
                value={logFilterType}
                onChange={(e) => setLogFilterType(e.target.value)}
                className="px-2.5 py-1.5 rounded-xl border border-slate-300 bg-white text-xs text-slate-800 outline-none cursor-pointer"
              >
                <option value="all">All Alert Types ({notifications.length})</option>
                <option value="confirmation">Confirmations</option>
                <option value="expiry_warning">Expiry Warnings</option>
                <option value="upcoming_reminder">Upcoming Reminders</option>
                <option value="expired">Expired Overstays</option>
                <option value="cancellation">Cancellations</option>
                <option value="system">System Broadcasts</option>
              </select>

              <span className="text-[11px] font-bold text-slate-500 ml-2">Channel:</span>
              <select
                value={logFilterChannel}
                onChange={(e) => setLogFilterChannel(e.target.value)}
                className="px-2.5 py-1.5 rounded-xl border border-slate-300 bg-white text-xs text-slate-800 outline-none cursor-pointer"
              >
                <option value="all">All Channels</option>
                <option value="telegram">Telegram Dispatched</option>
                <option value="in_app">In-App Only</option>
              </select>
            </div>
          </div>

          {/* List of Notifications */}
          {filteredLogs.length === 0 ? (
            <div className="p-12 text-center space-y-2">
              <Bell className="w-10 h-10 text-slate-300 mx-auto" />
              <h4 className="font-bold text-sm text-slate-700">No matching notifications</h4>
              <p className="text-xs text-slate-400">Try adjusting your search keywords or filter settings.</p>
            </div>
          ) : (
            <div className="divide-y divide-slate-100">
              {filteredLogs.map((item) => (
                <div
                  key={item.id}
                  onClick={() => markNotificationAsRead(item.id)}
                  className={`p-4 flex items-start justify-between gap-4 hover:bg-slate-50/80 transition cursor-pointer ${
                    !item.read ? 'bg-sky-50/30' : ''
                  }`}
                >
                  <div className="flex items-start gap-3 min-w-0">
                    <div className="mt-0.5 p-2 rounded-xl bg-slate-100 shrink-0">
                      {getIconForType(item.type)}
                    </div>
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <h4 className="text-xs font-black text-slate-900 truncate">
                          {item.title}
                        </h4>
                        {!item.read && (
                          <span className="w-2 h-2 rounded-full bg-sky-500 shrink-0" />
                        )}
                      </div>
                      <p className="text-xs text-slate-600 mt-1 leading-relaxed">
                        {item.message}
                      </p>
                      <div className="flex items-center gap-2 mt-2">
                        <span className="text-[10px] font-bold px-2 py-0.5 rounded-md bg-slate-100 text-slate-700 border border-slate-200">
                          {item.type.replace('_', ' ').toUpperCase()}
                        </span>
                        {item.channel === 'both' ? (
                          <span className="text-[10px] font-bold px-2 py-0.5 rounded-md bg-sky-50 text-sky-700 border border-sky-200 flex items-center gap-1">
                            <MessageSquare className="w-3 h-3" />
                            <span>Telegram & App</span>
                          </span>
                        ) : item.channel === 'telegram' ? (
                          <span className="text-[10px] font-bold px-2 py-0.5 rounded-md bg-sky-50 text-sky-700 border border-sky-200 flex items-center gap-1">
                            <MessageSquare className="w-3 h-3" />
                            <span>Telegram</span>
                          </span>
                        ) : (
                          <span className="text-[10px] font-bold px-2 py-0.5 rounded-md bg-slate-100 text-slate-600">
                            In-App Only
                          </span>
                        )}
                        {item.bookingId && (
                          <span className="text-[10px] font-mono text-slate-400">
                            Ref: {item.bookingId}
                          </span>
                        )}
                      </div>
                    </div>
                  </div>

                  <span className="text-[11px] text-slate-400 font-medium whitespace-nowrap shrink-0">
                    {new Date(item.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Operator Connection Modal */}
      <TelegramLinkModal
        isOpen={isLinkModalOpen}
        onClose={() => setIsLinkModalOpen(false)}
        userRole="operator"
        onSuccess={(linkedId) => {
          setChatId(linkedId);
          updateTelegramSettings({ chatId: linkedId, enabled: true });
        }}
      />
    </div>
  );
};
