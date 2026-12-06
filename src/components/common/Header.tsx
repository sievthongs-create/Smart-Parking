import React, { useState, useEffect } from 'react';
import { useParking } from '../../context/ParkingContext';
import { DriverTab } from '../../types';
import {
  MapPin,
  Home,
  Map as MapIcon,
  Calendar,
  Ticket,
  IdCard,
  User,
  Shield,
  SlidersHorizontal,
  Bell,
  Menu,
  X,
  ChevronDown,
  LayoutDashboard,
  Cpu,
  FileCode,
  ArrowLeft,
  ChevronRight,
  MessageSquare,
  CreditCard,
  Server,
  Lock,
  LogOut
} from 'lucide-react';
import { authClient, AuthUser } from '../../services/authClient';
import { navigateTo } from '../../services/router';

export const Header: React.FC = () => {
  const {
    role,
    setRole,
    driverTab,
    setDriverTab,
    setOperatorTab,
    lang,
    setLang,
    currency,
    setCurrency,
    userLocation,
    setIsLocationModalOpen,
    activeBooking,
    unreadNotificationCount,
    userSubscription,
    setIsNotificationsOpen,
    telegramSettings,
    setIsTelegramModalOpen,
    t
  } = useParking();

  const [isAdminDropdownOpen, setIsAdminDropdownOpen] = useState(false);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [currentUser, setCurrentUser] = useState<AuthUser | null>(() => authClient.getCurrentUser());

  useEffect(() => {
    const handleLogin = (e: any) => {
      setCurrentUser(e.detail?.user || authClient.getCurrentUser());
    };
    const handleLogout = () => {
      setCurrentUser(null);
    };
    window.addEventListener('spc-user-login', handleLogin);
    window.addEventListener('spc-user-logout', handleLogout);
    return () => {
      window.removeEventListener('spc-user-login', handleLogin);
      window.removeEventListener('spc-user-logout', handleLogout);
    };
  }, []);

  const navLinks: { id: DriverTab; label: string; icon: React.ReactNode }[] = [
    { id: 'home', label: t.navHome || 'Home', icon: <Home className="w-4 h-4" /> },
    { id: 'map', label: t.navFindParking || 'Find Parking', icon: <MapIcon className="w-4 h-4" /> },
    { id: 'bookings', label: t.navMyBookings || 'My Bookings', icon: <Ticket className="w-4 h-4" /> },
    { id: 'subscriptions', label: t.navPass || 'Pass', icon: <IdCard className="w-4 h-4" /> },
    { id: 'profile', label: t.navProfile || 'Profile', icon: <User className="w-4 h-4" /> },
  ];

  const handleNavClick = (tabId: DriverTab) => {
    setRole('driver');
    setDriverTab(tabId);
    setIsNotificationsOpen(false);
    setIsMobileMenuOpen(false);
    if (tabId === 'map') {
      navigateTo('/parking');
    } else if (tabId === 'navigation') {
      navigateTo('/navigation');
    } else if (tabId === 'bookings') {
      navigateTo('/bookings');
    } else if (tabId === 'subscriptions') {
      navigateTo('/pass');
    } else if (tabId === 'profile') {
      navigateTo('/profile');
    } else {
      navigateTo('/dashboard');
    }
  };

  const isOperatorMode = role === 'operator' || role === 'admin' || role === 'docs' || role === 'developer';

  return (
    <header className="bg-white/98 backdrop-blur-md border-b border-slate-200/90 text-slate-900 sticky top-0 z-50 transition-colors shadow-2xs">
      <div className="max-w-7xl mx-auto px-3 sm:px-6">
        <div className="flex items-center justify-between h-13 sm:h-15 gap-2 sm:gap-4">
          
          {/* Zone 1: Logo & Brand */}
          <div className="flex items-center gap-2 shrink-0">
            <button
              onClick={() => handleNavClick('home')}
              className="flex items-center gap-2 text-left group cursor-pointer focus:outline-hidden"
              aria-label="ParkEase Home"
            >
              <div className="w-8 h-8 rounded-xl bg-white border border-slate-200/80 overflow-hidden flex items-center justify-center shadow-xs group-hover:opacity-90 transition shrink-0">
                <img
                  src="/assets/logo-white.png?v=2"
                  alt="Smart Parking"
                  className="w-full h-full object-contain bg-white"
                />
              </div>
              <div className="leading-none">
                <span className="text-base sm:text-lg font-black tracking-tight text-slate-900 block">
                  ParkEase
                </span>
                <span className="hidden sm:block text-[9px] font-bold text-[#0F2A4A] uppercase tracking-wider">
                  {lang === 'kh' ? 'ចំណតរថយន្តឆ្លាតវៃ' : 'Smart Parking Cambodia'}
                </span>
              </div>
            </button>
          </div>

          {/* Zone 2: Main Driver Navigation (Desktop) */}
          {!isOperatorMode ? (
            <nav className="hidden md:flex items-center gap-1">
              {navLinks.map((item) => {
                const isActive = driverTab === item.id;
                return (
                  <button
                    key={item.id}
                    onClick={() => handleNavClick(item.id)}
                    aria-label={item.label}
                    aria-current={isActive ? 'page' : undefined}
                    className={`flex items-center gap-2 px-3 py-1.5 rounded-xl text-xs font-bold transition cursor-pointer relative min-h-[36px] ${
                      isActive
                        ? 'text-[#15803D] bg-emerald-50 font-black'
                        : 'text-[#16A34A] hover:text-[#15803D] hover:bg-emerald-50/70'
                    }`}
                  >
                    {item.icon}
                    <span>{item.label}</span>
                    {item.id === 'bookings' && activeBooking && (
                      <span className="w-1.5 h-1.5 rounded-full bg-[#16A34A] animate-pulse" />
                    )}
                    {item.id === 'subscriptions' && userSubscription?.status === 'active' && (
                      <span className="w-1.5 h-1.5 rounded-full bg-[#16A34A]" />
                    )}
                  </button>
                );
              })}
            </nav>
          ) : (
            <div className="hidden md:flex items-center gap-2">
              <span className="text-xs font-bold px-2.5 py-1 rounded-lg bg-sky-50 text-[#0F2A4A] border border-emerald-200">
                {role === 'operator'
                  ? (lang === 'kh' ? 'ច្រកគ្រប់គ្រងចំណត' : 'Facility Operator Portal')
                  : role === 'admin'
                  ? (lang === 'kh' ? 'ច្រកអភិបាល' : 'Marketplace Admin')
                  : role === 'developer'
                  ? 'Technical Developer Console'
                  : 'Architecture & Documentation'}
              </span>
              <button
                onClick={() => setRole('driver')}
                className="flex items-center gap-1.5 text-xs font-bold text-[#0F2A4A] hover:text-[#0A5C43] px-3 py-1.5 rounded-lg hover:bg-sky-50 transition cursor-pointer"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                <span>{lang === 'kh' ? 'ត្រឡប់ទៅកម្មវិធីអ្នកបើកបរ' : 'Return to Driver App'}</span>
              </button>
            </div>
          )}

          {/* Zone 3: Utilities & Language/Currency Controls */}
          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">

            {/* Live Location Button (Desktop/Tablet) */}
            <button
              onClick={() => setIsLocationModalOpen(true)}
              className="hidden lg:flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl text-xs font-bold bg-slate-100 hover:bg-slate-200/80 border border-slate-200 text-slate-700 transition cursor-pointer max-w-[150px] min-h-[34px]"
              title="Set or auto-detect current location"
            >
              <MapPin className={`w-3.5 h-3.5 shrink-0 ${userLocation?.isAutoDetected ? 'text-[#0F2A4A]' : 'text-slate-500'}`} />
              <span className="truncate text-[11px]">
                {lang === 'kh' && userLocation?.nameKh ? userLocation.nameKh : (userLocation?.name || 'Phnom Penh')}
              </span>
            </button>

            {/* Notifications Button */}
            <button
              onClick={() => {
                if (role === 'operator') {
                  setOperatorTab('notifications');
                  navigateTo('/manager');
                } else {
                  setRole('driver');
                  setIsNotificationsOpen(true);
                  navigateTo('/dashboard');
                }
              }}
              className="relative p-1.5 sm:p-2 rounded-xl bg-slate-100 hover:bg-slate-200/80 border border-slate-200 text-slate-700 transition cursor-pointer min-h-[34px] min-w-[34px] flex items-center justify-center"
              title={role === 'operator' ? 'Facility Notifications & Telegram' : 'Notifications & Alerts'}
              aria-label="Notifications"
            >
              <Bell className="w-4 h-4 text-slate-700" />
              {unreadNotificationCount > 0 && (
                <span className="absolute -top-1 -right-1 w-3.5 h-3.5 rounded-full bg-rose-600 text-white text-[9px] font-bold flex items-center justify-center animate-pulse">
                  {unreadNotificationCount > 9 ? '9+' : unreadNotificationCount}
                </span>
              )}
            </button>

            {/* Currency Toggle */}
            <button
              onClick={() => setCurrency(currency === 'USD' ? 'KHR' : 'USD')}
              className="px-2 py-1 rounded-xl text-[11px] font-bold tabular-nums bg-slate-100 hover:bg-slate-200/80 border border-slate-200 text-slate-700 transition cursor-pointer min-h-[34px]"
              title="Switch currency between USD and Cambodian Riel (KHR)"
            >
              {currency === 'USD' ? '$' : '៛'}
            </button>

            {/* Language Switcher */}
            <div className="flex items-center bg-slate-100 rounded-xl p-0.5 border border-slate-200 text-[11px] min-h-[34px]">
              <button
                onClick={() => setLang('en')}
                className={`px-1.5 sm:px-2 py-1 rounded-lg font-bold transition cursor-pointer ${
                  lang === 'en'
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-500 hover:text-slate-800'
                }`}
              >
                EN
              </button>
              <button
                onClick={() => setLang('kh')}
                className={`px-1.5 sm:px-2 py-1 rounded-lg font-bold transition cursor-pointer ${
                  lang === 'kh'
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-500 hover:text-slate-800'
                }`}
              >
                KH
              </button>
            </div>

            {/* Telegram Bot Connection Button */}
            <button
              onClick={() => setIsTelegramModalOpen(true)}
              className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl text-xs font-bold border transition cursor-pointer min-h-[34px] ${
                telegramSettings?.enabled && telegramSettings?.chatId
                  ? 'bg-emerald-100 text-[#15803D] border-emerald-300 hover:bg-emerald-200/70'
                  : 'bg-emerald-50 hover:bg-emerald-100 text-[#15803D] border-emerald-200'
              }`}
              title={
                telegramSettings?.enabled && telegramSettings?.chatId
                  ? `Telegram Connected (${telegramSettings.chatId})`
                  : 'Connect Telegram to receive passes & 15m expiry warnings'
              }
            >
              <MessageSquare className="w-3.5 h-3.5 text-[#16A34A]" />
              <span className="hidden sm:inline">
                {telegramSettings?.enabled && telegramSettings?.chatId ? 'Telegram Linked' : 'Telegram'}
              </span>
              <span
                className={`w-2 h-2 rounded-full ${
                  telegramSettings?.enabled && telegramSettings?.chatId ? 'bg-[#16A34A]' : 'bg-amber-400'
                }`}
              />
            </button>

            {/* Sign In / Register Button if Not Logged In, or User Badge */}
            {!currentUser ? (
              <button
                onClick={() => navigateTo('/login')}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold bg-[#16A34A] hover:bg-[#15803D] text-white shadow-xs transition cursor-pointer min-h-[34px]"
                title="Sign In or Register"
              >
                <Lock className="w-3.5 h-3.5" />
                <span className="hidden sm:inline text-white">Log In / Register</span>
                <span className="sm:hidden text-white">Log In</span>
              </button>
            ) : (
              <div className="hidden sm:flex items-center gap-1">
                <button
                  onClick={() => {
                    setRole('driver');
                    setDriverTab('profile');
                    navigateTo('/profile');
                  }}
                  className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl text-xs font-bold bg-slate-100 hover:bg-slate-200 text-slate-800 border border-slate-200 transition cursor-pointer min-h-[34px]"
                  title={`Signed in as ${currentUser.name}`}
                >
                  <div className="w-5 h-5 rounded-full bg-[#0F2A4A] text-white flex items-center justify-center text-[10px] font-black uppercase">
                    {currentUser.name ? currentUser.name.charAt(0) : 'U'}
                  </div>
                  <span className="truncate max-w-[80px]">{currentUser.name.split(' ')[0]}</span>
                </button>
              </div>
            )}

            {/* Facility Management Dropdown for Staff & Admins (Desktop) */}
            <div className="relative hidden md:block">
              <button
                onClick={() => setIsAdminDropdownOpen(!isAdminDropdownOpen)}
                className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl text-xs font-bold border transition cursor-pointer min-h-[34px] ${
                  isOperatorMode
                    ? 'bg-[#0F2A4A] text-white border-emerald-700 shadow-xs'
                    : 'bg-slate-100 hover:bg-slate-200/80 text-slate-700 border-slate-200'
                }`}
                title="Management Portals & Workspaces"
              >
                <Shield className="w-3.5 h-3.5" />
                <span className="hidden lg:inline">{isOperatorMode ? (t.adminActive || 'Workspace Active') : (t.facilityAdmin || 'Portals')}</span>
                <ChevronDown className="w-3 h-3 opacity-70" />
              </button>

              {isAdminDropdownOpen && (
                <div
                  className="absolute right-0 mt-2 w-64 bg-white rounded-2xl shadow-xl border border-slate-200 py-1.5 z-50 text-xs animate-in fade-in"
                  onClick={() => setIsAdminDropdownOpen(false)}
                >
                  <div className="px-3 py-1.5 text-[10px] uppercase font-bold text-slate-400 border-b border-slate-100">
                    Commercial Workspaces
                  </div>
                  
                  {/* Operator Workspace */}
                  <button
                    onClick={() => {
                      const user = authClient.getCurrentUser();
                      if (user && (user.role === 'operator' || user.role === 'admin' || user.role === 'developer')) {
                        setRole('operator');
                        setOperatorTab('overview');
                        navigateTo('/manager');
                      } else {
                        navigateTo('/manager');
                        window.dispatchEvent(new CustomEvent('spc-request-auth', { detail: { targetRole: 'operator' } }));
                      }
                      setIsAdminDropdownOpen(false);
                    }}
                    className="w-full px-3 py-2 text-left font-bold text-slate-700 hover:bg-sky-50 hover:text-[#0F2A4A] flex items-center gap-2 cursor-pointer"
                  >
                    <LayoutDashboard className="w-4 h-4 text-[#0F2A4A]" />
                    <div>
                      <span className="block font-bold">Operator Workspace</span>
                      <span className="block text-[10px] font-normal text-slate-400">Manage bays, capacity & staff</span>
                    </div>
                  </button>

                  {/* Marketplace Admin */}
                  <button
                    onClick={() => {
                      const user = authClient.getCurrentUser();
                      if (user && (user.role === 'admin' || user.role === 'developer')) {
                        setRole('admin');
                        navigateTo('/admin');
                      } else {
                        navigateTo('/admin');
                        window.dispatchEvent(new CustomEvent('spc-request-auth', { detail: { targetRole: 'admin' } }));
                      }
                      setIsAdminDropdownOpen(false);
                    }}
                    className="w-full px-3 py-2 text-left font-bold text-slate-700 hover:bg-sky-50 hover:text-[#0F2A4A] flex items-center justify-between cursor-pointer"
                  >
                    <div className="flex items-center gap-2">
                      <Shield className="w-4 h-4 text-[#0F2A4A]" />
                      <div>
                        <span className="block font-bold">Marketplace Admin</span>
                        <span className="block text-[10px] font-normal text-slate-400">Users, disputes, revenue & reports</span>
                      </div>
                    </div>
                  </button>

                  {/* Telegram Hub */}
                  <button
                    onClick={() => {
                      setRole('operator');
                      setOperatorTab('notifications');
                      navigateTo('/manager');
                      setIsAdminDropdownOpen(false);
                    }}
                    className="w-full px-3 py-2 text-left font-bold text-slate-700 hover:bg-sky-50 hover:text-sky-700 flex items-center justify-between cursor-pointer"
                  >
                    <div className="flex items-center gap-2">
                      <MessageSquare className="w-4 h-4 text-sky-600" />
                      <span>Telegram Bot & Alerts</span>
                    </div>
                    {unreadNotificationCount > 0 && (
                      <span className="px-1.5 py-0.2 rounded-full text-[10px] font-bold bg-rose-500 text-white">
                        {unreadNotificationCount}
                      </span>
                    )}
                  </button>

                  {/* Technical Developer Console */}
                  <button
                    onClick={() => {
                      const user = authClient.getCurrentUser();
                      if (user && user.role === 'developer') {
                        setRole('developer');
                        navigateTo('/developer');
                      } else {
                        navigateTo('/developer');
                        window.dispatchEvent(new CustomEvent('spc-request-auth', { detail: { targetRole: 'developer' } }));
                      }
                      setIsAdminDropdownOpen(false);
                    }}
                    className="w-full px-3 py-2 text-left font-bold text-slate-700 hover:bg-slate-100 flex items-center justify-between cursor-pointer"
                  >
                    <div className="flex items-center gap-2">
                      <Server className="w-4 h-4 text-slate-600" />
                      <span>Technical Developer Console</span>
                    </div>
                    <span className="text-[9px] font-bold px-1.5 py-0.5 rounded bg-slate-100 text-slate-700">Internal</span>
                  </button>

                  {/* Architecture & Docs */}
                  <button
                    onClick={() => {
                      setRole('docs');
                      navigateTo('/docs');
                      setIsAdminDropdownOpen(false);
                    }}
                    className="w-full px-3 py-2 text-left font-bold text-slate-700 hover:bg-slate-100 flex items-center gap-2 cursor-pointer"
                  >
                    <FileCode className="w-4 h-4 text-slate-600" />
                    <span>Architecture & API Docs</span>
                  </button>

                  {/* Active Authenticated Session & Sign Out */}
                  {(() => {
                    const activeUser = authClient.getCurrentUser();
                    if (!activeUser) return null;
                    return (
                      <div className="pt-2 mt-1 border-t border-slate-100 px-3 py-2 bg-slate-50 rounded-b-xl">
                        <div className="flex items-center justify-between mb-1.5">
                          <span className="text-[10px] uppercase font-bold text-slate-400">Active Identity</span>
                          <span className="text-[9px] font-mono px-1.5 py-0.5 rounded bg-emerald-100 text-emerald-800 font-bold capitalize">
                            {activeUser.role}
                          </span>
                        </div>
                        <div className="font-bold text-xs text-slate-900 truncate">{activeUser.name}</div>
                        <div className="text-[10px] text-slate-500 font-mono truncate">{activeUser.email}</div>
                        <button
                          type="button"
                          onClick={() => {
                            window.dispatchEvent(new CustomEvent('spc-user-logout'));
                            setIsAdminDropdownOpen(false);
                          }}
                          className="mt-2 w-full py-1.5 px-2 bg-rose-50 hover:bg-rose-100 text-rose-700 font-bold rounded-lg text-xs flex items-center justify-center gap-1.5 transition cursor-pointer"
                        >
                          <LogOut className="w-3.5 h-3.5" />
                          <span>Sign Out Current Account</span>
                        </button>
                      </div>
                    );
                  })()}

                  {isOperatorMode && (
                    <div className="pt-1 border-t border-slate-100">
                      <button
                        onClick={() => {
                          setRole('driver');
                          setIsAdminDropdownOpen(false);
                        }}
                        className="w-full px-3 py-2 text-left font-bold text-[#0F2A4A] hover:bg-sky-50 flex items-center gap-2 cursor-pointer"
                      >
                        <ArrowLeft className="w-4 h-4" />
                        <span>{t.returnToDriverView || 'Return to Driver View'}</span>
                      </button>
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* Mobile Hamburger Button */}
            <button
              onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
              className="md:hidden p-2 rounded-xl text-slate-600 hover:text-slate-900 hover:bg-slate-100 transition cursor-pointer min-h-[44px] min-w-[44px] flex items-center justify-center"
              aria-label="Toggle navigation menu"
            >
              {isMobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>

        {/* Mobile Navigation Drawer */}
        {isMobileMenuOpen && (
          <div className="md:hidden py-3 border-t border-slate-100 space-y-1">
            {navLinks.map((item) => {
              const isActive = driverTab === item.id && !isOperatorMode;
              const isPass = item.id === 'subscriptions';
              return (
                <button
                  key={item.id}
                  onClick={() => handleNavClick(item.id)}
                  aria-label={item.label}
                  aria-current={isActive ? 'page' : undefined}
                  className={`w-full flex items-center justify-between px-3.5 py-3 rounded-xl text-xs font-bold transition cursor-pointer min-h-[44px] ${
                    isActive
                      ? 'text-[#15803D] bg-emerald-50 font-black'
                      : 'text-[#16A34A] hover:bg-emerald-50/70'
                  }`}
                >
                  <div className="flex items-center gap-2.5">
                    {item.icon}
                    <span>{item.label}</span>
                  </div>
                  {item.id === 'bookings' && activeBooking && (
                    <span className="w-2 h-2 rounded-full bg-[#16A34A] animate-pulse" />
                  )}
                  {item.id === 'subscriptions' && userSubscription?.status === 'active' && (
                    <span className="w-2 h-2 rounded-full bg-[#16A34A]" />
                  )}
                </button>
              );
            })}

            {/* Mobile Notifications item */}
            <button
              onClick={() => {
                if (role === 'operator') {
                  setOperatorTab('notifications');
                  navigateTo('/manager');
                } else {
                  setRole('driver');
                  setIsNotificationsOpen(true);
                  navigateTo('/dashboard');
                }
                setIsMobileMenuOpen(false);
              }}
              aria-label="Notifications"
              className="w-full flex items-center justify-between px-3.5 py-3 rounded-xl text-xs font-bold transition cursor-pointer min-h-[44px] text-slate-600 hover:bg-slate-50"
            >
              <div className="flex items-center gap-2.5">
                <Bell className="w-4 h-4 text-slate-600" />
                <span>{lang === 'kh' ? 'ការជូនដំណឹង' : 'Notifications & Alerts'}</span>
              </div>
              {unreadNotificationCount > 0 && (
                <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-rose-500 text-white">
                  {unreadNotificationCount > 9 ? '9+' : unreadNotificationCount}
                </span>
              )}
            </button>

            <div className="pt-2 border-t border-slate-100 flex items-center justify-between px-3">
              <button
                onClick={() => {
                  setIsLocationModalOpen(true);
                  setIsMobileMenuOpen(false);
                }}
                className="text-xs font-bold text-slate-700 flex items-center gap-1.5 py-2 min-h-[44px]"
              >
                <MapPin className="w-3.5 h-3.5 text-[#0F2A4A]" />
                <span className="truncate max-w-[180px]">
                  {lang === 'kh' && userLocation?.nameKh ? userLocation.nameKh : (userLocation?.name || 'Phnom Penh')}
                </span>
              </button>

              <button
                onClick={() => {
                  const user = authClient.getCurrentUser();
                  if (user && user.role === 'operator') {
                    setRole('operator');
                    setOperatorTab('overview');
                  } else {
                    window.dispatchEvent(new CustomEvent('spc-request-auth', { detail: { targetRole: 'operator' } }));
                  }
                  setIsMobileMenuOpen(false);
                }}
                className="text-xs font-bold text-[#0F2A4A] px-3 py-2 rounded-xl bg-sky-50 min-h-[44px] flex items-center"
              >
                {t.facilityAdmin || 'Operator Portal'}
              </button>
            </div>
            {/* Mobile Auth Button */}
            {!currentUser ? (
              <div className="pt-2 px-3 border-t border-slate-100">
                <button
                  onClick={() => {
                    setIsMobileMenuOpen(false);
                    navigateTo('/login');
                  }}
                  className="w-full py-2.5 px-3 rounded-xl bg-[#16A34A] hover:bg-[#15803D] text-white font-bold text-xs flex items-center justify-center gap-2 cursor-pointer shadow-xs"
                >
                  <Lock className="w-4 h-4" />
                  <span>Log In or Register</span>
                </button>
              </div>
            ) : (
              <div className="pt-2 px-3 border-t border-slate-100 flex items-center justify-between">
                <div className="flex items-center gap-2 min-w-0">
                  <div className="w-7 h-7 rounded-full bg-[#0F2A4A] text-white flex items-center justify-center text-xs font-bold uppercase">
                    {currentUser.name ? currentUser.name.charAt(0) : 'U'}
                  </div>
                  <div className="min-w-0">
                    <div className="text-xs font-bold text-slate-900 truncate">{currentUser.name}</div>
                    <div className="text-[10px] text-slate-500 font-mono truncate">{currentUser.email}</div>
                  </div>
                </div>
                <button
                  onClick={() => {
                    setIsMobileMenuOpen(false);
                    window.dispatchEvent(new CustomEvent('spc-user-logout'));
                  }}
                  className="text-xs font-bold text-rose-600 hover:text-rose-700 px-2.5 py-1 bg-rose-50 rounded-lg cursor-pointer"
                >
                  Sign Out
                </button>
              </div>
            )}
          </div>
        )}
      </div>
    </header>
  );
};
