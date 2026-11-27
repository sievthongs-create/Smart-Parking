import React from 'react';
import {
  ChevronLeft,
  CheckCircle2,
  XCircle,
  ShieldCheck,
  Wallet,
  Bell,
  Trash2,
  Clock,
  AlertTriangle,
  RotateCcw,
  Sparkles,
  MessageSquare,
  Check
} from 'lucide-react';
import { useParking } from '../../context/ParkingContext';

interface NotificationsViewProps {
  onBack: () => void;
  onOpenTelegramSettings?: () => void;
}

export const NotificationsView: React.FC<NotificationsViewProps> = ({
  onBack,
  onOpenTelegramSettings
}) => {
  const {
    notifications,
    markNotificationAsRead,
    markAllNotificationsAsRead,
    clearAllNotifications,
    telegramSettings,
    updateTelegramSettings,
    testTelegramConnection
  } = useParking();

  const [isTelegramCardOpen, setIsTelegramCardOpen] = React.useState(false);
  const [driverChatId, setDriverChatId] = React.useState(telegramSettings.chatId || '');
  const [savedNotice, setSavedNotice] = React.useState(false);
  const [saveError, setSaveError] = React.useState<string | null>(null);
  const [isSendingTest, setIsSendingTest] = React.useState(false);
  const [driverTestResult, setDriverTestResult] = React.useState<{ success: boolean; message: string } | null>(null);

  React.useEffect(() => {
    setDriverChatId(telegramSettings.chatId || '');
  }, [telegramSettings.chatId]);

  const getIconForType = (type: string) => {
    switch (type) {
      case 'confirmation':
      case 'payment_success':
        return (
          <div className="w-10 h-10 rounded-2xl bg-emerald-100 text-emerald-600 flex items-center justify-center shrink-0">
            <CheckCircle2 className="w-5 h-5" />
          </div>
        );
      case 'cancellation':
      case 'booking_canceled':
        return (
          <div className="w-10 h-10 rounded-2xl bg-rose-100 text-rose-600 flex items-center justify-center shrink-0">
            <RotateCcw className="w-5 h-5" />
          </div>
        );
      case 'expiry_warning':
        return (
          <div className="w-10 h-10 rounded-2xl bg-amber-100 text-amber-600 flex items-center justify-center shrink-0">
            <AlertTriangle className="w-5 h-5" />
          </div>
        );
      case 'upcoming_reminder':
        return (
          <div className="w-10 h-10 rounded-2xl bg-indigo-100 text-indigo-700 flex items-center justify-center shrink-0">
            <Clock className="w-5 h-5" />
          </div>
        );
      case 'expired':
        return (
          <div className="w-10 h-10 rounded-2xl bg-slate-200 text-slate-700 flex items-center justify-center shrink-0">
            <XCircle className="w-5 h-5" />
          </div>
        );
      case 'extension':
        return (
          <div className="w-10 h-10 rounded-2xl bg-blue-100 text-blue-600 flex items-center justify-center shrink-0">
            <Sparkles className="w-5 h-5" />
          </div>
        );
      default:
        return (
          <div className="w-10 h-10 rounded-2xl bg-slate-100 text-slate-600 flex items-center justify-center shrink-0">
            <Bell className="w-5 h-5" />
          </div>
        );
    }
  };

  return (
    <div className="w-full h-full bg-slate-50 flex flex-col select-none overflow-y-auto pb-24">
      {/* Header */}
      <div className="sticky top-0 z-20 bg-white/95 backdrop-blur-md border-b border-slate-200 px-4 sm:px-6 py-3.5 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <button
            onClick={onBack}
            className="p-1 rounded-full text-slate-700 hover:bg-slate-100 cursor-pointer"
          >
            <ChevronLeft className="w-6 h-6" />
          </button>
          <div>
            <h1 className="text-lg font-black text-slate-900">Notifications & Alerts</h1>
            <p className="text-[11px] text-slate-500">Live booking reminders, parking expiries & status receipts</p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          {notifications.length > 0 && (
            <>
              <button
                onClick={markAllNotificationsAsRead}
                className="text-xs font-bold text-indigo-700 hover:underline cursor-pointer px-2"
              >
                Mark all read
              </button>
              <button
                onClick={clearAllNotifications}
                className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-slate-100 cursor-pointer"
                title="Clear all alerts"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            </>
          )}
        </div>
      </div>

      {/* Main Content */}
      <div className="max-w-2xl mx-auto w-full px-4 sm:px-6 py-5 space-y-4">
        {/* Facility & Driver Telegram Alerts Banner */}
        <div className="bg-white rounded-2xl p-4 border border-slate-200/90 shadow-2xs space-y-3">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-sky-50 text-[#0088cc] flex items-center justify-center shrink-0 border border-sky-100">
                <MessageSquare className="w-5 h-5" />
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <h4 className="text-xs font-bold text-slate-900">
                    Telegram Automated Parking Alerts
                  </h4>
                  <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                    telegramSettings.enabled && telegramSettings.chatId
                      ? 'bg-emerald-100 text-emerald-700 border border-emerald-200'
                      : 'bg-slate-100 text-slate-600'
                  }`}>
                    {telegramSettings.enabled && telegramSettings.chatId ? 'Linked' : 'Not Linked'}
                  </span>
                </div>
                <p className="text-[11px] text-slate-500">
                  Receive booking passes, 15-min expiry warnings &amp; receipts on Telegram
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={() => setIsTelegramCardOpen(!isTelegramCardOpen)}
              className="text-xs font-bold text-sky-700 hover:text-sky-800 px-2.5 py-1 rounded-lg bg-sky-50 hover:bg-sky-100 border border-sky-200 transition cursor-pointer"
            >
              {isTelegramCardOpen ? 'Close' : 'Configure'}
            </button>
          </div>

          {/* Collapsible Config & Test for Drivers */}
          {isTelegramCardOpen && (
            <div className="pt-3 border-t border-slate-100 space-y-3 text-xs">
              {/* Option 1: Fast One-Click Linking */}
              <div className="bg-sky-50/70 border border-sky-100 rounded-xl p-3 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="font-bold text-slate-800 flex items-center gap-1.5 text-xs">
                    <span>⚡</span> 1-Click Private Telegram Link (Deep Link)
                  </span>
                  <span className="text-[10px] font-bold text-sky-700 bg-sky-100 px-2 py-0.5 rounded-full">Recommended</span>
                </div>
                <p className="text-[11px] text-slate-600">
                  Open a private chat with our bot. No Telegram groups or channels required — alerts are sent directly and privately to you.
                </p>
                <div className="flex flex-wrap items-center gap-2 pt-1">
                  <button
                    type="button"
                    onClick={async () => {
                      try {
                        const token = localStorage.getItem('spc_auth_token');
                        const res = await fetch('/api/overstay/telegram/generate-link-code', {
                          method: 'POST',
                          headers: {
                            'Content-Type': 'application/json',
                            ...(token ? { Authorization: `Bearer ${token}` } : {}),
                          },
                        });
                        const data = await res.json();
                        if (data.success && data.deepLink) {
                          const link = document.createElement('a');
                          link.href = data.deepLink;
                          link.target = '_blank';
                          link.rel = 'noopener noreferrer';
                          document.body.appendChild(link);
                          link.click();
                          document.body.removeChild(link);
                        }
                      } catch (err) {
                        console.error('Error generating deep link:', err);
                      }
                    }}
                    className="px-3 py-1.5 rounded-lg bg-[#0088cc] hover:bg-[#0077b5] text-white font-bold text-xs flex items-center gap-1.5 transition cursor-pointer shadow-xs"
                  >
                    <MessageSquare className="w-3.5 h-3.5" />
                    <span>Open in Telegram (@{telegramSettings.verifiedUsername || 'ParkEaseKHbot'})</span>
                  </button>
                  <button
                    type="button"
                    onClick={async () => {
                      const token = localStorage.getItem('spc_auth_token');
                      setSaveError(null);
                      if (token) {
                        try {
                          const res = await fetch('/api/overstay/telegram/my-binding', {
                            headers: { Authorization: `Bearer ${token}` }
                          });
                          const data = await res.json();
                          if (data.linked && data.chatId) {
                            setDriverChatId(data.chatId);
                            updateTelegramSettings({ chatId: data.chatId, enabled: true, linkedUsername: data.username });
                            setSavedNotice(true);
                            setTimeout(() => setSavedNotice(false), 2500);
                          } else {
                            setSaveError('Not linked yet. Open the bot in Telegram, press Start, then click Check Status again.');
                          }
                        } catch {
                          setSaveError('Unable to check Telegram linking status right now.');
                        }
                      } else {
                        setSaveError('Please sign in or enter your numeric Telegram Chat ID below.');
                      }
                    }}
                    className="px-2.5 py-1.5 rounded-lg bg-white hover:bg-slate-100 text-slate-700 font-medium text-xs border border-slate-200 transition cursor-pointer"
                    title="Check if Telegram link has completed"
                  >
                    Check Status
                  </button>
                </div>
              </div>

              {/* Option 2: Manual Private Chat ID Entry */}
              <div className="space-y-1.5">
                <label className="font-bold text-slate-700 block text-xs">
                  Or Enter Your Private Telegram Chat ID:
                </label>
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={driverChatId}
                    onChange={(e) => {
                      setDriverChatId(e.target.value);
                      setSaveError(null);
                    }}
                    placeholder="e.g. 987654321"
                    className="flex-1 px-3 py-2 rounded-xl border border-slate-300 font-mono text-xs text-slate-900 outline-none focus:border-sky-500 transition"
                  />
                  <button
                    type="button"
                    onClick={async () => {
                      const cleanId = driverChatId.trim();
                      if (!cleanId) return;
                      setSavedNotice(false);
                      setSaveError(null);

                      const token = localStorage.getItem('spc_auth_token');
                      if (token) {
                        try {
                          const res = await fetch('/api/overstay/telegram/bind-my-chat', {
                            method: 'POST',
                            headers: {
                              'Content-Type': 'application/json',
                              Authorization: `Bearer ${token}`,
                            },
                            body: JSON.stringify({ chatId: cleanId, sendTest: false }),
                          });
                          const data = await res.json().catch(() => ({}));
                          if (!res.ok || !data.success) {
                            setSaveError(data.error || 'Could not link Telegram Chat ID on server.');
                            return;
                          }
                        } catch {
                          setSaveError('Network error linking Telegram Chat ID to server.');
                          return;
                        }
                      }

                      updateTelegramSettings({
                        chatId: cleanId,
                        enabled: true
                      });
                      setSavedNotice(true);
                      setTimeout(() => setSavedNotice(false), 2500);
                    }}
                    disabled={!driverChatId.trim()}
                    className="px-3.5 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-bold text-xs transition cursor-pointer disabled:opacity-50"
                  >
                    Save &amp; Link
                  </button>
                </div>
                <p className="text-[11px] text-slate-500">
                  Tip: Message <strong>@{telegramSettings.verifiedUsername || 'ParkEaseKHbot'}</strong> on Telegram and send <code>/myid</code> to get your numeric Chat ID.
                </p>
              </div>

              {saveError && (
                <div className="p-2.5 rounded-lg bg-rose-50 text-rose-900 border border-rose-200 text-xs font-medium flex items-center gap-1.5">
                  <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0" />
                  <span>{saveError}</span>
                </div>
              )}

              {savedNotice && (
                <div className="p-2.5 rounded-lg bg-emerald-50 text-emerald-900 border border-emerald-200 text-xs font-medium flex items-center gap-1.5">
                  <Check className="w-4 h-4 text-emerald-600 shrink-0" />
                  <span>Private Telegram Chat ID saved and linked!</span>
                </div>
              )}

              {driverTestResult && (
                <div className={`p-2.5 rounded-lg border text-xs font-medium flex items-center gap-1.5 ${
                  driverTestResult.success
                    ? 'bg-emerald-50 text-emerald-900 border-emerald-200'
                    : 'bg-rose-50 text-rose-900 border-rose-200'
                }`}>
                  {driverTestResult.success ? (
                    <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                  ) : (
                    <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0" />
                  )}
                  <span>{driverTestResult.message}</span>
                </div>
              )}

              <div className="flex flex-wrap items-center justify-between gap-2 pt-1 border-t border-slate-100">
                {telegramSettings.verifiedUsername && (
                  <a
                    href={`https://t.me/${telegramSettings.verifiedUsername}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-[11px] font-bold text-sky-700 hover:underline flex items-center gap-1"
                  >
                    <span>Open @{telegramSettings.verifiedUsername} in Telegram</span>
                    <span className="text-[10px]">↗</span>
                  </a>
                )}
                <button
                  type="button"
                  onClick={async () => {
                    const cleanId = driverChatId.trim();
                    if (!cleanId) return;
                    setIsSendingTest(true);
                    setDriverTestResult(null);
                    const res = await testTelegramConnection(cleanId);
                    setIsSendingTest(false);
                    setDriverTestResult(res);
                  }}
                  disabled={isSendingTest || !driverChatId.trim()}
                  className="px-3 py-1.5 rounded-lg bg-sky-50 hover:bg-sky-100 text-sky-800 text-xs font-bold border border-sky-200 transition cursor-pointer disabled:opacity-50 ml-auto"
                >
                  {isSendingTest ? 'Sending Test...' : 'Test Private Message'}
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Alerts Feed */}
        {notifications.length === 0 ? (
          <div className="text-center py-16 space-y-3 bg-white rounded-3xl border border-slate-200/80 p-8 shadow-2xs">
            <div className="w-16 h-16 rounded-3xl bg-indigo-50 text-indigo-600 flex items-center justify-center mx-auto shadow-inner">
              <Bell className="w-8 h-8" />
            </div>
            <h3 className="font-extrabold text-base text-slate-900">No Notifications</h3>
            <p className="text-xs text-slate-500 max-w-sm mx-auto">
              You are all caught up! Automated booking reminders and parking expiry warnings will appear here in real-time.
            </p>
          </div>
        ) : (
          <div className="space-y-2.5">
            {notifications.map((n) => (
              <div
                key={n.id}
                onClick={() => markNotificationAsRead(n.id)}
                className={`bg-white rounded-2xl p-4 border transition cursor-pointer flex items-start gap-3.5 shadow-2xs hover:shadow-xs ${
                  !n.read
                    ? 'border-indigo-200 bg-indigo-50/20 shadow-xs'
                    : 'border-slate-200/90 opacity-90'
                }`}
              >
                {getIconForType(n.type)}
                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between gap-2">
                    <h4 className="text-xs font-black text-slate-900 truncate">
                      {n.title}
                    </h4>
                    <span className="text-[10px] text-slate-400 font-medium shrink-0">
                      {new Date(n.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                    </span>
                  </div>
                  <p className="text-[11px] text-slate-600 mt-1 leading-relaxed">
                    {n.message}
                  </p>
                  <div className="flex items-center gap-2 mt-2">
                    {n.channel === 'both' && (
                      <span className="text-[9px] font-bold px-2 py-0.5 rounded-md bg-sky-50 text-sky-700 border border-sky-200">
                        Telegram & In-App
                      </span>
                    )}
                    {!n.read && (
                      <span className="w-1.5 h-1.5 rounded-full bg-indigo-600" />
                    )}
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
