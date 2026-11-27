import React, { useState } from 'react';
import { useParking } from '../../context/ParkingContext';
import { ParkingLot } from '../../types';
import {
  Building2,
  Clock,
  DollarSign,
  Car,
  ShieldCheck,
  Save,
  CheckCircle2,
  AlertTriangle,
  Info,
  Lock,
  Layers,
  Sparkles,
  Phone,
  MapPin,
  Truck,
  Bike
} from 'lucide-react';

interface OperatorFacilityManagerProps {
  facilityId: string;
}

type SupportedVehicle = 'Sedan' | 'SUV' | 'Pickup' | 'Van' | 'Motorcycle / EV';

const ALL_VEHICLE_OPTIONS: { id: SupportedVehicle; label: string; desc: string; icon: any }[] = [
  { id: 'Sedan', label: 'Sedan / Hatchback', desc: 'Standard passenger vehicles (up to 4.8m length)', icon: Car },
  { id: 'SUV', label: 'SUV / Crossover', desc: 'High ground clearance & compact/mid SUVs', icon: Car },
  { id: 'Pickup', label: 'Pickup Truck', desc: 'Light utility pickups & double-cabs', icon: Truck },
  { id: 'Van', label: 'Van / Minibus', desc: 'High-roof passenger & commercial transport', icon: Truck },
  { id: 'Motorcycle / EV', label: 'Motorcycle & Light EV', desc: '2-wheelers, scooters, and electric micro-cars', icon: Bike }
];

export const OperatorFacilityManager: React.FC<OperatorFacilityManagerProps> = ({ facilityId }) => {
  const { lots, updateLot, currency } = useParking();

  const currentLot = lots.find((l) => l.id === facilityId) || lots[0];

  const [name, setName] = useState(currentLot?.name || '');
  const [nameKh, setNameKh] = useState(currentLot?.nameKh || '');
  const [address, setAddress] = useState(currentLot?.address || '');
  const [addressKh, setAddressKh] = useState(currentLot?.addressKh || '');
  const [district, setDistrict] = useState(currentLot?.district || 'Chamkarmon');
  const [contactPhone, setContactPhone] = useState(currentLot?.contactPhone || '+855 23 988 888');
  const [operatingHours, setOperatingHours] = useState(currentLot?.operatingHours || '24/7 (Mon - Sun)');
  
  // Pricing
  const [hourlyRate, setHourlyRate] = useState<number>(currentLot?.hourlyRate || 1.0);
  const [dailyRate, setDailyRate] = useState<number>(currentLot?.dailyRate || 12.0);
  const [additionalHourRate, setAdditionalHourRate] = useState<number>(currentLot?.additionalHourRate || 1.0);
  const [gracePeriodMinutes, setGracePeriodMinutes] = useState<number>(currentLot?.gracePeriodMinutes || 15);
  const [overtimeHourlyFee, setOvertimeHourlyFee] = useState<number>(currentLot?.overtimeHourlyFee || 2.0);

  // Capacity & levels
  const [totalSpaces, setTotalSpaces] = useState<number>(currentLot?.totalSpaces || 120);
  const [levelsText, setLevelsText] = useState<string>((currentLot?.levels || ['B1', 'B2', 'L1']).join(', '));

  // Supported Vehicle Types
  const [supportedVehicles, setSupportedVehicles] = useState<SupportedVehicle[]>(() => {
    return currentLot?.supportedVehicleTypes || ['Sedan', 'SUV', 'Pickup', 'Motorcycle / EV'];
  });

  // Features
  const [hasEv, setHasEv] = useState<boolean>(currentLot?.features?.includes('ev_charging') ?? false);
  const [hasHandicap, setHasHandicap] = useState<boolean>(currentLot?.features?.includes('handicap') ?? true);
  const [hasCovered, setHasCovered] = useState<boolean>(currentLot?.features?.includes('covered') ?? true);
  const [hasSecurity, setHasSecurity] = useState<boolean>(currentLot?.features?.includes('security_24_7') ?? true);
  const [hasValet, setHasValet] = useState<boolean>(currentLot?.features?.includes('valet') ?? false);

  const [saveSuccess, setSaveSuccess] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);

  // Sync state if facilityId changes
  React.useEffect(() => {
    if (currentLot) {
      setName(currentLot.name);
      setNameKh(currentLot.nameKh || '');
      setAddress(currentLot.address);
      setAddressKh(currentLot.addressKh || '');
      setDistrict(currentLot.district || 'Chamkarmon');
      setContactPhone(currentLot.contactPhone || '+855 23 988 888');
      setOperatingHours(currentLot.operatingHours || '24/7 (Mon - Sun)');
      setHourlyRate(currentLot.hourlyRate || 1.0);
      setDailyRate(currentLot.dailyRate || 12.0);
      setAdditionalHourRate(currentLot.additionalHourRate || 1.0);
      setGracePeriodMinutes(currentLot.gracePeriodMinutes || 15);
      setOvertimeHourlyFee(currentLot.overtimeHourlyFee || 2.0);
      setTotalSpaces(currentLot.totalSpaces || 120);
      setLevelsText((currentLot.levels || ['B1', 'B2', 'L1']).join(', '));
      setSupportedVehicles(currentLot.supportedVehicleTypes || ['Sedan', 'SUV', 'Pickup', 'Motorcycle / EV']);
      setHasEv(currentLot.features?.includes('ev_charging') ?? false);
      setHasHandicap(currentLot.features?.includes('handicap') ?? true);
      setHasCovered(currentLot.features?.includes('covered') ?? true);
      setHasSecurity(currentLot.features?.includes('security_24_7') ?? true);
      setHasValet(currentLot.features?.includes('valet') ?? false);
    }
  }, [facilityId, currentLot]);

  const toggleVehicle = (v: SupportedVehicle) => {
    setSupportedVehicles((prev) =>
      prev.includes(v) ? prev.filter((item) => item !== v) : [...prev, v]
    );
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    setIsSaving(true);

    const levels = levelsText
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);

    const features: ('ev_charging' | 'covered' | 'security_24_7' | 'cctv_ai' | 'handicap' | 'valet')[] = [];
    if (hasEv) features.push('ev_charging');
    if (hasHandicap) features.push('handicap');
    if (hasCovered) features.push('covered');
    if (hasSecurity) features.push('security_24_7');
    if (hasValet) features.push('valet');
    features.push('cctv_ai');

    updateLot(currentLot.id, {
      name,
      nameKh,
      address,
      addressKh,
      district,
      contactPhone,
      operatingHours,
      hourlyRate,
      hourlyRateKhr: Math.round(hourlyRate * 4000),
      dailyRate,
      dailyRateKhr: Math.round(dailyRate * 4000),
      additionalHourRate,
      gracePeriodMinutes,
      overtimeHourlyFee,
      totalSpaces,
      levels: levels.length > 0 ? levels : ['B1', 'B2'],
      features,
      supportedVehicleTypes: supportedVehicles.length > 0 ? supportedVehicles : ['Sedan', 'SUV'],
      lastUpdated: new Date().toISOString()
    });

    setTimeout(() => {
      setIsSaving(false);
      setSaveSuccess('Facility profile, pricing tariffs, and vehicle permissions saved successfully.');
      setTimeout(() => setSaveSuccess(null), 4000);
    }, 400);
  };

  if (!currentLot) {
    return (
      <div className="bg-white rounded-3xl p-8 text-center border border-slate-200">
        <AlertTriangle className="w-8 h-8 text-amber-500 mx-auto mb-2" />
        <h3 className="text-base font-bold text-slate-800">No authorized facility selected</h3>
        <p className="text-xs text-slate-500 mt-1">Please select an authorized parking location from the sidebar.</p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header Info */}
      <div className="bg-white rounded-3xl p-6 border border-slate-200 shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <span className="px-2.5 py-1 rounded-full text-[10px] font-bold bg-emerald-50 text-[#0D6B4E] border border-emerald-200">
              Facility Configuration
            </span>
            <span className={`px-2.5 py-1 rounded-full text-[10px] font-bold flex items-center gap-1 ${
              currentLot.verificationStatus === 'verified'
                ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                : 'bg-amber-50 text-amber-700 border border-amber-200'
            }`}>
              <CheckCircle2 className="w-3 h-3 text-emerald-600" />
              {currentLot.verificationStatus === 'verified' ? 'Verified Listing' : 'Pending Administrative Review'}
            </span>
          </div>
          <h2 className="text-xl font-extrabold text-slate-900 mt-1">{currentLot.name}</h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Configure public listing details, tariff schedules, capacity limits, and supported vehicle types.
          </p>
        </div>

        {/* Read-Only Governance Card */}
        <div className="bg-slate-50 p-3.5 rounded-2xl border border-slate-200 text-xs space-y-1.5 shrink-0 min-w-[240px]">
          <div className="flex items-center justify-between text-[11px] text-slate-500">
            <span>Commission Terms:</span>
            <span className="font-mono font-bold text-slate-800 flex items-center gap-1">
              <Lock className="w-3 h-3 text-slate-400" />
              {((currentLot.customCommissionRate ?? 0.05) * 100).toFixed(1)}% Platform
            </span>
          </div>
          <div className="flex items-center justify-between text-[11px] text-slate-500">
            <span>Admin Status:</span>
            <span className="font-bold text-emerald-700 uppercase text-[10px]">
              {currentLot.verificationStatus || 'Verified'}
            </span>
          </div>
          <div className="text-[10px] text-slate-400 border-t border-slate-200/60 pt-1">
            Governed by Platform Agreement (Read-Only)
          </div>
        </div>
      </div>

      {saveSuccess && (
        <div className="p-4 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-semibold flex items-center gap-2.5">
          <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
          <span>{saveSuccess}</span>
        </div>
      )}

      {/* Main Settings Form */}
      <form onSubmit={handleSave} className="space-y-6">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Section 1: Location & Contact */}
          <div className="bg-white rounded-3xl p-6 border border-slate-200 shadow-xs space-y-4">
            <div className="flex items-center gap-2 pb-3 border-b border-slate-100">
              <Building2 className="w-4 h-4 text-[#0D6B4E]" />
              <h3 className="font-bold text-sm text-slate-900">Facility Identity & Contact</h3>
            </div>

            <div className="space-y-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Facility Name (English)</label>
                <input
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="w-full text-xs px-3.5 py-2.5 rounded-xl border border-slate-200 focus:border-[#0D6B4E] outline-none"
                  required
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Facility Name (Khmer - ឈ្មោះខ្មែរ)</label>
                <input
                  type="text"
                  value={nameKh}
                  onChange={(e) => setNameKh(e.target.value)}
                  placeholder="ឧ. ចំណតរថយន្ត ផ្សារទំនើបអ៊ីអន"
                  className="w-full text-xs px-3.5 py-2.5 rounded-xl border border-slate-200 focus:border-[#0D6B4E] outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Street Address (English)</label>
                <input
                  type="text"
                  value={address}
                  onChange={(e) => setAddress(e.target.value)}
                  className="w-full text-xs px-3.5 py-2.5 rounded-xl border border-slate-200 focus:border-[#0D6B4E] outline-none"
                  required
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Street Address (Khmer)</label>
                <input
                  type="text"
                  value={addressKh}
                  onChange={(e) => setAddressKh(e.target.value)}
                  placeholder="ឧ. ផ្លូវ ១៣២ សង្កាត់ទួលទំពូង"
                  className="w-full text-xs px-3.5 py-2.5 rounded-xl border border-slate-200 focus:border-[#0D6B4E] outline-none"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">District (ខណ្ឌ)</label>
                  <input
                    type="text"
                    value={district}
                    onChange={(e) => setDistrict(e.target.value)}
                    className="w-full text-xs px-3.5 py-2.5 rounded-xl border border-slate-200 focus:border-[#0D6B4E] outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Gate / Attendant Phone</label>
                  <input
                    type="text"
                    value={contactPhone}
                    onChange={(e) => setContactPhone(e.target.value)}
                    className="w-full text-xs px-3.5 py-2.5 rounded-xl border border-slate-200 focus:border-[#0D6B4E] outline-none"
                    required
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Operating Hours</label>
                <input
                  type="text"
                  value={operatingHours}
                  onChange={(e) => setOperatingHours(e.target.value)}
                  placeholder="e.g. 24/7 Access or 06:00 - 23:00"
                  className="w-full text-xs px-3.5 py-2.5 rounded-xl border border-slate-200 focus:border-[#0D6B4E] outline-none"
                  required
                />
              </div>
            </div>
          </div>

          {/* Section 2: Pricing Rules & Overtime */}
          <div className="bg-white rounded-3xl p-6 border border-slate-200 shadow-xs space-y-4">
            <div className="flex items-center gap-2 pb-3 border-b border-slate-100">
              <DollarSign className="w-4 h-4 text-[#0D6B4E]" />
              <h3 className="font-bold text-sm text-slate-900">Tariff Schedules & Buffer Times</h3>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Hourly Rate (USD)</label>
                <div className="relative">
                  <span className="absolute left-3 top-2.5 text-xs text-slate-400 font-bold">$</span>
                  <input
                    type="number"
                    step="0.25"
                    min="0"
                    value={hourlyRate}
                    onChange={(e) => setHourlyRate(parseFloat(e.target.value) || 0)}
                    className="w-full text-xs pl-7 pr-3 py-2.5 rounded-xl border border-slate-200 focus:border-[#0D6B4E] outline-none font-mono"
                    required
                  />
                </div>
                <span className="text-[10px] text-slate-400 mt-0.5 block">
                  ≈ {Math.round(hourlyRate * 4000).toLocaleString()} KHR / hr
                </span>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">24h Day Pass (USD)</label>
                <div className="relative">
                  <span className="absolute left-3 top-2.5 text-xs text-slate-400 font-bold">$</span>
                  <input
                    type="number"
                    step="0.5"
                    min="0"
                    value={dailyRate}
                    onChange={(e) => setDailyRate(parseFloat(e.target.value) || 0)}
                    className="w-full text-xs pl-7 pr-3 py-2.5 rounded-xl border border-slate-200 focus:border-[#0D6B4E] outline-none font-mono"
                    required
                  />
                </div>
                <span className="text-[10px] text-slate-400 mt-0.5 block">
                  Discounted 24-hr daily rate cap
                </span>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Grace Period (Minutes)</label>
                <input
                  type="number"
                  min="0"
                  max="60"
                  value={gracePeriodMinutes}
                  onChange={(e) => setGracePeriodMinutes(parseInt(e.target.value, 10) || 0)}
                  className="w-full text-xs px-3.5 py-2.5 rounded-xl border border-slate-200 focus:border-[#0D6B4E] outline-none font-mono"
                  required
                />
                <span className="text-[10px] text-slate-400 mt-0.5 block">Buffer before overstay fees trigger</span>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Overstay Fee (USD / hr)</label>
                <div className="relative">
                  <span className="absolute left-3 top-2.5 text-xs text-slate-400 font-bold">$</span>
                  <input
                    type="number"
                    step="0.5"
                    min="0"
                    value={overtimeHourlyFee}
                    onChange={(e) => setOvertimeHourlyFee(parseFloat(e.target.value) || 0)}
                    className="w-full text-xs pl-7 pr-3 py-2.5 rounded-xl border border-slate-200 focus:border-[#0D6B4E] outline-none font-mono"
                    required
                  />
                </div>
                <span className="text-[10px] text-slate-400 mt-0.5 block">Hourly fee after grace period expires</span>
              </div>
            </div>
          </div>
        </div>

        {/* Section 3: Supported Vehicle Types */}
        <div className="bg-white rounded-3xl p-6 border border-slate-200 shadow-xs space-y-4">
          <div className="flex items-center justify-between pb-3 border-b border-slate-100">
            <div className="flex items-center gap-2">
              <Car className="w-4 h-4 text-[#0D6B4E]" />
              <h3 className="font-bold text-sm text-slate-900">Supported Vehicle Types & Clearance</h3>
            </div>
            <span className="text-[11px] text-slate-500 font-medium">
              {supportedVehicles.length} of {ALL_VEHICLE_OPTIONS.length} types enabled
            </span>
          </div>

          <p className="text-xs text-slate-500">
            Select which vehicle categories are permitted to park in this facility. Drivers with unmatched vehicles will be directed to suitable alternatives.
          </p>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {ALL_VEHICLE_OPTIONS.map((v) => {
              const isSelected = supportedVehicles.includes(v.id);
              const IconComp = v.icon;
              return (
                <div
                  key={v.id}
                  onClick={() => toggleVehicle(v.id)}
                  className={`p-4 rounded-2xl border transition cursor-pointer flex items-start gap-3 ${
                    isSelected
                      ? 'bg-emerald-50/70 border-emerald-300 text-slate-900 ring-1 ring-emerald-500/30'
                      : 'bg-slate-50 border-slate-200 text-slate-500 hover:bg-slate-100/70'
                  }`}
                >
                  <div className={`p-2 rounded-xl shrink-0 ${isSelected ? 'bg-[#0D6B4E] text-white' : 'bg-slate-200 text-slate-600'}`}>
                    <IconComp className="w-4 h-4" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between">
                      <span className="font-bold text-xs text-slate-900">{v.label}</span>
                      <input
                        type="checkbox"
                        checked={isSelected}
                        onChange={() => {}} // handled by parent onClick
                        className="rounded accent-[#0D6B4E]"
                      />
                    </div>
                    <p className="text-[11px] text-slate-500 mt-0.5 leading-snug">{v.desc}</p>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Section 4: Capacity & Amenities */}
        <div className="bg-white rounded-3xl p-6 border border-slate-200 shadow-xs space-y-4">
          <div className="flex items-center gap-2 pb-3 border-b border-slate-100">
            <Layers className="w-4 h-4 text-[#0D6B4E]" />
            <h3 className="font-bold text-sm text-slate-900">Capacity, Levels & Facility Features</h3>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Total Authorized Spaces</label>
              <input
                type="number"
                min="1"
                max="5000"
                value={totalSpaces}
                onChange={(e) => setTotalSpaces(parseInt(e.target.value, 10) || 1)}
                className="w-full text-xs px-3.5 py-2.5 rounded-xl border border-slate-200 focus:border-[#0D6B4E] outline-none font-mono"
                required
              />
              <span className="text-[10px] text-slate-400 mt-0.5 block">Total capacity available for online bookings</span>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Facility Levels / Zones</label>
              <input
                type="text"
                value={levelsText}
                onChange={(e) => setLevelsText(e.target.value)}
                placeholder="e.g. B1, B2, L1, Rooftop"
                className="w-full text-xs px-3.5 py-2.5 rounded-xl border border-slate-200 focus:border-[#0D6B4E] outline-none"
                required
              />
              <span className="text-[10px] text-slate-400 mt-0.5 block">Comma-separated floor identifiers</span>
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-2">On-Site Amenities</label>
            <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
              <label className="flex items-center gap-2.5 p-3 rounded-xl border border-slate-200 bg-slate-50 cursor-pointer hover:bg-slate-100">
                <input
                  type="checkbox"
                  checked={hasEv}
                  onChange={(e) => setHasEv(e.target.checked)}
                  className="rounded accent-[#0D6B4E]"
                />
                <span className="text-xs font-medium text-slate-700">EV Charging</span>
              </label>

              <label className="flex items-center gap-2.5 p-3 rounded-xl border border-slate-200 bg-slate-50 cursor-pointer hover:bg-slate-100">
                <input
                  type="checkbox"
                  checked={hasHandicap}
                  onChange={(e) => setHasHandicap(e.target.checked)}
                  className="rounded accent-[#0D6B4E]"
                />
                <span className="text-xs font-medium text-slate-700">Handicap Access</span>
              </label>

              <label className="flex items-center gap-2.5 p-3 rounded-xl border border-slate-200 bg-slate-50 cursor-pointer hover:bg-slate-100">
                <input
                  type="checkbox"
                  checked={hasCovered}
                  onChange={(e) => setHasCovered(e.target.checked)}
                  className="rounded accent-[#0D6B4E]"
                />
                <span className="text-xs font-medium text-slate-700">Covered Roof</span>
              </label>

              <label className="flex items-center gap-2.5 p-3 rounded-xl border border-slate-200 bg-slate-50 cursor-pointer hover:bg-slate-100">
                <input
                  type="checkbox"
                  checked={hasSecurity}
                  onChange={(e) => setHasSecurity(e.target.checked)}
                  className="rounded accent-[#0D6B4E]"
                />
                <span className="text-xs font-medium text-slate-700">24/7 Security</span>
              </label>

              <label className="flex items-center gap-2.5 p-3 rounded-xl border border-slate-200 bg-slate-50 cursor-pointer hover:bg-slate-100">
                <input
                  type="checkbox"
                  checked={hasValet}
                  onChange={(e) => setHasValet(e.target.checked)}
                  className="rounded accent-[#0D6B4E]"
                />
                <span className="text-xs font-medium text-slate-700">Valet Service</span>
              </label>
            </div>
          </div>
        </div>

        {/* Submit Action */}
        <div className="flex items-center justify-end gap-3 pt-2">
          <button
            type="submit"
            disabled={isSaving}
            className="flex items-center gap-2 px-6 py-2.5 rounded-xl bg-[#0D6B4E] hover:bg-[#0A5C43] text-white text-xs font-bold shadow-sm transition cursor-pointer disabled:opacity-50"
          >
            <Save className="w-4 h-4" />
            <span>{isSaving ? 'Saving Changes...' : 'Save Facility Configuration'}</span>
          </button>
        </div>
      </form>
    </div>
  );
};
