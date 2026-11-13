import { app, BrowserWindow, ipcMain, safeStorage } from 'electron';
import { dirname, join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { openUserDatabase, type DatabaseServices } from '@learn-to-vibe-code/db';
import { validateIpcRequest, validateIpcResponse } from '@learn-to-vibe-code/shared';
import { createAiIpcHandlers } from './ai-ipc.js';
import { createNvidiaAiService, type AiServicePort } from './ai-service.js';
import { AiStateStore } from './ai-state.js';
import { createKeyIpcHandlers } from './key-ipc.js';
import { KeyVault } from './key-vault.js';
import type { FetchLike } from './nvidia.js';
import {
  acquireSingleInstance,
  createSecureWindowOptions,
  denyUntrustedNavigation,
} from './security.js';

const currentDirectory = dirname(fileURLToPath(import.meta.url));
const preloadPath = join(currentDirectory, '..', 'preload', 'index.cjs');
const rendererPath = join(currentDirectory, '..', '..', 'renderer', 'index.html');

let mainWindow: BrowserWindow | undefined;
let database: DatabaseServices | undefined;
let aiService: AiServicePort | undefined;

const hasSingleInstanceLock = acquireSingleInstance(app, () => mainWindow);

const fetchImpl: FetchLike = (url, init) => fetch(url, init);

if (hasSingleInstanceLock) {
  ipcMain.handle('app:get-version', (event, request: unknown) => {
    if (event.senderFrame?.url !== pathToFileURL(rendererPath).href) {
      throw new Error('Unauthorized IPC sender.');
    }

    const parsedRequest = validateIpcRequest('app:get-version', request);
    return validateIpcResponse('app:get-version', parsedRequest, {
      schemaVersion: 1,
      payload: { version: app.getVersion() },
    });
  });

  const createWindow = (): void => {
    mainWindow = new BrowserWindow(createSecureWindowOptions(preloadPath));
    denyUntrustedNavigation(mainWindow.webContents);
    void mainWindow.loadFile(rendererPath);
  };

  void app.whenReady().then(() => {
    const expectedRendererUrl = pathToFileURL(rendererPath).href;
    const vault = new KeyVault({ directory: app.getPath('userData'), safeStorage });
    const state = new AiStateStore({ directory: app.getPath('userData'), now: Date.now });
    const service = createNvidiaAiService({
      vault,
      state,
      fetch: fetchImpl,
      now: Date.now,
      sleep: (milliseconds) =>
        new Promise((resolve) => {
          setTimeout(resolve, milliseconds);
        }),
    });
    aiService = service;

    const keyHandlers = createKeyIpcHandlers({
      vault,
      expectedRendererUrl,
      testConnection: (input) => service.testKey(input),
    });
    ipcMain.handle('keys:set', keyHandlers.set);
    ipcMain.handle('keys:remove', keyHandlers.remove);
    ipcMain.handle('keys:test', keyHandlers.test);

    const aiHandlers = createAiIpcHandlers({
      service,
      state,
      expectedRendererUrl,
    });
    ipcMain.handle('settings:get', aiHandlers.settingsGet);
    ipcMain.handle('settings:update', aiHandlers.settingsUpdate);
    ipcMain.handle('tutor:send', aiHandlers.tutorSend);
    ipcMain.handle('tutor:cancel', aiHandlers.tutorCancel);
    ipcMain.handle('scorer:submit', aiHandlers.scorerSubmit);
    ipcMain.handle('usage:get', aiHandlers.usageGet);

    database = openUserDatabase(app.getPath('userData'));
    createWindow();
    app.on('activate', () => {
      if (BrowserWindow.getAllWindows().length === 0) createWindow();
    });
  });

  app.on('window-all-closed', () => {
    if (process.platform !== 'darwin') app.quit();
  });

  app.on('before-quit', () => {
    database?.close();
    database = undefined;
    aiService?.dispose?.();
    aiService = undefined;
  });
}
