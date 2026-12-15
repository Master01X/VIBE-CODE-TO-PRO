import { ModelWorker, type ModelWorkerProcess, type ModelWorkerTimeouts } from './model-worker.js';

export type VoiceWorkerProcess = ModelWorkerProcess;

export interface LessonVoiceEngineOptions extends ModelWorkerTimeouts {
  readonly startWorker: () => VoiceWorkerProcess;
}

export interface SynthesizedSpeech {
  readonly samples: Float32Array;
  readonly sampleRate: number;
}

/** Runs the lesson voice worker on demand, one sentence per request. */
export class LessonVoiceEngine {
  private readonly worker: ModelWorker<SynthesizedSpeech>;

  constructor(options: LessonVoiceEngineOptions) {
    this.worker = new ModelWorker({
      ...options,
      name: 'The lesson voice',
      parse: ({ samples, sampleRate }) =>
        samples instanceof Float32Array && typeof sampleRate === 'number' && sampleRate > 0
          ? { samples, sampleRate }
          : null,
    });
  }

  synthesize(text: string, speed = 1): Promise<SynthesizedSpeech> {
    return this.worker.request({ text, speed });
  }

  stop(): void {
    this.worker.stop();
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
