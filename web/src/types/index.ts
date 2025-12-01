// Speaker utterance from transcription
export interface SpeakerSegment {
  speaker: string;
  text: string;
  start: number;
  end: number;
}

// Key moment/highlight from transcription
export interface KeyMoment {
  text: string;
  count: number;
  rank: number;
  timestamps: Array<{ start: number; end: number }>;
}

// Bookmark/highlight in transcript
export interface Bookmark {
  id: string;
  timestamp: number; // seconds into audio
  label: string;
  type: 'important' | 'exam-tip' | 'question' | 'definition' | 'example';
  text?: string; // selected transcript text
  createdAt: string;
}

// Study session for playlist mode
export interface StudySession {
  id: string;
  name: string;
  noteIds: string[];
  category?: string;
  currentIndex: number;
  createdAt: string;
  lastStudiedAt?: string;
  completedAt?: string;
}

// Spaced repetition review data
export interface ReviewSchedule {
  noteId: string;
  nextReviewAt: string;
  interval: number; // days
  easeFactor: number; // SM-2 algorithm
  repetitions: number;
  lastReviewedAt?: string;
}

export interface Note {
  id: string;
  title: string;
  audioBlob: Blob | null;
  audioUrl: string | null;
  transcription: string;
  summary: string;
  tags: string[];
  folderId: string | null;
  category?: string; // AI-detected academic category
  difficulty?: 'beginner' | 'intermediate' | 'advanced';
  studyTime?: number; // estimated study time in minutes
  keyTopics?: string[]; // AI-extracted key topics
  duration: number;
  createdAt: string;
  updatedAt: string;
  waveformData: number[];
  isStarred: boolean;
  transcriptionConfidence: 'high' | 'low' | 'manual';
  // Enhanced transcription features
  speakers?: SpeakerSegment[]; // Speaker diarization data
  speakerCount?: number; // Number of unique speakers
  keyMoments?: KeyMoment[]; // Key phrases/moments
  formattedTranscript?: string; // Transcript with speaker labels
  // New features
  bookmarks?: Bookmark[]; // User-marked moments
  aiSuggestedTags?: string[]; // AI-suggested tags
  lastStudiedAt?: string; // For spaced repetition
  studyCount?: number; // Times studied
}

export interface Folder {
  id: string;
  name: string;
  createdAt: string;
}

export interface RecordingState {
  isRecording: boolean;
  isPaused: boolean;
  duration: number;
  waveformData: number[];
}

export interface PlaybackState {
  isPlaying: boolean;
  currentTime: number;
  duration: number;
}

export type TabType = 'audio' | 'transcription' | 'summary';

export interface SearchResult {
  note: Note;
  matches: {
    key: string;
    indices: [number, number][];
  }[];
}
