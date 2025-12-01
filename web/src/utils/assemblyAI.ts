/**
 * AssemblyAI Transcription Service
 * 
 * Provides high-quality speech-to-text transcription.
 * Requires an API key from https://www.assemblyai.com/
 */

import { checkConnectivity, isOnline } from './network';

const ASSEMBLY_AI_API_URL = 'https://api.assemblyai.com/v2';

// Store API key in localStorage (user provides it)
const API_KEY_STORAGE_KEY = 'echovault_assemblyai_key';

export function getApiKey(): string | null {
  return localStorage.getItem(API_KEY_STORAGE_KEY);
}

export function setApiKey(key: string): void {
  localStorage.setItem(API_KEY_STORAGE_KEY, key);
}

export function clearApiKey(): void {
  localStorage.removeItem(API_KEY_STORAGE_KEY);
}

export function hasApiKey(): boolean {
  return !!getApiKey();
}

interface UploadResponse {
  upload_url: string;
}

interface TranscriptResponse {
  id: string;
  status: 'queued' | 'processing' | 'completed' | 'error';
  text?: string;
  error?: string;
  words?: Array<{
    text: string;
    start: number;
    end: number;
    confidence: number;
    speaker?: string;
  }>;
  confidence?: number;
  audio_duration?: number;
  // Speaker diarization
  utterances?: Array<{
    speaker: string;
    text: string;
    start: number;
    end: number;
    confidence: number;
    words: Array<{
      text: string;
      start: number;
      end: number;
      confidence: number;
    }>;
  }>;
  // Auto highlights (key moments)
  auto_highlights_result?: {
    status: 'success' | 'unavailable';
    results?: Array<{
      text: string;
      count: number;
      rank: number;
      timestamps: Array<{
        start: number;
        end: number;
      }>;
    }>;
  };
  // Sentiment analysis per sentence
  sentiment_analysis_results?: Array<{
    text: string;
    start: number;
    end: number;
    sentiment: 'POSITIVE' | 'NEGATIVE' | 'NEUTRAL';
    confidence: number;
  }>;
}

/**
 * Upload audio file to AssemblyAI with timeout
 */
async function uploadAudio(audioBlob: Blob, apiKey: string): Promise<string> {
  // Add timeout to prevent hung requests (2 minutes for large files)
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), 120000);

  try {
    const response = await fetch(`${ASSEMBLY_AI_API_URL}/upload`, {
      method: 'POST',
      headers: {
        'Authorization': apiKey,
        'Content-Type': 'application/octet-stream',
      },
      body: audioBlob,
      signal: controller.signal,
    });

    clearTimeout(timeoutId);

    if (!response.ok) {
      const error = await response.text();
      console.error('AssemblyAI upload failed:', response.status, error);
      
      if (response.status === 401) {
        throw new Error('Invalid API key. Please check your AssemblyAI API key in Settings.');
      } else if (response.status === 413) {
        throw new Error('Audio file too large. Please record a shorter note.');
      }
      
      throw new Error(`Upload failed: ${error}`);
    }

    const data: UploadResponse = await response.json();
    console.log('Audio uploaded successfully');
    return data.upload_url;
  } catch (error) {
    clearTimeout(timeoutId);
    
    if (error instanceof Error && error.name === 'AbortError') {
      throw new Error('Upload timed out. Please check your internet connection and try again.');
    }
    throw error;
  }
}

/**
 * Request transcription from AssemblyAI with enhanced features
 */
async function requestTranscription(
  audioUrl: string, 
  apiKey: string,
  options: {
    speakerDetection?: boolean;
    keyMoments?: boolean;
    sentimentAnalysis?: boolean;
  } = {}
): Promise<string> {
  const { speakerDetection = true, keyMoments = true, sentimentAnalysis = false } = options;
  
  const response = await fetch(`${ASSEMBLY_AI_API_URL}/transcript`, {
    method: 'POST',
    headers: {
      'Authorization': apiKey,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      audio_url: audioUrl,
      language_code: 'en',
      punctuate: true,
      format_text: true,
      // Speaker diarization - identifies different speakers
      speaker_labels: speakerDetection,
      // Auto highlights - extracts key phrases and moments
      auto_highlights: keyMoments,
      // Sentiment analysis (optional, costs more)
      sentiment_analysis: sentimentAnalysis,
    }),
  });

  if (!response.ok) {
    const error = await response.text();
    throw new Error(`Transcription request failed: ${error}`);
  }

  const data: TranscriptResponse = await response.json();
  console.log('Transcription requested with speaker detection:', speakerDetection, 'key moments:', keyMoments);
  return data.id;
}

/**
 * Poll for transcription result
 */
async function pollTranscription(
  transcriptId: string, 
  apiKey: string,
  onProgress?: (status: string) => void
): Promise<TranscriptResponse> {
  const maxAttempts = 60; // 5 minutes max
  let attempts = 0;

  while (attempts < maxAttempts) {
    const response = await fetch(`${ASSEMBLY_AI_API_URL}/transcript/${transcriptId}`, {
      headers: {
        'Authorization': apiKey,
      },
    });

    if (!response.ok) {
      throw new Error('Failed to get transcription status');
    }

    const data: TranscriptResponse = await response.json();

    if (data.status === 'completed') {
      return data;
    }

    if (data.status === 'error') {
      throw new Error(data.error || 'Transcription failed');
    }

    onProgress?.(data.status);
    
    // Wait 5 seconds before polling again
    await new Promise(resolve => setTimeout(resolve, 5000));
    attempts++;
  }

  throw new Error('Transcription timed out');
}

// Speaker utterance for diarized transcription
export interface SpeakerUtterance {
  speaker: string;
  text: string;
  start: number;
  end: number;
  confidence: number;
}

// Key moment/highlight from the audio
export interface KeyMoment {
  text: string;
  count: number;
  rank: number;
  timestamps: Array<{ start: number; end: number }>;
}

// Word-level transcription data
export interface TranscriptionWord {
  text: string;
  start: number;
  end: number;
  confidence: number;
  speaker?: string;
}

export interface TranscriptionResult {
  text: string;
  confidence: 'high' | 'medium' | 'low';
  words?: TranscriptionWord[];
  duration?: number;
  // Enhanced features
  speakers?: SpeakerUtterance[];
  speakerCount?: number;
  keyMoments?: KeyMoment[];
  formattedTranscript?: string; // Transcript with speaker labels
}

/**
 * Format transcript with speaker labels for display
 */
function formatTranscriptWithSpeakers(utterances: TranscriptResponse['utterances']): string {
  if (!utterances || utterances.length === 0) return '';
  
  return utterances.map(u => {
    const speakerLabel = `Speaker ${u.speaker.replace('speaker_', '').toUpperCase()}`;
    return `**${speakerLabel}:** ${u.text}`;
  }).join('\n\n');
}

/**
 * Count unique speakers in utterances
 */
function countSpeakers(utterances: TranscriptResponse['utterances']): number {
  if (!utterances) return 0;
  const uniqueSpeakers = new Set(utterances.map(u => u.speaker));
  return uniqueSpeakers.size;
}

/**
 * Transcribe audio using AssemblyAI with enhanced features
 */
export async function transcribeWithAssemblyAI(
  audioBlob: Blob,
  onProgress?: (status: string) => void,
  options?: {
    speakerDetection?: boolean;
    keyMoments?: boolean;
  }
): Promise<TranscriptionResult> {
  const apiKey = getApiKey();
  
  if (!apiKey) {
    throw new Error('AssemblyAI API key not configured. Please add your API key in Settings.');
  }

  // Check network connectivity
  if (!isOnline()) {
    throw new Error('No internet connection. Please check your network and try again.');
  }

  // Verify actual connectivity
  const hasConnectivity = await checkConnectivity();
  if (!hasConnectivity) {
    console.warn('Network connectivity check failed, attempting API call anyway...');
  }

  onProgress?.('uploading');
  console.log('Uploading audio to AssemblyAI...');

  // Upload audio
  const audioUrl = await uploadAudio(audioBlob, apiKey);
  
  onProgress?.('processing');
  console.log('Processing transcription with speaker detection and key moments...');

  // Request transcription with enhanced features
  const transcriptId = await requestTranscription(audioUrl, apiKey, {
    speakerDetection: options?.speakerDetection ?? true,
    keyMoments: options?.keyMoments ?? true,
  });

  // Poll for result
  const result = await pollTranscription(transcriptId, apiKey, onProgress);

  // Determine confidence level
  let confidence: 'high' | 'medium' | 'low' = 'high';
  if (result.confidence !== undefined) {
    if (result.confidence < 0.7) confidence = 'low';
    else if (result.confidence < 0.85) confidence = 'medium';
  }

  // Process speaker utterances
  const speakers: SpeakerUtterance[] = result.utterances?.map(u => ({
    speaker: u.speaker,
    text: u.text,
    start: u.start,
    end: u.end,
    confidence: u.confidence,
  })) || [];

  // Process key moments/highlights
  const keyMoments: KeyMoment[] = result.auto_highlights_result?.results?.map(h => ({
    text: h.text,
    count: h.count,
    rank: h.rank,
    timestamps: h.timestamps,
  })) || [];

  // Format transcript with speaker labels
  const formattedTranscript = formatTranscriptWithSpeakers(result.utterances);

  console.log('Transcription complete:', {
    textLength: result.text?.length || 0,
    speakerCount: countSpeakers(result.utterances),
    keyMomentsCount: keyMoments.length,
  });

  return {
    text: result.text || '',
    confidence,
    words: result.words as TranscriptionWord[],
    duration: result.audio_duration,
    speakers,
    speakerCount: countSpeakers(result.utterances),
    keyMoments,
    formattedTranscript: formattedTranscript || undefined,
  };
}

/**
 * Check if AssemblyAI is available (has API key)
 */
export function isAssemblyAIAvailable(): boolean {
  return hasApiKey();
}
