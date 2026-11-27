import React from 'react';

export type ParkingStatusType =
  | 'available'
  | 'limited'
  | 'full'
  | 'active'
  | 'upcoming'
  | 'completed'
  | 'cancelled'
  | 'pending'
  | 'verified'
  | 'suspended';

export interface StatusLabelProps {
  status: ParkingStatusType;
  label?: string;
  size?: 'sm' | 'md';
  showDot?: boolean;
  className?: string;
}

const statusConfigs: Record<
  ParkingStatusType,
  { defaultLabel: string; bg: string; text: string; border: string; dot: string }
> = {
  available: {
    defaultLabel: 'Available',
    bg: 'bg-emerald-50',
    text: 'text-[#0D6B4E]',
    border: 'border-emerald-200/90',
    dot: 'bg-[#0D6B4E]',
  },
  limited: {
    defaultLabel: 'Limited Bays',
    bg: 'bg-amber-50',
    text: 'text-amber-900',
    border: 'border-amber-200/90',
    dot: 'bg-amber-500',
  },
  full: {
    defaultLabel: 'Lot Full',
    bg: 'bg-rose-50',
    text: 'text-rose-800',
    border: 'border-rose-200/90',
    dot: 'bg-rose-600',
  },
  active: {
    defaultLabel: 'Active Pass',
    bg: 'bg-emerald-50',
    text: 'text-[#0D6B4E]',
    border: 'border-emerald-200/90',
    dot: 'bg-[#0D6B4E] animate-pulse',
  },
  upcoming: {
    defaultLabel: 'Upcoming',
    bg: 'bg-sky-50',
    text: 'text-sky-800',
    border: 'border-sky-200/90',
    dot: 'bg-sky-600',
  },
  completed: {
    defaultLabel: 'Completed',
    bg: 'bg-slate-100',
    text: 'text-slate-700',
    border: 'border-slate-200',
    dot: 'bg-slate-500',
  },
  cancelled: {
    defaultLabel: 'Cancelled',
    bg: 'bg-rose-50',
    text: 'text-rose-700',
    border: 'border-rose-200',
    dot: 'bg-rose-500',
  },
  pending: {
    defaultLabel: 'Under Review',
    bg: 'bg-amber-50',
    text: 'text-amber-900',
    border: 'border-amber-200',
    dot: 'bg-amber-500 animate-pulse',
  },
  verified: {
    defaultLabel: 'Verified Partner',
    bg: 'bg-emerald-50',
    text: 'text-[#0D6B4E]',
    border: 'border-emerald-200/90',
    dot: 'bg-[#0D6B4E]',
  },
  suspended: {
    defaultLabel: 'Suspended',
    bg: 'bg-rose-50',
    text: 'text-rose-800',
    border: 'border-rose-200',
    dot: 'bg-rose-600',
  },
};

export const StatusLabel: React.FC<StatusLabelProps> = ({
  status,
  label,
  size = 'md',
  showDot = true,
  className = '',
}) => {
  const config = statusConfigs[status] || statusConfigs.completed;
  const displayLabel = label || config.defaultLabel;

  const sizeClasses =
    size === 'sm' ? 'text-[10px] px-2 py-0.5' : 'text-xs px-2.5 py-1';

  return (
    <span
      className={`inline-flex items-center gap-1.5 font-bold tracking-tight rounded-md border whitespace-nowrap select-none ${config.bg} ${config.text} ${config.border} ${sizeClasses} ${className}`}
    >
      {showDot && (
        <span className={`w-1.5 h-1.5 rounded-full shrink-0 ${config.dot}`} />
      )}
      <span>{displayLabel}</span>
    </span>
  );
};
