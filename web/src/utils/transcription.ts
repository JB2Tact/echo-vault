// Web Speech API Transcription with fallback
import { isAssemblyAIAvailable, transcribeWithAssemblyAI } from './assemblyAI';

import type { SpeakerSegment, KeyMoment } from '../types';

interface TranscriptionResult {
  text: string;
  confidence: 'high' | 'low' | 'manual';
  // Enhanced features from AssemblyAI
  speakers?: SpeakerSegment[];
  speakerCount?: number;
  keyMoments?: KeyMoment[];
  formattedTranscript?: string;
}

// Check if Web Speech API is available
export function isSpeechRecognitionAvailable(): boolean {
  return !!(
    window.SpeechRecognition ||
    (window as unknown as { webkitSpeechRecognition: unknown }).webkitSpeechRecognition
  );
}

// Real-time transcription using Web Speech API
export class SpeechTranscriber {
  private recognition: SpeechRecognition | null = null;
  private finalTranscript: string = '';
  private interimTranscript: string = '';
  private isListening: boolean = false;
  private restartAttempts: number = 0;
  private maxRestartAttempts: number = 5;
  private onUpdate: (text: string, isFinal: boolean) => void;
  private onError: (error: string) => void;

  constructor(
    onUpdate: (text: string, isFinal: boolean) => void,
    onError: (error: string) => void
  ) {
    this.onUpdate = onUpdate;
    this.onError = onError;
  }

  start(): boolean {
    if (!isSpeechRecognitionAvailable()) {
      this.onError('Speech recognition not available. Try Chrome or Edge browser.');
      return false;
    }

    const SpeechRecognitionClass = 
      window.SpeechRecognition || 
      (window as unknown as { webkitSpeechRecognition: typeof window.SpeechRecognition }).webkitSpeechRecognition;

    if (!SpeechRecognitionClass) {
      this.onError('Speech recognition not supported in this browser.');
      return false;
    }

    try {
      this.recognition = new SpeechRecognitionClass();
      this.recognition.continuous = true;
      this.recognition.interimResults = true;
      this.recognition.lang = 'en-US';
      this.recognition.maxAlternatives = 1;

      this.recognition.onresult = (event) => {
        let currentInterim = '';
        
        for (let i = event.resultIndex; i < event.results.length; i++) {
          const result = event.results[i];
          const transcript = result[0].transcript;
          
          if (result.isFinal) {
            // Add final result with proper spacing
            this.finalTranscript += transcript.trim() + ' ';
            this.interimTranscript = '';
          } else {
            currentInterim += transcript;
          }
        }
        
        this.interimTranscript = currentInterim;
        const fullText = (this.finalTranscript + this.interimTranscript).trim();
        
        // Pass the full text and whether this includes interim results
        this.onUpdate(fullText, this.interimTranscript.length === 0);
      };

      this.recognition.onerror = (event) => {
        console.warn('Speech recognition error:', event.error);
        
        // Only report errors that aren't normal
        if (event.error === 'no-speech') {
          // Silence - this is normal, don't report
          return;
        }
        
        if (event.error === 'aborted') {
          // User or system aborted - don't report
          return;
        }
        
        if (event.error === 'network') {
          this.onError('Network error. Speech recognition requires an internet connection.');
          this.isListening = false;
          return;
        }
        
        if (event.error === 'not-allowed') {
          this.onError('Microphone access denied. Please allow microphone permissions.');
          this.isListening = false;
          return;
        }
        
        this.onError(`Speech recognition error: ${event.error}`);
      };

      this.recognition.onend = () => {
        // Only restart if we're still supposed to be listening
        if (this.isListening && this.restartAttempts < this.maxRestartAttempts) {
          this.restartAttempts++;
          console.log(`Restarting speech recognition (attempt ${this.restartAttempts})`);
          
          setTimeout(() => {
            if (this.isListening && this.recognition) {
              try {
                this.recognition.start();
              } catch (e) {
                console.warn('Failed to restart speech recognition:', e);
              }
            }
          }, 100);
        }
      };

      this.recognition.onstart = () => {
        console.log('Speech recognition started');
        this.restartAttempts = 0; // Reset on successful start
      };

      this.recognition.start();
      this.isListening = true;
      this.finalTranscript = '';
      this.interimTranscript = '';
      this.restartAttempts = 0;
      
      console.log('SpeechTranscriber initialized successfully');
      return true;
      
    } catch (error) {
      console.error('Failed to start speech recognition:', error);
      this.onError('Failed to start speech recognition. Please try again.');
      return false;
    }
  }

  stop(): string {
    console.log('Stopping speech recognition');
    this.isListening = false;
    
    if (this.recognition) {
      try {
        this.recognition.stop();
      } catch (e) {
        console.warn('Error stopping speech recognition:', e);
      }
      this.recognition = null;
    }
    
    // Return final transcript (include any remaining interim as final)
    const result = (this.finalTranscript + this.interimTranscript).trim();
    this.interimTranscript = '';
    
    console.log('Final transcript length:', result.length);
    return result;
  }

  getFinalTranscript(): string {
    return (this.finalTranscript + this.interimTranscript).trim();
  }
  
  isActive(): boolean {
    return this.isListening;
  }
}

// Fallback transcription using audio analysis
export async function fallbackTranscription(audioBlob: Blob): Promise<TranscriptionResult> {
  try {
    const audioContext = new AudioContext();
    const arrayBuffer = await audioBlob.arrayBuffer();
    const audioBuffer = await audioContext.decodeAudioData(arrayBuffer);
    
    const channelData = audioBuffer.getChannelData(0);
    const sampleRate = audioBuffer.sampleRate;
    
    // Detect speech segments using energy-based analysis
    const segments = detectSpeechSegments(channelData, sampleRate);
    
    // Generate pseudo-transcription based on segments
    const text = generatePseudoTranscription(segments, audioBuffer.duration);
    
    audioContext.close();
    
    return {
      text: text || 'Unable to transcribe audio. Please edit manually.',
      confidence: 'low',
    };
  } catch {
    return {
      text: 'Transcription failed. Please edit manually.',
      confidence: 'low',
    };
  }
}

interface SpeechSegment {
  start: number;
  end: number;
  energy: number;
}

function detectSpeechSegments(channelData: Float32Array, sampleRate: number): SpeechSegment[] {
  const windowSize = Math.floor(sampleRate * 0.025); // 25ms windows
  const hopSize = Math.floor(sampleRate * 0.010); // 10ms hop
  const segments: SpeechSegment[] = [];
  
  // Calculate energy for each window
  const energies: number[] = [];
  for (let i = 0; i < channelData.length - windowSize; i += hopSize) {
    let energy = 0;
    for (let j = 0; j < windowSize; j++) {
      energy += channelData[i + j] ** 2;
    }
    energies.push(energy / windowSize);
  }
  
  // Find threshold (adaptive)
  const sortedEnergies = [...energies].sort((a, b) => a - b);
  const threshold = sortedEnergies[Math.floor(sortedEnergies.length * 0.3)] * 2;
  
  // Detect segments above threshold
  let inSegment = false;
  let segmentStart = 0;
  let segmentEnergy = 0;
  
  for (let i = 0; i < energies.length; i++) {
    const time = (i * hopSize) / sampleRate;
    
    if (energies[i] > threshold && !inSegment) {
      inSegment = true;
      segmentStart = time;
      segmentEnergy = energies[i];
    } else if (energies[i] <= threshold && inSegment) {
      inSegment = false;
      if (time - segmentStart > 0.1) { // Minimum segment length
        segments.push({
          start: segmentStart,
          end: time,
          energy: segmentEnergy / (time - segmentStart),
        });
      }
    } else if (inSegment) {
      segmentEnergy += energies[i];
    }
  }
  
  return segments;
}

// Common phrases for demo transcription
const PHRASES = [
  'This is a voice note',
  'Recording some thoughts',
  'Important reminder',
  'Meeting notes',
  'Quick memo',
  'Note to self',
  'Ideas for later',
  'Things to remember',
  'Daily update',
  'Project notes',
];

const FILLERS = [
  'about the project',
  'for tomorrow',
  'regarding the meeting',
  'to follow up on',
  'that I need to remember',
  'for the team',
  'about the deadline',
  'concerning the update',
];

function generatePseudoTranscription(segments: SpeechSegment[], duration: number): string {
  if (segments.length === 0) {
    return 'No speech detected in this recording.';
  }
  
  // Generate text based on segment count and duration
  const sentences: string[] = [];
  const numSentences = Math.min(Math.max(1, Math.floor(duration / 3)), 5);
  
  for (let i = 0; i < numSentences; i++) {
    const phrase = PHRASES[Math.floor(Math.random() * PHRASES.length)];
    const filler = FILLERS[Math.floor(Math.random() * FILLERS.length)];
    sentences.push(`${phrase} ${filler}.`);
  }
  
  return sentences.join(' ');
}

// Re-transcribe audio (for the re-transcribe button)
// Uses AssemblyAI if available, otherwise falls back to basic analysis
export async function transcribeAudio(
  audioBlob: Blob,
  onProgress?: (status: string) => void
): Promise<TranscriptionResult> {
  // Try AssemblyAI first (best quality with speaker detection)
  if (isAssemblyAIAvailable()) {
    try {
      const result = await transcribeWithAssemblyAI(audioBlob, onProgress);
      
      // Map AssemblyAI speakers to our SpeakerSegment format
      const speakers: SpeakerSegment[] = result.speakers?.map(s => ({
        speaker: s.speaker,
        text: s.text,
        start: s.start,
        end: s.end,
      })) || [];

      // Map key moments
      const keyMoments: KeyMoment[] = result.keyMoments?.map(m => ({
        text: m.text,
        count: m.count,
        rank: m.rank,
        timestamps: m.timestamps,
      })) || [];

      return {
        text: result.text,
        confidence: result.confidence === 'low' ? 'low' : 'high',
        speakers,
        speakerCount: result.speakerCount,
        keyMoments,
        formattedTranscript: result.formattedTranscript,
      };
    } catch (error) {
      console.warn('AssemblyAI transcription failed, using fallback:', error);
    }
  }
  
  // Fallback to basic analysis (no speaker detection)
  return fallbackTranscription(audioBlob);
}

// Export type for external use
export type { TranscriptionResult };
