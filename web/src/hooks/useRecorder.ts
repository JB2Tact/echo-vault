import { useState, useRef, useCallback, useEffect } from 'react';
import { AudioRecorder } from '../utils/audioRecorder';
import { SpeechTranscriber, isSpeechRecognitionAvailable } from '../utils/transcription';

interface RecorderState {
  isRecording: boolean;
  duration: number;
  waveformData: number[];
  transcription: string;
  error: string | null;
}

interface RecorderResult {
  audioBlob: Blob;
  duration: number;
  waveformData: number[];
  transcription: string;
}

export function useRecorder() {
  const [state, setState] = useState<RecorderState>({
    isRecording: false,
    duration: 0,
    waveformData: [],
    transcription: '',
    error: null,
  });

  const recorderRef = useRef<AudioRecorder | null>(null);
  const transcriberRef = useRef<SpeechTranscriber | null>(null);
  const isCancelledRef = useRef(false);
  
  // Use ref to always have latest transcription (fixes stale closure issue)
  // Written in transcription callback, read in stopRecording
  const transcriptionRef = useRef('');
  void transcriptionRef; // Silence unused warning (ref IS used via .current)

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      if (recorderRef.current) {
        recorderRef.current.cancel();
      }
      if (transcriberRef.current) {
        transcriberRef.current.stop();
      }
    };
  }, []);

  const startRecording = useCallback(async (): Promise<void> => {
    try {
      isCancelledRef.current = false;
      setState(prev => ({ ...prev, error: null, transcription: '' }));

      console.log('Starting recording...');

      // Check if MediaRecorder is available
      if (typeof MediaRecorder === 'undefined') {
        throw new Error('MediaRecorder is not supported in this environment. Please use a modern browser.');
      }

      // Check if getUserMedia is available
      if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
        throw new Error('Media devices API not available. Please ensure microphone permissions are granted.');
      }

      // Initialize audio recorder
      recorderRef.current = new AudioRecorder({
        onWaveformUpdate: (samples) => {
          if (!isCancelledRef.current) {
            setState(prev => ({ ...prev, waveformData: samples }));
          }
        },
        onDurationUpdate: (duration) => {
          if (!isCancelledRef.current) {
            setState(prev => ({ ...prev, duration }));
          }
        },
        onError: (error) => {
          console.error('AudioRecorder error:', error);
          setState(prev => ({ ...prev, error: error.message, isRecording: false }));
        },
      });

      await recorderRef.current.start();
      console.log('Recording started successfully');
      setState(prev => ({ ...prev, isRecording: true }));

      // Start speech transcription if available
      if (isSpeechRecognitionAvailable()) {
        try {
          console.log('Starting speech transcription...');
          transcriberRef.current = new SpeechTranscriber(
            (text, isFinal) => {
              if (!isCancelledRef.current) {
                // Update both state and ref for fresh access in stopRecording
                transcriptionRef.current = text;
                setState(prev => ({ ...prev, transcription: text }));
                
                // Log progress for debugging
                if (isFinal && text.length > 0) {
                  console.log('Transcription updated (final):', text.substring(0, 50) + '...');
                }
              }
            },
            (error) => {
              console.warn('Transcription error:', error);
              // Set error but don't stop recording
              if (!isCancelledRef.current) {
                setState(prev => ({ 
                  ...prev, 
                  error: `Live transcription: ${error}` 
                }));
              }
            }
          );
          
          const started = transcriberRef.current.start();
          if (started) {
            console.log('Speech transcription started successfully');
          } else {
            console.warn('Speech transcription failed to start');
          }
        } catch (transcriptionError) {
          console.warn('Failed to start transcription, continuing without it:', transcriptionError);
          // Continue recording even if transcription fails
        }
      } else {
        console.log('Speech recognition not available in this browser');
      }
    } catch (error) {
      console.error('Failed to start recording:', error);
      const message = error instanceof Error ? error.message : 'Failed to start recording';
      setState(prev => ({ 
        ...prev, 
        error: message, 
        isRecording: false,
        waveformData: [],
        duration: 0
      }));
      
      // Clean up on error
      if (recorderRef.current) {
        try {
          recorderRef.current.cancel();
        } catch (cleanupError) {
          console.error('Error during cleanup:', cleanupError);
        }
        recorderRef.current = null;
      }
      
      throw error;
    }
  }, []);

  const stopRecording = useCallback(async (): Promise<RecorderResult | null> => {
    if (!recorderRef.current || isCancelledRef.current) {
      return null;
    }

    try {
      // Stop transcription
      let transcription = '';
      if (transcriberRef.current) {
        transcription = transcriberRef.current.stop();
        transcriberRef.current = null;
      }

      // Stop recording
      const result = await recorderRef.current.stop();
      recorderRef.current = null;

      // Get final transcription from ref (always fresh, no stale closure)
      const finalTranscription = transcription || transcriptionRef.current;
      
      // Reset ref for next recording
      transcriptionRef.current = '';

      setState(prev => ({
        ...prev,
        isRecording: false,
        duration: 0,
        waveformData: [],
        transcription: '', // Reset transcription state too
      }));

      return {
        audioBlob: result.blob,
        duration: result.duration,
        waveformData: result.waveformData,
        transcription: finalTranscription,
      };
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Failed to stop recording';
      setState(prev => ({ ...prev, error: message, isRecording: false }));
      return null;
    }
  }, []); // No dependencies needed - using refs

  const cancelRecording = useCallback((): void => {
    isCancelledRef.current = true;

    // Stop transcription
    if (transcriberRef.current) {
      transcriberRef.current.stop();
      transcriberRef.current = null;
    }

    // Cancel recording
    if (recorderRef.current) {
      recorderRef.current.cancel();
      recorderRef.current = null;
    }

    // Reset ref
    transcriptionRef.current = '';

    // Reset state
    setState({
      isRecording: false,
      duration: 0,
      waveformData: [],
      transcription: '',
      error: null,
    });
  }, []);

  const clearError = useCallback(() => {
    setState(prev => ({ ...prev, error: null }));
  }, []);

  return {
    isRecording: state.isRecording,
    duration: state.duration,
    waveformData: state.waveformData,
    transcription: state.transcription,
    error: state.error,
    startRecording,
    stopRecording,
    cancelRecording,
    clearError,
    isSpeechRecognitionAvailable: isSpeechRecognitionAvailable(),
  };
}
