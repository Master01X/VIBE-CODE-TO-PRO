import { describe, expect, it, vi } from 'vitest';
import type { App, BrowserWindow, WebContents } from 'electron';
import {
  acquireSingleInstance,
  createSecureWindowOptions,
  denyUntrustedNavigation,
  isTrustedRendererUrl,
} from '../main/security.js';

describe('Electron shell security', () => {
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
});
