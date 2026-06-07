const { app, BrowserWindow, ipcMain, dialog } = require('electron');
const path = require('path');
const fs = require('fs');
const url = require('url');

const isDev = process.env.ELECTRON_START_URL || !app.isPackaged;
let mainWindow;

// ─── Dossier de données utilisateur ───────────────────────────────────────────
const USER_DATA_PATH = path.join(app.getPath('userData'), 'oryx360');
const DB_PATH = path.join(USER_DATA_PATH, 'oryx360.db');

if (!fs.existsSync(USER_DATA_PATH)) {
  fs.mkdirSync(USER_DATA_PATH, { recursive: true });
}

// ─── Création de la fenêtre principale ────────────────────────────────────────
function createWindow() {
  mainWindow = new BrowserWindow({
    width: 1440,
    height: 900,
    minWidth: 1280,
    minHeight: 720,
    title: 'ORYX360 v4.0.0',
    icon: path.join(__dirname, '../../public/icon.ico'),
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
      webSecurity: false, // nécessaire pour charger sql-wasm.wasm en dev
    },
    backgroundColor: '#1A1A2E',
    show: false,
    frame: true,
    titleBarStyle: 'default',
  });

  // Charge l'URL React en dev, le build en prod
  const startUrl = process.env.ELECTRON_START_URL
    || url.format({
        pathname: path.join(__dirname, '../../build/index.html'),
        protocol: 'file:',
        slashes: true,
      });

  mainWindow.loadURL(startUrl);

  // Affiche la fenêtre seulement quand c'est prêt (évite le flash blanc)
  mainWindow.once('ready-to-show', () => {
    mainWindow.show();
    mainWindow.focus();
    if (isDev) {
      mainWindow.webContents.openDevTools({ mode: 'detach' });
    }
  });

  mainWindow.on('closed', () => {
    mainWindow = null;
  });
}

// ─── Cycle de vie Electron ────────────────────────────────────────────────────
app.whenReady().then(() => {
  createWindow();
  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow();
  });
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit();
});

// ─── Handlers IPC ─────────────────────────────────────────────────────────────

// Lecture de la base de données depuis le disque
ipcMain.handle('db:load', async () => {
  if (fs.existsSync(DB_PATH)) {
    const buffer = fs.readFileSync(DB_PATH);
    return buffer.buffer.slice(buffer.byteOffset, buffer.byteOffset + buffer.byteLength);
  }
  return null; // Première utilisation → db vide → SEED_DATA
});

// Sauvegarde de la base de données sur le disque
ipcMain.handle('db:save', async (event, buffer) => {
  try {
    const data = Buffer.from(buffer);
    fs.writeFileSync(DB_PATH, data);
    return { success: true };
  } catch (err) {
    console.error('db:save error:', err);
    return { success: false, error: err.message };
  }
});

// Export CSV / fichiers F01-F12
ipcMain.handle('file:exportCSV', async (event, { filename, content }) => {
  try {
    const { filePath, canceled } = await dialog.showSaveDialog(mainWindow, {
      defaultPath: path.join(app.getPath('documents'), filename),
      filters: [
        { name: 'CSV Files', extensions: ['csv'] },
        { name: 'All Files', extensions: ['*'] },
      ],
    });
    if (!canceled && filePath) {
      fs.writeFileSync(filePath, content, 'utf-8');
      return { success: true, path: filePath };
    }
    return { success: false, canceled: true };
  } catch (err) {
    return { success: false, error: err.message };
  }
});

// Informations système
ipcMain.handle('app:info', async () => {
  return {
    version: app.getVersion(),
    platform: process.platform,
    userDataPath: USER_DATA_PATH,
    dbPath: DB_PATH,
  };
});

// Chemin WASM pour sql.js
ipcMain.handle('app:wasmPath', async () => {
  if (app.isPackaged) {
    return path.join(process.resourcesPath, 'sql-wasm.wasm');
  }
  return path.join(__dirname, '../../node_modules/sql.js/dist/sql-wasm.wasm');
});
