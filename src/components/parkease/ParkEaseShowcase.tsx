import React, { useState } from 'react';
import { useParking } from '../../context/ParkingContext';
import { ParkingLot, Booking } from '../../types';
import { ParkEaseWelcomeScreen } from './ParkEaseWelcomeScreen';
import { ParkEaseFindParkingView } from './ParkEaseFindParkingView';
import { ParkEaseBookingDetailsView } from './ParkEaseBookingDetailsView';
import { ParkEasePassModal } from './ParkEasePassModal';
import {
  Smartphone,
  Maximize2,
  ChevronLeft,
  ArrowLeft,
  Sparkles
} from 'lucide-react';

export type TemplateScreenTab = 'screen_1' | 'screen_2' | 'screen_3';

export const ParkEaseShowcase: React.FC = () => {
  const { lots, selectedLot, setSelectedLot, setDriverTab } = useParking();

  // Display mode: single phone frame or fullscreen responsive
  const [isPhoneFrame, setIsPhoneFrame] = useState(true);

  // Current screen: default directly to the FIRST ONE (Screen 1: Welcome & Onboarding)
  const [currentScreen, setCurrentScreen] = useState<TemplateScreenTab>('screen_1');

  // Selected lot for Screen 3
  const [activeGarage, setActiveGarage] = useState<ParkingLot>(() => {
    return lots.find((l) => l.id === 'lot-city-center') || lots[0];
  });

  // Confirmed booking modal state
  const [confirmedBooking, setConfirmedBooking] = useState<Booking | null>(null);

  const handleSelectGarage = (lot: ParkingLot) => {
    setActiveGarage(lot);
    setSelectedLot(lot);
    setCurrentScreen('screen_3');
  };

  const handleBookingConfirmed = (booking: Booking) => {
    setConfirmedBooking(booking);
  };

  return (
    <div className="w-full h-full flex flex-col bg-slate-950 overflow-hidden select-none">
      {/* TOP CONTROL BAR: Focused single-screen presentation */}
      <div className="bg-slate-900/90 backdrop-blur-md border-b border-slate-800 px-4 py-2.5 flex items-center justify-between shrink-0 z-40">
        {/* Brand & Title */}
        <div className="flex items-center gap-3">
          <div className="w-7 h-7 rounded-lg bg-[#0D6B4E] text-white flex items-center justify-center font-black text-sm shadow-sm shadow-[#0D6B4E]/30">
            P
          </div>
          <div>
            <span className="text-sm font-extrabold text-white tracking-tight">
              ParkEase
            </span>
            <span className="ml-2 text-[11px] font-semibold text-emerald-400 bg-emerald-950/80 px-2 py-0.5 rounded-full border border-emerald-800">
              {currentScreen === 'screen_1' ? 'Screen 1 · Welcome' : currentScreen === 'screen_2' ? 'Screen 2 · Find Parking' : 'Screen 3 · Booking Details'}
            </span>
          </div>
        </div>

        {/* View Controls & Navigation */}
        <div className="flex items-center gap-2">
          {/* Back to First Screen if on Screen 2 or 3 */}
          {currentScreen !== 'screen_1' && (
            <button
              onClick={() => setCurrentScreen('screen_1')}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white text-xs font-bold transition cursor-pointer border border-slate-700"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Back to Welcome</span>
            </button>
          )}

          {/* Toggle Phone Frame vs Fullscreen Responsive */}
          <button
            onClick={() => setIsPhoneFrame(!isPhoneFrame)}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white text-xs font-bold transition cursor-pointer border border-slate-700"
            title={isPhoneFrame ? 'Switch to Fullscreen view' : 'Switch to Phone Frame view'}
          >
            {isPhoneFrame ? (
              <>
                <Maximize2 className="w-3.5 h-3.5 text-emerald-400" />
                <span className="hidden sm:inline">Fullscreen</span>
              </>
            ) : (
              <>
                <Smartphone className="w-3.5 h-3.5 text-emerald-400" />
                <span className="hidden sm:inline">Phone Frame</span>
              </>
            )}
          </button>
        </div>
      </div>

      {/* MAIN VIEW AREA: Shows ONLY the first screen (Welcome screen), with seamless interactive transition */}
      <div className="flex-1 overflow-auto p-4 sm:p-6 flex items-center justify-center">
        {isPhoneFrame ? (
          /* Phone Frame Container */
          <div className="w-[360px] sm:w-[390px] h-[750px] max-h-[92vh] bg-slate-900 rounded-[50px] p-3.5 shadow-2xl ring-2 ring-white/10 border-4 border-slate-800 relative flex flex-col">
            {/* Dynamic Island / Notch */}
            <div className="absolute top-4.5 left-1/2 -translate-x-1/2 w-24 h-4 bg-black rounded-full z-30"></div>

            {/* Screen Content Container */}
            <div className="w-full h-full rounded-[40px] overflow-hidden bg-white">
              {currentScreen === 'screen_1' && (
                <ParkEaseWelcomeScreen
                  onContinue={() => setCurrentScreen('screen_2')}
                  onSignIn={() => setCurrentScreen('screen_2')}
                  onCreateAccount={() => setCurrentScreen('screen_2')}
                />
              )}

              {currentScreen === 'screen_2' && (
                <ParkEaseFindParkingView
                  onSelectGarage={handleSelectGarage}
                  onOpenBookings={() => setDriverTab('bookings')}
                  onOpenActivity={() => setDriverTab('bookings')}
                  onOpenProfile={() => setDriverTab('profile')}
                  onBackToWelcome={() => setCurrentScreen('screen_1')}
                />
              )}

              {currentScreen === 'screen_3' && (
                <ParkEaseBookingDetailsView
                  lot={activeGarage}
                  onBack={() => setCurrentScreen('screen_2')}
                  onBookingConfirmed={handleBookingConfirmed}
                />
              )}
            </div>
          </div>
        ) : (
          /* Fullscreen Responsive Container */
          <div className="w-full max-w-md h-full max-h-[820px] bg-white rounded-3xl overflow-hidden shadow-2xl border border-slate-800 flex flex-col">
            {currentScreen === 'screen_1' && (
              <ParkEaseWelcomeScreen
                onContinue={() => setCurrentScreen('screen_2')}
                onSignIn={() => setCurrentScreen('screen_2')}
                onCreateAccount={() => setCurrentScreen('screen_2')}
              />
            )}

            {currentScreen === 'screen_2' && (
              <ParkEaseFindParkingView
                onSelectGarage={handleSelectGarage}
                onOpenBookings={() => setDriverTab('bookings')}
                onOpenActivity={() => setDriverTab('bookings')}
                onOpenProfile={() => setDriverTab('profile')}
                onBackToWelcome={() => setCurrentScreen('screen_1')}
              />
            )}

            {currentScreen === 'screen_3' && (
              <ParkEaseBookingDetailsView
                lot={activeGarage}
                onBack={() => setCurrentScreen('screen_2')}
                onBookingConfirmed={handleBookingConfirmed}
              />
            )}
          </div>
        )}
      </div>

      {/* CONFIRMED BOOKING DIGITAL PASS MODAL */}
      {confirmedBooking && (
        <ParkEasePassModal
          booking={confirmedBooking}
          onClose={() => setConfirmedBooking(null)}
          onViewAllBookings={() => {
            setConfirmedBooking(null);
            setDriverTab('bookings');
          }}
        />
      )}
    </div>
  );
};
