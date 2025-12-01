import React, { useState, useCallback } from 'react';
import { Search, X, Command } from 'lucide-react';

interface SearchBarProps {
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
}

export const SearchBar: React.FC<SearchBarProps> = ({
  value,
  onChange,
  placeholder = 'Search notes...',
}) => {
  const [isFocused, setIsFocused] = useState(false);

  const handleClear = useCallback(() => {
    onChange('');
  }, [onChange]);

  return (
    <div
      className={`
        relative flex items-center
        bg-white/[0.03] rounded-xl
        border transition-all duration-200
        ${isFocused 
          ? 'border-accent/50 bg-white/[0.05] shadow-[0_0_0_3px_rgba(99,102,241,0.1)]' 
          : 'border-white/[0.06] hover:border-white/[0.1] hover:bg-white/[0.04]'
        }
      `}
    >
      <Search
        size={16}
        className={`absolute left-3.5 transition-colors duration-200 ${isFocused ? 'text-accent' : 'text-white/30'}`}
        aria-hidden="true"
      />
      
      <input
        type="search"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        onFocus={() => setIsFocused(true)}
        onBlur={() => setIsFocused(false)}
        placeholder={placeholder}
        className="
          w-full py-2.5 pl-10 pr-16
          bg-transparent text-white text-sm font-medium
          placeholder-white/30
          focus:outline-none
          border-none
        "
        style={{ boxShadow: 'none' }}
        aria-label="Search notes"
      />

      {/* Keyboard shortcut hint */}
      {!value && !isFocused && (
        <div className="absolute right-3 flex items-center gap-1 text-white/20">
          <kbd className="px-1.5 py-0.5 text-[10px] font-medium bg-white/[0.05] rounded border border-white/[0.08]">
            <Command size={10} className="inline" />
          </kbd>
          <kbd className="px-1.5 py-0.5 text-[10px] font-medium bg-white/[0.05] rounded border border-white/[0.08]">
            K
          </kbd>
        </div>
      )}

      {value && (
        <button
          onClick={handleClear}
          className="absolute right-3 p-1 rounded-lg bg-white/[0.05] hover:bg-white/[0.1] transition-colors"
          aria-label="Clear search"
        >
          <X size={14} className="text-white/50" />
        </button>
      )}
    </div>
  );
};
