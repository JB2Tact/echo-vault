const { contextBridge, ipcRenderer } = require('electron');

// Expose protected methods to the renderer process
contextBridge.exposeInMainWorld('electron', {
  // App info
  getAppPath: () => ipcRenderer.invoke('get-app-path'),
  
  // Platform detection
  platform: process.platform,
  isMac: process.platform === 'darwin',
  
  // Listen for menu events
  onOpenSettings: (callback) => {
    ipcRenderer.on('open-settings', callback);
  },
  onNewRecording: (callback) => {
    ipcRenderer.on('new-recording', callback);
  },
  
  // Remove listeners
  removeAllListeners: (channel) => {
    ipcRenderer.removeAllListeners(channel);
  },
});
