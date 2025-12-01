# EchoVault Offline Functionality

EchoVault is designed to work **fully offline** with all core features available without an internet connection.

## ✅ Fully Offline Features

### 1. **Audio Recording**
- ✅ **100% Offline** - Records audio directly to local storage
- Uses browser's native MediaRecorder API
- Audio stored in IndexedDB (localforage) - no upload required
- Works completely offline

### 2. **Local Storage**
- ✅ **100% Offline** - All data stored locally
- Notes, transcriptions, summaries stored in IndexedDB
- Audio files stored in IndexedDB (localforage)
- Folders, tags, and metadata stored locally
- No cloud sync required

### 3. **Search & Organization**
- ✅ **100% Offline** - Full-text search works offline
- Uses Fuse.js for client-side search
- Search through all notes, transcriptions, and summaries
- Filter by folders, tags, starred status

### 4. **Audio Playback**
- ✅ **100% Offline** - Play recordings without internet
- Audio files stored locally
- Full playback controls (play, pause, seek, skip)

### 5. **Transcription** (with offline fallback)
- ✅ **Offline Fallback Available**
  - Primary: Web Speech API (requires internet for some browsers)
  - Fallback: Audio analysis-based transcription (100% offline)
  - Alternative: AssemblyAI API (requires internet + API key)

### 6. **Summarization** (with offline fallback)
- ✅ **Offline Fallback Available**
  - Primary: Gemini API (requires internet + API key)
  - Fallback: Extractive summarization (100% offline)
  - Works by extracting key sentences from transcription

## 🔄 Online-Optional Features

These features work **better** with internet but have offline fallbacks:

### Transcription Options

1. **Web Speech API** (Recommended for offline-first)
   - Works in most modern browsers
   - Some browsers require internet connection
   - Real-time transcription during recording
   - Falls back to offline analysis if unavailable

2. **AssemblyAI** (Requires internet + API key)
   - Higher accuracy
   - Requires internet connection
   - Falls back to offline analysis if unavailable

3. **Offline Analysis** (100% offline)
   - Always available
   - Generates basic transcription based on audio analysis
   - Lower accuracy but fully functional

### Summarization Options

1. **Gemini API** (Requires internet + API key)
   - AI-powered intelligent summaries
   - Bullet points optimized for readability
   - Falls back to extractive summarization if unavailable

2. **Extractive Summarization** (100% offline)
   - Always available
   - Extracts key sentences from transcription
   - Uses term frequency analysis
   - Works completely offline

## 📦 Data Storage

All data is stored locally in your browser/Electron app:

- **Notes**: IndexedDB (via localforage)
- **Audio Files**: IndexedDB (via localforage)
- **Settings**: localStorage
- **API Keys**: localStorage (optional, for online features)

**Your data never leaves your device unless you explicitly use online features.**

## 🔒 Privacy & Security

- ✅ **No cloud storage** - Everything is local
- ✅ **No data collection** - Your notes stay on your device
- ✅ **API keys optional** - Core features work without them
- ✅ **Offline-first architecture** - Built for privacy

## 🚀 Getting Started Offline

1. **No setup required** - Just start using the app
2. **Record audio** - Works immediately offline
3. **Add transcriptions** - Use offline analysis or Web Speech API
4. **Generate summaries** - Uses offline extractive summarization
5. **Search & organize** - All features work offline

## 💡 Tips for Best Offline Experience

1. **For Transcription:**
   - Use Web Speech API if available in your browser
   - Or rely on offline analysis (always works)
   - Add AssemblyAI API key only if you want higher accuracy

2. **For Summarization:**
   - Extractive summarization works great offline
   - Add Gemini API key only if you want AI-powered summaries
   - The offline fallback extracts the most important sentences

3. **Data Backup:**
   - Export notes if you want to back them up
   - All data is in IndexedDB - you can access it via browser DevTools
   - For Electron app: data is stored in app's user data directory

## 🔧 Technical Details

### Storage Implementation
- Uses `localforage` library for IndexedDB access
- Provides localStorage-like API with larger storage capacity
- Automatically handles storage quota and fallbacks

### Offline Detection
- The app works regardless of network status
- Online features gracefully degrade to offline fallbacks
- No network checks required - fallbacks are automatic

### Browser Compatibility
- Modern browsers with IndexedDB support
- Chrome, Firefox, Safari, Edge all supported
- Electron app works across all platforms

## ❓ FAQ

**Q: Do I need internet to use EchoVault?**
A: No! Core features work 100% offline. Internet is only needed for optional API features.

**Q: What happens if I'm offline and try to use Gemini/AssemblyAI?**
A: The app automatically falls back to offline alternatives (extractive summarization, offline transcription).

**Q: Where is my data stored?**
A: All data is stored locally in IndexedDB (browser storage). In Electron app, it's in the app's user data directory.

**Q: Can I export my notes?**
A: Yes, you can export notes. Data is accessible via browser DevTools or Electron app's data directory.

**Q: What's the difference between online and offline features?**
A: Online features (Gemini/AssemblyAI) provide higher quality but require internet. Offline features work everywhere but have slightly lower accuracy.

---

**EchoVault: Your notes, your device, your privacy. Always offline-first.** 🔒

