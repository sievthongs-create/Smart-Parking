import React, { useState, useEffect } from 'react';
import {
  X,
  Send,
  CheckCircle2,
  Copy,
  Check,
  RefreshCw,
  ExternalLink,
  ShieldCheck,
  Smartphone,
  MessageSquare,
  Unlink,
  Terminal,
} from 'lucide-react';
import { telegramService, TelegramStatusResponse, TelegramBinding, LinkCodeResponse } from '../services/telegramService';

interface TelegramConnectModalProps {
  isOpen: boolean;
  onClose: () => void;
  onBindingChanged: (binding: TelegramBinding | null) => void;
}

export const TelegramConnectModal: React.FC<TelegramConnectModalProps> = ({
  isOpen,
  onClose,
  onBindingChanged,
}) => {
  const [activeTab, setActiveTab] = useState<'quick' | 'direct' | 'commands'>('quick');
  const [botStatus, setBotStatus] = useState<TelegramStatusResponse | null>(null);
  const [binding, setBinding] = useState<TelegramBinding | null>(null);
  const [linkCodeData, setLinkCodeData] = useState<LinkCodeResponse | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [copiedCode, setCopiedCode] = useState(false);
  const [testStatus, setTestStatus] = useState<string | null>(null);

  // Direct form
  const [inputChatId, setInputChatId] = useState('');
  const [inputUsername, setInputUsername] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [feedbackMsg, setFeedbackMsg] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  // Command simulator
  const [simCommand, setSimCommand] = useState('/status');
  const [simReply, setSimReply] = useState<string | null>(null);

  // Notification toggles
  const [notifyOnFocus, setNotifyOnFocus] = useState(true);
  const [notifyOnNotes, setNotifyOnNotes] = useState(true);

  useEffect(() => {
    if (!isOpen) return;
    loadData();
  }, [isOpen]);

  const loadData = async () => {
    setIsLoading(true);
    setFeedbackMsg(null);
    try {
      const [status, bindRes, codeRes] = await Promise.all([
        telegramService.getStatus(),
        telegramService.getBinding(),
        telegramService.generateLinkCode(),
      ]);
      setBotStatus(status);
      setBinding(bindRes.binding);
      setLinkCodeData(codeRes);
    } finally {
      setIsLoading(false);
    }
  };

  const handleCopyCode = () => {
    if (!linkCodeData?.code) return;
    navigator.clipboard.writeText(linkCodeData.code);
    setCopiedCode(true);
    setTimeout(() => setCopiedCode(false), 2000);
  };

  const handleDirectBind = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!inputChatId.trim()) return;

    setIsSubmitting(true);
    setFeedbackMsg(null);
    try {
      const res = await telegramService.directBind(inputChatId.trim(), inputUsername.trim() || undefined);
      if (res.success && res.binding) {
        setBinding(res.binding);
        onBindingChanged(res.binding);
        setFeedbackMsg({ type: 'success', text: 'Telegram account successfully connected!' });
      } else {
        setFeedbackMsg({ type: 'error', text: res.message || 'Failed to bind Telegram account.' });
      }
    } catch {
      setFeedbackMsg({ type: 'error', text: 'Network error connecting to Telegram.' });
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleUnlink = async () => {
    setIsLoading(true);
    try {
      await telegramService.unlink();
      setBinding(null);
      onBindingChanged(null);
      setFeedbackMsg({ type: 'success', text: 'Telegram account unlinked.' });
      // Refresh code
      const newCode = await telegramService.generateLinkCode();
      setLinkCodeData(newCode);
    } finally {
      setIsLoading(false);
    }
  };

  const handleSendTestPing = async () => {
    setTestStatus('Dispatching...');
    const res = await telegramService.sendTestNotification();
    if (res.success) {
      setTestStatus(res.simulated ? 'Delivered (Sandbox)' : 'Delivered to Telegram!');
    } else {
      setTestStatus(res.error || 'Failed to deliver');
    }
    setTimeout(() => setTestStatus(null), 4000);
  };

  const handleSimulateCommand = async () => {
    const res = await telegramService.simulateCommand(simCommand, binding?.chatId);
    setSimReply(res.replyText);
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-md">
      <div className="relative w-full max-w-2xl bg-slate-900 border border-slate-800 rounded-2xl shadow-2xl overflow-hidden flex flex-col max-h-[90vh]">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-800 bg-slate-950/50">
          <div className="flex items-center gap-3">
            <div className="p-2 rounded-xl bg-sky-500/10 text-sky-400 border border-sky-500/20">
              <Send className="w-5 h-5 -rotate-12" />
            </div>
            <div>
              <h3 className="text-base font-semibold text-slate-100">Telegram Bot Integration</h3>
              <p className="text-xs text-slate-400">
                Receive booking confirmations, 15m/5m expiry warnings, and KHQR receipts on Telegram
              </p>
            </div>
          </div>

          <button
            onClick={onClose}
            className="p-1.5 text-slate-400 hover:text-slate-200 hover:bg-slate-800 rounded-lg transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Bot Status Banner */}
        <div className="px-6 py-2.5 bg-slate-950/70 border-b border-slate-800/80 flex items-center justify-between text-xs">
          <div className="flex items-center gap-2">
            <span className="w-2 h-2 rounded-full bg-emerald-400" />
            <span className="text-slate-300 font-medium">
              Bot: {botStatus?.botName || 'ParkEase KH'} (@{botStatus?.username || 'ParkEaseKHbot'})
            </span>
          </div>
          <span className="text-slate-500 font-mono tabular-nums">
            {botStatus?.mode === 'LIVE_API' ? 'Live Telegram API' : 'Sandbox Ready'}
          </span>
        </div>

        {/* Body content */}
        <div className="p-6 overflow-y-auto space-y-6 flex-1">
          {/* Active Connection Card if already connected */}
          {binding ? (
            <div className="p-5 bg-slate-950/80 border border-emerald-500/30 rounded-xl space-y-4">
              <div className="flex items-start justify-between">
                <div className="flex items-center gap-3">
                  <div className="p-2.5 rounded-full bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
                    <CheckCircle2 className="w-5 h-5" />
                  </div>
                  <div>
                    <div className="text-xs text-emerald-400 font-semibold uppercase tracking-wider">
                      Connected Account
                    </div>
                    <div className="text-sm font-semibold text-slate-100 mt-0.5">
                      Chat ID: <span className="font-mono tabular-nums">{binding.chatId}</span>
                      {binding.username && <span className="text-slate-400 font-normal"> (@{binding.username})</span>}
                    </div>
                    <div className="text-[11px] text-slate-500 mt-0.5">
                      Paired on {new Date(binding.linkedAt).toLocaleDateString()}
                    </div>
                  </div>
                </div>

                <button
                  onClick={handleUnlink}
                  disabled={isLoading}
                  className="px-3 py-1.5 text-xs text-rose-400 hover:text-rose-300 hover:bg-rose-950/30 border border-rose-900/40 rounded-lg transition-colors flex items-center gap-1.5 cursor-pointer"
                >
                  <Unlink className="w-3.5 h-3.5" />
                  <span>Disconnect</span>
                </button>
              </div>

              {/* Notification Toggles */}
              <div className="pt-3 border-t border-slate-800/80 space-y-2">
                <div className="text-xs font-medium text-slate-300">Automated Parking Alerts:</div>
                <label className="flex items-center gap-2.5 text-xs text-slate-400 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={notifyOnFocus}
                    onChange={(e) => setNotifyOnFocus(e.target.checked)}
                    className="rounded bg-slate-800 border-slate-700 text-emerald-500 focus:ring-0"
                  />
                  <span>Dispatch alerts when parking sessions are booked, extended, or expiring soon</span>
                </label>
                <label className="flex items-center gap-2.5 text-xs text-slate-400 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={notifyOnNotes}
                    onChange={(e) => setNotifyOnNotes(e.target.checked)}
                    className="rounded bg-slate-800 border-slate-700 text-emerald-500 focus:ring-0"
                  />
                  <span>Send instant KHQR payment receipts and overstay protection notices</span>
                </label>
              </div>

              {/* Actions */}
              <div className="flex items-center gap-3 pt-2">
                <button
                  onClick={handleSendTestPing}
                  className="px-4 py-2 text-xs font-semibold text-slate-950 bg-emerald-400 hover:bg-emerald-300 rounded-lg transition-colors flex items-center gap-1.5 cursor-pointer"
                >
                  <Send className="w-3.5 h-3.5" />
                  <span>Send Test Telegram Ping</span>
                </button>
                {testStatus && (
                  <span className="text-xs font-medium text-emerald-400">{testStatus}</span>
                )}
              </div>
            </div>
          ) : (
            /* Not Connected: Show Pairing Tabs */
            <div className="space-y-6">
              {/* Tabs */}
              <div className="flex items-center gap-1 p-1 bg-slate-950 border border-slate-800 rounded-lg">
                <button
                  onClick={() => setActiveTab('quick')}
                  className={`flex-1 py-1.5 text-xs font-medium rounded-md transition-colors cursor-pointer flex items-center justify-center gap-1.5 ${
                    activeTab === 'quick'
                      ? 'bg-slate-800 text-slate-100 shadow-sm'
                      : 'text-slate-400 hover:text-slate-200'
                  }`}
                >
                  <ExternalLink className="w-3.5 h-3.5" />
                  <span>1. Deep Link / Bot Code</span>
                </button>
                <button
                  onClick={() => setActiveTab('direct')}
                  className={`flex-1 py-1.5 text-xs font-medium rounded-md transition-colors cursor-pointer flex items-center justify-center gap-1.5 ${
                    activeTab === 'direct'
                      ? 'bg-slate-800 text-slate-100 shadow-sm'
                      : 'text-slate-400 hover:text-slate-200'
                  }`}
                >
                  <Smartphone className="w-3.5 h-3.5" />
                  <span>2. Manual Chat ID</span>
                </button>
                <button
                  onClick={() => setActiveTab('commands')}
                  className={`flex-1 py-1.5 text-xs font-medium rounded-md transition-colors cursor-pointer flex items-center justify-center gap-1.5 ${
                    activeTab === 'commands'
                      ? 'bg-slate-800 text-slate-100 shadow-sm'
                      : 'text-slate-400 hover:text-slate-200'
                  }`}
                >
                  <Terminal className="w-3.5 h-3.5" />
                  <span>Bot Simulator</span>
                </button>
              </div>

              {/* Tab 1: Deep Link & 6-digit Code */}
              {activeTab === 'quick' && (
                <div className="p-5 bg-slate-950/60 border border-slate-800 rounded-xl space-y-5">
                  <div>
                    <h4 className="text-sm font-semibold text-slate-200">Connect via Telegram Bot</h4>
                    <p className="text-xs text-slate-400 mt-0.5">
                      Open our bot in Telegram or send your unique 6-digit verification code.
                    </p>
                  </div>

                  {/* 6-Digit Code Box */}
                  <div className="flex items-center justify-between p-4 bg-slate-900 border border-slate-800 rounded-xl">
                    <div>
                      <span className="text-[11px] text-slate-500 uppercase tracking-wider block">
                        Your Verification Code
                      </span>
                      <span className="text-3xl font-mono font-bold tracking-widest text-emerald-400 tabular-nums">
                        {linkCodeData?.code || '------'}
                      </span>
                    </div>

                    <button
                      onClick={handleCopyCode}
                      className="px-3.5 py-2 text-xs font-medium text-slate-200 hover:text-white bg-slate-800 hover:bg-slate-700 rounded-lg transition-colors flex items-center gap-1.5 cursor-pointer"
                    >
                      {copiedCode ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                      <span>{copiedCode ? 'Copied' : 'Copy Code'}</span>
                    </button>
                  </div>

                  {/* Instructions */}
                  <div className="space-y-2.5 text-xs text-slate-300">
                    <div className="flex items-start gap-2.5">
                      <span className="w-5 h-5 rounded-full bg-slate-800 text-slate-400 flex items-center justify-center font-mono text-[11px] shrink-0">
                        1
                      </span>
                      <span>
                        Click the button below to open the bot on Telegram desktop or mobile app.
                      </span>
                    </div>
                    <div className="flex items-start gap-2.5">
                      <span className="w-5 h-5 rounded-full bg-slate-800 text-slate-400 flex items-center justify-center font-mono text-[11px] shrink-0">
                        2
                      </span>
                      <span>
                        Tap <b>Start</b> or send <code>/link {linkCodeData?.code}</code> in the chat.
                      </span>
                    </div>
                    <div className="flex items-start gap-2.5">
                      <span className="w-5 h-5 rounded-full bg-slate-800 text-slate-400 flex items-center justify-center font-mono text-[11px] shrink-0">
                        3
                      </span>
                      <span>
                        Your account is automatically paired to receive notifications!
                      </span>
                    </div>
                  </div>

                  {/* Action Buttons */}
                  <div className="flex flex-wrap items-center gap-3 pt-2">
                    {linkCodeData?.deepLink && (
                      <a
                        href={linkCodeData.deepLink}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="px-5 py-2.5 text-xs font-semibold text-slate-950 bg-sky-400 hover:bg-sky-300 rounded-lg transition-colors flex items-center gap-2 cursor-pointer shadow-sm"
                      >
                        <ExternalLink className="w-3.5 h-3.5" />
                        <span>Open in Telegram (@{linkCodeData.botUsername || 'ParkEaseKHbot'})</span>
                      </a>
                    )}

                    <button
                      onClick={loadData}
                      disabled={isLoading}
                      className="px-4 py-2.5 text-xs font-medium text-slate-300 hover:text-white bg-slate-800 hover:bg-slate-700 rounded-lg transition-colors flex items-center gap-1.5 cursor-pointer"
                    >
                      <RefreshCw className={`w-3.5 h-3.5 ${isLoading ? 'animate-spin' : ''}`} />
                      <span>Check Connection</span>
                    </button>
                  </div>
                </div>
              )}

              {/* Tab 2: Manual Chat ID */}
              {activeTab === 'direct' && (
                <form
                  onSubmit={handleDirectBind}
                  className="p-5 bg-slate-950/60 border border-slate-800 rounded-xl space-y-4"
                >
                  <div>
                    <h4 className="text-sm font-semibold text-slate-200">Connect via Numerical Chat ID</h4>
                    <p className="text-xs text-slate-400 mt-0.5">
                      Enter your personal or group Telegram Chat ID to pair alerts immediately.
                    </p>
                  </div>

                  <div>
                    <label className="block text-xs text-slate-300 mb-1">
                      Telegram Chat ID <span className="text-rose-400">*</span>
                    </label>
                    <input
                      type="text"
                      required
                      placeholder="e.g. 987654321 or -1002245918231"
                      value={inputChatId}
                      onChange={(e) => setInputChatId(e.target.value)}
                      className="w-full px-3.5 py-2 bg-slate-900 border border-slate-800 rounded-lg text-xs text-slate-200 placeholder-slate-500 font-mono focus:outline-none focus:border-emerald-500"
                    />
                    <p className="text-[11px] text-slate-500 mt-1">
                      💡 Don't know your Chat ID? In Telegram, message <code>@userinfobot</code> or <code>@myidbot</code> to see your ID.
                    </p>
                  </div>

                  <div>
                    <label className="block text-xs text-slate-300 mb-1">
                      Telegram Username (Optional)
                    </label>
                    <input
                      type="text"
                      placeholder="e.g. johndoe"
                      value={inputUsername}
                      onChange={(e) => setInputUsername(e.target.value)}
                      className="w-full px-3.5 py-2 bg-slate-900 border border-slate-800 rounded-lg text-xs text-slate-200 placeholder-slate-500 focus:outline-none focus:border-emerald-500"
                    />
                  </div>

                  {feedbackMsg && (
                    <div
                      className={`p-3 rounded-lg text-xs ${
                        feedbackMsg.type === 'success'
                          ? 'bg-emerald-950/50 border border-emerald-800 text-emerald-300'
                          : 'bg-rose-950/50 border border-rose-800 text-rose-300'
                      }`}
                    >
                      {feedbackMsg.text}
                    </div>
                  )}

                  <div className="flex items-center justify-end gap-2 pt-2">
                    <button
                      type="button"
                      onClick={() => setInputChatId('987654321')}
                      className="px-3 py-1.5 text-xs text-slate-400 hover:text-slate-200 cursor-pointer"
                    >
                      Use Demo ID
                    </button>
                    <button
                      type="submit"
                      disabled={isSubmitting}
                      className="px-5 py-2 text-xs font-semibold text-slate-950 bg-emerald-400 hover:bg-emerald-300 rounded-lg transition-colors cursor-pointer flex items-center gap-1.5"
                    >
                      <Check className="w-3.5 h-3.5" />
                      <span>{isSubmitting ? 'Connecting...' : 'Connect Telegram'}</span>
                    </button>
                  </div>
                </form>
              )}

              {/* Tab 3: Bot Command Simulator */}
              {activeTab === 'commands' && (
                <div className="p-5 bg-slate-950/60 border border-slate-800 rounded-xl space-y-4">
                  <div>
                    <h4 className="text-sm font-semibold text-slate-200">Interactive Bot Simulator</h4>
                    <p className="text-xs text-slate-400 mt-0.5">
                      Test commands that our Telegram Bot can process.
                    </p>
                  </div>

                  <div className="flex items-center gap-2">
                    <select
                      value={simCommand}
                      onChange={(e) => setSimCommand(e.target.value)}
                      className="px-3 py-2 bg-slate-900 border border-slate-800 rounded-lg text-xs text-slate-200 font-mono focus:outline-none"
                    >
                      <option value="/start">/start — Welcome &amp; Help Menu</option>
                      <option value="/status">/status — System Health &amp; Services</option>
                      <option value="/myid">/myid — Check Telegram Chat ID</option>
                      <option value="/bookings">/bookings — Query Active Sessions</option>
                    </select>

                    <button
                      onClick={handleSimulateCommand}
                      className="px-4 py-2 text-xs font-semibold text-slate-950 bg-emerald-400 hover:bg-emerald-300 rounded-lg transition-colors cursor-pointer"
                    >
                      Run Command
                    </button>
                  </div>

                  {simReply && (
                    <div className="p-4 bg-slate-900 border border-slate-800 rounded-xl">
                      <div className="text-[11px] text-slate-500 uppercase tracking-wider mb-2 font-mono">
                        Bot Reply:
                      </div>
                      <div
                        className="text-xs text-slate-300 leading-relaxed font-mono whitespace-pre-wrap"
                        dangerouslySetInnerHTML={{ __html: simReply }}
                      />
                    </div>
                  )}
                </div>
              )}
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="px-6 py-3 border-t border-slate-800 bg-slate-950/60 flex items-center justify-between text-xs text-slate-500">
          <div className="flex items-center gap-1.5">
            <ShieldCheck className="w-4 h-4 text-emerald-400" />
            <span>End-to-end encrypted Telegram messaging</span>
          </div>

          <button
            onClick={onClose}
            className="px-4 py-1.5 text-xs text-slate-300 hover:text-white bg-slate-800 hover:bg-slate-700 rounded-lg transition-colors cursor-pointer"
          >
            Done
          </button>
        </div>
      </div>
    </div>
  );
};
