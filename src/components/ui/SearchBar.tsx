import React from 'react';
import { Search, X, Loader2 } from 'lucide-react';

export interface SearchBarProps {
  value: string;
  onChange: (value: string) => void;
  onSubmit?: (value: string) => void;
  placeholder?: string;
  isLoading?: boolean;
  onClear?: () => void;
  leftAddon?: React.ReactNode;
  rightAddon?: React.ReactNode;
  className?: string;
  size?: 'sm' | 'md' | 'lg';
  autoFocus?: boolean;
}

export const SearchBar: React.FC<SearchBarProps> = ({
  value,
  onChange,
  onSubmit,
  placeholder = 'Search parking facilities, areas, or landmarks...',
  isLoading = false,
  onClear,
  leftAddon,
  rightAddon,
  className = '',
  size = 'md',
  autoFocus = false,
}) => {
  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter' && onSubmit) {
      onSubmit(value);
    }
  };

  const handleClear = () => {
    onChange('');
    if (onClear) onClear();
  };

  const sizeClasses = {
    sm: 'py-2 pl-9 pr-8 text-xs min-h-[36px]',
    md: 'py-2.5 pl-10 pr-9 text-xs sm:text-sm min-h-[42px]',
    lg: 'py-3.5 pl-12 pr-10 text-sm sm:text-base min-h-[48px]',
  };

  const iconSizeClasses = {
    sm: 'w-3.5 h-3.5 left-3',
    md: 'w-4 h-4 left-3.5',
    lg: 'w-5 h-5 left-4',
  };

  return (
    <div className={`relative flex items-center w-full ${className}`}>
      {leftAddon && <div className="shrink-0 mr-2">{leftAddon}</div>}

      <div className="relative flex-1 flex items-center">
        <span
          className={`absolute text-slate-400 pointer-events-none ${iconSizeClasses[size]}`}
        >
          {isLoading ? (
            <Loader2 className="animate-spin text-[#0D6B4E]" />
          ) : (
            <Search />
          )}
        </span>

        <input
          type="text"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          onKeyDown={handleKeyDown}
          placeholder={placeholder}
          autoFocus={autoFocus}
          className={`w-full bg-white border border-slate-200/90 hover:border-slate-300 focus:border-[#0D6B4E] focus:ring-2 focus:ring-emerald-600/15 rounded-xl text-slate-900 font-medium placeholder:text-slate-400 outline-none transition shadow-2xs ${sizeClasses[size]}`}
        />

        {value && !isLoading && (
          <button
            type="button"
            onClick={handleClear}
            className="absolute right-3 top-1/2 -translate-y-1/2 w-5 h-5 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-500 hover:text-slate-800 flex items-center justify-center text-xs transition cursor-pointer"
            aria-label="Clear search"
          >
            <X className="w-3 h-3" />
          </button>
        )}
      </div>

      {rightAddon && <div className="shrink-0 ml-2">{rightAddon}</div>}
    </div>
  );
};
