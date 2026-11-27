import React, { useState, useEffect, useRef } from 'react';
import {
  X,
  MessageSquare,
  CheckCircle2,
  AlertTriangle,
  Send,
  ExternalLink,
  ChevronDown,
  ChevronUp,
  RotateCcw,
  Unlink,
  Copy,
  Check,
  ShieldCheck,
  Smartphone
} from 'lucide-react';
import { authClient } from '../../services/authClient';
import { useParking } from '../../context/ParkingContext';

interface TelegramLinkModalProps {
  isOpen: boolean;
  onClose: () => void;
  userRole?: string;
  onSuccess?: (chatId: string) => void;
}

export const TelegramLinkModal: React.FC<TelegramLinkModalProps> = ({
  isOpen,
  onClose,
  userRole = 'driver',
  onSuccess,
}) => {
  const { lang, telegramSettings, refreshTelegramStatus, unlinkTelegram, testTelegramConnection } = useParking();
  const isKhmer = lang === 'kh';

  // 3 UX States: 'initial' (Before connection) | 'connecting' (While connecting) | 'connected' (After connection)
  const [viewState, setViewState] = useState<'initial' | 'connecting' | 'connected'>('initial');
  
  const [deepLink, setDeepLink] = useState<string | null>(null);
  const [linkCode, setLinkCode] = useState<string | null>(null);
  const [botUsername, setBotUsername] = useState<string>(
    () => telegramSettings.botUsername || telegramSettings.verifiedUsername || 'ParkEaseKHbot'
  );
  const [isGenerating, setIsGenerating] = useState<boolean>(false);
  const [secondsRemaining, setSecondsRemaining] = useState<number>(600);
  const [connectElapsedSeconds, setConnectElapsedSeconds] = useState<number>(0);
  const [showManualFallback, setShowManualFallback] = useState<boolean>(false);
  const [manualChatId, setManualChatId] = useState<string>('');
  const [isVerifyingManual, setIsVerifyingManual] = useState<boolean>(false);
  const [copiedCode, setCopiedCode] = useState<boolean>(false);

  // Linked account metadata
  const [linkedChatId, setLinkedChatId] = useState<string>('');
  const [linkedUsername, setLinkedUsername] = useState<string | undefined>('');

  // Test message status
  const [testStatus, setTestStatus] = useState<{ running: boolean; message?: string; success?: boolean } | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isUnlinking, setIsUnlinking] = useState<boolean>(false);

  // Initialize modal state on open
  useEffect(() => {
    if (!isOpen) return;

    setErrorMessage(null);
    setTestStatus(null);
    setShowManualFallback(false);
    setManualChatId('');
    setConnectElapsedSeconds(0);
    setBotUsername(telegramSettings.botUsername || telegramSettings.verifiedUsername || 'ParkEaseKHbot');

    // If user already has an active Telegram binding, open directly in connected view
    if (telegramSettings.enabled && telegramSettings.chatId) {
      setViewState('connected');
      setLinkedChatId(telegramSettings.chatId);
      setLinkedUsername(telegramSettings.linkedUsername || telegramSettings.verifiedUsername);
    } else {
      setViewState('initial');
      fetchFreshLink();
    }
  }, [isOpen, telegramSettings.enabled, telegramSettings.chatId, telegramSettings.botUsername, telegramSettings.verifiedUsername]);

  // Fetch / Generate new deep link and code
  const fetchFreshLink = async () => {
    setIsGenerating(true);
    setErrorMessage(null);
    try {
      const token = authClient.getToken();
      const res = await fetch('/api/overstay/telegram/generate-link-code', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: token ? `Bearer ${token}` : '',
        },
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Failed to generate connection link');
      }
      setLinkCode(data.code);
      if (data.deepLink) setDeepLink(data.deepLink);
      if (data.botUsername) setBotUsername(data.botUsername);
      setSecondsRemaining(data.expiresInSeconds || 600);
    } catch (err: any) {
      setErrorMessage(err.message || 'Unable to prepare Telegram link. Please try again.');
    } finally {
      setIsGenerating(false);
    }
  };

  // Timer while connecting
  useEffect(() => {
    if (!isOpen || viewState !== 'connecting') return;
    const interval = setInterval(() => {
      setConnectElapsedSeconds((prev) => prev + 1);
      setSecondsRemaining((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);
    return () => clearInterval(interval);
  }, [isOpen, viewState]);

  // Real-time automatic polling: detect when user presses START in Telegram
  useEffect(() => {
    if (!isOpen || viewState === 'connected') return;

    let isMounted = true;
    const pollInterval = setInterval(async () => {
      try {
        const token = authClient.getToken();
        const res = await fetch('/api/overstay/telegram/my-binding', {
          headers: token ? { Authorization: `Bearer ${token}` } : {},
        });
        if (!res.ok) return;
        const data = await res.json();

        if (isMounted && data.linked && data.chatId) {
          setLinkedChatId(data.chatId);
          setLinkedUsername(data.username);
          setViewState('connected');
          refreshTelegramStatus();
          if (onSuccess) {
            onSuccess(data.chatId);
          }
        }
      } catch {
        // silent fail during background poll
      }
    }, 1500);

    return () => {
      isMounted = false;
      clearInterval(pollInterval);
    };
  }, [isOpen, viewState, onSuccess, refreshTelegramStatus]);

  if (!isOpen) return null;

  // Handlers
  const handleConnectClick = () => {
    const targetBot = botUsername || telegramSettings.botUsername || telegramSettings.verifiedUsername || 'ParkEaseKHbot';
    const targetLink = deepLink || `https://t.me/${targetBot}${linkCode ? `?start=link_${linkCode}` : ''}`;
    setConnectElapsedSeconds(0);
    setViewState('connecting');
    // Open Telegram bot deep link in new tab/app
    const link = document.createElement('a');
    link.href = targetLink;
    link.target = '_blank';
    link.rel = 'noopener noreferrer';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const handleRetry = async () => {
    setConnectElapsedSeconds(0);
    setShowManualFallback(false);
    await fetchFreshLink();
    const targetBot = botUsername || telegramSettings.botUsername || telegramSettings.verifiedUsername || 'ParkEaseKHbot';
    const targetLink = deepLink || `https://t.me/${targetBot}${linkCode ? `?start=link_${linkCode}` : ''}`;
    window.open(targetLink, '_blank', 'noopener,noreferrer');
  };

  const handleSendTestMessage = async () => {
    setTestStatus({ running: true });
    const res = await testTelegramConnection();
    setTestStatus({
      running: false,
      success: res.success,
      message: res.message,
    });
  };

  const handleDisconnect = async () => {
    setIsUnlinking(true);
    try {
      await unlinkTelegram();
      setViewState('initial');
      setLinkedChatId('');
      setLinkedUsername('');
      fetchFreshLink();
    } finally {
      setIsUnlinking(false);
    }
  };

  const handleManualVerify = async () => {
    if (!linkCode || !manualChatId.trim()) return;
    setIsVerifyingManual(true);
    setErrorMessage(null);
    try {
      const res = await fetch('/api/overstay/telegram/verify-link-code', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          code: linkCode,
          chatId: manualChatId.trim(),
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Invalid or expired verification code');
      }
      setLinkedChatId(manualChatId.trim());
      setViewState('connected');
      refreshTelegramStatus();
      if (onSuccess) onSuccess(manualChatId.trim());
    } catch (err: any) {
      setErrorMessage(err.message || 'Unable to verify chat ID.');
    } finally {
      setIsVerifyingManual(false);
    }
  };

  const handleCopyCode = () => {
    if (!linkCode) return;
    navigator.clipboard.writeText(linkCode);
    setCopiedCode(true);
    setTimeout(() => setCopiedCode(false), 2000);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/75 backdrop-blur-sm animate-in fade-in duration-200">
      <div className="bg-white rounded-3xl w-full max-w-md overflow-hidden shadow-2xl border border-slate-200">
        
        {/* Brand Header */}
        <div className="bg-[#0088cc] text-white p-5 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-white/20 flex items-center justify-center border border-white/30 shrink-0">
              <MessageSquare className="w-5 h-5 text-white" />
            </div>
            <div>
              <h3 className="text-base font-black text-white">
                {isKhmer ? 'ភ្ជាប់ជាមួយ Telegram' : 'Connect Telegram'}
              </h3>
              <p className="text-xs text-white/80 font-medium">
                {isKhmer ? 'ការជូនដំណឹងផ្ទាល់ខ្លួន 1-on-1' : '1-on-1 Direct Parking Alerts'}
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            aria-label="Close modal"
            className="w-8 h-8 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center text-white transition cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* =========================================================================
            STATE 1: BEFORE CONNECTION (Simple, 1-Click "Connect Telegram")
           ========================================================================= */}
        {viewState === 'initial' && (
          <div className="p-6 space-y-5">
            {errorMessage && (
              <div className="bg-rose-50 border border-rose-200 text-rose-800 p-3 rounded-2xl text-xs flex items-center gap-2 font-medium">
                <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0" />
                <span>{errorMessage}</span>
              </div>
            )}

            <div className="text-center space-y-2 py-1">
              <div className="w-16 h-16 rounded-3xl bg-[#0088cc]/10 text-[#0088cc] flex items-center justify-center mx-auto shadow-inner">
                <MessageSquare className="w-9 h-9" />
              </div>
              <h4 className="text-base font-black text-slate-900">
                {isKhmer ? 'ភ្ជាប់ Telegram របស់អ្នកដោយស្វ័យប្រវត្តិ' : 'Connect Telegram in 1 Click'}
              </h4>
              <p className="text-xs text-slate-600 leading-relaxed max-w-xs mx-auto">
                {isKhmer
                  ? 'ចុចប៊ូតុងខាងក្រោមដើម្បីបើក Bot ផ្លូវការ ហើយចុច Start ក្នុង Telegram។ ប្រព័ន្ធនឹងភ្ជាប់ដោយស្វ័យប្រវត្តិ។'
                  : 'Tap below to open our official bot in Telegram, then press Start. Your account will link automatically.'}
              </p>
            </div>

            {/* Active Official Telegram Bot Status (Zero Secret Leakage) */}
            <div className="bg-sky-50 border border-sky-200/90 rounded-2xl p-3 flex items-center justify-between text-xs">
              <div className="flex items-center gap-2.5">
                <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 shrink-0" />
                <div className="text-left">
                  <div className="font-bold text-slate-800">
                    {telegramSettings.verifiedBotName || 'ParkEase KH'}
                  </div>
                  <div className="text-[11px] text-[#0088cc] font-mono font-semibold">
                    @{botUsername || telegramSettings.botUsername || 'ParkEaseKHbot'}
                  </div>
                </div>
              </div>
              <div className="text-right">
                <span className="inline-flex items-center gap-1 text-[10px] font-mono font-bold text-emerald-700 bg-emerald-100 px-2 py-0.5 rounded-md">
                  <ShieldCheck className="w-3 h-3" />
                  ACTIVE BOT
                </span>
                <div className="text-[10px] text-slate-400 mt-0.5">Official Integration</div>
              </div>
            </div>

            {/* Notification Benefits summary */}
            <div className="bg-slate-50 border border-slate-200/90 rounded-2xl p-3.5 space-y-2 text-xs text-slate-700">
              <div className="text-[11px] font-black uppercase tracking-wider text-slate-500">
                {isKhmer ? 'អ្នកនឹងទទួលបានសារ៖' : 'Instant 1-on-1 Alerts:'}
              </div>
              <div className="grid grid-cols-2 gap-2 text-[11px]">
                <div className="flex items-center gap-1.5 font-medium">
                  <span className="text-[#0088cc] font-bold">✓</span>
                  <span>{isKhmer ? 'សំបុត្រចត & QR Pass' : 'Booking & QR Pass'}</span>
                </div>
                <div className="flex items-center gap-1.5 font-medium">
                  <span className="text-[#0088cc] font-bold">✓</span>
                  <span>{isKhmer ? 'រំលឹកមុន ១៥ & ៥ នាទី' : '15m & 5m Reminders'}</span>
                </div>
                <div className="flex items-center gap-1.5 font-medium">
                  <span className="text-[#0088cc] font-bold">✓</span>
                  <span>{isKhmer ? 'ការព្រមានលើសម៉ោង' : 'Overstay Warnings'}</span>
                </div>
                <div className="flex items-center gap-1.5 font-medium">
                  <span className="text-[#0088cc] font-bold">✓</span>
                  <span>{isKhmer ? 'បន្ថែមម៉ោងចត ១ ចុច' : '1-Tap Extensions'}</span>
                </div>
              </div>
            </div>

            {/* Main Action Button */}
            <button
              type="button"
              disabled={isGenerating}
              onClick={handleConnectClick}
              className="w-full py-3.5 px-4 bg-[#0088cc] hover:bg-[#0077b5] active:scale-[0.99] text-white font-black text-sm rounded-2xl transition flex items-center justify-center gap-2.5 cursor-pointer shadow-lg shadow-[#0088cc]/25 disabled:opacity-50"
            >
              <MessageSquare className="w-5 h-5 fill-white" />
              <span>{isKhmer ? 'ភ្ជាប់ Telegram ឥឡូវនេះ' : 'Connect Telegram'}</span>
              <ExternalLink className="w-4 h-4 opacity-80" />
            </button>

            <p className="text-[11px] text-center text-slate-400">
              {isKhmer
                ? 'មិនចាំបាច់បញ្ចូល Chat ID ឬវាយលេខកូដដោយដៃឡើយ'
                : 'No manual Chat ID copying or code typing required.'}
            </p>

            <div className="pt-2 border-t border-slate-100 flex items-center justify-center gap-1.5 text-[10px] text-slate-400">
              <ShieldCheck className="w-3 h-3 text-emerald-600" />
              <span>{isKhmer ? 'Bot Token ត្រូវបានការពារយ៉ាងមានសុវត្ថិភាពលើ server' : 'Bot Token is protected & managed securely on the server'}</span>
            </div>
          </div>
        )}

        {/* =========================================================================
            STATE 2: WHILE CONNECTING ("Waiting for Telegram confirmation...")
           ========================================================================= */}
        {viewState === 'connecting' && (
          <div className="p-6 space-y-5">
            {/* Animated Radar Beacon */}
            <div className="text-center space-y-3 py-2">
              <div className="relative flex items-center justify-center mx-auto w-20 h-20">
                <div className="w-20 h-20 rounded-full bg-[#0088cc]/15 animate-ping absolute" />
                <div className="w-16 h-16 rounded-full bg-[#0088cc]/25 animate-pulse absolute" />
                <div className="w-12 h-12 rounded-2xl bg-[#0088cc] text-white flex items-center justify-center relative shadow-md shadow-[#0088cc]/30">
                  <MessageSquare className="w-6 h-6 fill-white" />
                </div>
              </div>

              <div className="space-y-1">
                <h4 className="text-base font-black text-slate-900">
                  {isKhmer ? 'កំពុងរង់ចាំការបញ្ជាក់ពី Telegram...' : 'Waiting for Telegram confirmation...'}
                </h4>
                <p className="text-xs text-slate-600 max-w-xs mx-auto leading-relaxed">
                  {isKhmer
                    ? `យើងបានបើក bot @${botUsername}។ សូមចុចប៊ូតុង Start ក្នុងកម្មវិធី Telegram ដើម្បីបញ្ចប់ការភ្ជាប់។`
                    : `We opened @${botUsername}. Please make sure to press Start at the bottom of the Telegram chat.`}
                </p>
              </div>
            </div>

            {/* Instruction Callout */}
            <div className="bg-sky-50 border border-sky-200/90 rounded-2xl p-3.5 flex items-start gap-3">
              <div className="w-6 h-6 rounded-full bg-[#0088cc] text-white flex items-center justify-center text-xs font-black shrink-0 mt-0.5">
                !
              </div>
              <div className="text-xs text-sky-950 space-y-1 leading-snug">
                <span className="font-bold block">
                  {isKhmer ? 'មិនទាន់ឃើញផ្ទាំង Telegram មែនទេ?' : 'Did Telegram not open automatically?'}
                </span>
                <span className="text-sky-800 text-[11px] block">
                  {isKhmer
                    ? 'ចុចប៊ូតុង "បើក Telegram ម្តងទៀត" ខាងក្រោម ឬពិនិត្យមើលកម្មវិធី Telegram លើទូរសព្ទរបស់អ្នក។'
                    : 'Tap "Re-open Telegram" below to launch the bot again.'}
                </span>
              </div>
            </div>

            {/* Re-open / Retry button */}
            <div className="flex gap-2.5">
              <button
                type="button"
                onClick={handleRetry}
                className="flex-1 py-2.5 px-3 bg-slate-900 hover:bg-slate-800 text-white font-bold text-xs rounded-xl transition flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>{isKhmer ? 'បើក Telegram ម្តងទៀត' : 'Re-open Telegram'}</span>
              </button>

              <button
                type="button"
                onClick={() => setViewState('initial')}
                className="py-2.5 px-4 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs rounded-xl transition cursor-pointer"
              >
                {isKhmer ? 'បោះបង់' : 'Cancel'}
              </button>
            </div>

            {/* Hidden Manual Fallback Accordion (Only visible on demand or after waiting) */}
            <div className="pt-2 border-t border-slate-100">
              <button
                type="button"
                onClick={() => setShowManualFallback(!showManualFallback)}
                className="w-full flex items-center justify-between text-[11px] text-slate-500 hover:text-slate-800 font-medium py-1 cursor-pointer"
              >
                <span>
                  {isKhmer
                    ? 'ជួបបញ្ហា? មើលវិធីភ្ជាប់ដោយដៃ'
                    : 'Having trouble? View manual connection options'}
                </span>
                {showManualFallback ? (
                  <ChevronUp className="w-3.5 h-3.5" />
                ) : (
                  <ChevronDown className="w-3.5 h-3.5" />
                )}
              </button>

              {showManualFallback && (
                <div className="mt-3 p-3.5 bg-slate-50 rounded-2xl border border-slate-200 space-y-3 animate-in fade-in duration-150">
                  <div className="space-y-1">
                    <span className="text-[11px] font-bold text-slate-700 block">
                      {isKhmer ? 'វិធីទី ១៖ ផ្ញើកូដក្នុង Telegram' : 'Option 1: Send code to bot'}
                    </span>
                    <p className="text-[11px] text-slate-500">
                      Send <code>/link {linkCode}</code> inside @{botUsername}.
                    </p>
                    {linkCode && (
                      <div className="bg-white border border-slate-200 rounded-xl p-2 flex items-center justify-between mt-1">
                        <span className="font-mono font-black text-slate-800 tracking-wider">
                          {linkCode}
                        </span>
                        <button
                          type="button"
                          onClick={handleCopyCode}
                          className="px-2 py-1 bg-slate-100 hover:bg-slate-200 text-slate-700 text-[10px] font-bold rounded-lg transition flex items-center gap-1 cursor-pointer"
                        >
                          {copiedCode ? <Check className="w-3 h-3 text-emerald-600" /> : <Copy className="w-3 h-3" />}
                          <span>{copiedCode ? 'Copied' : 'Copy'}</span>
                        </button>
                      </div>
                    )}
                  </div>

                  <div className="space-y-1 pt-2 border-t border-slate-200/60">
                    <span className="text-[11px] font-bold text-slate-700 block">
                      {isKhmer ? 'វិធីទី ២៖ បញ្ចូល Chat ID' : 'Option 2: Enter Chat ID manually'}
                    </span>
                    <div className="flex gap-2 mt-1">
                      <input
                        type="text"
                        placeholder="e.g. 554433221"
                        value={manualChatId}
                        onChange={(e) => setManualChatId(e.target.value)}
                        className="flex-1 bg-white border border-slate-300 rounded-xl px-2.5 py-1.5 text-xs font-mono text-slate-800 focus:outline-none focus:border-[#0088cc]"
                      />
                      <button
                        type="button"
                        disabled={isVerifyingManual || !manualChatId.trim()}
                        onClick={handleManualVerify}
                        className="px-3 py-1.5 bg-[#0088cc] text-white font-bold text-xs rounded-xl transition cursor-pointer disabled:opacity-50"
                      >
                        {isVerifyingManual ? 'Linking...' : 'Verify'}
                      </button>
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>
        )}

        {/* =========================================================================
            STATE 3: AFTER CONNECTION ("Telegram Connected")
           ========================================================================= */}
        {viewState === 'connected' && (
          <div className="p-6 space-y-5 text-center">
            {/* Green Connected Indicator */}
            <div className="w-16 h-16 rounded-full bg-emerald-100 text-emerald-600 flex items-center justify-center mx-auto shadow-inner">
              <CheckCircle2 className="w-10 h-10" />
            </div>

            <div className="space-y-1">
              <h4 className="text-lg font-black text-slate-900">
                {isKhmer ? 'បានភ្ជាប់ Telegram ជោគជ័យ!' : 'Telegram Connected'}
              </h4>
              <p className="text-xs text-slate-600 leading-relaxed max-w-xs mx-auto">
                {isKhmer
                  ? 'គណនីរបស់អ្នកត្រូវបានភ្ជាប់ជាមួយ Bot ផ្លូវការហើយ។ អ្នកនឹងទទួលបានការជូនដំណឹងផ្ទាល់ខ្លួន។'
                  : 'Your account is securely connected. You will receive private 1-on-1 notifications directly in Telegram.'}
              </p>
            </div>

            {/* Linked Identity Card */}
            <div className="bg-slate-50 border border-slate-200 rounded-2xl p-3 flex items-center justify-between text-xs">
              <div className="flex items-center gap-2">
                <div className="w-2.5 h-2.5 rounded-full bg-emerald-500 animate-pulse" />
                <span className="font-bold text-slate-700">
                  {linkedUsername ? `@${linkedUsername}` : 'Private Direct Chat'}
                </span>
              </div>
              {linkedChatId && (
                <span className="font-mono text-[11px] text-slate-500 bg-white px-2 py-0.5 rounded-lg border border-slate-200">
                  ID: {linkedChatId}
                </span>
              )}
            </div>

            {/* Action Buttons: Test Notification & Disconnect */}
            <div className="space-y-2.5 pt-1">
              <button
                type="button"
                disabled={testStatus?.running}
                onClick={handleSendTestMessage}
                className="w-full py-3 px-4 bg-slate-900 hover:bg-slate-800 text-white font-bold text-xs rounded-2xl transition flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50 shadow-sm"
              >
                <Send className="w-3.5 h-3.5" />
                <span>
                  {testStatus?.running
                    ? (isKhmer ? 'កំពុងផ្ញើទៅ Telegram...' : 'Sending to Telegram...')
                    : (isKhmer ? 'ផ្ញើសារសាកល្បងទៅទូរសព្ទ' : 'Send Test Notification')}
                </span>
              </button>

              {testStatus?.message && (
                <div
                  className={`p-2.5 rounded-xl text-xs font-medium flex items-center gap-2 text-left ${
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

              <div className="flex gap-2">
                <button
                  type="button"
                  disabled={isUnlinking}
                  onClick={handleDisconnect}
                  className="flex-1 py-2.5 px-3 bg-rose-50 hover:bg-rose-100 text-rose-700 font-bold text-xs rounded-xl transition flex items-center justify-center gap-1.5 cursor-pointer border border-rose-200/80 disabled:opacity-50"
                >
                  <Unlink className="w-3.5 h-3.5" />
                  <span>{isUnlinking ? (isKhmer ? 'កំពុងផ្តាច់...' : 'Disconnecting...') : (isKhmer ? 'ផ្តាច់ Telegram' : 'Disconnect Telegram')}</span>
                </button>

                <button
                  type="button"
                  onClick={onClose}
                  className="flex-1 py-2.5 px-3 bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs rounded-xl transition cursor-pointer"
                >
                  {isKhmer ? 'រួចរាល់' : 'Done'}
                </button>
              </div>
            </div>
          </div>
        )}

      </div>
    </div>
  );
};
