import React, { useState, useEffect, useCallback, useMemo, useRef } from 'react';
import { 
  Search, Mic, FolderOpen, Settings, Star, Clock, 
  BookOpen, Brain, FileText, Sparkles, Play, X,
  ChevronRight, Command, Hash, Zap
} from 'lucide-react';
import type { Note } from '../types';
import { ACADEMIC_CATEGORIES, type CategoryName } from '../utils/topicDetection';

interface CommandPaletteProps {
  isOpen: boolean;
  onClose: () => void;
  notes: Note[];
  onNoteClick: (note: Note) => void;
  onRecordClick: () => void;
  onFoldersClick: () => void;
  onSettingsClick: () => void;
  onCategoryClick?: (category: CategoryName) => void;
  onStudySessionStart?: (notes: Note[]) => void;
}

interface Command {
  id: string;
  type: 'action' | 'note' | 'category' | 'recent';
  icon: React.ReactNode;
  title: string;
  subtitle?: string;
  shortcut?: string;
  action: () => void;
  keywords?: string[];
}

/**
 * Fuzzy search implementation using Levenshtein distance
 */
function fuzzyMatch(query: string, text: string): { match: boolean; score: number } {
  const q = query.toLowerCase();
  const t = text.toLowerCase();
  
  // Exact match
  if (t.includes(q)) {
    return { match: true, score: 100 - t.indexOf(q) };
  }
  
  // Fuzzy match using character sequence
  let qIdx = 0;
  let score = 0;
  let consecutiveMatches = 0;
  
  for (let i = 0; i < t.length && qIdx < q.length; i++) {
    if (t[i] === q[qIdx]) {
      score += 10 + consecutiveMatches * 5;
      consecutiveMatches++;
      qIdx++;
    } else {
      consecutiveMatches = 0;
    }
  }
  
  const matched = qIdx === q.length;
  return { match: matched, score: matched ? score : 0 };
}

export const CommandPalette: React.FC<CommandPaletteProps> = ({
  isOpen,
  onClose,
  notes,
  onNoteClick,
  onRecordClick,
  onFoldersClick,
  onSettingsClick,
  onCategoryClick,
  onStudySessionStart,
}) => {
  const [query, setQuery] = useState('');
  const [selectedIndex, setSelectedIndex] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);
  const listRef = useRef<HTMLDivElement>(null);

  // Build command list
  const allCommands = useMemo((): Command[] => {
    const commands: Command[] = [];

    // Action commands
    commands.push({
      id: 'record',
      type: 'action',
      icon: <Mic size={18} className="text-red-400" />,
      title: 'New Recording',
      subtitle: 'Start a new voice note',
      shortcut: '⌘R',
      action: () => { onRecordClick(); onClose(); },
      keywords: ['record', 'new', 'voice', 'audio', 'mic'],
    });

    commands.push({
      id: 'folders',
      type: 'action',
      icon: <FolderOpen size={18} className="text-blue-400" />,
      title: 'Browse Categories',
      subtitle: 'View notes by category',
      shortcut: '⌘B',
      action: () => { onFoldersClick(); onClose(); },
      keywords: ['folders', 'categories', 'browse', 'organize'],
    });

    commands.push({
      id: 'settings',
      type: 'action',
      icon: <Settings size={18} className="text-gray-400" />,
      title: 'Settings',
      subtitle: 'Configure API keys and preferences',
      shortcut: '⌘,',
      action: () => { onSettingsClick(); onClose(); },
      keywords: ['settings', 'config', 'api', 'preferences'],
    });

    // Study session command
    if (onStudySessionStart && notes.length > 0) {
      commands.push({
        id: 'study-all',
        type: 'action',
        icon: <Brain size={18} className="text-purple-400" />,
        title: 'Start Study Session',
        subtitle: `Study all ${notes.length} notes in sequence`,
        action: () => { onStudySessionStart(notes); onClose(); },
        keywords: ['study', 'session', 'playlist', 'review', 'all'],
      });
    }

    // Category commands
    if (onCategoryClick) {
      Object.entries(ACADEMIC_CATEGORIES).forEach(([name, config]) => {
        const categoryNotes = notes.filter(n => n.category === name);
        if (categoryNotes.length > 0) {
          commands.push({
            id: `cat-${name}`,
            type: 'category',
            icon: <span className="text-lg">{config.icon}</span>,
            title: name,
            subtitle: `${categoryNotes.length} notes`,
            action: () => { onCategoryClick(name as CategoryName); onClose(); },
            keywords: [name.toLowerCase(), 'category', ...config.keywords],
          });
        }
      });
    }

    // Recent notes (top 5)
    const recentNotes = [...notes]
      .sort((a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime())
      .slice(0, 5);

    recentNotes.forEach(note => {
      commands.push({
        id: `recent-${note.id}`,
        type: 'recent',
        icon: <Clock size={18} className="text-amber-400" />,
        title: note.title,
        subtitle: `${note.category || 'Uncategorized'} • ${Math.round(note.duration / 60)}min`,
        action: () => { onNoteClick(note); onClose(); },
        keywords: [note.title.toLowerCase(), note.category?.toLowerCase() || '', ...(note.tags || [])],
      });
    });

    // All notes
    notes.forEach(note => {
      // Skip if already in recent
      if (recentNotes.some(r => r.id === note.id)) return;
      
      commands.push({
        id: `note-${note.id}`,
        type: 'note',
        icon: <FileText size={18} className="text-white/40" />,
        title: note.title,
        subtitle: note.category || 'Uncategorized',
        action: () => { onNoteClick(note); onClose(); },
        keywords: [
          note.title.toLowerCase(), 
          note.category?.toLowerCase() || '',
          ...(note.tags || []),
          ...(note.keyTopics || []),
        ],
      });
    });

    return commands;
  }, [notes, onNoteClick, onRecordClick, onFoldersClick, onSettingsClick, onCategoryClick, onStudySessionStart, onClose]);

  // Filter commands based on query with fuzzy search
  const filteredCommands = useMemo(() => {
    if (!query.trim()) {
      // Show actions first, then recent, limit results
      const actions = allCommands.filter(c => c.type === 'action');
      const categories = allCommands.filter(c => c.type === 'category').slice(0, 4);
      const recent = allCommands.filter(c => c.type === 'recent');
      return [...actions, ...categories, ...recent];
    }

    // Fuzzy search across all commands
    const scored = allCommands.map(cmd => {
      const titleMatch = fuzzyMatch(query, cmd.title);
      const subtitleMatch = cmd.subtitle ? fuzzyMatch(query, cmd.subtitle) : { match: false, score: 0 };
      const keywordMatches = (cmd.keywords || []).map(k => fuzzyMatch(query, k));
      const bestKeyword = keywordMatches.reduce((best, curr) => curr.score > best.score ? curr : best, { match: false, score: 0 });
      
      const bestScore = Math.max(titleMatch.score * 1.5, subtitleMatch.score, bestKeyword.score);
      const matched = titleMatch.match || subtitleMatch.match || bestKeyword.match;
      
      return { cmd, score: bestScore, matched };
    });

    return scored
      .filter(s => s.matched)
      .sort((a, b) => b.score - a.score)
      .slice(0, 15)
      .map(s => s.cmd);
  }, [query, allCommands]);

  // Reset selection when results change
  useEffect(() => {
    setSelectedIndex(0);
  }, [filteredCommands.length]);

  // Focus input when opened
  useEffect(() => {
    if (isOpen) {
      setQuery('');
      setSelectedIndex(0);
      setTimeout(() => inputRef.current?.focus(), 50);
    }
  }, [isOpen]);

  // Keyboard navigation
  const handleKeyDown = useCallback((e: KeyboardEvent) => {
    if (!isOpen) return;

    switch (e.key) {
      case 'ArrowDown':
        e.preventDefault();
        setSelectedIndex(i => Math.min(i + 1, filteredCommands.length - 1));
        break;
      case 'ArrowUp':
        e.preventDefault();
        setSelectedIndex(i => Math.max(i - 1, 0));
        break;
      case 'Enter':
        e.preventDefault();
        if (filteredCommands[selectedIndex]) {
          filteredCommands[selectedIndex].action();
        }
        break;
      case 'Escape':
        e.preventDefault();
        onClose();
        break;
    }
  }, [isOpen, filteredCommands, selectedIndex, onClose]);

  useEffect(() => {
    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [handleKeyDown]);

  // Scroll selected item into view
  useEffect(() => {
    if (listRef.current) {
      const selectedEl = listRef.current.children[selectedIndex] as HTMLElement;
      if (selectedEl) {
        selectedEl.scrollIntoView({ block: 'nearest' });
      }
    }
  }, [selectedIndex]);

  if (!isOpen) return null;

  // Group commands by type for display
  const groupedCommands = useMemo(() => {
    const groups: { label: string; commands: Command[] }[] = [];
    
    const actions = filteredCommands.filter(c => c.type === 'action');
    const categories = filteredCommands.filter(c => c.type === 'category');
    const recent = filteredCommands.filter(c => c.type === 'recent');
    const allNotes = filteredCommands.filter(c => c.type === 'note');

    if (actions.length) groups.push({ label: 'Actions', commands: actions });
    if (categories.length) groups.push({ label: 'Categories', commands: categories });
    if (recent.length) groups.push({ label: 'Recent', commands: recent });
    if (allNotes.length) groups.push({ label: 'Notes', commands: allNotes });

    return groups;
  }, [filteredCommands]);

  let globalIndex = -1;

  return (
    <div 
      className="fixed inset-0 z-[100] flex items-start justify-center pt-[15vh] px-4"
      onClick={onClose}
    >
      {/* Backdrop */}
      <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" />
      
      {/* Palette */}
      <div 
        className="relative w-full max-w-2xl bg-dark-800 rounded-2xl shadow-2xl border border-white/10 overflow-hidden animate-scale-in"
        onClick={e => e.stopPropagation()}
      >
        {/* Search input */}
        <div className="flex items-center gap-3 px-4 py-4 border-b border-white/[0.06]">
          <div className="flex items-center justify-center w-8 h-8 rounded-lg bg-accent/10">
            <Command size={16} className="text-accent" />
          </div>
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={e => setQuery(e.target.value)}
            placeholder="Search notes, actions, categories..."
            className="flex-1 bg-transparent text-white text-lg placeholder-white/30 focus:outline-none"
          />
          <div className="flex items-center gap-1 px-2 py-1 bg-white/[0.05] rounded-lg">
            <span className="text-xs text-white/40">ESC</span>
          </div>
        </div>

        {/* Results */}
        <div ref={listRef} className="max-h-[50vh] overflow-y-auto py-2">
          {groupedCommands.length > 0 ? (
            groupedCommands.map((group) => (
              <div key={group.label}>
                <div className="px-4 py-2 text-xs font-medium text-white/40 uppercase tracking-wider">
                  {group.label}
                </div>
                {group.commands.map((cmd) => {
                  globalIndex++;
                  const isSelected = globalIndex === selectedIndex;
                  const idx = globalIndex;
                  
                  return (
                    <button
                      key={cmd.id}
                      onClick={cmd.action}
                      onMouseEnter={() => setSelectedIndex(idx)}
                      className={`w-full flex items-center gap-3 px-4 py-3 text-left transition-colors ${
                        isSelected 
                          ? 'bg-accent/10 border-l-2 border-accent' 
                          : 'hover:bg-white/[0.03] border-l-2 border-transparent'
                      }`}
                    >
                      <div className="flex-shrink-0 w-8 h-8 rounded-lg bg-white/[0.05] flex items-center justify-center">
                        {cmd.icon}
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="text-sm font-medium text-white truncate">
                          {cmd.title}
                        </div>
                        {cmd.subtitle && (
                          <div className="text-xs text-white/40 truncate">
                            {cmd.subtitle}
                          </div>
                        )}
                      </div>
                      {cmd.shortcut && (
                        <div className="flex items-center gap-1 px-2 py-1 bg-white/[0.05] rounded text-xs text-white/40">
                          {cmd.shortcut}
                        </div>
                      )}
                      <ChevronRight size={14} className="text-white/20" />
                    </button>
                  );
                })}
              </div>
            ))
          ) : (
            <div className="flex flex-col items-center justify-center py-12 text-white/30">
              <Search size={32} className="mb-3 opacity-50" />
              <p className="text-sm">No results found</p>
              <p className="text-xs mt-1">Try a different search term</p>
            </div>
          )}
        </div>

        {/* Footer hints */}
        <div className="flex items-center justify-between px-4 py-3 border-t border-white/[0.06] bg-white/[0.02]">
          <div className="flex items-center gap-4 text-xs text-white/40">
            <span className="flex items-center gap-1">
              <Zap size={12} />
              Quick actions
            </span>
            <span className="flex items-center gap-1">
              <Hash size={12} />
              Search by tag
            </span>
          </div>
          <div className="flex items-center gap-2 text-xs text-white/40">
            <span className="flex items-center gap-1">
              <span className="px-1.5 py-0.5 bg-white/[0.05] rounded">↑↓</span>
              Navigate
            </span>
            <span className="flex items-center gap-1">
              <span className="px-1.5 py-0.5 bg-white/[0.05] rounded">↵</span>
              Select
            </span>
          </div>
        </div>
      </div>
    </div>
  );
};
