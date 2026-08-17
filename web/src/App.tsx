import React, { useState, useCallback, useMemo, useEffect } from 'react';
import { Mic } from 'lucide-react';
import { Analytics } from '@vercel/analytics/react';
import { useNotes } from './hooks/useNotes';
import { advancedSearchNotes, initializeSearch, type SearchFilters } from './utils/search';
import { Header } from './components/Header';
import { NoteCarousel } from './components/NoteCarousel';
import { CategoryCarousel } from './components/CategoryCarousel';
import { NoteCardGrid } from './components/NoteCard';
import { FloatingRecordButton } from './components/RecordButton';
import { RecordingModal } from './components/RecordingModal';
import { NoteDetail } from './components/NoteDetail';
import { Modal } from './components/Modal';
import { SettingsModal } from './components/SettingsModal';
import { FoldersModal } from './components/FoldersModal';
import { CommandPalette } from './components/CommandPalette';
import { StudySessionPlayer } from './components/StudySessionPlayer';
import { KnowledgeGraph } from './components/KnowledgeGraph';
import { RevisionReminders } from './components/RevisionReminders';
import { createStudySession } from './utils/studyFeatures';
import type { Note, StudySession } from './types';
import type { CategoryName } from './utils/topicDetection';

function App() {
  const {
    notes,
    isLoading,
    error,
    saveNote,
    updateNote,
    bulkUpdateNotes,
    deleteNote,
    toggleStar,
    starredNotes,
    recentNotes,
    longNotes,
    categoriesWithNotes,
  } = useNotes();

  const [searchQuery, setSearchQuery] = useState('');
  const [isRecordingModalOpen, setIsRecordingModalOpen] = useState(false);
  const [selectedNote, setSelectedNote] = useState<Note | null>(null);
  const [initialSeekTime, setInitialSeekTime] = useState<number | null>(null);
  const [showOnboarding, setShowOnboarding] = useState(() => {
    return !localStorage.getItem('echovault_onboarding_seen');
  });
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  const [isFoldersOpen, setIsFoldersOpen] = useState(false);
  const [isCommandPaletteOpen, setIsCommandPaletteOpen] = useState(false);
  const [isKnowledgeGraphOpen, setIsKnowledgeGraphOpen] = useState(false);
  const [activeStudySession, setActiveStudySession] = useState<StudySession | null>(null);
  const [isStudySessionOpen, setIsStudySessionOpen] = useState(false);

  // Initialize search when notes change
  React.useEffect(() => {
    initializeSearch(notes);
  }, [notes]);

  // Advanced search filters
  const [searchFilters, setSearchFilters] = useState<SearchFilters>({});

  // Search results (advanced)
  const searchResults = useMemo(() => {
    if (!searchQuery.trim()) return null;
    return advancedSearchNotes(searchQuery, searchFilters);
  }, [searchQuery, searchFilters]);

  const displayNotes = searchResults
    ? searchResults.map((r) => r.note)
    : notes;

  const handleNoteClick = useCallback((note: Note) => {
    setSelectedNote(note);
    setInitialSeekTime(null);
  }, []);

  const handleStarClick = useCallback(async (note: Note) => {
    await toggleStar(note.id);
  }, [toggleStar]);

  const handleSaveNote = useCallback(async (note: Note) => {
    await saveNote(note);
  }, [saveNote]);

  const handleUpdateNote = useCallback(async (updates: Partial<Note>) => {
    if (!selectedNote) {
      console.warn('handleUpdateNote called but no selectedNote');
      return;
    }
    
    const noteId = selectedNote.id;
    console.log('handleUpdateNote called for note:', noteId, 'with updates:', Object.keys(updates));
    
    try {
      // Update in storage and state first
      await updateNote(noteId, updates);
      
      // Then update local selectedNote state directly
      // Don't rely on notes array which may not be updated yet
      setSelectedNote((prev) => {
        if (!prev) return null;
        return { 
          ...prev, 
          ...updates,
          updatedAt: new Date().toISOString()
        };
      });
      
      console.log('Note update successful');
    } catch (error) {
      console.error('Failed to update note:', error);
      // Don't close the modal on error, just show the error
      throw error;
    }
  }, [selectedNote, updateNote]);

  const handleDeleteNote = useCallback(async () => {
    if (selectedNote) {
      await deleteNote(selectedNote.id);
      setSelectedNote(null);
    }
  }, [selectedNote, deleteNote]);

  const handleCloseOnboarding = useCallback(() => {
    localStorage.setItem('echovault_onboarding_seen', 'true');
    setShowOnboarding(false);
  }, []);

  // Start study session
  const handleStartStudySession = useCallback((sessionNotes: Note[], name?: string) => {
    const session = createStudySession(
      name || `Study Session - ${new Date().toLocaleDateString()}`,
      sessionNotes,
      sessionNotes[0]?.category
    );
    setActiveStudySession(session);
    setIsStudySessionOpen(true);
  }, []);

  // Handle category click from command palette
  const handleCategoryClick = useCallback((_: CategoryName) => {
    setIsFoldersOpen(true);
    // The FoldersModal will handle the category selection
  }, []);

  // Keyboard shortcuts
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      // Cmd/Ctrl + K for command palette
      if ((e.metaKey || e.ctrlKey) && e.key === 'k') {
        e.preventDefault();
        setIsCommandPaletteOpen(prev => !prev);
      }
      // Cmd/Ctrl + R for record (only if not in input)
      if ((e.metaKey || e.ctrlKey) && e.key === 'r' && !['INPUT', 'TEXTAREA'].includes((e.target as HTMLElement).tagName)) {
        e.preventDefault();
        setIsRecordingModalOpen(true);
      }
      // Cmd/Ctrl + B for browse categories
      if ((e.metaKey || e.ctrlKey) && e.key === 'b') {
        e.preventDefault();
        setIsFoldersOpen(true);
      }
      // Cmd/Ctrl + G for knowledge graph
      if ((e.metaKey || e.ctrlKey) && e.key === 'g') {
        e.preventDefault();
        setIsKnowledgeGraphOpen(true);
      }
    };

    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, []);

  // Loading state
  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="flex flex-col items-center">
          <div className="relative">
            <div className="absolute inset-0 bg-accent/20 blur-2xl rounded-full animate-pulse" />
            <div className="relative w-14 h-14 border-2 border-accent border-t-transparent rounded-full spinner" />
          </div>
          <p className="mt-6 text-white/40 text-sm font-medium">Loading your notes...</p>
        </div>
      </div>
    );
  }

  // Error state
  if (error) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center p-8 rounded-2xl bg-white/[0.02] border border-white/[0.06] max-w-md">
          <div className="w-12 h-12 rounded-xl bg-red-500/10 flex items-center justify-center mx-auto mb-4">
            <span className="text-2xl">⚠️</span>
          </div>
          <p className="text-red-400 mb-6">{error}</p>
          <button
            onClick={() => window.location.reload()}
            className="px-6 py-2.5 bg-accent hover:bg-accent-hover rounded-xl font-medium transition-colors"
          >
            Retry
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen">
      {/* Header */}
      <Header
        searchQuery={searchQuery}
        onSearchChange={setSearchQuery}
        onFoldersClick={() => setIsFoldersOpen(true)}
        onSettingsClick={() => setIsSettingsOpen(true)}
      />

      {/* Main content */}
      <main className="pb-24">
        {/* Search results or carousels */}
        {searchQuery ? (
          <section className="px-4 md:px-8 max-w-7xl mx-auto">
            <div className="flex items-center gap-3 mb-4">
              <div className="w-8 h-8 rounded-lg bg-accent/10 flex items-center justify-center">
                <span className="text-sm">🔍</span>
              </div>
              <div>
                <h2 className="text-base md:text-lg font-semibold text-white">
                  Search Results
                </h2>
                <p className="text-xs text-white/40">
                  {displayNotes.length} {displayNotes.length === 1 ? 'note' : 'notes'} found
                </p>
              </div>
            </div>

            {/* Advanced search filters */}
            <div className="mb-6 grid grid-cols-1 md:grid-cols-4 gap-3 text-xs">
              {/* Category filter */}
              <div className="flex flex-col gap-1">
                <span className="text-white/40">Category</span>
                <select
                  value={searchFilters.category ?? ''}
                  onChange={(e) =>
                    setSearchFilters((prev) => ({
                      ...prev,
                      category: e.target.value || undefined,
                    }))
                  }
                  className="px-2.5 py-1.5 rounded-lg bg-white/[0.03] border border-white/[0.08] text-white text-xs focus:outline-none focus:ring-1 focus:ring-accent/60"
                >
                  <option value="">All</option>
                  {categoriesWithNotes.map((c) => (
                    <option key={c.name} value={c.name}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </div>

              {/* Date range filter */}
              <div className="flex flex-col gap-1">
                <span className="text-white/40">From</span>
                <input
                  type="date"
                  value={searchFilters.fromDate ? searchFilters.fromDate.slice(0, 10) : ''}
                  onChange={(e) =>
                    setSearchFilters((prev) => ({
                      ...prev,
                      fromDate: e.target.value ? new Date(e.target.value).toISOString() : undefined,
                    }))
                  }
                  className="px-2.5 py-1.5 rounded-lg bg-white/[0.03] border border-white/[0.08] text-white/80 text-xs focus:outline-none focus:ring-1 focus:ring-accent/60"
                />
              </div>

              <div className="flex flex-col gap-1">
                <span className="text-white/40">To</span>
                <input
                  type="date"
                  value={searchFilters.toDate ? searchFilters.toDate.slice(0, 10) : ''}
                  onChange={(e) =>
                    setSearchFilters((prev) => ({
                      ...prev,
                      toDate: e.target.value ? new Date(e.target.value).toISOString() : undefined,
                    }))
                  }
                  className="px-2.5 py-1.5 rounded-lg bg-white/[0.03] border border-white/[0.08] text-white/80 text-xs focus:outline-none focus:ring-1 focus:ring-accent/60"
                />
              </div>

              {/* Speaker + homework filter */}
              <div className="flex flex-col gap-1">
                <span className="text-white/40">Speaker & Homework</span>
                <div className="flex items-center gap-2 mb-1">
                  <input
                    type="text"
                    placeholder="Speaker (e.g. A, prof)"
                    value={searchFilters.speaker ?? ''}
                    onChange={(e) =>
                      setSearchFilters((prev) => ({
                        ...prev,
                        speaker: e.target.value || undefined,
                      }))
                    }
                    className="flex-1 px-2.5 py-1.5 rounded-lg bg-white/[0.03] border border-white/[0.08] text-white text-xs placeholder-white/30 focus:outline-none focus:ring-1 focus:ring-accent/60"
                  />
                </div>
                <label className="inline-flex items-center gap-1.5 text-white/50 cursor-pointer select-none">
                  <input
                    type="checkbox"
                    checked={!!searchFilters.homeworkOnly}
                    onChange={(e) =>
                      setSearchFilters((prev) => ({
                        ...prev,
                        homeworkOnly: e.target.checked || undefined,
                      }))
                    }
                    className="w-3.5 h-3.5 rounded border-white/[0.4] bg-transparent"
                  />
                  <span>Homework only</span>
                </label>
              </div>
            </div>

            {/* Search hits list (timestamped) */}
            {searchResults && searchResults.length > 0 && (
              <div className="mb-6 space-y-3">
                {searchResults.slice(0, 10).map((result) => (
                  <div
                    key={result.note.id}
                    className="p-3 rounded-xl bg-white/[0.02] border border-white/[0.06]"
                  >
                    <div className="flex items-center justify-between mb-1">
                      <button
                        onClick={() => handleNoteClick(result.note)}
                        className="text-sm font-medium text-white hover:text-accent transition-colors text-left"
                      >
                        {result.note.title}
                      </button>
                      <span className="text-[11px] text-white/40">
                        {result.hits.length} match{result.hits.length === 1 ? '' : 'es'}
                      </span>
                    </div>
                    <div className="flex flex-wrap gap-2">
                      {result.hits.slice(0, 3).map((hit, idx) => (
                        <button
                          key={`${result.note.id}-${idx}-${hit.time}`}
                          onClick={() => {
                            setSelectedNote(result.note);
                            setInitialSeekTime(hit.time);
                          }}
                          className="px-2.5 py-1.5 rounded-lg bg-white/[0.03] hover:bg-white/[0.08] border border-white/[0.06] hover:border-accent/40 text-[11px] text-white/70 text-left transition-colors max-w-full"
                          title="Jump to this moment in the note"
                        >
                          <span className="mr-2 text-accent text-[10px] font-mono">
                            {Math.floor(hit.time / 60).toString().padStart(2, '0')}
                            :
                            {(Math.floor(hit.time % 60)).toString().padStart(2, '0')}
                          </span>
                          <span className="line-clamp-1 align-middle">
                            {hit.snippet}
                          </span>
                        </button>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            )}
            {displayNotes.length > 0 ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
                {displayNotes.map((note, index) => (
                  <div 
                    key={note.id}
                    className="animate-fade-in-up"
                    style={{ animationDelay: `${index * 50}ms` }}
                  >
                    <NoteCardGrid
                      note={note}
                      onClick={() => handleNoteClick(note)}
                      onStarClick={() => handleStarClick(note)}
                    />
                  </div>
                ))}
              </div>
            ) : (
              <div className="text-center py-16">
                <div className="w-16 h-16 rounded-2xl bg-white/[0.03] flex items-center justify-center mx-auto mb-4">
                  <span className="text-2xl">🔍</span>
                </div>
                <p className="text-white/40">No notes found matching "{searchQuery}"</p>
              </div>
            )}
          </section>
        ) : (
          <>
            {/* Empty state */}
            {notes.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-24 px-4">
                <div className="relative mb-8">
                  <div className="absolute inset-0 bg-accent/20 blur-3xl rounded-full" />
                  <div className="relative w-24 h-24 rounded-3xl bg-gradient-to-br from-accent/20 to-glow-purple/20 border border-white/[0.08] flex items-center justify-center">
                    <Mic size={40} className="text-accent" />
                  </div>
                </div>
                <h2 className="text-2xl md:text-3xl font-semibold text-white mb-3 tracking-tight">Welcome to EchoVault</h2>
                <p className="text-white/40 text-center max-w-md mb-8 leading-relaxed">
                  Record voice notes with instant transcriptions and AI-powered summaries.
                  Your notes are stored locally and stay private.
                </p>
                <button
                  onClick={() => setIsRecordingModalOpen(true)}
                  className="px-8 py-3.5 bg-gradient-to-r from-accent to-glow-purple hover:shadow-glow rounded-xl font-semibold transition-all duration-300 hover:scale-105"
                >
                  Record Your First Note
                </button>
              </div>
            ) : (
              <div className="pt-6">
                {/* Revision Reminders */}
                <RevisionReminders
                  notes={notes}
                  onNoteClick={handleNoteClick}
                  onStartSession={handleStartStudySession}
                />

                {/* Carousels */}
                <NoteCarousel
                  title="Starred"
                  notes={starredNotes}
                  onNoteClick={handleNoteClick}
                  onStarClick={handleStarClick}
                  icon="star"
                />

                <NoteCarousel
                  title="Recent Notes"
                  notes={recentNotes}
                  onNoteClick={handleNoteClick}
                  onStarClick={handleStarClick}
                  icon="clock"
                />

                <NoteCarousel
                  title="Long Recordings"
                  notes={longNotes}
                  onNoteClick={handleNoteClick}
                  onStarClick={handleStarClick}
                  icon="mic"
                />

                {/* Category Carousels - Netflix Style */}
                {categoriesWithNotes.length > 0 && (
                  <div className="mt-8">
                    <div className="px-4 md:px-8 max-w-7xl mx-auto mb-6">
                      <div className="flex items-center gap-3">
                        <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-accent/20 to-glow-purple/20 flex items-center justify-center">
                          <span className="text-sm">📂</span>
                        </div>
                        <div>
                          <h2 className="text-base md:text-lg font-semibold text-white tracking-tight">Browse by Category</h2>
                          <p className="text-xs text-white/40">{categoriesWithNotes.length} categories with notes</p>
                        </div>
                      </div>
                    </div>
                    {categoriesWithNotes.map((category) => (
                      <CategoryCarousel
                        key={category.name}
                        category={category.name}
                        notes={category.notes}
                        onNoteClick={handleNoteClick}
                        onStarClick={handleStarClick}
                      />
                    ))}
                  </div>
                )}

                {/* All Notes Grid */}
                <section className="px-4 md:px-8 mt-10 max-w-7xl mx-auto">
                  <div className="flex items-center gap-3 mb-6">
                    <div className="w-8 h-8 rounded-lg bg-accent/10 flex items-center justify-center">
                      <span className="text-sm">📚</span>
                    </div>
                    <div>
                      <h2 className="text-base md:text-lg font-semibold text-white tracking-tight">All Notes</h2>
                      <p className="text-xs text-white/40">{notes.length} total</p>
                    </div>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
                    {notes.map((note, index) => (
                      <div 
                        key={note.id}
                        className="animate-fade-in-up"
                        style={{ animationDelay: `${index * 30}ms` }}
                      >
                        <NoteCardGrid
                          note={note}
                          onClick={() => handleNoteClick(note)}
                          onStarClick={() => handleStarClick(note)}
                        />
                      </div>
                    ))}
                  </div>
                </section>
              </div>
            )}
          </>
        )}
      </main>

      {/* Floating Record Button */}
      <FloatingRecordButton onClick={() => setIsRecordingModalOpen(true)} />

      {/* Recording Modal */}
      <RecordingModal
        isOpen={isRecordingModalOpen}
        onClose={() => setIsRecordingModalOpen(false)}
        onSave={handleSaveNote}
      />

      {/* Note Detail Modal */}
      <Modal
        isOpen={!!selectedNote}
        onClose={() => {
          setSelectedNote(null);
          setInitialSeekTime(null);
        }}
        size="xl"
      >
        {selectedNote && (
          <NoteDetail
            note={selectedNote}
            initialTime={initialSeekTime ?? undefined}
            onUpdate={handleUpdateNote}
            onDelete={handleDeleteNote}
            onClose={() => setSelectedNote(null)}
          />
        )}
      </Modal>

      {/* Settings Modal */}
      <SettingsModal
        isOpen={isSettingsOpen}
        onClose={() => setIsSettingsOpen(false)}
      />

      {/* Folders Modal */}
      <FoldersModal
        isOpen={isFoldersOpen}
        onClose={() => setIsFoldersOpen(false)}
        notes={notes}
        onNoteClick={handleNoteClick}
        onStarClick={handleStarClick}
        onNotesUpdate={bulkUpdateNotes}
      />

      {/* Onboarding Modal */}
      {showOnboarding && (
        <Modal
          isOpen={showOnboarding}
          onClose={handleCloseOnboarding}
          title="Welcome to EchoVault"
          size="md"
        >
          <div className="p-6 space-y-6">
            <div className="space-y-5">
              <div className="flex items-start gap-4 p-4 rounded-xl bg-white/[0.02] border border-white/[0.06]">
                <div className="w-10 h-10 bg-accent/10 rounded-xl flex items-center justify-center flex-shrink-0">
                  <span className="text-lg">🎙️</span>
                </div>
                <div>
                  <h3 className="font-semibold text-white mb-1">Record Voice Notes</h3>
                  <p className="text-sm text-white/40 leading-relaxed">
                    Click the record button to capture your thoughts. 
                    Real-time transcription works in Chrome and Edge.
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-4 p-4 rounded-xl bg-white/[0.02] border border-white/[0.06]">
                <div className="w-10 h-10 bg-glow-purple/10 rounded-xl flex items-center justify-center flex-shrink-0">
                  <span className="text-lg">✨</span>
                </div>
                <div>
                  <h3 className="font-semibold text-white mb-1">AI-Powered Summaries</h3>
                  <p className="text-sm text-white/40 leading-relaxed">
                    Get intelligent summaries of your recordings.
                    Add API keys in settings for enhanced features.
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-4 p-4 rounded-xl bg-white/[0.02] border border-white/[0.06]">
                <div className="w-10 h-10 bg-glow-blue/10 rounded-xl flex items-center justify-center flex-shrink-0">
                  <span className="text-lg">🔒</span>
                </div>
                <div>
                  <h3 className="font-semibold text-white mb-1">Private & Local</h3>
                  <p className="text-sm text-white/40 leading-relaxed">
                    All notes are stored locally in your browser. 
                    No account needed, your data stays private.
                  </p>
                </div>
              </div>
            </div>

            <button
              onClick={handleCloseOnboarding}
              className="w-full py-3.5 bg-gradient-to-r from-accent to-glow-purple hover:shadow-glow rounded-xl font-semibold transition-all duration-300"
            >
              Get Started
            </button>
          </div>
        </Modal>
      )}

      {/* Command Palette */}
      <CommandPalette
        isOpen={isCommandPaletteOpen}
        onClose={() => setIsCommandPaletteOpen(false)}
        notes={notes}
        onNoteClick={handleNoteClick}
        onRecordClick={() => setIsRecordingModalOpen(true)}
        onFoldersClick={() => setIsFoldersOpen(true)}
        onSettingsClick={() => setIsSettingsOpen(true)}
        onCategoryClick={handleCategoryClick}
        onStudySessionStart={handleStartStudySession}
      />

      {/* Study Session Player */}
      <StudySessionPlayer
        isOpen={isStudySessionOpen}
        onClose={() => {
          setIsStudySessionOpen(false);
          setActiveStudySession(null);
        }}
        session={activeStudySession}
        notes={notes}
        onNoteUpdate={updateNote}
      />

      {/* Knowledge Graph */}
      <KnowledgeGraph
        isOpen={isKnowledgeGraphOpen}
        onClose={() => setIsKnowledgeGraphOpen(false)}
        notes={notes}
        onNoteClick={handleNoteClick}
      />

      {/* Vercel Analytics */}
      <Analytics />
    </div>
  );
}

export default App;
