/**
 * Runs the lesson voice worker on demand, one sentence at a time, and stops it after a
 * quiet period so the model does not hold memory while nobody is listening.
 */
export interface VoiceWorkerProcess {
  postMessage(message: unknown): void;
  on(event: 'message', listener: (message: unknown) => void): void;
  on(event: 'exit', listener: (code: number) => void): void;
  kill(): boolean;
}

export interface LessonVoiceEngineOptions {
  readonly startWorker: () => VoiceWorkerProcess;
  readonly idleTimeoutMs?: number;
  readonly requestTimeoutMs?: number;
}

export interface SynthesizedSpeech {
  readonly samples: Float32Array;
  readonly sampleRate: number;
}

interface WorkerReply {
  readonly id: number;
  readonly ok: boolean;
  readonly samples?: Float32Array;
  readonly sampleRate?: number;
}

const isWorkerReply = (value: unknown): value is WorkerReply =>
  typeof value === 'object' &&
  value !== null &&
  typeof (value as WorkerReply).id === 'number' &&
  typeof (value as WorkerReply).ok === 'boolean';

export class LessonVoiceEngine {
  private worker: VoiceWorkerProcess | null = null;
  private nextId = 1;
  private idleTimer: ReturnType<typeof setTimeout> | null = null;
  private readonly pending = new Map<
    number,
    {
      resolve: (speech: SynthesizedSpeech) => void;
      reject: (error: Error) => void;
      timer: ReturnType<typeof setTimeout>;
    }
  >();

  constructor(private readonly options: LessonVoiceEngineOptions) {}

  private ensureWorker(): VoiceWorkerProcess {
    if (this.worker) return this.worker;
    const worker = this.options.startWorker();
    worker.on('message', (message) => {
      if (!isWorkerReply(message)) return;
      const request = this.pending.get(message.id);
      if (!request) return;
      this.pending.delete(message.id);
      clearTimeout(request.timer);
      if (message.ok && message.samples instanceof Float32Array && message.sampleRate) {
        request.resolve({ samples: message.samples, sampleRate: message.sampleRate });
      } else {
        request.reject(new Error('The lesson voice could not read this sentence.'));
      }
      this.scheduleIdleStop();
    });
    worker.on('exit', () => {
      if (this.worker !== worker) return;
      this.worker = null;
      this.failPending('The lesson voice stopped unexpectedly.');
    });
    this.worker = worker;
    return worker;
  }

  private scheduleIdleStop(): void {
    if (this.idleTimer) clearTimeout(this.idleTimer);
    if (this.pending.size > 0) return;
    this.idleTimer = setTimeout(() => this.stop(), this.options.idleTimeoutMs ?? 5 * 60_000);
  }

  private failPending(message: string): void {
    for (const [id, request] of this.pending) {
      clearTimeout(request.timer);
      request.reject(new Error(message));
      this.pending.delete(id);
    }
  }

  synthesize(text: string, speed = 1): Promise<SynthesizedSpeech> {
    if (this.idleTimer) clearTimeout(this.idleTimer);
    const worker = this.ensureWorker();
    const id = this.nextId++;
    return new Promise((resolve, reject) => {
      const timer = setTimeout(() => {
        this.pending.delete(id);
        reject(new Error('The lesson voice took too long to respond.'));
        this.scheduleIdleStop();
      }, this.options.requestTimeoutMs ?? 120_000);
      this.pending.set(id, { resolve, reject, timer });
      worker.postMessage({ id, text, speed });
    });
  }

  stop(): void {
    if (this.idleTimer) clearTimeout(this.idleTimer);
    this.idleTimer = null;
    const worker = this.worker;
    this.worker = null;
    this.failPending('The lesson voice was stopped.');
    worker?.kill();
  }
}

/** 16-bit mono PCM WAV, the format every Chromium audio element plays. */
export const encodeWav = ({ samples, sampleRate }: SynthesizedSpeech): Uint8Array => {
  const bytes = new Uint8Array(44 + samples.length * 2);
  const view = new DataView(bytes.buffer);
  const writeText = (offset: number, text: string): void => {
    for (let index = 0; index < text.length; index += 1) {
      view.setUint8(offset + index, text.charCodeAt(index));
    }
  };
  writeText(0, 'RIFF');
  view.setUint32(4, 36 + samples.length * 2, true);
  writeText(8, 'WAVE');
  writeText(12, 'fmt ');
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true);
  view.setUint16(22, 1, true);
  view.setUint32(24, sampleRate, true);
  view.setUint32(28, sampleRate * 2, true);
  view.setUint16(32, 2, true);
  view.setUint16(34, 16, true);
  writeText(36, 'data');
  view.setUint32(40, samples.length * 2, true);
  for (let index = 0; index < samples.length; index += 1) {
    const sample = Math.max(-1, Math.min(1, samples[index]!));
    view.setInt16(44 + index * 2, Math.round(sample * 32767), true);
  }
  return bytes;
};
