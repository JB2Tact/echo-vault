import React, { useState, useEffect, useCallback, useRef } from 'react';
import { 
  Play, Pause, SkipBack, SkipForward, ChevronRight, 
  BookOpen, Brain, Check, ListMusic, Clock, Star, 
  ThumbsUp, ThumbsDown
} from 'lucide-react';
import type { Note, StudySession } from '../types';
import { Modal } from './Modal';
import { Waveform } from './Waveform';
import { formatDuration } from '../utils/formatting';
import { 
  updateStudySession, 
  calculateNextReview, 
  saveReviewSchedule,
  getReviewStats 
} from '../utils/studyFeatures';

interface StudySessionPlayerProps {
  isOpen: boolean;
  onClose: () => void;
  session: StudySession | null;
  notes: Note[];
  onNoteUpdate?: (noteId: string, updates: Partial<Note>) => Promise<void>;
}

export const StudySessionPlayer: React.FC<StudySessionPlayerProps> = ({
  isOpen,
  onClose,
  session,
  notes,
  onNoteUpdate,
}) => {
  const [currentIndex, setCurrentIndex] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [showTranscript, setShowTranscript] = useState(true);
  const [autoAdvance, setAutoAdvance] = useState(true);
  const [reviewMode, setReviewMode] = useState(false);
  
  const audioRef = useRef<HTMLAudioElement | null>(null);

  // Get notes for this session
  const sessionNotes = session 
    ? session.noteIds.map(id => notes.find(n => n.id === id)).filter(Boolean) as Note[]
    : [];

  const currentNote = sessionNotes[currentIndex];
  const totalNotes = sessionNotes.length;
  const progress = totalNotes > 0 ? ((currentIndex + 1) / totalNotes) * 100 : 0;

  // Reset when session changes
  useEffect(() => {
    if (session) {
      setCurrentIndex(session.currentIndex || 0);
      setIsPlaying(false);
      setCurrentTime(0);
    }
  }, [session?.id]);

  // Setup audio element
  useEffect(() => {
    if (!currentNote?.audioUrl) return;

    const audio = new Audio(currentNote.audioUrl);
    audioRef.current = audio;

    audio.addEventListener('loadedmetadata', () => {
      setDuration(audio.duration);
    });

    audio.addEventListener('timeupdate', () => {
      setCurrentTime(audio.currentTime);
    });

    audio.addEventListener('ended', () => {
      setIsPlaying(false);
      if (autoAdvance && currentIndex < totalNotes - 1) {
        // Auto-advance after a short delay
        setTimeout(() => goToNext(), 1500);
      } else if (currentIndex === totalNotes - 1) {
        // Session complete
        if (session) {
          updateStudySession(session.id, { 
            completedAt: new Date().toISOString(),
            lastStudiedAt: new Date().toISOString(),
          });
        }
      }
    });

    return () => {
      audio.pause();
      audio.src = '';
    };
  }, [currentNote?.audioUrl, currentIndex, totalNotes, autoAdvance, session]);

  // Play/pause
  const togglePlay = useCallback(() => {
    if (!audioRef.current) return;
    
    if (isPlaying) {
      audioRef.current.pause();
    } else {
      audioRef.current.play();
    }
    setIsPlaying(!isPlaying);
  }, [isPlaying]);

  // Navigation
  const goToPrevious = useCallback(() => {
    if (currentIndex > 0) {
      audioRef.current?.pause();
      setCurrentIndex(currentIndex - 1);
      setIsPlaying(false);
      setCurrentTime(0);
      if (session) {
        updateStudySession(session.id, { currentIndex: currentIndex - 1 });
      }
    }
  }, [currentIndex, session]);

  const goToNext = useCallback(() => {
    if (currentIndex < totalNotes - 1) {
      audioRef.current?.pause();
      setCurrentIndex(currentIndex + 1);
      setIsPlaying(false);
      setCurrentTime(0);
      if (session) {
        updateStudySession(session.id, { currentIndex: currentIndex + 1 });
      }
    }
  }, [currentIndex, totalNotes, session]);

  // Seek
  const handleSeek = useCallback((progress: number) => {
    if (audioRef.current) {
      const newTime = progress * duration;
      audioRef.current.currentTime = newTime;
      setCurrentTime(newTime);
    }
  }, [duration]);

  // Spaced repetition rating
  const handleReviewRating = useCallback(async (quality: number) => {
    if (!currentNote) return;

    const currentSchedule = getReviewStats(currentNote.id);
    const newSchedule = calculateNextReview(quality, currentSchedule || undefined);
    newSchedule.noteId = currentNote.id;
    
    saveReviewSchedule(newSchedule);

    // Update note's study tracking
    if (onNoteUpdate) {
      await onNoteUpdate(currentNote.id, {
        lastStudiedAt: new Date().toISOString(),
        studyCount: (currentNote.studyCount || 0) + 1,
      });
    }

    // Move to next if there are more notes, otherwise close the session
    if (currentIndex < totalNotes - 1) {
      goToNext();
    } else {
      // Last note reviewed - mark session complete and close
      if (session) {
        updateStudySession(session.id, { 
          completedAt: new Date().toISOString(),
          lastStudiedAt: new Date().toISOString(),
        });
      }
      // Small delay for user feedback before closing
      setTimeout(() => {
        onClose();
      }, 500);
    }
  }, [currentNote, currentIndex, totalNotes, goToNext, onNoteUpdate, session, onClose]);

  // Skip to specific note
  const skipToNote = useCallback((index: number) => {
    audioRef.current?.pause();
    setCurrentIndex(index);
    setIsPlaying(false);
    setCurrentTime(0);
    if (session) {
      updateStudySession(session.id, { currentIndex: index });
    }
  }, [session]);

  if (!isOpen || !session || !currentNote) return null;

  return (
    <Modal isOpen={isOpen} onClose={onClose} size="full">
      <div className="h-full flex flex-col">
        {/* Header */}
        <div className="flex items-center px-6 py-4 border-b border-white/[0.06]">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-purple-500/20 to-pink-500/20 border border-purple-500/20 flex items-center justify-center">
              <Brain size={20} className="text-purple-400" />
            </div>
            <div>
              <h2 className="text-lg font-semibold text-white">{session.name}</h2>
              <p className="text-sm text-white/40">
                Note {currentIndex + 1} of {totalNotes} • {session.category || 'Mixed'}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3 ml-8">
            {/* Toggle buttons */}
            <button
              onClick={() => setReviewMode(!reviewMode)}
              className={`flex items-center gap-2 px-3 py-2 rounded-lg text-sm transition-colors ${
                reviewMode 
                  ? 'bg-purple-500/20 text-purple-400 border border-purple-500/30' 
                  : 'bg-white/[0.03] text-white/60 border border-white/[0.06]'
              }`}
            >
              <Star size={14} />
              Review Mode
            </button>
            <button
              onClick={() => setShowTranscript(!showTranscript)}
              className={`flex items-center gap-2 px-3 py-2 rounded-lg text-sm transition-colors ${
                showTranscript 
                  ? 'bg-accent/20 text-accent border border-accent/30' 
                  : 'bg-white/[0.03] text-white/60 border border-white/[0.06]'
              }`}
            >
              <BookOpen size={14} />
              Transcript
            </button>
          </div>
        </div>

        {/* Progress bar */}
        <div className="px-6 py-2">
          <div className="h-1 bg-white/[0.06] rounded-full overflow-hidden">
            <div 
              className="h-full bg-gradient-to-r from-purple-500 to-pink-500 transition-all duration-300"
              style={{ width: `${progress}%` }}
            />
          </div>
        </div>

        {/* Main content */}
        <div className="flex-1 flex overflow-hidden">
          {/* Playlist sidebar */}
          <div className="w-72 border-r border-white/[0.06] flex flex-col">
            <div className="p-4 border-b border-white/[0.06]">
              <div className="flex items-center gap-2 text-sm text-white/60">
                <ListMusic size={14} />
                <span>Playlist</span>
              </div>
            </div>
            <div className="flex-1 overflow-y-auto p-2">
              {sessionNotes.map((note, index) => (
                <button
                  key={note.id}
                  onClick={() => skipToNote(index)}
                  className={`w-full flex items-center gap-3 p-3 rounded-lg text-left transition-colors mb-1 ${
                    index === currentIndex
                      ? 'bg-accent/10 border border-accent/20'
                      : index < currentIndex
                      ? 'bg-white/[0.02] text-white/60'
                      : 'bg-white/[0.01] hover:bg-white/[0.03]'
                  }`}
                >
                  <div className={`w-6 h-6 rounded-full flex items-center justify-center text-xs font-medium ${
                    index === currentIndex
                      ? 'bg-accent text-white'
                      : index < currentIndex
                      ? 'bg-green-500/20 text-green-400'
                      : 'bg-white/[0.05] text-white/40'
                  }`}>
                    {index < currentIndex ? <Check size={12} /> : index + 1}
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className={`text-sm truncate ${index === currentIndex ? 'text-white font-medium' : 'text-white/70'}`}>
                      {note.title}
                    </p>
                    <p className="text-xs text-white/40">{formatDuration(note.duration)}</p>
                  </div>
                  {index === currentIndex && isPlaying && (
                    <div className="flex items-center gap-0.5">
                      <div className="w-0.5 h-3 bg-accent rounded-full animate-pulse" />
                      <div className="w-0.5 h-4 bg-accent rounded-full animate-pulse" style={{ animationDelay: '0.1s' }} />
                      <div className="w-0.5 h-2 bg-accent rounded-full animate-pulse" style={{ animationDelay: '0.2s' }} />
                    </div>
                  )}
                </button>
              ))}
            </div>
          </div>

          {/* Main player area */}
          <div className="flex-1 flex flex-col">
            {/* Current note info */}
            <div className="p-6 border-b border-white/[0.06]">
              <h3 className="text-xl font-semibold text-white mb-2">{currentNote.title}</h3>
              <div className="flex items-center gap-4 text-sm text-white/40">
                <span className="flex items-center gap-1">
                  <Clock size={14} />
                  {formatDuration(currentNote.duration)}
                </span>
                {currentNote.category && (
                  <span className="px-2 py-0.5 bg-white/[0.05] rounded-lg">
                    {currentNote.category}
                  </span>
                )}
                {currentNote.difficulty && (
                  <span className={`px-2 py-0.5 rounded-lg ${
                    currentNote.difficulty === 'advanced' 
                      ? 'bg-red-500/10 text-red-400'
                      : currentNote.difficulty === 'intermediate'
                      ? 'bg-yellow-500/10 text-yellow-400'
                      : 'bg-green-500/10 text-green-400'
                  }`}>
                    {currentNote.difficulty}
                  </span>
                )}
              </div>
            </div>

            {/* Waveform & controls */}
            <div className="p-6">
              <div className="bg-dark-600 rounded-xl p-6 mb-6">
                <Waveform
                  samples={currentNote.waveformData}
                  width={600}
                  height={80}
                  progress={duration > 0 ? currentTime / duration : 0}
                  onClick={handleSeek}
                  className="w-full"
                />
                <div className="flex justify-between mt-3 text-sm text-white/40 tabular-nums">
                  <span>{formatDuration(currentTime)}</span>
                  <span>{formatDuration(duration)}</span>
                </div>
              </div>

              {/* Playback controls */}
              <div className="flex items-center justify-center gap-4">
                <button
                  onClick={goToPrevious}
                  disabled={currentIndex === 0}
                  className="p-3 rounded-full bg-white/[0.05] hover:bg-white/[0.1] transition-colors disabled:opacity-30 disabled:cursor-not-allowed"
                >
                  <SkipBack size={20} />
                </button>
                <button
                  onClick={togglePlay}
                  className="p-4 rounded-full bg-gradient-to-r from-purple-500 to-pink-500 hover:shadow-glow transition-all"
                >
                  {isPlaying ? <Pause size={28} /> : <Play size={28} className="ml-1" />}
                </button>
                <button
                  onClick={goToNext}
                  disabled={currentIndex === totalNotes - 1}
                  className="p-3 rounded-full bg-white/[0.05] hover:bg-white/[0.1] transition-colors disabled:opacity-30 disabled:cursor-not-allowed"
                >
                  <SkipForward size={20} />
                </button>
              </div>

              {/* Auto-advance toggle */}
              <div className="flex items-center justify-center mt-4">
                <button
                  onClick={() => setAutoAdvance(!autoAdvance)}
                  className={`flex items-center gap-2 px-3 py-1.5 rounded-lg text-xs transition-colors ${
                    autoAdvance
                      ? 'bg-green-500/10 text-green-400 border border-green-500/20'
                      : 'bg-white/[0.03] text-white/40 border border-white/[0.06]'
                  }`}
                >
                  <ChevronRight size={12} />
                  Auto-advance
                </button>
              </div>
            </div>

            {/* Transcript or Review mode */}
            <div className="flex-1 overflow-y-auto px-6 pb-6">
              {reviewMode ? (
                <div className="bg-purple-500/5 border border-purple-500/10 rounded-xl p-6">
                  <h4 className="text-sm font-semibold text-purple-300 mb-4 flex items-center gap-2">
                    <Star size={16} />
                    How well did you understand this?
                  </h4>
                  <p className="text-white/60 text-sm mb-6">
                    Rate your understanding to schedule optimal review times using spaced repetition.
                  </p>
                  <div className="flex items-center justify-center gap-3">
                    <button
                      onClick={() => handleReviewRating(1)}
                      className="flex flex-col items-center gap-2 p-4 rounded-xl bg-red-500/10 hover:bg-red-500/20 border border-red-500/20 transition-colors"
                    >
                      <ThumbsDown size={24} className="text-red-400" />
                      <span className="text-xs text-red-400">Didn't get it</span>
                    </button>
                    <button
                      onClick={() => handleReviewRating(3)}
                      className="flex flex-col items-center gap-2 p-4 rounded-xl bg-yellow-500/10 hover:bg-yellow-500/20 border border-yellow-500/20 transition-colors"
                    >
                      <span className="text-2xl">🤔</span>
                      <span className="text-xs text-yellow-400">Somewhat</span>
                    </button>
                    <button
                      onClick={() => handleReviewRating(4)}
                      className="flex flex-col items-center gap-2 p-4 rounded-xl bg-green-500/10 hover:bg-green-500/20 border border-green-500/20 transition-colors"
                    >
                      <ThumbsUp size={24} className="text-green-400" />
                      <span className="text-xs text-green-400">Got it!</span>
                    </button>
                    <button
                      onClick={() => handleReviewRating(5)}
                      className="flex flex-col items-center gap-2 p-4 rounded-xl bg-purple-500/10 hover:bg-purple-500/20 border border-purple-500/20 transition-colors"
                    >
                      <span className="text-2xl">🧠</span>
                      <span className="text-xs text-purple-400">Mastered!</span>
                    </button>
                  </div>
                </div>
              ) : showTranscript ? (
                <div className="bg-white/[0.02] border border-white/[0.06] rounded-xl p-6">
                  <h4 className="text-sm font-medium text-white/60 mb-4 flex items-center gap-2">
                    <BookOpen size={14} />
                    Transcript
                  </h4>
                  <p className="text-white/70 whitespace-pre-wrap leading-relaxed">
                    {currentNote.transcription || 'No transcription available.'}
                  </p>
                </div>
              ) : null}
            </div>
          </div>
        </div>
      </div>
    </Modal>
  );
};
