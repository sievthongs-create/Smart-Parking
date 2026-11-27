import React from 'react';
import { ArrowLeft } from 'lucide-react';

export interface PageHeaderProps {
  title: React.ReactNode;
  subtitle?: React.ReactNode;
  badge?: React.ReactNode;
  breadcrumbs?: { label: string; onClick?: () => void }[];
  onBack?: () => void;
  actions?: React.ReactNode;
  className?: string;
}

export const PageHeader: React.FC<PageHeaderProps> = ({
  title,
  subtitle,
  badge,
  breadcrumbs,
  onBack,
  actions,
  className = '',
}) => {
  return (
    <div className={`space-y-2 pb-4 sm:pb-6 border-b border-slate-200/80 ${className}`}>
      {/* Breadcrumb or Back Button */}
      {(onBack || (breadcrumbs && breadcrumbs.length > 0)) && (
        <div className="flex items-center gap-2 text-xs text-slate-500 font-medium">
          {onBack && (
            <button
              type="button"
              onClick={onBack}
              className="inline-flex items-center gap-1 text-slate-600 hover:text-slate-900 font-bold transition cursor-pointer"
              aria-label="Back"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Back</span>
            </button>
          )}

          {onBack && breadcrumbs && breadcrumbs.length > 0 && (
            <span className="text-slate-300">/</span>
          )}

          {breadcrumbs?.map((crumb, idx) => {
            const isLast = idx === breadcrumbs.length - 1;
            return (
              <React.Fragment key={idx}>
                {crumb.onClick && !isLast ? (
                  <button
                    type="button"
                    onClick={crumb.onClick}
                    className="hover:text-slate-900 hover:underline cursor-pointer"
                  >
                    {crumb.label}
                  </button>
                ) : (
                  <span className={isLast ? 'text-slate-900 font-semibold' : ''}>
                    {crumb.label}
                  </span>
                )}
                {!isLast && <span className="text-slate-300">/</span>}
              </React.Fragment>
            );
          })}
        </div>
      )}

      {/* Main Row: Title & Actions */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="space-y-1">
          <div className="flex items-center gap-2.5 flex-wrap">
            <h1 className="text-xl sm:text-2xl font-black text-slate-900 tracking-tight">
              {title}
            </h1>
            {badge && <div className="shrink-0">{badge}</div>}
          </div>
          {subtitle && (
            <p className="text-xs sm:text-sm text-slate-500 font-normal max-w-2xl leading-relaxed">
              {subtitle}
            </p>
          )}
        </div>

        {actions && (
          <div className="flex items-center gap-2 shrink-0 flex-wrap pt-1 sm:pt-0">
            {actions}
          </div>
        )}
      </div>
    </div>
  );
};
