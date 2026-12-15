import { describe, expect, it, vi } from 'vitest';
import {
  IPC_SCHEMA_VERSION,
  MAX_VOICE_SECONDS,
  VOICE_SAMPLE_RATE,
  type LessonAudioStatus,
} from '@learn-to-vibe-code/shared';
import { modelFileUrl } from '../main/lesson-voice-store.js';
import { LISTENING_MODEL, SpeechListener } from '../main/speech-listener.js';
import { combineModelStatus, createVoiceChatIpcHandlers } from '../main/voice-chat-ipc.js';

const url = 'file:///app/index.html';
const own = { senderFrame: { url } };
const request = (payload: object = {}) => ({ schemaVersion: IPC_SCHEMA_VERSION, payload });
const status = (state: LessonAudioStatus['state'], totalBytes = 10): LessonAudioStatus => ({
  state,
  downloadedBytes: state === 'ready' ? totalBytes : 0,
  totalBytes,
  error: state === 'error' ? 'offline' : null,
});

const create = (listening: LessonAudioStatus['state'] = 'ready') => {
  const store = (state: LessonAudioStatus['state']) => ({
    status: vi.fn(async () => status(state)),
    startDownload: vi.fn(async () => status(state)),
    cancelDownload: vi.fn(),
  });
  const voiceStore = store('ready');
  const listeningStore = store(listening);
  const voice = {
    synthesize: vi.fn(async () => ({ samples: new Float32Array([0, 0.5]), sampleRate: 24_000 })),
  };
  const listener = { transcribe: vi.fn(async () => 'hello there') };
  const handlers = createVoiceChatIpcHandlers({
    expectedRendererUrl: url,
    voiceStore,
    listeningStore,
    voice,
    listener,
  });
  return { handlers, voiceStore, listeningStore, voice, listener };
};

describe('voice chat IPC', () => {
  it('reports two downloads as one', () => {
    expect(combineModelStatus([status('ready', 300), status('not_installed', 60)])).toEqual({
      state: 'not_installed',
      downloadedBytes: 300,
      totalBytes: 360,
      error: null,
    });
    expect(combineModelStatus([status('error'), status('downloading')])).toMatchObject({
      state: 'downloading',
      error: null,
    });
    expect(combineModelStatus([status('error'), status('ready')]).error).toBe('offline');
    expect(combineModelStatus([status('ready'), status('ready')]).state).toBe('ready');
  });

  it('pins the listening model to one revision with hashes', () => {
    expect(modelFileUrl(LISTENING_MODEL, 'config.json')).toBe(
      `https://huggingface.co/onnx-community/moonshine-base-ONNX/resolve/${LISTENING_MODEL.revision}/config.json`,
    );
    for (const file of LISTENING_MODEL.files) expect(file.sha256).toMatch(/^[0-9a-f]{64}$/);
  });

  it('turns speech into text, and text into speech', async () => {
    const { handlers, listener, voice } = create();
    const samples = new Float32Array(VOICE_SAMPLE_RATE);
    expect((await handlers.transcribe(own, request({ samples }))).payload.text).toBe('hello there');
    expect(listener.transcribe).toHaveBeenCalledExactlyOnceWith(samples);
    const { wav } = (await handlers.speak(own, request({ text: 'Good question.' }))).payload;
    expect(new TextDecoder().decode(wav.slice(0, 4))).toBe('RIFF');
    expect(voice.synthesize).toHaveBeenCalledExactlyOnceWith('Good question.');
    expect((await handlers.warm(own, request())).payload.ready).toBe(true);
  });

  it('refuses recordings and texts that are empty or too long', async () => {
    const { handlers } = create();
    for (const length of [0, VOICE_SAMPLE_RATE * MAX_VOICE_SECONDS + 1])
      await expect(
        handlers.transcribe(own, request({ samples: new Float32Array(length) })),
      ).rejects.toThrow();
    await expect(handlers.speak(own, request({ text: '' }))).rejects.toThrow();
    await expect(handlers.speak(own, request({ text: 'a'.repeat(361) }))).rejects.toThrow();
  });

  it('starts nothing before the download, and nothing for another page', async () => {
    const { handlers, listener, listeningStore } = create('not_installed');
    await expect(handlers.warm(own, request())).rejects.toThrow('not downloaded');
    expect(listener.transcribe).not.toHaveBeenCalled();
    expect((await handlers.download(own, request())).payload.state).toBe('not_installed');
    expect(listeningStore.startDownload).toHaveBeenCalledOnce();
    await handlers.cancel(own, request());
    expect(listeningStore.cancelDownload).toHaveBeenCalledOnce();

    const stranger = { senderFrame: { url: 'https://untrusted.invalid' } };
    await expect(handlers.status(stranger, request())).rejects.toThrow('Unauthorized');
    await expect(handlers.warm(stranger, request())).rejects.toThrow('Unauthorized');
  });

  it('passes the samples to the listening process and trims its text', async () => {
    let reply: (message: unknown) => void = () => undefined;
    const postMessage = vi.fn((message: unknown) =>
      reply({ id: (message as { id: number }).id, ok: true, text: ' hi ' }),
    );
    const listener = new SpeechListener({
      startWorker: () => ({
        postMessage,
        on: (event: string, handler: (value: never) => void) => {
          if (event === 'message') reply = handler as (message: unknown) => void;
        },
        kill: () => true,
      }),
    });
    await expect(listener.transcribe(new Float32Array(4))).resolves.toBe('hi');
    listener.stop();
  });
});
