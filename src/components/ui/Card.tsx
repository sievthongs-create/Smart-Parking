import React from 'react';

export interface CardProps extends React.HTMLAttributes<HTMLDivElement> {
  children: React.ReactNode;
  variant?: 'default' | 'subtle' | 'interactive' | 'highlight';
  className?: string;
}

export const Card: React.FC<CardProps> = ({
  children,
  variant = 'default',
  className = '',
  ...props
}) => {
  const base = 'rounded-2xl transition-all duration-150 overflow-hidden';

  const variants = {
    default: 'bg-white border border-slate-200/90 shadow-2xs',
    subtle: 'bg-slate-50 border border-slate-200/80',
    interactive:
      'bg-white border border-slate-200/90 shadow-2xs hover:border-emerald-600/60 hover:shadow-sm cursor-pointer',
    highlight:
      'bg-white border-2 border-[#0D6B4E] shadow-xs ring-2 ring-emerald-600/10',
  };

  return (
    <div className={`${base} ${variants[variant]} ${className}`} {...props}>
      {children}
    </div>
  );
};

export const CardHeader: React.FC<React.HTMLAttributes<HTMLDivElement>> = ({
  children,
  className = '',
  ...props
}) => (
  <div className={`p-4 sm:p-5 border-b border-slate-100 flex items-center justify-between gap-3 ${className}`} {...props}>
    {children}
  </div>
);

export const CardContent: React.FC<React.HTMLAttributes<HTMLDivElement>> = ({
  children,
  className = '',
  ...props
}) => (
  <div className={`p-4 sm:p-5 space-y-3 ${className}`} {...props}>
    {children}
  </div>
);

export const CardFooter: React.FC<React.HTMLAttributes<HTMLDivElement>> = ({
  children,
  className = '',
  ...props
}) => (
  <div className={`p-4 sm:p-5 pt-0 flex items-center justify-between gap-2 ${className}`} {...props}>
    {children}
  </div>
);
