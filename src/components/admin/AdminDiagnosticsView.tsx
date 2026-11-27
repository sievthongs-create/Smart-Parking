import React, { useState } from 'react';
import {
  Activity,
  AlertTriangle,
  CheckCircle2,
  RefreshCw,
  Server,
  Zap,
  CreditCard,
  MessageSquare,
  MapPin,
  Clock,
  ShieldCheck,
  RotateCw
} from 'lucide-react';

interface GatewayStatus {
  name: string;
  type: string;
  status: 'ONLINE' | 'DEGRADED' | 'OFFLINE';
  uptime: string;
  latencyMs: number;
  lastWebhookTimestamp: string;
  failedAttempts24h: number;
}

interface ErrorLogItem {
  id: string;
  service: string;
  errorCode: string;
  message: string;
  timestamp: string;
  status: 'resolved' | 'unresolved';
}

const GATEWAYS: GatewayStatus[] = [
  {
    name: 'Bakong KHQR (National Bank of Cambodia)',
    type: 'Interbank Settlement',
    status: 'ONLINE',
    uptime: '99.96%',
    latencyMs: 240,
    lastWebhookTimestamp: '2 mins ago',
    failedAttempts24h: 1,
  },
  {
    name: 'ABA PayWay & KHQR Push Notifications',
    type: 'Commercial Acquiring',
    status: 'ONLINE',
    uptime: '99.98%',
    latencyMs: 180,
    lastWebhookTimestamp: '1 min ago',
    failedAttempts24h: 0,
  },
  {
    name: 'Wing Bank (Cambodia) Plc Gateway',
    type: 'Mobile Wallet & QR',
    status: 'ONLINE',
    uptime: '99.85%',
    latencyMs: 290,
    lastWebhookTimestamp: '5 mins ago',
    failedAttempts24h: 2,
  },
  {
    name: 'Telegram Bot Notification Dispatcher',
    type: 'Driver & Operator Alerts',
    status: 'ONLINE',
    uptime: '99.99%',
    latencyMs: 110,
    lastWebhookTimestamp: 'Just now',
    failedAttempts24h: 0,
  },
  {
    name: 'Google Maps Directions & Distance Matrix',
    type: 'Routing & Traffic API',
    status: 'ONLINE',
    uptime: '100.0%',
    latencyMs: 140,
    lastWebhookTimestamp: 'Real-time',
    failedAttempts24h: 0,
  },
];

const INITIAL_ERRORS: ErrorLogItem[] = [
  {
    id: 'err-01',
    service: 'Bakong KHQR',
    errorCode: 'GW_TIMEOUT_504',
    message: 'Webhook acknowledgment delay for transaction BK-KH-2026-8802. Retried successfully.',
    timestamp: '2026-10-16 18:22:10',
    status: 'resolved',
  },
  {
    id: 'err-02',
    service: 'Wing Bank',
    errorCode: 'WING_INSUFFICIENT_FUNDS_402',
    message: 'Driver wallet payment declined due to balance. Fallback prompted to ABA Pay.',
    timestamp: '2026-10-16 14:15:30',
    status: 'resolved',
  },
  {
    id: 'err-03',
    service: 'Telegram Dispatcher',
    errorCode: 'TG_RATE_LIMIT_429',
    message: 'Broadcast queue throttled: 2 reminder messages queued with 1000ms delay.',
    timestamp: '2026-10-17 03:10:45',
    status: 'resolved',
  },
];

export const AdminDiagnosticsView: React.FC = () => {
  const [gateways, setGateways] = useState<GatewayStatus[]>(GATEWAYS);
  const [errorLogs, setErrorLogs] = useState<ErrorLogItem[]>(INITIAL_ERRORS);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [retriedId, setRetriedId] = useState<string | null>(null);

  const handleRefresh = () => {
    setIsRefreshing(true);
    setTimeout(() => {
      setIsRefreshing(false);
    }, 600);
  };

  const handleRetryError = (id: string) => {
    setRetriedId(id);
    setTimeout(() => {
      setErrorLogs((prev) =>
        prev.map((e) => (e.id === id ? { ...e, status: 'resolved' } : e))
      );
      setRetriedId(null);
    }, 800);
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="bg-white rounded-3xl p-6 border border-slate-200 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <span className="px-2.5 py-1 rounded-full text-[10px] font-bold bg-indigo-50 text-indigo-700 border border-indigo-200">
              Platform Integration Health
            </span>
            <span className="px-2.5 py-1 rounded-full text-[10px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200 flex items-center gap-1">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
              All Core Gateways Live
            </span>
          </div>
          <h2 className="text-xl font-extrabold text-slate-900 mt-1">Payment & API Diagnostics</h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Real-time telemetry, transaction latency, webhook reliability, and integration error logs.
          </p>
        </div>

        <button
          onClick={handleRefresh}
          disabled={isRefreshing}
          className="flex items-center gap-2 px-4 py-2 rounded-xl bg-white hover:bg-slate-50 text-slate-700 text-xs font-bold border border-slate-200 shadow-2xs transition cursor-pointer self-start sm:self-auto"
        >
          <RotateCw className={`w-3.5 h-3.5 text-slate-500 ${isRefreshing ? 'animate-spin' : ''}`} />
          <span>Refresh Telemetry</span>
        </button>
      </div>

      {/* Gateway Cards Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {gateways.map((gw) => (
          <div key={gw.name} className="bg-white rounded-3xl p-5 border border-slate-200 shadow-xs space-y-3">
            <div className="flex items-start justify-between gap-2">
              <div>
                <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block">
                  {gw.type}
                </span>
                <h4 className="font-extrabold text-sm text-slate-900 mt-0.5 leading-snug">{gw.name}</h4>
              </div>
              <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200 shrink-0">
                {gw.status}
              </span>
            </div>

            <div className="grid grid-cols-2 gap-2 pt-2 border-t border-slate-100 text-xs">
              <div>
                <span className="text-[10px] text-slate-400 block">Uptime</span>
                <span className="font-mono font-bold text-slate-800">{gw.uptime}</span>
              </div>
              <div>
                <span className="text-[10px] text-slate-400 block">Avg Latency</span>
                <span className="font-mono font-bold text-emerald-600">{gw.latencyMs} ms</span>
              </div>
              <div>
                <span className="text-[10px] text-slate-400 block">Last Ping</span>
                <span className="font-mono text-[11px] text-slate-600">{gw.lastWebhookTimestamp}</span>
              </div>
              <div>
                <span className="text-[10px] text-slate-400 block">Errors (24h)</span>
                <span className={`font-mono font-bold ${gw.failedAttempts24h > 0 ? 'text-amber-600' : 'text-slate-500'}`}>
                  {gw.failedAttempts24h} retried
                </span>
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Integration Error Logs Table */}
      <div className="bg-white rounded-3xl border border-slate-200 shadow-xs overflow-hidden">
        <div className="p-4 sm:p-5 border-b border-slate-100 flex items-center justify-between">
          <div>
            <h3 className="font-extrabold text-sm sm:text-base text-slate-900">
              Recent Integration Failure & Retry Logs
            </h3>
            <p className="text-xs text-slate-500">Recorded gateway timeouts, webhook delays, and dispatch failures.</p>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs border-collapse">
            <thead>
              <tr className="border-b border-slate-200 text-slate-400 font-bold uppercase text-[10px] bg-slate-50/50">
                <th className="py-3 px-4">Log ID & Service</th>
                <th className="py-3 px-4">Error Code</th>
                <th className="py-3 px-4">Diagnostic Details</th>
                <th className="py-3 px-4">Timestamp</th>
                <th className="py-3 px-4">State</th>
                <th className="py-3 px-4 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {errorLogs.map((item) => (
                <tr key={item.id} className="hover:bg-slate-50/80 transition">
                  <td className="py-3.5 px-4">
                    <div className="font-mono font-bold text-slate-900">{item.id}</div>
                    <div className="text-[11px] text-indigo-700 font-semibold">{item.service}</div>
                  </td>
                  <td className="py-3.5 px-4 font-mono font-bold text-rose-600 text-xs">
                    {item.errorCode}
                  </td>
                  <td className="py-3.5 px-4 text-slate-600 text-[11px] max-w-sm">
                    {item.message}
                  </td>
                  <td className="py-3.5 px-4 font-mono text-slate-500 text-[11px]">
                    {item.timestamp}
                  </td>
                  <td className="py-3.5 px-4">
                    <span
                      className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                        item.status === 'resolved'
                          ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                          : 'bg-rose-50 text-rose-700 border border-rose-200'
                      }`}
                    >
                      {item.status.toUpperCase()}
                    </span>
                  </td>
                  <td className="py-3.5 px-4 text-right">
                    <button
                      onClick={() => handleRetryError(item.id)}
                      disabled={retriedId === item.id}
                      className="px-3 py-1 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold cursor-pointer transition disabled:opacity-50"
                    >
                      {retriedId === item.id ? 'Retrying...' : 'Re-verify'}
                    </button>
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
