import { ModelWorker, type ModelWorkerProcess, type ModelWorkerTimeouts } from './model-worker.js';
import type { LocalModel } from './lesson-voice-store.js';

/** Is somebody speaking? Silero VAD (MIT): about 0.3 ms for each 32 ms of sound. */
export const SPEECH_MODEL: LocalModel = {
  id: 'silero-vad',
  repo: 'onnx-community/silero-vad',
  revision: 'e71cae966052b992a7eca6b17738916ce0eca4ec',
  files: [
    {
      path: 'onnx/model.onnx',
      size: 2_243_022,
      sha256: 'a4a068cd6cf1ea8355b84327595838ca748ec29a25bc91fc82e6c299ccdc5808',
    },
  ],
};

/** Did they finish, or only pause? Smart Turn v3.2 (BSD-2-Clause): about 0.2 s a question. */
export const TURN_MODEL: LocalModel = {
  id: 'smart-turn',
  repo: 'pipecat-ai/smart-turn-v3',
  revision: 'f766f81d3cfdf7737ac64aad813d91bbfd56bf93',
  files: [
    {
      path: 'smart-turn-v3.2-cpu.onnx',
      size: 8_679_182,
      sha256: '2bb026316b14a660486a75b1733cd3fbab8c2fd0314dc9af7be49f8cca967e4f',
    },
  ],
};

/** Tells hands-free voice chat when the learner starts and finishes speaking. */
export class SpeechTurns {
  private readonly worker: ModelWorker<number[]>;

  constructor(options: ModelWorkerTimeouts & { readonly startWorker: () => ModelWorkerProcess }) {
    this.worker = new ModelWorker({
      ...options,
      name: 'The turn model',
      parse: ({ scores }) =>
        Array.isArray(scores) && scores.every((score) => typeof score === 'number') ? scores : null,
    });
  }

  /** How likely speech is, 0 to 1, for each frame. `restart` forgets the sound before it. */
  hear(samples: Float32Array, restart: boolean): Promise<number[]> {
    return this.worker.request({ kind: 'hear', samples, restart });
  }

  /** How likely it is, 0 to 1, that the speaker has finished. */
  async finished(samples: Float32Array): Promise<number> {
    return (await this.worker.request({ kind: 'finished', samples }))[0] ?? 0;
  }

  stop(): void {
    this.worker.stop();
  }
}
