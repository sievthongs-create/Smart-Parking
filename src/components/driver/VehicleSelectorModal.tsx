import React, { useState } from 'react';
import { ChevronLeft, Plus, Check, Car, X, Shield } from 'lucide-react';
import { useParking } from '../../context/ParkingContext';

export interface VehicleItem {
  id: string;
  name: string;
  plate: string;
  type: 'sedan' | 'suv' | 'truck' | 'hatchback';
  isDefault?: boolean;
}

interface VehicleSelectorModalProps {
  isOpen: boolean;
  onClose: () => void;
  selectedVehicleId: string;
  onSelectVehicle: (vehicle: VehicleItem) => void;
  onContinue: (vehicle: VehicleItem) => void;
}

const DEFAULT_VEHICLES: VehicleItem[] = [
  { id: 'v-1', name: 'Toyota Corolla', plate: '2AX-1234 PP', type: 'sedan', isDefault: true },
  { id: 'v-2', name: 'Ford F-Series', plate: '2BM-8888 PP', type: 'truck' },
  { id: 'v-3', name: 'Honda Civic', plate: '2CK-9900 PP', type: 'sedan' },
  { id: 'v-4', name: 'VW Tiguan', plate: '2DL-4567 PP', type: 'suv' },
];

export const VehicleSelectorModal: React.FC<VehicleSelectorModalProps> = ({
  isOpen,
  onClose,
  selectedVehicleId,
  onSelectVehicle,
  onContinue
}) => {
  const { t, lang } = useParking();
  const [vehicles, setVehicles] = useState<VehicleItem[]>(DEFAULT_VEHICLES);
  const [currentSelectedId, setCurrentSelectedId] = useState<string>(
    selectedVehicleId || DEFAULT_VEHICLES[0].id
  );
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [newMakeModel, setNewMakeModel] = useState('');
  const [newPlate, setNewPlate] = useState('');

  if (!isOpen) return null;

  const currentVehicle = vehicles.find((v) => v.id === currentSelectedId) || vehicles[0];

  const handleAddNewVehicle = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newMakeModel.trim() || !newPlate.trim()) return;

    const newV: VehicleItem = {
      id: `v-${Date.now()}`,
      name: newMakeModel.trim(),
      plate: newPlate.trim().toUpperCase(),
      type: 'sedan'
    };

    setVehicles((prev) => [...prev, newV]);
    setCurrentSelectedId(newV.id);
    onSelectVehicle(newV);
    setNewMakeModel('');
    setNewPlate('');
    setIsAddModalOpen(false);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/60 backdrop-blur-sm overflow-y-auto">
      <div className="relative w-full max-w-[390px] min-h-[580px] bg-white rounded-[36px] shadow-2xl overflow-hidden border border-slate-100 flex flex-col justify-between p-6 select-none animate-in fade-in zoom-in-95 duration-200">
        
        {/* Header */}
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <button
              onClick={onClose}
              className="p-1 rounded-full text-slate-700 hover:bg-slate-100 cursor-pointer"
            >
              <ChevronLeft className="w-6 h-6" />
            </button>
            <h2 className="text-lg font-black text-slate-900">{t.vehicleModalTitle || 'Select Your Vehicle'}</h2>
            <div className="w-6"></div>
          </div>

          <p className="text-xs text-slate-500">
            {t.vehicleModalSubtitle || 'Choose the vehicle you will be parking to ensure automatic barrier recognition.'}
          </p>

          {/* Vehicle List */}
          <div className="space-y-3 pt-2">
            {vehicles.map((v) => {
              const isSelected = v.id === currentSelectedId;
              return (
                <div
                  key={v.id}
                  onClick={() => {
                    setCurrentSelectedId(v.id);
                    onSelectVehicle(v);
                  }}
                  className={`p-4 rounded-2xl border-2 flex items-center justify-between cursor-pointer transition ${
                    isSelected
                      ? 'border-[#4338CA] bg-[#EEF2FF]/40 shadow-sm'
                      : 'border-slate-200 hover:bg-slate-50'
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <div
                      className={`w-10 h-10 rounded-2xl flex items-center justify-center font-bold ${
                        isSelected ? 'bg-[#4338CA] text-white' : 'bg-slate-100 text-slate-600'
                      }`}
                    >
                      <Car className="w-5 h-5" />
                    </div>
                    <div>
                      <h4 className="font-bold text-xs text-slate-900">{v.name}</h4>
                      <p className="text-[11px] font-mono text-slate-500 font-semibold">{v.plate}</p>
                    </div>
                  </div>

                  {/* Radio Indicator */}
                  <div
                    className={`w-5 h-5 rounded-full border-2 flex items-center justify-center ${
                      isSelected ? 'border-[#4338CA] bg-[#4338CA]' : 'border-slate-300'
                    }`}
                  >
                    {isSelected && <div className="w-2 h-2 rounded-full bg-white"></div>}
                  </div>
                </div>
              );
            })}
          </div>

          {/* Add New Vehicle Button */}
          <button
            onClick={() => setIsAddModalOpen(true)}
            className="w-full py-3.5 rounded-2xl bg-[#EEF2FF] hover:bg-[#E0E7FF] text-[#4338CA] font-bold text-xs flex items-center justify-center gap-2 transition cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>{t.addNewVehicleBtn || 'Add New Vehicle'}</span>
          </button>
        </div>

        {/* Continue CTA */}
        <div className="pt-6">
          <button
            onClick={() => {
              onContinue(currentVehicle);
            }}
            className="w-full h-12 rounded-full bg-[#4338CA] hover:bg-[#3730A3] text-white font-bold text-xs shadow-md transition cursor-pointer"
          >
            {t.continueToBookingBtn || 'Continue'}
          </button>
        </div>

        {/* Nested Add Vehicle Modal */}
        {isAddModalOpen && (
          <div className="absolute inset-0 z-50 bg-white p-6 flex flex-col justify-between animate-in slide-in-from-bottom duration-200">
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="font-black text-base text-slate-900">{t.addNewVehicleBtn || 'Add New Vehicle'}</h3>
                <button
                  onClick={() => setIsAddModalOpen(false)}
                  className="p-1 rounded-full text-slate-400 hover:text-slate-600 cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <form onSubmit={handleAddNewVehicle} className="space-y-3 pt-2">
                <div>
                  <label className="text-[11px] font-bold text-slate-600 block mb-1">
                    {t.makeModelLabel || 'Vehicle Make & Model'}
                  </label>
                  <input
                    type="text"
                    value={newMakeModel}
                    onChange={(e) => setNewMakeModel(e.target.value)}
                    placeholder="e.g. Mazda CX-5"
                    className="w-full bg-slate-50 border border-slate-200 rounded-2xl p-3 text-xs font-medium text-slate-900 outline-none focus:border-[#4338CA]"
                    required
                  />
                </div>

                <div>
                  <label className="text-[11px] font-bold text-slate-600 block mb-1">
                    {t.plateNumberLabel || 'License Plate Number'}
                  </label>
                  <input
                    type="text"
                    value={newPlate}
                    onChange={(e) => setNewPlate(e.target.value)}
                    placeholder="e.g. 2CL-7777 PP"
                    className="w-full bg-slate-50 border border-slate-200 rounded-2xl p-3 text-xs font-medium text-slate-900 uppercase outline-none focus:border-[#4338CA]"
                    required
                  />
                </div>

                <div className="pt-4">
                  <button
                    type="submit"
                    className="w-full h-12 rounded-full bg-[#4338CA] hover:bg-[#3730A3] text-white font-bold text-xs shadow-md cursor-pointer"
                  >
                    {t.saveVehicleBtn || 'Save Vehicle'}
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
