import React, { useState } from 'react';
import { useParking } from '../../context/ParkingContext';
import {
  User,
  Car,
  Globe,
  Bell,
  Plus,
  Trash2,
  CheckCircle2,
  Shield,
  HelpCircle,
  Leaf,
  DollarSign,
  ChevronRight,
  Smartphone,
  CreditCard,
  LogOut,
  LogIn,
  MessageSquare,
  Send,
  ExternalLink,
  AlertTriangle,
  Accessibility,
  Type,
  Database,
  Crown
} from 'lucide-react';
import { authClient } from '../../services/authClient';
import { TelegramLinkModal } from '../common/TelegramLinkModal';

interface DriverProfileProps {
  onOpenVehicleSelector?: () => void;
  onOpenNotifications?: () => void;
  onLaunchOnboarding?: () => void;
  onOpenTelegramSettings?: () => void;
}

export const DriverProfile: React.FC<DriverProfileProps> = ({
  onOpenVehicleSelector,
  onOpenNotifications,
  onLaunchOnboarding,
  onOpenTelegramSettings
}) => {
  const {
    lang,
    setLang,
    currency,
    setCurrency,
    t,
    telegramSettings,
    testTelegramConnection,
    unlinkTelegram,
    updateTelegramSettings,
    setIsNotificationsOpen,
    accessibilityPriority,
    setAccessibilityPriority,
    largeTextMode,
    setLargeTextMode,
    backendSyncMode,
    setDriverTab
  } = useParking();

  const [isTelegramModalOpen, setIsTelegramModalOpen] = useState(false);
  const [testStatus, setTestStatus] = useState<{ running: boolean; success?: boolean; message?: string } | null>(null);

  const [vehicles, setVehicles] = useState<string[]>([
    '2AX-1234 PP (Toyota Corolla)',
    '2BM-8888 PP (Ford F-Series)'
  ]);
  const [newPlate, setNewPlate] = useState<string>('');
  const [showAddPlate, setShowAddPlate] = useState<boolean>(false);

  const handleAddVehicle = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newPlate.trim()) return;
    setVehicles([...vehicles, newPlate.trim().toUpperCase()]);
    setNewPlate('');
    setShowAddPlate(false);
  };

  const handleRemoveVehicle = (index: number) => {
    setVehicles(vehicles.filter((_, i) => i !== index));
  };

  return (
    <div className="p-4 sm:p-6 max-w-md mx-auto space-y-5 select-none bg-[#F8FAFC] min-h-full">
      <div>
        <h2 className="text-2xl font-black text-slate-900 font-sans">
          Driver Profile
        </h2>
        <p className="text-xs text-slate-500">Manage vehicles, notifications, payment methods & settings</p>
      </div>

      {/* User Info Card */}
      {(() => {
        const user = authClient.getCurrentUser();
        const displayName = user?.name || 'Vireak Dara (Verified Driver)';
        const displayEmail = user?.email || 'driver@smartparking.kh';
        const isAuthenticated = !!user;

        return (
          <div className="bg-white rounded-3xl p-5 border border-slate-200 shadow-sm flex items-center justify-between">
            <div className="flex items-center gap-3.5 min-w-0">
              <div className="relative w-14 h-14 rounded-2xl overflow-hidden shadow-sm border border-slate-100 bg-slate-50 shrink-0">
                <img
                  src="/assets/images/cambodia_driver_avatar_1791127538832.jpg"
                  alt={displayName}
                  className="w-full h-full object-cover"
                />
              </div>
              <div className="min-w-0">
                <h3 className="font-black text-slate-900 text-base truncate">{displayName}</h3>
                <p className="text-xs text-slate-500 font-medium truncate">{displayEmail}</p>
                <div className="flex items-center gap-1.5 text-xs text-[#0284C7] font-bold mt-1">
                  <CheckCircle2 className="w-3.5 h-3.5 text-[#0284C7] shrink-0" />
                  <span>Verified Identity · Cambodia</span>
                </div>
              </div>
            </div>
            <div>
              {isAuthenticated ? (
                <button
                  type="button"
                  onClick={() => {
                    window.dispatchEvent(new CustomEvent('spc-user-logout'));
                  }}
                  title="Sign Out"
                  className="p-2.5 rounded-xl bg-slate-100 hover:bg-rose-50 text-slate-500 hover:text-rose-600 border border-slate-200 hover:border-rose-200 transition cursor-pointer"
                >
                  <LogOut className="w-4 h-4" />
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => {
                    window.dispatchEvent(new CustomEvent('spc-request-auth', { detail: { targetRole: 'driver' } }));
                  }}
                  className="px-3 py-2 rounded-xl bg-[#0F2A4A] hover:bg-[#173A63] text-white text-xs font-bold transition flex items-center gap-1.5 cursor-pointer shadow-xs"
                >
                  <LogIn className="w-3.5 h-3.5" />
                  <span>Sign In</span>
                </button>
              )}
            </div>
          </div>
        );
      })()}

      {/* Onboarding & Auth Flow Walkthrough Button */}
      {onLaunchOnboarding && (
        <button
          onClick={onLaunchOnboarding}
          className="w-full p-4 rounded-3xl bg-emerald-50/70 hover:bg-emerald-100/70 text-[#0D6B4E] border border-emerald-200 flex items-center justify-between transition cursor-pointer"
        >
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-[#0D6B4E] text-white flex items-center justify-center">
              <Smartphone className="w-4 h-4" />
            </div>
            <div className="text-left">
              <h4 className="text-xs font-black text-slate-900">Experience ParkEase Onboarding Flow</h4>
              <p className="text-[11px] text-slate-600">Explore Splash, Onboarding & Auth screens</p>
            </div>
          </div>
          <ChevronRight className="w-4 h-4 text-[#0D6B4E]" />
        </button>
      )}

      {/* Private Telegram Bot Assistant & Connect Button */}
      <div className="p-4 sm:p-5 rounded-3xl bg-white border border-slate-200 shadow-sm space-y-3">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-[#0088cc]/15 text-[#0088cc] flex items-center justify-center shrink-0">
              <MessageSquare className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h4 className="text-xs font-black text-slate-900">
                  Telegram Private Notifications
                </h4>
                <span
                  className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                    telegramSettings.enabled && telegramSettings.chatId
                      ? 'bg-emerald-100 text-emerald-700 border border-emerald-200'
                      : 'bg-amber-100 text-amber-800 border border-amber-200'
                  }`}
                >
                  {telegramSettings.enabled && telegramSettings.chatId
                    ? '1-on-1 Connected'
                    : 'Not Connected'}
                </span>
              </div>
              <p className="text-[11px] text-slate-500 mt-0.5">
                Private direct messages for bookings, 15m/5m expiries, extensions &amp; overstay alerts
              </p>
            </div>
          </div>
        </div>

        {telegramSettings.enabled && telegramSettings.chatId ? (
          <div className="pt-2 border-t border-slate-100 space-y-2.5">
            <div className="flex items-center justify-between text-xs bg-slate-50 p-2.5 rounded-xl border border-slate-200/80">
              <span className="text-slate-600 font-medium">Linked Telegram:</span>
              <span className="font-mono font-bold text-slate-900">
                {telegramSettings.linkedUsername ? `@${telegramSettings.linkedUsername}` : `Chat ID: ${telegramSettings.chatId}`}
              </span>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                disabled={testStatus?.running}
                onClick={async () => {
                  setTestStatus({ running: true });
                  const res = await testTelegramConnection();
                  setTestStatus({ running: false, success: res.success, message: res.message });
                  setTimeout(() => setTestStatus(null), 5000);
                }}
                className="flex-1 py-2 px-3 rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-bold text-xs flex items-center justify-center gap-1.5 transition cursor-pointer disabled:opacity-50"
              >
                <Send className="w-3.5 h-3.5" />
                <span>{testStatus?.running ? 'Sending...' : 'Send Test Notification'}</span>
              </button>

              <button
                type="button"
                onClick={async () => {
                  await unlinkTelegram();
                }}
                className="py-2 px-3 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-700 font-bold text-xs transition cursor-pointer border border-rose-200"
              >
                Disconnect
              </button>
            </div>

            {testStatus?.message && (
              <div
                className={`p-2 rounded-xl text-xs font-medium flex items-center gap-1.5 ${
                  testStatus.success
                    ? 'bg-emerald-50 text-emerald-900 border border-emerald-200'
                    : 'bg-rose-50 text-rose-900 border border-rose-200'
                }`}
              >
                {testStatus.success ? (
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                ) : (
                  <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0" />
                )}
                <span>{testStatus.message}</span>
              </div>
            )}
          </div>
        ) : (
          <div className="pt-2 border-t border-slate-100 space-y-2.5">
            <p className="text-[11px] text-slate-600 leading-relaxed">
              Connect our Telegram bot to receive private parking passes, expiry reminders, and overstay alerts.
            </p>

            <button
              type="button"
              onClick={() => setIsTelegramModalOpen(true)}
              className="w-full py-2.5 px-4 rounded-2xl bg-[#0088cc] hover:bg-[#0077b5] text-white font-bold text-xs flex items-center justify-center gap-2 transition cursor-pointer shadow-sm hover:shadow"
            >
              <MessageSquare className="w-4 h-4" />
              <span>Connect Telegram</span>
              <ExternalLink className="w-3.5 h-3.5 opacity-80" />
            </button>
          </div>
        )}
      </div>

      {/* Driver Alerts Feed Card */}
      <div className="p-4 rounded-3xl bg-white border border-slate-200 shadow-sm space-y-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center">
              <Bell className="w-4 h-4" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h4 className="text-xs font-black text-slate-900">Driver Notifications & Alerts</h4>
                <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-700">Active</span>
              </div>
              <p className="text-[11px] text-slate-500">
                Automated ANPR barrier passes, 15-min overstay alerts & digital receipts
              </p>
            </div>
          </div>
        </div>

        <div className="pt-1 border-t border-slate-100">
          <button
            onClick={() => {
              if (onOpenNotifications) onOpenNotifications();
              setIsNotificationsOpen(true);
            }}
            className="w-full py-2 px-3 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs flex items-center justify-center gap-1.5 transition cursor-pointer"
          >
            <Bell className="w-3.5 h-3.5" />
            <span>Open Alerts & Receipts Feed</span>
          </button>
        </div>
      </div>

      {/* Registered Vehicles / License Plates */}
      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <h3 className="text-xs font-black uppercase tracking-wider text-slate-500 flex items-center gap-1.5">
            <Car className="w-3.5 h-3.5 text-[#0D6B4E]" />
            Registered Vehicles ({vehicles.length})
          </h3>
          <button
            onClick={() => {
              if (onOpenVehicleSelector) onOpenVehicleSelector();
              else setShowAddPlate(!showAddPlate);
            }}
            className="flex items-center gap-1 text-xs font-bold text-[#0D6B4E] hover:underline cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Select / Add</span>
          </button>
        </div>

        {showAddPlate && (
          <form
            onSubmit={handleAddVehicle}
            className="bg-white border border-slate-200 rounded-2xl p-3 flex gap-2 shadow-sm animate-in fade-in"
          >
            <input
              type="text"
              required
              value={newPlate}
              onChange={(e) => setNewPlate(e.target.value)}
              placeholder="e.g. 2AQ-7777 PP (Ford Ranger)"
              className="flex-1 px-3 py-2 text-xs rounded-xl border border-slate-200 font-mono text-slate-900 outline-none"
            />
            <button
              type="submit"
              className="px-4 py-2 bg-[#0D6B4E] text-white rounded-xl text-xs font-bold hover:bg-[#0A5C43] cursor-pointer"
            >
              Save
            </button>
          </form>
        )}

        <div className="space-y-2">
          {vehicles.map((v, i) => (
            <div
              key={i}
              className="bg-white rounded-2xl p-3.5 border border-slate-200 flex items-center justify-between shadow-sm"
            >
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-xl bg-slate-100 flex items-center justify-center text-slate-700">
                  <Car className="w-4 h-4" />
                </div>
                <div>
                  <div className="font-mono font-bold text-xs text-slate-900">{v.split(' ')[0]}</div>
                  <div className="text-[11px] text-slate-500">{v.split(' ').slice(1).join(' ')}</div>
                </div>
              </div>
              {vehicles.length > 1 && (
                <button
                  onClick={() => handleRemoveVehicle(i)}
                  className="p-1.5 text-slate-400 hover:text-rose-600 transition cursor-pointer"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              )}
            </div>
          ))}
        </div>
      </div>

      {/* Accessibility & Mobility Settings */}
      <div className="space-y-3">
        <h3 className="text-xs font-black uppercase tracking-wider text-slate-500 flex items-center gap-1.5">
          <Accessibility className="w-3.5 h-3.5 text-[#0284C7]" />
          {lang === 'kh' ? 'ភាពងាយស្រួលប្រើប្រាស់' : 'Accessibility & Mobility'}
        </h3>

        <div className="bg-white rounded-3xl p-4 border border-slate-200 shadow-sm space-y-3">
          {/* Mobility / Step-Free Priority Toggle */}
          <div className="flex items-center justify-between gap-3">
            <div className="min-w-0">
              <p className="text-xs font-bold text-slate-900">
                {t.accessibilityPriorityLabel || 'Prioritize Accessible Parking & Step-Free Walking Routes'}
              </p>
              <p className="text-[11px] text-slate-500 mt-0.5">
                {lang === 'kh'
                  ? 'ផ្តល់អាទិភាពដល់ចំណតជិតច្រកចូល និងផ្លូវដើររាបស្មើ'
                  : 'Highlights step-free entrances, handicap bays, and gentle walking speeds'}
              </p>
            </div>
            <button
              type="button"
              onClick={() => setAccessibilityPriority(!accessibilityPriority)}
              className={`w-12 h-7 rounded-full transition-colors relative cursor-pointer p-0.5 shrink-0 ${
                accessibilityPriority ? 'bg-[#0284C7]' : 'bg-slate-300'
              }`}
              aria-label="Toggle accessible route priority"
            >
              <div
                className={`w-6 h-6 rounded-full bg-white shadow transition-transform ${
                  accessibilityPriority ? 'translate-x-5' : 'translate-x-0'
                }`}
              />
            </button>
          </div>

          {/* Large Readable Text Toggle */}
          <div className="flex items-center justify-between gap-3 border-t border-slate-100 pt-3">
            <div className="min-w-0 flex items-start gap-2">
              <Type className="w-4 h-4 text-[#0F2A4A] mt-0.5 shrink-0" />
              <div>
                <p className="text-xs font-bold text-slate-900">
                  {t.largeTextLabel || 'Large Readable Text Mode'}
                </p>
                <p className="text-[11px] text-slate-500 mt-0.5">
                  {lang === 'kh'
                    ? 'ពង្រីកទំហំអក្សរ និងប៊ូតុងឱ្យងាយស្រួលអានសម្រាប់គ្រប់វ័យ'
                    : 'Increases interface font size for clear readability across all ages'}
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setLargeTextMode(!largeTextMode)}
              className={`w-12 h-7 rounded-full transition-colors relative cursor-pointer p-0.5 shrink-0 ${
                largeTextMode ? 'bg-[#0F2A4A]' : 'bg-slate-300'
              }`}
              aria-label="Toggle large text mode"
            >
              <div
                className={`w-6 h-6 rounded-full bg-white shadow transition-transform ${
                  largeTextMode ? 'translate-x-5' : 'translate-x-0'
                }`}
              />
            </button>
          </div>
        </div>
      </div>

      {/* Preferences & Settings */}
      <div className="space-y-3">
        <h3 className="text-xs font-black uppercase tracking-wider text-slate-500 flex items-center gap-1.5">
          <Globe className="w-3.5 h-3.5 text-[#0284C7]" />
          Regional &amp; Language
        </h3>

        <div className="bg-white rounded-3xl p-4 border border-slate-200 shadow-sm space-y-3">
          {/* Language Switcher */}
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-slate-900">Application Language</span>
            <div className="flex gap-1 bg-slate-100 p-1 rounded-full border border-slate-200">
              <button
                onClick={() => setLang('en')}
                className={`px-3 py-1 rounded-full text-xs font-bold transition cursor-pointer ${
                  lang === 'en' ? 'bg-[#0F2A4A] text-white shadow-xs' : 'text-slate-600'
                }`}
              >
                English
              </button>
              <button
                onClick={() => setLang('kh')}
                className={`px-3 py-1 rounded-full text-xs font-bold transition cursor-pointer ${
                  lang === 'kh' ? 'bg-[#0F2A4A] text-white shadow-xs' : 'text-slate-600'
                }`}
              >
                ភាសាខ្មែរ
              </button>
            </div>
          </div>

          {/* Currency Switcher */}
          <div className="flex items-center justify-between border-t border-slate-100 pt-3">
            <span className="text-xs font-bold text-slate-900">Display Currency</span>
            <div className="flex gap-1 bg-slate-100 p-1 rounded-full border border-slate-200">
              <button
                onClick={() => setCurrency('USD')}
                className={`px-3 py-1 rounded-full text-xs font-bold transition cursor-pointer ${
                  currency === 'USD' ? 'bg-[#0F2A4A] text-white shadow-xs' : 'text-slate-600'
                }`}
              >
                USD ($)
              </button>
              <button
                onClick={() => setCurrency('KHR')}
                className={`px-3 py-1 rounded-full text-xs font-bold transition cursor-pointer ${
                  currency === 'KHR' ? 'bg-[#0F2A4A] text-white shadow-xs' : 'text-slate-600'
                }`}
              >
                KHR (៛)
              </button>
            </div>
          </div>

          {/* Parking Pass Quick Access & Sync Status */}
          <div className="flex items-center justify-between border-t border-slate-100 pt-3">
            <button
              type="button"
              onClick={() => setDriverTab('subscriptions')}
              className="flex items-center gap-1.5 text-xs font-bold text-[#0F2A4A] hover:text-[#0284C7] cursor-pointer"
            >
              <Crown className="w-3.5 h-3.5 text-amber-500" />
              <span>Monthly Parking Pass</span>
              <ChevronRight className="w-3.5 h-3.5" />
            </button>
            <span className="inline-flex items-center gap-1 text-[10px] font-bold px-2 py-0.5 rounded-full bg-sky-50 text-[#0F2A4A] border border-sky-200">
              <Database className="w-3 h-3 text-[#0284C7]" />
              <span>{backendSyncMode === 'connected' ? 'Backend Synced' : 'Local Demo'}</span>
            </span>
          </div>
        </div>
      </div>

      {/* Eco Impact Card */}
      <div className="bg-sky-50/70 rounded-3xl p-4 border border-sky-200 flex items-start gap-3 shadow-xs">
        <div className="p-2 rounded-xl bg-[#0F2A4A] text-white shrink-0">
          <Leaf className="w-5 h-5 text-sky-300" />
        </div>
        <div>
          <h4 className="font-black text-slate-900 text-sm">ParkEase Smart City Eco Savings</h4>
          <p className="text-xs text-slate-600 mt-0.5 leading-relaxed">
            By finding available spaces directly in Phnom Penh, you save time, reduce cruising traffic, and lower urban emissions.
          </p>
        </div>
      </div>

      <TelegramLinkModal
        isOpen={isTelegramModalOpen}
        onClose={() => setIsTelegramModalOpen(false)}
        userRole="driver"
      />
    </div>
  );
};
