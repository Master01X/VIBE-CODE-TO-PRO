import { spawn } from 'node:child_process';
import {
  app,
  BrowserWindow,
  dialog,
  ipcMain,
  safeStorage,
  screen,
  session,
  shell,
  utilityProcess,
} from 'electron';
import { readFile, stat } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { openUserDatabase, type DatabaseServices } from '@learn-to-vibe-code/db';
import {
  IPC_SCHEMA_VERSION,
  validateIpcRequest,
  validateIpcResponse,
} from '@learn-to-vibe-code/shared';
import {
  acquireSingleInstance,
  createSecureWindowOptions,
  denyUntrustedNavigation,
  isTrustedRendererUrl,
  revealMaximized,
  restrictPermissions,
} from './security.js';
import { createAiIpcHandlers } from './ai-ipc.js';
import { createNvidiaAiService, type AiServicePort } from './ai-service.js';
import { createAiDiagnosticWriter } from './ai-diagnostics.js';
import { AiStateStore } from './ai-state.js';
import { createBackupIpcHandlers } from './backup-ipc.js';
import { writeBackupAtomically } from './backup-files.js';
import { createKeyIpcHandlers } from './key-ipc.js';
import { KeyVault } from './key-vault.js';
import { createModelCatalogIpcHandlers } from './model-catalog-ipc.js';
import { createWorkspaceSettingsIpcHandlers } from './workspace-settings-ipc.js';
import { WorkspaceSettingsStore } from './workspace-settings.js';
import { createLessonIpcHandlers } from './lesson-ipc.js';
import { createLessonRecords } from './lesson-records.js';
import { createLessonScoreIpcHandlers } from './lesson-score-ipc.js';
import { createLessonStateIpcHandlers } from './lesson-state-ipc.js';
import { loadLessonCatalog } from './lesson-content.js';
import { writeSpecPackExport } from './spec-pack-export-writer.js';
import { createSpecPackIpcHandlers } from './spec-pack-ipc.js';
import { createUpdateCheckIpcHandlers } from './update-check.js';
import { UpdateDownloader } from './update-download.js';
import { createLessonAudioIpcHandlers } from './lesson-audio-ipc.js';
import { LessonVoiceEngine } from './lesson-voice-engine.js';
import { LESSON_VOICE_ID, LESSON_VOICE_MODEL_ID, LessonVoiceStore } from './lesson-voice-store.js';
import { LISTENING_MODEL, SpeechListener } from './speech-listener.js';
import { SPEECH_MODEL, SpeechTurns, TURN_MODEL } from './speech-turns.js';
import { createVoiceChatIpcHandlers } from './voice-chat-ipc.js';

const currentDirectory = dirname(fileURLToPath(import.meta.url));
const preloadPath = join(currentDirectory, '..', 'preload', 'index.cjs');
const rendererPath = join(currentDirectory, '..', '..', 'renderer', 'dist', 'index.html');
const appIconPath = join(currentDirectory, '..', '..', 'installer-assets', 'vibely.ico');

app.setPath('userData', join(app.getPath('appData'), '@learn-to-vibe-code', 'desktop'));

let mainWindow: BrowserWindow | undefined;
let database: DatabaseServices | undefined;
let aiService: AiServicePort | undefined;
let lessonVoiceEngine: LessonVoiceEngine | undefined;
let speechListener: SpeechListener | undefined;
let speechTurns: SpeechTurns | undefined;
/** Set when the learner chose to install an update: it starts once the app has closed. */
let installerToStart: string | undefined;

/** Late enough not to slow the first screen down. */
const BACKGROUND_UPDATE_DELAY_MS = 5_000;

const hasSingleInstanceLock =
  process.env.LVC_DEMO_RUNNER === '1' ? false : acquireSingleInstance(app, () => mainWindow);

if (process.env.LVC_DEMO_RUNNER === '1') {
  const demoUserDataDirectory = process.env.LVC_DEMO_USER_DATA_DIRECTORY;
  if (demoUserDataDirectory) app.setPath('userData', demoUserDataDirectory);
  void import(
    pathToFileURL(join(currentDirectory, '..', '..', 'scripts', 'demo-electron-entry.mjs')).href
  ).catch(() => {
    process.exitCode = 1;
    app.quit();
  });
} else if (hasSingleInstanceLock) {
  ipcMain.handle('app:get-version', (event, request: unknown) => {
    if (!isTrustedRendererUrl(event.senderFrame?.url, pathToFileURL(rendererPath).href)) {
      throw new Error('Unauthorized IPC sender.');
    }

    const parsedRequest = validateIpcRequest('app:get-version', request);
    return validateIpcResponse('app:get-version', parsedRequest, {
      schemaVersion: IPC_SCHEMA_VERSION,
      payload: { version: app.getVersion() },
    });
  });

  const updateCheckHandlers = createUpdateCheckIpcHandlers({
    expectedRendererUrl: pathToFileURL(rendererPath).href,
    currentVersion: app.getVersion(),
    fetch: globalThis.fetch.bind(globalThis),
    openExternal: (url) => shell.openExternal(url),
    downloader: new UpdateDownloader({
      directory: join(app.getPath('userData'), 'updates'),
      fetch: globalThis.fetch.bind(globalThis),
    }),
    install: (installerPath) => {
      installerToStart = installerPath;
      // Closing the window, unlike quitting, lets the open screen save its last change first.
      setImmediate(() => mainWindow?.close());
    },
  });
  ipcMain.handle('updates:status', (event, request: unknown) =>
    updateCheckHandlers.status(event, request),
  );
  ipcMain.handle('updates:install', (event, request: unknown) =>
    updateCheckHandlers.install(event, request),
  );
  ipcMain.handle('updates:check', (event, request: unknown) =>
    updateCheckHandlers.check(event, request),
  );
  ipcMain.handle('updates:open-url', (event, request: unknown) =>
    updateCheckHandlers.openUrl(event, request),
  );

  const createWindow = (): void => {
    mainWindow = new BrowserWindow({
      ...createSecureWindowOptions(
        preloadPath,
        screen.getPrimaryDisplay().workArea,
        !app.isPackaged,
      ),
      icon: appIconPath,
    });
    const window = mainWindow;
    denyUntrustedNavigation(window.webContents);
    window.once('ready-to-show', () => revealMaximized(window));
    void window.loadFile(rendererPath);
  };

  void app.whenReady().then(async () => {
    const expectedRendererUrl = pathToFileURL(rendererPath).href;
    restrictPermissions(session.defaultSession, expectedRendererUrl);
    let lessons: Awaited<ReturnType<typeof loadLessonCatalog>>;
    try {
      lessons = await loadLessonCatalog(join(currentDirectory, '..', 'content', 'lessons'));
    } catch (error) {
      const detail = error instanceof Error ? error.message : 'Unknown lesson content error.';
      dialog.showErrorBox('Lesson content could not be loaded', detail);
      app.quit();
      return;
    }

    const lessonHandlers = createLessonIpcHandlers({ lessons, expectedRendererUrl });
    ipcMain.handle('lessons:list', (event, request: unknown) =>
      lessonHandlers.list(event, request),
    );
    ipcMain.handle('lessons:get', (event, request: unknown) => lessonHandlers.get(event, request));
    ipcMain.handle('lesson-state:get', (event, request: unknown) =>
      lessonStateHandlers.get(event, request),
    );
    ipcMain.handle('lesson-state:save', (event, request: unknown) =>
      lessonStateHandlers.save(event, request),
    );
    ipcMain.handle('lesson-checkpoint:create', (event, request: unknown) =>
      lessonStateHandlers.createCheckpoint(event, request),
    );
    ipcMain.handle('lesson-checkpoints:list', (event, request: unknown) =>
      lessonStateHandlers.listCheckpoints(event, request),
    );
    ipcMain.handle('lesson-checkpoint:restore', (event, request: unknown) =>
      lessonStateHandlers.restoreCheckpoint(event, request),
    );

    const lessonVoiceStore = new LessonVoiceStore({
      rootDirectory: join(app.getPath('userData'), 'lesson-voice'),
      fetch: globalThis.fetch.bind(globalThis),
    });
    const voiceEngine = new LessonVoiceEngine({
      startWorker: () =>
        utilityProcess.fork(
          join(currentDirectory, 'lesson-voice-worker.js'),
          [lessonVoiceStore.modelRoot, LESSON_VOICE_MODEL_ID, LESSON_VOICE_ID],
          { serviceName: 'Vibely lesson voice' },
        ),
    });
    lessonVoiceEngine = voiceEngine;
    const listeningStores = [LISTENING_MODEL, SPEECH_MODEL, TURN_MODEL].map(
      (model) =>
        new LessonVoiceStore({
          rootDirectory: lessonVoiceStore.modelRoot,
          fetch: globalThis.fetch.bind(globalThis),
          model,
        }),
    );
    const listener = new SpeechListener({
      startWorker: () =>
        utilityProcess.fork(
          join(currentDirectory, 'speech-listener-worker.js'),
          [lessonVoiceStore.modelRoot, LISTENING_MODEL.id],
          { serviceName: 'Vibely listening' },
        ),
    });
    speechListener = listener;
    const turns = new SpeechTurns({
      startWorker: () =>
        utilityProcess.fork(
          join(currentDirectory, 'speech-turns-worker.js'),
          [lessonVoiceStore.modelRoot],
          { serviceName: 'Vibely turn taking' },
        ),
    });
    speechTurns = turns;
    const voiceChatHandlers = createVoiceChatIpcHandlers({
      expectedRendererUrl,
      voiceStore: lessonVoiceStore,
      listeningStores,
      voice: voiceEngine,
      listener,
      turns,
    });
    ipcMain.handle('voice-chat:status', (event, request: unknown) =>
      voiceChatHandlers.status(event, request),
    );
    ipcMain.handle('voice-chat:download', (event, request: unknown) =>
      voiceChatHandlers.download(event, request),
    );
    ipcMain.handle('voice-chat:cancel', (event, request: unknown) =>
      voiceChatHandlers.cancel(event, request),
    );
    ipcMain.handle('voice-chat:warm', (event, request: unknown) =>
      voiceChatHandlers.warm(event, request),
    );
    ipcMain.handle('voice-chat:transcribe', (event, request: unknown) =>
      voiceChatHandlers.transcribe(event, request),
    );
    ipcMain.handle('voice-chat:hear', (event, request: unknown) =>
      voiceChatHandlers.hear(event, request),
    );
    ipcMain.handle('voice-chat:finished', (event, request: unknown) =>
      voiceChatHandlers.finished(event, request),
    );
    ipcMain.handle('voice-chat:speak', (event, request: unknown) =>
      voiceChatHandlers.speak(event, request),
    );
    const lessonAudioHandlers = createLessonAudioIpcHandlers({
      lessons,
      expectedRendererUrl,
      store: lessonVoiceStore,
      // "Remove voice" frees everything Settings downloaded, voice chat included.
      onRemove: async () => {
        listener.stop();
        turns.stop();
        for (const store of listeningStores) await store.remove();
      },
      engine: voiceEngine,
    });
    ipcMain.handle('lesson-audio:status', (event, request: unknown) =>
      lessonAudioHandlers.status(event, request),
    );
    ipcMain.handle('lesson-audio:download', (event, request: unknown) =>
      lessonAudioHandlers.download(event, request),
    );
    ipcMain.handle('lesson-audio:cancel', (event, request: unknown) =>
      lessonAudioHandlers.cancel(event, request),
    );
    ipcMain.handle('lesson-audio:remove', (event, request: unknown) =>
      lessonAudioHandlers.remove(event, request),
    );
    ipcMain.handle('lesson-audio:sentences', (event, request: unknown) =>
      lessonAudioHandlers.sentences(event, request),
    );
    ipcMain.handle('lesson-audio:speak', (event, request: unknown) =>
      lessonAudioHandlers.speak(event, request),
    );

    database = openUserDatabase(app.getPath('userData'));
    const lessonRecords = createLessonRecords(database.repositories);
    const lessonScoreHandlers = createLessonScoreIpcHandlers({
      records: lessonRecords,
      expectedRendererUrl,
    });
    ipcMain.handle('lesson-score:get', (event, request: unknown) =>
      lessonScoreHandlers.get(event, request),
    );
    ipcMain.handle('lesson-score:attempt', (event, request: unknown) =>
      lessonScoreHandlers.attempt(event, request),
    );
    ipcMain.handle('lesson-scores:list', (event, request: unknown) =>
      lessonScoreHandlers.list(event, request),
    );
    const specPackHandlers = createSpecPackIpcHandlers({
      repositories: database.repositories,
      expectedRendererUrl,
      files: {
        chooseFolder: async () => {
          if (!mainWindow) throw new Error('Spec Pack export dialog is unavailable.');
          const result = await dialog.showOpenDialog(mainWindow, {
            title: 'Export Spec Pack',
            buttonLabel: 'Export here',
            properties: ['openDirectory', 'createDirectory', 'promptToCreate'],
          });
          return result.canceled ? undefined : result.filePaths[0];
        },
        writeExport: writeSpecPackExport,
      },
    });
    ipcMain.handle('spec-pack:get', (event, request: unknown) =>
      specPackHandlers.get(event, request),
    );
    ipcMain.handle('spec-pack:save', (event, request: unknown) =>
      specPackHandlers.save(event, request),
    );
    ipcMain.handle('spec-pack:export', (event, request: unknown) =>
      specPackHandlers.export(event, request),
    );
    const lessonStateHandlers = createLessonStateIpcHandlers({
      lessons,
      repositories: database.repositories,
      expectedRendererUrl,
    });
    const userDataDirectory = app.getPath('userData');
    const vault = new KeyVault({
      directory: userDataDirectory,
      safeStorage,
    });
    const state = new AiStateStore({
      directory: userDataDirectory,
      now: () => Date.now(),
    });
    const workspaceSettings = new WorkspaceSettingsStore(userDataDirectory);
    const service = createNvidiaAiService({
      vault,
      state,
      fetch: globalThis.fetch.bind(globalThis),
      now: () => Date.now(),
      sleep: (milliseconds) => new Promise((resolve) => setTimeout(resolve, milliseconds)),
      writeAiDiagnostic: createAiDiagnosticWriter(app.getPath('logs')),
    });
    aiService = service;
    const keyHandlers = createKeyIpcHandlers({
      vault,
      expectedRendererUrl,
      testConnection: (input) => service.testKey(input),
    });
    const modelCatalogHandlers = createModelCatalogIpcHandlers({
      vault,
      fetch: globalThis.fetch.bind(globalThis),
      expectedRendererUrl,
      timeoutMs: 10_000,
    });
    const workspaceSettingsHandlers = createWorkspaceSettingsIpcHandlers({
      store: workspaceSettings,
      expectedRendererUrl,
      chooseFolder: async () => {
        if (!mainWindow) throw new Error('Workspace folder dialog is unavailable.');
        const result = await dialog.showOpenDialog(mainWindow, {
          title: 'Choose workspace folder',
          properties: ['openDirectory'],
        });
        return result.canceled ? null : (result.filePaths[0] ?? null);
      },
    });
    const aiHandlers = createAiIpcHandlers({
      service,
      state,
      expectedRendererUrl,
      lessonScores: {
        lessons,
        record: (input) => {
          lessonRecords.recordScore(input);
        },
      },
    });
    const backupHandlers = createBackupIpcHandlers({
      backup: database.backup,
      vault,
      expectedRendererUrl,
      appVersion: app.getVersion(),
      files: {
        chooseExportPath: async () => {
          if (!mainWindow) throw new Error('Backup dialog is unavailable.');
          const result = await dialog.showSaveDialog(mainWindow, {
            title: 'Export backup',
            filters: [{ name: 'Vibely backup', extensions: ['json'] }],
          });
          return result.canceled ? undefined : result.filePath;
        },
        chooseImportPath: async () => {
          if (!mainWindow) throw new Error('Backup dialog is unavailable.');
          const result = await dialog.showOpenDialog(mainWindow, {
            title: 'Import backup',
            properties: ['openFile'],
            filters: [{ name: 'Vibely backup', extensions: ['json'] }],
          });
          return result.canceled ? undefined : result.filePaths[0];
        },
        statFile: async (path) => ({ size: (await stat(path)).size }),
        readFile,
        writeAtomically: writeBackupAtomically,
        confirmImport: async () => {
          if (!mainWindow) throw new Error('Backup confirmation is unavailable.');
          const result = await dialog.showMessageBox(mainWindow, {
            type: 'warning',
            title: 'Replace local data?',
            message: 'Importing this backup replaces current saved data.',
            detail: 'This action cannot be undone.',
            buttons: ['Import backup', 'Cancel'],
            defaultId: 1,
            cancelId: 1,
          });
          return result.response === 0;
        },
      },
    });

    ipcMain.handle('keys:set', (event, request: unknown) => keyHandlers.set(event, request));
    ipcMain.handle('keys:remove', (event, request: unknown) => keyHandlers.remove(event, request));
    ipcMain.handle('keys:test', (event, request: unknown) => keyHandlers.test(event, request));
    ipcMain.handle('tutor:send', (event, request: unknown) => aiHandlers.tutorSend(event, request));
    ipcMain.handle('tutor:cancel', (event, request: unknown) =>
      aiHandlers.tutorCancel(event, request),
    );
    ipcMain.handle('scorer:submit', (event, request: unknown) =>
      aiHandlers.scorerSubmit(event, request),
    );
    ipcMain.handle('settings:get', (event, request: unknown) =>
      aiHandlers.settingsGet(event, request),
    );
    ipcMain.handle('settings:update', (event, request: unknown) =>
      aiHandlers.settingsUpdate(event, request),
    );
    ipcMain.handle('models:list', (event, request: unknown) =>
      modelCatalogHandlers.list(event, request),
    );
    ipcMain.handle('workspace:get-folder', (event, request: unknown) =>
      workspaceSettingsHandlers.getFolder(event, request),
    );
    ipcMain.handle('workspace:choose-folder', (event, request: unknown) =>
      workspaceSettingsHandlers.chooseFolder(event, request),
    );
    ipcMain.handle('workspace:clear-folder', (event, request: unknown) =>
      workspaceSettingsHandlers.clearFolder(event, request),
    );
    ipcMain.handle('settings:export', (event, request: unknown) =>
      backupHandlers.exportBackup(event, request),
    );
    ipcMain.handle('settings:import', (event, request: unknown) =>
      backupHandlers.importBackup(event, request),
    );
    ipcMain.handle('usage:get', (event, request: unknown) => aiHandlers.usageGet(event, request));
    createWindow();
    if (app.isPackaged)
      setTimeout(() => void updateCheckHandlers.checkInBackground(), BACKGROUND_UPDATE_DELAY_MS);
    app.on('activate', () => {
      if (BrowserWindow.getAllWindows().length === 0) createWindow();
    });
  });

  app.on('window-all-closed', () => {
    if (process.platform !== 'darwin') app.quit();
  });

  app.on('will-quit', () => {
    if (!installerToStart) return;
    // --updated: the installer keeps the folder and settings of the installed app.
    try {
      const installer = spawn(installerToStart, ['--updated'], { detached: true, stdio: 'ignore' });
      installer.on('error', () => undefined);
      installer.unref();
    } catch {
      // The app is already closing. The verified file stays, so the button is back next time.
    }
  });

  app.on('before-quit', () => {
    database?.close();
    database = undefined;
    aiService?.dispose?.();
    aiService = undefined;
    lessonVoiceEngine?.stop();
    lessonVoiceEngine = undefined;
    speechListener?.stop();
    speechListener = undefined;
    speechTurns?.stop();
    speechTurns = undefined;
  });
}
