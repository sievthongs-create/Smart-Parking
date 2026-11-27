import React, { useState } from 'react';
import {
  Users,
  Search,
  ShieldAlert,
  ShieldCheck,
  Car,
  DollarSign,
  AlertTriangle,
  CheckCircle2,
  Phone,
  Mail,
  Calendar
} from 'lucide-react';

interface DriverUser {
  id: string;
  name: string;
  email: string;
  phone: string;
  vehiclePlate: string;
  totalBookings: number;
  totalSpentUsd: number;
  status: 'active' | 'suspended';
  registeredAt: string;
}

const INITIAL_DRIVERS: DriverUser[] = [
  {
    id: 'drv-001',
    name: 'Vireak Dara',
    email: 'driver@smartparking.kh',
    phone: '+855 12 889 012',
    vehiclePlate: '2BC-9812',
    totalBookings: 14,
    totalSpentUsd: 48.5,
    status: 'active',
    registeredAt: '2026-02-10',
  },
  {
    id: 'drv-002',
    name: 'Sokha Meng',
    email: 'sokha.m@gmail.com',
    phone: '+855 98 776 543',
    vehiclePlate: '2AC-4419',
    totalBookings: 8,
    totalSpentUsd: 26.0,
    status: 'active',
    registeredAt: '2026-03-01',
  },
  {
    id: 'drv-003',
    name: 'Rithy Panh',
    email: 'rithy.p@outlook.com',
    phone: '+855 77 334 112',
    vehiclePlate: '2BB-1123',
    totalBookings: 21,
    totalSpentUsd: 84.0,
    status: 'active',
    registeredAt: '2026-01-18',
  },
  {
    id: 'drv-004',
    name: 'Vannak Kem',
    email: 'vannak.kem@yahoo.com',
    phone: '+855 10 998 877',
    vehiclePlate: '2C-9081',
    totalBookings: 3,
    totalSpentUsd: 9.5,
    status: 'suspended',
    registeredAt: '2026-04-05',
  },
];

export const AdminDriversManager: React.FC = () => {
  const [drivers, setDrivers] = useState<DriverUser[]>(INITIAL_DRIVERS);
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | 'active' | 'suspended'>('all');

  // Confirmation modal state
  const [selectedDriver, setSelectedDriver] = useState<DriverUser | null>(null);
  const [actionType, setActionType] = useState<'suspend' | 'reactivate'>('suspend');
  const [actionReason, setActionReason] = useState('');
  const [feedback, setFeedback] = useState<string | null>(null);

  const filteredDrivers = drivers.filter((d) => {
    const matchSearch =
      searchQuery === '' ||
      d.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      d.email.toLowerCase().includes(searchQuery.toLowerCase()) ||
      d.vehiclePlate.toLowerCase().includes(searchQuery.toLowerCase());
    const matchStatus = statusFilter === 'all' || d.status === statusFilter;
    return matchSearch && matchStatus;
  });

  const handleConfirmAction = () => {
    if (!selectedDriver) return;

    setDrivers((prev) =>
      prev.map((d) =>
        d.id === selectedDriver.id ? { ...d, status: actionType === 'suspend' ? 'suspended' : 'active' } : d
      )
    );

    setFeedback(
      `Driver ${selectedDriver.name} (${selectedDriver.vehiclePlate}) has been ${
        actionType === 'suspend' ? 'suspended' : 'reactivated'
      }. Reason logged to audit ledger.`
    );

    setSelectedDriver(null);
    setActionReason('');
    setTimeout(() => setFeedback(null), 4000);
  };

  return (
    <div className="space-y-6">
      {/* Header and Summary */}
      <div className="bg-white rounded-3xl p-6 border border-slate-200 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <span className="px-2.5 py-1 rounded-full text-[10px] font-bold bg-indigo-50 text-indigo-700 border border-indigo-200">
              User Directory
            </span>
            <span className="px-2.5 py-1 rounded-full text-[10px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
              Verified Driver Accounts
            </span>
          </div>
          <h2 className="text-xl font-extrabold text-slate-900 mt-1">Driver Account Management</h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Monitor registered motorists, vehicle license plates, booking history, and account standing.
          </p>
        </div>

        {/* Stats */}
        <div className="flex items-center gap-3 text-xs">
          <div className="bg-slate-50 px-3.5 py-2 rounded-2xl border border-slate-200 text-center">
            <div className="text-[10px] text-slate-400 font-bold uppercase">Total Drivers</div>
            <div className="text-lg font-bold text-slate-900 font-mono">{drivers.length}</div>
          </div>
          <div className="bg-slate-50 px-3.5 py-2 rounded-2xl border border-slate-200 text-center">
            <div className="text-[10px] text-slate-400 font-bold uppercase">Active</div>
            <div className="text-lg font-bold text-emerald-600 font-mono">
              {drivers.filter((d) => d.status === 'active').length}
            </div>
          </div>
          <div className="bg-slate-50 px-3.5 py-2 rounded-2xl border border-slate-200 text-center">
            <div className="text-[10px] text-slate-400 font-bold uppercase">Suspended</div>
            <div className="text-lg font-bold text-rose-600 font-mono">
              {drivers.filter((d) => d.status === 'suspended').length}
            </div>
          </div>
        </div>
      </div>

      {feedback && (
        <div className="p-4 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-semibold flex items-center gap-2.5 animate-fadeIn">
          <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
          <span>{feedback}</span>
        </div>
      )}

      {/* Filter and Search Bar */}
      <div className="bg-white rounded-3xl p-4 border border-slate-200 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          {(['all', 'active', 'suspended'] as const).map((st) => (
            <button
              key={st}
              onClick={() => setStatusFilter(st)}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold capitalize transition cursor-pointer ${
                statusFilter === st ? 'bg-indigo-600 text-white shadow-xs' : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
              }`}
            >
              {st} Drivers
            </button>
          ))}
        </div>

        <div className="relative">
          <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-2.5" />
          <input
            type="text"
            placeholder="Search driver, email, or plate..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="pl-8 pr-3 py-1.5 text-xs rounded-xl border border-slate-200 text-slate-800 outline-none w-full sm:w-64"
          />
        </div>
      </div>

      {/* Drivers Table */}
      <div className="bg-white rounded-3xl border border-slate-200 shadow-xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs border-collapse">
            <thead>
              <tr className="border-b border-slate-200 text-slate-400 font-bold uppercase text-[10px] bg-slate-50/50">
                <th className="py-3 px-4">Driver Name & Contact</th>
                <th className="py-3 px-4">Registered Vehicle</th>
                <th className="py-3 px-4">Total Sessions</th>
                <th className="py-3 px-4">Total Spent</th>
                <th className="py-3 px-4">Member Since</th>
                <th className="py-3 px-4">Account Status</th>
                <th className="py-3 px-4 text-right">Administrative Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredDrivers.map((driver) => (
                <tr key={driver.id} className="hover:bg-slate-50/80 transition">
                  <td className="py-3.5 px-4">
                    <div className="font-bold text-slate-900">{driver.name}</div>
                    <div className="text-[11px] text-slate-500 flex items-center gap-1 mt-0.5">
                      <Mail className="w-3 h-3 text-slate-400" />
                      {driver.email}
                    </div>
                    <div className="text-[10px] text-slate-400 flex items-center gap-1">
                      <Phone className="w-2.5 h-2.5 text-slate-400" />
                      {driver.phone}
                    </div>
                  </td>
                  <td className="py-3.5 px-4">
                    <div className="font-mono font-bold text-indigo-700 bg-indigo-50 px-2 py-0.5 rounded-md inline-block">
                      {driver.vehiclePlate}
                    </div>
                  </td>
                  <td className="py-3.5 px-4 font-bold text-slate-800">
                    {driver.totalBookings} bookings
                  </td>
                  <td className="py-3.5 px-4 font-mono font-bold text-slate-900 text-sm">
                    ${driver.totalSpentUsd.toFixed(2)}
                  </td>
                  <td className="py-3.5 px-4 text-slate-500 font-mono text-[11px]">
                    {driver.registeredAt}
                  </td>
                  <td className="py-3.5 px-4">
                    <span
                      className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                        driver.status === 'active'
                          ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                          : 'bg-rose-50 text-rose-700 border border-rose-200'
                      }`}
                    >
                      {driver.status === 'active' ? 'Active' : 'Suspended'}
                    </span>
                  </td>
                  <td className="py-3.5 px-4 text-right">
                    <button
                      onClick={() => {
                        setSelectedDriver(driver);
                        setActionType(driver.status === 'active' ? 'suspend' : 'reactivate');
                      }}
                      className={`px-3 py-1.5 rounded-xl text-xs font-bold transition cursor-pointer ${
                        driver.status === 'active'
                          ? 'bg-rose-50 hover:bg-rose-100 text-rose-700'
                          : 'bg-emerald-50 hover:bg-emerald-100 text-emerald-700'
                      }`}
                    >
                      {driver.status === 'active' ? 'Suspend Account' : 'Reactivate'}
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Confirmation Dialog */}
      {selectedDriver && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl p-6 max-w-md w-full shadow-2xl border border-slate-200 space-y-4">
            <div className="flex items-center gap-3">
              <div
                className={`w-10 h-10 rounded-2xl flex items-center justify-center shrink-0 ${
                  actionType === 'suspend' ? 'bg-rose-100 text-rose-700' : 'bg-emerald-100 text-emerald-700'
                }`}
              >
                <AlertTriangle className="w-5 h-5" />
              </div>
              <div>
                <h3 className="font-extrabold text-base text-slate-900">
                  {actionType === 'suspend' ? 'Suspend Driver Account?' : 'Reactivate Driver Account?'}
                </h3>
                <span className="text-xs text-slate-500">
                  {selectedDriver.name} ({selectedDriver.vehiclePlate})
                </span>
              </div>
            </div>

            <p className="text-xs text-slate-600 leading-relaxed">
              {actionType === 'suspend'
                ? 'Suspending this account will immediately revoke booking privileges and cancel active reservation holds.'
                : 'Reactivating this account will restore full access to parking booking and cashless payment checkout.'}
            </p>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Administrative Reason (Required for audit log)
              </label>
              <textarea
                value={actionReason}
                onChange={(e) => setActionReason(e.target.value)}
                rows={2}
                placeholder="e.g. Repeated no-show violation or verified driver identity"
                className="w-full text-xs px-3 py-2 rounded-xl border border-slate-200 outline-none"
                required
              />
            </div>

            <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-100">
              <button
                type="button"
                onClick={() => setSelectedDriver(null)}
                className="px-4 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleConfirmAction}
                className={`px-5 py-2 rounded-xl text-white text-xs font-bold cursor-pointer transition ${
                  actionType === 'suspend' ? 'bg-rose-600 hover:bg-rose-700' : 'bg-emerald-600 hover:bg-emerald-700'
                }`}
              >
                Confirm {actionType === 'suspend' ? 'Suspension' : 'Reactivation'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
