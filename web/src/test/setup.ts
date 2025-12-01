import '@testing-library/jest-dom';

// Mock IndexedDB for tests
import 'fake-indexeddb/auto';

// Mock MediaRecorder
class MockMediaRecorder {
  state = 'inactive';
  ondataavailable: ((e: { data: Blob }) => void) | null = null;
  onstop: (() => void) | null = null;
  onerror: ((e: Error) => void) | null = null;

  start() {
    this.state = 'recording';
  }

  stop() {
    this.state = 'inactive';
    if (this.ondataavailable) {
      this.ondataavailable({ data: new Blob(['test'], { type: 'audio/webm' }) });
    }
    if (this.onstop) {
      this.onstop();
    }
  }

  static isTypeSupported() {
    return true;
  }
}

global.MediaRecorder = MockMediaRecorder as unknown as typeof MediaRecorder;

// Mock AudioContext
class MockAudioContext {
  state = 'running';
  createAnalyser() {
    return {
      fftSize: 256,
      frequencyBinCount: 128,
      getByteTimeDomainData: () => {},
    };
  }
  createMediaStreamSource() {
    return { connect: () => {} };
  }
  close() {
    this.state = 'closed';
  }
}

global.AudioContext = MockAudioContext as unknown as typeof AudioContext;

// Mock navigator.mediaDevices
Object.defineProperty(navigator, 'mediaDevices', {
  value: {
    getUserMedia: async () => ({
      getTracks: () => [{ stop: () => {} }],
    }),
  },
});
