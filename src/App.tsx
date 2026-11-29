import React, { useState, useEffect } from 'react';
import { ParkingProvider, useParking } from './context/ParkingContext';
import { Header } from './components/common/Header';
import { DriverApp } from './components/driver/DriverApp';
import { OperatorDashboard } from './components/operator/OperatorDashboard';
import { AdminDashboard } from './components/admin/AdminDashboard';
import { DeveloperConsole } from './components/developer/DeveloperConsole';
import { ArchitectureDocs } from './components/docs/ArchitectureDocs';
import { LoginPage, RegisterPage, ForgotPasswordPage } from './components/auth/AuthPages';
import { TelegramLinkModal } from './components/common/TelegramLinkModal';
import { getCurrentRoute, navigateTo, AppRoute } from './services/router';
import { authClient, AuthUser } from './services/authClient';
import { MessageSquare, CheckCircle2, AlertTriangle, ShieldCheck, Send } from 'lucide-react';
import { APIProvider } from '@vis.gl/react-google-maps';

function AppContent() {
  const {
    role,
    setRole,
    setDriverTab,
    telegramSettings,
    refreshTelegramStatus,
    resetTelegramStateForLogout,
    testTelegramConnection,
    isTelegramModalOpen,
    setIsTelegramModalOpen,
  } = useParking();
  const [currentRoute, setCurrentRoute] = useState<AppRoute>(getCurrentRoute());
  const [currentUser, setCurrentUser] = useState<AuthUser | null>(authClient.getCurrentUser());
  const [isTelegramBannerCollapsed, setIsTelegramBannerCollapsed] = useState(false);
  const [testStatus, setTestStatus] = useState<{ running: boolean; message?: string; success?: boolean } | null>(null);

  // Sync route changes
  useEffect(() => {
    const handleRouteChange = () => {
      const newRoute = getCurrentRoute();
      setCurrentRoute(newRoute);

      // Synchronize role with route
      if (newRoute === '/manager') setRole('operator');
      else if (newRoute === '/admin') setRole('admin');
      else if (newRoute === '/developer') setRole('developer');
      else if (newRoute === '/docs') setRole('docs');
      else if (newRoute === '/parking') {
        setRole('driver');
        setDriverTab('map');
      } else if (newRoute === '/bookings') {
        setRole('driver');
        setDriverTab('bookings');
      } else if (newRoute === '/pass') {
        setRole('driver');
        setDriverTab('subscriptions');
      } else if (newRoute === '/profile') {
        setRole('driver');
        setDriverTab('profile');
      } else if (newRoute === '/' || newRoute === '/dashboard') {
        setRole('driver');
        setDriverTab('home');
      }
    };

    window.addEventListener('popstate', handleRouteChange);
    window.addEventListener('spc-route-change', handleRouteChange);
    return () => {
      window.removeEventListener('popstate', handleRouteChange);
      window.removeEventListener('spc-route-change', handleRouteChange);
    };
  }, [setRole, setDriverTab]);

  // Initial user mount and sync
  useEffect(() => {
    const user = authClient.getCurrentUser();
    if (user) {
      setCurrentUser(user);
      refreshTelegramStatus(user);
    } else {
      refreshTelegramStatus(null);
    }
  }, [refreshTelegramStatus]);

  // Auth event listeners
  useEffect(() => {
    const handleLogin = (e: any) => {
      const user = e.detail?.user || authClient.getCurrentUser();
      setCurrentUser(user);
      if (user) {
        refreshTelegramStatus(user);
      }
    };

    const handleLogout = async () => {
      sessionStorage.removeItem('spc_guest_browsing');
      await authClient.logout();
      setCurrentUser(null);
      resetTelegramStateForLogout();
      setRole('driver');
      navigateTo('/login');
    };

    const handleRequestAuth = () => {
      navigateTo('/login');
    };

    window.addEventListener('spc-user-login', handleLogin);
    window.addEventListener('spc-user-logout', handleLogout);
    window.addEventListener('spc-request-auth', handleRequestAuth);
    return () => {
      window.removeEventListener('spc-user-login', handleLogin);
      window.removeEventListener('spc-user-logout', handleLogout);
      window.removeEventListener('spc-request-auth', handleRequestAuth);
    };
  }, [setRole, refreshTelegramStatus, resetTelegramStateForLogout]);

  // First-time viewing redirect: if user has no session and hasn't chosen guest mode, route to login/register panel
  useEffect(() => {
    const user = authClient.getCurrentUser();
    const isGuest = sessionStorage.getItem('spc_guest_browsing') === 'true';
    const path = window.location.pathname;
    if (!user && !isGuest && (path === '/' || path === '' || path === '/dashboard')) {
      navigateTo('/login', true);
    }
  }, []);

  // Polling for unconnected logged-in users to automatically update connection status once backend confirms
  useEffect(() => {
    if (!currentUser || (telegramSettings.enabled && telegramSettings.chatId)) return;
    const interval = setInterval(() => {
      refreshTelegramStatus(currentUser);
    }, 3000);
    return () => clearInterval(interval);
  }, [currentUser, telegramSettings.enabled, telegramSettings.chatId, refreshTelegramStatus]);

  const handleTestPrivateMessage = async () => {
    setTestStatus({ running: true });
    const res = await testTelegramConnection();
    setTestStatus({
      running: false,
      success: res.success,
      message: res.message,
    });
    setTimeout(() => {
      setTestStatus(null);
    }, 5000);
  };

  // Render view based on route
  const renderView = () => {
    switch (currentRoute) {
      case '/login':
        return (
          <LoginPage
            onAuthSuccess={(user) => {
              setCurrentUser(user);
              window.dispatchEvent(new CustomEvent('spc-user-login', { detail: { user } }));
              refreshTelegramStatus(user);
              if (user.role === 'developer') navigateTo('/developer');
              else if (user.role === 'admin') navigateTo('/admin');
              else if (user.role === 'operator') navigateTo('/manager');
              else navigateTo('/dashboard');
            }}
            onGuestContinue={() => {
              sessionStorage.setItem('spc_guest_browsing', 'true');
              navigateTo('/dashboard');
            }}
          />
        );
      case '/register':
        return (
          <RegisterPage
            onAuthSuccess={(user) => {
              setCurrentUser(user);
              window.dispatchEvent(new CustomEvent('spc-user-login', { detail: { user } }));
              refreshTelegramStatus(user);
              navigateTo('/dashboard');
            }}
            onGuestContinue={() => {
              sessionStorage.setItem('spc_guest_browsing', 'true');
              navigateTo('/dashboard');
            }}
          />
        );
      case '/forgot-password':
        return <ForgotPasswordPage />;
      case '/manager':
        return <OperatorDashboard />;
      case '/admin':
        return <AdminDashboard />;
      case '/developer':
        return (
          <DeveloperConsole
            currentUser={currentUser}
            onLogout={() => window.dispatchEvent(new CustomEvent('spc-user-logout'))}
            onRequestReauth={() => window.dispatchEvent(new CustomEvent('spc-request-auth'))}
          />
        );
      case '/docs':
        return <ArchitectureDocs />;
      case '/parking':
        return <DriverApp initialTab="map" />;
      case '/bookings':
        return <DriverApp initialTab="bookings" />;
      case '/pass':
        return <DriverApp initialTab="subscriptions" />;
      case '/profile':
        return <DriverApp initialTab="profile" />;
      case '/dashboard':
      case '/':
      default:
        // Respect current role if set to manager/admin/dev
        if (role === 'operator') return <OperatorDashboard />;
        if (role === 'admin') return <AdminDashboard />;
        if (role === 'developer') {
          return (
            <DeveloperConsole
              currentUser={currentUser}
              onLogout={() => window.dispatchEvent(new CustomEvent('spc-user-logout'))}
              onRequestReauth={() => window.dispatchEvent(new CustomEvent('spc-request-auth'))}
            />
          );
        }
        if (role === 'docs') return <ArchitectureDocs />;
        return <DriverApp initialTab="home" />;
    }
  };

  const isAuthRoute =
    currentRoute === '/login' ||
    currentRoute === '/register' ||
    currentRoute === '/forgot-password';

  return (
    <div className="h-screen h-[100dvh] max-h-screen bg-slate-50 text-slate-900 flex flex-col font-sans overflow-hidden">
      {/* Top Navigation Header */}
      {!isAuthRoute && <Header />}

      {/* Optional Dismissible Compact Telegram Prompt for Unconnected Users */}
      {!isAuthRoute && (!telegramSettings.enabled || !telegramSettings.chatId) && !isTelegramBannerCollapsed && (
        <aside
          aria-label="Telegram Connection Notice"
          className="bg-sky-50 border-b border-sky-200 px-3.5 py-2 text-xs text-slate-800 shrink-0"
        >
          <div className="max-w-7xl mx-auto flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 min-w-0">
              <MessageSquare className="w-4 h-4 text-[#0088cc] shrink-0" />
              <p className="truncate text-[11px] sm:text-xs">
                <span className="font-bold text-slate-900">Connect Telegram:</span>{' '}
                <span className="text-slate-600 hidden sm:inline">Receive instant gate passes &amp; 15m expiry warnings</span>
              </p>
            </div>
            <div className="flex items-center gap-1.5 shrink-0">
              <button
                type="button"
                onClick={() => setIsTelegramModalOpen(true)}
                className="px-2.5 py-1 bg-[#0088cc] hover:bg-[#0077b5] text-white text-[10px] sm:text-xs font-bold rounded-lg transition cursor-pointer"
              >
                Connect
              </button>
              <button
                type="button"
                onClick={() => setIsTelegramBannerCollapsed(true)}
                className="p-1 text-slate-400 hover:text-slate-700 text-xs cursor-pointer ml-1"
                title="Dismiss"
              >
                ✕
              </button>
            </div>
          </div>
        </aside>
      )}

      {/* Main App Viewport */}
      <main className={isAuthRoute ? "flex-1 overflow-y-auto" : "flex-1 min-h-0 relative overflow-hidden"}>
        {renderView()}
      </main>

      {/* Driver Telegram Desktop-Only Quick Status (Hidden on mobile to never obstruct bottom navigation) */}
      {!isAuthRoute && role === 'driver' && (
        <aside
          aria-label="Telegram Alerts Status"
          className="hidden lg:flex fixed bottom-20 right-6 z-30 transition-all"
        >
          {isTelegramBannerCollapsed ? (
            <button
              type="button"
              onClick={() => setIsTelegramBannerCollapsed(false)}
              className="bg-white/95 backdrop-blur-md border border-slate-200/90 shadow-xl rounded-full px-3 py-1.5 flex items-center gap-2 hover:bg-slate-50 transition cursor-pointer"
              title="Expand Driver Telegram Status"
            >
              <div className="w-5 h-5 rounded-full bg-[#0088cc]/15 text-[#0088cc] flex items-center justify-center shrink-0">
                <MessageSquare className="w-3 h-3" />
              </div>
              <span className="text-[11px] font-bold text-slate-800">
                {telegramSettings.enabled && telegramSettings.chatId ? 'Telegram Linked' : 'Telegram Alerts'}
              </span>
              <span className={`w-2 h-2 rounded-full ${telegramSettings.enabled && telegramSettings.chatId ? 'bg-emerald-500' : 'bg-amber-500'}`} />
            </button>
          ) : (
            <div className="bg-white/95 backdrop-blur-md border border-slate-200/90 shadow-xl rounded-2xl p-3 flex flex-col gap-2 max-w-xs transition-all hover:shadow-2xl">
              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-2">
                  <div className="w-7 h-7 rounded-lg bg-[#0088cc]/15 text-[#0088cc] flex items-center justify-center shrink-0">
                    <MessageSquare className="w-4 h-4" />
                  </div>
                  <div className="leading-tight">
                    <div className="text-[11px] font-bold text-slate-900 flex items-center gap-1.5">
                      <span>Driver Telegram</span>
                      <span
                        className={`text-[9px] px-1.5 py-0.2 rounded-full font-bold ${
                          telegramSettings.enabled && telegramSettings.chatId
                            ? 'bg-emerald-100 text-emerald-700'
                            : 'bg-amber-100 text-amber-800'
                        }`}
                      >
                        {telegramSettings.enabled && telegramSettings.chatId ? '1-on-1 Linked' : 'Not Linked'}
                      </span>
                    </div>
                    <div className="text-[10px] text-slate-500 truncate max-w-[150px]">
                      {telegramSettings.chatId ? `Chat: ${telegramSettings.chatId}` : 'Direct Alerts · No group'}
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => setIsTelegramModalOpen(true)}
                    className="text-[11px] font-bold text-[#0088cc] hover:underline px-1 py-0.5"
                  >
                    {telegramSettings.chatId ? 'Change' : 'Link'}
                  </button>
                  <button
                    type="button"
                    onClick={() => setIsTelegramBannerCollapsed(true)}
                    className="text-slate-400 hover:text-slate-700 p-1 text-xs font-bold leading-none"
                    title="Minimize widget"
                  >
                    ✕
                  </button>
                </div>
              </div>

              {/* Test Private Message Action */}
              <div className="flex items-center gap-1.5 pt-1 border-t border-slate-100">
                {telegramSettings.chatId ? (
                  <button
                    type="button"
                    disabled={testStatus?.running}
                    onClick={handleTestPrivateMessage}
                    className="w-full py-1.5 px-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-[10px] font-bold flex items-center justify-center gap-1.5 transition disabled:opacity-40 cursor-pointer"
                  >
                    <Send className="w-3 h-3" />
                    <span>{testStatus?.running ? 'Sending...' : 'Test Private Alert'}</span>
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => setIsTelegramModalOpen(true)}
                    className="w-full py-1.5 px-2.5 rounded-xl bg-[#0088cc] hover:bg-[#0077b5] text-white text-[10px] font-bold flex items-center justify-center gap-1.5 transition cursor-pointer"
                  >
                    <MessageSquare className="w-3 h-3" />
                    <span>Link Telegram for Live Alerts</span>
                  </button>
                )}
              </div>

              {testStatus?.message && (
                <div
                  className={`text-[10px] p-1.5 rounded-lg border font-medium flex items-center gap-1 ${
                    testStatus.success
                      ? 'bg-emerald-50 text-emerald-900 border-emerald-200'
                      : 'bg-rose-50 text-rose-900 border-rose-200'
                  }`}
                >
                  {testStatus.success ? (
                    <CheckCircle2 className="w-3 h-3 text-emerald-600 shrink-0" />
                  ) : (
                    <AlertTriangle className="w-3 h-3 text-rose-600 shrink-0" />
                  )}
                  <span className="truncate">{testStatus.message}</span>
                </div>
              )}
            </div>
          )}
        </aside>
      )}

      {/* 1-Time Telegram Link Modal */}
      <TelegramLinkModal
        isOpen={isTelegramModalOpen}
        onClose={() => setIsTelegramModalOpen(false)}
        userRole="driver"
      />
    </div>
  );
}

const RAW_GOOGLE_MAPS_API_KEY =
  (import.meta.env.VITE_GOOGLE_MAPS_API_KEY as string | undefined)?.trim() || '';
const GOOGLE_MAPS_API_KEY =
  RAW_GOOGLE_MAPS_API_KEY &&
  RAW_GOOGLE_MAPS_API_KEY !== 'your_key_here' &&
  RAW_GOOGLE_MAPS_API_KEY !== 'your_google_maps_api_key_here'
    ? RAW_GOOGLE_MAPS_API_KEY
    : '';

export default function App() {
  const [gmpQuotaExceeded, setGmpQuotaExceeded] = useState(
    Boolean((window as any).__gmpQuotaExceeded)
  );

  useEffect(() => {
    const handleQuotaExceeded = (ev: Event) => {
      const reason = (ev as CustomEvent)?.detail?.reason;
      (window as any).__gmpMapsFailed = true;
      if (!reason || reason === 'quota') {
        setGmpQuotaExceeded(true);
      }
    };
    window.addEventListener('gmp-quota-exceeded', handleQuotaExceeded);
    return () => window.removeEventListener('gmp-quota-exceeded', handleQuotaExceeded);
  }, []);

  return (
    <>
      {gmpQuotaExceeded && (
        <div className="bg-amber-50 border-b border-amber-200 text-amber-900 px-4 py-2.5 text-xs md:text-sm text-center sticky top-0 z-50 shadow-sm">
          <span>
            Google Maps Platform quota reached. If you are the app owner, visit{' '}
            <a
              href="https://developers.google.com/maps/ai/ai-studio?utm_campaign=gmp_mcp_codeassist_v1_aistudio#quota_exceeded_errors"
              target="_blank"
              rel="noopener noreferrer"
              className="underline font-semibold text-amber-950 hover:text-amber-800"
            >
              maps developer site
            </a>{' '}
            for instructions to update your account.
          </span>
        </div>
      )}
      {GOOGLE_MAPS_API_KEY ? (
        <APIProvider
          apiKey={GOOGLE_MAPS_API_KEY}
          libraries={['places', 'marker']}
          language="en"
          region="KH"
          onError={() => {
            (window as any).__gmpMapsFailed = true;
            window.dispatchEvent(
              new CustomEvent('gmp-quota-exceeded', { detail: { reason: 'script_error' } })
            );
          }}
        >
          <ParkingProvider>
            <AppContent />
          </ParkingProvider>
        </APIProvider>
      ) : (
        <ParkingProvider>
          <AppContent />
        </ParkingProvider>
      )}
    </>
  );
}
