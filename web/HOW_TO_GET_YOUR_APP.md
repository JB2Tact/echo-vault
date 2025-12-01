# 📱 How to Get Your EchoVault macOS App

## 🎯 Quick Summary

Your EchoVault web app has been transformed into a **native macOS desktop application** that works **100% offline**. Everything is already built and ready to use!

## ✅ What Was Done

1. **✅ Electron Setup** - Configured native macOS app framework
2. **✅ App Built** - Created production-ready macOS application
3. **✅ Offline Features** - All core features work without internet
4. **✅ Local Storage** - All your notes stay on your Mac

## 📦 Where Is Your App?

Your macOS app is located here:
```
web/dist/mac-arm64/EchoVault.app
```

## 🚀 How to Open/Run the App

### Method 1: Double-Click (Easiest)

1. Open **Finder**
2. Navigate to: `Desktop/EchoVault/web/dist/mac-arm64/`
3. Find `EchoVault.app`
4. **Double-click** it to open!

### Method 2: Terminal Command

Open Terminal and run:
```bash
open ~/Desktop/EchoVault/web/dist/mac-arm64/EchoVault.app
```

Or if you're in the EchoVault folder:
```bash
open web/dist/mac-arm64/EchoVault.app
```

### Method 3: Drag to Applications (Recommended)

1. Open Finder
2. Go to: `Desktop/EchoVault/web/dist/mac-arm64/`
3. **Drag** `EchoVault.app` to your **Applications** folder
4. Open it from Applications (like any other Mac app)

## ⚠️ First Time Opening

If you see a security warning:
1. macOS may say the app is from an unidentified developer
2. **Right-click** on `EchoVault.app`
3. Select **"Open"**
4. Click **"Open"** in the security dialog
5. The app will now open normally!

## 💾 Create Installer (Optional)

If you want to create a DMG installer file (easier to share):

```bash
cd ~/Desktop/EchoVault/web
npm run electron:build
```

This creates a DMG file at: `web/dist/EchoVault-1.0.0.dmg`

Then you can:
- Double-click the DMG to mount it
- Drag EchoVault to Applications
- Share the DMG file with others

## 🔒 What Works Offline?

**Everything!** The app works completely offline:

✅ Record audio notes  
✅ Store all notes locally  
✅ Search through your notes  
✅ Organize with folders & tags  
✅ Play back recordings  
✅ Transcribe (offline fallback)  
✅ Summarize (offline fallback)  

**Internet is optional** - only needed for:
- Gemini API summaries (better quality, but has offline fallback)
- AssemblyAI transcription (better quality, but has offline fallback)

## 📂 Where Is My Data Stored?

All your notes are saved locally on your Mac:
- **Location**: `~/Library/Application Support/echovault-web/`
- **Format**: IndexedDB (browser storage)
- **Privacy**: Your data never leaves your Mac!

## 🎨 Customization

### Add App Icon

Currently using default Electron icon. To add custom icon:

1. Create `icon.icns` file (see `web/build/README.md`)
2. Place in `web/build/icon.icns`
3. Rebuild: `npm run electron:build`

## 🆘 Troubleshooting

### "App is damaged" or won't open
- **Right-click** → **Open** → Click **Open** in dialog
- Or: System Preferences → Security & Privacy → Allow

### Can't find the app
```bash
# In Terminal, find it:
find ~/Desktop/EchoVault -name "EchoVault.app"
```

### Want to move it
Just drag `EchoVault.app` to Applications folder (or anywhere you want)

### Want to delete it
Just drag to Trash like any other app

## 📋 Quick Commands Reference

```bash
# Open the app
open ~/Desktop/EchoVault/web/dist/mac-arm64/EchoVault.app

# Create DMG installer
cd ~/Desktop/EchoVault/web
npm run electron:build

# Development mode (for testing)
cd ~/Desktop/EchoVault/web
npm run dev              # Terminal 1
npm run electron:dev     # Terminal 2
```

## ✨ That's It!

Your app is ready to use right now:
1. Go to `Desktop/EchoVault/web/dist/mac-arm64/`
2. Double-click `EchoVault.app`
3. Start recording notes!

**Enjoy your offline-first voice note app!** 🎤✨

