import { describe, expect, it, vi } from 'vitest';
import {
  LessonVoiceEngine,
  encodeWav,
  type VoiceWorkerProcess,
} from '../main/lesson-voice-engine.js';

interface SentMessage {
  readonly id: number;
  readonly text: string;
}

const createWorker = () => {
  const messageListeners: ((message: unknown) => void)[] = [];
  const exitListeners: ((code: number) => void)[] = [];
  const sent: SentMessage[] = [];
  const kill = vi.fn(() => true);
  const process = {
    postMessage: (message: unknown) => sent.push(message as SentMessage),
    on: (event: 'message' | 'exit', listener: (value: unknown) => void) => {
      if (event === 'message') messageListeners.push(listener);
      else exitListeners.push(listener as (code: number) => void);
    },
    kill,
  } as unknown as VoiceWorkerProcess;
  return {
    process,
    sent,
    kill,
    reply: (message: unknown) => messageListeners.forEach((listener) => listener(message)),
    exit: () => exitListeners.forEach((listener) => listener(1)),
  };
};

const ok = (id: number, value: number) => ({
  id,
  ok: true,
  samples: new Float32Array([value]),
  sampleRate: 24_000,
});

describe('LessonVoiceEngine', () => {
  it('starts the worker once and resolves each sentence by its id', async () => {
    const worker = createWorker();
    const startWorker = vi.fn(() => worker.process);
    const engine = new LessonVoiceEngine({ startWorker, idleTimeoutMs: 60_000 });

    const first = engine.synthesize('Hello there.');
    const second = engine.synthesize('Second sentence.');
    expect(startWorker).toHaveBeenCalledTimes(1);
    expect(worker.sent.map((message) => message.text)).toEqual([
      'Hello there.',
      'Second sentence.',
    ]);

    worker.reply(ok(worker.sent[1]!.id, 0.5));
    worker.reply(ok(worker.sent[0]!.id, 0.1));

    expect((await second).samples[0]).toBeCloseTo(0.5);
    expect((await first).samples[0]).toBeCloseTo(0.1);
    engine.stop();
  });

  it('rejects a sentence the worker could not read, and pending ones when it exits', async () => {
    const worker = createWorker();
    const engine = new LessonVoiceEngine({ startWorker: () => worker.process });

    const failed = engine.synthesize('One.');
    worker.reply({ id: worker.sent[0]!.id, ok: false });
    await expect(failed).rejects.toThrow('could not read');

    const pending = engine.synthesize('Two.');
    worker.exit();
    await expect(pending).rejects.toThrow('stopped unexpectedly');
    engine.stop();
  });

  it('stops the worker after the idle period', async () => {
    vi.useFakeTimers();
    try {
      const worker = createWorker();
      const engine = new LessonVoiceEngine({
        startWorker: () => worker.process,
        idleTimeoutMs: 1_000,
      });
      const speech = engine.synthesize('One.');
      worker.reply(ok(worker.sent[0]!.id, 0));
      await speech;
      vi.advanceTimersByTime(1_001);
      expect(worker.kill).toHaveBeenCalled();
    } finally {
      vi.useRealTimers();
    }
  });
});

describe('encodeWav', () => {
  it('writes a 16-bit mono PCM WAV and clamps samples', () => {
    const wav = encodeWav({ samples: new Float32Array([0, 1, -2]), sampleRate: 24_000 });
    const view = new DataView(wav.buffer);
    expect(new TextDecoder().decode(wav.slice(0, 4))).toBe('RIFF');
    expect(new TextDecoder().decode(wav.slice(8, 12))).toBe('WAVE');
    expect(view.getUint32(24, true)).toBe(24_000);
    expect(view.getUint32(40, true)).toBe(6);
    expect(view.getInt16(46, true)).toBe(32767);
    expect(view.getInt16(48, true)).toBe(-32767);
  });
});
