/**
 * Electron utility process that runs the lesson voice. Kept out of the main process so
 * synthesis never blocks the window. Loads only local, already verified model files.
 * argv: <modelRoot> <modelId> <voiceId>
 */
import { env } from '@huggingface/transformers';
import { KokoroTTS } from 'kokoro-js';

interface SynthesizeMessage {
  readonly id: number;
  readonly text: string;
  readonly speed?: number;
}

const [modelRoot, modelId, voiceId] = process.argv.slice(2);
const port = process.parentPort;

env.allowRemoteModels = false;
env.allowLocalModels = true;
if (modelRoot) env.localModelPath = modelRoot;

let ttsPromise: Promise<KokoroTTS> | null = null;
const loadVoice = (): Promise<KokoroTTS> => {
  ttsPromise ??= KokoroTTS.from_pretrained(modelId ?? 'kokoro', { dtype: 'fp32', device: 'cpu' });
  return ttsPromise;
};

port.on('message', (event) => {
  const message = event.data as SynthesizeMessage;
  void (async () => {
    try {
      const tts = await loadVoice();
      const voice = (voiceId ?? 'am_michael') as keyof KokoroTTS['voices'];
      const audio = await tts.generate(message.text, { voice, speed: message.speed ?? 1 });
      // Never pass on invalid samples: they would play as silence.
      if (!audio.audio.every((sample) => Number.isFinite(sample))) {
        port.postMessage({ id: message.id, ok: false });
        return;
      }
      port.postMessage({
        id: message.id,
        ok: true,
        samples: audio.audio,
        sampleRate: audio.sampling_rate,
      });
    } catch {
      port.postMessage({ id: message.id, ok: false });
    }
  })();
});
