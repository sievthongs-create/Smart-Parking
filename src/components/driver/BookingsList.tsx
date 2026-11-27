import React, { useState } from 'react';
import { useParking } from '../../context/ParkingContext';
import { Booking, BookingStatus } from '../../types';
import {
  Calendar,
  CheckCircle,
  XCircle,
  Clock,
  Car,
  Ticket,
  MapPin,
  Navigation,
  QrCode,
  ShieldCheck,
  Search,
  SlidersHorizontal,
  ChevronRight,
  Eye,
  AlertTriangle,
  RotateCcw,
  Sparkles,
  MessageSquare
} from 'lucide-react';
import { CancelBookingModal } from './CancelBookingModal';
import { ExtendBookingModal } from './ExtendBookingModal';
import { BookingDetailViewModal } from './BookingDetailViewModal';
import { navigateTo } from '../../services/router';
import { getDurationLabel } from '../../utils/pricingCalculator';

type BookingTabType = 'all' | 'upcoming' | 'active' | 'completed' | 'cancelled' | 'expired';

export const BookingsList: React.FC = () => {
  const {
    bookings,
    currency,
    setDriverTab,
    lots,
    telegramSettings,
    startNavigationToLot,
    lang,
    t
  } = useParking();

  const [activeTab, setActiveTab] = useState<BookingTabType>('all');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [dateFilter, setDateFilter] = useState<'all' | 'today' | 'upcoming_days' | 'older'>('all');

  // Modals state
  const [selectedBookingForDetails, setSelectedBookingForDetails] = useState<Booking | null>(null);
  const [selectedBookingForCancel, setSelectedBookingForCancel] = useState<Booking | null>(null);
  const [selectedBookingForExtend, setSelectedBookingForExtend] = useState<Booking | null>(null);
  const [viewingQrBooking, setViewingQrBooking] = useState<Booking | null>(null);
  const [successToast, setSuccessToast] = useState<string | null>(null);

  const formatMoney = (usd: number) => {
    if (currency === 'KHR') {
      return `${Math.round(usd * 4000).toLocaleString()} ៛`;
    }
    return `$${usd.toFixed(2)}`;
  };

  const getRemainingTimeDisplay = (b: Booking) => {
    const now = Date.now();
    const startMs = new Date(b.startTime).getTime();
    const endMs = new Date(b.endTime).getTime();

    if (b.status === 'upcoming') {
      const diffMs = startMs - now;
      if (diffMs <= 0) return 'Starts now';
      const days = Math.floor(diffMs / (24 * 3600 * 1000));
      const hours = Math.floor((diffMs % (24 * 3600 * 1000)) / (3600 * 1000));
      const minutes = Math.floor((diffMs % (3600 * 1000)) / 60000);
      if (days > 0) return `Starts in ${days}d ${hours}h`;
      if (hours > 0) return `Starts in ${hours}h ${minutes}m`;
      return `Starts in ${minutes}m`;
    }

    if (b.status === 'active') {
      const diffMs = endMs - now;
      if (diffMs <= 0) return 'Time elapsed (grace period)';
      const days = Math.floor(diffMs / (24 * 3600 * 1000));
      const hours = Math.floor((diffMs % (24 * 3600 * 1000)) / (3600 * 1000));
      const minutes = Math.floor((diffMs % (3600 * 1000)) / 60000);
      if (days > 0) return `${days}d ${hours}h left`;
      if (hours > 0) return `${hours}h ${minutes}m left`;
      return `${minutes}m left`;
    }

    if (b.status === 'cancelled') return 'Cancelled';
    if (b.status === 'completed') return 'Completed';
    if (b.status === 'expired') return 'Expired';
    return null;
  };

  // Tab counts
  const upcomingCount = bookings.filter((b) => b.status === 'upcoming').length;
  const activeCount = bookings.filter((b) => b.status === 'active').length;
  const completedCount = bookings.filter((b) => b.status === 'completed').length;
  const cancelledCount = bookings.filter((b) => b.status === 'cancelled').length;
  const expiredCount = bookings.filter((b) => b.status === 'expired').length;

  // Filter pipeline
  const filteredBookings = bookings.filter((b) => {
    // 1. Tab status filter
    if (activeTab !== 'all' && b.status !== activeTab) {
      return false;
    }

    // 2. Search query filter (by ref ID, lot name, space, vehicle plate)
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase().trim();
      const matchId = b.id.toLowerCase().includes(q);
      const matchLot = b.lotName.toLowerCase().includes(q);
      const matchSpace = b.spaceNumber.toLowerCase().includes(q);
      const matchPlate = b.vehiclePlate.toLowerCase().includes(q);
      if (!matchId && !matchLot && !matchSpace && !matchPlate) return false;
    }

    // 3. Date filter
    if (dateFilter !== 'all') {
      const bTime = new Date(b.startTime).getTime();
      const now = Date.now();
      const oneDayMs = 24 * 3600 * 1000;
      if (dateFilter === 'today') {
        const isToday = Math.abs(now - bTime) < oneDayMs;
        if (!isToday) return false;
      } else if (dateFilter === 'upcoming_days') {
        if (bTime < now) return false;
      } else if (dateFilter === 'older') {
        if (bTime >= now - oneDayMs) return false;
      }
    }

    return true;
  });

  const getStatusBadge = (status: BookingStatus) => {
    switch (status) {
      case 'active':
        return (
          <span className="px-2.5 py-0.5 rounded-full text-xs font-bold uppercase tracking-wider bg-emerald-50 text-emerald-700 border border-emerald-200 flex items-center gap-1.5">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
            <span>{lang === 'kh' ? 'ការចតសកម្ម' : 'Active Parking'}</span>
          </span>
        );
      case 'upcoming':
        return (
          <span className="px-2.5 py-0.5 rounded-full text-xs font-bold uppercase tracking-wider bg-indigo-50 text-indigo-700 border border-indigo-200 flex items-center gap-1.5">
            <span className="w-1.5 h-1.5 rounded-full bg-indigo-500" />
            <span>{lang === 'kh' ? 'ខាងមុខ' : 'Upcoming'}</span>
          </span>
        );
      case 'completed':
        return (
          <span className="px-2.5 py-0.5 rounded-full text-xs font-bold uppercase tracking-wider bg-blue-50 text-blue-700 border border-blue-200 flex items-center gap-1">
            <span>{lang === 'kh' ? 'បានបញ្ចប់' : 'Completed'}</span>
          </span>
        );
      case 'cancelled':
        return (
          <span className="px-2.5 py-0.5 rounded-full text-xs font-bold uppercase tracking-wider bg-rose-50 text-rose-700 border border-rose-200 flex items-center gap-1">
            <span>{lang === 'kh' ? 'បានលុប' : 'Cancelled'}</span>
          </span>
        );
      case 'expired':
        return (
          <span className="px-2.5 py-0.5 rounded-full text-xs font-bold uppercase tracking-wider bg-slate-100 text-slate-700 border border-slate-200 flex items-center gap-1">
            <span>{lang === 'kh' ? 'ផុតកំណត់' : 'Expired'}</span>
          </span>
        );
      default:
        return null;
    }
  };

  const tabsConfig: { id: BookingTabType; label: string; count: number }[] = [
    { id: 'all', label: t.tabAll || 'All', count: bookings.length },
    { id: 'upcoming', label: t.tabUpcoming || 'Upcoming', count: upcomingCount },
    { id: 'active', label: t.tabActive || 'Active', count: activeCount },
    { id: 'completed', label: t.tabCompleted || 'Completed', count: completedCount },
    { id: 'cancelled', label: t.tabCancelled || 'Cancelled', count: cancelledCount },
    { id: 'expired', label: t.tabExpired || 'Expired', count: expiredCount }
  ];

  return (
    <div className="p-4 sm:p-6 max-w-5xl mx-auto space-y-6 select-none bg-slate-50 min-h-full">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-200/80 pb-4">
        <div>
          <h1 className="text-2xl font-black text-slate-900 tracking-tight">
            {lang === 'kh' ? 'ការកក់កន្លែងចតរបស់ខ្ញុំ' : 'My Parking Reservations'}
          </h1>
          <p className="text-xs text-slate-500 font-medium mt-0.5">
            {lang === 'kh'
              ? 'គ្រប់គ្រងការកក់ បន្ថែមម៉ោងចត មើលសំបុត្រ QR ឆ្លងកាត់របាំងទ្វារ និងលុបការកក់'
              : 'Manage reservations, cancel with policy refunds, extend duration, and check gate entry QR passes.'}
          </p>
        </div>

        {/* Live Gate Sync Status Badge */}
        <div className="flex items-center gap-2 self-start sm:self-auto">
          <div className="px-3 py-1.5 rounded-xl text-xs font-bold bg-white text-slate-700 border border-slate-200 shadow-2xs flex items-center gap-1.5">
            <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
            <span>{lang === 'kh' ? 'ប្រព័ន្ធរបាំងទ្វារ ANPR សកម្ម' : 'ANPR Gate Sync Active'}</span>
          </div>
        </div>
      </div>

      {/* Toast banner */}
      {successToast && (
        <div className="p-3 bg-emerald-50 border border-emerald-200 text-emerald-900 rounded-2xl text-xs flex items-center justify-between font-medium animate-in fade-in">
          <div className="flex items-center gap-2">
            <CheckCircle className="w-4 h-4 text-emerald-600 shrink-0" />
            <span>{successToast}</span>
          </div>
          <button
            onClick={() => setSuccessToast(null)}
            className="text-emerald-700 hover:text-emerald-900 text-xs px-2 cursor-pointer font-bold"
          >
            ✕
          </button>
        </div>
      )}

      {/* Organized Navigation Tabs */}
      <div className="flex items-center gap-1.5 overflow-x-auto pb-1 scrollbar-none">
        {tabsConfig.map((tab) => (
          <button
            key={tab.id}
            onClick={() => setActiveTab(tab.id)}
            className={`px-3.5 py-2 rounded-xl text-xs font-bold transition flex items-center gap-1.5 shrink-0 cursor-pointer ${
              activeTab === tab.id
                ? 'bg-indigo-700 text-white shadow-xs font-black'
                : 'bg-white text-slate-600 hover:text-slate-900 border border-slate-200 hover:bg-slate-50'
            }`}
          >
            <span>{tab.label}</span>
            <span
              className={`px-1.5 py-0.2 rounded-full text-[10px] font-mono ${
                activeTab === tab.id
                  ? 'bg-white/20 text-white'
                  : 'bg-slate-100 text-slate-600'
              }`}
            >
              {tab.count}
            </span>
          </button>
        ))}
      </div>

      {/* Search & Filter Toolbar */}
      <div className="bg-white p-3 rounded-2xl border border-slate-200/90 shadow-2xs flex flex-col sm:flex-row items-center gap-2.5">
        <div className="relative flex-1 w-full">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search by Booking ID, Facility name, Bay space, or License Plate..."
            className="w-full pl-9 pr-3 py-2 text-xs rounded-xl bg-slate-50 border border-slate-200 text-slate-900 placeholder:text-slate-400 outline-none focus:bg-white focus:border-indigo-600 transition"
          />
          {searchQuery && (
            <button
              onClick={() => setSearchQuery('')}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-xs text-slate-400 hover:text-slate-600"
            >
              ✕
            </button>
          )}
        </div>

        {/* Date Filter Dropdown */}
        <div className="flex items-center gap-1.5 w-full sm:w-auto shrink-0">
          <SlidersHorizontal className="w-3.5 h-3.5 text-slate-400 hidden sm:inline" />
          <select
            value={dateFilter}
            onChange={(e) => setDateFilter(e.target.value as any)}
            className="px-3 py-2 text-xs rounded-xl bg-slate-50 border border-slate-200 font-bold text-slate-700 outline-none cursor-pointer w-full sm:w-auto"
          >
            <option value="all">All Dates</option>
            <option value="today">Today's Reservations</option>
            <option value="upcoming_days">Future Scheduled</option>
            <option value="older">Past Reservations</option>
          </select>
        </div>
      </div>

      {/* Bookings Content */}
      {filteredBookings.length === 0 ? (
        <div className="bg-white border border-slate-200/90 rounded-3xl p-8 sm:p-12 text-center space-y-4 shadow-2xs">
          <div className="w-14 h-14 rounded-2xl bg-indigo-50 text-indigo-600 flex items-center justify-center mx-auto shadow-inner">
            <Ticket className="w-7 h-7" />
          </div>
          <div className="space-y-1">
            <h3 className="font-extrabold text-slate-900 text-base">
              No Bookings Found
            </h3>
            <p className="text-xs text-slate-500 max-w-sm mx-auto">
              {searchQuery || dateFilter !== 'all'
                ? 'No reservations matched your current filter criteria. Try adjusting the search text or date filter.'
                : activeTab === 'all'
                ? 'You do not have any reservations yet. Reserve a spot in Phnom Penh for guaranteed bay access.'
                : `No reservations found under the "${activeTab}" status tab.`}
            </p>
          </div>
          <div className="flex items-center justify-center gap-2 pt-1">
            {(searchQuery || dateFilter !== 'all') && (
              <button
                onClick={() => {
                  setSearchQuery('');
                  setDateFilter('all');
                }}
                className="px-4 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 font-bold text-xs cursor-pointer"
              >
                Reset Filters
              </button>
            )}
            <button
              onClick={() => {
                setDriverTab('map');
                navigateTo('/parking');
              }}
              className="px-5 py-2.5 rounded-xl bg-indigo-700 hover:bg-indigo-800 text-white font-bold text-xs shadow-sm transition cursor-pointer"
            >
              Browse & Reserve Parking
            </button>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {filteredBookings.map((b) => {
            const lot = lots.find((l) => l.id === b.lotId);
            const isCanCancel = b.status === 'upcoming' || b.status === 'active';
            const isCanExtend = b.status === 'active';

            return (
              <div
                key={b.id}
                className="bg-white rounded-3xl p-5 border border-slate-200/90 shadow-2xs hover:shadow-md transition-shadow flex flex-col justify-between space-y-4"
              >
                <div>
                  {/* Status & Reference Header */}
                  <div className="flex items-center justify-between pb-3 border-b border-slate-100 flex-wrap gap-2">
                    <div className="flex items-center gap-2">
                      <span className="text-[11px] font-mono font-bold text-slate-500">
                        Ref: {b.id}
                      </span>
                      {b.bookingDurationType && (
                        <span className="px-2 py-0.5 rounded-md text-[10px] font-bold uppercase tracking-wider bg-slate-100 text-slate-700 border border-slate-200">
                          {b.bookingDurationType}
                        </span>
                      )}
                    </div>
                    <div className="flex items-center gap-2">
                      {getRemainingTimeDisplay(b) && (
                        <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold font-mono ${
                          b.status === 'active'
                            ? 'bg-emerald-100 text-emerald-800 border border-emerald-300'
                            : b.status === 'upcoming'
                            ? 'bg-indigo-100 text-indigo-800 border border-indigo-200'
                            : 'bg-slate-100 text-slate-600'
                        }`}>
                          {getRemainingTimeDisplay(b)}
                        </span>
                      )}
                      <div>{getStatusBadge(b.status)}</div>
                    </div>
                  </div>

                  {/* Lot Details */}
                  <div className="pt-3 space-y-2">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <h3 className="font-extrabold text-base text-slate-900 leading-snug">
                          {lang === 'kh' && lot?.nameKh ? lot.nameKh : b.lotName}
                        </h3>
                        {lot && (
                          <p className="text-xs text-slate-500 flex items-center gap-1 mt-0.5">
                            <MapPin className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                            <span className="truncate">{lang === 'kh' && lot.addressKh ? lot.addressKh : lot.address}</span>
                          </p>
                        )}
                      </div>
                      <div className="text-right shrink-0">
                        <span className="text-base font-extrabold text-indigo-700 font-mono">
                          {formatMoney(b.totalAmount)}
                        </span>
                        <span className="text-[10px] text-slate-400 block font-medium capitalize">
                          {b.paymentStatus}
                        </span>
                      </div>
                    </div>

                    {/* Metadata Grid */}
                    <div className="grid grid-cols-3 gap-2 p-3 rounded-2xl bg-slate-50 text-xs font-mono">
                      <div>
                        <span className="text-[10px] font-sans font-bold text-slate-400 uppercase block">
                          {lang === 'kh' ? 'ប្រឡោះចត' : 'Bay Space'}
                        </span>
                        <span className="font-black text-slate-900">{b.spaceNumber}</span>
                        <span className="text-[10px] text-slate-500 block">{b.level}</span>
                      </div>

                      <div>
                        <span className="text-[10px] font-sans font-bold text-slate-400 uppercase block">
                          {lang === 'kh' ? 'ផ្លាកលេខ' : 'Vehicle Plate'}
                        </span>
                        <span className="font-bold text-slate-800 truncate block">
                          {b.vehiclePlate}
                        </span>
                      </div>

                      <div>
                        <span className="text-[10px] font-sans font-bold text-slate-400 uppercase block">
                          {lang === 'kh' ? 'រយៈពេល' : 'Duration Plan'}
                        </span>
                        <span className="font-bold text-slate-800 block truncate">
                          {b.bookingDurationType
                            ? getDurationLabel(b.bookingDurationType, b.durationCount || 1, b.durationHours)
                            : `${b.durationHours} ${t.hours || 'hrs'}`}
                        </span>
                        {b.extendedCount && b.extendedCount > 0 ? (
                          <span className="text-[9px] text-indigo-600 font-bold block">
                            +{b.extendedCount} Extended
                          </span>
                        ) : null}
                      </div>
                    </div>

                    {/* Date Time timeframe info */}
                    <div className="bg-[#F8FAF9] p-2.5 rounded-xl border border-slate-200/80 text-xs text-slate-600 space-y-1">
                      <div className="flex items-center justify-between">
                        <span className="text-[10px] font-bold text-slate-400 uppercase flex items-center gap-1">
                          <Clock className="w-3 h-3 text-slate-400" /> Start
                        </span>
                        <span className="font-semibold text-slate-800">
                          {new Date(b.startTime).toLocaleDateString([], { month: 'short', day: 'numeric', year: 'numeric' })},{' '}
                          {new Date(b.startTime).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                        </span>
                      </div>
                      <div className="flex items-center justify-between">
                        <span className="text-[10px] font-bold text-slate-400 uppercase flex items-center gap-1">
                          <Clock className="w-3 h-3 text-slate-400" /> End
                        </span>
                        <span className="font-semibold text-slate-800">
                          {new Date(b.endTime).toLocaleDateString([], { month: 'short', day: 'numeric', year: 'numeric' })},{' '}
                          {new Date(b.endTime).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                        </span>
                      </div>
                    </div>

                    {/* Cancellation receipt preview if cancelled */}
                    {b.status === 'cancelled' && (
                      <div className="p-2.5 bg-rose-50 border border-rose-200/80 rounded-xl text-[11px] text-rose-900 flex items-center justify-between gap-2">
                        <span className="truncate">Cancelled: {b.cancellationReason || 'Driver request'}</span>
                        {b.refundAmount && b.refundAmount > 0 ? (
                          <span className="font-bold text-emerald-700 font-mono shrink-0 bg-emerald-100/80 px-2 py-0.5 rounded-lg border border-emerald-200">
                            60% Refund ({formatMoney(b.refundAmount)})
                          </span>
                        ) : null}
                      </div>
                    )}
                  </div>
                </div>

                {/* Actions Bottom Bar */}
                <div className="pt-3 border-t border-slate-100 flex items-center justify-between gap-1.5 flex-wrap">
                  <div className="flex items-center gap-1.5">
                    {/* View Details */}
                    <button
                      onClick={() => setSelectedBookingForDetails(b)}
                      className="py-1.5 px-3 rounded-xl border border-slate-200 hover:border-slate-300 text-slate-700 hover:bg-slate-50 text-xs font-bold transition flex items-center gap-1 cursor-pointer"
                    >
                      <Eye className="w-3.5 h-3.5 text-slate-500" />
                      <span>Details</span>
                    </button>

                    {/* Pass QR */}
                    <button
                      onClick={() => setViewingQrBooking(b)}
                      className="py-1.5 px-3 rounded-xl border border-slate-200 hover:border-slate-300 text-slate-700 hover:bg-slate-50 text-xs font-bold transition flex items-center gap-1 cursor-pointer"
                    >
                      <QrCode className="w-3.5 h-3.5 text-indigo-600" />
                      <span>Pass QR</span>
                    </button>
                  </div>

                  <div className="flex items-center gap-1.5">
                    {/* Directions */}
                    {lot && (
                      <button
                        onClick={() => {
                          setDriverTab('map');
                          startNavigationToLot(lot);
                          navigateTo('/parking');
                        }}
                        className="py-1.5 px-2.5 rounded-xl bg-indigo-50 hover:bg-indigo-100 text-indigo-700 text-xs font-bold transition flex items-center gap-1 cursor-pointer border border-indigo-200/60"
                        title="Get Driving Directions"
                      >
                        <Navigation className="w-3.5 h-3.5 text-indigo-600" />
                        <span className="hidden sm:inline">Directions</span>
                      </button>
                    )}

                    {/* Extend */}
                    {isCanExtend && (
                      <button
                        onClick={() => setSelectedBookingForExtend(b)}
                        className="py-1.5 px-2.5 rounded-xl bg-indigo-50 hover:bg-indigo-100 text-indigo-700 border border-indigo-200 text-xs font-bold transition cursor-pointer"
                      >
                        Extend
                      </button>
                    )}

                    {/* Cancel */}
                    {isCanCancel && (
                      <button
                        onClick={() => setSelectedBookingForCancel(b)}
                        className="py-1.5 px-2.5 rounded-xl text-rose-600 hover:bg-rose-50 border border-rose-200 text-xs font-bold transition cursor-pointer"
                      >
                        Cancel
                      </button>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* QR Code Pass Modal */}
      {viewingQrBooking && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/70 backdrop-blur-xs select-none"
          onClick={() => setViewingQrBooking(null)}
        >
          <div
            className="bg-white rounded-3xl p-6 sm:p-8 max-w-sm w-full space-y-5 text-center shadow-2xl border border-slate-100 animate-in zoom-in-95 duration-150"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="space-y-1">
              <span className="text-[10px] font-bold uppercase tracking-widest text-indigo-600">
                Gate Entry & Exit Pass
              </span>
              <h3 className="font-extrabold text-lg text-slate-900">{viewingQrBooking.lotName}</h3>
              <p className="text-xs text-slate-500 font-mono">
                Bay: {viewingQrBooking.spaceNumber} ({viewingQrBooking.level}) · {viewingQrBooking.vehiclePlate}
              </p>
            </div>

            {/* Simulated Optical Barrier Pass QR */}
            <div className="p-4 bg-slate-50 rounded-2xl border border-slate-200 inline-block mx-auto shadow-inner">
              <div className="w-48 h-48 bg-white border border-slate-300 rounded-xl flex items-center justify-center p-2">
                <img
                  src={`https://api.qrserver.com/v1/create-qr-code/?size=180x180&data=${encodeURIComponent(
                    `PARKIR:${viewingQrBooking.id}:${viewingQrBooking.lotId}:${viewingQrBooking.spaceNumber}:${viewingQrBooking.vehiclePlate}`
                  )}`}
                  alt="Parking Entry Pass QR"
                  className="w-full h-full object-contain"
                />
              </div>
            </div>

            <div className="space-y-1">
              <p className="text-[11px] text-slate-500">
                Scan at the automatic license plate recognition camera or optical gate barrier.
              </p>
              <p className="text-[10px] font-mono text-slate-400">
                ID: {viewingQrBooking.id}
              </p>
            </div>

            <button
              onClick={() => setViewingQrBooking(null)}
              className="w-full py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 font-bold text-xs text-slate-800 transition cursor-pointer"
            >
              Close Pass
            </button>
          </div>
        </div>
      )}

      {/* Cancellation Modal */}
      {selectedBookingForCancel && (
        <CancelBookingModal
          booking={selectedBookingForCancel}
          lot={lots.find((l) => l.id === selectedBookingForCancel.lotId)}
          onClose={() => setSelectedBookingForCancel(null)}
          onSuccess={(result) => {
            setSelectedBookingForCancel(null);
            setSuccessToast(
              `Reservation ${selectedBookingForCancel.id} has been cancelled.${
                result.refundAmount > 0 ? ` $${result.refundAmount.toFixed(2)} refund issued.` : ''
              }`
            );
          }}
        />
      )}

      {/* Extend Modal */}
      {selectedBookingForExtend && (
        <ExtendBookingModal
          booking={selectedBookingForExtend}
          onClose={() => setSelectedBookingForExtend(null)}
          onSuccess={() => {
            setSelectedBookingForExtend(null);
            setSuccessToast(`Parking extended successfully for ${selectedBookingForExtend.id}.`);
          }}
        />
      )}

      {/* Detail View Modal */}
      {selectedBookingForDetails && (
        <BookingDetailViewModal
          booking={selectedBookingForDetails}
          lot={lots.find((l) => l.id === selectedBookingForDetails.lotId)}
          onClose={() => setSelectedBookingForDetails(null)}
          onOpenCancel={(b) => {
            setSelectedBookingForDetails(null);
            setSelectedBookingForCancel(b);
          }}
          onOpenExtend={(b) => {
            setSelectedBookingForDetails(null);
            setSelectedBookingForExtend(b);
          }}
          onOpenPassQr={(b) => {
            setSelectedBookingForDetails(null);
            setViewingQrBooking(b);
          }}
        />
      )}
    </div>
  );
};
