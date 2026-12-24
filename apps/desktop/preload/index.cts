// Electron requires a CommonJS preload when renderer sandboxing is enabled.
// eslint-disable-next-line @typescript-eslint/no-require-imports
import electron = require('electron');
import type {
  IpcEventPayload,
  IpcRequest,
  IpcResponse,
  PreloadApi,
} from '@learn-to-vibe-code/shared';

const { contextBridge, ipcRenderer } = electron;

const api: PreloadApi = Object.freeze({
  getAppVersion: (request: IpcRequest<'app:get-version'>) =>
    ipcRenderer.invoke('app:get-version', request) as Promise<IpcResponse<'app:get-version'>>,
  checkForUpdates: (request: IpcRequest<'updates:check'>) =>
    ipcRenderer.invoke('updates:check', request) as Promise<IpcResponse<'updates:check'>>,
  openUpdateUrl: (request: IpcRequest<'updates:open-url'>) =>
    ipcRenderer.invoke('updates:open-url', request) as Promise<IpcResponse<'updates:open-url'>>,
  getUpdateStatus: (request: IpcRequest<'updates:status'>) =>
    ipcRenderer.invoke('updates:status', request) as Promise<IpcResponse<'updates:status'>>,
  installUpdate: (request: IpcRequest<'updates:install'>) =>
    ipcRenderer.invoke('updates:install', request) as Promise<IpcResponse<'updates:install'>>,
  getSpecPack: (request: IpcRequest<'spec-pack:get'>) =>
    ipcRenderer.invoke('spec-pack:get', request) as Promise<IpcResponse<'spec-pack:get'>>,
  saveSpecPack: (request: IpcRequest<'spec-pack:save'>) =>
    ipcRenderer.invoke('spec-pack:save', request) as Promise<IpcResponse<'spec-pack:save'>>,
  exportSpecPack: (request: IpcRequest<'spec-pack:export'>) =>
    ipcRenderer.invoke('spec-pack:export', request) as Promise<IpcResponse<'spec-pack:export'>>,
  getSettings: (request: IpcRequest<'settings:get'>) =>
    ipcRenderer.invoke('settings:get', request) as Promise<IpcResponse<'settings:get'>>,
  updateSettings: (request: IpcRequest<'settings:update'>) =>
    ipcRenderer.invoke('settings:update', request) as Promise<IpcResponse<'settings:update'>>,
  listModels: (request: IpcRequest<'models:list'>) =>
    ipcRenderer.invoke('models:list', request) as Promise<IpcResponse<'models:list'>>,
  getWorkspaceFolder: (request: IpcRequest<'workspace:get-folder'>) =>
    ipcRenderer.invoke('workspace:get-folder', request) as Promise<
      IpcResponse<'workspace:get-folder'>
    >,
  chooseWorkspaceFolder: (request: IpcRequest<'workspace:choose-folder'>) =>
    ipcRenderer.invoke('workspace:choose-folder', request) as Promise<
      IpcResponse<'workspace:choose-folder'>
    >,
  clearWorkspaceFolder: (request: IpcRequest<'workspace:clear-folder'>) =>
    ipcRenderer.invoke('workspace:clear-folder', request) as Promise<
      IpcResponse<'workspace:clear-folder'>
    >,
  exportBackup: (request: IpcRequest<'settings:export'>) =>
    ipcRenderer.invoke('settings:export', request) as Promise<IpcResponse<'settings:export'>>,
  importBackup: (request: IpcRequest<'settings:import'>) =>
    ipcRenderer.invoke('settings:import', request) as Promise<IpcResponse<'settings:import'>>,
  setKey: (request: IpcRequest<'keys:set'>) =>
    ipcRenderer.invoke('keys:set', request) as Promise<IpcResponse<'keys:set'>>,
  removeKey: (request: IpcRequest<'keys:remove'>) =>
    ipcRenderer.invoke('keys:remove', request) as Promise<IpcResponse<'keys:remove'>>,
  testKey: (request: IpcRequest<'keys:test'>) =>
    ipcRenderer.invoke('keys:test', request) as Promise<IpcResponse<'keys:test'>>,
  sendTutorMessage: (request: IpcRequest<'tutor:send'>) =>
    ipcRenderer.invoke('tutor:send', request) as Promise<IpcResponse<'tutor:send'>>,
  cancelTutorRequest: (request: IpcRequest<'tutor:cancel'>) =>
    ipcRenderer.invoke('tutor:cancel', request) as Promise<IpcResponse<'tutor:cancel'>>,
  submitForScore: (request: IpcRequest<'scorer:submit'>) =>
    ipcRenderer.invoke('scorer:submit', request) as Promise<IpcResponse<'scorer:submit'>>,
  getUsage: (request: IpcRequest<'usage:get'>) =>
    ipcRenderer.invoke('usage:get', request) as Promise<IpcResponse<'usage:get'>>,
  listLessons: (request: IpcRequest<'lessons:list'>) =>
    ipcRenderer.invoke('lessons:list', request) as Promise<IpcResponse<'lessons:list'>>,
  getLesson: (request: IpcRequest<'lessons:get'>) =>
    ipcRenderer.invoke('lessons:get', request) as Promise<IpcResponse<'lessons:get'>>,
  getLessonScore: (request: IpcRequest<'lesson-score:get'>) =>
    ipcRenderer.invoke('lesson-score:get', request) as Promise<IpcResponse<'lesson-score:get'>>,
  getLessonAttempt: (request: IpcRequest<'lesson-score:attempt'>) =>
    ipcRenderer.invoke('lesson-score:attempt', request) as Promise<
      IpcResponse<'lesson-score:attempt'>
    >,
  listLessonScores: (request: IpcRequest<'lesson-scores:list'>) =>
    ipcRenderer.invoke('lesson-scores:list', request) as Promise<IpcResponse<'lesson-scores:list'>>,
  getLessonState: (request: IpcRequest<'lesson-state:get'>) =>
    ipcRenderer.invoke('lesson-state:get', request) as Promise<IpcResponse<'lesson-state:get'>>,
  saveLessonState: (request: IpcRequest<'lesson-state:save'>) =>
    ipcRenderer.invoke('lesson-state:save', request) as Promise<IpcResponse<'lesson-state:save'>>,
  createLessonCheckpoint: (request: IpcRequest<'lesson-checkpoint:create'>) =>
    ipcRenderer.invoke('lesson-checkpoint:create', request) as Promise<
      IpcResponse<'lesson-checkpoint:create'>
    >,
  listLessonCheckpoints: (request: IpcRequest<'lesson-checkpoints:list'>) =>
    ipcRenderer.invoke('lesson-checkpoints:list', request) as Promise<
      IpcResponse<'lesson-checkpoints:list'>
    >,
  restoreLessonCheckpoint: (request: IpcRequest<'lesson-checkpoint:restore'>) =>
    ipcRenderer.invoke('lesson-checkpoint:restore', request) as Promise<
      IpcResponse<'lesson-checkpoint:restore'>
    >,
  getLessonAudioStatus: (request: IpcRequest<'lesson-audio:status'>) =>
    ipcRenderer.invoke('lesson-audio:status', request) as Promise<
      IpcResponse<'lesson-audio:status'>
    >,
  downloadLessonAudio: (request: IpcRequest<'lesson-audio:download'>) =>
    ipcRenderer.invoke('lesson-audio:download', request) as Promise<
      IpcResponse<'lesson-audio:download'>
    >,
  cancelLessonAudioDownload: (request: IpcRequest<'lesson-audio:cancel'>) =>
    ipcRenderer.invoke('lesson-audio:cancel', request) as Promise<
      IpcResponse<'lesson-audio:cancel'>
    >,
  removeLessonAudio: (request: IpcRequest<'lesson-audio:remove'>) =>
    ipcRenderer.invoke('lesson-audio:remove', request) as Promise<
      IpcResponse<'lesson-audio:remove'>
    >,
  getLessonAudioSentences: (request: IpcRequest<'lesson-audio:sentences'>) =>
    ipcRenderer.invoke('lesson-audio:sentences', request) as Promise<
      IpcResponse<'lesson-audio:sentences'>
    >,
  speakLessonSentence: (request: IpcRequest<'lesson-audio:speak'>) =>
    ipcRenderer.invoke('lesson-audio:speak', request) as Promise<IpcResponse<'lesson-audio:speak'>>,
  getVoiceChatStatus: (request: IpcRequest<'voice-chat:status'>) =>
    ipcRenderer.invoke('voice-chat:status', request) as Promise<IpcResponse<'voice-chat:status'>>,
  downloadVoiceChat: (request: IpcRequest<'voice-chat:download'>) =>
    ipcRenderer.invoke('voice-chat:download', request) as Promise<
      IpcResponse<'voice-chat:download'>
    >,
  cancelVoiceChatDownload: (request: IpcRequest<'voice-chat:cancel'>) =>
    ipcRenderer.invoke('voice-chat:cancel', request) as Promise<IpcResponse<'voice-chat:cancel'>>,
  warmVoiceChat: (request: IpcRequest<'voice-chat:warm'>) =>
    ipcRenderer.invoke('voice-chat:warm', request) as Promise<IpcResponse<'voice-chat:warm'>>,
  transcribeSpeech: (request: IpcRequest<'voice-chat:transcribe'>) =>
    ipcRenderer.invoke('voice-chat:transcribe', request) as Promise<
      IpcResponse<'voice-chat:transcribe'>
    >,
  hearSpeech: (request: IpcRequest<'voice-chat:hear'>) =>
    ipcRenderer.invoke('voice-chat:hear', request) as Promise<IpcResponse<'voice-chat:hear'>>,
  hasFinishedSpeaking: (request: IpcRequest<'voice-chat:finished'>) =>
    ipcRenderer.invoke('voice-chat:finished', request) as Promise<
      IpcResponse<'voice-chat:finished'>
    >,
  speakReply: (request: IpcRequest<'voice-chat:speak'>) =>
    ipcRenderer.invoke('voice-chat:speak', request) as Promise<IpcResponse<'voice-chat:speak'>>,
  onTutorStream: (listener: (event: IpcEventPayload<'tutor:stream'>) => void): (() => void) => {
    const handler = (_event: Electron.IpcRendererEvent, payload: unknown): void => {
      listener(payload as IpcEventPayload<'tutor:stream'>);
    };
    ipcRenderer.on('tutor:stream', handler);
    return () => ipcRenderer.removeListener('tutor:stream', handler);
  },
});

contextBridge.exposeInMainWorld('learnToVibeCode', api);
// The same text as OPEN_COURSE_ARGUMENT in main/security.ts: a sandboxed preload cannot import it.
contextBridge.exposeInMainWorld('vibelyCourseOpen', process.argv.includes('--vibely-open-course'));
