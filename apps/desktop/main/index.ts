import { app, BrowserWindow, ipcMain, safeStorage } from 'electron';
import { dirname, join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { openUserDatabase, type DatabaseServices } from '@learn-to-vibe-code/db';
import { validateIpcRequest, validateIpcResponse } from '@learn-to-vibe-code/shared';
import { createKeyIpcHandlers, createUnavailableKeyTestHook } from './key-ipc.js';
import { KeyVault } from './key-vault.js';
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

const hasSingleInstanceLock = acquireSingleInstance(app, () => mainWindow);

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
    const keyHandlers = createKeyIpcHandlers({
      vault: new KeyVault({ directory: app.getPath('userData'), safeStorage }),
      expectedRendererUrl: pathToFileURL(rendererPath).href,
      testConnection: createUnavailableKeyTestHook(),
    });
    ipcMain.handle('keys:set', keyHandlers.set);
    ipcMain.handle('keys:remove', keyHandlers.remove);
    ipcMain.handle('keys:test', keyHandlers.test);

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
  });
}
