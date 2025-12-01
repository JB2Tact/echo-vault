import React, { useState, useEffect } from 'react';
import { Folder, Sparkles, WifiOff } from 'lucide-react';
import { SearchBar } from './SearchBar';
import { SettingsButton } from './SettingsModal';
import { isOnline, onNetworkChange } from '../utils/network';

interface HeaderProps {
  searchQuery: string;
  onSearchChange: (query: string) => void;
  onFoldersClick: () => void;
  onSettingsClick: () => void;
}

export const Header: React.FC<HeaderProps> = ({
  searchQuery,
  onSearchChange,
  onFoldersClick,
  onSettingsClick,
}) => {
  const [online, setOnline] = useState(isOnline());

  useEffect(() => {
    const unsubscribe = onNetworkChange(setOnline);
    return unsubscribe;
  }, []);

  return (
    <header className="sticky top-0 z-50 backdrop-blur-xl bg-dark-950/80 border-b border-white/[0.06]">
      <div className="flex items-center justify-between px-4 md:px-8 py-4 max-w-7xl mx-auto">
        {/* Logo */}
        <div className="flex items-center gap-3">
          <div className="relative">
            <div className="absolute inset-0 bg-accent/20 blur-xl rounded-full" />
            <div className="relative w-9 h-9 rounded-xl bg-gradient-to-br from-accent to-glow-purple flex items-center justify-center">
              <Sparkles size={18} className="text-white" />
            </div>
          </div>
          <div>
            <h1 className="text-lg md:text-xl font-semibold tracking-tight text-white">
              EchoVault
            </h1>
            <p className="text-[10px] text-white/40 font-medium tracking-wide uppercase hidden sm:block">
              Voice Notes
            </p>
          </div>
        </div>

        {/* Right side */}
        <div className="flex items-center gap-2">
          {/* Offline indicator */}
          {!online && (
            <div className="flex items-center gap-1.5 px-2.5 py-1.5 bg-amber-500/10 border border-amber-500/20 rounded-lg text-xs text-amber-400">
              <WifiOff size={12} />
              <span className="hidden sm:inline">Offline</span>
            </div>
          )}

          {/* Search - hidden on mobile, shown on md+ */}
          <div className="hidden md:block w-72">
            <SearchBar
              value={searchQuery}
              onChange={onSearchChange}
              placeholder="Search notes..."
            />
          </div>

          {/* Folders button */}
          <button
            onClick={onFoldersClick}
            className="p-2.5 rounded-xl bg-white/[0.03] hover:bg-white/[0.06] border border-white/[0.06] hover:border-white/[0.1] transition-all duration-200"
            aria-label="Open folders"
          >
            <Folder size={18} className="text-white/70" />
          </button>

          {/* Settings button */}
          <SettingsButton onClick={onSettingsClick} />
        </div>
      </div>

      {/* Mobile search */}
      <div className="md:hidden px-4 pb-4">
        <SearchBar
          value={searchQuery}
          onChange={onSearchChange}
          placeholder="Search notes..."
        />
      </div>
    </header>
  );
};
