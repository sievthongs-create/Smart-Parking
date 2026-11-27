import React, { useState } from 'react';
import {
  Shield,
  Lock,
  Mail,
  KeyRound,
  AlertCircle,
  CheckCircle2,
  X,
  Loader2,
  UserCheck,
  Server,
  Building2,
  Car
} from 'lucide-react';
import { authClient, AuthUser, DemoAccount } from '../../services/authClient';

interface RoleAuthModalProps {
  isOpen: boolean;
  onClose: () => void;
  targetRole?: 'developer' | 'admin' | 'operator' | 'driver';
  onAuthSuccess: (user: AuthUser) => void;
}

export const RoleAuthModal: React.FC<RoleAuthModalProps> = ({
  isOpen,
  onClose,
  targetRole = 'developer',
  onAuthSuccess,
}) => {
  const [activeRole, setActiveRole] = useState<'developer' | 'admin' | 'operator' | 'driver'>(targetRole);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [demoAccounts, setDemoAccounts] = useState<DemoAccount[]>([]);
  const [isResetting, setIsResetting] = useState(false);
  const [successNotice, setSuccessNotice] = useState<string | null>(null);

  React.useEffect(() => {
    setActiveRole(targetRole);
  }, [targetRole]);

  React.useEffect(() => {
    if (isOpen) {
      authClient.getDemoAccounts().then((accounts) => {
        setDemoAccounts(accounts);
        // Pre-fill target role email if available
        const matched = accounts.find((a) => a.role === activeRole);
        if (matched) {
          setEmail(matched.email);
        }
      });
    }
  }, [isOpen, activeRole]);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    setErrorMessage(null);
    setSuccessNotice(null);

    const result = await authClient.login(email, password);
    setIsLoading(false);

    if (!result.success || !result.user) {
      setErrorMessage(result.error || 'Authentication rejected by security server');
      return;
    }

    onAuthSuccess(result.user);
    onClose();
  };

  const selectDemoAccount = (acc: DemoAccount) => {
    setEmail(acc.email);
    setPassword('');
    setErrorMessage(null);
    if (['developer', 'admin', 'operator', 'driver'].includes(acc.role)) {
      setActiveRole(acc.role as any);
    }
  };

  const handleResetDemoAccounts = async () => {
    setIsResetting(true);
    setErrorMessage(null);
    const res = await authClient.resetDemoAccounts();
    setIsResetting(false);

    if (res.success) {
      setSuccessNotice(res.message || 'Demo accounts and rate limits reset to pristine state.');
      const accounts = await authClient.getDemoAccounts();
      setDemoAccounts(accounts);
      const matched = accounts.find((a) => a.role === activeRole);
      if (matched) {
        setEmail(matched.email);
      }
      setTimeout(() => setSuccessNotice(null), 4000);
    } else {
      setErrorMessage(res.error || 'Failed to reset demo accounts');
    }
  };

  const getRoleBadge = (role: string) => {
    switch (role) {
      case 'developer':
        return { label: 'System Owner & Developer', bg: 'bg-rose-100 text-rose-800 border-rose-300', icon: <Server className="w-3.5 h-3.5" /> };
      case 'admin':
        return { label: 'Marketplace Administrator', bg: 'bg-emerald-100 text-emerald-800 border-emerald-300', icon: <Shield className="w-3.5 h-3.5" /> };
      case 'operator':
        return { label: 'Parking Operator', bg: 'bg-indigo-100 text-indigo-800 border-indigo-300', icon: <Building2 className="w-3.5 h-3.5" /> };
      case 'driver':
      default:
        return { label: 'Driver Account', bg: 'bg-blue-100 text-blue-800 border-blue-300', icon: <Car className="w-3.5 h-3.5" /> };
    }
  };

  const activeBadge = getRoleBadge(activeRole);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/70 backdrop-blur-xs animate-in fade-in">
      <div className="bg-white w-full max-w-md rounded-2xl shadow-2xl border border-slate-200 overflow-hidden flex flex-col">
        
        {/* Header */}
        <div className="bg-slate-900 text-white p-5 flex items-center justify-between border-b border-slate-800">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-slate-800 border border-slate-700 flex items-center justify-center text-emerald-400">
              <Lock className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-bold text-sm text-white">Server Authentication Required</h3>
              <p className="text-xs text-slate-400">Strict Server-Enforced Access Control</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content */}
        <div className="p-6 space-y-5">
          <div className="p-3 bg-slate-50 border border-slate-200 rounded-xl text-xs space-y-1">
            <div className="flex items-center justify-between">
              <span className="text-slate-500 font-semibold">Target Privilege Level:</span>
              <span className={`inline-flex items-center gap-1.5 px-2 py-0.5 rounded-md text-[11px] font-bold border ${activeBadge.bg}`}>
                {activeBadge.icon}
                <span>{activeBadge.label}</span>
              </span>
            </div>
            <p className="text-[11px] text-slate-600 mt-1">
              Frontend UI state does not confer access. Credentials are cryptographically validated by the Express security backend with rate-limiting and audit logging.
            </p>
          </div>

          {errorMessage && (
            <div className="p-3 bg-rose-50 border border-rose-200 rounded-xl text-xs text-rose-700 flex items-start gap-2 animate-in fade-in">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <div className="flex-1">
                <span>{errorMessage}</span>
                {errorMessage.includes('locked') && (
                  <button
                    type="button"
                    onClick={handleResetDemoAccounts}
                    className="block text-rose-900 underline font-bold mt-1 hover:text-rose-950"
                  >
                    Click to Reset Lockouts Now
                  </button>
                )}
              </div>
            </div>
          )}

          {successNotice && (
            <div className="p-3 bg-emerald-50 border border-emerald-200 rounded-xl text-xs text-emerald-800 flex items-center gap-2 animate-in fade-in">
              <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-600" />
              <span>{successNotice}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Account Email</label>
              <div className="relative">
                <Mail className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="name@smartparking.gov.kh"
                  className="w-full pl-9 pr-3 py-2 bg-white border border-slate-300 rounded-xl text-xs focus:ring-2 focus:ring-emerald-500 focus:outline-hidden"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Server Password</label>
              <div className="relative">
                <KeyRound className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
                <input
                  type="password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••••••"
                  className="w-full pl-9 pr-3 py-2 bg-white border border-slate-300 rounded-xl text-xs focus:ring-2 focus:ring-emerald-500 focus:outline-hidden"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={isLoading}
              className="w-full py-2.5 px-4 bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs rounded-xl transition flex items-center justify-center gap-2 cursor-pointer shadow-md disabled:opacity-50"
            >
              {isLoading ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>Validating with Security Server...</span>
                </>
              ) : (
                <>
                  <UserCheck className="w-4 h-4" />
                  <span>Authorize & Acquire Session Token</span>
                </>
              )}
            </button>
          </form>

          {/* Quick Sandbox Preset Selector */}
          {demoAccounts.length > 0 && (
            <div className="pt-4 border-t border-slate-100">
              <div className="flex items-center justify-between mb-2">
                <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                  Sandbox Identity Presets
                </span>
                <button
                  type="button"
                  onClick={handleResetDemoAccounts}
                  disabled={isResetting}
                  className="text-[10px] text-emerald-700 hover:text-emerald-900 font-bold underline cursor-pointer"
                >
                  {isResetting ? 'Resetting...' : 'Reset Lockouts'}
                </button>
              </div>
              <div className="grid grid-cols-2 gap-2">
                {demoAccounts.map((acc) => (
                  <button
                    key={acc.email}
                    type="button"
                    onClick={() => selectDemoAccount(acc)}
                    className={`p-2.5 rounded-xl text-left border transition text-xs cursor-pointer ${
                      email.toLowerCase() === acc.email.toLowerCase()
                        ? 'border-emerald-500 bg-emerald-50/60 font-semibold ring-1 ring-emerald-500/30'
                        : 'border-slate-200 hover:bg-slate-50 text-slate-600'
                    }`}
                  >
                    <div className="font-bold text-[11px] text-slate-900 truncate">{acc.name}</div>
                    <div className="text-[10px] text-emerald-700 font-medium capitalize mt-0.5">{acc.role}</div>
                    <div className="text-[9px] text-slate-400 font-mono truncate mt-0.5">{acc.email}</div>
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="bg-slate-50 px-6 py-3 border-t border-slate-100 flex items-center justify-between text-[11px] text-slate-500">
          <span>Bearer token session</span>
          <button
            type="button"
            onClick={handleResetDemoAccounts}
            disabled={isResetting}
            className="text-[10px] text-slate-500 hover:text-slate-800 font-mono hover:underline cursor-pointer"
          >
            {isResetting ? 'Resetting...' : 'Clear Rate Limits'}
          </button>
        </div>
      </div>
    </div>
  );
};
