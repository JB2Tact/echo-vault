# EchoVault Web

A beautiful, offline-first voice note web application with instant transcription and smart summaries. Built with React, TypeScript, and a Netflix-inspired UI.

## Features

- 🎙️ **Voice Recording** - High-quality audio recording using Web Audio API
- 📝 **AssemblyAI Transcription** - Professional-grade speech-to-text (free tier: 100 hours)
- 🔄 **Fallback Transcription** - Web Speech API for real-time preview (Chrome/Edge)
- ✨ **Smart Summaries** - Extractive summarization algorithm
- 🔍 **Fuzzy Search** - Search across all note content with Fuse.js
- 💾 **Local Storage** - IndexedDB persistence for reliable offline storage
- 🎨 **Netflix-style UI** - Modern dark theme with smooth animations
- 📱 **Responsive Design** - Works on mobile, tablet, and desktop

## Quick Start

```bash
# Navigate to web directory
cd web

# Install dependencies
npm install

# Start development server
npm run dev

# Build for production
npm run build

# Preview production build
npm run preview
```

## AssemblyAI Setup (Recommended)

For the best transcription quality, add your AssemblyAI API key:

1. Get a free API key at [assemblyai.com/dashboard/signup](https://www.assemblyai.com/dashboard/signup)
2. Click the **Settings** icon (gear) in the app header
3. Paste your API key and click **Save**

**Free tier includes 100 hours of transcription** - no credit card required.

Without an API key, the app uses basic browser-based transcription which has lower accuracy.

## Browser Compatibility

| Feature | Chrome | Edge | Firefox | Safari |
|---------|--------|------|---------|--------|
| Audio Recording | ✅ | ✅ | ✅ | ✅ |
| AssemblyAI Transcription | ✅ | ✅ | ✅ | ✅ |
| Real-time Preview | ✅ | ✅ | ❌* | ❌* |
| IndexedDB Storage | ✅ | ✅ | ✅ | ✅ |

*Real-time transcription preview uses Web Speech API (Chrome/Edge only). Final transcription uses AssemblyAI in all browsers.

## Test Plan

### 1. Cancel Button Bug Fix

**Steps to reproduce (should NOT occur after fix):**
1. Click the Record button to open recording modal
2. Start recording
3. Click Cancel or press Escape
4. Verify:
   - Recording stops immediately
   - Modal closes
   - No error messages in console
   - Microphone indicator disappears from browser
   - Can start a new recording without issues

**Expected result:** Clean cancellation with no leftover resources.

### 2. Notes Persistence

**Steps to test:**
1. Record a new note (speak for 5-10 seconds)
2. Stop recording and let it save
3. Verify note appears in the home screen
4. Refresh the page (F5 or Cmd+R)
5. Verify:
   - Note is still visible
   - Audio plays correctly
   - Transcription is preserved
   - Summary is preserved

**Expected result:** Notes persist across page reloads.

### 3. Transcription

**Steps to test (Chrome/Edge):**
1. Start recording
2. Speak clearly: "This is a test recording for EchoVault"
3. Stop recording
4. Open the note and go to Transcription tab
5. Verify transcription matches spoken words

**Steps to test (Firefox/Safari - fallback):**
1. Start recording
2. Speak for 5-10 seconds
3. Stop recording
4. Verify transcription is generated (may not match exactly)
5. Note should show "low confidence" indicator
6. Click "Edit" to manually correct transcription

### 4. Three-Tab Note Detail

**Steps to test:**
1. Open any note
2. Verify three tabs: Audio, Transcription, Summary
3. Audio tab:
   - Play/pause works
   - Skip forward/backward works
   - Waveform shows progress
   - Download button works
4. Transcription tab:
   - Edit button enables editing
   - Save button persists changes
   - Re-transcribe button works
5. Summary tab:
   - Summary is displayed
   - Regenerate button creates new summary

### 5. UI/UX

**Verify:**
- [ ] Montserrat font is used throughout
- [ ] Dark gradient background
- [ ] Netflix red accent color (#E50914)
- [ ] Horizontal carousels scroll smoothly
- [ ] Cards have hover lift animation
- [ ] Floating record button pulses when recording
- [ ] Modals have backdrop blur
- [ ] Responsive on mobile viewport

## Project Structure

```
web/
├── public/
│   └── favicon.svg
├── src/
│   ├── components/       # React components
│   │   ├── Header.tsx
│   │   ├── Modal.tsx
│   │   ├── NoteCard.tsx
│   │   ├── NoteCarousel.tsx
│   │   ├── NoteDetail.tsx
│   │   ├── RecordButton.tsx
│   │   ├── RecordingModal.tsx
│   │   ├── SearchBar.tsx
│   │   ├── Tabs.tsx
│   │   └── Waveform.tsx
│   ├── hooks/            # Custom React hooks
│   │   ├── useAudioPlayer.ts
│   │   ├── useNotes.ts
│   │   └── useRecorder.ts
│   ├── styles/           # CSS styles
│   │   └── index.css
│   ├── types/            # TypeScript types
│   │   ├── index.ts
│   │   └── speech.d.ts
│   ├── utils/            # Utility functions
│   │   ├── audioRecorder.ts
│   │   ├── formatting.ts
│   │   ├── search.ts
│   │   ├── storage.ts
│   │   ├── summarization.ts
│   │   └── transcription.ts
│   ├── App.tsx           # Main app component
│   └── main.tsx          # Entry point
├── index.html
├── package.json
├── tailwind.config.js
├── tsconfig.json
├── vite.config.ts
├── CHANGELOG.md
└── README.md
```

## Tech Stack

- **React 18** - UI framework
- **TypeScript** - Type safety
- **Vite** - Build tool
- **TailwindCSS** - Styling
- **localforage** - IndexedDB wrapper
- **Fuse.js** - Fuzzy search
- **lucide-react** - Icons
- **@fontsource/montserrat** - Bundled font

## Known Limitations

1. **Real-time transcription** only works in Chrome and Edge (Web Speech API limitation)
2. **Audio format** is WebM (may not play in all media players outside browser)
3. **Storage** is browser-specific (notes don't sync across devices)
4. **Offline** - App works offline but requires initial load with internet

## Recommended Next Steps

1. Add folder organization UI
2. Add tag management
3. Add note export (JSON, text)
4. Add audio format conversion (WebM to MP3)
5. Add cloud sync option (optional)
6. Add keyboard shortcuts
7. Add dark/light theme toggle

## License

MIT
