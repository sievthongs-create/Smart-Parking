import React, { useState, useMemo } from 'react';
import { useParking } from '../../context/ParkingContext';
import {
  FileText,
  Calendar,
  DollarSign,
  Download,
  TrendingUp,
  Percent,
  Clock,
  Car,
  Filter,
  CheckCircle2,
  ArrowUpRight,
  Layers,
  ChevronDown
} from 'lucide-react';

interface OperatorReportsViewProps {
  facilityId: string;
}

export const OperatorReportsView: React.FC<OperatorReportsViewProps> = ({ facilityId }) => {
  const { bookings, lots, currency, operatorAccounts, currentOperatorId } = useParking();

  const currentLot = lots.find((l) => l.id === facilityId) || lots[0];
  const currentOperator = operatorAccounts.find((op) => op.id === currentOperatorId) || operatorAccounts[0];

  const [reportType, setReportType] = useState<'daily' | 'monthly'>('daily');
  const [dateRange, setDateRange] = useState<'this_month' | 'last_30_days' | 'last_quarter' | 'all'>('this_month');

  // Filter bookings for this facility
  const facilityBookings = useMemo(() => {
    return bookings.filter((b) => b.lotId === facilityId);
  }, [bookings, facilityId]);

  // Daily aggregate breakdown
  const dailyReport = useMemo(() => {
    const dayMap: Record<
      string,
      {
        date: string;
        totalBookings: number;
        completed: number;
        cancelled: number;
        grossCompleted: number;
        commissionEarned: number;
        refunds: number;
        netEarnings: number;
      }
    > = {};

    facilityBookings.forEach((b) => {
      const dateKey = b.createdAt ? b.createdAt.slice(0, 10) : '2026-10-16';
      if (!dayMap[dateKey]) {
        dayMap[dateKey] = {
          date: dateKey,
          totalBookings: 0,
          completed: 0,
          cancelled: 0,
          grossCompleted: 0,
          commissionEarned: 0,
          refunds: 0,
          netEarnings: 0
        };
      }

      dayMap[dateKey].totalBookings++;
      if (b.status === 'completed') {
        dayMap[dateKey].completed++;
        const gross = b.financials?.grossFee ?? b.totalAmount;
        const commRate = b.financials?.commissionRate ?? currentOperator?.commissionRate ?? 0.05;
        const comm = b.financials?.platformCommission ?? Math.round(gross * commRate * 100) / 100;
        const net = gross - comm;

        dayMap[dateKey].grossCompleted += gross;
        dayMap[dateKey].commissionEarned += comm;
        dayMap[dateKey].netEarnings += net;
      } else if (b.status === 'cancelled') {
        dayMap[dateKey].cancelled++;
        dayMap[dateKey].refunds += b.refundAmount || 0;
      }
    });

    return Object.values(dayMap).sort((a, b) => b.date.localeCompare(a.date));
  }, [facilityBookings, currentOperator]);

  // Monthly aggregate breakdown
  const monthlyReport = useMemo(() => {
    const monthMap: Record<
      string,
      {
        month: string;
        monthLabel: string;
        totalBookings: number;
        completed: number;
        cancelled: number;
        grossCompleted: number;
        commissionEarned: number;
        refunds: number;
        netEarnings: number;
      }
    > = {};

    facilityBookings.forEach((b) => {
      const monthKey = b.createdAt ? b.createdAt.slice(0, 7) : '2026-10';
      const [year, monthNum] = monthKey.split('-');
      const dateObj = new Date(parseInt(year), parseInt(monthNum) - 1, 1);
      const label = dateObj.toLocaleString('en-US', { month: 'long', year: 'numeric' });

      if (!monthMap[monthKey]) {
        monthMap[monthKey] = {
          month: monthKey,
          monthLabel: label,
          totalBookings: 0,
          completed: 0,
          cancelled: 0,
          grossCompleted: 0,
          commissionEarned: 0,
          refunds: 0,
          netEarnings: 0
        };
      }

      monthMap[monthKey].totalBookings++;
      if (b.status === 'completed') {
        monthMap[monthKey].completed++;
        const gross = b.financials?.grossFee ?? b.totalAmount;
        const commRate = b.financials?.commissionRate ?? currentOperator?.commissionRate ?? 0.05;
        const comm = b.financials?.platformCommission ?? Math.round(gross * commRate * 100) / 100;
        const net = gross - comm;

        monthMap[monthKey].grossCompleted += gross;
        monthMap[monthKey].commissionEarned += comm;
        monthMap[monthKey].netEarnings += net;
      } else if (b.status === 'cancelled') {
        monthMap[monthKey].cancelled++;
        monthMap[monthKey].refunds += b.refundAmount || 0;
      }
    });

    return Object.values(monthMap).sort((a, b) => b.month.localeCompare(a.month));
  }, [facilityBookings, currentOperator]);

  // Overall totals
  const totals = useMemo(() => {
    return dailyReport.reduce(
      (acc, d) => ({
        totalBookings: acc.totalBookings + d.totalBookings,
        completed: acc.completed + d.completed,
        cancelled: acc.cancelled + d.cancelled,
        grossCompleted: acc.grossCompleted + d.grossCompleted,
        commissionEarned: acc.commissionEarned + d.commissionEarned,
        refunds: acc.refunds + d.refunds,
        netEarnings: acc.netEarnings + d.netEarnings
      }),
      {
        totalBookings: 0,
        completed: 0,
        cancelled: 0,
        grossCompleted: 0,
        commissionEarned: 0,
        refunds: 0,
        netEarnings: 0
      }
    );
  }, [dailyReport]);

  const formatMoney = (usd: number) => {
    if (currency === 'KHR') {
      return `${Math.round(usd * 4000).toLocaleString()} ៛`;
    }
    return `$${usd.toFixed(2)}`;
  };

  const handleExportCSV = () => {
    if (reportType === 'daily') {
      const headers = ['Date', 'Total Bookings', 'Completed', 'Cancelled', 'Gross Fee ($)', 'Commission ($)', 'Refunds ($)', 'Net Operator Payout ($)'];
      const rows = dailyReport.map((d) => [
        d.date,
        d.totalBookings,
        d.completed,
        d.cancelled,
        d.grossCompleted.toFixed(2),
        d.commissionEarned.toFixed(2),
        d.refunds.toFixed(2),
        d.netEarnings.toFixed(2)
      ]);
      const csvContent = [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');
      const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `daily_report_${currentLot.name.replace(/\s+/g, '_')}_${new Date().toISOString().slice(0, 10)}.csv`;
      link.click();
    } else {
      const headers = ['Month', 'Month Label', 'Total Bookings', 'Completed', 'Cancelled', 'Gross Completed ($)', 'Platform Commission ($)', 'Refunds ($)', 'Net Earnings ($)'];
      const rows = monthlyReport.map((m) => [
        m.month,
        `"${m.monthLabel}"`,
        m.totalBookings,
        m.completed,
        m.cancelled,
        m.grossCompleted.toFixed(2),
        m.commissionEarned.toFixed(2),
        m.refunds.toFixed(2),
        m.netEarnings.toFixed(2)
      ]);
      const csvContent = [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');
      const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `monthly_report_${currentLot.name.replace(/\s+/g, '_')}_${new Date().toISOString().slice(0, 10)}.csv`;
      link.click();
    }
  };

  return (
    <div className="space-y-6">
      {/* Header Bar */}
      <div className="bg-white rounded-3xl p-6 border border-slate-200 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <span className="px-2.5 py-1 rounded-full text-[10px] font-bold bg-emerald-50 text-[#0D6B4E] border border-emerald-200">
              Operations & Revenue Reports
            </span>
            <span className="px-2.5 py-1 rounded-full text-[10px] font-bold bg-slate-100 text-slate-700">
              {currentLot.name}
            </span>
          </div>
          <h2 className="text-xl font-extrabold text-slate-900 mt-1">Daily & Monthly Performance Reports</h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Authoritative accounting ledger: gross completed bookings, platform commission deductions, refunds, and operator earnings.
          </p>
        </div>

        {/* View Switcher & Export */}
        <div className="flex items-center gap-2 flex-wrap">
          {/* Daily vs Monthly Segmented Switcher */}
          <div className="bg-slate-100 p-1 rounded-xl flex items-center border border-slate-200 text-xs font-bold">
            <button
              onClick={() => setReportType('daily')}
              className={`px-3 py-1.5 rounded-lg transition cursor-pointer ${
                reportType === 'daily'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-500 hover:text-slate-900'
              }`}
            >
              Daily Reports
            </button>
            <button
              onClick={() => setReportType('monthly')}
              className={`px-3 py-1.5 rounded-lg transition cursor-pointer ${
                reportType === 'monthly'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-500 hover:text-slate-900'
              }`}
            >
              Monthly Reports
            </button>
          </div>

          <button
            onClick={handleExportCSV}
            className="flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#0D6B4E] hover:bg-[#0A5C43] text-white text-xs font-bold shadow-xs transition cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Export CSV</span>
          </button>
        </div>
      </div>

      {/* 4 Financial Stat Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white rounded-3xl p-5 border border-slate-200 shadow-xs">
          <span className="text-xs font-bold text-slate-400 uppercase tracking-wider block">Gross Completed Value</span>
          <div className="text-2xl font-extrabold font-mono text-slate-900 mt-1">
            {formatMoney(totals.grossCompleted)}
          </div>
          <span className="text-[11px] text-slate-500 mt-0.5 block">{totals.completed} completed parking sessions</span>
        </div>

        <div className="bg-white rounded-3xl p-5 border border-slate-200 shadow-xs">
          <span className="text-xs font-bold text-slate-400 uppercase tracking-wider block">Platform Commission</span>
          <div className="text-2xl font-extrabold font-mono text-emerald-700 mt-1">
            -{formatMoney(totals.commissionEarned)}
          </div>
          <span className="text-[11px] text-slate-500 mt-0.5 block">{((currentOperator?.commissionRate ?? 0.05) * 100).toFixed(1)}% agreement deduction</span>
        </div>

        <div className="bg-white rounded-3xl p-5 border border-slate-200 shadow-xs">
          <span className="text-xs font-bold text-slate-400 uppercase tracking-wider block">Refunds & Cancellations</span>
          <div className="text-2xl font-extrabold font-mono text-amber-700 mt-1">
            {formatMoney(totals.refunds)}
          </div>
          <span className="text-[11px] text-slate-500 mt-0.5 block">{totals.cancelled} driver cancellations processed</span>
        </div>

        <div className="bg-white rounded-3xl p-5 border border-slate-200 shadow-xs">
          <span className="text-xs font-bold text-[#0D6B4E] uppercase tracking-wider block">Net Operator Earnings</span>
          <div className="text-2xl font-extrabold font-mono text-[#0D6B4E] mt-1">
            {formatMoney(totals.netEarnings)}
          </div>
          <span className="text-[11px] text-emerald-700 font-semibold mt-0.5 block">Accumulated net earnings</span>
        </div>
      </div>

      {/* Reports Table: Daily or Monthly */}
      <div className="bg-white rounded-3xl border border-slate-200 shadow-xs overflow-hidden">
        <div className="p-4 sm:p-5 border-b border-slate-100 flex items-center justify-between">
          <div>
            <h3 className="font-extrabold text-sm sm:text-base text-slate-900">
              {reportType === 'daily'
                ? `Daily Ledger Breakdown (${dailyReport.length} Days Recorded)`
                : `Monthly Performance Ledger (${monthlyReport.length} Months)`}
            </h3>
            <p className="text-xs text-slate-500">
              {reportType === 'daily'
                ? 'Itemized day-by-day revenue, completed sessions, commission, and net payout balance.'
                : 'Consolidated monthly fiscal performance for accounting statements.'}
            </p>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs border-collapse">
            <thead>
              <tr className="border-b border-slate-200 text-slate-400 font-bold uppercase text-[10px] bg-slate-50/50">
                <th className="py-3 px-4">{reportType === 'daily' ? 'Date' : 'Month'}</th>
                <th className="py-3 px-4">Bookings</th>
                <th className="py-3 px-4">Completed</th>
                <th className="py-3 px-4">Cancelled</th>
                <th className="py-3 px-4 font-mono">Gross Value</th>
                <th className="py-3 px-4 font-mono">Platform Commission</th>
                <th className="py-3 px-4 font-mono">Refunds</th>
                <th className="py-3 px-4 font-mono text-[#0D6B4E]">Net Payout</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {reportType === 'daily' ? (
                dailyReport.length === 0 ? (
                  <tr>
                    <td colSpan={8} className="py-10 text-center text-slate-400">
                      No daily records found.
                    </td>
                  </tr>
                ) : (
                  dailyReport.map((d) => (
                    <tr key={d.date} className="hover:bg-slate-50/80 transition">
                      <td className="py-3 px-4 font-mono font-bold text-slate-900">{d.date}</td>
                      <td className="py-3 px-4 font-semibold text-slate-700">{d.totalBookings}</td>
                      <td className="py-3 px-4 text-emerald-700 font-bold">{d.completed}</td>
                      <td className="py-3 px-4 text-amber-600 font-semibold">{d.cancelled}</td>
                      <td className="py-3 px-4 font-mono font-bold text-slate-900">{formatMoney(d.grossCompleted)}</td>
                      <td className="py-3 px-4 font-mono text-emerald-700 font-bold">-{formatMoney(d.commissionEarned)}</td>
                      <td className="py-3 px-4 font-mono text-amber-600">{formatMoney(d.refunds)}</td>
                      <td className="py-3 px-4 font-mono font-bold text-[#0D6B4E]">{formatMoney(d.netEarnings)}</td>
                    </tr>
                  ))
                )
              ) : monthlyReport.length === 0 ? (
                <tr>
                  <td colSpan={8} className="py-10 text-center text-slate-400">
                    No monthly records found.
                  </td>
                </tr>
              ) : (
                monthlyReport.map((m) => (
                  <tr key={m.month} className="hover:bg-slate-50/80 transition">
                    <td className="py-3.5 px-4">
                      <div className="font-bold text-slate-900">{m.monthLabel}</div>
                      <div className="text-[10px] text-slate-400 font-mono">{m.month}</div>
                    </td>
                    <td className="py-3.5 px-4 font-semibold text-slate-700">{m.totalBookings}</td>
                    <td className="py-3.5 px-4 text-emerald-700 font-bold">{m.completed}</td>
                    <td className="py-3.5 px-4 text-amber-600 font-semibold">{m.cancelled}</td>
                    <td className="py-3.5 px-4 font-mono font-bold text-slate-900 text-sm">{formatMoney(m.grossCompleted)}</td>
                    <td className="py-3.5 px-4 font-mono text-emerald-700 font-bold">-{formatMoney(m.commissionEarned)}</td>
                    <td className="py-3.5 px-4 font-mono text-amber-600">{formatMoney(m.refunds)}</td>
                    <td className="py-3.5 px-4 font-mono font-bold text-[#0D6B4E] text-sm">{formatMoney(m.netEarnings)}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
