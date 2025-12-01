# EchoVault Setup Guide

## Quick Start

1. **Install dependencies:**
   ```bash
   npm install
   ```

2. **Start the Expo development server:**
   ```bash
   npx expo start
   ```

3. **Run on your device:**
   - Scan the QR code with Expo Go app (iOS/Android)
   - Or press `i` for iOS simulator, `a` for Android emulator
   - press `w` for web

4. **Paste API Keys into the settings icon 

## Assets Setup

The app requires placeholder images. Create or add these files in the `assets/` folder:

- `icon.png` - App icon (1024x1024)
- `splash.png` - Splash screen (1242x2436)
- `adaptive-icon.png` - Android adaptive icon (1024x1024)
- `favicon.png` - Web favicon (48x48)

For now, you can use any placeholder images or generate them using online tools.

## Features

✅ **Audio Recording** - High-quality recording with Expo AV
✅ **Local Storage** - AsyncStorage for all notes
✅ **Waveform Visualization** - Animated waveform display
✅ **Transcription** - Instant transcription
✅ **Smart Summarization** - Intelligent summary generation
✅ **Search** - Full-text search with Fuse.js
✅ **Folders & Tags** - Organize your notes
✅ **Starred Notes** - Mark important notes
✅ **Modern UI** - Smooth animations and gestures

## Project Structure

```
EchoVault/
├── App.js                 # Main app entry
├── src/
│   ├── components/        # Reusable UI components
│   ├── screens/          # Screen components
│   ├── hooks/            # Custom React hooks
│   ├── storage/          # Database and models
│   ├── theme/            # Colors and typography
│   ├── utils/            # Utility functions
│   └── navigation.js     # Navigation setup
└── assets/               # Images and assets
```

## Troubleshooting

- **Storage errors**: Make sure AsyncStorage is properly installed
- **Audio recording issues**: Check device permissions
- **Animation issues**: Ensure Reanimated and Gesture Handler are properly configured
- **Build errors**: Clear cache with `npx expo start -c`

## Notes

- All data is stored locally - no internet required
- Audio files are saved in the app's document directory
- The app uses a modern dark theme optimized for voice note workflows

