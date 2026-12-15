import {
  IPC_SCHEMA_VERSION,
  VOICE_FRAME_SAMPLES,
  VOICE_SAMPLE_RATE,
  validateIpcRequest,
  validateIpcResponse,
  type IpcResponse,
  type LessonAudioStatus,
} from '@learn-to-vibe-code/shared';
import { isTrustedRendererUrl } from './security.js';
import { encodeWav, type SynthesizedSpeech } from './lesson-voice-engine.js';

export const VOICE_CHAT_NOT_INSTALLED_MESSAGE = 'Voice chat is not downloaded yet.';

export interface VoiceChatSenderEvent {
  readonly senderFrame?: { readonly url?: string } | null;
}

interface ModelStore {
  status(): Promise<LessonAudioStatus>;
  startDownload(): Promise<LessonAudioStatus>;
  cancelDownload(): void;
}

export interface VoiceChatIpcDependencies {
  readonly expectedRendererUrl: string;
  readonly voiceStore: ModelStore;
  readonly listeningStores: readonly ModelStore[];
  readonly voice: { synthesize(text: string, speed?: number): Promise<SynthesizedSpeech> };
  readonly listener: { transcribe(samples: Float32Array): Promise<string> };
  readonly turns: {
    hear(samples: Float32Array, restart: boolean): Promise<number[]>;
    finished(samples: Float32Array): Promise<number>;
  };
}

/** All models as one download: ready only when every one is. */
export const combineModelStatus = (statuses: readonly LessonAudioStatus[]): LessonAudioStatus => {
  const has = (state: LessonAudioStatus['state']): boolean =>
    statuses.some((status) => status.state === state);
  const state = has('downloading')
    ? 'downloading'
    : has('error')
      ? 'error'
      : has('not_installed')
        ? 'not_installed'
        : 'ready';
  return {
    state,
    downloadedBytes: statuses.reduce((sum, status) => sum + status.downloadedBytes, 0),
    totalBytes: statuses.reduce((sum, status) => sum + status.totalBytes, 0),
    error: state === 'error' ? (statuses.find((status) => status.error)?.error ?? null) : null,
  };
};

/**
 * Voice chat with the Tutor. Listening and speaking both happen on this PC: the recording is
 * turned into text here, is never saved, and only that text goes to the Tutor like typed text.
 */
export const createVoiceChatIpcHandlers = (dependencies: VoiceChatIpcDependencies) => {
  const stores = [dependencies.voiceStore, ...dependencies.listeningStores];

  const assertAuthorized = (event: VoiceChatSenderEvent): void => {
    if (!isTrustedRendererUrl(event.senderFrame?.url, dependencies.expectedRendererUrl)) {
      throw new Error('Unauthorized IPC sender.');
    }
  };
  const readStatus = async (): Promise<LessonAudioStatus> =>
    combineModelStatus(await Promise.all(stores.map((store) => store.status())));
  const assertInstalled = async (): Promise<void> => {
    if ((await readStatus()).state !== 'ready') throw new Error(VOICE_CHAT_NOT_INSTALLED_MESSAGE);
  };

  const statusHandler =
    <C extends 'voice-chat:status' | 'voice-chat:download' | 'voice-chat:cancel'>(
      channel: C,
      act: () => Promise<unknown> | void,
    ) =>
    async (event: VoiceChatSenderEvent, input: unknown): Promise<IpcResponse<C>> => {
      assertAuthorized(event);
      const request = validateIpcRequest(channel, input);
      await act();
      return validateIpcResponse(channel, request, {
        schemaVersion: IPC_SCHEMA_VERSION,
        payload: await readStatus(),
      });
    };

  return {
    status: statusHandler('voice-chat:status', () => undefined),
    // A model that is already installed is left alone by its store.
    download: statusHandler('voice-chat:download', () =>
      Promise.all(stores.map((store) => store.startDownload())),
    ),
    cancel: statusHandler('voice-chat:cancel', () =>
      stores.forEach((store) => store.cancelDownload()),
    ),

    /** Loads the models before the first question, so the learner does not wait for it. */
    async warm(
      event: VoiceChatSenderEvent,
      input: unknown,
    ): Promise<IpcResponse<'voice-chat:warm'>> {
      assertAuthorized(event);
      const request = validateIpcRequest('voice-chat:warm', input);
      await assertInstalled();
      await Promise.all([
        dependencies.listener.transcribe(new Float32Array(VOICE_SAMPLE_RATE)),
        dependencies.voice.synthesize('Okay.'),
        dependencies.turns.hear(new Float32Array(VOICE_FRAME_SAMPLES), true),
        dependencies.turns.finished(new Float32Array(VOICE_SAMPLE_RATE)),
      ]);
      return validateIpcResponse('voice-chat:warm', request, {
        schemaVersion: IPC_SCHEMA_VERSION,
        payload: { ready: true },
      });
    },

    async transcribe(
      event: VoiceChatSenderEvent,
      input: unknown,
    ): Promise<IpcResponse<'voice-chat:transcribe'>> {
      assertAuthorized(event);
      const request = validateIpcRequest('voice-chat:transcribe', input);
      await assertInstalled();
      return validateIpcResponse('voice-chat:transcribe', request, {
        schemaVersion: IPC_SCHEMA_VERSION,
        payload: { text: await dependencies.listener.transcribe(request.payload.samples) },
      });
    },

    async hear(
      event: VoiceChatSenderEvent,
      input: unknown,
    ): Promise<IpcResponse<'voice-chat:hear'>> {
      assertAuthorized(event);
      const request = validateIpcRequest('voice-chat:hear', input);
      await assertInstalled();
      const { samples, restart } = request.payload;
      return validateIpcResponse('voice-chat:hear', request, {
        schemaVersion: IPC_SCHEMA_VERSION,
        payload: { scores: await dependencies.turns.hear(samples, restart) },
      });
    },

    async finished(
      event: VoiceChatSenderEvent,
      input: unknown,
    ): Promise<IpcResponse<'voice-chat:finished'>> {
      assertAuthorized(event);
      const request = validateIpcRequest('voice-chat:finished', input);
      await assertInstalled();
      return validateIpcResponse('voice-chat:finished', request, {
        schemaVersion: IPC_SCHEMA_VERSION,
        payload: { score: await dependencies.turns.finished(request.payload.samples) },
      });
    },

    async speak(
      event: VoiceChatSenderEvent,
      input: unknown,
    ): Promise<IpcResponse<'voice-chat:speak'>> {
      assertAuthorized(event);
      const request = validateIpcRequest('voice-chat:speak', input);
      await assertInstalled();
      return validateIpcResponse('voice-chat:speak', request, {
        schemaVersion: IPC_SCHEMA_VERSION,
        payload: { wav: encodeWav(await dependencies.voice.synthesize(request.payload.text)) },
      });
    },
  };
};
