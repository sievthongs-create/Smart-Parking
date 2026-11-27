import React from 'react';
import { AlertCircle, CheckCircle2, AlertTriangle, Info, X } from 'lucide-react';

export interface AlertProps {
  variant?: 'info' | 'success' | 'warning' | 'danger';
  title?: React.ReactNode;
  children: React.ReactNode;
  onDismiss?: () => void;
  action?: React.ReactNode;
  className?: string;
}

export const Alert: React.FC<AlertProps> = ({
  variant = 'info',
  title,
  children,
  onDismiss,
  action,
  className = '',
}) => {
  const styles = {
    info: {
      container: 'bg-sky-50 border-sky-200/90 text-sky-950',
      icon: <Info className="w-4 h-4 text-sky-600 shrink-0 mt-0.5" />,
      titleColor: 'text-sky-900',
    },
    success: {
      container: 'bg-emerald-50 border-emerald-200/90 text-emerald-950',
      icon: <CheckCircle2 className="w-4 h-4 text-[#0D6B4E] shrink-0 mt-0.5" />,
      titleColor: 'text-[#0D6B4E]',
    },
    warning: {
      container: 'bg-amber-50 border-amber-200/90 text-amber-950',
      icon: <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />,
      titleColor: 'text-amber-900',
    },
    danger: {
      container: 'bg-rose-50 border-rose-200/90 text-rose-950',
      icon: <AlertCircle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />,
      titleColor: 'text-rose-900',
    },
  };

  const current = styles[variant];

  return (
    <div
      role="alert"
      className={`p-3.5 sm:p-4 rounded-xl border text-xs leading-relaxed flex items-start justify-between gap-3 ${current.container} ${className}`}
    >
      <div className="flex items-start gap-2.5 flex-1 min-w-0">
        {current.icon}
        <div className="space-y-0.5 flex-1 min-w-0">
          {title && (
            <h4 className={`font-extrabold ${current.titleColor}`}>{title}</h4>
          )}
          <div className="font-medium text-slate-700">{children}</div>
          {action && <div className="pt-2">{action}</div>}
        </div>
      </div>

      {onDismiss && (
        <button
          type="button"
          onClick={onDismiss}
          className="text-slate-400 hover:text-slate-700 p-1 rounded-lg transition cursor-pointer shrink-0"
          aria-label="Dismiss alert"
        >
          <X className="w-3.5 h-3.5" />
        </button>
      )}
    </div>
  );
};
