import React, { useState, useEffect, useMemo } from 'react';
import { SubscriptionPlanDefinition, SubscriptionPaymentMethod } from '../../types';
import { useParking } from '../../context/ParkingContext';
import {
  X,
  CheckCircle2,
  ShieldCheck,
  CreditCard,
  QrCode,
  Wallet,
  Clock,
  ArrowRight,
  AlertCircle,
  Download,
  Copy,
  Check,
  Smartphone,
} from 'lucide-react';

interface SubscriptionCheckoutModalProps {
  plan: SubscriptionPlanDefinition | null;
  isOpen: boolean;
  onClose: () => void;
  onSuccess?: () => void;
}

const KHR_PER_USD = 4000;

export const SubscriptionCheckoutModal: React.FC<SubscriptionCheckoutModalProps> = ({
  plan,
  isOpen,
  onClose,
  onSuccess,
}) => {
  const {
    processSubscriptionPurchase,
    subscriptionPayments,
    driverWallet,
    telegramSettings,
  } = useParking();

  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [selectedMethod, setSelectedMethod] = useState<SubscriptionPaymentMethod>('bakong_khqr');
  const [autoRenew, setAutoRenew] = useState<boolean>(false);
  const [isProcessing, setIsProcessing] = useState<boolean>(false);
  const [countdown, setCountdown] = useState<number>(300);
  const [cardNumber, setCardNumber] = useState<string>('4242 •••• •••• 4242');
  const [cardExpiry, setCardExpiry] = useState<string>('12/28');
  const [cardCvc, setCardCvc] = useState<string>('888');
  const [cardName, setCardName] = useState<string>(() => {
    try {
      const raw = localStorage.getItem('spc_auth_user');
      const parsed = raw ? JSON.parse(raw) : null;
      return parsed?.name || 'Sokha Chan';
    } catch {
      return 'Sokha Chan';
    }
  });
  const [confirmedSubId, setConfirmedSubId] = useState<string>('');
  const [confirmedTransactionRef, setConfirmedTransactionRef] = useState<string>('');
  const [confirmedExpiryDate, setConfirmedExpiryDate] = useState<string>('');
  const [copiedRef, setCopiedRef] = useState<boolean>(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  useEffect(() => {
    if (isOpen) {
      setStep(1);
      setErrorMessage(null);
      setIsProcessing(false);
      setCountdown(300);
      setAutoRenew(false);
      setConfirmedSubId('');
      setConfirmedTransactionRef('');
      try {
        const raw = localStorage.getItem('spc_auth_user');
        const parsed = raw ? JSON.parse(raw) : null;
        if (parsed?.name) setCardName(parsed.name);
      } catch {}
    }
  }, [isOpen, plan]);

  useEffect(() => {
    let timer: number | null = null;
    if (isOpen && step === 2 && selectedMethod === 'bakong_khqr' && countdown > 0) {
      timer = window.setInterval(() => {
        setCountdown((prev) => (prev > 0 ? prev - 1 : 0));
      }, 1000);
    }
    return () => {
      if (timer) clearInterval(timer);
    };
  }, [isOpen, step, selectedMethod, countdown]);

  const resolvedTransactionRef = useMemo(() => {
    if (confirmedSubId) {
      const matched = subscriptionPayments.find((p) => p.subscriptionId === confirmedSubId);
      if (matched?.transactionReference) return matched.transactionReference;
    }
    return confirmedTransactionRef;
  }, [confirmedSubId, confirmedTransactionRef, subscriptionPayments]);

  if (!isOpen || !plan) return null;

  const khrEquivalent = Math.round(plan.price * KHR_PER_USD).toLocaleString();

  const handleConfirmPlan = () => {
    setStep(2);
  };

  const handleCompletePayment = async () => {
    setErrorMessage(null);
    setIsProcessing(true);

    try {
      const res = await processSubscriptionPurchase({
        plan,
        paymentMethod: selectedMethod,
        autoRenew,
      });

      if (res.success && res.subscription) {
        setConfirmedSubId(res.subscription.id);
        setConfirmedTransactionRef(`SP-SUB-${res.subscription.id.slice(-6).toUpperCase()}`);
        setConfirmedExpiryDate(res.subscription.expirationDate);
        setStep(3);
        if (onSuccess) onSuccess();
      } else {
        setErrorMessage(
          res.error || 'Payment gateway failed to verify transaction. Please try another payment method.'
        );
      }
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Network error communicating with payment gateway.';
      setErrorMessage(message);
    } finally {
      setIsProcessing(false);
    }
  };

  const handleCopyRef = (ref: string) => {
    navigator.clipboard?.writeText(ref);
    setCopiedRef(true);
    setTimeout(() => setCopiedRef(false), 2000);
  };

  const handleDownloadReceipt = () => {
    const receiptText = [
      'PARKEASE CAMBODIA — SUBSCRIPTION RECEIPT',
      '========================================',
      `Transaction Ref : ${resolvedTransactionRef}`,
      `Subscription ID : ${confirmedSubId || 'N/A'}`,
      `Plan            : ${plan.name} (${plan.durationDays} Days)`,
      `Amount Paid     : $${plan.price.toFixed(2)} USD (approx. ${khrEquivalent} KHR)`,
      `Payment Method  : ${selectedMethod.replace(/_/g, ' ').toUpperCase()}`,
      `Auto-Renewal    : ${autoRenew ? 'Enabled' : 'Disabled'}`,
      `Valid Until     : ${new Date(confirmedExpiryDate).toLocaleDateString('en-US', {
        month: 'long',
        day: 'numeric',
        year: 'numeric',
      })}`,
      `Issued At       : ${new Date().toISOString()}`,
      '========================================',
      'Thank you for choosing ParkEase Pass.',
    ].join('\n');

    const blob = new Blob([receiptText], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `parkease-pass-receipt-${resolvedTransactionRef || Date.now()}.txt`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
  };

  const formatTimer = (secs: number) => {
    const m = Math.floor(secs / 60);
    const s = secs % 60;
    return `${m}:${s < 10 ? '0' : ''}${s}`;
  };

  const calculatedExpiryDate = new Date(Date.now() + plan.durationDays * 86400000).toLocaleDateString('en-US', {
    month: 'long',
    day: 'numeric',
    year: 'numeric',
  });

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="ParkEase Pass Checkout"
      className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto animate-fade-in"
    >
      <div className="bg-white rounded-2xl border border-slate-200 shadow-xl max-w-lg w-full overflow-hidden my-6">
        {/* Clean Header + 3-Step Indicator */}
        <div className="px-6 py-4 border-b border-slate-200 bg-slate-50/70 space-y-3">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-sm font-bold text-slate-900">ParkEase Pass Checkout</h3>
              <p className="text-xs text-slate-500">
                {step === 1 && 'Review plan terms and validity'}
                {step === 2 && 'Select payment gateway and authorize'}
                {step === 3 && 'Membership activated and receipt issued'}
              </p>
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close checkout"
              className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-200/60 transition-colors cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="grid grid-cols-3 gap-2 text-[11px] font-medium">
            {[
              { num: 1, label: '1. Review' },
              { num: 2, label: '2. Payment' },
              { num: 3, label: '3. Receipt' },
            ].map((s) => (
              <div
                key={s.num}
                className={`py-1.5 px-2.5 rounded-md text-center border transition-colors ${
                  step === s.num
                    ? 'bg-white border-slate-300 text-slate-900 font-semibold'
                    : step > s.num
                    ? 'bg-emerald-50 border-emerald-200 text-[#0D6B4E]'
                    : 'bg-transparent border-transparent text-slate-400'
                }`}
              >
                {s.label}
              </div>
            ))}
          </div>
        </div>

        {/* STEP 1: PLAN CONFIRMATION */}
        {step === 1 && (
          <div className="p-6 space-y-5">
            <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-2.5">
              <div className="flex items-start justify-between gap-4">
                <div>
                  <span className="text-[11px] font-medium text-[#0D6B4E]">
                    Selected Membership
                  </span>
                  <h4 className="text-lg font-bold text-slate-900 mt-0.5">{plan.name}</h4>
                </div>
                <div className="text-right">
                  <div className="text-2xl font-bold text-slate-900 font-mono tabular-nums">
                    ${plan.price.toFixed(2)}
                  </div>
                  <div className="text-[11px] text-slate-500 font-mono tabular-nums">
                    ≈ {khrEquivalent} KHR · {plan.durationDays} days
                  </div>
                </div>
              </div>
              <p className="text-xs text-slate-600 leading-relaxed">{plan.description}</p>
            </div>

            <div className="space-y-2">
              <h5 className="text-xs font-semibold text-slate-700">Included Benefits</h5>
              <div className="grid grid-cols-1 gap-1.5 text-xs text-slate-600 max-h-44 overflow-y-auto pr-1">
                {plan.features.slice(0, 6).map((feat, i) => (
                  <div key={i} className="flex items-start gap-2">
                    <CheckCircle2 className="w-3.5 h-3.5 text-[#0D6B4E] shrink-0 mt-0.5" />
                    <span>{feat}</span>
                  </div>
                ))}
              </div>
            </div>

            <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 text-xs text-slate-600 grid grid-cols-2 gap-4">
              <div>
                <span className="text-[11px] text-slate-500 block">Valid Until</span>
                <span className="font-semibold text-slate-900 font-mono tabular-nums">
                  {calculatedExpiryDate}
                </span>
              </div>
              <div className="text-right">
                <span className="text-[11px] text-slate-500 block">Billing Window</span>
                <span className="font-semibold text-slate-900 font-mono tabular-nums">
                  {plan.durationDays} Full Days
                </span>
              </div>
            </div>

            <label className="flex items-start gap-3 p-3.5 rounded-xl border border-slate-200 hover:bg-slate-50 cursor-pointer transition-colors">
              <input
                type="checkbox"
                checked={autoRenew}
                onChange={(e) => setAutoRenew(e.target.checked)}
                className="mt-0.5 h-4 w-4 rounded border-slate-300 text-[#0D6B4E] focus:ring-[#0D6B4E] cursor-pointer"
              />
              <div className="text-xs">
                <span className="font-semibold text-slate-900 block">Enable automatic renewal</span>
                <span className="text-slate-500 text-[11px]">
                  Optional. You can toggle auto-renewal anytime inside My Pass without penalty.
                </span>
              </div>
            </label>

            <button
              type="button"
              onClick={handleConfirmPlan}
              className="w-full py-3 px-4 rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-semibold text-xs transition-colors flex items-center justify-center gap-2 cursor-pointer whitespace-nowrap"
            >
              <span>Continue to Payment (${plan.price.toFixed(2)})</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        )}

        {/* STEP 2: PAYMENT GATEWAY */}
        {step === 2 && (
          <div className="p-6 space-y-5">
            <div className="flex items-baseline justify-between pb-3 border-b border-slate-200">
              <div>
                <span className="text-xs text-slate-500 block">Amount Due</span>
                <div className="flex items-baseline gap-2">
                  <span className="text-2xl font-bold text-slate-900 font-mono tabular-nums">
                    ${plan.price.toFixed(2)} USD
                  </span>
                  <span className="text-xs font-mono tabular-nums text-slate-500">
                    ({khrEquivalent} KHR)
                  </span>
                </div>
              </div>
              <span className="text-xs font-semibold text-[#0D6B4E]">
                {plan.name}
              </span>
            </div>

            <div className="space-y-2">
              <span className="text-xs font-semibold text-slate-700 block">Payment Method</span>
              <div className="grid grid-cols-2 gap-2.5">
                <button
                  type="button"
                  onClick={() => setSelectedMethod('bakong_khqr')}
                  className={`p-3 rounded-xl border text-left transition-colors flex items-center gap-3 cursor-pointer ${
                    selectedMethod === 'bakong_khqr'
                      ? 'border-[#0D6B4E] bg-emerald-50/40'
                      : 'border-slate-200 hover:border-slate-300 bg-white'
                  }`}
                >
                  <div className="w-9 h-9 rounded-lg bg-red-600 text-white flex items-center justify-center font-bold text-[11px] shrink-0">
                    KHQR
                  </div>
                  <div className="min-w-0">
                    <div className="text-xs font-semibold text-slate-900 truncate">Bakong KHQR</div>
                    <div className="text-[11px] text-slate-500 truncate">Any Cambodian bank</div>
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() => setSelectedMethod('aba_pay')}
                  className={`p-3 rounded-xl border text-left transition-colors flex items-center gap-3 cursor-pointer ${
                    selectedMethod === 'aba_pay'
                      ? 'border-[#0D6B4E] bg-emerald-50/40'
                      : 'border-slate-200 hover:border-slate-300 bg-white'
                  }`}
                >
                  <div className="w-9 h-9 rounded-lg bg-[#005F83] text-white flex items-center justify-center font-bold text-[11px] shrink-0">
                    ABA
                  </div>
                  <div className="min-w-0">
                    <div className="text-xs font-semibold text-slate-900 truncate">ABA PAY</div>
                    <div className="text-[11px] text-slate-500 truncate">Mobile approval</div>
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() => setSelectedMethod('credit_card')}
                  className={`p-3 rounded-xl border text-left transition-colors flex items-center gap-3 cursor-pointer ${
                    selectedMethod === 'credit_card'
                      ? 'border-[#0D6B4E] bg-emerald-50/40'
                      : 'border-slate-200 hover:border-slate-300 bg-white'
                  }`}
                >
                  <div className="w-9 h-9 rounded-lg bg-slate-900 text-white flex items-center justify-center shrink-0">
                    <CreditCard className="w-4 h-4" />
                  </div>
                  <div className="min-w-0">
                    <div className="text-xs font-semibold text-slate-900 truncate">Credit / Debit</div>
                    <div className="text-[11px] text-slate-500 truncate">Visa · Mastercard</div>
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() => setSelectedMethod('wallet')}
                  className={`p-3 rounded-xl border text-left transition-colors flex items-center gap-3 cursor-pointer ${
                    selectedMethod === 'wallet'
                      ? 'border-[#0D6B4E] bg-emerald-50/40'
                      : 'border-slate-200 hover:border-slate-300 bg-white'
                  }`}
                >
                  <div className="w-9 h-9 rounded-lg bg-[#0D6B4E] text-white flex items-center justify-center shrink-0">
                    <Wallet className="w-4 h-4" />
                  </div>
                  <div className="min-w-0">
                    <div className="text-xs font-semibold text-slate-900 truncate">Driver Wallet</div>
                    <div className="text-[11px] text-slate-500 font-mono tabular-nums truncate">
                      ${driverWallet.balance.toFixed(2)} avail.
                    </div>
                  </div>
                </button>
              </div>
            </div>

            {/* Selected Gateway Panel */}
            {selectedMethod === 'bakong_khqr' && (
              <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 flex flex-col sm:flex-row items-center gap-4">
                <div className="p-3 bg-white rounded-xl border border-slate-200 w-36 h-36 flex flex-col items-center justify-center shrink-0">
                  <span className="text-[9px] font-bold tracking-wider text-red-600 mb-1">BAKONG KHQR</span>
                  <QrCode className="w-24 h-24 text-slate-900" />
                </div>
                <div className="space-y-1.5 text-center sm:text-left">
                  <div className="flex items-center justify-center sm:justify-start gap-1.5 text-xs text-slate-600">
                    <Clock className="w-3.5 h-3.5 text-amber-600" />
                    <span>
                      QR expires in <strong className="font-mono tabular-nums text-slate-900">{formatTimer(countdown)}</strong>
                    </span>
                  </div>
                  <div className="text-xs font-semibold text-slate-900">ParkEase Smart Parking KH</div>
                  <p className="text-[11px] text-slate-500 leading-relaxed">
                    Scan using ABA Mobile, ACLEDA ToanChet, Wing Bank, or any Bakong-supported banking app.
                  </p>
                </div>
              </div>
            )}

            {selectedMethod === 'aba_pay' && (
              <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 flex items-center gap-3.5">
                <div className="w-10 h-10 rounded-lg bg-[#005F83] text-white flex items-center justify-center shrink-0">
                  <Smartphone className="w-5 h-5" />
                </div>
                <div>
                  <h5 className="text-xs font-bold text-slate-900">ABA PAY App Authorization</h5>
                  <p className="text-[11px] text-slate-600 mt-0.5 leading-relaxed">
                    Authorize <strong className="font-mono tabular-nums">${plan.price.toFixed(2)} USD</strong> directly inside your ABA Mobile app with PIN or Face ID.
                  </p>
                </div>
              </div>
            )}

            {selectedMethod === 'credit_card' && (
              <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-3 text-xs">
                <div>
                  <label className="text-[11px] font-medium text-slate-600 block mb-1">Cardholder Name</label>
                  <input
                    type="text"
                    value={cardName}
                    onChange={(e) => setCardName(e.target.value)}
                    className="w-full p-2.5 bg-white border border-slate-300 rounded-lg text-xs focus:ring-2 focus:ring-slate-900 outline-none"
                  />
                </div>
                <div>
                  <label className="text-[11px] font-medium text-slate-600 block mb-1">Card Number</label>
                  <input
                    type="text"
                    value={cardNumber}
                    onChange={(e) => setCardNumber(e.target.value)}
                    className="w-full p-2.5 bg-white border border-slate-300 rounded-lg font-mono tabular-nums text-xs focus:ring-2 focus:ring-slate-900 outline-none"
                  />
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="text-[11px] font-medium text-slate-600 block mb-1">Expiry</label>
                    <input
                      type="text"
                      value={cardExpiry}
                      onChange={(e) => setCardExpiry(e.target.value)}
                      className="w-full p-2.5 bg-white border border-slate-300 rounded-lg font-mono tabular-nums text-xs focus:ring-2 focus:ring-slate-900 outline-none"
                    />
                  </div>
                  <div>
                    <label className="text-[11px] font-medium text-slate-600 block mb-1">CVC</label>
                    <input
                      type="password"
                      value={cardCvc}
                      onChange={(e) => setCardCvc(e.target.value)}
                      className="w-full p-2.5 bg-white border border-slate-300 rounded-lg font-mono tabular-nums text-xs focus:ring-2 focus:ring-slate-900 outline-none"
                    />
                  </div>
                </div>
              </div>
            )}

            {selectedMethod === 'wallet' && (
              <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-2 text-xs">
                <div className="flex items-center justify-between">
                  <span className="text-slate-600">Current Wallet Balance</span>
                  <span className="font-bold font-mono tabular-nums text-slate-900">
                    ${driverWallet.balance.toFixed(2)}
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-slate-600">Pass Charge</span>
                  <span className="font-semibold font-mono tabular-nums text-slate-900">
                    -${plan.price.toFixed(2)}
                  </span>
                </div>
                <div className="pt-2 border-t border-slate-200 flex items-center justify-between font-semibold">
                  <span>Remaining Balance</span>
                  <span
                    className={`font-mono tabular-nums ${
                      driverWallet.balance >= plan.price ? 'text-[#0D6B4E]' : 'text-rose-600'
                    }`}
                  >
                    ${(driverWallet.balance - plan.price).toFixed(2)}
                  </span>
                </div>
                {driverWallet.balance < plan.price && (
                  <p className="text-[11px] text-rose-600 font-medium pt-1">
                    Insufficient wallet balance. Top up your wallet or use Bakong KHQR / ABA PAY.
                  </p>
                )}
              </div>
            )}

            {errorMessage && (
              <div className="p-3 rounded-lg bg-rose-50 border border-rose-200 text-rose-700 text-xs flex items-center gap-2">
                <AlertCircle className="w-4 h-4 shrink-0 text-rose-600" />
                <span>{errorMessage}</span>
              </div>
            )}

            <p className="text-[11px] text-slate-500 text-center">
              Sandbox Verification Mode · Simulated gateway confirmation with no actual card charge.
            </p>

            <div className="flex items-center gap-2.5">
              <button
                type="button"
                onClick={() => setStep(1)}
                disabled={isProcessing}
                className="py-2.5 px-4 rounded-xl border border-slate-200 text-slate-700 text-xs font-semibold hover:bg-slate-50 transition-colors cursor-pointer whitespace-nowrap"
              >
                Back
              </button>
              <button
                type="button"
                onClick={handleCompletePayment}
                disabled={isProcessing || (selectedMethod === 'wallet' && driverWallet.balance < plan.price)}
                className="flex-1 py-2.5 px-4 rounded-xl bg-[#0D6B4E] hover:bg-[#09533C] text-white font-semibold text-xs transition-colors cursor-pointer flex items-center justify-center gap-2 disabled:opacity-50 whitespace-nowrap"
              >
                {isProcessing ? (
                  <>
                    <div className="w-3.5 h-3.5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                    <span>Verifying Payment...</span>
                  </>
                ) : (
                  <>
                    <ShieldCheck className="w-4 h-4 shrink-0" />
                    <span>Confirm Payment (${plan.price.toFixed(2)})</span>
                  </>
                )}
              </button>
            </div>
          </div>
        )}

        {/* STEP 3: CONFIRMATION & RECEIPT */}
        {step === 3 && (
          <div className="p-6 space-y-5 text-center">
            <div className="w-12 h-12 rounded-full bg-emerald-50 border border-emerald-200 text-[#0D6B4E] flex items-center justify-center mx-auto">
              <CheckCircle2 className="w-6 h-6" />
            </div>

            <div className="space-y-1">
              <h4 className="text-lg font-bold text-slate-900">Membership Activated</h4>
              <p className="text-xs text-slate-600">
                Your {plan.name} benefits are active across all participating ParkEase facilities.
              </p>
            </div>

            <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 text-xs text-left space-y-2.5">
              <div className="flex justify-between pb-2 border-b border-slate-200">
                <span className="text-slate-500">Plan</span>
                <span className="font-semibold text-slate-900">{plan.name}</span>
              </div>
              <div className="flex justify-between pb-2 border-b border-slate-200">
                <span className="text-slate-500">Amount Paid</span>
                <span className="font-semibold font-mono tabular-nums text-slate-900">
                  ${plan.price.toFixed(2)} USD ({khrEquivalent} KHR)
                </span>
              </div>
              <div className="flex justify-between pb-2 border-b border-slate-200">
                <span className="text-slate-500">Duration</span>
                <span className="font-semibold font-mono tabular-nums text-slate-900">
                  {plan.durationDays} Days
                </span>
              </div>
              <div className="flex justify-between pb-2 border-b border-slate-200">
                <span className="text-slate-500">Valid Through</span>
                <span className="font-semibold font-mono tabular-nums text-[#0D6B4E]">
                  {new Date(confirmedExpiryDate).toLocaleDateString('en-US', {
                    month: 'long',
                    day: 'numeric',
                    year: 'numeric',
                  })}
                </span>
              </div>
              <div className="flex justify-between items-center pt-0.5">
                <span className="text-slate-500">Transaction Ref</span>
                <div className="flex items-center gap-1.5 font-mono tabular-nums text-[11px] text-slate-800 bg-white px-2 py-0.5 rounded border border-slate-200">
                  <span>{resolvedTransactionRef}</span>
                  <button
                    type="button"
                    onClick={() => handleCopyRef(resolvedTransactionRef)}
                    className="p-0.5 hover:text-slate-700 text-slate-400 cursor-pointer"
                    title="Copy transaction reference"
                  >
                    {copiedRef ? <Check className="w-3 h-3 text-[#0D6B4E]" /> : <Copy className="w-3 h-3" />}
                  </button>
                </div>
              </div>
            </div>

            {telegramSettings.enabled && (
              <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 text-slate-700 text-xs flex items-center gap-2.5 text-left">
                <Smartphone className="w-4 h-4 shrink-0 text-[#0D6B4E]" />
                <span>Receipt and expiry schedule alerts sent to your connected Telegram bot.</span>
              </div>
            )}

            <div className="flex flex-col sm:flex-row gap-2.5">
              <button
                type="button"
                onClick={handleDownloadReceipt}
                className="sm:w-auto px-4 py-2.5 rounded-xl border border-slate-200 hover:bg-slate-50 text-slate-700 font-semibold text-xs transition-colors flex items-center justify-center gap-1.5 cursor-pointer whitespace-nowrap"
              >
                <Download className="w-3.5 h-3.5" />
                <span>Download Receipt</span>
              </button>
              <button
                type="button"
                onClick={onClose}
                className="flex-1 py-2.5 px-4 rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-semibold text-xs transition-colors cursor-pointer whitespace-nowrap"
              >
                Done &amp; View My Pass
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
