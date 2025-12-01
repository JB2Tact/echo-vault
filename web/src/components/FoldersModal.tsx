import React, { useState, useMemo } from 'react';
import { Folder, Search, Sparkles, RefreshCw } from 'lucide-react';
import { Modal } from './Modal';
import { NoteCardWithAudio } from './NoteCard';
import type { Note } from '../types';
import { ACADEMIC_CATEGORIES, getCategoryInfo, type CategoryName } from '../utils/topicDetection';
import { categorizeExistingNotes, needsCategorization } from '../utils/migrationHelper';

interface FoldersModalProps {
  isOpen: boolean;
  onClose: () => void;
  notes: Note[];
  onNoteClick: (note: Note) => void;
  onStarClick: (note: Note) => void;
  onNotesUpdate?: (notes: Note[]) => void;
}

export const FoldersModal: React.FC<FoldersModalProps> = ({
  isOpen,
  onClose,
  notes,
  onNoteClick,
  onStarClick,
  onNotesUpdate,
}) => {
  const [selectedCategory, setSelectedCategory] = useState<CategoryName | 'all' | 'uncategorized'>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [isCategorizing, setIsCategorizing] = useState(false);

  // Check if categorization is needed
  const needsCategorizationCheck = needsCategorization(notes);

  // Handle categorization of existing notes
  const handleCategorizeNotes = async () => {
    if (!onNotesUpdate) return;
    
    setIsCategorizing(true);
    try {
      const categorizedNotes = await categorizeExistingNotes(notes);
      onNotesUpdate(categorizedNotes);
    } catch (error) {
      console.error('Failed to categorize notes:', error);
    } finally {
      setIsCategorizing(false);
    }
  };

  // Group notes by category
  const notesByCategory = useMemo(() => {
    const grouped: Record<CategoryName | 'uncategorized', Note[]> = {} as any;
    
    // Initialize all categories
    Object.keys(ACADEMIC_CATEGORIES).forEach(category => {
      grouped[category as CategoryName] = [];
    });
    grouped.uncategorized = [];

    // Group notes
    notes.forEach(note => {
      const category = note.category as CategoryName;
      if (category && ACADEMIC_CATEGORIES[category]) {
        grouped[category].push(note);
      } else {
        grouped.uncategorized.push(note);
      }
    });

    return grouped;
  }, [notes]);

  // Get category stats
  const categoryStats = useMemo(() => {
    const stats: Record<CategoryName | 'uncategorized', number> = {} as any;
    Object.entries(notesByCategory).forEach(([category, categoryNotes]) => {
      stats[category as CategoryName] = categoryNotes.length;
    });
    return stats;
  }, [notesByCategory]);

  // Filter notes based on selection and search
  const filteredNotes = useMemo(() => {
    let notesToShow: Note[] = [];
    
    if (selectedCategory === 'all') {
      notesToShow = notes;
    } else if (selectedCategory === 'uncategorized') {
      notesToShow = notesByCategory.uncategorized || [];
    } else {
      notesToShow = notesByCategory[selectedCategory as CategoryName] || [];
    }

    if (searchQuery.trim()) {
      const query = searchQuery.toLowerCase();
      notesToShow = notesToShow.filter(note =>
        note.title.toLowerCase().includes(query) ||
        note.transcription.toLowerCase().includes(query) ||
        note.summary.toLowerCase().includes(query)
      );
    }

    return notesToShow;
  }, [selectedCategory, searchQuery, notes, notesByCategory]);

  const totalNotes = notes.length;
  const categorizedNotes = totalNotes - (categoryStats.uncategorized || 0);

  return (
    <Modal isOpen={isOpen} onClose={onClose} size="full" title="Study Categories">
      <div className="h-full flex flex-col">
        {/* Header */}
        <div className="flex items-center justify-between p-6 border-b border-white/[0.06]">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-accent/20 to-glow-purple/20 border border-white/[0.08] flex items-center justify-center">
              <Folder size={20} className="text-accent" />
            </div>
            <div>
              <h2 className="text-xl font-semibold text-white">Study Categories</h2>
              <p className="text-sm text-white/40">
                {totalNotes} notes • {categorizedNotes} categorized • {Object.keys(categoryStats).filter(k => categoryStats[k as CategoryName] > 0).length - 1} categories
              </p>
            </div>
          </div>

          {/* Categorization Button */}
          {needsCategorizationCheck && (
            <button
              onClick={handleCategorizeNotes}
              disabled={isCategorizing}
              className="flex items-center gap-2 px-4 py-2 rounded-xl bg-accent/10 hover:bg-accent/20 border border-accent/20 hover:border-accent/30 transition-all duration-200 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {isCategorizing ? (
                <RefreshCw size={16} className="text-accent animate-spin" />
              ) : (
                <Sparkles size={16} className="text-accent" />
              )}
              <span className="text-sm font-medium text-accent">
                {isCategorizing ? 'Categorizing...' : 'Auto-Categorize'}
              </span>
            </button>
          )}
        </div>

        <div className="flex-1 flex overflow-hidden">
          {/* Sidebar - Categories */}
          <div className="w-80 border-r border-white/[0.06] flex flex-col">
            {/* Search */}
            <div className="p-4 border-b border-white/[0.06]">
              <div className="relative">
                <Search size={16} className="absolute left-3 top-1/2 transform -translate-y-1/2 text-white/40" />
                <input
                  type="text"
                  placeholder="Search in category..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full pl-10 pr-4 py-2.5 bg-white/[0.03] border border-white/[0.06] rounded-xl text-white placeholder-white/40 focus:outline-none focus:ring-2 focus:ring-accent/50 focus:border-accent/50"
                />
              </div>
            </div>

            {/* Categories List */}
            <div className="flex-1 overflow-y-auto p-4 space-y-2">
              {/* All Notes */}
              <button
                onClick={() => setSelectedCategory('all')}
                className={`w-full flex items-center gap-3 p-3 rounded-xl transition-all duration-200 ${
                  selectedCategory === 'all'
                    ? 'bg-accent/10 border border-accent/20'
                    : 'bg-white/[0.02] border border-white/[0.06] hover:bg-white/[0.04] hover:border-white/[0.1]'
                }`}
              >
                <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-white/10 to-white/5 flex items-center justify-center">
                  <span className="text-sm">📚</span>
                </div>
                <div className="flex-1 text-left">
                  <div className="font-medium text-white">All Notes</div>
                  <div className="text-xs text-white/40">{totalNotes} notes</div>
                </div>
                <div className="text-xs font-medium text-white/60">{totalNotes}</div>
              </button>

              {/* Academic Categories */}
              {Object.entries(ACADEMIC_CATEGORIES).map(([category, config]) => {
                const count = categoryStats[category as CategoryName] || 0;
                if (count === 0) return null;

                return (
                  <button
                    key={category}
                    onClick={() => setSelectedCategory(category as CategoryName)}
                    className={`w-full flex items-center gap-3 p-3 rounded-xl transition-all duration-200 ${
                      selectedCategory === category
                        ? 'bg-accent/10 border border-accent/20'
                        : 'bg-white/[0.02] border border-white/[0.06] hover:bg-white/[0.04] hover:border-white/[0.1]'
                    }`}
                  >
                    <div className={`w-8 h-8 rounded-lg bg-gradient-to-br ${config.color} flex items-center justify-center`}>
                      <span className="text-sm">{config.icon}</span>
                    </div>
                    <div className="flex-1 text-left">
                      <div className="font-medium text-white">{category}</div>
                      <div className="text-xs text-white/40">{count} notes</div>
                    </div>
                    <div className="text-xs font-medium text-white/60">{count}</div>
                  </button>
                );
              })}

              {/* Uncategorized */}
              {(categoryStats.uncategorized || 0) > 0 && (
                <button
                  onClick={() => setSelectedCategory('uncategorized')}
                  className={`w-full flex items-center gap-3 p-3 rounded-xl transition-all duration-200 ${
                    selectedCategory === 'uncategorized'
                      ? 'bg-accent/10 border border-accent/20'
                      : 'bg-white/[0.02] border border-white/[0.06] hover:bg-white/[0.04] hover:border-white/[0.1]'
                  }`}
                >
                  <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-gray-500/20 to-gray-600/20 flex items-center justify-center">
                    <span className="text-sm">❓</span>
                  </div>
                  <div className="flex-1 text-left">
                    <div className="font-medium text-white">Uncategorized</div>
                    <div className="text-xs text-white/40">{categoryStats.uncategorized} notes</div>
                  </div>
                  <div className="text-xs font-medium text-white/60">{categoryStats.uncategorized}</div>
                </button>
              )}
            </div>
          </div>

          {/* Main Content - Notes Grid */}
          <div className="flex-1 flex flex-col">
            {/* Content Header */}
            <div className="p-6 border-b border-white/[0.06]">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="text-lg font-semibold text-white">
                    {selectedCategory === 'all' 
                      ? 'All Notes' 
                      : selectedCategory === 'uncategorized'
                      ? 'Uncategorized Notes'
                      : selectedCategory
                    }
                  </h3>
                  <p className="text-sm text-white/40 mt-1">
                    {filteredNotes.length} {filteredNotes.length === 1 ? 'note' : 'notes'}
                    {searchQuery && ` matching "${searchQuery}"`}
                  </p>
                </div>
                
                {selectedCategory !== 'all' && selectedCategory !== 'uncategorized' && (
                  <div className="flex items-center gap-2">
                    <div className={`w-10 h-10 rounded-xl bg-gradient-to-br ${getCategoryInfo(selectedCategory as CategoryName).color} flex items-center justify-center`}>
                      <span className="text-lg">{getCategoryInfo(selectedCategory as CategoryName).icon}</span>
                    </div>
                  </div>
                )}
              </div>
            </div>

            {/* Notes Grid */}
            <div className="flex-1 overflow-y-auto p-6">
              {filteredNotes.length > 0 ? (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
                  {filteredNotes.map((note, index) => (
                    <div 
                      key={note.id}
                      className="animate-fade-in-up"
                      style={{ animationDelay: `${index * 50}ms` }}
                    >
                      <NoteCardWithAudio
                        note={note}
                        onClick={() => onNoteClick(note)}
                        onStarClick={() => onStarClick(note)}
                        showCategory={selectedCategory === 'all'}
                      />
                    </div>
                  ))}
                </div>
              ) : (
                <div className="flex flex-col items-center justify-center h-full text-center py-16">
                  <div className="w-16 h-16 rounded-2xl bg-white/[0.03] flex items-center justify-center mx-auto mb-4">
                    {searchQuery ? (
                      <Search size={24} className="text-white/40" />
                    ) : (
                      <Folder size={24} className="text-white/40" />
                    )}
                  </div>
                  <h3 className="text-lg font-medium text-white mb-2">
                    {searchQuery ? 'No matching notes' : 'No notes in this category'}
                  </h3>
                  <p className="text-white/40 max-w-md">
                    {searchQuery 
                      ? `No notes found matching "${searchQuery}" in this category.`
                      : selectedCategory === 'uncategorized'
                      ? 'All your notes have been automatically categorized!'
                      : 'Record some notes and they\'ll be automatically categorized here.'
                    }
                  </p>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </Modal>
  );
};
