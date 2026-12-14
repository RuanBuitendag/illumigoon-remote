/*
 * The laptop app. It starts the API in this process on a free port, serves the built page from
 * the same origin, and opens one window on it. The page is the ordinary web page: no Node
 * integration, no preload, no messages to this process.
 *   electron . --fake   lights that exist only in memory
 */
import { app, BrowserWindow, Menu, shell } from 'electron';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { startLaptop } from '@illumigoon/api/node';

const here = dirname(fileURLToPath(import.meta.url));
const isFake = process.argv.includes('--fake');

async function open() {
  const server = await startLaptop({ staticRoot: join(here, '..', '..', 'dist'), isFake });
  const origin = `http://127.0.0.1:${server.port}`;
  console.log(`Illumigoon on ${origin}`);
  const window = new BrowserWindow({
    width: 1280,
    height: 860,
    minWidth: 380,
    minHeight: 600,
    backgroundColor: '#000000',
    autoHideMenuBar: true,
    title: 'Illumigoon',
    webPreferences: {
      nodeIntegration: false,
      contextIsolation: true,
      sandbox: true,
      // The lights must hear the app also when the window is behind another one.
      backgroundThrottling: false,
    },
  });
  // A link to another site opens in the browser of the laptop, never in the app window.
  window.webContents.setWindowOpenHandler(({ url }) => {
    if (url.startsWith('https://')) void shell.openExternal(url);
    return { action: 'deny' };
  });
  window.webContents.on('will-navigate', (event, url) => {
    if (!url.startsWith(origin)) event.preventDefault();
  });
  app.on('before-quit', () => {
    void server.close();
  });
  await window.loadURL(`${origin}/`);
}

if (app.requestSingleInstanceLock()) {
  app.on('second-instance', () => {
    const [window] = BrowserWindow.getAllWindows();
    if (window?.isMinimized()) window.restore();
    window?.focus();
  });
  app.on('window-all-closed', () => {
    app.quit();
  });
  Menu.setApplicationMenu(Menu.buildFromTemplate([{ role: 'editMenu' }, { role: 'viewMenu' }, { role: 'windowMenu' }]));
  // No top-level await here: Electron holds the ready event until this file has loaded.
  void app.whenReady().then(open);
} else {
  app.quit();
}
