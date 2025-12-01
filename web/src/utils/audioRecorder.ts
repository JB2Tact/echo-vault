export interface AudioRecorderCallbacks {
  onWaveformUpdate: (samples: number[]) => void;
  onDurationUpdate: (duration: number) => void;
  onError: (error: Error) => void;
}

export class AudioRecorder {
  private mediaRecorder: MediaRecorder | null = null;
  private audioContext: AudioContext | null = null;
  private analyser: AnalyserNode | null = null;
  private stream: MediaStream | null = null;
  private chunks: Blob[] = [];
  private startTime: number = 0;
  private animationFrameId: number | null = null;
  private durationIntervalId: number | null = null;
  private callbacks: AudioRecorderCallbacks;
  private isRecording: boolean = false;

  constructor(callbacks: AudioRecorderCallbacks) {
    this.callbacks = callbacks;
  }

  async start(): Promise<void> {
    try {
      // Check if mediaDevices is available
      if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
        throw new Error('Media devices API not available. Please ensure you have granted microphone permissions.');
      }

      // Request microphone access with error handling
      try {
        this.stream = await navigator.mediaDevices.getUserMedia({
          audio: {
            echoCancellation: true,
            noiseSuppression: true,
            sampleRate: 44100,
          },
        });
      } catch (permissionError: any) {
        console.error('Microphone permission error:', permissionError);
        
        if (permissionError.name === 'NotAllowedError' || permissionError.name === 'PermissionDeniedError') {
          throw new Error('Microphone permission denied. Please grant microphone access in System Preferences → Security & Privacy → Privacy → Microphone.');
        } else if (permissionError.name === 'NotFoundError') {
          throw new Error('No microphone found. Please connect a microphone and try again.');
        } else if (permissionError.name === 'NotReadableError') {
          throw new Error('Microphone is in use by another application. Please close other apps using the microphone.');
        } else {
          throw new Error(`Failed to access microphone: ${permissionError.message || 'Unknown error'}`);
        }
      }

      // Set up audio context for waveform analysis
      this.audioContext = new AudioContext();
      const source = this.audioContext.createMediaStreamSource(this.stream);
      this.analyser = this.audioContext.createAnalyser();
      this.analyser.fftSize = 256;
      source.connect(this.analyser);

      // Set up media recorder
      const mimeType = MediaRecorder.isTypeSupported('audio/webm;codecs=opus')
        ? 'audio/webm;codecs=opus'
        : 'audio/webm';
      
      this.mediaRecorder = new MediaRecorder(this.stream, { mimeType });
      this.chunks = [];

      this.mediaRecorder.ondataavailable = (event) => {
        if (event.data.size > 0) {
          this.chunks.push(event.data);
        }
      };

      this.mediaRecorder.onerror = () => {
        this.callbacks.onError(new Error('Recording error'));
      };

      // Start recording
      this.mediaRecorder.start(100); // Collect data every 100ms
      this.startTime = Date.now();
      this.isRecording = true;

      // Start waveform updates
      this.updateWaveform();

      // Start duration updates
      this.durationIntervalId = window.setInterval(() => {
        const duration = (Date.now() - this.startTime) / 1000;
        this.callbacks.onDurationUpdate(duration);
      }, 100);

    } catch (error) {
      console.error('AudioRecorder start error:', error);
      
      // Cleanup on error first
      this.cleanup();
      
      // Create user-friendly error message
      let errorMessage = 'Failed to start recording';
      if (error instanceof Error) {
        errorMessage = error.message;
      }
      
      // Set error in callbacks
      this.callbacks.onError(new Error(errorMessage));
      
      // Re-throw to let caller handle it
      throw error;
    }
  }

  private updateWaveform(): void {
    if (!this.analyser || !this.isRecording) return;

    const bufferLength = this.analyser.frequencyBinCount;
    const dataArray = new Uint8Array(bufferLength);
    this.analyser.getByteTimeDomainData(dataArray);

    // Convert to normalized samples (-1 to 1)
    const samples: number[] = [];
    for (let i = 0; i < bufferLength; i += 4) {
      const value = (dataArray[i] - 128) / 128;
      samples.push(value);
    }

    this.callbacks.onWaveformUpdate(samples);

    this.animationFrameId = requestAnimationFrame(() => this.updateWaveform());
  }

  async stop(): Promise<{ blob: Blob; duration: number; waveformData: number[] }> {
    return new Promise((resolve, reject) => {
      if (!this.mediaRecorder || this.mediaRecorder.state === 'inactive') {
        reject(new Error('No active recording'));
        return;
      }

      const duration = (Date.now() - this.startTime) / 1000;

      this.mediaRecorder.onstop = async () => {
        const blob = new Blob(this.chunks, { type: 'audio/webm' });
        const waveformData = await this.generateWaveformFromBlob(blob);
        
        this.cleanup();
        resolve({ blob, duration, waveformData });
      };

      this.isRecording = false;
      this.mediaRecorder.stop();
    });
  }

  cancel(): void {
    this.isRecording = false;
    
    if (this.mediaRecorder && this.mediaRecorder.state !== 'inactive') {
      this.mediaRecorder.stop();
    }
    
    this.cleanup();
    this.chunks = [];
  }

  private cleanup(): void {
    // Stop animation frame
    if (this.animationFrameId) {
      cancelAnimationFrame(this.animationFrameId);
      this.animationFrameId = null;
    }

    // Stop duration interval
    if (this.durationIntervalId) {
      clearInterval(this.durationIntervalId);
      this.durationIntervalId = null;
    }

    // Stop all tracks
    if (this.stream) {
      this.stream.getTracks().forEach(track => track.stop());
      this.stream = null;
    }

    // Close audio context
    if (this.audioContext && this.audioContext.state !== 'closed') {
      this.audioContext.close();
      this.audioContext = null;
    }

    this.analyser = null;
    this.mediaRecorder = null;
  }

  private async generateWaveformFromBlob(blob: Blob): Promise<number[]> {
    let audioContext: AudioContext | null = null;
    
    try {
      audioContext = new AudioContext();
      const arrayBuffer = await blob.arrayBuffer();
      const audioBuffer = await audioContext.decodeAudioData(arrayBuffer);
      
      const channelData = audioBuffer.getChannelData(0);
      const samples: number[] = [];
      const sampleSize = Math.floor(channelData.length / 100);
      
      for (let i = 0; i < 100; i++) {
        const start = i * sampleSize;
        const end = start + sampleSize;
        let sum = 0;
        
        for (let j = start; j < end; j++) {
          sum += Math.abs(channelData[j]);
        }
        
        samples.push(sum / sampleSize);
      }
      
      // Normalize
      const max = Math.max(...samples, 0.01);
      const normalized = samples.map(s => s / max);
      
      return normalized;
    } catch {
      // Return default waveform on error
      return Array(100).fill(0).map(() => Math.random() * 0.5 + 0.25);
    } finally {
      // Always close AudioContext to prevent memory leak
      if (audioContext && audioContext.state !== 'closed') {
        audioContext.close();
      }
    }
  }

  isActive(): boolean {
    return this.isRecording;
  }
}

// Generate waveform from existing audio blob
export async function generateWaveform(blob: Blob): Promise<number[]> {
  let audioContext: AudioContext | null = null;
  
  try {
    audioContext = new AudioContext();
    const arrayBuffer = await blob.arrayBuffer();
    const audioBuffer = await audioContext.decodeAudioData(arrayBuffer);
    
    const channelData = audioBuffer.getChannelData(0);
    const samples: number[] = [];
    const sampleSize = Math.floor(channelData.length / 100);
    
    for (let i = 0; i < 100; i++) {
      const start = i * sampleSize;
      const end = start + sampleSize;
      let sum = 0;
      
      for (let j = start; j < end; j++) {
        sum += Math.abs(channelData[j]);
      }
      
      samples.push(sum / sampleSize);
    }
    
    // Normalize
    const max = Math.max(...samples, 0.01);
    const normalized = samples.map(s => s / max);
    
    return normalized;
  } catch {
    return Array(100).fill(0).map(() => Math.random() * 0.5 + 0.25);
  } finally {
    // Always close AudioContext to prevent memory leak
    if (audioContext && audioContext.state !== 'closed') {
      audioContext.close();
    }
  }
}
