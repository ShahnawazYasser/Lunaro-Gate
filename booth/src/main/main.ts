import { app, BrowserWindow, dialog, Menu } from 'electron';
import path from 'node:path';
import { getEnv } from './env';
import { registerIpcHandlers } from './ipc-handlers';

const isDev = process.env['NODE_ENV'] === 'development';
const DEV_URL = 'http://localhost:5173';

function createWindow(): BrowserWindow {
  const win = new BrowserWindow({
    fullscreen: true,
    alwaysOnTop: true,
    autoHideMenuBar: true,
    kiosk: !isDev,
    backgroundColor: '#0B1929',
    show: false,
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
      devTools: isDev,
    },
  });

  win.setAlwaysOnTop(true, 'screen-saver');

  // The renderer is a closed kiosk UI: never navigate away or open new windows.
  win.webContents.setWindowOpenHandler(() => ({ action: 'deny' }));
  win.webContents.on('will-navigate', (event, url) => {
    if (!(isDev && url.startsWith(DEV_URL))) event.preventDefault();
  });

  if (isDev) {
    win.webContents.on('before-input-event', (_event, input) => {
      if (input.type === 'keyDown' && input.control && input.shift && input.key.toLowerCase() === 'i') {
        win.webContents.toggleDevTools();
      }
    });
  }

  win.once('ready-to-show', () => win.show());

  if (isDev) {
    void win.loadURL(DEV_URL);
  } else {
    void win.loadFile(path.join(__dirname, '..', 'renderer', 'index.html'));
  }

  return win;
}

if (!app.requestSingleInstanceLock()) {
  app.quit();
} else {
  app.on('second-instance', () => {
    const [win] = BrowserWindow.getAllWindows();
    if (!win) return;
    if (win.isMinimized()) win.restore();
    win.focus();
  });

  app
    .whenReady()
    .then(() => {
      Menu.setApplicationMenu(null);
      getEnv(); // fail fast on bad config
      const mainWindow = createWindow();
      registerIpcHandlers(mainWindow, { kiosk: !isDev });
    })
    .catch((error: unknown) => {
      const message = error instanceof Error ? error.message : String(error);
      dialog.showErrorBox('Lunaro Gate cannot start', message);
      app.quit();
    });

  app.on('window-all-closed', () => app.quit());
}
