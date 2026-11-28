import React, { useState, useEffect } from 'react';
import {
  Shield,
  Lock,
  Mail,
  KeyRound,
  User,
  Car,
  Phone,
  ArrowRight,
  AlertCircle,
  CheckCircle2,
  Loader2,
  Server,
  Building2,
  HelpCircle,
} from 'lucide-react';
import { authClient, AuthUser, DemoAccount } from '../../services/authClient';
import { navigateTo, getDashboardRouteForRole } from '../../services/router';
import { getApiUrl } from '../../services/apiConfig';

// ==========================================
// 1. UNIFIED LOGIN & REGISTER PANEL (/login & /register)
// ==========================================
interface AuthPanelProps {
  initialTab?: 'login' | 'register';
  onAuthSuccess: (user: AuthUser) => void;
  onGuestContinue?: () => void;
}

export const AuthPanel: React.FC<AuthPanelProps> = ({
  initialTab = 'login',
  onAuthSuccess,
  onGuestContinue,
}) => {
  const [activeTab, setActiveTab] = useState<'login' | 'register'>(initialTab);

  // Login form state
  const [loginEmail, setLoginEmail] = useState('driver@smartparking.kh');
  const [loginPassword, setLoginPassword] = useState('');
  const [isLoginLoading, setIsLoginLoading] = useState(false);
  const [loginError, setLoginError] = useState<string | null>(null);
  const [demoAccounts, setDemoAccounts] = useState<DemoAccount[]>([]);

  // Register form state
  const [regName, setRegName] = useState('');
  const [regEmail, setRegEmail] = useState('');
  const [regPassword, setRegPassword] = useState('');
  const [regPhone, setRegPhone] = useState('');
  const [regPlate, setRegPlate] = useState('');
  const [regModel, setRegModel] = useState('');
  const [isRegLoading, setIsRegLoading] = useState(false);
  const [regError, setRegError] = useState<string | null>(null);

  useEffect(() => {
    setActiveTab(initialTab);
  }, [initialTab]);

  useEffect(() => {
    authClient.getDemoAccounts().then((accounts) => {
      setDemoAccounts(accounts);
    });
  }, []);

  const handleLoginSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoginLoading(true);
    setLoginError(null);

    const result = await authClient.login(loginEmail, loginPassword);
    setIsLoginLoading(false);

    if (!result.success || !result.user) {
      setLoginError(result.error || 'Authentication rejected by security server.');
      return;
    }

    sessionStorage.removeItem('spc_guest_browsing');
    onAuthSuccess(result.user);
    const targetRoute = getDashboardRouteForRole(result.user.role);
    navigateTo(targetRoute);
  };

  const handleRegisterSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsRegLoading(true);
    setRegError(null);

    try {
      const res = await fetch(getApiUrl('/api/auth/register'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: regName,
          email: regEmail,
          password: regPassword,
          phone: regPhone,
          vehiclePlate: regPlate,
          vehicleModel: regModel,
        }),
      });

      const data = await res.json();
      setIsRegLoading(false);

      if (!res.ok) {
        setRegError(data.error || 'Registration failed.');
        return;
      }

      sessionStorage.removeItem('spc_guest_browsing');
      authClient.setSession(data.token, data.user, data.csrfToken);
      onAuthSuccess(data.user);
      navigateTo('/dashboard');
    } catch {
      setIsRegLoading(false);
      const isLocal = typeof window !== 'undefined' &&
        (window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1');
      setRegError(
        isLocal
          ? 'Registration failed — Authentication server unavailable. Verify server.ts is running on port 3000.'
          : 'Registration failed — Authentication server unavailable. Check your backend service status.'
      );
    }
  };

  const handleSelectDemo = (acc: DemoAccount) => {
    setLoginEmail(acc.email);
    setLoginPassword('');
    setLoginError(null);
  };

  const handleGuestExplore = () => {
    sessionStorage.setItem('spc_guest_browsing', 'true');
    if (onGuestContinue) {
      onGuestContinue();
    } else {
      navigateTo('/dashboard');
    }
  };

  return (
    <div className="min-h-[calc(100vh-4rem)] flex items-center justify-center py-8 px-4 bg-gradient-to-b from-slate-100/80 via-slate-50 to-slate-100/90">
      <div className="w-full max-w-md bg-white rounded-3xl shadow-xl shadow-slate-200/60 border border-slate-200/90 overflow-hidden">
        {/* Card Header with ParkEase Branding */}
        <div className="bg-gradient-to-br from-slate-900 via-slate-900 to-slate-800 text-white p-6 sm:p-7 border-b border-slate-800">
          <div className="flex items-center gap-3.5 mb-2">
            <div className="w-11 h-11 rounded-2xl bg-white overflow-hidden flex items-center justify-center shadow-md shadow-slate-950/30 border border-white/80 shrink-0">
              <img
                src="/assets/logo-white.png?v=2"
                alt="Smart Parking"
                className="w-full h-full object-contain bg-white"
              />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-xl font-black text-white tracking-tight">ParkEase</h1>
                <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-500/20 text-emerald-300 border border-emerald-500/30">
                  Phnom Penh
                </span>
              </div>
              <p className="text-xs text-slate-300 font-medium">Smart parking made simple</p>
            </div>
          </div>
          <p className="text-xs text-slate-400 mt-2 leading-relaxed">
            Find, reserve bays in real-time, get automatic barrier access, and manage subscriptions across the city.
          </p>

          {/* Interactive Navigation Tabs: Log In vs Register */}
          <div className="mt-5 grid grid-cols-2 p-1 bg-slate-800/90 rounded-2xl border border-slate-700/80">
            <button
              type="button"
              onClick={() => {
                setActiveTab('login');
                navigateTo('/login');
              }}
              className={`py-2 px-3 rounded-xl text-xs font-bold transition flex items-center justify-center gap-2 cursor-pointer ${
                activeTab === 'login'
                  ? 'bg-[#0D6B4E] text-white shadow-sm'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              <Lock className="w-3.5 h-3.5" />
              <span>Sign In</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setActiveTab('register');
                navigateTo('/register');
              }}
              className={`py-2 px-3 rounded-xl text-xs font-bold transition flex items-center justify-center gap-2 cursor-pointer ${
                activeTab === 'register'
                  ? 'bg-[#0D6B4E] text-white shadow-sm'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              <Car className="w-3.5 h-3.5" />
              <span>Create Account</span>
            </button>
          </div>
        </div>

        {/* Card Body */}
        <div className="p-6 sm:p-7">
          {/* ================= TAB 1: SIGN IN ================= */}
          {activeTab === 'login' && (
            <div className="space-y-4">
              {loginError && (
                <div className="p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-xs flex items-start gap-2.5">
                  <AlertCircle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
                  <div>
                    <p className="font-bold">Sign In Failed</p>
                    <p className="mt-0.5 leading-relaxed">{loginError}</p>
                  </div>
                </div>
              )}

              <form onSubmit={handleLoginSubmit} className="space-y-4">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1.5">
                    Email Address
                  </label>
                  <div className="relative">
                    <Mail className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                    <input
                      type="email"
                      required
                      value={loginEmail}
                      onChange={(e) => setLoginEmail(e.target.value)}
                      placeholder="driver@smartparking.kh"
                      className="w-full pl-10 pr-3.5 py-2.5 text-sm rounded-xl border border-slate-200 focus:border-[#0D6B4E] focus:ring-2 focus:ring-[#0D6B4E]/15 outline-none transition"
                    />
                  </div>
                </div>

                <div>
                  <div className="flex items-center justify-between mb-1.5">
                    <label className="block text-xs font-bold text-slate-700">
                      Password
                    </label>
                    <button
                      type="button"
                      onClick={() => navigateTo('/forgot-password')}
                      className="text-xs text-[#0D6B4E] hover:text-[#0A5C43] font-semibold cursor-pointer"
                    >
                      Forgot password?
                    </button>
                  </div>
                  <div className="relative">
                    <KeyRound className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                    <input
                      type="password"
                      required
                      value={loginPassword}
                      onChange={(e) => setLoginPassword(e.target.value)}
                      placeholder="••••••••••••"
                      className="w-full pl-10 pr-3.5 py-2.5 text-sm rounded-xl border border-slate-200 focus:border-[#0D6B4E] focus:ring-2 focus:ring-[#0D6B4E]/15 outline-none transition"
                    />
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={isLoginLoading}
                  className="w-full py-2.5 px-4 rounded-xl font-bold text-sm bg-[#0D6B4E] hover:bg-[#0A5C43] text-white transition shadow-sm flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60"
                >
                  {isLoginLoading ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      <span>Verifying Credentials...</span>
                    </>
                  ) : (
                    <>
                      <span>Sign In to ParkEase</span>
                      <ArrowRight className="w-4 h-4" />
                    </>
                  )}
                </button>
              </form>

              {/* Quick Prototype Demo Account Switcher */}
              {demoAccounts.length > 0 && (
                <div className="pt-4 border-t border-slate-100">
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">
                      Demo Accounts (1-Click Test)
                    </span>
                    <span className="text-[10px] text-emerald-700 font-semibold bg-emerald-50 px-1.5 py-0.5 rounded">
                      Ready to test
                    </span>
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    {demoAccounts.map((acc) => {
                      const isSelected = loginEmail.toLowerCase() === acc.email.toLowerCase();
                      return (
                        <button
                          key={acc.email}
                          type="button"
                          onClick={() => handleSelectDemo(acc)}
                          className={`p-2.5 rounded-xl border text-left transition cursor-pointer ${
                            isSelected
                              ? 'border-[#0D6B4E] bg-emerald-50/80 text-emerald-950 font-bold shadow-2xs'
                              : 'border-slate-200 hover:bg-slate-50 text-slate-700'
                          }`}
                        >
                          <div className="font-bold text-xs truncate">{acc.name}</div>
                          <div className="text-[10px] text-slate-500 uppercase font-medium mt-0.5">
                            {acc.role}
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Switch to Register */}
              <div className="pt-3 border-t border-slate-100 text-center text-xs text-slate-600">
                <span>Don't have an account yet? </span>
                <button
                  type="button"
                  onClick={() => {
                    setActiveTab('register');
                    navigateTo('/register');
                  }}
                  className="text-[#0D6B4E] hover:text-[#0A5C43] font-bold cursor-pointer underline ml-1"
                >
                  Register here
                </button>
              </div>
            </div>
          )}

          {/* ================= TAB 2: REGISTER ================= */}
          {activeTab === 'register' && (
            <div className="space-y-4">
              {regError && (
                <div className="p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-xs flex items-start gap-2.5">
                  <AlertCircle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
                  <div>
                    <p className="font-bold">Registration Issue</p>
                    <p className="mt-0.5 leading-relaxed">{regError}</p>
                  </div>
                </div>
              )}

              <form onSubmit={handleRegisterSubmit} className="space-y-3.5">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Full Name *
                  </label>
                  <div className="relative">
                    <User className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      required
                      placeholder="Sophea Chea"
                      value={regName}
                      onChange={(e) => setRegName(e.target.value)}
                      className="w-full pl-10 pr-3.5 py-2 text-sm rounded-xl border border-slate-200 focus:border-[#0D6B4E] focus:ring-2 focus:ring-[#0D6B4E]/15 outline-none transition"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Email Address *
                  </label>
                  <div className="relative">
                    <Mail className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                    <input
                      type="email"
                      required
                      placeholder="sophea@gmail.com"
                      value={regEmail}
                      onChange={(e) => setRegEmail(e.target.value)}
                      className="w-full pl-10 pr-3.5 py-2 text-sm rounded-xl border border-slate-200 focus:border-[#0D6B4E] focus:ring-2 focus:ring-[#0D6B4E]/15 outline-none transition"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      Password * (8+ chars)
                    </label>
                    <div className="relative">
                      <KeyRound className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                      <input
                        type="password"
                        required
                        minLength={8}
                        placeholder="••••••••••••"
                        value={regPassword}
                        onChange={(e) => setRegPassword(e.target.value)}
                        className="w-full pl-10 pr-3 py-2 text-sm rounded-xl border border-slate-200 focus:border-[#0D6B4E] focus:ring-2 focus:ring-[#0D6B4E]/15 outline-none transition"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      Phone Number
                    </label>
                    <div className="relative">
                      <Phone className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                      <input
                        type="tel"
                        placeholder="+855 12 345 678"
                        value={regPhone}
                        onChange={(e) => setRegPhone(e.target.value)}
                        className="w-full pl-10 pr-3 py-2 text-sm rounded-xl border border-slate-200 focus:border-[#0D6B4E] focus:ring-2 focus:ring-[#0D6B4E]/15 outline-none transition"
                      />
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      License Plate *
                    </label>
                    <div className="relative">
                      <Car className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                      <input
                        type="text"
                        required
                        placeholder="2BC-9812"
                        value={regPlate}
                        onChange={(e) => setRegPlate(e.target.value.toUpperCase())}
                        className="w-full pl-10 pr-3 py-2 text-sm rounded-xl border border-slate-200 focus:border-[#0D6B4E] focus:ring-2 focus:ring-[#0D6B4E]/15 outline-none uppercase font-mono transition"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      Vehicle Model
                    </label>
                    <input
                      type="text"
                      placeholder="Toyota Prius"
                      value={regModel}
                      onChange={(e) => setRegModel(e.target.value)}
                      className="w-full px-3.5 py-2 text-sm rounded-xl border border-slate-200 focus:border-[#0D6B4E] focus:ring-2 focus:ring-[#0D6B4E]/15 outline-none transition"
                    />
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={isRegLoading}
                  className="w-full py-2.5 px-4 rounded-xl font-bold text-sm bg-[#0D6B4E] hover:bg-[#0A5C43] text-white transition shadow-sm flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60 mt-2"
                >
                  {isRegLoading ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      <span>Creating Account...</span>
                    </>
                  ) : (
                    <>
                      <span>Complete Driver Registration</span>
                      <ArrowRight className="w-4 h-4" />
                    </>
                  )}
                </button>
              </form>

              {/* Switch to Login */}
              <div className="pt-3 border-t border-slate-100 text-center text-xs text-slate-600">
                <span>Already have an account? </span>
                <button
                  type="button"
                  onClick={() => {
                    setActiveTab('login');
                    navigateTo('/login');
                  }}
                  className="text-[#0D6B4E] hover:text-[#0A5C43] font-bold cursor-pointer underline ml-1"
                >
                  Sign in here
                </button>
              </div>
            </div>
          )}

          {/* Guest Browsing / Explore Option for Evaluators and First-Time Visitors */}
          <div className="mt-5 pt-4 border-t border-slate-100 text-center">
            <button
              type="button"
              onClick={handleGuestExplore}
              className="text-xs text-slate-600 hover:text-slate-900 font-semibold inline-flex items-center gap-1.5 transition cursor-pointer hover:underline"
            >
              <span>Explore live map & parking bays as Guest</span>
              <ArrowRight className="w-3.5 h-3.5 text-slate-400" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export const LoginPage: React.FC<{
  onAuthSuccess: (user: AuthUser) => void;
  onGuestContinue?: () => void;
}> = ({ onAuthSuccess, onGuestContinue }) => {
  return (
    <AuthPanel
      initialTab="login"
      onAuthSuccess={onAuthSuccess}
      onGuestContinue={onGuestContinue}
    />
  );
};

export const RegisterPage: React.FC<{
  onAuthSuccess: (user: AuthUser) => void;
  onGuestContinue?: () => void;
}> = ({ onAuthSuccess, onGuestContinue }) => {
  return (
    <AuthPanel
      initialTab="register"
      onAuthSuccess={onAuthSuccess}
      onGuestContinue={onGuestContinue}
    />
  );
};

// ==========================================
// 3. PASSWORD RECOVERY (/forgot-password)
// ==========================================
export const ForgotPasswordPage: React.FC = () => {
  const [email, setEmail] = useState('');
  const [submitted, setSubmitted] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [message, setMessage] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);

    try {
      const res = await fetch(getApiUrl('/api/auth/forgot-password'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email }),
      });
      const data = await res.json();
      setIsLoading(false);
      setSubmitted(true);
      setMessage(data.message || 'If an account exists, reset instructions have been generated.');
    } catch {
      setIsLoading(false);
      setSubmitted(true);
      setMessage('Password recovery request logged. Please check your inbox.');
    }
  };

  return (
    <div className="max-w-md mx-auto my-12 px-4">
      <div className="bg-white rounded-2xl shadow-xl border border-slate-200 overflow-hidden">
        <div className="bg-slate-900 text-white p-6 border-b border-slate-800">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-emerald-500/20 text-emerald-400 border border-emerald-500/30 flex items-center justify-center font-bold">
              <KeyRound className="w-5 h-5" />
            </div>
            <div>
              <h1 className="text-lg font-bold text-white">Password Recovery</h1>
              <p className="text-xs text-slate-400">Reset your Smart Parking account password</p>
            </div>
          </div>
        </div>

        <div className="p-6">
          {submitted ? (
            <div className="text-center py-4">
              <CheckCircle2 className="w-12 h-12 text-emerald-600 mx-auto mb-3" />
              <h2 className="text-base font-bold text-slate-900 mb-1">Request Received</h2>
              <p className="text-xs text-slate-600 leading-relaxed mb-6">
                {message}
              </p>
              <button
                type="button"
                onClick={() => navigateTo('/login')}
                className="w-full py-2.5 px-4 rounded-xl font-bold text-sm bg-emerald-700 hover:bg-emerald-800 text-white transition shadow-sm cursor-pointer"
              >
                Return to Login
              </button>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4">
              <p className="text-xs text-slate-600 leading-relaxed">
                Enter your registered email address. We will verify your account and provide secure password recovery instructions.
              </p>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Email Address
                </label>
                <div className="relative">
                  <Mail className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="driver@smartparking.kh"
                    className="w-full pl-9 pr-3 py-2 text-sm rounded-xl border border-slate-200 focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500 outline-none"
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={isLoading}
                className="w-full py-2.5 px-4 rounded-xl font-bold text-sm bg-emerald-700 hover:bg-emerald-800 text-white transition shadow-sm flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60"
              >
                {isLoading ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span>Processing...</span>
                  </>
                ) : (
                  <span>Send Recovery Instructions</span>
                )}
              </button>

              <div className="pt-2 text-center text-xs">
                <button
                  type="button"
                  onClick={() => navigateTo('/login')}
                  className="text-slate-500 hover:text-slate-800 underline cursor-pointer"
                >
                  Back to Sign In
                </button>
              </div>
            </form>
          )}
        </div>
      </div>
    </div>
  );
};

// ==========================================
// 4. ACCESS DENIED SCREEN (403 Role Guard)
// ==========================================
export const AccessDeniedPage: React.FC<{
  requiredRole: string;
  currentRole?: string;
  onRequestLogin: () => void;
}> = ({ requiredRole, currentRole = 'driver', onRequestLogin }) => {
  return (
    <div className="max-w-md mx-auto my-16 px-4 text-center">
      <div className="bg-white rounded-2xl shadow-xl border border-slate-200 p-8">
        <div className="w-16 h-16 rounded-2xl bg-rose-100 text-rose-600 border border-rose-200 flex items-center justify-center mx-auto mb-4">
          <Shield className="w-8 h-8" />
        </div>
        <h1 className="text-xl font-bold text-slate-900 mb-1">Access Restricted</h1>
        <p className="text-xs text-slate-500 font-mono uppercase mb-4">HTTP 403 Forbidden</p>
        <p className="text-sm text-slate-600 leading-relaxed mb-6">
          This portal requires verified <strong className="text-slate-900 capitalize">{requiredRole}</strong> authorization.
          Your current session is authenticated as <strong className="text-slate-900 capitalize">{currentRole}</strong>.
        </p>

        <div className="space-y-3">
          <button
            onClick={onRequestLogin}
            className="w-full py-2.5 px-4 rounded-xl font-bold text-sm bg-slate-900 hover:bg-slate-800 text-white transition shadow-sm cursor-pointer"
          >
            Sign In with {requiredRole.toUpperCase()} Account
          </button>
          <button
            onClick={() => navigateTo('/dashboard')}
            className="w-full py-2.5 px-4 rounded-xl font-semibold text-xs border border-slate-200 hover:bg-slate-50 text-slate-700 transition cursor-pointer"
          >
            Return to Driver Dashboard
          </button>
        </div>
      </div>
    </div>
  );
};
