# Fixing App Crash After Recording

## Problem
The app crashes after clicking the record button.

## Root Cause
The crash is likely caused by:
1. Missing microphone permissions in Electron
2. Unhandled errors in the audio recording flow
3. Permission denial causing uncaught exceptions

## Fixes Applied

### 1. ✅ Microphone Permission Request
- Added automatic microphone permission request on app startup
- Added macOS-specific permission handling
- Configured Info.plist with microphone usage description

### 2. ✅ Better Error Handling
- Added comprehensive error handling in AudioRecorder
- Added error handling in useRecorder hook
- Added error display in RecordingModal
- Errors are now displayed as messages instead of crashing

### 3. ✅ Permission Handlers
- Added permission request handler in Electron
- Added permission check handler
- Automatically grants media permissions

## Testing

1. **Open the app:**
   ```bash
   open web/dist/mac-arm64/EchoVault.app
   ```

2. **Check for permission prompt:**
   - macOS should ask for microphone permission
   - Click "Allow" when prompted

3. **Try recording:**
   - Click record button
   - Should NOT crash
   - If permission denied, shows error message instead

## If It Still Crashes

1. **Check Console:**
   - View → Toggle Developer Tools
   - Check Console tab for errors

2. **Check Permissions:**
   - System Preferences → Security & Privacy → Privacy → Microphone
   - Make sure EchoVault is checked

3. **Rebuild the app:**
   ```bash
   cd web
   npm run build
   npm run electron:build:dir
   ```

4. **Test in dev mode:**
   ```bash
   cd web
   npm run dev        # Terminal 1
   npm run electron:dev  # Terminal 2
   ```
   This shows detailed errors

## Error Messages

The app now shows helpful error messages instead of crashing:

- **Permission denied**: "Microphone permission denied. Please grant microphone access..."
- **No microphone**: "No microphone found..."
- **In use**: "Microphone is in use by another application..."
- **Other errors**: Shows the specific error message

These appear in a red error banner in the recording modal.

## What Changed

1. **electron/main.cjs:**
   - Added `requestMicrophonePermission()` function
   - Added permission handlers
   - Added crash prevention handlers

2. **web/src/utils/audioRecorder.ts:**
   - Better error handling for getUserMedia
   - Specific error messages for different failure types
   - Proper cleanup on error

3. **web/src/hooks/useRecorder.ts:**
   - Better error handling
   - Checks for MediaRecorder availability
   - Graceful degradation

4. **web/src/components/RecordingModal.tsx:**
   - Displays errors in UI instead of crashing
   - Allows user to retry after error

5. **web/package.json:**
   - Added NSMicrophoneUsageDescription to Info.plist

## Verification

After rebuilding, the app should:
- ✅ Request microphone permission on startup
- ✅ Show error messages instead of crashing
- ✅ Allow retry after errors
- ✅ Work properly once permissions are granted

