const { contextBridge, ipcRenderer } = require('electron');

// ─── API exposée au renderer React de manière sécurisée ────────────────────────
contextBridge.exposeInMainWorld('electronAPI', {
  // Base de données
  db: {
    load: () => ipcRenderer.invoke('db:load'),
    save: (buffer) => ipcRenderer.invoke('db:save', buffer),
  },
  // Fichiers
  file: {
    exportCSV: (filename, content) =>
      ipcRenderer.invoke('file:exportCSV', { filename, content }),
  },
  // Application
  app: {
    info: () => ipcRenderer.invoke('app:info'),
    wasmPath: () => ipcRenderer.invoke('app:wasmPath'),
  },
});
