import React, { useState } from 'react';
import { useParking } from '../../context/ParkingContext';
import {
  Clock,
  Car,
  Search,
  Filter,
  ArrowDownLeft,
  ArrowUpRight,
  ShieldCheck,
  CheckCircle
} from 'lucide-react';

interface RecentActivityTableProps {
  facilityId?: string;
}

export const RecentActivityTable: React.FC<RecentActivityTableProps> = ({ facilityId }) => {
  const { recentActivities, currency, t, lots } = useParking();
  const currentLot = lots.find((l) => l.id === facilityId);
  const [filterAction, setFilterAction] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState<string>('');

  const formatFee = (usd?: number) => {
    if (!usd) return '-';
    if (currency === 'KHR') {
      return `${Math.round(usd * 4000).toLocaleString()} ៛`;
    }
    return `$${usd.toFixed(2)}`;
  };

  const filtered = recentActivities.filter((act) => {
    const matchAction = filterAction === 'all' || act.action.toLowerCase() === filterAction.toLowerCase();
    const matchSearch =
      act.vehiclePlate.toLowerCase().includes(searchQuery.toLowerCase()) ||
      act.spaceNumber.toLowerCase().includes(searchQuery.toLowerCase()) ||
      act.lotName.toLowerCase().includes(searchQuery.toLowerCase());
    const matchFacility = !currentLot || act.lotName.toLowerCase().includes(currentLot.name.toLowerCase());
    return matchAction && matchSearch && matchFacility;
  });

  const getActionBadge = (action: string) => {
    switch (action) {
      case 'Parked':
        return (
          <span className="font-semibold text-emerald-700 text-xs">
            Parked
          </span>
        );
      case 'Left':
        return (
          <span className="font-medium text-slate-500 text-xs">
            Departed
          </span>
        );
      case 'Reserved':
        return (
          <span className="font-semibold text-amber-700 text-xs">
            Reserved
          </span>
        );
      default:
        return (
          <span className="font-semibold text-blue-700 text-xs">
            Settled
          </span>
        );
    }
  };

  return (
    <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
      {/* Table Header controls */}
      <div className="p-4 sm:p-5 border-b border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h3 className="font-bold text-slate-900 text-base">{t.recentActivityTitle}</h3>
          <p className="text-xs text-slate-500">
            Real-time automated ALPR plate logs and smart sensor telemetry
          </p>
        </div>

        <div className="flex items-center gap-2">
          {/* Search */}
          <div className="relative">
            <Search className="w-3.5 h-3.5 absolute left-2.5 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search plate or space..."
              className="text-xs pl-8 pr-3 py-1.5 rounded-xl border border-slate-200 focus:border-[#0D6B4E] focus:ring-1 focus:ring-emerald-600/30 outline-none w-44"
            />
          </div>

          {/* Action Filter */}
          <select
            value={filterAction}
            onChange={(e) => setFilterAction(e.target.value)}
            className="text-xs py-1.5 px-2.5 rounded-xl border border-slate-200 text-slate-700 bg-white outline-none cursor-pointer"
          >
            <option value="all">All Actions</option>
            <option value="parked">Parked</option>
            <option value="left">Left</option>
            <option value="reserved">Reserved</option>
          </select>
        </div>
      </div>

      {/* Table Body */}
      <div className="overflow-x-auto">
        <table className="w-full text-left text-xs">
          <thead className="bg-slate-50 text-slate-500 uppercase font-semibold text-[10px] tracking-wider border-b border-slate-200">
            <tr>
              <th className="py-3 px-4">Time</th>
              <th className="py-3 px-4">Vehicle Plate</th>
              <th className="py-3 px-4">Status / Action</th>
              <th className="py-3 px-4">Space</th>
              <th className="py-3 px-4">Facility Lot</th>
              <th className="py-3 px-4 text-right">Fee Collected</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 text-slate-700">
            {filtered.length === 0 ? (
              <tr>
                <td colSpan={6} className="py-8 text-center text-slate-400">
                  No gate events matching criteria.
                </td>
              </tr>
            ) : (
              filtered.map((act) => (
                <tr key={act.id} className="hover:bg-slate-50/70 transition">
                  <td className="py-3 px-4 font-mono tabular-nums text-slate-500 whitespace-nowrap">
                    {act.timestamp}
                  </td>
                  <td className="py-3 px-4">
                    <span className="font-mono font-semibold text-slate-900 tracking-wide">
                      {act.vehiclePlate}
                    </span>
                  </td>
                  <td className="py-3 px-4">{getActionBadge(act.action)}</td>
                  <td className="py-3 px-4 font-mono font-bold text-slate-900">
                    {act.spaceNumber}
                  </td>
                  <td className="py-3 px-4 text-slate-600 truncate max-w-[180px]">
                    {act.lotName}
                  </td>
                  <td className="py-3 px-4 text-right font-semibold text-slate-900 font-mono tabular-nums">
                    {formatFee(act.fee)}
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
};
