import React, { useState, useMemo } from 'react';
import { ParkingLot, ParkingSpace, Booking } from '../../types';
import {
  Calendar,
  Clock,
  CheckCircle2,
  AlertCircle,
  Car,
  Lock,
  ArrowRight,
  ChevronDown
} from 'lucide-react';
import { formatCurrency } from '../../utils/pricingCalculator';

export interface BookingTimeTablePickerProps {
  lot: ParkingLot;
  space: ParkingSpace;
  existingBookings: Booking[];
  startDateStr: string; // YYYY-MM-DD
  startTimeStr: string; // HH:mm
  durationCount: number;
  durationType: 'hourly' | 'daily' | 'weekly' | 'monthly';
  currency?: 'USD' | 'KHR';
  onTimeSelect: (startStr: string, timeStr: string, count: number, type: 'hourly' | 'daily' | 'weekly' | 'monthly') => void;
}

// Format hour (0-23) into "7:00 AM" or "7:00am"
export function formatHourDisplay(h: number, lowercase = false): string {
  const hour24 = ((h % 24) + 24) % 24;
  const period = hour24 >= 12 ? (lowercase ? 'pm' : 'PM') : (lowercase ? 'am' : 'AM');
  const hour12 = hour24 % 12 === 0 ? 12 : hour24 % 12;
  return `${hour12}:00 ${period}`.trim();
}

// Format 1-hour interval string e.g. "7:00am - 8:00am" or "7:00 AM - 8:00 AM"
export function formatHourRangeLabel(startHour: number, lowercase = false): string {
  const startStr = formatHourDisplay(startHour, lowercase);
  const endStr = formatHourDisplay(startHour + 1, lowercase);
  return `${startStr} - ${endStr}`;
}

export const BookingTimeTablePicker: React.FC<BookingTimeTablePickerProps> = ({
  lot,
  space,
  existingBookings,
  startDateStr,
  startTimeStr,
  durationCount,
  durationType,
  currency = 'USD',
  onTimeSelect
}) => {
  const now = useMemo(() => new Date(), []);

  // Generate 7-day carousel tabs
  const dateTabs = useMemo(() => {
    const tabs: { dateStr: string; dayLabel: string; monthDay: string; isToday: boolean }[] = [];
    for (let i = 0; i < 7; i++) {
      const d = new Date(now.getFullYear(), now.getMonth(), now.getDate() + i);
      const yyyy = d.getFullYear();
      const mm = String(d.getMonth() + 1).padStart(2, '0');
      const dd = String(d.getDate()).padStart(2, '0');
      const str = `${yyyy}-${mm}-${dd}`;

      const dayLabel = i === 0 ? 'Today' : i === 1 ? 'Tomorrow' : d.toLocaleDateString('en-US', { weekday: 'short' });
      const monthDay = d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });

      tabs.push({
        dateStr: str,
        dayLabel,
        monthDay,
        isToday: i === 0
      });
    }
    return tabs;
  }, [now]);

  // Selected date state
  const [activeDate, setActiveDate] = useState<string>(startDateStr || dateTabs[0].dateStr);
  const [periodFilter, setPeriodFilter] = useState<'all' | 'morning' | 'afternoon' | 'evening'>('all');
  const [conflictNotice, setConflictNotice] = useState<string | null>(null);

  // Parse start hour from startTimeStr (e.g. "07:00" -> 7)
  const selectedStartHour = useMemo(() => {
    try {
      const [h] = startTimeStr.split(':').map(Number);
      return isNaN(h) ? 7 : h;
    } catch {
      return 7;
    }
  }, [startTimeStr]);

  const selectedEndHour = selectedStartHour + (durationType === 'hourly' ? durationCount : 1);
  const isSelectedDateActive = activeDate === startDateStr;

  // Filter existing confirmed bookings for this space
  const relevantBookings = useMemo(() => {
    return existingBookings.filter((b) => {
      const isSameSpace = b.spaceId === space.id || (b.lotId === lot.id && b.spaceNumber === space.spaceNumber);
      if (!isSameSpace) return false;
      return b.status === 'active' || b.status === 'upcoming';
    });
  }, [existingBookings, space, lot]);

  // Generate 24 1-hour slots for the active date
  const timeSlots = useMemo(() => {
    const slots = [];
    const [year, month, day] = activeDate.split('-').map(Number);
    const currentDateMidnight = new Date(year, month - 1, day, 0, 0, 0, 0);

    for (let hour = 0; hour < 24; hour++) {
      const slotStart = new Date(currentDateMidnight.getTime() + hour * 3600 * 1000);
      const slotEnd = new Date(currentDateMidnight.getTime() + (hour + 1) * 3600 * 1000);

      // Check if slot has already passed
      const isPast = slotStart.getTime() < now.getTime() - 15 * 60 * 1000;

      // Check if slot is booked
      const overlappingBooking = relevantBookings.find((b) => {
        const bStart = new Date(b.startTime).getTime();
        const bEnd = new Date(b.endTime).getTime();
        return !(bEnd <= slotStart.getTime() || bStart >= slotEnd.getTime());
      });

      // Range check
      let isSelected = false;
      let isStartSlot = false;
      let isEndSlot = false;

      if (isSelectedDateActive && durationType === 'hourly') {
        const selectedRangeStart = selectedStartHour;
        const selectedRangeEnd = selectedStartHour + durationCount;

        if (hour >= selectedRangeStart && hour < selectedRangeEnd) {
          isSelected = true;
          if (hour === selectedRangeStart) isStartSlot = true;
          if (hour === selectedRangeEnd - 1) isEndSlot = true;
        }
      } else if (isSelectedDateActive && (durationType === 'daily' || durationType === 'weekly' || durationType === 'monthly')) {
        if (hour >= selectedStartHour) {
          isSelected = true;
          if (hour === selectedStartHour) isStartSlot = true;
        }
      }

      slots.push({
        hour,
        rangeLabel: formatHourRangeLabel(hour),
        rangeLabelShort: `${hour % 12 || 12}${hour >= 12 ? 'pm' : 'am'} - ${(hour + 1) % 12 || 12}${(hour + 1) >= 12 ? 'pm' : 'am'}`,
        startLabel: formatHourDisplay(hour),
        endLabel: formatHourDisplay(hour + 1),
        isPast,
        isBooked: Boolean(overlappingBooking),
        bookingInfo: overlappingBooking,
        isSelected,
        isStartSlot,
        isEndSlot
      });
    }
    return slots;
  }, [activeDate, now, relevantBookings, isSelectedDateActive, durationType, selectedStartHour, durationCount]);

  // Filter slots by period
  const filteredSlots = useMemo(() => {
    switch (periodFilter) {
      case 'morning':
        return timeSlots.filter((s) => s.hour >= 6 && s.hour < 12);
      case 'afternoon':
        return timeSlots.filter((s) => s.hour >= 12 && s.hour < 18);
      case 'evening':
        return timeSlots.filter((s) => s.hour >= 18 || s.hour < 6);
      default:
        return timeSlots;
    }
  }, [timeSlots, periodFilter]);

  // Handle direct slot click (e.g. clicking 7:00am - 8:00am)
  const handleSlotClick = (clickedHour: number) => {
    setConflictNotice(null);

    const targetSlot = timeSlots.find((s) => s.hour === clickedHour);
    if (!targetSlot || targetSlot.isPast || targetSlot.isBooked) {
      return;
    }

    const formattedTime = `${String(clickedHour).padStart(2, '0')}:00`;

    // If on a different date, switch to that date with a 1-hour slot (clickedHour to clickedHour + 1)
    if (activeDate !== startDateStr) {
      onTimeSelect(activeDate, formattedTime, 1, 'hourly');
      return;
    }

    // If this slot is not selected yet:
    if (!targetSlot.isSelected) {
      // If clicking later than current start, extend the range to end at this slot
      if (clickedHour > selectedStartHour) {
        const newCount = clickedHour - selectedStartHour + 1;
        // Verify no conflicts inside this window
        const hasConflict = timeSlots.some(
          (s) => s.hour >= selectedStartHour && s.hour <= clickedHour && s.isBooked
        );
        if (hasConflict) {
          setConflictNotice(`Selected range conflicts with an existing reservation on Space ${space.spaceNumber}. Selected single 1-hour slot instead.`);
          onTimeSelect(activeDate, formattedTime, 1, 'hourly');
          return;
        }
        onTimeSelect(activeDate, startTimeStr, newCount, 'hourly');
      } else {
        // Earlier hour clicked: select this 1-hour slot (e.g. 7:00am - 8:00am)
        onTimeSelect(activeDate, formattedTime, 1, 'hourly');
      }
    } else {
      // If clicking the current start slot again, toggle between 1h, 2h, 3h
      if (clickedHour === selectedStartHour) {
        const nextCount = durationCount >= 4 ? 1 : durationCount + 1;
        // Check if next count causes conflict
        const hasConflict = timeSlots.some(
          (s) => s.hour >= selectedStartHour && s.hour < selectedStartHour + nextCount && s.isBooked
        );
        if (!hasConflict) {
          onTimeSelect(activeDate, formattedTime, nextCount, 'hourly');
        } else {
          onTimeSelect(activeDate, formattedTime, 1, 'hourly');
        }
      } else {
        // Adjust the end hour to the clicked slot
        const adjustedCount = clickedHour - selectedStartHour + 1;
        onTimeSelect(activeDate, startTimeStr, Math.max(1, adjustedCount), 'hourly');
      }
    }
  };

  // Dropdown handlers for From Time and To Time
  const handleStartHourChange = (newStartH: number) => {
    setConflictNotice(null);
    const formatted = `${String(newStartH).padStart(2, '0')}:00`;
    // Ensure duration is at least 1 hour and no conflict
    const safeCount = Math.max(1, durationCount);
    onTimeSelect(activeDate, formatted, safeCount, 'hourly');
  };

  const handleEndHourChange = (newEndH: number) => {
    setConflictNotice(null);
    if (newEndH <= selectedStartHour) {
      // End must be after start
      const adjustedEnd = selectedStartHour + 1;
      onTimeSelect(activeDate, startTimeStr, 1, 'hourly');
      return;
    }
    const newCount = newEndH - selectedStartHour;
    // Check conflicts
    const hasConflict = timeSlots.some(
      (s) => s.hour >= selectedStartHour && s.hour < newEndH && s.isBooked
    );
    if (hasConflict) {
      setConflictNotice(`Time range ${formatHourDisplay(selectedStartHour)} - ${formatHourDisplay(newEndH)} contains a booked slot. Please select a clear timeframe.`);
      return;
    }
    onTimeSelect(activeDate, startTimeStr, newCount, 'hourly');
  };

  // Quick preset hour chips
  const applyPresetHours = (hours: number) => {
    setConflictNotice(null);
    // Check if adding this duration hits a booked slot
    const hasConflict = timeSlots.some(
      (s) => s.hour >= selectedStartHour && s.hour < selectedStartHour + hours && s.isBooked
    );
    if (hasConflict) {
      setConflictNotice(`Cannot book ${hours} hours from ${formatHourDisplay(selectedStartHour)}: An existing booking conflicts. Try an earlier slot.`);
      return;
    }
    onTimeSelect(activeDate, startTimeStr, hours, 'hourly');
  };

  const activeRangeText = `${formatHourDisplay(selectedStartHour)} - ${formatHourDisplay(selectedEndHour)}`;
  const activeRangeTextShort = `${formatHourDisplay(selectedStartHour, true)} - ${formatHourDisplay(selectedEndHour, true)}`;

  return (
    <div className="bg-white rounded-[24px] p-4 border border-[#E2EAE4] shadow-sm space-y-3.5 select-none">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <div className="w-7 h-7 rounded-xl bg-[#EAF2EC] flex items-center justify-center text-[#4A6B53]">
            <Clock className="w-4 h-4" />
          </div>
          <div>
            <h4 className="text-xs font-black text-[#1C2C21]">Select Parking Time Range</h4>
            <p className="text-[10px] text-[#738879]">Choose time slot (e.g. 7:00am - 8:00am)</p>
          </div>
        </div>

        <div className="flex items-center gap-2 text-[10px] font-bold">
          <span className="flex items-center gap-1 text-[#4A6B53]">
            <span className="w-2 h-2 rounded-full bg-[#4A6B53]" /> Available
          </span>
          <span className="flex items-center gap-1 text-rose-600">
            <span className="w-2 h-2 rounded-full bg-rose-500" /> Booked
          </span>
        </div>
      </div>

      {/* Date Carousel Tabs */}
      <div className="flex items-center gap-1.5 overflow-x-auto pb-1 scrollbar-none">
        {dateTabs.map((tab) => {
          const isCurrent = activeDate === tab.dateStr;
          return (
            <button
              key={tab.dateStr}
              type="button"
              onClick={() => {
                setActiveDate(tab.dateStr);
                setConflictNotice(null);
                // Also update parent date
                onTimeSelect(tab.dateStr, startTimeStr, durationCount, durationType);
              }}
              className={`flex-1 min-w-[72px] py-1.5 px-2 rounded-2xl border text-center transition cursor-pointer shrink-0 ${
                isCurrent
                  ? 'bg-[#3D5A45] border-[#3D5A45] text-white shadow-xs'
                  : 'bg-[#F6F8F6] border-[#E3ECE5] text-[#4A6B53] hover:bg-[#EAEFEA]'
              }`}
            >
              <span className="text-[10px] uppercase font-bold block opacity-85">
                {tab.dayLabel}
              </span>
              <span className={`text-xs font-black block ${isCurrent ? 'text-white' : 'text-[#1C2C21]'}`}>
                {tab.monthDay}
              </span>
            </button>
          );
        })}
      </div>

      {/* Interactive FROM TIME -> TO TIME Range Picker Bar */}
      <div className="p-3 bg-[#F4F8F5] rounded-2xl border border-[#DCE8DE] space-y-2">
        <div className="flex items-center justify-between text-xs font-bold text-[#2A4432]">
          <span className="flex items-center gap-1.5">
            <Clock className="w-3.5 h-3.5 text-[#4A6B53]" />
            Selected Time Slot:
          </span>
          <span className="text-xs font-black font-mono px-2 py-0.5 rounded-full bg-[#4A6B53] text-white">
            {activeRangeTextShort} ({durationCount} {durationCount === 1 ? 'Hour' : 'Hours'})
          </span>
        </div>

        {/* Dual Dropdowns: Start Time & End Time */}
        <div className="grid grid-cols-2 gap-2 pt-1">
          {/* Start Time Dropdown */}
          <div className="bg-white p-2 rounded-xl border border-[#DCE8DE]">
            <label className="text-[9px] font-bold text-[#738879] uppercase block mb-0.5">
              From (Start Time)
            </label>
            <div className="relative">
              <select
                value={selectedStartHour}
                onChange={(e) => handleStartHourChange(Number(e.target.value))}
                className="w-full text-xs font-black text-[#1C2C21] bg-transparent outline-none cursor-pointer pr-4 appearance-none font-mono"
              >
                {timeSlots.map((s) => (
                  <option key={s.hour} value={s.hour} disabled={s.isPast || s.isBooked}>
                    {s.startLabel} {s.isBooked ? '(Booked)' : s.isPast ? '(Past)' : ''}
                  </option>
                ))}
              </select>
              <ChevronDown className="w-3 h-3 text-slate-400 absolute right-0 top-1/2 -translate-y-1/2 pointer-events-none" />
            </div>
          </div>

          {/* End Time Dropdown */}
          <div className="bg-white p-2 rounded-xl border border-[#DCE8DE]">
            <label className="text-[9px] font-bold text-[#738879] uppercase block mb-0.5">
              To (End Time)
            </label>
            <div className="relative">
              <select
                value={selectedEndHour}
                onChange={(e) => handleEndHourChange(Number(e.target.value))}
                className="w-full text-xs font-black text-[#1C2C21] bg-transparent outline-none cursor-pointer pr-4 appearance-none font-mono"
              >
                {Array.from({ length: 24 }).map((_, i) => {
                  const endH = i + 1;
                  const isAvailable = endH > selectedStartHour;
                  return (
                    <option key={endH} value={endH} disabled={!isAvailable}>
                      {formatHourDisplay(endH)} {endH <= selectedStartHour ? '(Before start)' : `(${endH - selectedStartHour}h)`}
                    </option>
                  );
                })}
              </select>
              <ChevronDown className="w-3 h-3 text-slate-400 absolute right-0 top-1/2 -translate-y-1/2 pointer-events-none" />
            </div>
          </div>
        </div>
      </div>

      {/* Period Filter Tabs */}
      <div className="flex items-center justify-between gap-1 pt-0.5">
        <div className="flex items-center gap-1 p-0.5 bg-[#F1F5F2] rounded-xl border border-[#E0E9E2]">
          {[
            { id: 'all', label: 'All Day' },
            { id: 'morning', label: 'Morning (6am-12pm)' },
            { id: 'afternoon', label: 'Afternoon (12pm-6pm)' },
            { id: 'evening', label: 'Night (6pm-6am)' }
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setPeriodFilter(tab.id as any)}
              className={`px-2 py-1 rounded-lg text-[10px] font-bold transition cursor-pointer ${
                periodFilter === tab.id
                  ? 'bg-[#4A6B53] text-white shadow-xs'
                  : 'text-[#5B7062] hover:text-[#1C2C21]'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <span className="text-[10px] font-mono font-bold text-[#697E6E] hidden sm:inline">
          {formatCurrency(lot.hourlyRate, currency)}/hr
        </span>
      </div>

      {/* Visual Time Slot Range Grid (e.g. 7:00am - 8:00am) */}
      <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 max-h-60 overflow-y-auto p-1.5 bg-[#F9FAF8] rounded-2xl border border-[#E6ECE7]">
        {filteredSlots.map((slot) => {
          let btnStyle = 'bg-white border-[#E2EAE4] text-[#1C2C21] hover:border-[#4A6B53] hover:bg-[#F2F7F3]';
          let badge = null;

          if (slot.isPast) {
            btnStyle = 'bg-[#F2F4F2] border-[#E6E8E6] text-[#A0ACA2] cursor-not-allowed opacity-50';
            badge = <span className="text-[9px] text-[#A0ACA2]">Past</span>;
          } else if (slot.isBooked) {
            btnStyle = 'bg-rose-50/70 border-rose-200 text-rose-800 cursor-not-allowed';
            badge = (
              <span className="text-[9px] font-bold text-rose-600 flex items-center gap-0.5">
                <Lock className="w-2.5 h-2.5" /> Booked
              </span>
            );
          } else if (slot.isSelected) {
            if (slot.isStartSlot && slot.isEndSlot) {
              btnStyle = 'bg-[#3D5A45] border-[#3D5A45] text-white shadow-xs ring-2 ring-[#4A6B53]/40';
              badge = <span className="text-[9px] font-bold text-emerald-200">Selected (1h)</span>;
            } else if (slot.isStartSlot) {
              btnStyle = 'bg-[#3D5A45] border-[#3D5A45] text-white shadow-xs ring-2 ring-[#4A6B53]/30';
              badge = <span className="text-[9px] font-bold text-emerald-200">Start Slot</span>;
            } else if (slot.isEndSlot) {
              btnStyle = 'bg-[#4A6B53] border-[#4A6B53] text-white shadow-xs';
              badge = <span className="text-[9px] font-bold text-emerald-200">End Slot</span>;
            } else {
              btnStyle = 'bg-[#E5EFE7] border-[#4A6B53]/40 text-[#243A2B] font-bold';
              badge = <span className="text-[9px] font-bold text-[#4A6B53]">In Range</span>;
            }
          }

          return (
            <button
              key={slot.hour}
              type="button"
              disabled={slot.isPast || slot.isBooked}
              onClick={() => handleSlotClick(slot.hour)}
              className={`p-2.5 rounded-xl border text-left flex flex-col justify-between transition relative cursor-pointer min-h-[58px] ${btnStyle}`}
            >
              {/* Main Slot Time Range e.g. 7:00 AM - 8:00 AM */}
              <div className="flex items-center justify-between w-full">
                <span className="text-xs font-mono font-black tracking-tight">
                  {slot.rangeLabel}
                </span>
                {slot.isBooked ? (
                  <Car className="w-3 h-3 text-rose-400 shrink-0" />
                ) : slot.isStartSlot ? (
                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-300 shrink-0" />
                ) : null}
              </div>

              {/* Bottom metadata */}
              <div className="flex items-center justify-between w-full mt-1.5">
                {badge || (
                  <span className="text-[10px] text-[#7A8E80] font-mono">
                    {formatCurrency(lot.hourlyRate, currency)}
                  </span>
                )}
                <span className="text-[9px] opacity-75 font-mono">
                  1 hr slot
                </span>
              </div>
            </button>
          );
        })}
      </div>

      {/* Conflict Notice Banner */}
      {conflictNotice && (
        <div className="bg-amber-50 border border-amber-300 rounded-2xl p-2.5 text-xs text-amber-900 flex items-start gap-2">
          <AlertCircle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
          <span className="text-[11px] font-semibold leading-relaxed">{conflictNotice}</span>
        </div>
      )}

      {/* Quick Duration Extension Chips */}
      <div className="flex items-center justify-between gap-1 pt-1 border-t border-[#EEF2EF]">
        <span className="text-[11px] font-bold text-[#5B7062]">Quick Duration:</span>
        <div className="flex items-center gap-1 overflow-x-auto scrollbar-none">
          {[
            { hours: 1, label: '1 Hour' },
            { hours: 2, label: '2 Hours' },
            { hours: 3, label: '3 Hours' },
            { hours: 4, label: '4 Hours' },
            { hours: 8, label: '8 Hours' }
          ].map(({ hours, label }) => {
            const isCurrent = durationCount === hours && durationType === 'hourly';
            return (
              <button
                key={hours}
                type="button"
                onClick={() => applyPresetHours(hours)}
                className={`px-2.5 py-1 rounded-xl text-xs font-bold transition cursor-pointer whitespace-nowrap shrink-0 ${
                  isCurrent
                    ? 'bg-[#3D5A45] text-white shadow-xs'
                    : 'bg-[#F2F6F3] text-[#4A6B53] hover:bg-[#E2ECE4]'
                }`}
              >
                {label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Confirmed Selection Banner with explicit 7:00am - 8:00am display */}
      <div className="bg-[#EBF3ED] p-3 rounded-2xl border border-[#CCE2CF] flex items-center justify-between text-xs">
        <div className="space-y-0.5">
          <span className="text-[10px] font-bold text-[#4A6B53] uppercase block">
            Confirmed Reservation Time
          </span>
          <span className="font-black text-[#1C2C21] text-xs sm:text-sm block">
            {new Date(activeDate).toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' })}: <span className="font-mono text-[#3D5A45]">{activeRangeText}</span>
          </span>
        </div>

        <div className="text-right">
          <span className="text-xs font-black text-[#3D5A45] block">
            Bay {space.spaceNumber}
          </span>
          <span className="text-[10px] text-[#7A8E80] block font-mono">
            {space.level}
          </span>
        </div>
      </div>
    </div>
  );
};
