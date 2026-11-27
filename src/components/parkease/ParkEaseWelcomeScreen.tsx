import React, { useState } from 'react';
import { Mail, ArrowRight, ShieldCheck, Sparkles, CheckCircle2 } from 'lucide-react';

interface ParkEaseWelcomeScreenProps {
  onContinue: () => void;
  onSignIn: () => void;
  onCreateAccount: () => void;
}

export const ParkEaseWelcomeScreen: React.FC<ParkEaseWelcomeScreenProps> = ({
  onContinue,
  onSignIn,
  onCreateAccount
}) => {
  const [activeSlide, setActiveSlide] = useState(0);

  const slides = [
    {
      title: 'Smart parking made simple',
      subtitle: 'Find, book and manage parking spaces anytime, anywhere.'
    },
    {
      title: 'Real-time spot availability',
      subtitle: 'Never circle the block again. See live open bays before you arrive.'
    },
    {
      title: 'Instant contactless entry',
      subtitle: 'Automatic barrier gate recognition and digital passes on your phone.'
    }
  ];

  return (
    <div className="w-full h-full flex flex-col justify-between bg-white px-6 py-6 overflow-y-auto select-none">
      {/* Status Bar simulation (only visible when in mobile view) */}
      <div className="w-full flex items-center justify-between text-xs font-semibold text-slate-800 pb-2">
        <span>9:41</span>
        <div className="flex items-center gap-1.5">
          <div className="w-4 h-2.5 border border-slate-800 rounded-xs flex items-center p-0.5">
            <div className="w-full h-full bg-slate-800 rounded-2xs"></div>
          </div>
        </div>
      </div>

      {/* Top Header: Brand Logo & Title */}
      <div className="pt-2">
        <div className="flex items-center gap-2.5">
          <div className="w-10 h-10 rounded-xl bg-[#0D6B4E] text-white flex items-center justify-center font-black text-xl shadow-md shadow-[#0D6B4E]/20">
            P
          </div>
          <span className="text-xl font-extrabold tracking-tight text-slate-900">
            ParkEase
          </span>
        </div>

        {/* Headline & Description matching Template */}
        <div className="mt-6 space-y-2">
          <h1 className="text-3xl font-extrabold text-slate-900 tracking-tight leading-tight">
            {slides[activeSlide].title}
          </h1>
          <p className="text-sm font-medium text-slate-500 leading-relaxed max-w-sm">
            {slides[activeSlide].subtitle}
          </p>
        </div>
      </div>

      {/* Center Hero Graphic: Modern Real Smart Parking Building & Facility Area */}
      <div className="my-5 flex flex-col items-center">
        <div className="relative w-full aspect-4/3 max-w-sm rounded-3xl overflow-hidden shadow-xl border border-slate-100 bg-slate-50 group">
          <img
            src="/src/assets/images/hero_parking_building_1793253328981.jpg"
            alt="ParkEase Smart Parking Facility Building"
            className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
          />
          {/* Subtle Live Badge Overlay */}
          <div className="absolute top-3 right-3 bg-white/90 backdrop-blur-md px-2.5 py-1 rounded-full flex items-center gap-1.5 shadow-sm border border-white/40">
            <span className="w-2 h-2 rounded-full bg-[#0D6B4E] animate-pulse"></span>
            <span className="text-[10px] font-bold text-slate-800 tracking-wider uppercase">Auto Barrier</span>
          </div>
        </div>

        {/* 3 Pagination Carousel Dots matching the Template */}
        <div className="flex items-center gap-2 mt-4">
          {slides.map((_, idx) => (
            <button
              key={idx}
              onClick={() => setActiveSlide(idx)}
              className={`transition-all duration-300 rounded-full cursor-pointer ${
                activeSlide === idx
                  ? 'w-6 h-2 bg-[#0D6B4E]'
                  : 'w-2 h-2 bg-slate-300 hover:bg-slate-400'
              }`}
              aria-label={`Slide ${idx + 1}`}
            />
          ))}
        </div>
      </div>

      {/* Bottom Action Area matching the Template */}
      <div className="space-y-3 pt-2">
        {/* Primary CTA: Create an account */}
        <button
          onClick={onCreateAccount}
          className="w-full py-3.5 px-4 rounded-2xl bg-[#0D6B4E] hover:bg-[#0A5C43] active:scale-[0.99] text-white font-bold text-base shadow-lg shadow-[#0D6B4E]/25 transition flex items-center justify-center gap-2 cursor-pointer"
        >
          <span>Create an account</span>
        </button>

        {/* Secondary CTA: Continue with email */}
        <button
          onClick={onSignIn}
          className="w-full py-3.5 px-4 rounded-2xl bg-white border border-slate-200 hover:border-slate-300 hover:bg-slate-50 active:scale-[0.99] text-slate-800 font-semibold text-sm transition flex items-center justify-center gap-2.5 cursor-pointer shadow-xs"
        >
          <Mail className="w-4 h-4 text-slate-600" />
          <span>Continue with email</span>
        </button>

        {/* Divider: or continue with */}
        <div className="relative flex items-center justify-center my-3">
          <div className="border-t border-slate-200 w-full"></div>
          <span className="bg-white px-3 text-xs font-medium text-slate-400 whitespace-nowrap">
            or continue with
          </span>
          <div className="border-t border-slate-200 w-full"></div>
        </div>

        {/* Social Authentication Row: Google & Apple */}
        <div className="grid grid-cols-2 gap-3">
          <button
            onClick={onContinue}
            className="flex items-center justify-center gap-2.5 py-3 px-4 rounded-2xl border border-slate-200 hover:border-slate-300 bg-white hover:bg-slate-50 text-slate-700 text-sm font-semibold transition cursor-pointer shadow-xs"
          >
            {/* Google Colorful G Icon */}
            <svg className="w-4 h-4" viewBox="0 0 24 24">
              <path
                fill="#4285F4"
                d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.8-2.4 3.66v3.05h3.88c2.27-2.09 3.66-5.17 3.66-9.15z"
              />
              <path
                fill="#34A853"
                d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.1-6.72-4.93H1.24v3.15C3.26 21.41 7.33 24 12 24z"
              />
              <path
                fill="#FBBC05"
                d="M5.28 14.27c-.25-.72-.38-1.49-.38-2.27s.13-1.55.38-2.27V6.58H1.24C.45 8.16 0 9.98 0 12c0 2.02.45 3.84 1.24 5.42l4.04-3.15z"
              />
              <path
                fill="#EA4335"
                d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.33 0 3.26 2.59 1.24 6.58l4.04 3.15c.95-2.83 3.6-4.98 6.72-4.98z"
              />
            </svg>
            <span>Google</span>
          </button>

          <button
            onClick={onContinue}
            className="flex items-center justify-center gap-2 py-3 px-4 rounded-2xl border border-slate-200 hover:border-slate-300 bg-white hover:bg-slate-50 text-slate-700 text-sm font-semibold transition cursor-pointer shadow-xs"
          >
            {/* Apple Icon */}
            <svg className="w-4 h-4 fill-slate-900" viewBox="0 0 170 170">
              <path d="M150.37 130.25c-2.45 5.66-5.35 10.87-8.71 15.66-4.58 6.53-8.33 11.05-11.22 13.56-4.48 4.12-9.28 6.23-14.42 6.35-3.69 0-8.14-1.05-13.32-3.18-5.19-2.12-9.97-3.17-14.34-3.17-4.58 0-9.49 1.05-14.75 3.17-5.26 2.13-9.5 3.24-12.74 3.35-4.35.13-9.16-1.9-14.42-6.08-3.69-3.04-7.58-7.7-11.66-13.98-5.99-9.13-10.66-19.46-14.01-30.98-3.35-11.53-5.03-22.38-5.03-32.55 0-14.89 3.86-27.42 11.58-37.59 7.72-10.16 17.52-15.34 29.41-15.54 4.8 0 10.22 1.34 16.27 4.02 6.05 2.68 9.99 4.08 11.83 4.2 1.55-.12 5.67-1.57 12.35-4.34 6.69-2.77 12.42-4.04 17.18-3.82 12.98.66 23.36 5.48 31.14 14.47-11.33 6.84-16.89 16.32-16.68 28.43.21 9.47 3.88 17.47 11.01 24 7.13 6.53 15.59 10.15 25.38 10.86-2.12 6.53-4.73 13.06-7.84 19.59zM119.22 31.84c0-7.39 2.66-14.35 7.98-20.88 5.32-6.53 11.95-10.51 19.89-11.96.22 1.2.33 2.29.33 3.27 0 7.39-2.82 14.52-8.47 21.39-5.65 6.86-12.22 10.8-19.73 11.82z" />
            </svg>
            <span>Apple</span>
          </button>
        </div>

        {/* Footer text: Already have an account? Sign in */}
        <div className="pt-2 text-center text-xs font-medium text-slate-500">
          <span>Already have an account? </span>
          <button
            onClick={onSignIn}
            className="text-[#0D6B4E] hover:underline font-bold cursor-pointer"
          >
            Sign in
          </button>
        </div>
      </div>
    </div>
  );
};
