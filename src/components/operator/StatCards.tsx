import React, { useMemo } from 'react';
import { useParking } from '../../context/ParkingContext';
import {
  Car,
  CheckCircle,
  Percent,
  DollarSign,
  TrendingUp,
  AlertCircle
} from 'lucide-react';

interface StatCardsProps {
  facilityId?: string;
}

export const StatCards: React.FC<StatCardsProps> = ({ facilityId }) => {
  const { lots, spaces, bookings, currency, t, operatorAccounts, currentOperatorId } = useParking();

  const currentLot = lots.find((l) => l.id === facilityId) || lots[0];
  const currentOperator = operatorAccounts.find((op) => op.id === currentOperatorId) || operatorAccounts[0];

  // Authoritative calculations for this facility
  const facilitySpaces = useMemo(() => {
    return spaces.filter((s) => !facilityId || s.lotId === facilityId);
  }, [spaces, facilityId]);

  const totalSpaces = currentLot?.totalSpaces || (facilitySpaces.length > 0 ? facilitySpaces.length : 120);
  const availableCount = currentLot?.availableSpaces !== undefined ? currentLot.availableSpaces : facilitySpaces.filter((s) => s.status === 'available').length;
  const occupiedCount = Math.max(0, totalSpaces - availableCount);

  const occupancyRate = totalSpaces > 0 ? Math.round((occupiedCount / totalSpaces) * 100) : 0;

  // Real bookings completed for this facility
  const facilityCompletedBookings = useMemo(() => {
    return bookings.filter((b) => (!facilityId || b.lotId === facilityId) && b.status === 'completed');
  }, [bookings, facilityId]);

  const completedRevenueUsd = useMemo(() => {
    return facilityCompletedBookings.reduce((sum, b) => sum + (b.financials?.grossFee ?? b.totalAmount), 0);
  }, [facilityCompletedBookings]);

  const commRate = currentOperator?.commissionRate ?? 0.05;
  const netEarningsUsd = completedRevenueUsd * (1 - commRate);

  const completedRevenueKhr = Math.round(completedRevenueUsd * 4000);

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
      {/* Total Spaces */}
      <div className="bg-white rounded-3xl p-5 border border-slate-200/80 shadow-xs flex items-center justify-between">
        <div>
          <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider block">
            {t.totalSpaces}
          </span>
          <div className="text-2xl font-bold font-mono tabular-nums text-slate-900 mt-1">
            {totalSpaces}
          </div>
          <span className="text-[11px] text-slate-500 mt-0.5 block">
            {currentLot?.levels ? `${currentLot.levels.length} floor levels` : 'Facility Capacity'}
          </span>
        </div>
        <div className="w-11 h-11 rounded-2xl bg-slate-100 text-slate-700 flex items-center justify-center shrink-0">
          <Car className="w-5 h-5" />
        </div>
      </div>

      {/* Available Spaces */}
      <div className="bg-white rounded-3xl p-5 border border-slate-200/80 shadow-xs flex items-center justify-between">
        <div>
          <span className="text-xs font-semibold text-[#0D6B4E] uppercase tracking-wider block">
            {t.available}
          </span>
          <div className="text-2xl font-bold font-mono tabular-nums text-[#0D6B4E] mt-1">
            {availableCount}
          </div>
          <span className="text-[11px] text-emerald-800 font-medium mt-0.5 block flex items-center gap-1.5">
            <span className="w-1.5 h-1.5 rounded-full bg-[#0D6B4E]"></span>
            Real-time verified
          </span>
        </div>
        <div className="w-11 h-11 rounded-2xl bg-emerald-50 text-[#0D6B4E] flex items-center justify-center shrink-0">
          <CheckCircle className="w-5 h-5" />
        </div>
      </div>

      {/* Occupied Spaces & Rate */}
      <div className="bg-white rounded-3xl p-5 border border-slate-200/80 shadow-xs flex items-center justify-between">
        <div>
          <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider block">
            {t.occupancyRate}
          </span>
          <div className="text-2xl font-bold font-mono tabular-nums text-slate-900 mt-1 flex items-baseline gap-2">
            <span>{occupancyRate}%</span>
            <span className="text-xs text-[#0D6B4E] font-semibold font-sans flex items-center gap-0.5">
              Live rate
            </span>
          </div>
          <span className="text-[11px] text-slate-500 mt-0.5 block tabular-nums">
            {occupiedCount} bays currently filled
          </span>
        </div>
        <div className="w-11 h-11 rounded-2xl bg-emerald-50 text-[#0D6B4E] flex items-center justify-center shrink-0">
          <Percent className="w-5 h-5" />
        </div>
      </div>

      {/* Completed Gross Revenue */}
      <div className="bg-white rounded-3xl p-5 border border-slate-200/80 shadow-xs flex items-center justify-between">
        <div>
          <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider block">
            Realized Gross Revenue
          </span>
          <div className="text-2xl font-bold font-mono tabular-nums text-slate-900 mt-1">
            {currency === 'USD' ? `$${completedRevenueUsd.toFixed(2)}` : `${completedRevenueKhr.toLocaleString()} ៛`}
          </div>
          <span className="text-[11px] text-emerald-600 mt-0.5 block font-mono font-bold">
            Net: ${netEarningsUsd.toFixed(2)} (95%)
          </span>
        </div>
        <div className="w-11 h-11 rounded-2xl bg-amber-50 text-amber-600 flex items-center justify-center shrink-0">
          <DollarSign className="w-5 h-5" />
        </div>
      </div>
    </div>
  );
};
