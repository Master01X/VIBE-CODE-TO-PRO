import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';
import { fileURLToPath } from 'node:url';
import { ModuleKind, ScriptTarget, transpileModule } from 'typescript';
import { describe, expect, it, vi } from 'vitest';

const preloadSourcePath = fileURLToPath(new URL('../preload/index.cts', import.meta.url));
const preloadSource = readFileSync(preloadSourcePath, 'utf8');

describe('preload API boundary', () => {
  it('exposes only the named contract methods and wraps fixed IPC channels', async () => {
    const exposedApis = new Map<string, Record<string, (...args: unknown[]) => unknown>>();
    const ipcRenderer = {
      invoke: vi.fn().mockResolvedValue({ schemaVersion: 4, payload: { version: '0.1.0' } }),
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
      process: { argv: ['Vibely.exe'] },
    });

    // The installed app does not pass the argument that opens the whole course.
    expect(exposedApis.get('vibelyCourseOpen')).toBe(false);

    const api = exposedApis.get('learnToVibeCode');
    expect(api).toBeDefined();
    expect(Object.keys(api ?? {}).sort()).toEqual([
      'cancelLessonAudioDownload',
      'cancelTutorRequest',
      'cancelVoiceChatDownload',
      'checkForUpdates',
      'chooseWorkspaceFolder',
      'clearWorkspaceFolder',
      'createLessonCheckpoint',
      'downloadLessonAudio',
      'downloadVoiceChat',
      'exportBackup',
      'exportSpecPack',
      'getAppVersion',
      'getLesson',
      'getLessonAttempt',
      'getLessonAudioSentences',
      'getLessonAudioStatus',
      'getLessonScore',
      'getLessonState',
      'getSettings',
      'getSpecPack',
      'getUpdateStatus',
      'getUsage',
      'getVoiceChatStatus',
      'getWorkspaceFolder',
      'hasFinishedSpeaking',
      'hearSpeech',
      'importBackup',
      'installUpdate',
      'listLessonCheckpoints',
      'listLessonScores',
      'listLessons',
      'listModels',
      'onTutorStream',
      'openUpdateUrl',
      'removeKey',
      'removeLessonAudio',
      'restoreLessonCheckpoint',
      'saveLessonState',
      'saveSpecPack',
      'sendTutorMessage',
      'setKey',
      'speakLessonSentence',
      'speakReply',
      'submitForScore',
      'testKey',
      'transcribeSpeech',
      'updateSettings',
      'warmVoiceChat',
    ]);
    expect(api).not.toHaveProperty('invoke');
    expect(api).not.toHaveProperty('ipcRenderer');

    await api?.getAppVersion?.({ schemaVersion: 4, payload: {} });
    expect(ipcRenderer.invoke).toHaveBeenCalledWith('app:get-version', {
      schemaVersion: 4,
      payload: {},
    });
    await api?.checkForUpdates?.({ schemaVersion: 4, payload: {} });
    expect(ipcRenderer.invoke).toHaveBeenCalledWith('updates:check', {
      schemaVersion: 4,
      payload: {},
    });
    await api?.openUpdateUrl?.({
      schemaVersion: 4,
      payload: { url: 'https://github.com/Master01X/VIBE-CODE-TO-PRO/releases' },
    });
    expect(ipcRenderer.invoke).toHaveBeenCalledWith('updates:open-url', {
      schemaVersion: 4,
      payload: { url: 'https://github.com/Master01X/VIBE-CODE-TO-PRO/releases' },
    });
    await api?.getSpecPack?.({ schemaVersion: 4, payload: {} });
    expect(ipcRenderer.invoke).toHaveBeenCalledWith('spec-pack:get', {
      schemaVersion: 4,
      payload: {},
    });
    const specPackContent = {
      projectName: 'Focus Garden',
      toolSessions: {},
      outputs: {
        pipelineSheet: '',
        prd: '',
        storiesAndFlow: '',
        mvpList: '',
        schemaSql: '',
        architecture: '',
        wireframes: '',
        interview: '',
      },
    };
    await api?.saveSpecPack?.({ schemaVersion: 4, payload: { content: specPackContent } });
    expect(ipcRenderer.invoke).toHaveBeenCalledWith('spec-pack:save', {
      schemaVersion: 4,
      payload: { content: specPackContent },
    });
    await api?.exportSpecPack?.({ schemaVersion: 4, payload: { content: specPackContent } });
    expect(ipcRenderer.invoke).toHaveBeenCalledWith('spec-pack:export', {
      schemaVersion: 4,
      payload: { content: specPackContent },
    });
    await api?.exportBackup?.({ schemaVersion: 4, payload: {} });
    expect(ipcRenderer.invoke).toHaveBeenCalledWith('settings:export', {
      schemaVersion: 4,
      payload: {},
    });
    await api?.listLessons?.({ schemaVersion: 4, payload: {} });
    expect(ipcRenderer.invoke).toHaveBeenCalledWith('lessons:list', {
      schemaVersion: 4,
      payload: {},
    });
    await api?.getLesson?.({ schemaVersion: 4, payload: { lessonId: 'week-1-day-1' } });
    expect(ipcRenderer.invoke).toHaveBeenCalledWith('lessons:get', {
      schemaVersion: 4,
      payload: { lessonId: 'week-1-day-1' },
    });
    await api?.getLessonScore?.({ schemaVersion: 4, payload: { lessonId: 'week-1-day-1' } });
    expect(ipcRenderer.invoke).toHaveBeenCalledWith('lesson-score:get', {
      schemaVersion: 4,
      payload: { lessonId: 'week-1-day-1' },
    });
    await api?.getLessonAttempt?.({
      schemaVersion: 4,
      payload: { lessonId: 'week-1-day-1', number: 1 },
    });
    expect(ipcRenderer.invoke).toHaveBeenCalledWith('lesson-score:attempt', {
      schemaVersion: 4,
      payload: { lessonId: 'week-1-day-1', number: 1 },
    });
    await api?.listLessonScores?.({ schemaVersion: 4, payload: {} });
    expect(ipcRenderer.invoke).toHaveBeenCalledWith('lesson-scores:list', {
      schemaVersion: 4,
      payload: {},
    });
    await api?.getLessonState?.({ schemaVersion: 4, payload: { lessonId: 'week-1-day-1' } });
    expect(ipcRenderer.invoke).toHaveBeenCalledWith('lesson-state:get', {
      schemaVersion: 4,
      payload: { lessonId: 'week-1-day-1' },
    });
    const state = {
      activeLessonId: 'week-1-day-1',
      activeTab: 'lesson',
      activeSectionId: null,
      completedSectionIds: [],
    };
    await api?.saveLessonState?.({
      schemaVersion: 4,
      payload: { lessonId: 'week-1-day-1', state },
    });
    expect(ipcRenderer.invoke).toHaveBeenCalledWith('lesson-state:save', {
      schemaVersion: 4,
      payload: { lessonId: 'week-1-day-1', state },
    });
    await api?.createLessonCheckpoint?.({
      schemaVersion: 4,
      payload: { lessonId: 'week-1-day-1', state },
    });
    expect(ipcRenderer.invoke).toHaveBeenCalledWith('lesson-checkpoint:create', {
      schemaVersion: 4,
      payload: { lessonId: 'week-1-day-1', state },
    });
    await api?.listLessonCheckpoints?.({
      schemaVersion: 4,
      payload: { lessonId: 'week-1-day-1' },
    });
    expect(ipcRenderer.invoke).toHaveBeenCalledWith('lesson-checkpoints:list', {
      schemaVersion: 4,
      payload: { lessonId: 'week-1-day-1' },
    });
    await api?.restoreLessonCheckpoint?.({
      schemaVersion: 4,
      payload: { lessonId: 'week-1-day-1', checkpointId: 'checkpoint-1' },
    });
    expect(ipcRenderer.invoke).toHaveBeenCalledWith('lesson-checkpoint:restore', {
      schemaVersion: 4,
      payload: { lessonId: 'week-1-day-1', checkpointId: 'checkpoint-1' },
    });

    const listener = vi.fn();
    const unsubscribe = api?.onTutorStream?.(listener) as (() => void) | undefined;
    const registeredListener = ipcRenderer.on.mock.calls[0]?.[1];
    expect(ipcRenderer.on).toHaveBeenCalledWith('tutor:stream', expect.any(Function));
    registeredListener?.({}, { schemaVersion: 4, payload: { type: 'done', requestId: 'req-1' } });
    expect(listener).toHaveBeenCalledWith({
      schemaVersion: 4,
      payload: { type: 'done', requestId: 'req-1' },
    });
    unsubscribe?.();
    expect(ipcRenderer.removeListener).toHaveBeenCalledWith('tutor:stream', registeredListener);
  });
});
