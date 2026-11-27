import React, { useState, useEffect } from 'react';
import {
  X,
  ChevronLeft,
  Eye,
  EyeOff,
  CheckCircle2,
  Lock,
  Mail,
  Smartphone,
  Calendar,
  User,
  Camera,
  Car,
  ShieldCheck,
  Sparkles,
  ArrowRight,
  Clock,
  MapPin,
  Check,
  ChevronDown,
  Loader2,
  AlertCircle
} from 'lucide-react';
import confetti from 'canvas-confetti';
import { authClient } from '../../services/authClient';

export type AuthFlowScreen =
  | 'splash'
  | 'welcome'
  | 'onboarding_1'
  | 'onboarding_2'
  | 'onboarding_3'
  | 'lets_you_in'
  | 'create_account'
  | 'fill_profile'
  | 'login'
  | 'forgot_password'
  | 'otp_verify'
  | 'create_new_password'
  | 'congratulations';

interface ParkirAuthFlowModalProps {
  isOpen: boolean;
  onClose: () => void;
  initialScreen?: AuthFlowScreen;
  onSuccessComplete: (userData: { name: string; email: string; phone: string }) => void;
}

export const ParkirAuthFlowModal: React.FC<ParkirAuthFlowModalProps> = ({
  isOpen,
  onClose,
  initialScreen = 'welcome',
  onSuccessComplete
}) => {
  const [currentScreen, setCurrentScreen] = useState<AuthFlowScreen>(initialScreen);
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(true);

  // Form states
  const [email, setEmail] = useState('driver@smartparking.kh');
  const [password, setPassword] = useState('');
  const [loginError, setLoginError] = useState<string | null>(null);
  const [isAuthenticating, setIsAuthenticating] = useState(false);
  const [fullName, setFullName] = useState('Andrew Ainsley');
  const [nickname, setNickname] = useState('Andrew');
  const [dob, setDob] = useState('12/24/1995');
  const [phone, setPhone] = useState('+1 111 467 378 399');
  const [gender, setGender] = useState('Male');
  const [selectedResetMethod, setSelectedResetMethod] = useState<'sms' | 'email'>('sms');
  const [otpCode, setOtpCode] = useState<string[]>(['8', '5', '', '']);
  const [newPassword, setNewPassword] = useState('••••••••••••');
  const [confirmPassword, setConfirmPassword] = useState('••••••••••••');
  const [resendTimer, setResendTimer] = useState(55);

  useEffect(() => {
    if (initialScreen) {
      setCurrentScreen(initialScreen);
    }
  }, [initialScreen, isOpen]);

  // Resend countdown timer
  useEffect(() => {
    if (currentScreen === 'otp_verify' && resendTimer > 0) {
      const timer = setTimeout(() => setResendTimer((prev) => prev - 1), 1000);
      return () => clearTimeout(timer);
    }
  }, [currentScreen, resendTimer]);

  const triggerConfetti = () => {
    try {
      confetti({
        particleCount: 80,
        spread: 70,
        origin: { y: 0.6 }
      });
    } catch {
      // safe fallback
    }
  };

  if (!isOpen) return null;

  const handleNumpadPress = (digit: string) => {
    const emptyIndex = otpCode.findIndex((d) => d === '');
    if (emptyIndex !== -1) {
      const next = [...otpCode];
      next[emptyIndex] = digit;
      setOtpCode(next);
    }
  };

  const handleNumpadDelete = () => {
    const lastFilledIndex = [...otpCode].reverse().findIndex((d) => d !== '');
    if (lastFilledIndex !== -1) {
      const targetIndex = 3 - lastFilledIndex;
      const next = [...otpCode];
      next[targetIndex] = '';
      setOtpCode(next);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/70 backdrop-blur-sm overflow-y-auto">
      {/* Device Frame Window */}
      <div className="relative w-full max-w-[390px] h-[780px] max-h-[92vh] bg-white rounded-[40px] shadow-2xl overflow-hidden border-[6px] border-slate-800 flex flex-col select-none animate-in fade-in zoom-in-95 duration-200">
        
        {/* Dynamic Island / Top Speaker Notch */}
        <div className="absolute top-2.5 left-1/2 -translate-x-1/2 w-28 h-5 bg-black rounded-full z-40 flex items-center justify-center">
          <div className="w-2.5 h-2.5 bg-slate-900 rounded-full border border-slate-700 ml-auto mr-3"></div>
        </div>

        {/* Close Modal Overlay Button */}
        <button
          onClick={onClose}
          className="absolute top-4 right-4 z-40 w-8 h-8 rounded-full bg-slate-900/10 hover:bg-slate-900/20 text-slate-700 flex items-center justify-center transition cursor-pointer"
          title="Exit Walkthrough"
        >
          <X className="w-4 h-4" />
        </button>

        {/* ========================================================================= */}
        {/* SCREEN 1: SPLASH */}
        {/* ========================================================================= */}
        {currentScreen === 'splash' && (
          <div
            onClick={() => setCurrentScreen('welcome')}
            className="w-full h-full bg-[#4338CA] text-white flex flex-col items-center justify-center p-6 cursor-pointer relative"
          >
            <div className="flex flex-col items-center space-y-4">
              <div className="w-24 h-24 rounded-3xl bg-white/10 backdrop-blur-md border border-white/20 flex items-center justify-center shadow-2xl relative">
                <span className="text-6xl font-black tracking-tighter text-white">P</span>
                <span className="w-4 h-4 rounded-full bg-white absolute bottom-4 right-4"></span>
              </div>
            </div>
            <div className="absolute bottom-16 flex items-center gap-1.5">
              <div className="w-2 h-2 rounded-full bg-white animate-ping"></div>
              <div className="w-2 h-2 rounded-full bg-white/80 animate-pulse"></div>
              <div className="w-2 h-2 rounded-full bg-white/50"></div>
            </div>
          </div>
        )}

        {/* ========================================================================= */}
        {/* SCREEN 2: WELCOME TO PARKIR */}
        {/* ========================================================================= */}
        {currentScreen === 'welcome' && (
          <div className="w-full h-full relative flex flex-col justify-end bg-slate-950 text-white">
            <img
              src="/src/assets/images/hero_parking_building_1793253328981.jpg"
              alt="Smart parking building and area"
              className="absolute inset-0 w-full h-full object-cover object-center"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-black via-black/40 to-black/20" />

            <div className="relative z-10 p-6 space-y-4 pb-8">
              <div className="space-y-2">
                <p className="text-lg font-medium text-amber-400">Welcome to 👋</p>
                <h1 className="text-4xl font-extrabold tracking-tight text-white">Parkir</h1>
                <p className="text-sm text-slate-300 leading-relaxed max-w-[280px]">
                  The best parking app of the century for all people in the world.
                </p>
              </div>

              <button
                onClick={() => setCurrentScreen('onboarding_1')}
                className="w-full h-13 rounded-full bg-[#4338CA] hover:bg-[#3730A3] text-white font-bold text-sm shadow-xl shadow-indigo-600/30 transition flex items-center justify-center cursor-pointer"
              >
                Continue
              </button>
            </div>
          </div>
        )}

        {/* ========================================================================= */}
        {/* SCREEN 3: ONBOARDING 1 - FIND PARKING */}
        {/* ========================================================================= */}
        {currentScreen === 'onboarding_1' && (
          <div className="w-full h-full flex flex-col justify-between p-6 pt-12 bg-white text-slate-900">
            <div className="flex-1 flex flex-col items-center justify-center space-y-6">
              {/* Illustration container */}
              <div className="w-56 h-56 rounded-3xl bg-[#EEF2FF] border border-[#E0E7FF] p-4 flex flex-col items-center justify-center shadow-inner relative overflow-hidden">
                <div className="absolute inset-0 opacity-20 bg-[radial-gradient(#4338CA_1px,transparent_1px)] [background-size:16px_16px]"></div>
                <div className="w-16 h-16 rounded-2xl bg-[#4338CA] text-white flex items-center justify-center shadow-lg relative z-10">
                  <MapPin className="w-8 h-8" />
                </div>
                <div className="mt-3 text-center relative z-10">
                  <span className="text-xs font-bold text-[#4338CA] px-3 py-1 bg-white rounded-full shadow-sm">
                    GPS Smart Radar
                  </span>
                </div>
              </div>

              <div className="text-center space-y-2 max-w-[280px]">
                <h2 className="text-2xl font-black text-slate-900 leading-tight">
                  Find Parking Places Around You Easily
                </h2>
                <p className="text-xs text-slate-500 leading-relaxed">
                  Locate vacant lots in real-time, check rates, and reserve before you arrive.
                </p>
              </div>

              {/* Dots indicator */}
              <div className="flex items-center gap-1.5 pt-2">
                <div className="w-7 h-2 rounded-full bg-[#4338CA]"></div>
                <div className="w-2 h-2 rounded-full bg-slate-200"></div>
                <div className="w-2 h-2 rounded-full bg-slate-200"></div>
              </div>
            </div>

            <div className="space-y-2 pt-4">
              <button
                onClick={() => setCurrentScreen('onboarding_2')}
                className="w-full h-12 rounded-full bg-[#4338CA] hover:bg-[#3730A3] text-white font-bold text-sm shadow-md transition cursor-pointer"
              >
                Next
              </button>
              <button
                onClick={() => setCurrentScreen('lets_you_in')}
                className="w-full py-2 text-xs font-bold text-slate-500 hover:text-slate-800 transition cursor-pointer"
              >
                Skip
              </button>
            </div>
          </div>
        )}

        {/* ========================================================================= */}
        {/* SCREEN 4: ONBOARDING 2 - BOOK & PAY */}
        {/* ========================================================================= */}
        {currentScreen === 'onboarding_2' && (
          <div className="w-full h-full flex flex-col justify-between p-6 pt-12 bg-white text-slate-900">
            <div className="flex-1 flex flex-col items-center justify-center space-y-6">
              <div className="w-56 h-56 rounded-3xl bg-[#EEF2FF] border border-[#E0E7FF] p-4 flex flex-col items-center justify-center shadow-inner relative overflow-hidden">
                <div className="w-16 h-16 rounded-2xl bg-[#4338CA] text-white flex items-center justify-center shadow-lg relative z-10">
                  <Lock className="w-8 h-8" />
                </div>
                <div className="mt-3 text-center relative z-10">
                  <span className="text-xs font-bold text-[#4338CA] px-3 py-1 bg-white rounded-full shadow-sm">
                    Bakong KHQR & Card
                  </span>
                </div>
              </div>

              <div className="text-center space-y-2 max-w-[280px]">
                <h2 className="text-2xl font-black text-slate-900 leading-tight">
                  Book and Pay Parking Quickly & Safely
                </h2>
                <p className="text-xs text-slate-500 leading-relaxed">
                  Seamless contactless digital check-in with guaranteed spot reservations.
                </p>
              </div>

              {/* Dots indicator */}
              <div className="flex items-center gap-1.5 pt-2">
                <div className="w-2 h-2 rounded-full bg-slate-200"></div>
                <div className="w-7 h-2 rounded-full bg-[#4338CA]"></div>
                <div className="w-2 h-2 rounded-full bg-slate-200"></div>
              </div>
            </div>

            <div className="space-y-2 pt-4">
              <button
                onClick={() => setCurrentScreen('onboarding_3')}
                className="w-full h-12 rounded-full bg-[#4338CA] hover:bg-[#3730A3] text-white font-bold text-sm shadow-md transition cursor-pointer"
              >
                Next
              </button>
              <button
                onClick={() => setCurrentScreen('lets_you_in')}
                className="w-full py-2 text-xs font-bold text-slate-500 hover:text-slate-800 transition cursor-pointer"
              >
                Skip
              </button>
            </div>
          </div>
        )}

        {/* ========================================================================= */}
        {/* SCREEN 5: ONBOARDING 3 - EXTEND TIME */}
        {/* ========================================================================= */}
        {currentScreen === 'onboarding_3' && (
          <div className="w-full h-full flex flex-col justify-between p-6 pt-12 bg-white text-slate-900">
            <div className="flex-1 flex flex-col items-center justify-center space-y-6">
              <div className="w-56 h-56 rounded-3xl bg-[#EEF2FF] border border-[#E0E7FF] p-4 flex flex-col items-center justify-center shadow-inner relative overflow-hidden">
                <div className="w-16 h-16 rounded-2xl bg-[#4338CA] text-white flex items-center justify-center shadow-lg relative z-10">
                  <Clock className="w-8 h-8" />
                </div>
                <div className="mt-3 text-center relative z-10">
                  <span className="text-xs font-bold text-[#4338CA] px-3 py-1 bg-white rounded-full shadow-sm">
                    1-Tap Extension
                  </span>
                </div>
              </div>

              <div className="text-center space-y-2 max-w-[280px]">
                <h2 className="text-2xl font-black text-slate-900 leading-tight">
                  Extend Parking Time As You Need
                </h2>
                <p className="text-xs text-slate-500 leading-relaxed">
                  Never rush back. Add extra hours remotely straight from your phone.
                </p>
              </div>

              {/* Dots indicator */}
              <div className="flex items-center gap-1.5 pt-2">
                <div className="w-2 h-2 rounded-full bg-slate-200"></div>
                <div className="w-2 h-2 rounded-full bg-slate-200"></div>
                <div className="w-7 h-2 rounded-full bg-[#4338CA]"></div>
              </div>
            </div>

            <div className="space-y-2 pt-4">
              <button
                onClick={() => setCurrentScreen('lets_you_in')}
                className="w-full h-12 rounded-full bg-[#4338CA] hover:bg-[#3730A3] text-white font-bold text-sm shadow-md transition cursor-pointer"
              >
                Get Started
              </button>
            </div>
          </div>
        )}

        {/* ========================================================================= */}
        {/* SCREEN 6: LET'S YOU IN */}
        {/* ========================================================================= */}
        {currentScreen === 'lets_you_in' && (
          <div className="w-full h-full flex flex-col justify-between p-6 pt-12 bg-white text-slate-900 overflow-y-auto">
            <div className="space-y-6">
              <button
                onClick={() => setCurrentScreen('onboarding_3')}
                className="p-1 rounded-full text-slate-700 hover:bg-slate-100 cursor-pointer"
              >
                <ChevronLeft className="w-6 h-6" />
              </button>

              <div className="text-center space-y-1">
                <div className="w-14 h-14 mx-auto rounded-2xl bg-[#EEF2FF] text-[#4338CA] flex items-center justify-center font-black text-2xl mb-2">
                  P
                </div>
                <h1 className="text-3xl font-black text-slate-900">Let's you in</h1>
              </div>

              {/* Social Login Buttons */}
              <div className="space-y-2.5 pt-2">
                <button
                  onClick={() => setCurrentScreen('fill_profile')}
                  className="w-full h-12 rounded-2xl border border-slate-200 hover:bg-slate-50 font-bold text-xs flex items-center justify-center gap-3 text-slate-800 transition cursor-pointer shadow-sm"
                >
                  <span className="w-5 h-5 rounded-full bg-blue-600 text-white font-bold flex items-center justify-center text-xs">f</span>
                  <span>Continue with Facebook</span>
                </button>

                <button
                  onClick={() => setCurrentScreen('fill_profile')}
                  className="w-full h-12 rounded-2xl border border-slate-200 hover:bg-slate-50 font-bold text-xs flex items-center justify-center gap-3 text-slate-800 transition cursor-pointer shadow-sm"
                >
                  <span className="text-base">🌐</span>
                  <span>Continue with Google</span>
                </button>

                <button
                  onClick={() => setCurrentScreen('fill_profile')}
                  className="w-full h-12 rounded-2xl border border-slate-200 hover:bg-slate-50 font-bold text-xs flex items-center justify-center gap-3 text-slate-800 transition cursor-pointer shadow-sm"
                >
                  <span className="text-base"></span>
                  <span>Continue with Apple</span>
                </button>
              </div>

              <div className="flex items-center gap-3 py-1">
                <div className="flex-1 h-px bg-slate-200"></div>
                <span className="text-xs font-medium text-slate-400">or</span>
                <div className="flex-1 h-px bg-slate-200"></div>
              </div>

              <button
                onClick={() => setCurrentScreen('login')}
                className="w-full h-12 rounded-full bg-[#4338CA] hover:bg-[#3730A3] text-white font-bold text-xs shadow-md transition cursor-pointer"
              >
                Sign in with password
              </button>
            </div>

            <div className="text-center pt-4">
              <p className="text-xs text-slate-500">
                Don't have an account?{' '}
                <button
                  onClick={() => setCurrentScreen('create_account')}
                  className="text-[#4338CA] font-bold hover:underline cursor-pointer"
                >
                  Sign up
                </button>
              </p>
            </div>
          </div>
        )}

        {/* ========================================================================= */}
        {/* SCREEN 7: CREATE ACCOUNT */}
        {/* ========================================================================= */}
        {currentScreen === 'create_account' && (
          <div className="w-full h-full flex flex-col justify-between p-6 pt-10 bg-white text-slate-900 overflow-y-auto">
            <div className="space-y-5">
              <button
                onClick={() => setCurrentScreen('lets_you_in')}
                className="p-1 rounded-full text-slate-700 hover:bg-slate-100 cursor-pointer"
              >
                <ChevronLeft className="w-6 h-6" />
              </button>

              <div className="space-y-1">
                <h1 className="text-2xl font-black text-slate-900">Create your Account</h1>
              </div>

              <div className="space-y-3 pt-2">
                {/* Email Input */}
                <div className="bg-[#F8FAFC] rounded-2xl p-3.5 border border-slate-200 flex items-center gap-2.5">
                  <Mail className="w-4 h-4 text-slate-400 shrink-0" />
                  <input
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="Email"
                    className="w-full bg-transparent border-none outline-none text-xs font-medium text-slate-900 placeholder:text-slate-400"
                  />
                </div>

                {/* Password Input */}
                <div className="bg-[#F8FAFC] rounded-2xl p-3.5 border border-slate-200 flex items-center gap-2.5">
                  <Lock className="w-4 h-4 text-slate-400 shrink-0" />
                  <input
                    type={showPassword ? 'text' : 'password'}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Password"
                    className="w-full bg-transparent border-none outline-none text-xs font-medium text-slate-900 placeholder:text-slate-400"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="text-slate-400 hover:text-slate-600 cursor-pointer"
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>

                {/* Remember Me */}
                <div className="flex items-center justify-center gap-2 pt-1">
                  <input
                    type="checkbox"
                    id="remember_create"
                    checked={rememberMe}
                    onChange={(e) => setRememberMe(e.target.checked)}
                    className="w-4 h-4 rounded text-[#4338CA] focus:ring-[#4338CA] cursor-pointer"
                  />
                  <label htmlFor="remember_create" className="text-xs font-medium text-slate-700 cursor-pointer">
                    Remember me
                  </label>
                </div>

                <button
                  onClick={() => setCurrentScreen('fill_profile')}
                  className="w-full h-12 rounded-full bg-[#4338CA] hover:bg-[#3730A3] text-white font-bold text-xs shadow-md transition cursor-pointer mt-2"
                >
                  Sign up
                </button>
              </div>

              {/* Social or divider */}
              <div className="flex items-center gap-3 pt-2">
                <div className="flex-1 h-px bg-slate-200"></div>
                <span className="text-xs text-slate-400">or continue with</span>
                <div className="flex-1 h-px bg-slate-200"></div>
              </div>

              <div className="flex justify-center items-center gap-4">
                <button
                  onClick={() => setCurrentScreen('fill_profile')}
                  className="w-12 h-12 rounded-2xl border border-slate-200 hover:bg-slate-50 flex items-center justify-center text-blue-600 font-bold text-base cursor-pointer"
                >
                  f
                </button>
                <button
                  onClick={() => setCurrentScreen('fill_profile')}
                  className="w-12 h-12 rounded-2xl border border-slate-200 hover:bg-slate-50 flex items-center justify-center text-base cursor-pointer"
                >
                  🌐
                </button>
                <button
                  onClick={() => setCurrentScreen('fill_profile')}
                  className="w-12 h-12 rounded-2xl border border-slate-200 hover:bg-slate-50 flex items-center justify-center text-base cursor-pointer"
                >
                  
                </button>
              </div>
            </div>

            <div className="text-center pt-4">
              <p className="text-xs text-slate-500">
                Already have an account?{' '}
                <button
                  onClick={() => setCurrentScreen('login')}
                  className="text-[#4338CA] font-bold hover:underline cursor-pointer"
                >
                  Sign in
                </button>
              </p>
            </div>
          </div>
        )}

        {/* ========================================================================= */}
        {/* SCREEN 8: FILL PROFILE */}
        {/* ========================================================================= */}
        {currentScreen === 'fill_profile' && (
          <div className="w-full h-full flex flex-col justify-between p-6 pt-10 bg-white text-slate-900 overflow-y-auto">
            <div className="space-y-4">
              <div className="flex items-center gap-2">
                <button
                  onClick={() => setCurrentScreen('create_account')}
                  className="p-1 rounded-full text-slate-700 hover:bg-slate-100 cursor-pointer"
                >
                  <ChevronLeft className="w-6 h-6" />
                </button>
                <h1 className="text-xl font-black text-slate-900">Fill Your Profile</h1>
              </div>

              {/* Avatar Upload */}
              <div className="flex justify-center pt-2">
                <div className="relative">
                  <img
                    src="/src/assets/images/cambodia_driver_avatar_1791127538832.jpg"
                    alt="Profile Avatar"
                    className="w-20 h-20 rounded-full object-cover ring-4 ring-[#EEF2FF] shadow-md"
                  />
                  <button className="absolute bottom-0 right-0 w-7 h-7 rounded-full bg-[#4338CA] text-white flex items-center justify-center shadow-md cursor-pointer hover:bg-[#3730A3]">
                    <Camera className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>

              {/* Profile Inputs */}
              <div className="space-y-2.5">
                <div className="bg-[#F8FAFC] rounded-2xl p-3 border border-slate-200 flex items-center gap-2">
                  <input
                    type="text"
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder="Full Name"
                    className="w-full bg-transparent border-none outline-none text-xs font-medium text-slate-900"
                  />
                </div>

                <div className="bg-[#F8FAFC] rounded-2xl p-3 border border-slate-200 flex items-center gap-2">
                  <input
                    type="text"
                    value={nickname}
                    onChange={(e) => setNickname(e.target.value)}
                    placeholder="Nickname"
                    className="w-full bg-transparent border-none outline-none text-xs font-medium text-slate-900"
                  />
                </div>

                <div className="bg-[#F8FAFC] rounded-2xl p-3 border border-slate-200 flex items-center gap-2">
                  <Calendar className="w-4 h-4 text-slate-400 shrink-0" />
                  <input
                    type="text"
                    value={dob}
                    onChange={(e) => setDob(e.target.value)}
                    placeholder="Date of Birth"
                    className="w-full bg-transparent border-none outline-none text-xs font-medium text-slate-900"
                  />
                </div>

                <div className="bg-[#F8FAFC] rounded-2xl p-3 border border-slate-200 flex items-center gap-2">
                  <Mail className="w-4 h-4 text-slate-400 shrink-0" />
                  <input
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="Email"
                    className="w-full bg-transparent border-none outline-none text-xs font-medium text-slate-900"
                  />
                </div>

                <div className="bg-[#F8FAFC] rounded-2xl p-3 border border-slate-200 flex items-center gap-2">
                  <span className="text-xs">🇰🇭 +855</span>
                  <input
                    type="text"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="Phone Number"
                    className="w-full bg-transparent border-none outline-none text-xs font-medium text-slate-900"
                  />
                </div>

                <div className="bg-[#F8FAFC] rounded-2xl p-3 border border-slate-200 flex items-center justify-between">
                  <span className="text-xs font-medium text-slate-900">{gender}</span>
                  <ChevronDown className="w-4 h-4 text-slate-400" />
                </div>
              </div>
            </div>

            <button
              onClick={() => {
                triggerConfetti();
                setCurrentScreen('congratulations');
              }}
              className="w-full h-12 rounded-full bg-[#4338CA] hover:bg-[#3730A3] text-white font-bold text-xs shadow-md transition cursor-pointer mt-4"
            >
              Continue
            </button>
          </div>
        )}

        {/* ========================================================================= */}
        {/* SCREEN 9: LOGIN TO ACCOUNT */}
        {/* ========================================================================= */}
        {currentScreen === 'login' && (
          <div className="w-full h-full flex flex-col justify-between p-6 pt-10 bg-white text-slate-900 overflow-y-auto">
            <div className="space-y-5">
              <button
                onClick={() => setCurrentScreen('lets_you_in')}
                className="p-1 rounded-full text-slate-700 hover:bg-slate-100 cursor-pointer"
              >
                <ChevronLeft className="w-6 h-6" />
              </button>

              <div className="space-y-1">
                <h1 className="text-2xl font-black text-slate-900">Login to your Account</h1>
              </div>

              <div className="space-y-3 pt-2">
                <div className="bg-[#F8FAFC] rounded-2xl p-3.5 border border-slate-200 flex items-center gap-2.5">
                  <Mail className="w-4 h-4 text-slate-400 shrink-0" />
                  <input
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="Email"
                    className="w-full bg-transparent border-none outline-none text-xs font-medium text-slate-900"
                  />
                </div>

                <div className="bg-[#F8FAFC] rounded-2xl p-3.5 border border-slate-200 flex items-center gap-2.5">
                  <Lock className="w-4 h-4 text-slate-400 shrink-0" />
                  <input
                    type={showPassword ? 'text' : 'password'}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Password"
                    className="w-full bg-transparent border-none outline-none text-xs font-medium text-slate-900"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="text-slate-400 hover:text-slate-600 cursor-pointer"
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>

                {loginError && (
                  <div className="p-3 bg-rose-50 border border-rose-200 rounded-2xl text-xs text-rose-700 flex items-start gap-2 animate-in fade-in">
                    <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                    <span className="flex-1">{loginError}</span>
                  </div>
                )}

                <div className="flex items-center justify-center gap-2 pt-1">
                  <input
                    type="checkbox"
                    id="remember_login"
                    checked={rememberMe}
                    onChange={(e) => setRememberMe(e.target.checked)}
                    className="w-4 h-4 rounded text-[#4338CA] focus:ring-[#4338CA] cursor-pointer"
                  />
                  <label htmlFor="remember_login" className="text-xs font-medium text-slate-700 cursor-pointer">
                    Remember me
                  </label>
                </div>

                <button
                  type="button"
                  disabled={isAuthenticating}
                  onClick={async () => {
                    if (!email || !password) {
                      setLoginError('Please enter both email and password.');
                      return;
                    }
                    setIsAuthenticating(true);
                    setLoginError(null);
                    const result = await authClient.login(email, password);
                    setIsAuthenticating(false);

                    if (!result.success || !result.user) {
                      setLoginError(result.error || 'Invalid email or password');
                      return;
                    }

                    triggerConfetti();
                    setFullName(result.user.name);
                    setEmail(result.user.email);
                    setCurrentScreen('congratulations');
                  }}
                  className="w-full h-12 rounded-full bg-[#4338CA] hover:bg-[#3730A3] text-white font-bold text-xs shadow-md transition cursor-pointer mt-2 flex items-center justify-center gap-2 disabled:opacity-50"
                >
                  {isAuthenticating ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      <span>Authenticating with Server...</span>
                    </>
                  ) : (
                    <span>Sign in</span>
                  )}
                </button>

                <div className="text-center pt-1">
                  <button
                    onClick={() => setCurrentScreen('forgot_password')}
                    className="text-xs font-bold text-[#4338CA] hover:underline cursor-pointer"
                  >
                    Forgot the password?
                  </button>
                </div>
              </div>

              {/* Social divider */}
              <div className="flex items-center gap-3 pt-2">
                <div className="flex-1 h-px bg-slate-200"></div>
                <span className="text-xs text-slate-400">or continue with</span>
                <div className="flex-1 h-px bg-slate-200"></div>
              </div>

              <div className="flex justify-center items-center gap-4">
                <button
                  onClick={() => setCurrentScreen('congratulations')}
                  className="w-12 h-12 rounded-2xl border border-slate-200 hover:bg-slate-50 flex items-center justify-center text-blue-600 font-bold text-base cursor-pointer"
                >
                  f
                </button>
                <button
                  onClick={() => setCurrentScreen('congratulations')}
                  className="w-12 h-12 rounded-2xl border border-slate-200 hover:bg-slate-50 flex items-center justify-center text-base cursor-pointer"
                >
                  🌐
                </button>
                <button
                  onClick={() => setCurrentScreen('congratulations')}
                  className="w-12 h-12 rounded-2xl border border-slate-200 hover:bg-slate-50 flex items-center justify-center text-base cursor-pointer"
                >
                  
                </button>
              </div>
            </div>

            <div className="text-center pt-4">
              <p className="text-xs text-slate-500">
                Don't have an account?{' '}
                <button
                  onClick={() => setCurrentScreen('create_account')}
                  className="text-[#4338CA] font-bold hover:underline cursor-pointer"
                >
                  Sign up
                </button>
              </p>
            </div>
          </div>
        )}

        {/* ========================================================================= */}
        {/* SCREEN 10: FORGOT PASSWORD */}
        {/* ========================================================================= */}
        {currentScreen === 'forgot_password' && (
          <div className="w-full h-full flex flex-col justify-between p-6 pt-10 bg-white text-slate-900 overflow-y-auto">
            <div className="space-y-4">
              <div className="flex items-center gap-2">
                <button
                  onClick={() => setCurrentScreen('login')}
                  className="p-1 rounded-full text-slate-700 hover:bg-slate-100 cursor-pointer"
                >
                  <ChevronLeft className="w-6 h-6" />
                </button>
                <h1 className="text-xl font-black text-slate-900">Forgot Password</h1>
              </div>

              {/* Graphic */}
              <div className="flex justify-center py-2">
                <div className="w-24 h-24 rounded-3xl bg-[#EEF2FF] border border-[#E0E7FF] flex items-center justify-center text-[#4338CA]">
                  <ShieldCheck className="w-12 h-12" />
                </div>
              </div>

              <p className="text-xs text-slate-500">
                Select which contact details should we use to reset your password:
              </p>

              <div className="space-y-2.5">
                {/* SMS Option */}
                <div
                  onClick={() => setSelectedResetMethod('sms')}
                  className={`p-4 rounded-2xl border-2 flex items-center gap-3 cursor-pointer transition ${
                    selectedResetMethod === 'sms'
                      ? 'border-[#4338CA] bg-[#EEF2FF]/40 ring-1 ring-[#4338CA]'
                      : 'border-slate-200 hover:bg-slate-50'
                  }`}
                >
                  <div className="w-10 h-10 rounded-full bg-[#EEF2FF] text-[#4338CA] flex items-center justify-center shrink-0">
                    <Smartphone className="w-5 h-5" />
                  </div>
                  <div>
                    <p className="text-[10px] text-slate-400 font-medium">via SMS:</p>
                    <p className="text-xs font-bold text-slate-800">+1 111 ******99</p>
                  </div>
                </div>

                {/* Email Option */}
                <div
                  onClick={() => setSelectedResetMethod('email')}
                  className={`p-4 rounded-2xl border-2 flex items-center gap-3 cursor-pointer transition ${
                    selectedResetMethod === 'email'
                      ? 'border-[#4338CA] bg-[#EEF2FF]/40 ring-1 ring-[#4338CA]'
                      : 'border-slate-200 hover:bg-slate-50'
                  }`}
                >
                  <div className="w-10 h-10 rounded-full bg-[#EEF2FF] text-[#4338CA] flex items-center justify-center shrink-0">
                    <Mail className="w-5 h-5" />
                  </div>
                  <div>
                    <p className="text-[10px] text-slate-400 font-medium">via Email:</p>
                    <p className="text-xs font-bold text-slate-800">and***@yourdomain.com</p>
                  </div>
                </div>
              </div>
            </div>

            <button
              onClick={() => setCurrentScreen('otp_verify')}
              className="w-full h-12 rounded-full bg-[#4338CA] hover:bg-[#3730A3] text-white font-bold text-xs shadow-md transition cursor-pointer mt-4"
            >
              Continue
            </button>
          </div>
        )}

        {/* ========================================================================= */}
        {/* SCREEN 11: OTP VERIFICATION WITH NUMPAD */}
        {/* ========================================================================= */}
        {currentScreen === 'otp_verify' && (
          <div className="w-full h-full flex flex-col justify-between p-6 pt-10 bg-white text-slate-900 overflow-y-auto">
            <div className="space-y-4">
              <div className="flex items-center gap-2">
                <button
                  onClick={() => setCurrentScreen('forgot_password')}
                  className="p-1 rounded-full text-slate-700 hover:bg-slate-100 cursor-pointer"
                >
                  <ChevronLeft className="w-6 h-6" />
                </button>
                <h1 className="text-xl font-black text-slate-900">Forgot Password</h1>
              </div>

              <div className="text-center space-y-1 pt-2">
                <p className="text-xs text-slate-500">
                  Code has been send to {selectedResetMethod === 'sms' ? '+1 111 ******99' : 'and***@yourdomain.com'}
                </p>
              </div>

              {/* 4-digit code boxes */}
              <div className="flex justify-center gap-3 pt-2">
                {otpCode.map((digit, idx) => (
                  <div
                    key={idx}
                    className={`w-14 h-14 rounded-2xl border-2 flex items-center justify-center text-xl font-black transition ${
                      digit ? 'border-[#4338CA] bg-[#EEF2FF] text-[#4338CA]' : 'border-slate-200 bg-slate-50 text-slate-400'
                    }`}
                  >
                    {digit}
                  </div>
                ))}
              </div>

              <div className="text-center pt-2">
                <p className="text-xs text-slate-500">
                  Resend code in <span className="font-bold text-[#4338CA]">{resendTimer}</span> s
                </p>
              </div>
            </div>

            {/* Custom On-screen Numpad */}
            <div className="space-y-3 pt-2">
              <div className="grid grid-cols-3 gap-2 max-w-[260px] mx-auto">
                {['1', '2', '3', '4', '5', '6', '7', '8', '9', '*', '0', '⌫'].map((k) => (
                  <button
                    key={k}
                    onClick={() => {
                      if (k === '⌫') {
                        handleNumpadDelete();
                      } else if (k === '*') {
                        // ignore
                      } else {
                        handleNumpadPress(k);
                      }
                    }}
                    className="h-11 rounded-2xl bg-slate-100 hover:bg-slate-200 font-bold text-sm text-slate-800 flex items-center justify-center cursor-pointer transition active:scale-95"
                  >
                    {k}
                  </button>
                ))}
              </div>

              <button
                onClick={() => setCurrentScreen('create_new_password')}
                className="w-full h-12 rounded-full bg-[#4338CA] hover:bg-[#3730A3] text-white font-bold text-xs shadow-md transition cursor-pointer"
              >
                Verify
              </button>
            </div>
          </div>
        )}

        {/* ========================================================================= */}
        {/* SCREEN 12: CREATE NEW PASSWORD */}
        {/* ========================================================================= */}
        {currentScreen === 'create_new_password' && (
          <div className="w-full h-full flex flex-col justify-between p-6 pt-10 bg-white text-slate-900 overflow-y-auto">
            <div className="space-y-4">
              <div className="flex items-center gap-2">
                <button
                  onClick={() => setCurrentScreen('otp_verify')}
                  className="p-1 rounded-full text-slate-700 hover:bg-slate-100 cursor-pointer"
                >
                  <ChevronLeft className="w-6 h-6" />
                </button>
                <h1 className="text-xl font-black text-slate-900">Create New Password</h1>
              </div>

              {/* Graphic */}
              <div className="flex justify-center py-2">
                <div className="w-24 h-24 rounded-3xl bg-[#EEF2FF] border border-[#E0E7FF] flex items-center justify-center text-[#4338CA]">
                  <Lock className="w-12 h-12" />
                </div>
              </div>

              <p className="text-xs text-slate-500">
                Create Your New Password
              </p>

              <div className="space-y-3">
                <div className="bg-[#F8FAFC] rounded-2xl p-3.5 border border-slate-200 flex items-center gap-2.5">
                  <Lock className="w-4 h-4 text-slate-400 shrink-0" />
                  <input
                    type={showPassword ? 'text' : 'password'}
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    placeholder="New Password"
                    className="w-full bg-transparent border-none outline-none text-xs font-medium text-slate-900"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="text-slate-400 hover:text-slate-600 cursor-pointer"
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>

                <div className="bg-[#F8FAFC] rounded-2xl p-3.5 border border-slate-200 flex items-center gap-2.5">
                  <Lock className="w-4 h-4 text-slate-400 shrink-0" />
                  <input
                    type={showPassword ? 'text' : 'password'}
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    placeholder="Confirm Password"
                    className="w-full bg-transparent border-none outline-none text-xs font-medium text-slate-900"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="text-slate-400 hover:text-slate-600 cursor-pointer"
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>

                <div className="flex items-center justify-center gap-2 pt-1">
                  <input
                    type="checkbox"
                    id="remember_new_pw"
                    checked={rememberMe}
                    onChange={(e) => setRememberMe(e.target.checked)}
                    className="w-4 h-4 rounded text-[#4338CA] focus:ring-[#4338CA] cursor-pointer"
                  />
                  <label htmlFor="remember_new_pw" className="text-xs font-medium text-slate-700 cursor-pointer">
                    Remember me
                  </label>
                </div>
              </div>
            </div>

            <button
              onClick={() => {
                triggerConfetti();
                setCurrentScreen('congratulations');
              }}
              className="w-full h-12 rounded-full bg-[#4338CA] hover:bg-[#3730A3] text-white font-bold text-xs shadow-md transition cursor-pointer mt-4"
            >
              Continue
            </button>
          </div>
        )}

        {/* ========================================================================= */}
        {/* SCREEN 13: CONGRATULATIONS POPUP MODAL */}
        {/* ========================================================================= */}
        {currentScreen === 'congratulations' && (
          <div className="w-full h-full flex flex-col items-center justify-center p-6 bg-slate-900/60 backdrop-blur-sm text-center">
            <div className="bg-white rounded-[32px] p-6 pt-8 w-full max-w-[320px] shadow-2xl border border-slate-100 flex flex-col items-center space-y-4 animate-in zoom-in-95 duration-200">
              <div className="w-20 h-20 rounded-full bg-[#EEF2FF] text-[#4338CA] flex items-center justify-center shadow-lg relative">
                <Check className="w-10 h-10 stroke-[3]" />
                <div className="absolute inset-0 rounded-full border-2 border-[#4338CA] animate-ping opacity-30"></div>
              </div>

              <div className="space-y-1">
                <h3 className="text-xl font-black text-slate-900">Congratulations!</h3>
                <p className="text-xs text-slate-500 leading-relaxed">
                  Your account is ready to use. You will be redirected to the Home page in a few seconds.
                </p>
              </div>

              <button
                onClick={() => {
                  onSuccessComplete({
                    name: fullName || 'Vireak Dara',
                    email: email || 'driver@smartparking.kh',
                    phone: phone || '+855 12 889 012'
                  });
                  onClose();
                }}
                className="w-full h-12 rounded-full bg-[#4338CA] hover:bg-[#3730A3] text-white font-bold text-xs shadow-md transition cursor-pointer"
              >
                Go to Homepage
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
