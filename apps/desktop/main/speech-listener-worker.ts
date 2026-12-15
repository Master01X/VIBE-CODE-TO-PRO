/**
 * Electron utility process that turns recorded speech into text. Loads only local, already
 * verified model files. argv: <modelRoot> <modelId>
 */
import { env, pipeline } from '@huggingface/transformers';

interface TranscribeMessage {
  readonly id: number;
  readonly samples: Float32Array;
}

const [modelRoot, modelId] = process.argv.slice(2);
const port = process.parentPort;

env.allowRemoteModels = false;
env.allowLocalModels = true;
if (modelRoot) env.localModelPath = modelRoot;

const load = () =>
  pipeline('automatic-speech-recognition', modelId ?? 'moonshine', { dtype: 'q8', device: 'cpu' });
let listener: ReturnType<typeof load> | null = null;

port.on('message', (event) => {
  const { id, samples } = event.data as TranscribeMessage;
  void (async () => {
    try {
      const result = await (await (listener ??= load()))(samples);
      port.postMessage({ id, ok: true, text: Array.isArray(result) ? '' : result.text });
    } catch {
      port.postMessage({ id, ok: false });
    }
  })();
});
