/**
 * Electron utility process that follows the turns in a spoken conversation. It is apart from the
 * listening process, so it keeps hearing while text is made. argv: <modelRoot>
 */
import { AutoModel, env, Tensor, WhisperFeatureExtractor } from '@huggingface/transformers';
import { VOICE_FRAME_SAMPLES, VOICE_SAMPLE_RATE } from '@learn-to-vibe-code/shared';
import { SPEECH_MODEL, TURN_MODEL } from './speech-turns.js';

type TurnsMessage = { readonly id: number; readonly samples: Float32Array } & (
  { readonly kind: 'hear'; readonly restart: boolean } | { readonly kind: 'finished' }
);

const port = process.parentPort;
env.allowRemoteModels = false;
env.allowLocalModels = true;
if (process.argv[2]) env.localModelPath = process.argv[2];

// Few threads: waiting threads keep a processor core busy, and the voice needs those.
// These models have no transformers.js config: they are run as plain ONNX files.
const load = (id: string, file: string, subfolder: string, threads: number) =>
  AutoModel.from_pretrained(id, {
    config: { model_type: 'custom' } as never,
    dtype: 'fp32',
    device: 'cpu',
    subfolder,
    model_file_name: file,
    session_options: { intraOpNumThreads: threads, interOpNumThreads: 1 },
  });
let speechModel: ReturnType<typeof load> | null = null;
let turnModel: ReturnType<typeof load> | null = null;

/** Each frame is given with the end of the one before it, as the model was trained. */
const CONTEXT_SAMPLES = 64;
const sampleRate = new Tensor('int64', BigInt64Array.from([BigInt(VOICE_SAMPLE_RATE)]), []);
const silence = () => ({
  state: new Tensor('float32', new Float32Array(256), [2, 1, 128]),
  context: new Float32Array(CONTEXT_SAMPLES),
});
let heard = silence();

const hear = async (samples: Float32Array, restart: boolean): Promise<number[]> => {
  const model = await (speechModel ??= load(SPEECH_MODEL.id, 'model', 'onnx', 1));
  if (restart) heard = silence();
  const scores: number[] = [];
  for (let start = 0; start < samples.length; start += VOICE_FRAME_SAMPLES) {
    const frame = samples.subarray(start, start + VOICE_FRAME_SAMPLES);
    const input = new Float32Array(CONTEXT_SAMPLES + frame.length);
    input.set(heard.context);
    input.set(frame, CONTEXT_SAMPLES);
    const result = await model({
      input: new Tensor('float32', input, [1, input.length]),
      sr: sampleRate,
      state: heard.state,
    });
    heard = { state: result.stateN, context: frame.slice(-CONTEXT_SAMPLES) };
    scores.push(Number(result.output.data[0]));
  }
  return scores;
};

/** The turn model looks at the last 8 seconds, with silence in front of anything shorter. */
const TURN_SAMPLES = VOICE_SAMPLE_RATE * 8;
const features = new WhisperFeatureExtractor({
  feature_extractor_type: 'WhisperFeatureExtractor',
  feature_size: 80,
  hop_length: 160,
  n_fft: 400,
  n_samples: TURN_SAMPLES,
  nb_max_frames: 800,
  sampling_rate: VOICE_SAMPLE_RATE,
});

const finished = async (samples: Float32Array): Promise<number[]> => {
  const model = await (turnModel ??= load(TURN_MODEL.id, 'smart-turn-v3.2-cpu', '', 2));
  const input = new Float32Array(TURN_SAMPLES);
  const end = samples.subarray(-TURN_SAMPLES);
  input.set(end, TURN_SAMPLES - end.length);
  const mean = input.reduce((sum, sample) => sum + sample, 0) / input.length;
  const variance = input.reduce((sum, sample) => sum + (sample - mean) ** 2, 0) / input.length;
  const spread = Math.sqrt(variance + 1e-7);
  const { input_features } = await features(input.map((sample) => (sample - mean) / spread));
  const result = (await model({ input_features })) as Record<string, Tensor>;
  return [Number(Object.values(result)[0]?.data[0])];
};

// One at a time and in order: the speech model carries its state from frame to frame.
let queue = Promise.resolve();
port.on('message', (event) => {
  const message = event.data as TurnsMessage;
  queue = queue.then(async () => {
    try {
      const scores =
        message.kind === 'hear'
          ? await hear(message.samples, message.restart)
          : await finished(message.samples);
      port.postMessage({ id: message.id, ok: true, scores });
    } catch {
      port.postMessage({ id: message.id, ok: false });
    }
  });
});
