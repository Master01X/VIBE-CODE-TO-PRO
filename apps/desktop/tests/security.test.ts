import { describe, expect, it, vi } from 'vitest';
import type { App, BrowserWindow, WebContents } from 'electron';
import {
  acquireSingleInstance,
  createSecureWindowOptions,
  OPEN_COURSE_ARGUMENT,
  denyUntrustedNavigation,
  isTrustedRendererUrl,
  restrictPermissions,
  revealMaximized,
} from '../main/security.js';

describe('Electron shell security', () => {
  it('opens the whole course only when asked to', () => {
    const argumentsFor = (open?: boolean) =>
      createSecureWindowOptions('preload.cjs', undefined, open).webPreferences?.additionalArguments;
    expect(argumentsFor()).toBeUndefined();
    expect(argumentsFor(true)).toEqual([OPEN_COURSE_ARGUMENT]);
  });

  it('accepts only the local renderer URL while allowing its hash-based lesson route', () => {
    const expected = 'file:///C:/app/renderer/index.html';

    expect(isTrustedRendererUrl(expected, expected)).toBe(true);
    expect(isTrustedRendererUrl(`${expected}#week-1-day-1`, expected)).toBe(true);
    expect(isTrustedRendererUrl(`${expected}?debug=1`, expected)).toBe(false);
    expect(isTrustedRendererUrl('file:///C:/app/other.html', expected)).toBe(false);
    expect(isTrustedRendererUrl('https://example.test/renderer/index.html', expected)).toBe(false);
    expect(isTrustedRendererUrl(undefined, expected)).toBe(false);
  });

  it('creates a window with isolated, sandboxed web preferences', () => {
    const options = createSecureWindowOptions('C:\\app\\preload\\index.cjs');

    expect(options.webPreferences).toMatchObject({
      preload: 'C:\\app\\preload\\index.cjs',
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
      webSecurity: true,
      allowRunningInsecureContent: false,
      webviewTag: false,
    });
  });

  it('creates the hidden window at the display work area so the first frame is laid out at full size', () => {
    const workArea = { x: 0, y: 0, width: 1920, height: 1040 };
    const options = createSecureWindowOptions('C:\\app\\preload\\index.cjs', workArea);

    expect(options).toMatchObject({ ...workArea, show: false, minWidth: 960, minHeight: 640 });
  });

  it('keeps the 1280x800 default size when no work area is given', () => {
    const options = createSecureWindowOptions('C:\\app\\preload\\index.cjs');

    expect(options).toMatchObject({ width: 1280, height: 800, show: false });
  });

  it('reveals the window by maximizing it and does not call show() after maximize shows it', () => {
    const calls: string[] = [];
    let visible = false;
    const window = {
      maximize: vi.fn(() => {
        calls.push('maximize');
        visible = true;
      }),
      isVisible: vi.fn(() => visible),
      show: vi.fn(() => calls.push('show')),
    };

    revealMaximized(window);

    expect(calls).toEqual(['maximize']);
    expect(window.show).not.toHaveBeenCalled();
  });

  it('falls back to show() when maximize leaves the window hidden', () => {
    const window = { maximize: vi.fn(), isVisible: vi.fn(() => false), show: vi.fn() };

    revealMaximized(window);

    expect(window.maximize).toHaveBeenCalledOnce();
    expect(window.show).toHaveBeenCalledOnce();
  });

  it('denies all navigation, redirects, and new windows', () => {
    const handlers = new Map<string, (...args: unknown[]) => void>();
    let openHandler: (() => { action: 'deny' }) | undefined;
    const setWindowOpenHandler = vi.fn((handler: () => { action: 'deny' }) => {
      openHandler = handler;
    });
    const webContents = {
      setWindowOpenHandler,
      on: (event: string, listener: (...args: unknown[]) => void) => handlers.set(event, listener),
    } as unknown as WebContents;

    denyUntrustedNavigation(webContents);

    expect(setWindowOpenHandler).toHaveBeenCalledOnce();
    expect(openHandler?.()).toEqual({ action: 'deny' });
    for (const eventName of ['will-navigate', 'will-redirect']) {
      const preventDefault = vi.fn();
      handlers.get(eventName)?.({ preventDefault });
      expect(preventDefault).toHaveBeenCalledOnce();
    }
  });

  it('quits a duplicate launch and focuses the existing window on second-instance', () => {
    const callbacks = new Map<string, (...args: unknown[]) => void>();
    const firstInstanceApp = {
      requestSingleInstanceLock: vi.fn(() => true),
      quit: vi.fn(),
      on: vi.fn((event: string, callback: (...args: unknown[]) => void) =>
        callbacks.set(event, callback),
      ),
    } as unknown as App;
    const window = {
      isDestroyed: () => false,
      isMinimized: () => true,
      restore: vi.fn(),
      show: vi.fn(),
      focus: vi.fn(),
    } as unknown as BrowserWindow;

    expect(acquireSingleInstance(firstInstanceApp, () => window)).toBe(true);
    callbacks.get('second-instance')?.();
    expect(window.restore).toHaveBeenCalledOnce();
    expect(window.show).toHaveBeenCalledOnce();
    expect(window.focus).toHaveBeenCalledOnce();

    const duplicateApp = {
      requestSingleInstanceLock: vi.fn(() => false),
      quit: vi.fn(),
      on: vi.fn(),
    } as unknown as App;
    expect(acquireSingleInstance(duplicateApp, () => undefined)).toBe(false);
    expect(duplicateApp.quit).toHaveBeenCalledOnce();
  });

  it('gives its own page the microphone and clipboard writing, and nothing else', () => {
    const own = 'file:///C:/app/renderer/index.html';
    const session = { setPermissionRequestHandler: vi.fn(), setPermissionCheckHandler: vi.fn() };
    restrictPermissions(session, own);
    const ask = (url: string, permission: string, details: object = {}): boolean => {
      let granted = false;
      session.setPermissionRequestHandler.mock.calls[0]![0](
        { getURL: () => url },
        permission,
        (answer: boolean) => (granted = answer),
        details,
      );
      return granted;
    };
    expect(ask(own, 'media', { mediaTypes: ['audio'] })).toBe(true);
    expect(ask(own, 'clipboard-sanitized-write')).toBe(true);
    expect(ask(own, 'media', { mediaTypes: ['audio', 'video'] })).toBe(false);
    expect(ask(own, 'media', { mediaTypes: ['video'] })).toBe(false);
    expect(ask(own, 'geolocation')).toBe(false);
    expect(ask('https://untrusted.invalid', 'media', { mediaTypes: ['audio'] })).toBe(false);

    const check = session.setPermissionCheckHandler.mock.calls[0]![0];
    expect(check({ getURL: () => own }, 'media', '', { mediaType: 'audio' })).toBe(true);
    expect(check({ getURL: () => own }, 'media', '', { mediaType: 'video' })).toBe(false);
    expect(check(null, 'media', '', { mediaType: 'audio' })).toBe(false);
  });
});
