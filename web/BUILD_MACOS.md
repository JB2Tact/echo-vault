# Building EchoVault for macOS

This guide will help you build EchoVault as a native macOS application using Electron.

## Prerequisites

1. **Node.js** (v18 or higher)
2. **npm** or **yarn**
3. **macOS** (for building macOS apps)

## Setup Steps

### 1. Install Dependencies

```bash
cd web
npm install
```

This will install:
- Electron (the desktop framework)
- electron-builder (for packaging the app)

### 2. Build the Web App

First, build the production version of your web app:

```bash
npm run build
```

This creates an optimized production build in the `dist/` folder.

### 3. Test Electron App (Development)

Before building, you can test the Electron app in development mode:

```bash
# Terminal 1: Start Vite dev server
npm run dev

# Terminal 2: Start Electron (in a new terminal)
npm run electron:dev
```

This will open the Electron window connected to your dev server.

### 4. Build macOS App

To build the macOS application:

```bash
npm run electron:build
```

This will:
1. Build the web app
2. Package it with Electron
3. Create a DMG installer file

The output will be in the `dist/` folder as `EchoVault-1.0.0.dmg` (or similar).

### 5. Build Without Installer (Faster Testing)

For faster iteration, you can build just the app directory:

```bash
npm run electron:build:dir
```

This creates the app bundle in `dist/mac/` without creating a DMG.

## App Icon

To add a custom app icon:

1. Create an `icon.icns` file (macOS icon format)
2. Place it in `web/build/icon.icns`
3. The build will automatically use it

You can create an `.icns` file from a PNG:
- Use online tools like [CloudConvert](https://cloudconvert.com/png-to-icns)
- Or use macOS's `iconutil` command:
  ```bash
  mkdir icon.iconset
  # Copy your PNG files in different sizes
  iconutil -c icns icon.iconset
  ```

## Distribution

### Code Signing (Optional)

For distribution outside the App Store, you may want to code sign your app:

1. Get an Apple Developer account
2. Add signing config to `package.json`:
   ```json
   "build": {
     "mac": {
       "identity": "Developer ID Application: Your Name"
     }
   }
   ```

### Notarization (Optional)

For macOS Gatekeeper compatibility:
1. Set up notarization credentials
2. Add notarization config to `package.json`

## Troubleshooting

### App won't start
- Check console logs: `npm run electron:dev` to see errors
- Ensure the web build completed successfully
- Verify `dist/index.html` exists

### Build fails
- Make sure you've run `npm run build` first
- Check that all dependencies are installed
- Clear `node_modules` and reinstall if needed

### Path issues
- Ensure you're running commands from the `web/` directory
- Check that `electron/main.js` exists

## File Structure

```
web/
├── electron/
│   └── main.js          # Electron main process
├── dist/                # Built web app (created by vite build)
├── build/               # Build resources (icons, etc.)
└── package.json         # Electron build config
```

## Next Steps

After building:
1. Test the `.app` bundle or DMG
2. Move to Applications folder
3. Distribute to users

## Resources

- [Electron Documentation](https://www.electronjs.org/docs)
- [electron-builder Documentation](https://www.electron.build/)
- [macOS App Distribution](https://developer.apple.com/distribute/)

