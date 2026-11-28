import React, { useState } from 'react';
import { useParking } from '../../context/ParkingContext';
import {
  X,
  FileDown,
  Printer,
  Calendar,
  CheckCircle,
  FileSpreadsheet
} from 'lucide-react';

interface ReportsExportModalProps {
  isOpen?: boolean;
  onClose: () => void;
  facilityName?: string;
}

export const ReportsExportModal: React.FC<ReportsExportModalProps> = ({ onClose, facilityName }) => {
  const { recentActivities, lots, spaces, currency } = useParking();
  const [dateRange, setDateRange] = useState<string>('today');
  const [downloadSuccess, setDownloadSuccess] = useState<string | null>(null);

  const handleExportCsv = () => {
    // Generate CSV content
    const headers = ['Timestamp', 'Vehicle Plate', 'Action', 'Space', 'Lot Name', 'Fee (USD)'];
    const rows = recentActivities.map((act) => [
      act.timestamp,
      `"${act.vehiclePlate}"`,
      act.action,
      act.spaceNumber,
      `"${act.lotName}"`,
      act.fee ? act.fee.toFixed(2) : '0.00'
    ]);

    const csvContent = 'data:text/csv;charset=utf-8,' + [headers.join(','), ...rows.map((e) => e.join(','))].join('\n');
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement('a');
    link.setAttribute('href', encodedUri);
    link.setAttribute('download', `Smart_Parking_Cambodia_Report_${dateRange}_${new Date().toISOString().slice(0, 10)}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);

    setDownloadSuccess('CSV Exported Successfully');
    setTimeout(() => setDownloadSuccess(null), 3000);
  };

  const handlePrintPdf = () => {
    const reportHtml = `<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <title>Smart Parking Cambodia - Facility Operations Report (${dateRange})</title>
  <link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&family=Battambang:wght@400;700&family=Noto+Sans+Khmer:wght@400;700&display=swap" rel="stylesheet">
  <style>
    @font-face { font-family: 'Inter'; font-weight: 400 900; src: local('Inter'), url('${window.location.origin}/fonts/inter-latin.woff2') format('woff2'); }
    @font-face { font-family: 'Khmer OS Battambang'; font-weight: 400; src: local('Khmer OS Battambang'), local('KhmerOSBattambang'), url('${window.location.origin}/fonts/battambang-khmer-400.woff2') format('woff2'); unicode-range: U+1780-17FF, U+19E0-19FF, U+200C-200D, U+25CC; }
    @font-face { font-family: 'Khmer OS Battambang'; font-weight: 700; src: local('Khmer OS Battambang Bold'), local('Khmer OS Battambang'), local('KhmerOSBattambang'), url('${window.location.origin}/fonts/battambang-khmer-700.woff2') format('woff2'); unicode-range: U+1780-17FF, U+19E0-19FF, U+200C-200D, U+25CC; }
    body { font-family: 'Khmer OS Battambang', 'Inter', -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, 'Battambang', 'Noto Sans Khmer', sans-serif; padding: 28px; color: #0f172a; margin: 0; line-height: 1.6; }
    h1 { color: #1e3a8a; font-size: 22px; margin-bottom: 4px; }
    p.subtitle { color: #64748b; font-size: 13px; margin-top: 0; }
    .kpis { display: flex; gap: 16px; margin: 20px 0; }
    .kpi { flex: 1; border: 1px solid #e2e8f0; background: #f8fafc; border-radius: 8px; padding: 12px; }
    .kpi-title { font-size: 11px; text-transform: uppercase; color: #64748b; font-weight: 600; }
    .kpi-val { font-size: 18px; font-weight: bold; color: #0f172a; margin-top: 4px; }
    table { width: 100%; border-collapse: collapse; margin-top: 16px; font-size: 12px; }
    th, td { border: 1px solid #e2e8f0; padding: 8px 10px; text-align: left; }
    th { background: #f1f5f9; font-weight: 600; color: #334155; }
    tr:nth-child(even) { background: #f8fafc; }
    .footer { margin-top: 24px; font-size: 11px; color: #94a3b8; text-align: center; }
  </style>
</head>
<body>
  <h1>Smart Parking Cambodia · Facility Operations Report</h1>
  <p class="subtitle">Generated on ${new Date().toLocaleString()} · Scope: ${dateRange.toUpperCase()}</p>
  <div class="kpis">
    <div class="kpi">
      <div class="kpi-title">Gate Movements</div>
      <div class="kpi-val">${recentActivities.length} Entries</div>
    </div>
    <div class="kpi">
      <div class="kpi-title">Gross Tariffs</div>
      <div class="kpi-val">$842.50 USD</div>
    </div>
    <div class="kpi">
      <div class="kpi-title">Average Occupancy</div>
      <div class="kpi-val">72.4%</div>
    </div>
  </div>
  <table>
    <thead>
      <tr>
        <th>Timestamp</th>
        <th>Vehicle Plate</th>
        <th>Action</th>
        <th>Space</th>
        <th>Lot Facility</th>
        <th>Fee (USD)</th>
      </tr>
    </thead>
    <tbody>
      ${recentActivities.map((act) => `
        <tr>
          <td>${act.timestamp}</td>
          <td><strong>${act.vehiclePlate}</strong></td>
          <td>${act.action}</td>
          <td>${act.spaceNumber}</td>
          <td>${act.lotName}</td>
          <td>$${act.fee ? act.fee.toFixed(2) : '0.00'}</td>
        </tr>
      `).join('')}
    </tbody>
  </table>
  <div class="footer">Smart Parking Cambodia · National Smart Mobility Infrastructure</div>
</body>
</html>`;

    const blob = new Blob([reportHtml], { type: 'text/html' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `Smart_Parking_Cambodia_Report_${dateRange}_${new Date().toISOString().slice(0, 10)}.html`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);

    setDownloadSuccess('Printable Report Downloaded');
    setTimeout(() => setDownloadSuccess(null), 3000);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-slate-950/70 backdrop-blur-sm animate-in fade-in"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="bg-white rounded-3xl shadow-2xl border border-slate-200 max-w-lg w-full p-5 sm:p-6 space-y-4 sm:space-y-5 max-h-[92vh] overflow-y-auto">
        <div className="flex items-center justify-between border-b border-slate-100 pb-3">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center">
              <FileDown className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-bold text-slate-900 text-base">Export Facility Reports</h3>
              <p className="text-xs text-slate-500">Occupancy statistics, revenue reconciliation & gate logs</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1 rounded-full text-slate-400 hover:text-slate-600 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Date Filter */}
        <div>
          <label className="block text-xs font-bold text-slate-700 mb-1.5 flex items-center gap-1.5">
            <Calendar className="w-3.5 h-3.5 text-slate-500" />
            Report Period
          </label>
          <div className="grid grid-cols-3 gap-2">
            {[
              { id: 'today', label: 'Today' },
              { id: 'week', label: 'This Week' },
              { id: 'month', label: 'This Month' }
            ].map((p) => (
              <button
                key={p.id}
                type="button"
                onClick={() => setDateRange(p.id)}
                className={`py-2 px-3 rounded-xl text-xs font-semibold border transition cursor-pointer ${
                  dateRange === p.id
                    ? 'border-blue-600 bg-blue-50 text-blue-700'
                    : 'border-slate-200 text-slate-600'
                }`}
              >
                {p.label}
              </button>
            ))}
          </div>
        </div>

        {/* Summary preview */}
        <div className="bg-slate-50 rounded-2xl p-4 border border-slate-200 text-xs space-y-2">
          <div className="flex justify-between text-slate-600">
            <span>Total Gate Movements Logged:</span>
            <span className="font-bold text-slate-900">{recentActivities.length} entries</span>
          </div>
          <div className="flex justify-between text-slate-600">
            <span>Aggregated Gross Tariffs:</span>
            <span className="font-bold text-emerald-600">$842.50 USD (3,370,000 KHR)</span>
          </div>
          <div className="flex justify-between text-slate-600">
            <span>Average Occupancy:</span>
            <span className="font-bold text-blue-600">72.4%</span>
          </div>
        </div>

        {downloadSuccess && (
          <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-700 text-xs font-semibold flex items-center gap-2">
            <CheckCircle className="w-4 h-4 text-emerald-600" />
            <span>{downloadSuccess}</span>
          </div>
        )}

        {/* Actions */}
        <div className="grid grid-cols-2 gap-3 pt-2">
          <button
            onClick={handleExportCsv}
            className="flex items-center justify-center gap-2 py-3 px-4 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs shadow-md transition cursor-pointer"
          >
            <FileSpreadsheet className="w-4 h-4" />
            <span>Download CSV</span>
          </button>

          <button
            onClick={handlePrintPdf}
            className="flex items-center justify-center gap-2 py-3 px-4 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs shadow-md transition cursor-pointer"
          >
            <Printer className="w-4 h-4" />
            <span>Printable PDF</span>
          </button>
        </div>
      </div>
    </div>
  );
};
