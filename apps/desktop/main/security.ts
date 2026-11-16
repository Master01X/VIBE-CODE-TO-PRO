import type { App, BrowserWindowConstructorOptions, WebContents } from 'electron';
import { dirname, join } from 'node:path';

export const createSecureWindowOptions = (
  preloadPath: string,
): BrowserWindowConstructorOptions => ({
  width: 1280,
  height: 800,
  minWidth: 960,
  minHeight: 640,
  icon: join(dirname(preloadPath), '..', '..', 'assets', 'app-logo.png'),
  webPreferences: {
    preload: preloadPath,
    contextIsolation: true,
    nodeIntegration: false,
    sandbox: true,
    webSecurity: true,
    allowRunningInsecureContent: false,
    webviewTag: false,
  },
});

export const denyUntrustedNavigation = (webContents: WebContents): void => {
  webContents.setWindowOpenHandler(() => ({ action: 'deny' }));
  webContents.on('will-navigate', (event) => event.preventDefault());
  webContents.on('will-redirect', (event) => event.preventDefault());
};

export const acquireSingleInstance = (
  electronApp: App,
  getMainWindow: () => Electron.BrowserWindow | undefined,
): boolean => {
  if (!electronApp.requestSingleInstanceLock()) {
    electronApp.quit();
    return false;
  }

  electronApp.on('second-instance', () => {
    const window = getMainWindow();
    if (!window || window.isDestroyed()) return;
    if (window.isMinimized()) window.restore();
    window.show();
    window.focus();
  });

  return true;
};
