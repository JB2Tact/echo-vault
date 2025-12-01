import React, { useState, useCallback, useEffect } from 'react';
import { X, Circle, AlertCircle, Wifi, WifiOff, Sparkles, Check } from 'lucide-react';
import { useRecorder } from '../hooks/useRecorder';
import { RecordButton } from './RecordButton';
import { Waveform } from './Waveform';
import { CategorySuggestionModal } from './CategorySuggestionModal';
import { formatDuration, generateNoteTitle, generateId } from '../utils/formatting';
import { generateSmartSummary, generateSummary } from '../utils/summarization';
import { fallbackTranscription } from '../utils/transcription';
import { detectTopic, type CategoryName } from '../utils/topicDetection';
import { isOnline } from '../utils/network';
import { hasApiKey as hasAssemblyKey } from '../utils/assemblyAI';
import { isGeminiAvailable } from '../utils/gemini';
import type { Note } from '../types';

interface RecordingModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSave: (note: Note) => Promise<void>;
}

export const RecordingModal: React.FC<RecordingModalProps> = ({
  isOpen,
  onClose,
  onSave,
}) => {
  const {
    isRecording,
    duration,
    waveformData,
    transcription,
    error,
    startRecording,
    stopRecording,
    cancelRecording,
    clearError,
    isSpeechRecognitionAvailable,
  } = useRecorder();

  const [title, setTitle] = useState('');
  const [isSaving, setIsSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);
  
  // Category suggestion state
  const [showCategorySuggestion, setShowCategorySuggestion] = useState(false);
  const [pendingNote, setPendingNote] = useState<Note | null>(null);
  const [topicAnalysis, setTopicAnalysis] = useState<{
    primaryCategory: CategoryName;
    secondaryCategories: CategoryName[];
    confidence: number;
    keyTopics: string[];
  } | null>(null);

  // Reset state when modal opens
  useEffect(() => {
    if (isOpen) {
      setTitle('');
      setSaveError(null);
      setShowCategorySuggestion(false);
      setPendingNote(null);
      setTopicAnalysis(null);
    }
  }, [isOpen]);

  const handleCancel = useCallback(() => {
    if (isRecording) {
      cancelRecording();
    }
    setTitle('');
    setSaveError(null);
    onClose();
  }, [isRecording, cancelRecording, onClose]);

  const handleToggleRecording = useCallback(async () => {
    if (isRecording) {
      // Stop recording and save
      setIsSaving(true);
      setSaveError(null);

      try {
        const result = await stopRecording();
        
        if (!result) {
          throw new Error('Failed to stop recording');
        }

        // Get transcription (use real-time if available, otherwise fallback)
        let finalTranscription = result.transcription;
        let confidence: 'high' | 'low' | 'manual' = 'high';

        if (!finalTranscription || finalTranscription.trim().length === 0) {
          // Use fallback transcription
          const fallback = await fallbackTranscription(result.audioBlob);
          finalTranscription = fallback.text;
          confidence = fallback.confidence;
        }

        // Generate summary (use Gemini if available, otherwise extractive)
        let summary: string;
        try {
          summary = await generateSmartSummary(finalTranscription);
        } catch {
          summary = generateSummary(finalTranscription);
        }

        // Generate title if not provided
        const noteTitle = title.trim() || generateNoteTitle(finalTranscription);

        // AI Topic Detection and Categorization
        let topicAnalysis;
        try {
          topicAnalysis = await detectTopic(finalTranscription, noteTitle);
        } catch (err) {
          console.warn('Topic detection failed:', err);
          topicAnalysis = {
            primaryCategory: 'General Studies',
            secondaryCategories: [],
            confidence: 0.3,
            keyTopics: [],
            difficulty: 'intermediate' as const,
            studyTime: Math.max(Math.ceil(finalTranscription.length / 100) * 5, 10)
          };
        }

        // Create note object (without category - will be set in category suggestion)
        const note: Note = {
          id: generateId(),
          title: noteTitle,
          audioBlob: result.audioBlob,
          audioUrl: URL.createObjectURL(result.audioBlob),
          transcription: finalTranscription,
          summary,
          tags: [],
          folderId: null,
          category: topicAnalysis.primaryCategory,
          difficulty: topicAnalysis.difficulty,
          studyTime: topicAnalysis.studyTime,
          keyTopics: topicAnalysis.keyTopics,
          duration: result.duration,
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString(),
          waveformData: result.waveformData,
          isStarred: false,
          transcriptionConfidence: confidence,
        };

        // Show category suggestion modal if confidence is reasonable
        if (topicAnalysis.confidence >= 0.3) {
          setPendingNote(note);
          setTopicAnalysis({
            primaryCategory: topicAnalysis.primaryCategory as CategoryName,
            secondaryCategories: topicAnalysis.secondaryCategories as CategoryName[],
            confidence: topicAnalysis.confidence,
            keyTopics: topicAnalysis.keyTopics,
          });
          setShowCategorySuggestion(true);
        } else {
          // Low confidence - save directly without prompting
          await onSave(note);
          setTitle('');
          onClose();
        }
      } catch (err) {
        console.error('Error saving note:', err);
        setSaveError(err instanceof Error ? err.message : 'Failed to save note');
      } finally {
        setIsSaving(false);
      }
    } else {
      // Start recording
      try {
        await startRecording();
      } catch (err) {
        console.error('Error starting recording:', err);
        const errorMessage = err instanceof Error ? err.message : 'Failed to start recording';
        setSaveError(errorMessage);
        
        // Don't close modal on error, let user try again
        // The error will be displayed in the error message area
      }
    }
  }, [isRecording, stopRecording, startRecording, title, onSave, onClose]);

  // Handle category confirmation
  const handleCategoryConfirm = useCallback(async (category: CategoryName) => {
    if (!pendingNote) return;
    
    const noteWithCategory: Note = {
      ...pendingNote,
      category,
    };
    
    try {
      await onSave(noteWithCategory);
      setShowCategorySuggestion(false);
      setPendingNote(null);
      setTopicAnalysis(null);
      setTitle('');
      onClose();
    } catch (err) {
      console.error('Error saving note:', err);
      setSaveError(err instanceof Error ? err.message : 'Failed to save note');
    }
  }, [pendingNote, onSave, onClose]);

  // Handle skip categorization (save with default)
  const handleCategorySkip = useCallback(async () => {
    if (!pendingNote) return;
    
    try {
      await onSave(pendingNote);
      setShowCategorySuggestion(false);
      setPendingNote(null);
      setTopicAnalysis(null);
      setTitle('');
      onClose();
    } catch (err) {
      console.error('Error saving note:', err);
      setSaveError(err instanceof Error ? err.message : 'Failed to save note');
    }
  }, [pendingNote, onSave, onClose]);

  // Handle escape key
  useEffect(() => {
    const handleEscape = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && isOpen) {
        handleCancel();
      }
    };

    document.addEventListener('keydown', handleEscape);
    return () => document.removeEventListener('keydown', handleEscape);
  }, [isOpen, handleCancel]);

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 modal-backdrop animate-fade-in"
      onClick={handleCancel}
    >
      <div
        className="relative w-full max-w-lg bg-dark-700 rounded-xl shadow-2xl animate-scale-in overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-dark-500">
          <h2 className="text-lg font-semibold text-white">
            {isRecording ? 'Recording...' : 'New Note'}
          </h2>
          <button
            onClick={handleCancel}
            className="p-2 rounded-full hover:bg-dark-500 transition-colors"
            aria-label="Cancel recording"
            disabled={isSaving}
          >
            <X size={20} className="text-gray-400" />
          </button>
        </div>

        {/* Content */}
        <div className="p-6 space-y-6">
          {/* Error display */}
          {(error || saveError) && (
            <div className="flex items-center gap-3 p-4 bg-red-900/30 border border-red-800 rounded-lg">
              <AlertCircle size={20} className="text-red-400 flex-shrink-0" />
              <p className="text-sm text-red-300">{error || saveError}</p>
              <button
                onClick={() => {
                  clearError();
                  setSaveError(null);
                }}
                className="ml-auto text-red-400 hover:text-red-300"
              >
                <X size={16} />
              </button>
            </div>
          )}

          {/* Title input */}
          {!isRecording && (
            <div>
              <label htmlFor="note-title" className="block text-sm font-medium text-gray-400 mb-2">
                Title (optional)
              </label>
              <input
                id="note-title"
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Give your note a name..."
                className="w-full px-4 py-3 bg-dark-600 border border-dark-400 rounded-lg text-white placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-netflix-red focus:border-transparent"
                maxLength={100}
              />
            </div>
          )}

          {/* Waveform visualization */}
          <div className="flex flex-col items-center justify-center py-8 bg-dark-600 rounded-lg">
            {isRecording ? (
              <>
                <Waveform
                  samples={waveformData}
                  width={300}
                  height={80}
                  color="#E50914"
                  animated
                />
                <div className="mt-4 text-3xl font-light text-white tabular-nums">
                  {formatDuration(duration)}
                </div>
                {isRecording && (
                  <div className="flex items-center gap-2 mt-2">
                    <span className="w-2 h-2 bg-netflix-red rounded-full animate-pulse" />
                    <span className="text-sm text-netflix-red font-medium">REC</span>
                  </div>
                )}
              </>
            ) : (
              <div className="flex flex-col items-center text-gray-400">
                <Circle size={48} className="mb-4 opacity-50" />
                <p className="text-sm">Tap the button to start recording</p>
              </div>
            )}
          </div>

          {/* Live transcription preview */}
          {isRecording && transcription && (
            <div className="p-4 bg-dark-600 rounded-lg">
              <p className="text-xs text-gray-400 mb-2 uppercase tracking-wide">Live Transcription</p>
              <p className="text-sm text-gray-300 line-clamp-3">{transcription}</p>
            </div>
          )}

          {/* Speech recognition notice */}
          {!isSpeechRecognitionAvailable && !isRecording && (
            <p className="text-xs text-gray-500 text-center">
              Real-time transcription not available in this browser. 
              Transcription will be generated after recording.
            </p>
          )}

          {/* Feature status indicators */}
          {!isRecording && (
            <div className="flex flex-wrap items-center justify-center gap-2 text-xs">
              {/* Network status */}
              <div className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border ${
                isOnline() 
                  ? 'bg-emerald-500/10 border-emerald-500/20 text-emerald-400' 
                  : 'bg-amber-500/10 border-amber-500/20 text-amber-400'
              }`}>
                {isOnline() ? <Wifi size={12} /> : <WifiOff size={12} />}
                {isOnline() ? 'Online' : 'Offline'}
              </div>

              {/* AssemblyAI status */}
              {hasAssemblyKey() && (
                <div className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-accent/10 border border-accent/20 text-accent">
                  <Check size={12} />
                  AssemblyAI
                </div>
              )}

              {/* Gemini status */}
              {isGeminiAvailable() && (
                <div className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-glow-purple/10 border border-glow-purple/20 text-glow-purple">
                  <Sparkles size={12} />
                  AI Summary
                </div>
              )}
            </div>
          )}

          {/* Record button */}
          <div className="flex justify-center">
            <RecordButton
              isRecording={isRecording}
              onClick={handleToggleRecording}
              disabled={isSaving}
            />
          </div>

          {/* Instructions */}
          <p className="text-xs text-gray-500 text-center">
            {isRecording
              ? 'Tap to stop and save your recording'
              : 'Speak clearly for better transcription results'}
          </p>
        </div>

        {/* Saving overlay */}
        {isSaving && (
          <div className="absolute inset-0 bg-dark-900/90 flex flex-col items-center justify-center">
            <div className="w-8 h-8 border-2 border-netflix-red border-t-transparent rounded-full spinner" />
            <p className="mt-4 text-sm text-gray-300">Saving your note...</p>
          </div>
        )}
      </div>

      {/* Category Suggestion Modal */}
      {showCategorySuggestion && pendingNote && topicAnalysis && (
        <CategorySuggestionModal
          isOpen={showCategorySuggestion}
          onClose={() => {
            setShowCategorySuggestion(false);
            setPendingNote(null);
            setTopicAnalysis(null);
          }}
          suggestedCategory={topicAnalysis.primaryCategory}
          secondaryCategories={topicAnalysis.secondaryCategories}
          keyTopics={topicAnalysis.keyTopics}
          confidence={topicAnalysis.confidence}
          onConfirm={handleCategoryConfirm}
          onSkip={handleCategorySkip}
          noteTitle={pendingNote.title}
        />
      )}
    </div>
  );
};
