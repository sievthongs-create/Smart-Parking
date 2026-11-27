import React, { useState } from 'react';
import { ParkingLot, Booking } from '../../types';
import { useParking } from '../../context/ParkingContext';
import {
  ChevronLeft,
  ArrowRight,
  Car,
  Info,
  Lock,
  CheckCircle2,
  Calendar,
  Clock,
  CreditCard,
  QrCode,
  ShieldCheck,
  ChevronDown
} from 'lucide-react';
import confetti from 'canvas-confetti';

interface ParkEaseBookingDetailsViewProps {
  lot: ParkingLot;
  onBack: () => void;
  onBookingConfirmed: (booking: Booking) => void;
}

export const ParkEaseBookingDetailsView: React.FC<ParkEaseBookingDetailsViewProps> = ({
  lot,
  onBack,
  onBookingConfirmed
}) => {
  const { createBooking } = useParking();

  // Selected schedule states
  const [selectedDate, setSelectedDate] = useState('Mon, May 20');
  const [checkInTime, setCheckInTime] = useState('10:00 AM');
  const [checkOutTime, setCheckOutTime] = useState('02:00 PM');
  const [durationHours, setDurationHours] = useState(4);

  // Vehicle states
  const [selectedVehicle, setSelectedVehicle] = useState({
    name: 'Tesla Model 3',
    plate: '2AX-1234 PP',
    type: 'Electric Sedan'
  });
  const [isVehiclePickerOpen, setIsVehiclePickerOpen] = useState(false);

  // Payment method
  const [selectedPaymentMethod, setSelectedPaymentMethod] = useState<'card' | 'apple_pay' | 'khqr'>('card');
  const [isPaymentPickerOpen, setIsPaymentPickerOpen] = useState(false);

  // Booking submit state
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Calculations
  const hourlyRate = lot.hourlyRate || 2.5;
  const parkingFee = hourlyRate * durationHours;
  const serviceFee = 1.5;
  const totalFee = parkingFee + serviceFee;

  const handleDurationSelect = (hours: number) => {
    setDurationHours(hours);
    const startHourNum = 10;
    const endHourNum = startHourNum + hours;
    const isPm = endHourNum >= 12;
    const displayEndHour = endHourNum > 12 ? endHourNum - 12 : endHourNum;
    setCheckOutTime(`${displayEndHour.toString().padStart(2, '0')}:00 ${isPm ? 'PM' : 'AM'}`);
  };

  const handleConfirmBooking = async () => {
    setIsSubmitting(true);
    try {
      const assignedSpace = {
        id: `${lot.id}-sp-a04`,
        spaceNumber: 'A-04',
        level: lot.levels[0] || 'Level B1'
      };

      const res = await createBooking({
        lotId: lot.id,
        lotName: lot.name,
        spaceId: assignedSpace.id,
        spaceNumber: assignedSpace.spaceNumber,
        level: assignedSpace.level,
        vehiclePlate: selectedVehicle.plate,
        durationHours,
        hourlyRate,
        paymentMethod: selectedPaymentMethod === 'card' ? 'card' : 'khqr'
      });

      // Celebration Confetti
      try {
        confetti({
          particleCount: 90,
          spread: 70,
          origin: { y: 0.6 }
        });
      } catch {
        // safe fallback
      }

      if (res.booking) {
        onBookingConfirmed(res.booking);
      }
    } catch (e) {
      console.error(e);
    } finally {
      setIsSubmitting(false);
    }
  };

  const vehicleOptions = [
    { name: 'Tesla Model 3', plate: '2AX-1234 PP', type: 'Electric Sedan' },
    { name: 'Toyota Camry Hybrid', plate: '2BM-8899 PP', type: 'Sedan' },
    { name: 'Lexus RX 350', plate: '2C-9999 PP', type: 'SUV' }
  ];

  return (
    <div className="w-full h-full flex flex-col bg-white overflow-hidden select-none relative">
      {/* Scrollable Container */}
      <div className="flex-1 overflow-y-auto px-5 py-4 pb-32">
        {/* Status Bar simulation */}
        <div className="w-full flex items-center justify-between text-xs font-semibold text-slate-800 pb-2">
          <span>9:41</span>
          <div className="flex items-center gap-1.5">
            <div className="w-4 h-2.5 border border-slate-800 rounded-xs flex items-center p-0.5">
              <div className="w-full h-full bg-slate-800 rounded-2xs"></div>
            </div>
          </div>
        </div>

        {/* TOP HEADER: Back Arrow & Centered Title matching Template Screen 3 */}
        <div className="relative flex items-center justify-center py-2 mb-4">
          <button
            onClick={onBack}
            className="absolute left-0 p-2 -ml-1 rounded-full text-slate-800 hover:bg-slate-100 transition cursor-pointer"
            aria-label="Go back"
          >
            <ChevronLeft className="w-6 h-6" />
          </button>
          <h1 className="text-base font-extrabold text-slate-900">
            Booking details
          </h1>
        </div>

        {/* GARAGE SUMMARY CARD matching Template */}
        <div className="bg-white rounded-2xl border border-slate-200/80 p-3.5 flex items-center gap-3.5 shadow-xs">
          <div className="w-18 h-18 rounded-xl overflow-hidden bg-slate-100 shrink-0">
            <img
              src={lot.imageUrl}
              alt={lot.name}
              className="w-full h-full object-cover"
            />
          </div>
          <div className="flex-1 min-w-0">
            <h2 className="text-sm font-bold text-slate-900 truncate">
              {lot.name}
            </h2>
            <p className="text-xs text-slate-500 truncate mt-0.5">
              {lot.address}
            </p>
            <div className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-emerald-50 text-[#0D6B4E] text-[11px] font-semibold border border-emerald-100 mt-2">
              <span className="font-mono font-bold text-[10px]">Ⓟ</span>
              <span>{lot.accessType || '24/7 Access'}</span>
            </div>
          </div>
        </div>

        {/* TIME RANGE SELECTION: Check-in / Check-out with Center Arrow matching Template */}
        <div className="mt-5">
          <div className="grid grid-cols-[1fr,auto,1fr] items-center gap-2">
            {/* Check-in Box */}
            <div className="bg-slate-50 border border-slate-200/80 rounded-2xl p-3 text-left">
              <span className="text-[11px] font-semibold text-slate-400 block uppercase tracking-wider">
                Check-in
              </span>
              <span className="text-xs font-semibold text-slate-700 block mt-1">
                {selectedDate}
              </span>
              <span className="text-base font-extrabold text-slate-900 block mt-0.5">
                {checkInTime}
              </span>
            </div>

            {/* Circular Arrow Divider */}
            <div className="w-9 h-9 rounded-full bg-slate-100 border border-slate-200 flex items-center justify-center text-slate-600 shrink-0 shadow-2xs">
              <ArrowRight className="w-4 h-4" />
            </div>

            {/* Check-out Box */}
            <div className="bg-slate-50 border border-slate-200/80 rounded-2xl p-3 text-left">
              <span className="text-[11px] font-semibold text-slate-400 block uppercase tracking-wider">
                Check-out
              </span>
              <span className="text-xs font-semibold text-slate-700 block mt-1">
                {selectedDate}
              </span>
              <span className="text-base font-extrabold text-slate-900 block mt-0.5">
                {checkOutTime}
              </span>
            </div>
          </div>

          {/* Quick Duration Preset Selector */}
          <div className="flex items-center gap-2 mt-3 overflow-x-auto pb-1">
            {[1, 2, 4, 8].map((hrs) => (
              <button
                key={hrs}
                onClick={() => handleDurationSelect(hrs)}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold transition cursor-pointer shrink-0 ${
                  durationHours === hrs
                    ? 'bg-[#0D6B4E] text-white shadow-xs'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                }`}
              >
                {hrs} {hrs === 1 ? 'Hour' : 'Hours'}
              </button>
            ))}
          </div>
        </div>

        {/* VEHICLE SELECTION CARD matching Template */}
        <div className="mt-5">
          <div
            onClick={() => setIsVehiclePickerOpen(!isVehiclePickerOpen)}
            className="w-full bg-slate-50 border border-slate-200/80 rounded-2xl p-3.5 flex items-center justify-between cursor-pointer hover:bg-slate-100/70 transition"
          >
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 rounded-xl bg-white border border-slate-200 flex items-center justify-center text-slate-700 shadow-2xs">
                <Car className="w-5 h-5 text-slate-700" />
              </div>
              <div className="text-left">
                <span className="text-xs text-slate-400 font-medium block">
                  Vehicle
                </span>
                <span className="text-sm font-bold text-slate-900 block leading-tight">
                  {selectedVehicle.name}
                </span>
              </div>
            </div>
            <div className="flex items-center gap-2 text-slate-400">
              <span className="text-xs font-mono text-slate-500 font-semibold">{selectedVehicle.plate}</span>
              <ChevronDown className={`w-4 h-4 transition ${isVehiclePickerOpen ? 'rotate-180' : ''}`} />
            </div>
          </div>

          {/* Collapsible Vehicle Selector list */}
          {isVehiclePickerOpen && (
            <div className="mt-2 bg-white border border-slate-200 rounded-2xl p-2 space-y-1 shadow-md">
              {vehicleOptions.map((v) => (
                <button
                  key={v.plate}
                  onClick={() => {
                    setSelectedVehicle(v);
                    setIsVehiclePickerOpen(false);
                  }}
                  className={`w-full flex items-center justify-between px-3 py-2 rounded-xl text-xs font-semibold transition cursor-pointer text-left ${
                    selectedVehicle.plate === v.plate
                      ? 'bg-emerald-50 text-[#0D6B4E]'
                      : 'hover:bg-slate-50 text-slate-700'
                  }`}
                >
                  <div>
                    <span className="block font-bold">{v.name}</span>
                    <span className="block text-[11px] text-slate-400">{v.type}</span>
                  </div>
                  <span className="font-mono text-slate-500">{v.plate}</span>
                </button>
              ))}
            </div>
          )}
        </div>

        {/* PRICE DETAILS SECTION matching Template */}
        <div className="mt-6">
          <h3 className="text-sm font-bold text-slate-900 mb-3">
            Price details
          </h3>
          <div className="space-y-2.5 text-xs text-slate-600">
            <div className="flex items-center justify-between">
              <span>Parking fee ({durationHours} hrs)</span>
              <span className="font-semibold text-slate-900">
                ${parkingFee.toFixed(2)}
              </span>
            </div>
            <div className="flex items-center justify-between">
              <span className="flex items-center gap-1">
                <span>Service fee</span>
                <Info className="w-3.5 h-3.5 text-slate-400" />
              </span>
              <span className="font-semibold text-slate-900">
                ${serviceFee.toFixed(2)}
              </span>
            </div>
          </div>

          {/* Dotted Divider matching Template */}
          <div className="border-t border-dashed border-slate-300 my-3.5"></div>

          {/* Total Amount */}
          <div className="flex items-center justify-between text-slate-900">
            <span className="text-sm font-bold">Total</span>
            <span className="text-base font-extrabold text-[#0D6B4E]">
              ${totalFee.toFixed(2)}
            </span>
          </div>
        </div>

        {/* PAYMENT METHOD CARD matching Template */}
        <div className="mt-6">
          <div
            onClick={() => setIsPaymentPickerOpen(!isPaymentPickerOpen)}
            className="w-full bg-slate-50 border border-slate-200/80 rounded-2xl p-3.5 flex items-center justify-between cursor-pointer hover:bg-slate-100/70 transition"
          >
            <div className="flex items-center gap-3">
              {/* Blue VISA badge matching Screenshot */}
              {selectedPaymentMethod === 'card' && (
                <div className="w-10 h-7 rounded-md bg-[#1434CB] text-white flex items-center justify-center font-black italic text-[11px] tracking-widest shadow-2xs">
                  VISA
                </div>
              )}
              {selectedPaymentMethod === 'apple_pay' && (
                <div className="w-10 h-7 rounded-md bg-black text-white flex items-center justify-center font-bold text-xs shadow-2xs">
                  Pay
                </div>
              )}
              {selectedPaymentMethod === 'khqr' && (
                <div className="w-10 h-7 rounded-md bg-[#D91B24] text-white flex items-center justify-center font-bold text-[10px] shadow-2xs">
                  KHQR
                </div>
              )}

              <div className="text-left">
                <span className="text-xs font-bold text-slate-900">
                  {selectedPaymentMethod === 'card' && 'Visa ending in 4242'}
                  {selectedPaymentMethod === 'apple_pay' && 'Apple Pay'}
                  {selectedPaymentMethod === 'khqr' && 'Bakong KHQR (Scan to Pay)'}
                </span>
              </div>
            </div>
            <ChevronDown className={`w-4 h-4 text-slate-400 transition ${isPaymentPickerOpen ? 'rotate-180' : ''}`} />
          </div>

          {/* Payment Method Selector Dropdown */}
          {isPaymentPickerOpen && (
            <div className="mt-2 bg-white border border-slate-200 rounded-2xl p-2 space-y-1 shadow-md text-xs">
              <button
                onClick={() => {
                  setSelectedPaymentMethod('card');
                  setIsPaymentPickerOpen(false);
                }}
                className="w-full flex items-center justify-between px-3 py-2 rounded-xl hover:bg-slate-50 font-semibold cursor-pointer"
              >
                <span>Visa ending in 4242</span>
                <span className="text-[10px] text-slate-400 font-mono">Default</span>
              </button>
              <button
                onClick={() => {
                  setSelectedPaymentMethod('khqr');
                  setIsPaymentPickerOpen(false);
                }}
                className="w-full flex items-center justify-between px-3 py-2 rounded-xl hover:bg-slate-50 font-semibold cursor-pointer"
              >
                <span>Bakong KHQR Instant Pay</span>
                <span className="text-[10px] text-emerald-600 font-bold">No Fee</span>
              </button>
              <button
                onClick={() => {
                  setSelectedPaymentMethod('apple_pay');
                  setIsPaymentPickerOpen(false);
                }}
                className="w-full flex items-center justify-between px-3 py-2 rounded-xl hover:bg-slate-50 font-semibold cursor-pointer"
              >
                <span>Apple Pay</span>
              </button>
            </div>
          )}
        </div>
      </div>

      {/* BOTTOM STICKY ACTION BUTTON & SUBTEXT matching Template Screen 3 */}
      <div className="absolute bottom-0 inset-x-0 bg-white border-t border-slate-200/90 p-5 z-20 shadow-xl space-y-2">
        <button
          onClick={handleConfirmBooking}
          disabled={isSubmitting}
          className="w-full py-3.5 px-4 rounded-2xl bg-[#0D6B4E] hover:bg-[#0A5C43] active:scale-[0.99] disabled:opacity-70 text-white font-bold text-base shadow-lg shadow-[#0D6B4E]/25 transition flex items-center justify-center gap-2 cursor-pointer"
        >
          <span>{isSubmitting ? 'Confirming...' : 'Confirm booking'}</span>
          <Lock className="w-4 h-4 ml-0.5" />
        </button>
        <p className="text-[11px] text-slate-500 font-medium text-center">
          You can cancel up to 1 hour before check-in
        </p>
      </div>
    </div>
  );
};
