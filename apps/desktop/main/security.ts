import type { App, BrowserWindowConstructorOptions, Session, WebContents } from 'electron';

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

export interface WindowBounds {
  readonly x: number;
  readonly y: number;
  readonly width: number;
  readonly height: number;
}

const DEFAULT_WINDOW_BOUNDS = { width: 1280, height: 800 } as const;

/**
 * Pass the display work area as `initialBounds` so the hidden window is already
 * at its maximized size when the renderer paints its first frame. Otherwise the
 * first frame is laid out at 1280x800 and then stretched when the window is
 * maximized, which shows as a layout glitch at startup.
 */
/** Tells the preload script that this is the dev app, where no lesson or tool is locked. */
export const OPEN_COURSE_ARGUMENT = '--vibely-open-course';

export const createSecureWindowOptions = (
  preloadPath: string,
  initialBounds?: WindowBounds,
  openCourse = false,
): BrowserWindowConstructorOptions => ({
  ...(initialBounds ?? DEFAULT_WINDOW_BOUNDS),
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
    ...(openCourse ? { additionalArguments: [OPEN_COURSE_ARGUMENT] } : {}),
  },
});

/**
 * On Windows, `maximize()` already shows a hidden window. Calling `show()`
 * afterwards can restore it to its normal (unmaximized) bounds, so `show()` is
 * only a fallback for when the window is still hidden.
 */
export const revealMaximized = (
  window: Pick<Electron.BrowserWindow, 'maximize' | 'isVisible' | 'show'>,
): void => {
  window.maximize();
  if (!window.isVisible()) window.show();
};

export const denyUntrustedNavigation = (webContents: WebContents): void => {
  webContents.setWindowOpenHandler(() => ({ action: 'deny' }));
  webContents.on('will-navigate', (event) => event.preventDefault());
  webContents.on('will-redirect', (event) => event.preventDefault());
};

/**
 * Electron grants every web permission unless told otherwise. Vibely's own page may use the
 * microphone (never the camera) for voice chat and write to the clipboard; nothing else.
 */
export const restrictPermissions = (
  session: Pick<Session, 'setPermissionRequestHandler' | 'setPermissionCheckHandler'>,
  expectedRendererUrl: string,
): void => {
  const isOwnPage = (url: string | undefined): boolean =>
    isTrustedRendererUrl(url, expectedRendererUrl);
  session.setPermissionRequestHandler((webContents, permission, callback, details) => {
    const mediaTypes = 'mediaTypes' in details ? details.mediaTypes : undefined;
    const audioOnly = mediaTypes?.length === 1 && mediaTypes[0] === 'audio';
    callback(
      isOwnPage(webContents.getURL()) &&
        (permission === 'clipboard-sanitized-write' || (permission === 'media' && audioOnly)),
    );
  });
  session.setPermissionCheckHandler(
    (webContents, permission, _origin, details) =>
      isOwnPage(webContents?.getURL()) &&
      (permission === 'clipboard-sanitized-write' ||
        (permission === 'media' && details.mediaType !== 'video')),
  );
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
