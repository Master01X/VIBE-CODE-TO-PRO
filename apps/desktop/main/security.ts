import type { App, BrowserWindowConstructorOptions, WebContents } from 'electron';

export const isTrustedRendererUrl = (
  actualUrl: string | undefined | null,
  expectedUrl: string,
): boolean => {
  if (!actualUrl) return false;
  try {
    const actual = new URL(actualUrl);
    const expected = new URL(expectedUrl);
    if (actual.protocol !== 'file:' || expected.protocol !== 'file:') return false;
    actual.hash = '';
    expected.hash = '';
    return actual.href === expected.href;
  } catch {
    return false;
  }
};

export const createSecureWindowOptions = (
  preloadPath: string,
): BrowserWindowConstructorOptions => ({
  width: 1280,
  height: 800,
  minWidth: 960,
  minHeight: 640,
  show: false,
  resizable: true,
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
