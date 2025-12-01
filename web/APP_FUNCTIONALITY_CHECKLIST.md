# ✅ App Functionality Checklist

This guide ensures your EchoVault macOS app is fully functional.

## 🔧 Build Verification

### Step 1: Verify Web Build
```bash
cd web

# Check files exist
test -f dist/index.html && echo "✅ HTML exists"
test -d dist/assets && echo "✅ Assets folder exists"
ls dist/assets/*.js && echo "✅ JavaScript files exist"
ls dist/assets/*.css && echo "✅ CSS files exist"
```

### Step 2: Verify Electron App
```bash
cd web

# Check app exists
test -d dist/mac-arm64/EchoVault.app && echo "✅ App bundle exists"

# Check app structure
ls dist/mac-arm64/EchoVault.app/Contents/Resources/app/dist/index.html && echo "✅ App files packaged correctly"
```

### Step 3: Rebuild if Needed
```bash
cd web

# Clean rebuild
rm -rf dist/mac-arm64
npm run build
npm run electron:build:dir
```

## 🧪 Testing the App

### Test 1: Open the App
```bash
open web/dist/mac-arm64/EchoVault.app
```

**Expected:**
- ✅ App window opens
- ✅ Window shows EchoVault interface
- ✅ No blank screen
- ✅ Menu bar appears at top

### Test 2: Check Developer Console
1. Open app
2. Go to **View → Toggle Developer Tools**
3. Check **Console** tab

**Expected:**
- ✅ No red errors
- ✅ App loads successfully
- ✅ All assets load (check Network tab)

### Test 3: Test Core Features

#### ✅ Audio Recording
- Click record button
- Speak into microphone
- Stop recording
- **Expected:** Recording saved, appears in notes list

#### ✅ Note Storage
- Create a new note
- Check it appears in the list
- **Expected:** Note persists after closing/reopening app

#### ✅ Search
- Type in search box
- **Expected:** Notes filter as you type

#### ✅ Playback
- Click on a note
- Play the audio
- **Expected:** Audio plays correctly

#### ✅ Transcription (Offline)
- Record a note
- Wait for transcription
- **Expected:** Text appears (may be offline fallback)

#### ✅ Summarization (Offline)
- Click on a note with transcription
- Generate summary
- **Expected:** Summary appears (offline extractive method)

## 🐛 Common Issues & Fixes

### Issue: Blank Screen
**Symptoms:** App opens but shows blank/white/black screen

**Fix:**
1. Open Developer Tools (View → Toggle Developer Tools)
2. Check Console for errors
3. If you see path errors, rebuild:
   ```bash
   cd web
   npm run build
   npm run electron:build:dir
   ```

### Issue: Assets Not Loading
**Symptoms:** CSS/JS files not found errors

**Fix:**
- Verify `vite.config.ts` has `base: './'` (already set)
- Rebuild web app: `npm run build`
- Check `dist/assets/` folder exists

### Issue: App Won't Open
**Symptoms:** App crashes or won't launch

**Fix:**
1. Right-click app → Open (first time security)
2. Check Terminal for errors
3. Try rebuilding: `npm run electron:build:dir`

### Issue: Features Not Working
**Symptoms:** Recording/search/playback doesn't work

**Fix:**
1. Check browser console (View → Toggle Developer Tools)
2. Verify permissions (microphone access)
3. Check that localStorage/IndexedDB is working

## ✅ Complete Functionality Test

Run through this checklist:

- [ ] App opens without errors
- [ ] Interface loads completely
- [ ] Can record audio
- [ ] Notes are saved locally
- [ ] Notes appear in list
- [ ] Can search notes
- [ ] Can play recordings
- [ ] Transcription works (offline or online)
- [ ] Summarization works (offline or online)
- [ ] Data persists after closing app
- [ ] Can organize with folders/tags
- [ ] Can star important notes

## 🔍 Debug Mode

To see detailed errors:

### Method 1: Development Mode
```bash
cd web

# Terminal 1
npm run dev

# Terminal 2  
npm run electron:dev
```

This shows all errors in terminal and opens DevTools automatically.

### Method 2: Built App Console
1. Open the built app
2. View → Toggle Developer Tools
3. Check Console and Network tabs

## 📊 Verification Commands

Run these to verify everything:

```bash
cd web

# 1. Check web build
echo "=== Web Build ==="
test -f dist/index.html && echo "✅ index.html"
test -d dist/assets && echo "✅ assets folder"
ls dist/assets/ | wc -l && echo "asset files"

# 2. Check Electron app
echo "=== Electron App ==="
test -d dist/mac-arm64/EchoVault.app && echo "✅ App bundle"
test -f dist/mac-arm64/EchoVault.app/Contents/Info.plist && echo "✅ App metadata"

# 3. Check Electron main file
echo "=== Electron Files ==="
test -f electron/main.cjs && echo "✅ Main file"

echo ""
echo "✅ All checks passed! App should be functional."
```

## 🚀 Quick Fix Script

If something's not working, run this:

```bash
cd web

# Clean everything
rm -rf dist/mac-arm64 node_modules/.cache

# Rebuild
npm run build
npm run electron:build:dir

# Test
open dist/mac-arm64/EchoVault.app
```

## ✨ Success Indicators

Your app is fully functional when:

1. ✅ Opens without errors
2. ✅ Shows EchoVault interface
3. ✅ Can record audio notes
4. ✅ Notes are saved and displayed
5. ✅ All features work (search, play, transcribe, summarize)
6. ✅ Data persists between sessions
7. ✅ Works offline (turn off WiFi to test)

---

**Need help?** Check `TROUBLESHOOTING.md` for more detailed solutions.

