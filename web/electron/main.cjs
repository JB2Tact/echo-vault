const { app, BrowserWindow, Menu, systemPreferences } = require('electron');
const path = require('path');

const isDev = process.env.NODE_ENV === 'development' || !app.isPackaged;
const isProd = !isDev;

// Request microphone permission on macOS
async function requestMicrophonePermission() {
  if (process.platform === 'darwin') {
    try {
      const status = await systemPreferences.getMediaAccessStatus('microphone');
      console.log('Microphone permission status:', status);
      
      if (status !== 'granted') {
        console.log('Requesting microphone permission...');
        const result = await systemPreferences.askForMediaAccess('microphone');
        console.log('Microphone permission result:', result);
        return result;
      }
      return true;
    } catch (error) {
      console.error('Error requesting microphone permission:', error);
      return false;
    }
  }
  return true; // Other platforms handle permissions differently
}

// Determine base path based on environment
const getBasePath = () => {
  if (isDev) {
    return path.join(__dirname, '..');
  } else {
    // In production, use app.getAppPath() which works with asar
    return app.getAppPath();
  }
};

let mainWindow;

function createWindow() {
  // Create the browser window
  mainWindow = new BrowserWindow({
    width: 1200,
    height: 800,
    minWidth: 800,
    minHeight: 600,
    backgroundColor: '#000000',
    titleBarStyle: 'hiddenInset', // macOS style title bar
    webPreferences: {
      nodeIntegration: false,
      contextIsolation: true,
      enableRemoteModule: false,
      sandbox: true,
      // Enable permissions for media access
      permissions: ['media'],
    },
    // icon: path.join(__dirname, '../build/icon.icns'), // Uncomment when icon is ready
  });

  // Load the app
  if (isDev) {
    // In development, load from Vite dev server
    mainWindow.loadURL('http://localhost:3000');
    // Open DevTools in development
    mainWindow.webContents.openDevTools();
  } else {
    // In production, load from the built files
    const basePath = getBasePath();
    const indexPath = path.join(basePath, 'dist', 'index.html');
    
    console.log('Production mode - loading from:', indexPath);
    console.log('Base path:', basePath);
    console.log('App path:', app.getAppPath());
    
    // Use loadFile which works with both asar and regular paths
    mainWindow.loadFile(indexPath).catch((error) => {
      console.error('Failed to load index.html:', error);
      console.error('Tried path:', indexPath);
      
      // Fallback: Try loading via URL with file protocol
      const fileUrl = `file://${indexPath}`;
      console.log('Trying file URL:', fileUrl);
      mainWindow.loadURL(fileUrl).catch((err) => {
        console.error('Failed to load via URL:', err);
        // Last resort: Show error page
        mainWindow.loadURL('data:text/html,<html><body style="font-family: system-ui; padding: 40px; background: #000; color: #fff; text-align: center;"><h1>Error: App files not found</h1><p>Path: ' + indexPath + '</p><p>Please rebuild the application.</p></body></html>');
      });
    });
  }

  // Create application menu
  const template = [
    {
      label: 'EchoVault',
      submenu: [
        { role: 'about', label: 'About EchoVault' },
        { type: 'separator' },
        { role: 'services', label: 'Services' },
        { type: 'separator' },
        { role: 'hide', label: 'Hide EchoVault' },
        { role: 'hideOthers', label: 'Hide Others' },
        { role: 'unhide', label: 'Show All' },
        { type: 'separator' },
        { role: 'quit', label: 'Quit EchoVault' },
      ],
    },
    {
      label: 'File',
      submenu: [
        { role: 'close', label: 'Close Window' },
      ],
    },
    {
      label: 'Edit',
      submenu: [
        { role: 'undo', label: 'Undo' },
        { role: 'redo', label: 'Redo' },
        { type: 'separator' },
        { role: 'cut', label: 'Cut' },
        { role: 'copy', label: 'Copy' },
        { role: 'paste', label: 'Paste' },
        { role: 'selectAll', label: 'Select All' },
      ],
    },
    {
      label: 'View',
      submenu: [
        { role: 'reload', label: 'Reload' },
        { role: 'forceReload', label: 'Force Reload' },
        { role: 'toggleDevTools', label: 'Toggle Developer Tools' },
        { type: 'separator' },
        { role: 'resetZoom', label: 'Actual Size' },
        { role: 'zoomIn', label: 'Zoom In' },
        { role: 'zoomOut', label: 'Zoom Out' },
        { type: 'separator' },
        { role: 'togglefullscreen', label: 'Toggle Full Screen' },
      ],
    },
    {
      label: 'Window',
      submenu: [
        { role: 'minimize', label: 'Minimize' },
        { role: 'zoom', label: 'Zoom' },
        { type: 'separator' },
        { role: 'front', label: 'Bring All to Front' },
      ],
    },
  ];

  const menu = Menu.buildFromTemplate(template);
  Menu.setApplicationMenu(menu);

  mainWindow.on('closed', () => {
    mainWindow = null;
  });
}

// This method will be called when Electron has finished initialization
app.whenReady().then(async () => {
  // Request microphone permission before creating window
  await requestMicrophonePermission();
  
  createWindow();

  app.on('activate', () => {
    // On macOS, re-create a window when dock icon is clicked
    if (BrowserWindow.getAllWindows().length === 0) {
      createWindow();
    }
  });
});

// Quit when all windows are closed, except on macOS
app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    app.quit();
  }
});

// Security and permissions: Handle all web contents events
app.on('web-contents-created', (event, contents) => {
  // Prevent new window creation
  contents.on('new-window', (navigationEvent, navigationUrl) => {
    navigationEvent.preventDefault();
  });
  
  // Handle permission requests (microphone, camera, etc.)
  contents.session.setPermissionRequestHandler((webContents, permission, callback, details) => {
    console.log('Permission requested:', permission, details);
    
    // Allow media permissions (microphone, camera)
    if (permission === 'media' || permission === 'microphone' || permission === 'camera') {
      console.log('Granting media permission');
      callback(true);
    } else {
      console.log('Denying permission:', permission);
      callback(false);
    }
  });
  
  // Handle permission checks
  contents.session.setPermissionCheckHandler((webContents, permission, requestingOrigin) => {
    console.log('Permission check:', permission, requestingOrigin);
    
    // Allow media permissions
    if (permission === 'media' || permission === 'microphone' || permission === 'camera') {
      return true;
    }
    return false;
  });
  
  // Catch crashes and errors
  contents.on('crashed', (event, killed) => {
    console.error('Renderer process crashed:', killed);
    // Optionally reload the window
    // if (mainWindow) mainWindow.reload();
  });
  
  contents.on('unresponsive', () => {
    console.warn('Renderer process unresponsive');
  });
  
  contents.on('responsive', () => {
    console.log('Renderer process responsive again');
  });
});

