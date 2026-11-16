import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';
import { fileURLToPath } from 'node:url';
import { ModuleKind, ScriptTarget, transpileModule } from 'typescript';
import { describe, expect, it, vi } from 'vitest';
import { IPC_SCHEMA_VERSION } from '@learn-to-vibe-code/shared';

const preloadSourcePath = fileURLToPath(new URL('../preload/index.cts', import.meta.url));
const preloadSource = readFileSync(preloadSourcePath, 'utf8');

describe('preload API boundary', () => {
  it('exposes only the named contract methods and wraps fixed IPC channels', async () => {
    const exposedApis = new Map<string, Record<string, (...args: unknown[]) => unknown>>();
    const ipcRenderer = {
      invoke: vi
        .fn()
        .mockResolvedValue({ schemaVersion: IPC_SCHEMA_VERSION, payload: { version: '0.1.0' } }),
      on: vi.fn(),
      removeListener: vi.fn(),
    };
    const electron = {
      contextBridge: {
        exposeInMainWorld: (name: string, api: Record<string, (...args: unknown[]) => unknown>) =>
          exposedApis.set(name, api),
      },
      ipcRenderer,
    };
    const compiled = transpileModule(preloadSource, {
      compilerOptions: { module: ModuleKind.CommonJS, target: ScriptTarget.ES2022 },
    }).outputText;
    const moduleRecord = { exports: {} };

    runInNewContext(compiled, {
      require: (name: string) => {
        if (name !== 'electron') throw new Error('Unexpected preload dependency.');
        return electron;
      },
      module: moduleRecord,
      exports: moduleRecord.exports,
    });

    const api = exposedApis.get('learnToVibeCode');
    expect(api).toBeDefined();
    expect(Object.keys(api ?? {}).sort()).toEqual([
      'cancelTutorRequest',
      'createLessonCheckpoint',
      'exportBackup',
      'getAppVersion',
      'getLesson',
      'getLessonState',
      'getSettings',
      'getUsage',
      'importBackup',
      'listLessons',
      'onTutorStream',
      'removeKey',
      'saveLessonState',
      'sendTutorMessage',
      'setKey',
      'submitForScore',
      'testKey',
      'updateSettings',
    ]);
    expect(api).not.toHaveProperty('invoke');
    expect(api).not.toHaveProperty('ipcRenderer');

    await api?.getAppVersion?.({ schemaVersion: IPC_SCHEMA_VERSION, payload: {} });
    expect(ipcRenderer.invoke).toHaveBeenCalledWith('app:get-version', {
      schemaVersion: IPC_SCHEMA_VERSION,
      payload: {},
    });
    await api?.exportBackup?.({ schemaVersion: IPC_SCHEMA_VERSION, payload: {} });
    expect(ipcRenderer.invoke).toHaveBeenCalledWith('settings:export', {
      schemaVersion: IPC_SCHEMA_VERSION,
      payload: {},
    });
    await api?.listLessons?.({ schemaVersion: IPC_SCHEMA_VERSION, payload: {} });
    expect(ipcRenderer.invoke).toHaveBeenCalledWith('lessons:list', {
      schemaVersion: IPC_SCHEMA_VERSION,
      payload: {},
    });
    await api?.getLesson?.({
      schemaVersion: IPC_SCHEMA_VERSION,
      payload: { lessonId: 'week-1-day-1' },
    });
    expect(ipcRenderer.invoke).toHaveBeenCalledWith('lessons:get', {
      schemaVersion: IPC_SCHEMA_VERSION,
      payload: { lessonId: 'week-1-day-1' },
    });
    await api?.getLessonState?.({
      schemaVersion: IPC_SCHEMA_VERSION,
      payload: { lessonId: 'week-1-day-1' },
    });
    expect(ipcRenderer.invoke).toHaveBeenCalledWith('lesson-state:get', {
      schemaVersion: IPC_SCHEMA_VERSION,
      payload: { lessonId: 'week-1-day-1' },
    });
    const lessonState = {
      activeLessonId: 'week-1-day-1',
      activeTab: 'lesson',
      activeSectionId: null,
      completedSectionIds: [],
    };
    await api?.saveLessonState?.({
      schemaVersion: IPC_SCHEMA_VERSION,
      payload: { lessonId: 'week-1-day-1', state: lessonState },
    });
    expect(ipcRenderer.invoke).toHaveBeenCalledWith('lesson-state:save', {
      schemaVersion: IPC_SCHEMA_VERSION,
      payload: { lessonId: 'week-1-day-1', state: lessonState },
    });
    await api?.createLessonCheckpoint?.({
      schemaVersion: IPC_SCHEMA_VERSION,
      payload: { lessonId: 'week-1-day-1', state: lessonState },
    });
    expect(ipcRenderer.invoke).toHaveBeenCalledWith('lesson-checkpoint:create', {
      schemaVersion: IPC_SCHEMA_VERSION,
      payload: { lessonId: 'week-1-day-1', state: lessonState },
    });

    const listener = vi.fn();
    const unsubscribe = api?.onTutorStream?.(listener) as (() => void) | undefined;
    const registeredListener = ipcRenderer.on.mock.calls[0]?.[1];
    expect(ipcRenderer.on).toHaveBeenCalledWith('tutor:stream', expect.any(Function));
    registeredListener?.(
      {},
      {
        schemaVersion: IPC_SCHEMA_VERSION,
        payload: { type: 'done', requestId: 'req-1' },
      },
    );
    expect(listener).toHaveBeenCalledWith({
      schemaVersion: IPC_SCHEMA_VERSION,
      payload: { type: 'done', requestId: 'req-1' },
    });
    unsubscribe?.();
    expect(ipcRenderer.removeListener).toHaveBeenCalledWith('tutor:stream', registeredListener);
  });
});
