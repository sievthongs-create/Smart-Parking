import React, { useState } from 'react';
import { useParking } from '../../context/ParkingContext';
import { HOURLY_OCCUPANCY_TODAY } from '../../data/seedData';
import { BarChart3, PieChart, Sparkles } from 'lucide-react';

export const OccupancyCharts: React.FC = () => {
  const { spaces, t } = useParking();
  const [hoveredHour, setHoveredHour] = useState<any | null>(null);

  // Compute live occupancy breakdown from spaces state
  const total = spaces.length;
  const occupied = spaces.filter((s) => s.status === 'occupied').length;
  const reserved = spaces.filter((s) => s.status === 'reserved').length;
  const available = spaces.filter((s) => s.status === 'available').length;

  const occupiedPct = total > 0 ? Math.round((occupied / total) * 100) : 60;
  const reservedPct = total > 0 ? Math.round((reserved / total) * 100) : 10;
  const availablePct = 100 - occupiedPct - reservedPct;

  // Donut chart math (circumference = 2 * PI * r)
  const radius = 55;
  const circumference = 2 * Math.PI * radius;
  const occupiedStroke = (occupiedPct / 100) * circumference;
  const reservedStroke = (reservedPct / 100) * circumference;
  const availableStroke = (availablePct / 100) * circumference;

  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
      {/* Donut Chart: Occupancy Rate */}
      <div className="bg-white rounded-2xl p-5 border border-slate-200 shadow-sm flex flex-col justify-between">
        <div className="flex items-center justify-between mb-2">
          <div>
            <h3 className="text-sm font-bold text-slate-900 flex items-center gap-1.5">
              <PieChart className="w-4 h-4 text-blue-600" />
              {t.occupancyRate}
            </h3>
            <p className="text-xs text-slate-500">Live breakdown by space availability</p>
          </div>
          <span className="text-xs font-mono font-bold text-blue-600 bg-blue-50 px-2.5 py-0.5 rounded-full">
            {occupiedPct + reservedPct}% Active
          </span>
        </div>

        {/* SVG Donut Visual */}
        <div className="relative flex items-center justify-center my-3">
          <svg className="w-44 h-44 -rotate-90 transform" viewBox="0 0 140 140">
            {/* Background track */}
            <circle
              cx="70"
              cy="70"
              r={radius}
              className="text-slate-100"
              strokeWidth="14"
              stroke="currentColor"
              fill="transparent"
            />
            {/* Available (Emerald) */}
            <circle
              cx="70"
              cy="70"
              r={radius}
              stroke="#10B981"
              strokeWidth="14"
              strokeDasharray={`${availableStroke} ${circumference}`}
              strokeDashoffset="0"
              fill="transparent"
              strokeLinecap="round"
              className="transition-all duration-500"
            />
            {/* Occupied (Rose/Blue) */}
            <circle
              cx="70"
              cy="70"
              r={radius}
              stroke="#2563EB"
              strokeWidth="14"
              strokeDasharray={`${occupiedStroke} ${circumference}`}
              strokeDashoffset={-availableStroke}
              fill="transparent"
              strokeLinecap="round"
              className="transition-all duration-500"
            />
            {/* Reserved (Amber) */}
            <circle
              cx="70"
              cy="70"
              r={radius}
              stroke="#F59E0B"
              strokeWidth="14"
              strokeDasharray={`${reservedStroke} ${circumference}`}
              strokeDashoffset={-(availableStroke + occupiedStroke)}
              fill="transparent"
              strokeLinecap="round"
              className="transition-all duration-500"
            />
          </svg>

          {/* Center Label */}
          <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
            <span className="text-3xl font-black text-slate-900 leading-none">
              {occupiedPct + reservedPct}%
            </span>
            <span className="text-[10px] text-slate-400 font-semibold tracking-wider uppercase mt-1">
              Capacity Used
            </span>
          </div>
        </div>

        {/* Legend */}
        <div className="grid grid-cols-3 gap-2 pt-3 border-t border-slate-100 text-xs text-center">
          <div className="p-1 rounded-lg bg-emerald-50">
            <span className="text-[10px] text-emerald-800 font-semibold block">{t.available}</span>
            <span className="text-xs font-bold text-emerald-600">{availablePct}%</span>
          </div>
          <div className="p-1 rounded-lg bg-blue-50">
            <span className="text-[10px] text-blue-800 font-semibold block">{t.occupied}</span>
            <span className="text-xs font-bold text-blue-600">{occupiedPct}%</span>
          </div>
          <div className="p-1 rounded-lg bg-amber-50">
            <span className="text-[10px] text-amber-800 font-semibold block">{t.reserved}</span>
            <span className="text-xs font-bold text-amber-600">{reservedPct}%</span>
          </div>
        </div>
      </div>

      {/* Bar Chart: Hourly Occupancy Today */}
      <div className="lg:col-span-2 bg-white rounded-2xl p-5 border border-slate-200 shadow-sm flex flex-col justify-between">
        <div className="flex items-center justify-between mb-3">
          <div>
            <h3 className="text-sm font-bold text-slate-900 flex items-center gap-1.5">
              <BarChart3 className="w-4 h-4 text-blue-600" />
              {t.occupancyTodayTitle}
            </h3>
            <p className="text-xs text-slate-500">
              Peak congestion hours recorded at AEON Mall / Phnom Penh central lots
            </p>
          </div>
          {hoveredHour ? (
            <div className="text-right">
              <span className="text-[10px] text-slate-400 font-mono">
                {hoveredHour.hour} Peak
              </span>
              <div className="text-xs font-bold text-blue-600">
                {hoveredHour.occupancyPct}% ({hoveredHour.count} cars)
              </div>
            </div>
          ) : (
            <div className="text-xs font-medium text-slate-500 bg-slate-50 px-2.5 py-1 rounded-lg border border-slate-200">
              Peak: 18:00 (94%)
            </div>
          )}
        </div>

        {/* SVG/HTML Bar Chart container */}
        <div className="h-48 flex items-end gap-1.5 sm:gap-2 pt-6 px-1 border-b border-slate-200">
          {HOURLY_OCCUPANCY_TODAY.map((item, index) => {
            const heightPct = item.occupancyPct;
            const isPeak = item.occupancyPct >= 90;
            return (
              <div
                key={index}
                onMouseEnter={() => setHoveredHour(item)}
                onMouseLeave={() => setHoveredHour(null)}
                className="flex-1 flex flex-col items-center h-full justify-end group cursor-pointer"
              >
                {/* Bar */}
                <div
                  className={`w-full rounded-t-md transition-all duration-300 relative ${
                    isPeak
                      ? 'bg-rose-500 group-hover:bg-rose-600'
                      : heightPct >= 75
                      ? 'bg-blue-600 group-hover:bg-blue-700'
                      : 'bg-blue-300 group-hover:bg-blue-400'
                  }`}
                  style={{ height: `${heightPct}%` }}
                >
                  {/* Tooltip on hover */}
                  <div className="opacity-0 group-hover:opacity-100 absolute -top-8 left-1/2 -translate-x-1/2 bg-slate-900 text-white text-[10px] font-mono px-1.5 py-0.5 rounded shadow pointer-events-none whitespace-nowrap z-20 transition">
                    {item.occupancyPct}%
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        {/* Hour Axis Labels */}
        <div className="flex justify-between text-[10px] font-mono text-slate-400 mt-2 px-1">
          {HOURLY_OCCUPANCY_TODAY.filter((_, i) => i % 2 === 0).map((item, idx) => (
            <span key={idx}>{item.hour}</span>
          ))}
        </div>
      </div>
    </div>
  );
};
