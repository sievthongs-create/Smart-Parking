import React, { useState } from 'react';
import { useParking } from '../../context/ParkingContext';
import {
  Users,
  UserPlus,
  Shield,
  Key,
  CheckCircle2,
  AlertCircle,
  Clock,
  MapPin,
  Trash2,
  Mail,
  Phone,
  UserCheck
} from 'lucide-react';

interface StaffMember {
  id: string;
  name: string;
  email: string;
  phone: string;
  role: 'gate_attendant' | 'shift_supervisor' | 'finance_accountant';
  assignedGate: string;
  shiftHours: string;
  status: 'active' | 'suspended';
  addedAt: string;
}

const INITIAL_STAFF: StaffMember[] = [
  {
    id: 'stf-01',
    name: 'Pich Samnang',
    email: 'samnang.gate@aeonmallcambodia.com',
    phone: '+855 12 334 991',
    role: 'gate_attendant',
    assignedGate: 'Gate A - Sothearos Blvd',
    shiftHours: '06:00 - 14:00',
    status: 'active',
    addedAt: '2026-02-01',
  },
  {
    id: 'stf-02',
    name: 'Khem Bora',
    email: 'bora.ops@aeonmallcambodia.com',
    phone: '+855 98 445 110',
    role: 'shift_supervisor',
    assignedGate: 'All Gates (Control Room)',
    shiftHours: '14:00 - 22:00',
    status: 'active',
    addedAt: '2026-02-15',
  },
  {
    id: 'stf-03',
    name: 'Thy Sreypov',
    email: 'sreypov.fin@aeonmallcambodia.com',
    phone: '+855 77 112 889',
    role: 'finance_accountant',
    assignedGate: 'Finance Office',
    shiftHours: '08:00 - 17:00',
    status: 'active',
    addedAt: '2026-03-01',
  },
];

export const OperatorStaffManager: React.FC = () => {
  const [staffList, setStaffList] = useState<StaffMember[]>(INITIAL_STAFF);
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [role, setRole] = useState<'gate_attendant' | 'shift_supervisor' | 'finance_accountant'>('gate_attendant');
  const [assignedGate, setAssignedGate] = useState('Gate A - Main Entrance');
  const [shiftHours, setShiftHours] = useState('08:00 - 17:00');
  const [feedback, setFeedback] = useState<string | null>(null);

  const handleAddStaff = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name || !email) return;

    const newMember: StaffMember = {
      id: `stf-0${staffList.length + 1}`,
      name,
      email,
      phone: phone || '+855 12 000 000',
      role,
      assignedGate,
      shiftHours,
      status: 'active',
      addedAt: new Date().toISOString().slice(0, 10),
    };

    setStaffList([newMember, ...staffList]);
    setFeedback(`Staff member ${name} (${role.replace('_', ' ')}) enrolled successfully.`);
    setIsAddModalOpen(false);
    setName('');
    setEmail('');
    setPhone('');
    setTimeout(() => setFeedback(null), 4000);
  };

  const toggleStaffStatus = (id: string) => {
    setStaffList((prev) =>
      prev.map((s) => (s.id === id ? { ...s, status: s.status === 'active' ? 'suspended' : 'active' } : s))
    );
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="bg-white rounded-3xl p-6 border border-slate-200 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <span className="px-2.5 py-1 rounded-full text-[10px] font-bold bg-indigo-50 text-indigo-700 border border-indigo-200">
              Facility Workforce
            </span>
            <span className="px-2.5 py-1 rounded-full text-[10px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
              Role-Based Access
            </span>
          </div>
          <h2 className="text-xl font-extrabold text-slate-900 mt-1">Staff Accounts & Permissions</h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Manage barrier attendants, shift supervisors, and accountants authorized for this facility.
          </p>
        </div>

        <button
          onClick={() => setIsAddModalOpen(true)}
          className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold shadow-xs transition cursor-pointer self-start sm:self-auto"
        >
          <UserPlus className="w-4 h-4" />
          <span>Add Staff Member</span>
        </button>
      </div>

      {feedback && (
        <div className="p-4 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-semibold flex items-center gap-2.5">
          <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
          <span>{feedback}</span>
        </div>
      )}

      {/* Staff Table */}
      <div className="bg-white rounded-3xl border border-slate-200 shadow-xs overflow-hidden">
        <div className="p-4 sm:p-5 border-b border-slate-100 flex items-center justify-between">
          <h3 className="font-extrabold text-sm sm:text-base text-slate-900">
            Enrolled Personnel ({staffList.length})
          </h3>
          <span className="text-xs text-slate-400">Restricted strictly to this operator's facility</span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs border-collapse">
            <thead>
              <tr className="border-b border-slate-200 text-slate-400 font-bold uppercase text-[10px] bg-slate-50/50">
                <th className="py-3 px-4">Staff Name & Contact</th>
                <th className="py-3 px-4">Role & Permissions</th>
                <th className="py-3 px-4">Assigned Gate / Station</th>
                <th className="py-3 px-4">Shift Schedule</th>
                <th className="py-3 px-4">Status</th>
                <th className="py-3 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {staffList.map((member) => (
                <tr key={member.id} className="hover:bg-slate-50/80 transition">
                  <td className="py-3.5 px-4">
                    <div className="font-bold text-slate-900">{member.name}</div>
                    <div className="text-[11px] text-slate-500 flex items-center gap-1 mt-0.5">
                      <Mail className="w-3 h-3 text-slate-400" />
                      {member.email}
                    </div>
                    <div className="text-[10px] text-slate-400 flex items-center gap-1">
                      <Phone className="w-2.5 h-2.5 text-slate-400" />
                      {member.phone}
                    </div>
                  </td>
                  <td className="py-3.5 px-4">
                    <span
                      className={`px-2.5 py-1 rounded-full text-[10px] font-bold ${
                        member.role === 'shift_supervisor'
                          ? 'bg-purple-50 text-purple-700 border border-purple-200'
                          : member.role === 'finance_accountant'
                          ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                          : 'bg-blue-50 text-blue-700 border border-blue-200'
                      }`}
                    >
                      {member.role === 'shift_supervisor' && 'Shift Supervisor'}
                      {member.role === 'finance_accountant' && 'Finance Accountant'}
                      {member.role === 'gate_attendant' && 'Barrier Attendant'}
                    </span>
                    <div className="text-[10px] text-slate-400 mt-1">
                      {member.role === 'shift_supervisor' && 'Full gate + conflict overrides'}
                      {member.role === 'finance_accountant' && 'Financial reports & payout requests'}
                      {member.role === 'gate_attendant' && 'Check-in / Check-out actions'}
                    </div>
                  </td>
                  <td className="py-3.5 px-4 font-medium text-slate-700">
                    <div className="flex items-center gap-1">
                      <MapPin className="w-3.5 h-3.5 text-slate-400" />
                      <span>{member.assignedGate}</span>
                    </div>
                  </td>
                  <td className="py-3.5 px-4 font-mono text-slate-600">
                    <div className="flex items-center gap-1">
                      <Clock className="w-3.5 h-3.5 text-slate-400" />
                      <span>{member.shiftHours}</span>
                    </div>
                  </td>
                  <td className="py-3.5 px-4">
                    <span
                      className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                        member.status === 'active'
                          ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                          : 'bg-rose-50 text-rose-700 border border-rose-200'
                      }`}
                    >
                      {member.status === 'active' ? 'Active' : 'Suspended'}
                    </span>
                  </td>
                  <td className="py-3.5 px-4 text-right">
                    <button
                      onClick={() => toggleStaffStatus(member.id)}
                      className={`px-3 py-1 rounded-xl text-xs font-bold transition cursor-pointer ${
                        member.status === 'active'
                          ? 'bg-rose-50 hover:bg-rose-100 text-rose-700'
                          : 'bg-emerald-50 hover:bg-emerald-100 text-emerald-700'
                      }`}
                    >
                      {member.status === 'active' ? 'Suspend' : 'Reactivate'}
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Add Staff Modal */}
      {isAddModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl p-6 max-w-md w-full shadow-2xl border border-slate-200 space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <h3 className="font-extrabold text-base text-slate-900">Add Staff Account</h3>
              <button
                onClick={() => setIsAddModalOpen(false)}
                className="text-slate-400 hover:text-slate-600 cursor-pointer text-sm font-bold p-1"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleAddStaff} className="space-y-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Full Name</label>
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="e.g. Chan Vutha"
                  className="w-full text-xs px-3.5 py-2.5 rounded-xl border border-slate-200 outline-none"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Email</label>
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="staff@aeon.kh"
                    className="w-full text-xs px-3.5 py-2.5 rounded-xl border border-slate-200 outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Phone</label>
                  <input
                    type="text"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="+855 12 ..."
                    className="w-full text-xs px-3.5 py-2.5 rounded-xl border border-slate-200 outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Role & Permissions</label>
                <select
                  value={role}
                  onChange={(e) => setRole(e.target.value as any)}
                  className="w-full text-xs px-3.5 py-2.5 rounded-xl border border-slate-200 bg-slate-50 text-slate-700 outline-none"
                >
                  <option value="gate_attendant">Barrier Attendant (Check-in/Check-out)</option>
                  <option value="shift_supervisor">Shift Supervisor (Telemetry & Overrides)</option>
                  <option value="finance_accountant">Finance Accountant (Reports & Payouts)</option>
                </select>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Assigned Gate</label>
                  <input
                    type="text"
                    value={assignedGate}
                    onChange={(e) => setAssignedGate(e.target.value)}
                    className="w-full text-xs px-3.5 py-2.5 rounded-xl border border-slate-200 outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Shift Hours</label>
                  <input
                    type="text"
                    value={shiftHours}
                    onChange={(e) => setShiftHours(e.target.value)}
                    className="w-full text-xs px-3.5 py-2.5 rounded-xl border border-slate-200 outline-none"
                  />
                </div>
              </div>

              <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setIsAddModalOpen(false)}
                  className="px-4 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold cursor-pointer"
                >
                  Enroll Staff Member
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
