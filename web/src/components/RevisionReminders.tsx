import React, { useMemo } from 'react';
import { Bell, Clock, BookOpen, ChevronRight, Zap, Brain, CheckCircle } from 'lucide-react';
import type { Note } from '../types';
import { getNotesDueForReview, getReviewStats } from '../utils/studyFeatures';
import { formatRelativeTime } from '../utils/formatting';

interface RevisionRemindersProps {
  notes: Note[];
  onNoteClick: (note: Note) => void;
  onStartSession?: (notes: Note[]) => void;
  className?: string;
}

export const RevisionReminders: React.FC<RevisionRemindersProps> = ({
  notes,
  onNoteClick,
  onStartSession,
  className = '',
}) => {
  // Get notes due for review using spaced repetition
  const dueNotes = useMemo(() => {
    return getNotesDueForReview(notes).slice(0, 5);
  }, [notes]);

  // Get notes that haven't been studied recently (>7 days)
  const staleNotes = useMemo(() => {
    const sevenDaysAgo = new Date();
    sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);
    
    return notes
      .filter(n => {
        if (!n.lastStudiedAt) return true; // Never studied
        return new Date(n.lastStudiedAt) < sevenDaysAgo;
      })
      .sort((a, b) => {
        // Sort by last studied (oldest first), then by creation date
        if (!a.lastStudiedAt && !b.lastStudiedAt) {
          return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
        }
        if (!a.lastStudiedAt) return -1;
        if (!b.lastStudiedAt) return 1;
        return new Date(a.lastStudiedAt).getTime() - new Date(b.lastStudiedAt).getTime();
      })
      .slice(0, 5);
  }, [notes]);

  // Combine and deduplicate
  const reminderNotes = useMemo(() => {
    const seen = new Set<string>();
    const combined: Note[] = [];
    
    [...dueNotes, ...staleNotes].forEach(note => {
      if (!seen.has(note.id)) {
        seen.add(note.id);
        combined.push(note);
      }
    });
    
    return combined.slice(0, 5);
  }, [dueNotes, staleNotes]);

  // Don't show anything if user has no notes
  if (notes.length === 0) {
    return null;
  }

  // Show "all caught up" message when no reviews needed but user has notes
  if (reminderNotes.length === 0) {
    return (
      <section className={`mb-8 ${className}`}>
        <div className="px-4 md:px-8 max-w-7xl mx-auto">
          <div className="flex items-center gap-4 p-4 bg-gradient-to-r from-green-500/5 to-emerald-500/5 border border-green-500/10 rounded-xl">
            <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-green-500/20 to-emerald-500/20 border border-green-500/20 flex items-center justify-center">
              <CheckCircle size={24} className="text-green-400" />
            </div>
            <div>
              <h3 className="text-base font-semibold text-white">All Caught Up!</h3>
              <p className="text-sm text-white/40">
                No notes to review right now. Keep up the great work!
              </p>
            </div>
          </div>
        </div>
      </section>
    );
  }

  return (
    <section className={`mb-8 ${className}`}>
      {/* Header */}
      <div className="flex items-center justify-between mb-4 px-4 md:px-8 max-w-7xl mx-auto">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-amber-500/20 to-orange-500/20 border border-amber-500/20 flex items-center justify-center">
            <Bell size={18} className="text-amber-400" />
          </div>
          <div>
            <h2 className="text-base md:text-lg font-semibold text-white tracking-tight">
              Time to Review
            </h2>
            <p className="text-xs text-white/40">
              {reminderNotes.length} {reminderNotes.length === 1 ? 'note needs' : 'notes need'} your attention
            </p>
          </div>
        </div>

        {onStartSession && reminderNotes.length >= 1 && (
          <button
            onClick={() => onStartSession(reminderNotes)}
            className="flex items-center gap-2 px-4 py-2 bg-gradient-to-r from-amber-500/20 to-orange-500/20 hover:from-amber-500/30 hover:to-orange-500/30 border border-amber-500/20 rounded-xl text-sm font-medium text-amber-300 transition-all"
          >
            <Zap size={14} />
            {reminderNotes.length === 1 ? 'Review Now' : 'Quick Review'}
          </button>
        )}
      </div>

      {/* Cards */}
      <div className="px-4 md:px-8 max-w-7xl mx-auto">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5 gap-3">
          {reminderNotes.map((note, index) => {
            const reviewStats = getReviewStats(note.id);
            const isOverdue = reviewStats && new Date(reviewStats.nextReviewAt) < new Date();
            const neverStudied = !note.lastStudiedAt;
            
            return (
              <button
                key={note.id}
                onClick={() => onNoteClick(note)}
                className="group relative p-4 bg-white/[0.02] hover:bg-white/[0.05] border border-white/[0.06] hover:border-amber-500/30 rounded-xl text-left transition-all duration-200 animate-fade-in-up"
                style={{ animationDelay: `${index * 50}ms` }}
              >
                {/* Urgency indicator */}
                {(isOverdue || neverStudied) && (
                  <div className="absolute top-3 right-3">
                    <div className={`w-2 h-2 rounded-full ${isOverdue ? 'bg-red-400' : 'bg-amber-400'} animate-pulse`} />
                  </div>
                )}

                {/* Category badge */}
                {note.category && (
                  <span className="inline-block px-2 py-0.5 bg-white/[0.05] rounded text-[10px] text-white/40 mb-2">
                    {note.category}
                  </span>
                )}

                {/* Title */}
                <h3 className="text-sm font-medium text-white line-clamp-2 mb-2 pr-4">
                  {note.title}
                </h3>

                {/* Status */}
                <div className="flex items-center gap-2 text-xs text-white/40">
                  {neverStudied ? (
                    <>
                      <BookOpen size={12} />
                      <span>Never reviewed</span>
                    </>
                  ) : (
                    <>
                      <Clock size={12} />
                      <span>
                        {note.lastStudiedAt 
                          ? `Reviewed ${formatRelativeTime(note.lastStudiedAt)}`
                          : 'Review needed'
                        }
                      </span>
                    </>
                  )}
                </div>

                {/* Study streak/count */}
                {note.studyCount && note.studyCount > 0 && (
                  <div className="flex items-center gap-1 mt-2 text-xs text-purple-400">
                    <Brain size={12} />
                    <span>Studied {note.studyCount}x</span>
                  </div>
                )}

                {/* Hover arrow */}
                <div className="absolute bottom-4 right-4 opacity-0 group-hover:opacity-100 transition-opacity">
                  <ChevronRight size={14} className="text-amber-400" />
                </div>
              </button>
            );
          })}
        </div>
      </div>
    </section>
  );
};

/**
 * Compact inline reminder for header/sidebar
 */
export const CompactRevisionReminder: React.FC<{
  notes: Note[];
  onClick: () => void;
}> = ({ notes, onClick }) => {
  const dueCount = useMemo(() => {
    return getNotesDueForReview(notes).length;
  }, [notes]);

  if (dueCount === 0) return null;

  return (
    <button
      onClick={onClick}
      className="flex items-center gap-2 px-3 py-1.5 bg-amber-500/10 hover:bg-amber-500/20 border border-amber-500/20 rounded-lg transition-colors"
    >
      <Bell size={14} className="text-amber-400" />
      <span className="text-xs font-medium text-amber-300">
        {dueCount} to review
      </span>
    </button>
  );
};
