# Changelog

## [1.0.0] - 2024-11-24

### Complete Rebuild - React + TypeScript + Vite Web Application

This is a complete rebuild of EchoVault as a modern web application with FAANG-level Netflix-style UI.

### Added

#### Core Infrastructure
- **`package.json`** - Project configuration with all dependencies (React 18, TypeScript, Vite, TailwindCSS, localforage, fuse.js, lucide-react)
- **`vite.config.ts`** - Vite configuration for development and production builds
- **`tsconfig.json`** - TypeScript configuration with strict mode
- **`tailwind.config.js`** - TailwindCSS configuration with custom Netflix-style colors and animations
- **`postcss.config.js`** - PostCSS configuration for TailwindCSS
- **`index.html`** - HTML entry point

#### Types
- **`src/types/index.ts`** - TypeScript interfaces for Note, Folder, RecordingState, PlaybackState, SearchResult
- **`src/types/speech.d.ts`** - Web Speech API type declarations

#### Storage (IndexedDB via localforage)
- **`src/utils/storage.ts`** - Complete CRUD operations for notes and folders using IndexedDB
  - Separate stores for notes metadata and audio blobs
  - Automatic audio URL management
  - Reliable persistence across page reloads

#### Audio Recording
- **`src/utils/audioRecorder.ts`** - Web Audio API recorder class
  - MediaRecorder for audio capture
  - Real-time waveform analysis via AnalyserNode
  - Proper cleanup of AudioContext and MediaStream
  - Waveform generation from audio blobs

#### Transcription
- **`src/utils/transcription.ts`** - Dual transcription system
  - Primary: Web Speech API (SpeechRecognition) for real-time transcription in Chrome/Edge
  - Fallback: Energy-based speech segmentation with pseudo-transcription
  - Confidence tracking for low-quality transcriptions
  - Re-transcribe functionality

#### Summarization
- **`src/utils/summarization.ts`** - Extractive summarization algorithm
  - Term frequency scoring
  - Position-based weighting
  - Sentence length normalization
  - Regenerate summary option

#### Search
- **`src/utils/search.ts`** - Fuse.js fuzzy search
  - Searches across title, transcription, summary, and tags
  - Match highlighting support
  - Real-time filtering

#### Formatting
- **`src/utils/formatting.ts`** - Utility functions
  - Duration formatting (MM:SS, HH:MM:SS)
  - Relative time formatting
  - Text truncation
  - Auto title generation

#### React Hooks
- **`src/hooks/useNotes.ts`** - Notes state management
  - Load, save, update, delete notes
  - Star/unstar functionality
  - Filtered note lists (starred, recent, long)
  
- **`src/hooks/useRecorder.ts`** - Recording state management
  - Start/stop/cancel recording
  - Real-time waveform and duration updates
  - Integrated speech transcription
  - Proper cleanup on cancel (fixes Cancel button bug)

- **`src/hooks/useAudioPlayer.ts`** - Audio playback
  - Play/pause/seek
  - Skip forward/backward
  - Download audio

#### UI Components
- **`src/components/Waveform.tsx`** - SVG waveform visualization
  - Animated bars during recording
  - Progress indicator for playback
  - Click-to-seek support

- **`src/components/NoteCard.tsx`** - Netflix-style note cards
  - Waveform preview background
  - Gradient overlay
  - Star button
  - Duration badge
  - Hover animations

- **`src/components/NoteCarousel.tsx`** - Horizontal scrolling carousel
  - Netflix-style row layout
  - Navigation arrows
  - Touch-friendly scrolling

- **`src/components/RecordButton.tsx`** - Animated record button
  - Pulse animation when recording
  - Floating variant for home screen

- **`src/components/SearchBar.tsx`** - Search input
  - Focus state styling
  - Clear button

- **`src/components/Modal.tsx`** - Reusable modal component
  - Backdrop blur
  - Escape key support
  - Multiple sizes

- **`src/components/Tabs.tsx`** - Tab navigation
  - Animated indicator
  - Accessible ARIA attributes

- **`src/components/RecordingModal.tsx`** - Recording interface
  - Live waveform display
  - Duration counter
  - Real-time transcription preview
  - Title input
  - Proper cancel handling (releases all resources)

- **`src/components/NoteDetail.tsx`** - Note detail view with 3 tabs
  - Audio tab: waveform, playback controls, download
  - Transcription tab: view/edit, re-transcribe
  - Summary tab: view, regenerate

- **`src/components/Header.tsx`** - App header
  - Logo
  - Search bar
  - Folders button

- **`src/App.tsx`** - Main application
  - Netflix-style home layout
  - Carousels for starred, recent, long notes
  - All notes grid
  - Search results view
  - Onboarding modal

#### Styles
- **`src/styles/index.css`** - Global styles
  - Montserrat font imports
  - TailwindCSS directives
  - Custom animations (pulse, fade, scale)
  - Custom scrollbar
  - Focus states
  - Card hover effects

#### Assets
- **`public/favicon.svg`** - App favicon

### Fixed

1. **Cancel Button Bug** (Critical)
   - Root cause: AudioContext and MediaStream not being properly released
   - Fix: Added comprehensive cleanup in `AudioRecorder.cancel()` and `useRecorder.cancelRecording()`
   - Cleanup includes: stopping all tracks, closing AudioContext, clearing intervals, resetting state
   - No leftover timers or pending operations after cancel

2. **Notes Persistence**
   - Root cause: localStorage limitations for binary data
   - Fix: Migrated to IndexedDB via localforage with separate stores for metadata and audio blobs
   - Notes now persist reliably across page reloads

3. **Transcription Reliability**
   - Added Web Speech API support for real-time transcription
   - Added fallback transcription for unsupported browsers
   - Added confidence tracking and manual edit support

### Design Specifications Met

- ✅ Montserrat font (400, 500, 600, 700 weights)
- ✅ Black background with gradient (#1a1a1a → #0d0d0d → #000)
- ✅ Netflix red accent (#E50914)
- ✅ Card dimensions: 220x140px (carousel), responsive grid
- ✅ Horizontal carousels with smooth scrolling
- ✅ Card hover lift animation
- ✅ Floating record button with pulse
- ✅ Three-tab note detail layout
- ✅ Responsive design (mobile, tablet, desktop)
- ✅ Keyboard accessibility
- ✅ ARIA labels and semantic HTML
