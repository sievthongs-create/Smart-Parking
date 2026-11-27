import React, { useState } from 'react';
import { useParking } from '../../context/ParkingContext';
import {
  Wallet,
  CreditCard,
  PlusCircle,
  ArrowUpRight,
  ArrowDownLeft,
  QrCode,
  ShieldCheck,
  CheckCircle2,
  Smartphone
} from 'lucide-react';

export const DriverWallet: React.FC = () => {
  const { currency, setCurrency, t, driverWallet, setDriverWallet } = useParking();
  const [showTopUpModal, setShowTopUpModal] = useState<boolean>(false);

  const balanceUsd = driverWallet.balance;
  const balanceKhr = Math.round(balanceUsd * 4000);

  const formatMoney = (usd: number) => {
    if (currency === 'KHR') {
      return `${Math.round(usd * 4000).toLocaleString()} ៛`;
    }
    return `$${usd.toFixed(2)}`;
  };

  const handleTopUp = (amount: number) => {
    setDriverWallet((prev) => ({
      ...prev,
      balance: Math.round((prev.balance + amount) * 100) / 100
    }));
    setShowTopUpModal(false);
  };

  return (
    <div className="p-4 sm:p-6 max-w-2xl mx-auto space-y-6">
      <div>
        <h2 className="text-xl sm:text-2xl font-bold text-slate-900">{t.tabPayments}</h2>
        <p className="text-xs text-slate-500">Connected Cambodian digital wallets and payment methods</p>
      </div>

      {/* Cambodian Smart Mobility Digital Card */}
      <div className="bg-gradient-to-tr from-blue-700 via-indigo-700 to-slate-900 text-white rounded-3xl p-6 shadow-xl relative overflow-hidden space-y-6">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-lg bg-white/20 backdrop-blur-md flex items-center justify-center font-bold text-white">
              P
            </div>
            <span className="text-xs font-bold tracking-wider uppercase text-blue-200">
              Cambodia Mobility Pass
            </span>
          </div>
          <span className="text-[11px] font-mono text-emerald-300">
            Active · Bakong Linked
          </span>
        </div>

        <div>
          <span className="text-xs text-blue-200 block">Available Smart Parking Balance</span>
          <div className="text-3xl sm:text-4xl font-mono tabular-nums font-black text-white mt-1">
            ${balanceUsd.toFixed(2)}{' '}
            <span className="text-sm font-sans font-normal text-blue-200">
              (≈ {balanceKhr.toLocaleString()} KHR)
            </span>
          </div>
        </div>

        <div className="flex items-center justify-between pt-2 border-t border-white/10 text-xs">
          <div>
            <span className="text-[10px] text-blue-300 uppercase block font-medium">User Plate</span>
            <span className="font-mono font-bold">2BL-8888 PHNOM PENH</span>
          </div>
          <button
            onClick={() => setShowTopUpModal(true)}
            className="flex items-center gap-1.5 px-4 py-2 rounded-xl bg-white text-blue-800 font-bold hover:bg-blue-50 transition shadow cursor-pointer"
          >
            <PlusCircle className="w-4 h-4 text-blue-600" />
            <span>Top Up</span>
          </button>
        </div>
      </div>

      {/* Linked Cambodian Payment Methods */}
      <div className="space-y-3">
        <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500">
          Saved Payment Methods
        </h3>

        <div className="space-y-2">
          {/* Bakong KHQR */}
          <div className="bg-white rounded-2xl p-4 border border-slate-200 flex items-center justify-between shadow-sm">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-rose-600 flex items-center justify-center text-xs font-black text-white">
                KH
              </div>
              <div>
                <h4 className="font-bold text-slate-900 text-sm">NBC Bakong KHQR</h4>
                <p className="text-xs text-slate-500">Linked to National Bank of Cambodia</p>
              </div>
            </div>
            <span className="text-xs font-semibold text-emerald-600">
              Default Gateway
            </span>
          </div>

          {/* ABA Mobile */}
          <div className="bg-white rounded-2xl p-4 border border-slate-200 flex items-center justify-between shadow-sm">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-[#00486D] flex items-center justify-center text-xs font-black text-white">
                ABA
              </div>
              <div>
                <h4 className="font-bold text-slate-900 text-sm">ABA PAY (ABA Bank)</h4>
                <p className="text-xs text-slate-500">Account •••• 9102</p>
              </div>
            </div>
            <span className="text-xs font-medium text-slate-400">Connected</span>
          </div>

          {/* Wing Bank */}
          <div className="bg-white rounded-2xl p-4 border border-slate-200 flex items-center justify-between shadow-sm">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-[#80B600] flex items-center justify-center text-xs font-black text-white">
                W
              </div>
              <div>
                <h4 className="font-bold text-slate-900 text-sm">Wing Money Bank</h4>
                <p className="text-xs text-slate-500">Wallet 096 •••• 888</p>
              </div>
            </div>
            <span className="text-xs font-medium text-slate-400">Connected</span>
          </div>
        </div>
      </div>

      {/* Top up modal */}
      {showTopUpModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-sm">
          <div className="bg-white rounded-3xl p-6 max-w-sm w-full space-y-4 shadow-2xl border border-slate-200 animate-in zoom-in-95">
            <h4 className="text-lg font-bold text-slate-900">Top Up Smart Balance</h4>
            <p className="text-xs text-slate-500">
              Choose an amount to top up using Bakong KHQR or ABA Mobile:
            </p>

            <div className="grid grid-cols-3 gap-2">
              {[5, 10, 20].map((amt) => (
                <button
                  key={amt}
                  onClick={() => handleTopUp(amt)}
                  className="py-3 px-2 rounded-xl border border-blue-200 bg-blue-50/50 hover:bg-blue-100 text-blue-700 font-bold text-sm transition cursor-pointer"
                >
                  +${amt}
                </button>
              ))}
            </div>

            <button
              onClick={() => setShowTopUpModal(false)}
              className="w-full py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-semibold text-xs transition cursor-pointer"
            >
              Cancel
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
