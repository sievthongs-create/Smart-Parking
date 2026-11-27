import React, { useState, useMemo, useEffect } from 'react';
import { useParking } from '../../context/ParkingContext';
import { ParkingLot, ParkingSpace, Booking } from '../../types';
import {
  Car,
  AlertTriangle,
  CheckCircle2,
  Search,
  Building2,
  MapPin,
  Layers,
} from 'lucide-react';

interface OperatorAvailabilityReviewProps {
  facilityId: string;
  authorizedLots?: ParkingLot[];
  onSelectFacility?: (lotId: string) => void;
}

export const OperatorAvailabilityReview: React.FC<OperatorAvailabilityReviewProps> = ({
  facilityId,
  authorizedLots,
  onSelectFacility,
}) => {
  const { spaces, updateSpaceStatus, bookings, lots } = useParking();

  const scopedLots = useMemo(() => {
    if (authorizedLots && authorizedLots.length > 0) return authorizedLots;
    const found = lots.find((l) => l.id === facilityId);
    return found ? [found] : lots.slice(0, 1);
  }, [authorizedLots, lots, facilityId]);

  const [lotFilter, setLotFilter] = useState<string>(facilityId);

  // Sync if sidebar facility changes
  useEffect(() => {
    setLotFilter(facilityId);
  }, [facilityId]);

  const activeLotsForView = useMemo(() => {
    if (lotFilter === 'all') return scopedLots;
    const matched = scopedLots.find((l) => l.id === lotFilter);
    return matched ? [matched] : scopedLots.slice(0, 1);
  }, [lotFilter, scopedLots]);

  const activeLotIds = useMemo(
    () => new Set(activeLotsForView.map((l) => l.id)),
    [activeLotsForView]
  );

  const primaryLot = activeLotsForView[0] || lots[0];

  const handleLotChange = (nextLotId: string) => {
    setLotFilter(nextLotId);
    setLevelFilter('all');
    if (nextLotId !== 'all' && onSelectFacility) {
      onSelectFacility(nextLotId);
    }
  };

  // Spaces scoped to selected parking lot(s)
  const facilitySpaces = useMemo(() => {
    return spaces.filter((s) => activeLotIds.has(s.lotId));
  }, [spaces, activeLotIds]);

  // Active & Upcoming bookings scoped to selected parking lot(s)
  const facilityBookings = useMemo(() => {
    return bookings.filter(
      (b) => activeLotIds.has(b.lotId) && (b.status === 'active' || b.status === 'upcoming')
    );
  }, [bookings, activeLotIds]);

  // Conflict Detection: Overlapping reservations or active vehicles encroaching on upcoming bookings
  const detectedConflicts = useMemo(() => {
    const conflicts: {
      spaceNumber: string;
      spaceId: string;
      lotName: string;
      severity: 'high' | 'medium';
      reason: string;
      bookingA: Booking;
      bookingB?: Booking;
    }[] = [];

    const now = new Date();

    facilityBookings.forEach((b1, idx) => {
      const lotName =
        scopedLots.find((l) => l.id === b1.lotId)?.name || b1.lotName || primaryLot?.name || 'Facility';

      for (let i = idx + 1; i < facilityBookings.length; i++) {
        const b2 = facilityBookings[i];
        if (b1.spaceId === b2.spaceId && b1.id !== b2.id) {
          const start1 = new Date(b1.startTime).getTime();
          const end1 = new Date(b1.endTime).getTime();
          const start2 = new Date(b2.startTime).getTime();
          const end2 = new Date(b2.endTime).getTime();

          if (start1 < end2 && end1 > start2) {
            conflicts.push({
              spaceNumber: b1.spaceNumber,
              spaceId: b1.spaceId,
              lotName,
              severity: 'high',
              reason: `Schedule Overlap: ${b1.id} (${b1.vehiclePlate}) overlaps with ${b2.id} (${b2.vehiclePlate})`,
              bookingA: b1,
              bookingB: b2,
            });
          }
        }
      }

      if (b1.status === 'active') {
        const endTime = new Date(b1.endTime).getTime();
        const diffMinutes = (now.getTime() - endTime) / (1000 * 60);

        if (diffMinutes > 0) {
          conflicts.push({
            spaceNumber: b1.spaceNumber,
            spaceId: b1.spaceId,
            lotName,
            severity: 'high',
            reason: `Overstay Warning: Vehicle ${b1.vehiclePlate} exceeded reservation by ${Math.round(diffMinutes)} mins.`,
            bookingA: b1,
          });
        }
      }
    });

    return conflicts;
  }, [facilityBookings, scopedLots, primaryLot]);

  // Space status override modal
  const [selectedSpace, setSelectedSpace] = useState<ParkingSpace | null>(null);
  const [targetStatus, setTargetStatus] = useState<'available' | 'occupied' | 'reserved'>('available');
  const [overrideReason, setOverrideReason] = useState<string>('Attendant physical verification');
  const [plateInput, setPlateInput] = useState<string>('');
  const [searchQuery, setSearchQuery] = useState('');
  const [levelFilter, setLevelFilter] = useState<string>('all');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [telemetryFilter, setTelemetryFilter] = useState<'all' | 'confirmed' | 'manual' | 'estimated'>('all');
  const [feedback, setFeedback] = useState<string | null>(null);

  const levels = useMemo(() => {
    return Array.from(new Set(facilitySpaces.map((s) => s.level)));
  }, [facilitySpaces]);

  const telemetryCounts = useMemo(() => {
    let confirmedCount = 0;
    let manualCount = 0;
    let estimatedCount = 0;

    facilitySpaces.forEach((s) => {
      const src = s.telemetrySource || (s.aiConfidence ? 'confirmed_sensor' : 'manual_attendant');
      if (src === 'confirmed_sensor' || src === 'alpr_camera') confirmedCount++;
      else if (src === 'manual_attendant') manualCount++;
      else estimatedCount++;
    });

    return { confirmedCount, manualCount, estimatedCount };
  }, [facilitySpaces]);

  const filteredSpaces = useMemo(() => {
    return facilitySpaces.filter((s) => {
      const lotObj = scopedLots.find((l) => l.id === s.lotId);
      const q = searchQuery.trim().toLowerCase();
      const matchSearch =
        q === '' ||
        s.spaceNumber.toLowerCase().includes(q) ||
        (s.currentVehiclePlate && s.currentVehiclePlate.toLowerCase().includes(q)) ||
        (lotObj && lotObj.name.toLowerCase().includes(q));
      const matchLevel = levelFilter === 'all' || s.level === levelFilter;
      const matchStatus = statusFilter === 'all' || s.status === statusFilter;

      const src = s.telemetrySource || (s.aiConfidence ? 'confirmed_sensor' : 'manual_attendant');
      const isConfirmed = src === 'confirmed_sensor' || src === 'alpr_camera';
      const isManual = src === 'manual_attendant';
      const isEstimated = src === 'estimated';

      const matchTelemetry =
        telemetryFilter === 'all' ||
        (telemetryFilter === 'confirmed' && isConfirmed) ||
        (telemetryFilter === 'manual' && isManual) ||
        (telemetryFilter === 'estimated' && isEstimated);

      return matchSearch && matchLevel && matchStatus && matchTelemetry;
    });
  }, [facilitySpaces, scopedLots, searchQuery, levelFilter, statusFilter, telemetryFilter]);

  // Group filtered bays by Parking Lot for clear per-lot display
  const spacesGroupedByLot = useMemo(() => {
    return activeLotsForView.map((lot) => {
      const lotBays = filteredSpaces.filter((s) => s.lotId === lot.id);
      const allLotBays = facilitySpaces.filter((s) => s.lotId === lot.id);
      const availCount = allLotBays.filter((s) => s.status === 'available').length;
      const occCount = allLotBays.filter((s) => s.status === 'occupied').length;
      const resCount = allLotBays.filter((s) => s.status === 'reserved').length;

      return {
        lot,
        bays: lotBays,
        totalBays: allLotBays.length,
        availCount,
        occCount,
        resCount,
      };
    });
  }, [activeLotsForView, filteredSpaces, facilitySpaces]);

  const handleApplyOverride = () => {
    if (!selectedSpace) return;
    const lotName = scopedLots.find((l) => l.id === selectedSpace.lotId)?.name || primaryLot?.name || '';
    updateSpaceStatus(
      selectedSpace.id,
      targetStatus,
      targetStatus === 'occupied' ? plateInput || 'MANUAL-OCC' : undefined
    );
    setFeedback(
      `${lotName ? `${lotName} · ` : ''}Bay ${selectedSpace.spaceNumber} marked as ${targetStatus.toUpperCase()} (${overrideReason}).`
    );
    setSelectedSpace(null);
    setPlateInput('');
    setTimeout(() => setFeedback(null), 4000);
  };

  const selectedSpaceLot = selectedSpace
    ? scopedLots.find((l) => l.id === selectedSpace.lotId) || lots.find((l) => l.id === selectedSpace.lotId)
    : null;

  return (
    <div className="space-y-6">
      {/* Header and Telemetry Breakdown */}
      <div className="bg-white rounded-2xl p-5 sm:p-6 border border-slate-200 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
            <span className="font-semibold text-[#0D6B4E]">Live Bay Telemetry</span>
            <span aria-hidden="true">·</span>
            <span className="font-medium text-slate-800">
              {lotFilter === 'all'
                ? `All Authorized Lots (${scopedLots.length})`
                : primaryLot?.name}
            </span>
          </div>
          <h2 className="text-lg sm:text-xl font-bold text-slate-900">
            Confirmed vs. Manually Reported Availability
          </h2>
          <p className="text-xs text-slate-500">
            Real-time space occupancy from ultrasonic / ALPR cameras alongside attendant manual reports.
          </p>
        </div>

        {/* Telemetry Summary Counters */}
        <div className="flex flex-wrap items-center gap-2.5 text-xs">
          <div className="bg-emerald-50 border border-emerald-200 px-3 py-2 rounded-xl flex items-center gap-2">
            <span className="font-bold font-mono tabular-nums text-emerald-900">
              {telemetryCounts.confirmedCount}
            </span>
            <span className="text-[#0D6B4E] text-[11px] font-medium">Sensor / ALPR</span>
          </div>
          <div className="bg-amber-50 border border-amber-200 px-3 py-2 rounded-xl flex items-center gap-2">
            <span className="font-bold font-mono tabular-nums text-amber-900">
              {telemetryCounts.manualCount}
            </span>
            <span className="text-amber-800 text-[11px] font-medium">Manual Report</span>
          </div>
          <div className="bg-slate-100 border border-slate-200 px-3 py-2 rounded-xl flex items-center gap-2">
            <span className="font-bold font-mono tabular-nums text-slate-800">
              {telemetryCounts.estimatedCount}
            </span>
            <span className="text-slate-600 text-[11px] font-medium">Estimated</span>
          </div>
        </div>
      </div>

      {feedback && (
        <div className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-900 text-xs font-semibold flex items-center gap-2.5">
          <CheckCircle2 className="w-4 h-4 text-[#0D6B4E] shrink-0" />
          <span>{feedback}</span>
        </div>
      )}

      {/* Booking Conflict Warnings */}
      {detectedConflicts.length > 0 && (
        <div className="bg-rose-50 border border-rose-200 rounded-2xl p-5 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 text-rose-900 font-bold text-sm">
              <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0" />
              <span>Booking Conflicts &amp; Overstay Warnings ({detectedConflicts.length})</span>
            </div>
            <span className="text-[11px] font-semibold px-2.5 py-0.5 rounded-md bg-rose-200 text-rose-900 whitespace-nowrap">
              Action Recommended
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {detectedConflicts.map((c, i) => (
              <div key={i} className="bg-white p-4 rounded-xl border border-rose-200 text-xs space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <div>
                    <span className="font-bold text-slate-900">Bay {c.spaceNumber}</span>
                    <span className="mx-1.5 text-slate-300" aria-hidden="true">·</span>
                    <span className="text-slate-600 font-medium">{c.lotName}</span>
                  </div>
                  <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-rose-100 text-rose-800 whitespace-nowrap">
                    Priority
                  </span>
                </div>
                <p className="text-slate-600 text-[11px] leading-relaxed">{c.reason}</p>
                <div className="pt-2 border-t border-slate-100 flex items-center justify-between text-[11px]">
                  <span className="text-slate-400 font-mono">Ref: {c.bookingA.id}</span>
                  <button
                    type="button"
                    onClick={() => {
                      const sp = facilitySpaces.find((s) => s.id === c.spaceId);
                      if (sp) {
                        setSelectedSpace(sp);
                        setTargetStatus('occupied');
                        setOverrideReason('Resolved booking conflict');
                      }
                    }}
                    className="text-[#0D6B4E] font-semibold hover:underline cursor-pointer flex items-center gap-1 whitespace-nowrap"
                  >
                    <span>Resolve Bay Status</span>
                    <span>→</span>
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Controls & Filter Bar (Includes Parking Lot Switcher) */}
      <div className="bg-white rounded-2xl p-4 border border-slate-200 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div className="flex items-center gap-2 flex-wrap">
          {/* Parking Lot Selector */}
          <select
            aria-label="Filter by Parking Lot"
            value={lotFilter}
            onChange={(e) => handleLotChange(e.target.value)}
            className="text-xs px-3 py-2 rounded-lg border border-slate-200 bg-slate-50 text-slate-900 outline-none font-semibold cursor-pointer"
          >
            {scopedLots.length > 1 && (
              <option value="all">All Parking Lots ({scopedLots.length})</option>
            )}
            {scopedLots.map((lot) => (
              <option key={lot.id} value={lot.id}>
                {lot.name}
              </option>
            ))}
          </select>

          {/* Telemetry Filter */}
          <select
            aria-label="Filter by telemetry source"
            value={telemetryFilter}
            onChange={(e) => setTelemetryFilter(e.target.value as 'all' | 'confirmed' | 'manual' | 'estimated')}
            className="text-xs px-3 py-2 rounded-lg border border-slate-200 bg-slate-50 text-slate-700 outline-none font-medium cursor-pointer"
          >
            <option value="all">All Telemetry Sources</option>
            <option value="confirmed">Confirmed Sensor / ALPR</option>
            <option value="manual">Manually Reported</option>
            <option value="estimated">Estimated Occupancy</option>
          </select>

          {/* Level Filter */}
          <select
            aria-label="Filter by floor level"
            value={levelFilter}
            onChange={(e) => setLevelFilter(e.target.value)}
            className="text-xs px-3 py-2 rounded-lg border border-slate-200 bg-slate-50 text-slate-700 outline-none font-medium cursor-pointer"
          >
            <option value="all">All Levels ({levels.length})</option>
            {levels.map((lvl) => (
              <option key={lvl} value={lvl}>
                {lvl}
              </option>
            ))}
          </select>

          {/* Status Filter */}
          <select
            aria-label="Filter by bay status"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="text-xs px-3 py-2 rounded-lg border border-slate-200 bg-slate-50 text-slate-700 outline-none font-medium cursor-pointer"
          >
            <option value="all">All Statuses</option>
            <option value="available">Available</option>
            <option value="occupied">Occupied</option>
            <option value="reserved">Reserved</option>
          </select>
        </div>

        {/* Search */}
        <div className="relative">
          <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-2.5" />
          <input
            type="text"
            placeholder="Search bay, plate, or lot..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="pl-8 pr-3 py-1.5 text-xs rounded-lg border border-slate-200 text-slate-800 outline-none w-full lg:w-56 focus:border-slate-400"
          />
        </div>
      </div>

      {/* Parking Bay Status Panel (With Explicit Parking Lot Context & Quick Lot Switcher) */}
      <div className="bg-white rounded-2xl p-5 sm:p-6 border border-slate-200 space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-slate-100">
          <div>
            <h3 className="font-bold text-base text-slate-900">
              Parking Bay Status ({filteredSpaces.length} Bays)
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Click any bay to manually report occupancy or update availability.
            </p>
          </div>

          {scopedLots.length > 1 && (
            <div className="flex items-center gap-1.5 bg-slate-100 p-1 rounded-lg overflow-x-auto max-w-full">
              <button
                type="button"
                onClick={() => handleLotChange('all')}
                className={`px-3 py-1.5 rounded-md text-xs font-semibold whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                  lotFilter === 'all'
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                All Lots
              </button>
              {scopedLots.map((lot) => (
                <button
                  key={lot.id}
                  type="button"
                  onClick={() => handleLotChange(lot.id)}
                  className={`px-3 py-1.5 rounded-md text-xs font-semibold whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                    lotFilter === lot.id
                      ? 'bg-white text-slate-900 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {lot.name}
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Grouped Parking Lot Sections */}
        {filteredSpaces.length === 0 ? (
          <div className="text-center py-12 text-slate-400">
            <Car className="w-8 h-8 mx-auto mb-2 opacity-50" />
            <p className="text-xs font-semibold text-slate-600">
              No parking bays match the selected filters.
            </p>
          </div>
        ) : (
          <div className="space-y-6">
            {spacesGroupedByLot.map(({ lot, bays, totalBays, availCount, occCount, resCount }) => {
              if (bays.length === 0) return null;

              return (
                <div key={lot.id} className="space-y-3.5">
                  {/* Parking Lot Header Strip */}
                  <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 flex flex-col md:flex-row md:items-center justify-between gap-3">
                    <div className="flex items-start gap-3 min-w-0">
                      <div className="w-9 h-9 rounded-lg bg-slate-900 text-white flex items-center justify-center shrink-0">
                        <Building2 className="w-4 h-4 text-emerald-400" />
                      </div>
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <h4 className="text-sm font-bold text-slate-900 truncate">
                            {lot.name}
                          </h4>
                          <span className="text-[11px] font-mono tabular-nums text-slate-500">
                            ${lot.hourlyRate.toFixed(2)}/hr
                          </span>
                        </div>
                        <div className="flex flex-wrap items-center gap-2 text-[11px] text-slate-500 mt-0.5">
                          <span className="inline-flex items-center gap-1">
                            <MapPin className="w-3 h-3 text-slate-400 shrink-0" />
                            <span>{lot.district} · {lot.address}</span>
                          </span>
                          <span className="text-slate-300" aria-hidden="true">·</span>
                          <span className="inline-flex items-center gap-1">
                            <Layers className="w-3 h-3 text-slate-400 shrink-0" />
                            <span>{lot.levels.join(', ')}</span>
                          </span>
                        </div>
                      </div>
                    </div>

                    {/* Per-Lot Occupancy Counters */}
                    <div className="flex flex-wrap items-center gap-3 text-xs font-mono tabular-nums shrink-0">
                      <div className="px-2.5 py-1 rounded-md bg-emerald-50 border border-emerald-200 text-[#0D6B4E] font-semibold">
                        {availCount} Available
                      </div>
                      <div className="px-2.5 py-1 rounded-md bg-slate-900 text-white font-semibold">
                        {occCount} Occupied
                      </div>
                      <div className="px-2.5 py-1 rounded-md bg-amber-50 border border-amber-200 text-amber-800 font-semibold">
                        {resCount} Reserved
                      </div>
                      <div className="text-[11px] text-slate-500">
                        ({bays.length}/{totalBays} shown)
                      </div>
                    </div>
                  </div>

                  {/* Bays Grid for this Parking Lot */}
                  <div className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-6 lg:grid-cols-8 gap-3">
                    {bays.map((sp) => {
                      const src = sp.telemetrySource || (sp.aiConfidence ? 'confirmed_sensor' : 'manual_attendant');
                      const isConfirmed = src === 'confirmed_sensor' || src === 'alpr_camera';
                      const isManual = src === 'manual_attendant';

                      return (
                        <button
                          key={sp.id}
                          type="button"
                          onClick={() => {
                            setSelectedSpace(sp);
                            setTargetStatus(sp.status === 'available' ? 'occupied' : 'available');
                            setPlateInput(sp.currentVehiclePlate || '');
                          }}
                          className={`p-3 rounded-xl border text-left transition-colors relative cursor-pointer group flex flex-col justify-between h-32 ${
                            sp.status === 'available'
                              ? 'bg-emerald-50/50 border-emerald-200 hover:border-[#0D6B4E]'
                              : sp.status === 'occupied'
                              ? 'bg-slate-900 text-white border-slate-800 hover:border-slate-600'
                              : 'bg-amber-50 border-amber-200 hover:border-amber-400 text-slate-900'
                          }`}
                        >
                          <div className="flex items-center justify-between w-full gap-1">
                            <span
                              className={`text-xs font-bold font-mono tabular-nums ${
                                sp.status === 'occupied' ? 'text-white' : 'text-slate-900'
                              }`}
                            >
                              {sp.spaceNumber}
                            </span>
                            <span
                              className={`text-[10px] font-semibold px-1.5 py-0.5 rounded truncate max-w-[60px] ${
                                sp.status === 'available'
                                  ? 'bg-emerald-100 text-[#0D6B4E]'
                                  : sp.status === 'occupied'
                                  ? 'bg-rose-500/90 text-white'
                                  : 'bg-amber-200 text-amber-900'
                              }`}
                            >
                              {sp.level}
                            </span>
                          </div>

                          <div className="my-auto space-y-0.5">
                            {sp.status === 'occupied' && (
                              <>
                                <div className="text-[11px] font-mono font-bold text-emerald-400 truncate">
                                  {sp.currentVehiclePlate || 'Occupied'}
                                </div>
                                <div className="text-[10px] text-slate-400">Parked</div>
                              </>
                            )}

                            {sp.status === 'available' && (
                              <>
                                <div className="text-[11px] text-[#0D6B4E] font-semibold">Vacant</div>
                                <div className="text-[10px] font-mono tabular-nums text-slate-500">
                                  ${sp.pricePerHour.toFixed(2)}/hr
                                </div>
                              </>
                            )}

                            {sp.status === 'reserved' && (
                              <>
                                <div className="text-[11px] text-amber-900 font-semibold">Reserved</div>
                                <div className="text-[10px] text-amber-700 truncate">
                                  {sp.currentVehiclePlate || 'Upcoming'}
                                </div>
                              </>
                            )}
                          </div>

                          <div
                            className={`pt-1.5 border-t flex items-center justify-between w-full text-[10px] ${
                              sp.status === 'occupied' ? 'border-white/10' : 'border-slate-200/60'
                            }`}
                          >
                            <span
                              className={`font-semibold ${
                                isConfirmed
                                  ? sp.status === 'occupied'
                                    ? 'text-emerald-400'
                                    : 'text-[#0D6B4E]'
                                  : isManual
                                  ? 'text-amber-600'
                                  : 'text-slate-400'
                              }`}
                            >
                              {isConfirmed ? 'Sensor' : isManual ? 'Manual' : 'Estimated'}
                            </span>
                            <span className="opacity-0 group-hover:opacity-100 text-[#0D6B4E] font-semibold transition-opacity">
                              Edit
                            </span>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Manual Override Modal */}
      {selectedSpace && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={`Update Space Availability: Bay ${selectedSpace.spaceNumber}`}
          className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-4"
        >
          <div className="bg-white rounded-2xl p-6 max-w-md w-full shadow-xl border border-slate-200 space-y-4">
            <div className="flex items-start justify-between pb-3 border-b border-slate-100 gap-3">
              <div>
                <h3 className="font-bold text-base text-slate-900">
                  Update Space Availability: Bay {selectedSpace.spaceNumber}
                </h3>
                <span className="text-xs text-slate-500 block mt-0.5">
                  {selectedSpaceLot?.name ? `${selectedSpaceLot.name} · ` : ''}
                  {selectedSpace.level} · {selectedSpace.type.toUpperCase()}
                </span>
              </div>
              <button
                type="button"
                onClick={() => setSelectedSpace(null)}
                aria-label="Close modal"
                className="text-slate-400 hover:text-slate-700 cursor-pointer text-sm font-bold p-1"
              >
                ✕
              </button>
            </div>

            <div className="space-y-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Target Status</label>
                <div className="grid grid-cols-3 gap-2">
                  {(['available', 'occupied', 'reserved'] as const).map((st) => (
                    <button
                      key={st}
                      type="button"
                      onClick={() => setTargetStatus(st)}
                      className={`py-2 px-3 rounded-lg text-xs font-semibold capitalize transition-colors cursor-pointer ${
                        targetStatus === st
                          ? st === 'available'
                            ? 'bg-[#0D6B4E] text-white'
                            : st === 'occupied'
                            ? 'bg-slate-900 text-white'
                            : 'bg-amber-500 text-white'
                          : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                      }`}
                    >
                      {st}
                    </button>
                  ))}
                </div>
              </div>

              {targetStatus === 'occupied' && (
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Vehicle License Plate
                  </label>
                  <input
                    type="text"
                    value={plateInput}
                    onChange={(e) => setPlateInput(e.target.value)}
                    placeholder="e.g. 2BC-9812"
                    className="w-full text-xs px-3 py-2 rounded-lg border border-slate-200 uppercase font-mono font-bold"
                  />
                </div>
              )}

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Reason for Manual Report
                </label>
                <select
                  value={overrideReason}
                  onChange={(e) => setOverrideReason(e.target.value)}
                  className="w-full text-xs px-3 py-2 rounded-lg border border-slate-200 bg-slate-50 text-slate-700 outline-none"
                >
                  <option value="Attendant physical verification">Attendant physical verification</option>
                  <option value="Bay temporarily blocked for maintenance">Bay temporarily blocked for maintenance</option>
                  <option value="Reserved for VIP / event">Reserved for VIP / event</option>
                  <option value="Sensor ALPR discrepancy correction">Sensor ALPR discrepancy correction</option>
                </select>
              </div>

              <div className="bg-amber-50 p-3 rounded-lg border border-amber-200 text-[11px] text-amber-900">
                <span className="font-semibold">Attendant Audit Notice:</span> This update will be logged as
                Manually Reported with the current timestamp.
              </div>
            </div>

            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setSelectedSpace(null)}
                className="px-4 py-2 rounded-lg border border-slate-200 hover:bg-slate-50 text-slate-700 text-xs font-semibold cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleApplyOverride}
                className="px-4 py-2 rounded-lg bg-[#0D6B4E] hover:bg-[#0A5C43] text-white text-xs font-semibold cursor-pointer"
              >
                Confirm Update
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
