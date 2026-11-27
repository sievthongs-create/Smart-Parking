import React, { useState } from 'react';
import {
  History,
  Search,
  Filter,
  Download,
  ShieldCheck,
  ShieldAlert,
  Clock,
  User,
  CheckCircle2,
  AlertCircle
} from 'lucide-react';

interface AuditLogEntry {
  id: string;
  timestamp: string;
  adminEmail: string;
  action: string;
  targetEntity: string;
  status: 'SUCCESS' | 'DENIED' | 'FLAGGED';
  ipAddress: string;
  details: string;
}

const INITIAL_AUDIT_LOGS: AuditLogEntry[] = [
  {
    id: 'aud-001',
    timestamp: '2026-10-17 07:45:12',
    adminEmail: 'admin@smartparking.gov.kh',
    action: 'ADMIN_APPROVE_PAYOUT',
    targetEntity: 'op-aeon (Payout #PAY-2026-001)',
    status: 'SUCCESS',
    ipAddress: '103.216.50.14',
    details: 'Approved $142.50 via ABA Bank (Ref: ABA-TX-882190)',
  },
  {
    id: 'aud-002',
    timestamp: '2026-10-16 16:30:00',
    adminEmail: 'admin@smartparking.gov.kh',
    action: 'ADMIN_RESOLVE_DISPUTE',
    targetEntity: 'Booking #BK-KH-2026-8821',
    status: 'SUCCESS',
    ipAddress: '103.216.50.14',
    details: 'Full refund $2.50 issued to Vireak Dara due to barrier timeout',
  },
  {
    id: 'aud-003',
    timestamp: '2026-10-16 11:15:22',
    adminEmail: 'admin@smartparking.gov.kh',
    action: 'ADMIN_UPDATE_OPERATOR_COMMISSION',
    targetEntity: 'op-chipmong',
    status: 'SUCCESS',
    ipAddress: '103.216.50.14',
    details: 'Commercial agreement adjusted from 5.0% to 4.5% based on contract SPC-AGR-2026-005',
  },
  {
    id: 'aud-004',
    timestamp: '2026-10-15 14:05:40',
    adminEmail: 'admin@smartparking.gov.kh',
    action: 'ADMIN_VERIFY_LISTING',
    targetEntity: 'lot-vattanac (Vattanac Capital Tower)',
    status: 'SUCCESS',
    ipAddress: '103.216.50.14',
    details: 'Approved municipal parking permit and fire safety certificate v2',
  },
  {
    id: 'aud-005',
    timestamp: '2026-10-15 09:20:11',
    adminEmail: 'security@smartparking.gov.kh',
    action: 'OPERATOR_TAMPER_COMMISSION_ATTEMPT',
    targetEntity: 'op-city-center',
    status: 'DENIED',
    ipAddress: '116.212.155.8',
    details: 'Client attempted direct modification of commissionRate. Rejected by server RBAC.',
  },
];

export const AdminAuditHistoryView: React.FC = () => {
  const [logs, setLogs] = useState<AuditLogEntry[]>(INITIAL_AUDIT_LOGS);
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | 'SUCCESS' | 'DENIED'>('all');

  const filteredLogs = logs.filter((log) => {
    const matchSearch =
      searchQuery === '' ||
      log.action.toLowerCase().includes(searchQuery.toLowerCase()) ||
      log.targetEntity.toLowerCase().includes(searchQuery.toLowerCase()) ||
      log.adminEmail.toLowerCase().includes(searchQuery.toLowerCase()) ||
      log.details.toLowerCase().includes(searchQuery.toLowerCase());
    const matchStatus = statusFilter === 'all' || log.status === statusFilter;
    return matchSearch && matchStatus;
  });

  const handleExportCSV = () => {
    const headers = ['ID', 'Timestamp', 'Admin Email', 'Action', 'Target Entity', 'Status', 'IP Address', 'Details'];
    const rows = filteredLogs.map((l) => [
      l.id,
      l.timestamp,
      l.adminEmail,
      l.action,
      `"${l.targetEntity.replace(/"/g, '""')}"`,
      l.status,
      l.ipAddress,
      `"${l.details.replace(/"/g, '""')}"`,
    ]);

    const csvContent = [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `smart_parking_admin_audit_log_${new Date().toISOString().slice(0, 10)}.csv`;
    link.click();
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="bg-white rounded-3xl p-6 border border-slate-200 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <span className="px-2.5 py-1 rounded-full text-[10px] font-bold bg-indigo-50 text-indigo-700 border border-indigo-200">
              Security & Compliance
            </span>
            <span className="px-2.5 py-1 rounded-full text-[10px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
              Immutable Records
            </span>
          </div>
          <h2 className="text-xl font-extrabold text-slate-900 mt-1">Operational Audit History</h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Cryptographically timestamped audit trail of sensitive administrative actions and security evaluations.
          </p>
        </div>

        <button
          onClick={handleExportCSV}
          className="flex items-center gap-2 px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold shadow-xs transition cursor-pointer self-start sm:self-auto"
        >
          <Download className="w-3.5 h-3.5" />
          <span>Export Audit Log (CSV)</span>
        </button>
      </div>

      {/* Filter Bar */}
      <div className="bg-white rounded-3xl p-4 border border-slate-200 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          {(['all', 'SUCCESS', 'DENIED'] as const).map((st) => (
            <button
              key={st}
              onClick={() => setStatusFilter(st)}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold transition cursor-pointer ${
                statusFilter === st ? 'bg-indigo-600 text-white shadow-xs' : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
              }`}
            >
              {st === 'all' ? 'All Events' : st}
            </button>
          ))}
        </div>

        <div className="relative">
          <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-2.5" />
          <input
            type="text"
            placeholder="Search action, email, or target..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="pl-8 pr-3 py-1.5 text-xs rounded-xl border border-slate-200 text-slate-800 outline-none w-full sm:w-64"
          />
        </div>
      </div>

      {/* Audit Log Table */}
      <div className="bg-white rounded-3xl border border-slate-200 shadow-xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs border-collapse">
            <thead>
              <tr className="border-b border-slate-200 text-slate-400 font-bold uppercase text-[10px] bg-slate-50/50">
                <th className="py-3 px-4">Timestamp & ID</th>
                <th className="py-3 px-4">Admin Principal</th>
                <th className="py-3 px-4">Action Type</th>
                <th className="py-3 px-4">Target Entity</th>
                <th className="py-3 px-4">Status</th>
                <th className="py-3 px-4">Operational Details</th>
                <th className="py-3 px-4 text-right">Client IP</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredLogs.map((log) => (
                <tr key={log.id} className="hover:bg-slate-50/80 transition">
                  <td className="py-3.5 px-4 font-mono text-[11px]">
                    <div className="font-bold text-slate-900">{log.timestamp}</div>
                    <div className="text-[10px] text-slate-400">{log.id}</div>
                  </td>
                  <td className="py-3.5 px-4 font-medium text-slate-800">
                    <div className="flex items-center gap-1.5">
                      <User className="w-3 h-3 text-slate-400" />
                      <span>{log.adminEmail}</span>
                    </div>
                  </td>
                  <td className="py-3.5 px-4 font-mono font-bold text-xs text-indigo-700">
                    {log.action}
                  </td>
                  <td className="py-3.5 px-4 font-semibold text-slate-800 max-w-[160px] truncate">
                    {log.targetEntity}
                  </td>
                  <td className="py-3.5 px-4">
                    <span
                      className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                        log.status === 'SUCCESS'
                          ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                          : 'bg-rose-50 text-rose-700 border border-rose-200'
                      }`}
                    >
                      {log.status}
                    </span>
                  </td>
                  <td className="py-3.5 px-4 text-slate-600 text-[11px] max-w-xs">
                    {log.details}
                  </td>
                  <td className="py-3.5 px-4 text-right font-mono text-slate-400 text-[11px]">
                    {log.ipAddress}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
