import React, { useState } from 'react';
import { useParking } from '../../context/ParkingContext';
import { ParkingLot } from '../../types';
import {
  X,
  Plus,
  Edit2,
  Trash2,
  Building,
  DollarSign,
  Layers,
  MapPin,
  CheckCircle,
  Save,
  FileSpreadsheet,
  Upload,
  RefreshCw,
  Sparkles,
  Check
} from 'lucide-react';

interface LotManagerModalProps {
  isOpen?: boolean;
  onClose: () => void;
  activeLot?: ParkingLot;
}

export const LotManagerModal: React.FC<LotManagerModalProps> = ({ onClose, activeLot }) => {
  const { lots, addLot, updateLot, deleteLot, importDatasetCsv, resetToDefaultDataset, t } = useParking();
  const [activeSubTab, setActiveSubTab] = useState<'list' | 'csv_import'>('list');
  const [editingLot, setEditingLot] = useState<ParkingLot | null>(null);
  const [isCreating, setIsCreating] = useState<boolean>(false);

  // Form states
  const [name, setName] = useState<string>('');
  const [nameKh, setNameKh] = useState<string>('');
  const [category, setCategory] = useState<ParkingLot['category']>('mall');
  const [address, setAddress] = useState<string>('');
  const [totalSpaces, setTotalSpaces] = useState<number>(200);
  const [hourlyRate, setHourlyRate] = useState<number>(0.50);
  const [levelsString, setLevelsString] = useState<string>('Level B1, Level B2, Ground');
  const [lotToDelete, setLotToDelete] = useState<ParkingLot | null>(null);

  // CSV Import state
  const [csvInput, setCsvInput] = useState<string>(
    `Parking Location,Latitude,Longitude\nAeon Mall Phnom Penh,11.548000,104.933700\nThe Bridge,11.552100,104.937000\nAeon Mall Sen Sok City,11.600250,104.885360\nExchange Square,11.573800,104.920830\nNagaWorld,11.553300,104.933300\nCentral Car Park,11.574500,104.917500\nUnion Commercial Bank PLC,11.568500,104.917000\nChipmong Noro Mall,11.549200,104.928500\nThe Point Community Mall,11.544850,104.911890\nK Mall,11.531980,104.867040\nThe Peak,11.553000,104.938500\nAeon Mean Chey,11.483930,104.918120\nChipmong 271 Mega Mall,11.525110,104.923790\nChipmong Tower,11.570480,104.902740\nTecho International Airport,11.359600,104.921300\nNational Olympic Stadium,11.558300,104.911900`
  );
  const [importReport, setImportReport] = useState<{
    added: number;
    updated: number;
    untouched: number;
    details: string[];
  } | null>(null);
  const [confirmReset, setConfirmReset] = useState<boolean>(false);

  const startCreate = () => {
    setEditingLot(null);
    setName('');
    setNameKh('');
    setCategory('mall');
    setAddress('');
    setTotalSpaces(250);
    setHourlyRate(0.50);
    setLevelsString('Level B1, Level B2, Ground');
    setIsCreating(true);
  };

  const startEdit = (lot: ParkingLot) => {
    setEditingLot(lot);
    setName(lot.name);
    setNameKh(lot.nameKh);
    setCategory(lot.category);
    setAddress(lot.address);
    setTotalSpaces(lot.totalSpaces);
    setHourlyRate(lot.hourlyRate);
    setLevelsString(lot.levels.join(', '));
    setIsCreating(false);
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    const levels = levelsString.split(',').map((l) => l.trim()).filter(Boolean);

    if (editingLot) {
      updateLot(editingLot.id, {
        name,
        nameKh: nameKh || name,
        category,
        address,
        totalSpaces: Number(totalSpaces),
        hourlyRate: Number(hourlyRate),
        hourlyRateKhr: Math.round(Number(hourlyRate) * 4000),
        levels
      });
      setEditingLot(null);
    } else if (isCreating) {
      addLot({
        name,
        nameKh: nameKh || name,
        category,
        address,
        addressKh: address,
        district: 'Phnom Penh Central',
        lat: 11.5564 + (Math.random() - 0.5) * 0.03,
        lng: 104.9282 + (Math.random() - 0.5) * 0.03,
        totalSpaces: Number(totalSpaces),
        availableSpaces: Math.floor(Number(totalSpaces) * 0.4),
        hourlyRate: Number(hourlyRate),
        hourlyRateKhr: Math.round(Number(hourlyRate) * 4000),
        imageUrl: '/src/assets/images/modern_parking_facility_1793253326759.jpg',
        levels,
        features: ['security_24_7', 'cctv_ai'],
        operatorId: 'op-custom',
        operatingHours: '24 Hours Open',
        contactPhone: '+855 23 888 777'
      });
      setIsCreating(false);
    }
  };

  const handleExecuteImport = () => {
    const report = importDatasetCsv(csvInput);
    setImportReport(report);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-2 sm:p-4 bg-slate-950/70 backdrop-blur-sm animate-in fade-in"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="bg-white rounded-3xl shadow-2xl border border-slate-200 max-w-4xl w-full max-h-[92vh] sm:max-h-[90vh] flex flex-col overflow-hidden">
        {/* Header */}
        <div className="bg-slate-900 text-white p-4 sm:p-5 flex items-center justify-between shrink-0">
          <div className="flex items-center gap-3">
            <Building className="w-6 h-6 text-blue-400" />
            <div>
              <h3 className="font-bold text-base sm:text-lg">
                Manage Parking Facilities & Dataset
              </h3>
              <p className="text-xs text-slate-400">
                Live map locations, deduplication engine, GPS coordinates, and smart gate sync
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-full hover:bg-slate-800 text-slate-400 hover:text-white transition cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Sub Navigation Bar */}
        <div className="bg-slate-100 border-b border-slate-200 px-4 py-2 flex items-center justify-between shrink-0">
          <div className="flex items-center gap-1">
            <button
              onClick={() => setActiveSubTab('list')}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold transition cursor-pointer ${
                activeSubTab === 'list'
                  ? 'bg-white text-blue-600 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Facilities List ({lots.length})
            </button>
            <button
              onClick={() => setActiveSubTab('csv_import')}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold transition cursor-pointer ${
                activeSubTab === 'csv_import'
                  ? 'bg-blue-600 text-white shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <FileSpreadsheet className="w-3.5 h-3.5" />
              <span>Import / Update CSV Dataset</span>
            </button>
          </div>

          <span className="text-[11px] font-mono text-emerald-600 font-semibold bg-emerald-50 px-2 py-0.5 rounded-md border border-emerald-200 hidden sm:inline">
            ● Map Auto-Refresh Active
          </span>
        </div>

        {/* Content: Subtab 1 (Facilities List & CRUD) */}
        {activeSubTab === 'list' && (
          <div className="p-4 sm:p-6 overflow-y-auto flex-1 grid grid-cols-1 md:grid-cols-2 gap-6">
            {/* List of Lots */}
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500">
                  Active Facilities ({lots.length})
                </h4>
                <button
                  type="button"
                  onClick={startCreate}
                  className="flex items-center gap-1 text-xs font-bold text-blue-600 hover:text-blue-700 bg-blue-50 px-2.5 py-1 rounded-lg border border-blue-200 cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Add New Lot</span>
                </button>
              </div>

              <div className="space-y-2 max-h-[440px] overflow-y-auto pr-1">
                {lots.map((lot) => (
                  <div
                    key={lot.id}
                    className={`p-3.5 rounded-2xl border transition flex items-center justify-between ${
                      editingLot?.id === lot.id
                        ? 'border-blue-600 bg-blue-50/40'
                        : 'border-slate-200 hover:border-slate-300 bg-white'
                    }`}
                  >
                    <div className="min-w-0 pr-2">
                      <h5 className="font-bold text-slate-900 text-sm truncate">{lot.name}</h5>
                      <div className="flex items-center gap-1.5 text-xs text-slate-500 mt-0.5">
                        <span className="font-mono text-[11px] text-blue-600 font-semibold">
                          {lot.lat.toFixed(4)}, {lot.lng.toFixed(4)}
                        </span>
                        <span>·</span>
                        <span>{lot.totalSpaces} spaces</span>
                        <span>·</span>
                        <span className="capitalize">{lot.category}</span>
                      </div>
                    </div>

                    <div className="flex items-center gap-1.5 shrink-0">
                      <button
                        onClick={() => startEdit(lot)}
                        className="p-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-600 transition cursor-pointer"
                        title="Edit Lot"
                      >
                        <Edit2 className="w-3.5 h-3.5" />
                      </button>
                      {lots.length > 1 && (
                        <button
                          type="button"
                          onClick={() => setLotToDelete(lot)}
                          className="p-1.5 rounded-lg bg-rose-50 hover:bg-rose-100 text-rose-600 transition cursor-pointer"
                          title="Delete Lot"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Form: Add or Edit */}
            <div className="bg-slate-50 p-5 rounded-2xl border border-slate-200 flex flex-col justify-between">
              {editingLot || isCreating ? (
                <form onSubmit={handleSave} className="space-y-3.5 text-xs">
                  <h4 className="font-bold text-slate-900 text-sm flex items-center gap-2 border-b border-slate-200 pb-2">
                    <Save className="w-4 h-4 text-blue-600" />
                    {editingLot ? `Edit ${editingLot.name}` : 'Create New Parking Facility'}
                  </h4>

                  <div>
                    <label className="block font-semibold text-slate-700 mb-1">Facility Name (EN)</label>
                    <input
                      type="text"
                      required
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      placeholder="e.g. Vattanac Capital Tower Annex"
                      className="w-full p-2 bg-white rounded-xl border border-slate-300 text-slate-900 font-medium"
                    />
                  </div>

                  <div>
                    <label className="block font-semibold text-slate-700 mb-1">Facility Name (Khmer)</label>
                    <input
                      type="text"
                      value={nameKh}
                      onChange={(e) => setNameKh(e.target.value)}
                      placeholder="ឧ. អគារពាណិជ្ជកម្ម វឌ្ឍនៈ..."
                      className="w-full p-2 bg-white rounded-xl border border-slate-300 text-slate-900 font-medium khmer-font"
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <label className="block font-semibold text-slate-700 mb-1">Category</label>
                      <select
                        value={category}
                        onChange={(e) => setCategory(e.target.value as any)}
                        className="w-full p-2 bg-white rounded-xl border border-slate-300 text-slate-900"
                      >
                        <option value="mall">Shopping Mall</option>
                        <option value="office">Office Building</option>
                        <option value="hospital">Hospital</option>
                        <option value="university">University</option>
                        <option value="stadium">Stadium / Arena</option>
                      </select>
                    </div>
                    <div>
                      <label className="block font-semibold text-slate-700 mb-1">Hourly Rate (USD)</label>
                      <input
                        type="number"
                        step="0.05"
                        min="0.10"
                        value={hourlyRate}
                        onChange={(e) => setHourlyRate(parseFloat(e.target.value))}
                        className="w-full p-2 bg-white rounded-xl border border-slate-300 text-slate-900 font-bold"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <label className="block font-semibold text-slate-700 mb-1">Total Capacity Spaces</label>
                      <input
                        type="number"
                        value={totalSpaces}
                        onChange={(e) => setTotalSpaces(parseInt(e.target.value))}
                        className="w-full p-2 bg-white rounded-xl border border-slate-300 text-slate-900 font-bold"
                      />
                    </div>
                    <div>
                      <label className="block font-semibold text-slate-700 mb-1">Address / Street</label>
                      <input
                        type="text"
                        value={address}
                        onChange={(e) => setAddress(e.target.value)}
                        placeholder="Monivong Blvd, Daun Penh"
                        className="w-full p-2 bg-white rounded-xl border border-slate-300 text-slate-900"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block font-semibold text-slate-700 mb-1">Facility Levels (comma-separated)</label>
                    <input
                      type="text"
                      value={levelsString}
                      onChange={(e) => setLevelsString(e.target.value)}
                      placeholder="Level B1, Level B2, Ground"
                      className="w-full p-2 bg-white rounded-xl border border-slate-300 text-slate-900"
                    />
                  </div>

                  <div className="flex gap-2 pt-2">
                    <button
                      type="submit"
                      className="flex-1 py-2.5 bg-blue-600 hover:bg-blue-700 text-white font-bold rounded-xl shadow transition cursor-pointer"
                    >
                      Save Changes
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setEditingLot(null);
                        setIsCreating(false);
                      }}
                      className="px-4 py-2.5 bg-slate-200 hover:bg-slate-300 text-slate-700 font-semibold rounded-xl transition cursor-pointer"
                    >
                      Cancel
                    </button>
                  </div>
                </form>
              ) : (
                <div className="h-full flex flex-col items-center justify-center text-center p-8 text-slate-400">
                  <Building className="w-10 h-10 text-slate-300 mb-2" />
                  <p className="font-semibold text-slate-700 text-sm">Select a lot to edit or add new</p>
                  <p className="text-xs text-slate-400 mt-1">
                    You can calibrate hourly tariffs, level zones, and space capacities.
                  </p>
                </div>
              )}
            </div>
          </div>
        )}

        {/* Content: Subtab 2 (CSV Parking Locations Ingestion & Deduplication) */}
        {activeSubTab === 'csv_import' && (
          <div className="p-4 sm:p-6 overflow-y-auto flex-1 space-y-4">
            <div className="bg-blue-50 border border-blue-200 rounded-2xl p-4 text-xs space-y-1.5">
              <div className="flex items-center gap-2 font-bold text-blue-900">
                <Sparkles className="w-4 h-4 text-blue-600" />
                <span>Automated Dataset Ingestion & Smart Deduplication</span>
              </div>
              <p className="text-blue-800 leading-relaxed">
                Paste any CSV or table dataset containing <code className="bg-blue-100 px-1 py-0.5 rounded font-mono">Parking Location,Latitude,Longitude</code>. Existing facilities will have their coordinates refreshed automatically without duplicating markers, and new facilities will be added instantly to the map.
              </p>
            </div>

            {/* CSV Input Textarea */}
            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label className="text-xs font-bold text-slate-700">
                  Parking Locations Dataset (CSV / TSV format):
                </label>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() =>
                      setCsvInput(
                        `Parking Location,Latitude,Longitude\nAeon Mall Phnom Penh,11.548500,104.932000\nNew Parking Center,11.560000,104.925000`
                      )
                    }
                    className="text-[11px] text-blue-600 hover:text-blue-700 underline font-medium cursor-pointer"
                  >
                    Load Update Example
                  </button>
                </div>
              </div>
              <textarea
                rows={8}
                value={csvInput}
                onChange={(e) => setCsvInput(e.target.value)}
                placeholder="Parking Location,Latitude,Longitude&#10;Aeon Mall Phnom Penh,11.548113,104.931669&#10;..."
                className="w-full p-3 bg-slate-900 text-slate-100 font-mono text-xs rounded-2xl border border-slate-700 outline-none focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500/30 leading-relaxed"
              />
            </div>

            {/* Action Buttons */}
            <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
              <button
                type="button"
                onClick={handleExecuteImport}
                className="py-3 px-6 rounded-xl bg-[#0D6B4E] hover:bg-[#0A5C43] text-white font-bold text-xs shadow-sm transition cursor-pointer flex items-center gap-2"
              >
                <Upload className="w-4 h-4" />
                <span>Process & Sync Dataset to Map</span>
              </button>

              {confirmReset ? (
                <div className="flex items-center gap-2 p-1.5 rounded-xl bg-rose-50 border border-rose-200">
                  <span className="text-xs text-rose-800 font-bold">Reset dataset?</span>
                  <button
                    type="button"
                    onClick={() => {
                      resetToDefaultDataset();
                      setImportReport(null);
                      setConfirmReset(false);
                    }}
                    className="py-1 px-2.5 rounded-lg bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold transition cursor-pointer"
                  >
                    Confirm
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmReset(false)}
                    className="py-1 px-2 rounded-lg text-slate-600 hover:bg-slate-200 text-xs font-semibold transition cursor-pointer"
                  >
                    Cancel
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => setConfirmReset(true)}
                  className="py-2.5 px-3 rounded-xl border border-slate-200 hover:bg-slate-100 text-slate-600 text-xs font-semibold transition cursor-pointer flex items-center gap-1.5"
                >
                  <RefreshCw className="w-3.5 h-3.5" />
                  <span>Reset to Default Dataset</span>
                </button>
              )}
            </div>

            {/* Import Report Feedback */}
            {importReport && (
              <div className="bg-slate-50 border border-slate-200 rounded-2xl p-4 space-y-3 animate-in fade-in">
                <div className="flex items-center gap-2">
                  <CheckCircle className="w-5 h-5 text-emerald-600" />
                  <h4 className="font-bold text-slate-900 text-sm">
                    Dataset Sync Complete
                  </h4>
                </div>

                <div className="grid grid-cols-3 gap-2 text-xs">
                  <div className="p-2.5 rounded-xl bg-emerald-50 border border-emerald-200 text-center">
                    <span className="text-[10px] uppercase font-bold text-emerald-700 block">New Added</span>
                    <span className="text-base font-mono font-black text-emerald-700">+{importReport.added}</span>
                  </div>
                  <div className="p-2.5 rounded-xl bg-blue-50 border border-blue-200 text-center">
                    <span className="text-[10px] uppercase font-bold text-blue-700 block">Updated / Refreshed</span>
                    <span className="text-base font-mono font-black text-blue-700">{importReport.updated}</span>
                  </div>
                  <div className="p-2.5 rounded-xl bg-slate-100 border border-slate-200 text-center">
                    <span className="text-[10px] uppercase font-bold text-slate-600 block">Total Active Lots</span>
                    <span className="text-base font-mono font-black text-slate-800">{lots.length}</span>
                  </div>
                </div>

                <div className="space-y-1 max-h-36 overflow-y-auto font-mono text-[11px] bg-slate-900 text-slate-200 p-3 rounded-xl">
                  {importReport.details.map((detail, idx) => (
                    <div
                      key={idx}
                      className={
                        detail.includes('[UPDATED]')
                          ? 'text-sky-300'
                          : detail.includes('[ADDED]')
                          ? 'text-emerald-300'
                          : 'text-slate-400'
                      }
                    >
                      {detail}
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Delete confirmation modal */}
      {lotToDelete && (
        <div className="fixed inset-0 z-60 flex items-center justify-center p-4 bg-slate-950/70 backdrop-blur-sm animate-in fade-in">
          <div className="bg-white rounded-3xl p-6 max-w-sm w-full space-y-4 shadow-2xl border border-slate-200">
            <div className="w-12 h-12 rounded-2xl bg-rose-50 text-rose-600 flex items-center justify-center mx-auto">
              <Trash2 className="w-6 h-6" />
            </div>
            <div className="text-center">
              <h4 className="font-bold text-slate-900 text-base">Delete Parking Facility?</h4>
              <p className="text-xs text-slate-500 mt-1 leading-relaxed">
                Are you sure you want to permanently remove <span className="font-bold text-slate-800">{lotToDelete.name}</span>? This will remove its spaces and logs.
              </p>
            </div>
            <div className="grid grid-cols-2 gap-2 pt-2">
              <button
                type="button"
                onClick={() => setLotToDelete(null)}
                className="py-2.5 px-3 rounded-xl border border-slate-200 text-xs font-semibold text-slate-600 hover:bg-slate-50 transition cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => {
                  deleteLot(lotToDelete.id);
                  if (editingLot?.id === lotToDelete.id) {
                    setEditingLot(null);
                  }
                  setLotToDelete(null);
                }}
                className="py-2.5 px-3 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold shadow-md transition cursor-pointer"
              >
                Confirm Delete
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

