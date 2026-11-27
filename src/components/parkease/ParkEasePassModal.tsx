import React from 'react';
import { Booking } from '../../types';
import {
  X,
  CheckCircle2,
  QrCode,
  MapPin,
  Calendar,
  Clock,
  Car,
  Download,
  Share2,
  Navigation,
  ArrowRight,
  Ticket
} from 'lucide-react';

interface ParkEasePassModalProps {
  booking: Booking;
  onClose: () => void;
  onViewAllBookings: () => void;
}

export const ParkEasePassModal: React.FC<ParkEasePassModalProps> = ({
  booking,
  onClose,
  onViewAllBookings
}) => {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-md animate-fade-in select-none">
      <div className="relative w-full max-w-sm bg-white rounded-3xl overflow-hidden shadow-2xl border border-slate-100 flex flex-col">
        {/* Top Header */}
        <div className="bg-[#0D6B4E] p-6 text-white text-center relative">
          <button
            onClick={onClose}
            className="absolute top-4 right-4 p-1.5 rounded-full bg-white/10 hover:bg-white/20 text-white transition cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
          <div className="w-12 h-12 rounded-full bg-white/20 flex items-center justify-center mx-auto mb-2 ring-4 ring-white/10">
            <CheckCircle2 className="w-7 h-7 text-white" />
          </div>
          <h2 className="text-xl font-extrabold tracking-tight">Booking Confirmed!</h2>
          <p className="text-xs text-emerald-100 mt-1">
            Your space is reserved at {booking.lotName}
          </p>
        </div>

        {/* Pass Details Container */}
        <div className="p-5 space-y-4">
          {/* Digital QR Code Box */}
          <div className="bg-slate-50 border border-slate-200 rounded-2xl p-4 flex flex-col items-center justify-center">
            <div className="w-32 h-32 bg-white rounded-xl p-2 shadow-inner border border-slate-200 flex items-center justify-center">
              <QrCode className="w-28 h-28 text-slate-900" />
            </div>
            <span className="font-mono text-xs font-bold text-slate-500 mt-2 tracking-wider">
              {booking.id}
            </span>
            <span className="text-[11px] text-emerald-700 font-semibold bg-emerald-50 px-2.5 py-0.5 rounded-full mt-1 border border-emerald-200">
              Scan at Automatic Gate
            </span>
          </div>

          {/* Bay & Timing Breakdown */}
          <div className="grid grid-cols-2 gap-2 text-left">
            <div className="bg-slate-50 p-2.5 rounded-xl border border-slate-100">
              <span className="text-[10px] text-slate-400 font-bold uppercase block">Space Bay</span>
              <span className="text-sm font-extrabold text-slate-900 block">{booking.spaceNumber}</span>
              <span className="text-[10px] text-slate-500 block">{booking.level}</span>
            </div>
            <div className="bg-slate-50 p-2.5 rounded-xl border border-slate-100">
              <span className="text-[10px] text-slate-400 font-bold uppercase block">Vehicle</span>
              <span className="text-sm font-extrabold text-slate-900 block font-mono">{booking.vehiclePlate}</span>
              <span className="text-[10px] text-slate-500 block">Sedan</span>
            </div>
          </div>

          <div className="flex items-center justify-between text-xs text-slate-600 px-1">
            <div className="flex items-center gap-1.5">
              <Clock className="w-4 h-4 text-slate-400" />
              <span>Duration: <strong className="text-slate-900">{booking.durationHours} Hours</strong></span>
            </div>
            <div className="text-right">
              <span className="font-bold text-emerald-700 text-sm">${booking.totalAmount.toFixed(2)}</span>
            </div>
          </div>

          {/* Action Buttons */}
          <div className="pt-2 space-y-2">
            <button
              onClick={onViewAllBookings}
              className="w-full py-3 rounded-2xl bg-[#0D6B4E] hover:bg-[#0A5C43] text-white font-bold text-sm shadow-md transition flex items-center justify-center gap-2 cursor-pointer"
            >
              <Ticket className="w-4 h-4" />
              <span>View in My Bookings</span>
              <ArrowRight className="w-4 h-4" />
            </button>
            <button
              onClick={onClose}
              className="w-full py-2.5 rounded-2xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-semibold text-xs transition cursor-pointer"
            >
              Done
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
