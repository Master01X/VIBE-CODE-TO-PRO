import { ModelWorker, type ModelWorkerProcess, type ModelWorkerTimeouts } from './model-worker.js';
import type { LocalModel } from './lesson-voice-store.js';

/**
 * Speech to text for voice chat: Moonshine base (English, MIT), 8-bit ONNX. Measured on a
 * 4-core PC it needs 0.3-0.8 s for 3-9 s of speech, and the recording never leaves the PC.
 */
export const LISTENING_MODEL: LocalModel = {
  id: 'moonshine',
  repo: 'onnx-community/moonshine-base-ONNX',
  revision: 'b1e9b6aae3c3c7298f10c3798393fdf38e8fbbad',
  files: [
    {
      path: 'config.json',
      size: 922,
      sha256: 'fab7241d1e9fc6c2370c4c6dfb5da79bb54d67ed9ab6b507ac51d29d2abe01d1',
    },
    {
      path: 'generation_config.json',
      size: 147,
      sha256: 'f9b3f711b57be7def2e50a8942f64f36ee0a55fad5b84ff93a687b6c5bcc1d44',
    },
    {
      path: 'preprocessor_config.json',
      size: 128,
      sha256: 'fa43a7017ef85cd1d0fba0d9aae77c8adb16990ae6f11115631f41ec5d8aa679',
    },
    {
      path: 'tokenizer.json',
      size: 3_761_754,
      sha256: '7b913404bdd039af4756783218af4440bc07fb7d6d8258d677e34f95b3ec416f',
    },
    {
      path: 'tokenizer_config.json',
      size: 135_735,
      sha256: 'edaee394565d428ea98a663ae7209cdcfeefc5585c42d7a570ff7c986df2cd15',
    },
    {
      path: 'onnx/encoder_model_quantized.onnx',
      size: 20_513_063,
      sha256: '1dd9ab0a7f987113d30affcba5a068d11c8f90fa0223caa3e491ade431ad9751',
    },
    {
      path: 'onnx/decoder_model_merged_quantized.onnx',
      size: 42_498_870,
      sha256: 'cc9f3cd6698a369c6008b41aa60aa3fb3322e7f03c9bdf19d8e6b7200afca4f3',
    },
  ],
};

/**
 * Removes what the listening model adds by itself: quotation marks around the words and, for
 * unclear sound, text that looks like a subtitle file.
 */
export const cleanTranscript = (text: string): string =>
  /\d\d:\d\d:\d\d/.test(text)
    ? ''
    : text
        .trim()
        .replace(/^["'“”‘’\s]+(?=\S)/, '')
        .replace(/["“”\s]+$|(?<=[.?!,])['’]+$/g, '');

export class SpeechListener {
  private readonly worker: ModelWorker<string>;

  constructor(options: ModelWorkerTimeouts & { readonly startWorker: () => ModelWorkerProcess }) {
    this.worker = new ModelWorker({
      ...options,
      name: 'The listening model',
      parse: ({ text }) => (typeof text === 'string' ? cleanTranscript(text) : null),
    });
  }

  /** 16 kHz mono samples to text. Empty when there were no words. */
  transcribe(samples: Float32Array): Promise<string> {
    return this.worker.request({ samples });
  }

  stop(): void {
    this.worker.stop();
  }
}
