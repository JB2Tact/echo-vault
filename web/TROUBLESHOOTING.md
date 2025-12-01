# Troubleshooting Guide

## App Won't Open / Shows Blank Screen

### Quick Fix:

1. **Rebuild the app:**
   ```bash
   cd web
   npm run build
   npm run electron:build:dir
   ```

2. **Check Console:**
   - Open the app
   - Go to View → Toggle Developer Tools
   - Check for errors in the Console tab

### Common Issues:

#### Issue: "Cannot find module" or "File not found"
**Fix:** The app files aren't being found correctly.

1. Verify dist folder exists:
   ```bash
   ls -la web/dist/index.html
   ```

2. Rebuild:
   ```bash
   cd web
   npm run build
   ```

3. Rebuild Electron app:
   ```bash
   npm run electron:build:dir
   ```

#### Issue: Blank white/black screen
**Fix:** The HTML file is loading but assets aren't found.

1. Check that assets folder exists:
   ```bash
   ls -la web/dist/assets/
   ```

2. The HTML should use relative paths (`./assets/...`) - this is already configured in `vite.config.ts`

3. Rebuild if needed:
   ```bash
   cd web
   npm run build
   npm run electron:build:dir
   ```

#### Issue: App crashes immediately
**Fix:** Check the error in Terminal.

1. Run Electron in dev mode to see errors:
   ```bash
   cd web
   npm run dev        # Terminal 1
   npm run electron:dev  # Terminal 2
   ```

2. Check for JavaScript errors in the Developer Tools console

## Testing the App

### Method 1: Test in Development Mode

```bash
cd web

# Terminal 1: Start dev server
npm run dev

# Terminal 2: Run Electron
npm run electron:dev
```

This will show you errors in the console and open DevTools automatically.

### Method 2: Check Console in Built App

1. Open the app
2. Go to **View → Toggle Developer Tools**
3. Check the **Console** tab for errors
4. Check the **Network** tab to see if files are loading

## Verification Steps

1. **Check files exist:**
   ```bash
   # Web build
   test -f web/dist/index.html && echo "✅ HTML exists"
   test -d web/dist/assets && echo "✅ Assets folder exists"
   
   # Electron app
   test -d web/dist/mac-arm64/EchoVault.app && echo "✅ App exists"
   ```

2. **Check Electron main file:**
   ```bash
   test -f web/electron/main.cjs && echo "✅ Main file exists"
   ```

3. **Rebuild everything:**
   ```bash
   cd web
   npm run build
   npm run electron:build:dir
   ```

## Common Error Messages

### "index.html not found"
- **Cause:** Path resolution issue
- **Fix:** Rebuild the app, ensure dist folder is created

### "Failed to load resource"
- **Cause:** Assets using wrong paths
- **Fix:** Vite config should have `base: './'` (already set)

### "Module not found"
- **Cause:** Missing dependencies
- **Fix:** Run `npm install` in the web folder

### Security/Certificate Errors
- **Cause:** App not code signed
- **Fix:** Right-click app → Open (first time only)

## Getting Help

If the app still doesn't work:

1. **Open Developer Tools:**
   - View → Toggle Developer Tools
   - Check Console for errors
   - Check Network tab for failed requests

2. **Run in dev mode:**
   ```bash
   cd web
   npm run electron:dev
   ```
   This shows all errors in the terminal

3. **Check these files:**
   - `web/dist/index.html` - Should exist
   - `web/dist/assets/` - Should contain JS and CSS files
   - `web/electron/main.cjs` - Should exist

4. **Try rebuilding:**
   ```bash
   cd web
   rm -rf dist dist/mac-arm64 node_modules/.cache
   npm run build
   npm run electron:build:dir
   ```

## Verify Everything Works

Run this checklist:

```bash
cd web

# 1. Build web app
npm run build
# ✅ Should complete without errors

# 2. Check dist folder
ls -la dist/index.html dist/assets/
# ✅ Files should exist

# 3. Build Electron app
npm run electron:build:dir
# ✅ Should create dist/mac-arm64/EchoVault.app

# 4. Verify app exists
test -d dist/mac-arm64/EchoVault.app && echo "✅ App built successfully"
```

## Still Not Working?

1. Check the specific error message
2. Run in dev mode to see detailed errors
3. Verify all files are in the correct locations
4. Try a clean rebuild:
   ```bash
   cd web
   rm -rf dist dist/mac-arm64 node_modules/.cache
   npm install
   npm run build
   npm run electron:build:dir
   ```

