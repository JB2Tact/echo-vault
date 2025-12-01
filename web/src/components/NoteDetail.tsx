import React, { useState, useCallback, useEffect } from 'react';
import { 
  Play, Pause, SkipBack, SkipForward, Download, 
  Edit2, Check, RefreshCw, AlertTriangle, Trash2,
  Volume2, FileText, Sparkles, Send, Copy, Save, Wand2,
  WifiOff, Key
} from 'lucide-react';
import type { Note, TabType } from '../types';
import { useAudioPlayer } from '../hooks/useAudioPlayer';
import { Tabs, TabPanel } from './Tabs';
import { Waveform } from './Waveform';
import { formatDuration, formatFullDate } from '../utils/formatting';
import { transcribeAudio, isSpeechRecognitionAvailable } from '../utils/transcription';
import { isAssemblyAIAvailable } from '../utils/assemblyAI';
import { processWithCustomPrompt, AI_PROMPT_PRESETS, isGeminiAvailable } from '../utils/gemini';
import { isOnline } from '../utils/network';

interface NoteDetailProps {
  note: Note;
  onUpdate: (updates: Partial<Note>) => Promise<void>;
  onDelete: () => void;
  onClose: () => void;
  /** Optional initial time (in seconds) to seek to when opened, e.g. from search hits */
  initialTime?: number;
}

export const NoteDetail: React.FC<NoteDetailProps> = ({
  note,
  onUpdate,
  onDelete,
  // onClose is handled by parent Modal component
  onClose: _onClose,
  initialTime,
}) => {
  void _onClose; // Suppress unused variable warning
  const [activeTab, setActiveTab] = useState<TabType>('audio');
  const [isEditingTranscription, setIsEditingTranscription] = useState(false);
  const [editedTranscription, setEditedTranscription] = useState(note.transcription);
  const [isRetranscribing, setIsRetranscribing] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  
  // AI Assistant state
  const [customPrompt, setCustomPrompt] = useState('');
  const [aiResponse, setAiResponse] = useState(note.summary || '');
  const [isProcessing, setIsProcessing] = useState(false);
  const [lastUsedPrompt, setLastUsedPrompt] = useState<string | null>(null);

  // Keep AI response in sync if the selected note changes
  useEffect(() => {
    setAiResponse(note.summary || '');
    setCustomPrompt('');
    setLastUsedPrompt(null);
  }, [note.id, note.summary]);

  // Keep editedTranscription in sync when note changes (fixes stale data display)
  useEffect(() => {
    setEditedTranscription(note.transcription);
    setIsEditingTranscription(false); // Exit edit mode when note changes
  }, [note.id, note.transcription]);

  const {
    isPlaying,
    currentTime,
    duration,
    isLoaded,
    toggle,
    seek,
    skipForward,
    skipBackward,
    downloadAudio,
  } = useAudioPlayer(note.audioUrl);

  // If an initialTime is provided (e.g. from search), seek there once the audio is loaded
  useEffect(() => {
    if (initialTime != null && isLoaded && duration > 0) {
      const clamped = Math.max(0, Math.min(initialTime, duration));
      seek(clamped);
    }
  }, [initialTime, isLoaded, duration, seek]);

  const tabs = [
    { id: 'audio', label: 'Audio', icon: <Volume2 size={16} /> },
    { id: 'transcription', label: 'Transcription', icon: <FileText size={16} /> },
    { id: 'summary', label: 'AI Assistant', icon: <Wand2 size={16} /> },
  ];

  const handleSaveTranscription = useCallback(async () => {
    await onUpdate({ transcription: editedTranscription });
    setIsEditingTranscription(false);
  }, [editedTranscription, onUpdate]);

  // Handle AI prompt processing
  const handleProcessPrompt = useCallback(async (prompt: string) => {
    setErrorMessage(null);
    setSuccessMessage(null);
    
    const transcription = note.transcription?.trim();
    
    if (!transcription) {
      setErrorMessage('No transcription available. Please transcribe the audio first.');
      return;
    }

    if (transcription.length < 10) {
      setErrorMessage('Transcription is too short to process.');
      return;
    }

    if (!prompt.trim()) {
      setErrorMessage('Please enter a prompt or select a preset.');
      return;
    }

    if (!isGeminiAvailable()) {
      setErrorMessage('Gemini API is not configured. Please add your API key in Settings.');
      return;
    }

    setIsProcessing(true);
    setLastUsedPrompt(prompt);
    console.log('=== Processing AI Prompt ===');
    console.log('Prompt:', prompt.substring(0, 100));
    
    try {
      const response = await processWithCustomPrompt(transcription, prompt);
      
      if (!response || response.trim().length === 0) {
        throw new Error('AI returned an empty response. Please try again.');
      }
      
      setAiResponse(response);
      setSuccessMessage('AI response generated!');
      setTimeout(() => setSuccessMessage(null), 3000);
    } catch (error) {
      console.error('=== AI Processing Failed ===', error);
      const message = error instanceof Error ? error.message : 'Failed to process with AI';
      setErrorMessage(message);
    } finally {
      setIsProcessing(false);
    }
  }, [note.transcription]);

  // Handle saving the AI response as the note's summary
  const handleSaveAssSummary = useCallback(async () => {
    if (!aiResponse.trim()) {
      setErrorMessage('No AI response to save.');
      return;
    }

    try {
      await onUpdate({ summary: aiResponse });
      setSuccessMessage('Saved to note summary!');
      setTimeout(() => setSuccessMessage(null), 3000);
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Failed to save';
      setErrorMessage(message);
    }
  }, [aiResponse, onUpdate]);

  // Handle copying response to clipboard
  const handleCopyResponse = useCallback(async () => {
    if (!aiResponse.trim()) return;
    
    try {
      await navigator.clipboard.writeText(aiResponse);
      setSuccessMessage('Copied to clipboard!');
      setTimeout(() => setSuccessMessage(null), 2000);
    } catch {
      setErrorMessage('Failed to copy to clipboard');
    }
  }, [aiResponse]);

  // Handle preset click
  const handlePresetClick = useCallback((prompt: string) => {
    setCustomPrompt(prompt);
    handleProcessPrompt(prompt);
  }, [handleProcessPrompt]);

  const handleRetranscribe = useCallback(async () => {
    if (!note.audioBlob) return;
    
    setIsRetranscribing(true);
    setErrorMessage(null);
    
    try {
      const result = await transcribeAudio(note.audioBlob, (status) => {
        console.log('Transcription status:', status);
      });
      
      // Update with enhanced transcription data
      await onUpdate({ 
        transcription: result.text,
        transcriptionConfidence: result.confidence,
        speakers: result.speakers,
        speakerCount: result.speakerCount,
        keyMoments: result.keyMoments,
        formattedTranscript: result.formattedTranscript,
      });
      
      setEditedTranscription(result.text);
      setSuccessMessage(`Transcription complete!${result.speakerCount ? ` ${result.speakerCount} speaker(s) detected.` : ''}`);
      setTimeout(() => setSuccessMessage(null), 3000);
    } catch (error) {
      console.error('Re-transcription failed:', error);
      setErrorMessage(error instanceof Error ? error.message : 'Failed to transcribe audio');
    } finally {
      setIsRetranscribing(false);
    }
  }, [note.audioBlob, onUpdate]);

  const progress = duration > 0 ? currentTime / duration : 0;

  return (
    <div className="h-full flex flex-col">
      {/* Header */}
      <div className="px-6 pt-8 pb-4 border-b border-white/[0.06]">
        <div className="flex items-start justify-between">
          <div className="flex-1 pr-4">
            <h2 className="text-xl font-semibold text-white mb-1">{note.title}</h2>
            <p className="text-sm text-white/40">{formatFullDate(note.createdAt)}</p>
          </div>
        </div>

        {/* Confidence warning */}
        {note.transcriptionConfidence === 'low' && (
          <div className="flex items-center gap-2 mt-3 p-2 bg-amber-500/10 border border-amber-500/20 rounded-xl">
            <AlertTriangle size={14} className="text-amber-400" />
            <span className="text-xs text-amber-400">
              Low confidence transcription - consider editing manually
            </span>
          </div>
        )}
      </div>

      {/* Tabs */}
      <div className="px-6 py-4">
        <Tabs
          tabs={tabs}
          activeTab={activeTab}
          onChange={(id) => setActiveTab(id as TabType)}
        />
      </div>

      {/* Tab content */}
      <div className="flex-1 overflow-y-auto px-6 pb-6">
        {/* Audio Tab */}
        <TabPanel id="audio" activeTab={activeTab}>
          <div className="space-y-6">
            {/* Waveform */}
            <div className="bg-dark-600 rounded-lg p-6">
              <Waveform
                samples={note.waveformData}
                width={500}
                height={100}
                progress={progress}
                onClick={(p) => seek(p * duration)}
                className="w-full"
              />
              
              {/* Time display */}
              <div className="flex justify-between mt-4 text-sm text-gray-400 tabular-nums">
                <span>{formatDuration(currentTime)}</span>
                <span>{formatDuration(duration || note.duration)}</span>
              </div>
            </div>

            {/* Controls */}
            <div className="flex items-center justify-center gap-4">
              <button
                onClick={() => skipBackward(10)}
                className="p-3 rounded-full bg-dark-500 hover:bg-dark-400 transition-colors"
                aria-label="Skip back 10 seconds"
                disabled={!isLoaded}
              >
                <SkipBack size={20} />
              </button>

              <button
                onClick={toggle}
                className="p-4 rounded-full bg-netflix-red hover:bg-netflix-red-hover transition-colors"
                aria-label={isPlaying ? 'Pause' : 'Play'}
                disabled={!isLoaded}
              >
                {isPlaying ? <Pause size={24} /> : <Play size={24} className="ml-1" />}
              </button>

              <button
                onClick={() => skipForward(10)}
                className="p-3 rounded-full bg-dark-500 hover:bg-dark-400 transition-colors"
                aria-label="Skip forward 10 seconds"
                disabled={!isLoaded}
              >
                <SkipForward size={20} />
              </button>
            </div>

            {/* Download button */}
            <div className="flex justify-center">
              <button
                onClick={downloadAudio}
                className="flex items-center gap-2 px-4 py-2 bg-dark-500 hover:bg-dark-400 rounded-lg transition-colors text-sm"
              >
                <Download size={16} />
                Download Audio
              </button>
            </div>

            {/* Duration badge */}
            <div className="flex justify-center">
              <span className="px-3 py-1 bg-netflix-red/20 text-netflix-red rounded-full text-sm font-medium">
                {formatDuration(note.duration)}
              </span>
            </div>
          </div>
        </TabPanel>

        {/* Transcription Tab */}
        <TabPanel id="transcription" activeTab={activeTab}>
          <div className="space-y-4">
            {/* Actions */}
            <div className="flex items-center gap-2">
              {isEditingTranscription ? (
                <button
                  onClick={handleSaveTranscription}
                  className="flex items-center gap-2 px-4 py-2 bg-netflix-red hover:bg-netflix-red-hover rounded-lg transition-colors text-sm"
                >
                  <Check size={16} />
                  Save
                </button>
              ) : (
                <button
                  onClick={() => setIsEditingTranscription(true)}
                  className="flex items-center gap-2 px-4 py-2 bg-dark-500 hover:bg-dark-400 rounded-lg transition-colors text-sm"
                >
                  <Edit2 size={16} />
                  Edit
                </button>
              )}

              <div className="relative group">
                <button
                  onClick={handleRetranscribe}
                  disabled={isRetranscribing || !note.audioBlob || (!isOnline() && !isSpeechRecognitionAvailable())}
                  className="flex items-center gap-2 px-4 py-2 bg-dark-500 hover:bg-dark-400 rounded-lg transition-colors text-sm disabled:opacity-50"
                >
                  <RefreshCw size={16} className={isRetranscribing ? 'animate-spin' : ''} />
                  Re-transcribe
                  {isAssemblyAIAvailable() && (
                    <span className="ml-1 px-1.5 py-0.5 bg-accent/20 text-accent text-[10px] rounded font-medium">AI</span>
                  )}
                </button>
                {/* Tooltip for unavailable state */}
                {!isOnline() && !isAssemblyAIAvailable() && (
                  <div className="absolute bottom-full left-0 mb-2 px-3 py-2 bg-dark-600 border border-dark-400 rounded-lg text-xs text-white/70 whitespace-nowrap opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none">
                    <div className="flex items-center gap-2">
                      <WifiOff size={12} className="text-amber-400" />
                      Offline - basic transcription only
                    </div>
                  </div>
                )}
                {isOnline() && !isAssemblyAIAvailable() && (
                  <div className="absolute bottom-full left-0 mb-2 px-3 py-2 bg-dark-600 border border-dark-400 rounded-lg text-xs text-white/70 whitespace-nowrap opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none">
                    <div className="flex items-center gap-2">
                      <Key size={12} className="text-amber-400" />
                      Add AssemblyAI key in Settings for better results
                    </div>
                  </div>
                )}
              </div>
            </div>

            {/* Speaker & Key Moments Badges */}
            {(note.speakerCount || note.keyMoments?.length) && (
              <div className="flex flex-wrap gap-2">
                {note.speakerCount && note.speakerCount > 0 && (
                  <span className="flex items-center gap-1.5 px-3 py-1 bg-purple-500/10 border border-purple-500/20 text-purple-300 rounded-full text-xs font-medium">
                    👥 {note.speakerCount} Speaker{note.speakerCount > 1 ? 's' : ''} Detected
                  </span>
                )}
                {note.keyMoments && note.keyMoments.length > 0 && (
                  <span className="flex items-center gap-1.5 px-3 py-1 bg-amber-500/10 border border-amber-500/20 text-amber-300 rounded-full text-xs font-medium">
                    ⭐ {note.keyMoments.length} Key Moment{note.keyMoments.length > 1 ? 's' : ''}
                  </span>
                )}
              </div>
            )}

            {/* Key Moments Section */}
            {note.keyMoments && note.keyMoments.length > 0 && (
              <div className="p-4 bg-amber-500/5 border border-amber-500/10 rounded-xl">
                <h4 className="text-sm font-semibold text-amber-300 mb-3 flex items-center gap-2">
                  ⭐ Key Moments
                </h4>
                <div className="flex flex-wrap gap-2">
                  {note.keyMoments.slice(0, 8).map((moment, index) => (
                    <span
                      key={index}
                      className="px-3 py-1.5 bg-amber-500/10 border border-amber-500/20 text-amber-200 rounded-lg text-sm"
                      title={`Mentioned ${moment.count} time(s)`}
                    >
                      {moment.text}
                    </span>
                  ))}
                </div>
              </div>
            )}

            {/* Transcription content */}
            {isEditingTranscription ? (
              <textarea
                value={editedTranscription}
                onChange={(e) => setEditedTranscription(e.target.value)}
                className="w-full h-64 p-4 bg-dark-600 border border-dark-400 rounded-lg text-white resize-none focus:outline-none focus:ring-2 focus:ring-netflix-red"
                placeholder="Enter transcription..."
              />
            ) : note.speakers && note.speakers.length > 0 ? (
              /* Speaker-labeled transcript */
              <div className="p-4 bg-dark-600 rounded-lg min-h-[200px] space-y-4">
                {note.speakers.map((segment, index) => (
                  <div key={index} className="flex gap-3">
                    <div className={`flex-shrink-0 w-24 px-2 py-1 rounded-lg text-xs font-semibold text-center ${
                      segment.speaker === 'A' || segment.speaker.includes('A') 
                        ? 'bg-blue-500/20 text-blue-300 border border-blue-500/20'
                        : segment.speaker === 'B' || segment.speaker.includes('B')
                        ? 'bg-green-500/20 text-green-300 border border-green-500/20'
                        : segment.speaker === 'C' || segment.speaker.includes('C')
                        ? 'bg-purple-500/20 text-purple-300 border border-purple-500/20'
                        : 'bg-orange-500/20 text-orange-300 border border-orange-500/20'
                    }`}>
                      Speaker {segment.speaker.replace('speaker_', '').toUpperCase()}
                    </div>
                    <p className="text-gray-300 leading-relaxed flex-1">
                      {segment.text}
                    </p>
                  </div>
                ))}
              </div>
            ) : (
              /* Plain transcript */
              <div className="p-4 bg-dark-600 rounded-lg min-h-[200px]">
                <p className="text-gray-300 whitespace-pre-wrap leading-relaxed">
                  {note.transcription || 'No transcription available.'}
                </p>
              </div>
            )}
          </div>
        </TabPanel>

        {/* AI Assistant Tab */}
        <TabPanel id="summary" activeTab={activeTab}>
          <div className="space-y-4">
            {/* Error message */}
            {errorMessage && (
              <div className="flex items-start gap-3 p-4 bg-red-500/10 border border-red-500/20 rounded-xl">
                <AlertTriangle size={18} className="text-red-400 flex-shrink-0 mt-0.5" />
                <div className="flex-1">
                  <p className="text-sm text-red-300">{errorMessage}</p>
                  <button
                    onClick={() => setErrorMessage(null)}
                    className="mt-2 text-xs text-red-400 hover:text-red-300"
                  >
                    Dismiss
                  </button>
                </div>
              </div>
            )}

            {/* Success message */}
            {successMessage && (
              <div className="flex items-center gap-3 p-4 bg-emerald-500/10 border border-emerald-500/20 rounded-xl">
                <Check size={18} className="text-emerald-400" />
                <p className="text-sm text-emerald-300">{successMessage}</p>
              </div>
            )}

            {/* AI Assistant Header */}
            <div className="flex items-center gap-3 mb-2">
              <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-accent/20 to-glow-purple/20 border border-accent/20 flex items-center justify-center">
                <Wand2 size={20} className="text-accent" />
              </div>
              <div className="flex-1">
                <div className="flex items-center gap-2">
                  <h3 className="font-semibold text-white">AI Assistant</h3>
                  {isGeminiAvailable() ? (
                    <span className="px-2 py-0.5 bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 text-[10px] rounded-full font-medium">Ready</span>
                  ) : (
                    <span className="px-2 py-0.5 bg-amber-500/10 border border-amber-500/20 text-amber-400 text-[10px] rounded-full font-medium">No API Key</span>
                  )}
                </div>
                <p className="text-xs text-white/40">
                  {isGeminiAvailable() 
                    ? 'Ask AI to process your transcription' 
                    : 'Add Gemini API key in Settings to enable'}
                </p>
              </div>
            </div>

            {/* Offline warning */}
            {!isOnline() && (
              <div className="flex items-center gap-2 p-3 bg-amber-500/10 border border-amber-500/20 rounded-xl text-sm text-amber-300">
                <WifiOff size={16} />
                You're offline. AI features require an internet connection.
              </div>
            )}

            {/* Preset Prompts */}
            <div className="space-y-2">
              <p className="text-xs text-white/50 uppercase tracking-wide">Quick Actions</p>
              <div className="flex flex-wrap gap-2">
                {AI_PROMPT_PRESETS.map((preset) => (
                  <button
                    key={preset.id}
                    onClick={() => handlePresetClick(preset.prompt)}
                    disabled={isProcessing || !note.transcription}
                    className="flex items-center gap-1.5 px-3 py-2 bg-white/[0.03] hover:bg-white/[0.08] border border-white/[0.06] hover:border-white/[0.12] rounded-lg text-sm text-white/70 hover:text-white transition-all disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    <span>{preset.icon}</span>
                    <span>{preset.label}</span>
                  </button>
                ))}
              </div>
            </div>

            {/* Custom Prompt Input */}
            <div className="space-y-2">
              <p className="text-xs text-white/50 uppercase tracking-wide">Custom Prompt</p>
              <div className="flex gap-2">
                <textarea
                  value={customPrompt}
                  onChange={(e) => setCustomPrompt(e.target.value)}
                  placeholder="Enter your own prompt... (e.g., 'Create a study guide with key terms' or 'Rewrite this as meeting notes')"
                  className="flex-1 px-4 py-3 bg-white/[0.03] border border-white/[0.06] rounded-xl text-white placeholder-white/30 focus:outline-none focus:ring-2 focus:ring-accent/50 focus:border-accent/50 resize-none text-sm min-h-[80px]"
                  disabled={isProcessing}
                />
              </div>
              <button
                onClick={() => handleProcessPrompt(customPrompt)}
                disabled={isProcessing || !note.transcription || !customPrompt.trim()}
                className="flex items-center gap-2 px-4 py-2.5 bg-gradient-to-r from-accent to-glow-purple hover:shadow-glow rounded-xl font-medium transition-all text-sm disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {isProcessing ? (
                  <>
                    <RefreshCw size={16} className="animate-spin" />
                    Processing...
                  </>
                ) : (
                  <>
                    <Send size={16} />
                    Process with AI
                  </>
                )}
              </button>
            </div>

            {/* Last used prompt indicator */}
            {lastUsedPrompt && (
              <div className="flex items-center gap-2 text-xs text-white/40">
                <Sparkles size={12} />
                <span>Last prompt: "{lastUsedPrompt.substring(0, 50)}..."</span>
              </div>
            )}

            {/* AI Response */}
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <p className="text-xs text-white/50 uppercase tracking-wide">AI Response</p>
                {aiResponse && (
                  <div className="flex items-center gap-2">
                    <button
                      onClick={handleCopyResponse}
                      className="flex items-center gap-1.5 px-2.5 py-1.5 bg-white/[0.03] hover:bg-white/[0.08] border border-white/[0.06] rounded-lg text-xs text-white/60 hover:text-white transition-all"
                    >
                      <Copy size={12} />
                      Copy
                    </button>
                    <button
                      onClick={handleSaveAssSummary}
                      className="flex items-center gap-1.5 px-2.5 py-1.5 bg-accent/10 hover:bg-accent/20 border border-accent/20 rounded-lg text-xs text-accent hover:text-accent-hover transition-all"
                    >
                      <Save size={12} />
                      Save to Note
                    </button>
                  </div>
                )}
              </div>
              <div className="p-4 bg-white/[0.02] border border-white/[0.06] rounded-xl min-h-[200px] max-h-[400px] overflow-y-auto">
                {aiResponse ? (
                  <div className="text-white/70 whitespace-pre-wrap leading-relaxed prose prose-invert prose-sm max-w-none">
                    {aiResponse}
                  </div>
                ) : (
                  <div className="flex flex-col items-center justify-center h-40 text-white/30">
                    <Sparkles size={32} className="mb-3 opacity-50" />
                    <p className="text-sm mb-1">No response yet</p>
                    <p className="text-xs text-white/20">Select a quick action or enter a custom prompt</p>
                  </div>
                )}
              </div>
            </div>
          </div>
        </TabPanel>
      </div>

      {/* Footer with delete button */}
      <div className="px-6 py-4 border-t border-white/[0.06] mt-auto">
        <button
          onClick={onDelete}
          className="flex items-center gap-2 px-4 py-2.5 bg-red-500/10 hover:bg-red-500/20 border border-red-500/20 hover:border-red-500/30 text-red-400 rounded-xl transition-all text-sm font-medium"
          aria-label="Delete note"
        >
          <Trash2 size={16} />
          Delete Note
        </button>
      </div>
    </div>
  );
};
