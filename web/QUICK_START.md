# Quick Start: Build macOS App

## Step 1: Install Dependencies

```bash
cd web
npm install
```

## Step 2: Build the macOS App

```bash
# Build and create DMG installer
npm run electron:build
```

That's it! The DMG file will be in the `dist/` folder.

## Testing Before Building

If you want to test the Electron app first:

**Terminal 1:**
```bash
npm run dev
```

**Terminal 2:**
```bash
npm run electron:dev
```

## What Gets Created

- **DMG file**: `dist/EchoVault-1.0.0.dmg` - Double-click to install
- **App bundle**: `dist/mac/EchoVault.app` - The actual application

## First Time Setup

On first run, you may need to:
1. Right-click the DMG/App and select "Open"
2. Or go to System Preferences > Security & Privacy and allow it

## Need Help?

See `BUILD_MACOS.md` for detailed documentation.

