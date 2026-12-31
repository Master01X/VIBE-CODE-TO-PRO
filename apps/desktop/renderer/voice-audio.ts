import { MAX_VOICE_SECONDS, VOICE_SAMPLE_RATE } from '@learn-to-vibe-code/shared';
import {
  AudioOutputUnavailableError,
  getAudioSettingsSnapshot,
  setAudioOutput,
  subscribeAudioSettings,
} from './audio-settings.js';

/** Sent when voice chat needs quiet, so a lesson being read aloud stops. */
export const VOICE_CHAT_QUIET_EVENT = 'vibely:voice-chat-quiet';

/** Sent when a lesson starts being read aloud, so the Tutor stops speaking. */
export const LESSON_READING_EVENT = 'vibely:lesson-reading';

/** The microphone while voice chat is open. It hears nothing unless recording or streaming. */
export interface Microphone {
  start(): void;
  /** What was recorded since `start`, as 16 kHz mono samples. */
  stop(): Promise<Float32Array<ArrayBuffer>>;
  /** Passes the sound on as it comes, as 16 kHz mono samples, until the returned stop. */
  stream(onSound: (samples: Float32Array) => void): Promise<() => void>;
  /** How loud it is now, 0 to 1, for the ring around the button. */
  level(): number;
  /** Calls back when the microphone is unplugged or taken away, but not after `close`. */
  onLost?(listener: () => void): void;
  close(): void;
}

export interface ReplyPlayer {
  say(sentence: string): void;
  /** Speaks more softly, so the learner can be heard over it. */
  soften(on: boolean): void;
  /** Silence in the middle of a word, until `resume`. */
  pause(): void;
  resume(): void;
  /** Nothing more will be said: `onDone` follows when the last sentence has been heard. */
  finish(): void;
  stop(): void;
}

export interface ReplyPlayerOptions {
  readonly speak: (sentence: string) => Promise<Uint8Array>;
  readonly onStart: () => void;
  /** This sentence is being heard now. */
  readonly onSentence: (sentence: string) => void;
  readonly onDone: () => void;
  readonly onError: (reason: 'output_unavailable' | 'playback_failed') => void;
}

export interface VoiceAudio {
  openMicrophone(): Promise<Microphone>;
  createPlayer(options: ReplyPlayerOptions): ReplyPlayer;
}

const SENTENCE_GAP_SECONDS = 0.12;
const MIN_SPEECH_SECONDS = 0.3;
const QUIET_LEVEL = 0.004;
const LEVEL_WINDOW = VOICE_SAMPLE_RATE / 10;

/** False for a tap or a silent recording: the listening model invents words for those. */
export const hasSpeech = (samples: Float32Array): boolean => {
  if (samples.length < VOICE_SAMPLE_RATE * MIN_SPEECH_SECONDS) return false;
  for (let start = 0; start + LEVEL_WINDOW <= samples.length; start += LEVEL_WINDOW) {
    let sum = 0;
    for (let index = start; index < start + LEVEL_WINDOW; index += 1) sum += samples[index]! ** 2;
    if (Math.sqrt(sum / LEVEL_WINDOW) > QUIET_LEVEL) return true;
  }
  return false;
};

/** Cuts a long recording into parts the listening model can take, each at a quiet moment. */
export const splitSpeech = (
  samples: Float32Array<ArrayBuffer>,
  maxSeconds = MAX_VOICE_SECONDS - 1,
): readonly Float32Array<ArrayBuffer>[] => {
  const max = maxSeconds * VOICE_SAMPLE_RATE;
  const parts: Float32Array<ArrayBuffer>[] = [];
  let from = 0;
  while (samples.length - from > max) {
    let cut = from + max;
    let quietest = Infinity;
    const end = from + max;
    for (
      let start = from + Math.floor(max * 0.6);
      start + LEVEL_WINDOW <= end;
      start += LEVEL_WINDOW
    ) {
      let sum = 0;
      for (let index = start; index < start + LEVEL_WINDOW; index += 1) sum += samples[index]! ** 2;
      if (sum > quietest) continue;
      quietest = sum;
      cut = start + LEVEL_WINDOW / 2;
    }
    parts.push(samples.slice(from, cut));
    from = cut;
  }
  return [...parts, samples.slice(from)];
};

const openMicrophone = async (): Promise<Microphone> => {
  const media = await navigator.mediaDevices.getUserMedia({
    audio: {
      channelCount: 1,
      echoCancellation: true,
      noiseSuppression: true,
      autoGainControl: true,
    },
  });
  const listen = (on: boolean): void =>
    media.getAudioTracks().forEach((track) => {
      track.enabled = on;
    });
  listen(false);
  const context = new AudioContext();
  const analyser = context.createAnalyser();
  analyser.fftSize = 512;
  context.createMediaStreamSource(media).connect(analyser);
  const wave = new Float32Array(analyser.fftSize);
  let recorder: MediaRecorder | null = null;
  let chunks: Blob[] = [];
  let capture: { readonly context: AudioContext; readonly node: AudioWorkletNode } | null = null;
  let closed = false;
  // This context runs at the rate the models need, so the browser resamples for them.
  const openCapture = async (): Promise<AudioWorkletNode> => {
    if (capture) return capture.node;
    const sound = new AudioContext({ sampleRate: VOICE_SAMPLE_RATE });
    await sound.audioWorklet.addModule(new URL('voice-capture.js', document.baseURI));
    const node = new AudioWorkletNode(sound, 'voice-capture', { numberOfOutputs: 0 });
    sound.createMediaStreamSource(media).connect(node);
    if (closed) void sound.close();
    else capture = { context: sound, node };
    return node;
  };

  return {
    start() {
      listen(true);
      chunks = [];
      recorder = new MediaRecorder(media);
      recorder.ondataavailable = ({ data }) => chunks.push(data);
      recorder.start();
    },
    async stop() {
      const current = recorder;
      recorder = null;
      if (!current) return new Float32Array();
      if (current.state !== 'inactive')
        await new Promise((resolve) => {
          current.addEventListener('stop', resolve, { once: true });
          current.stop();
        });
      listen(false);
      const recording = await new Blob(chunks).arrayBuffer();
      chunks = [];
      if (recording.byteLength === 0) return new Float32Array();
      // Decoding in a 16 kHz context also resamples to the rate the listening model needs.
      const audio = await new OfflineAudioContext(1, 1, VOICE_SAMPLE_RATE).decodeAudioData(
        recording,
      );
      return audio.getChannelData(0).slice();
    },
    async stream(onSound) {
      const { port } = await openCapture();
      const pass = ({ data }: MessageEvent<Float32Array>): void => onSound(data);
      port.addEventListener('message', pass);
      port.start();
      listen(true);
      return () => {
        port.removeEventListener('message', pass);
        listen(false);
      };
    },
    level() {
      analyser.getFloatTimeDomainData(wave);
      const loudness = Math.sqrt(wave.reduce((sum, sample) => sum + sample ** 2, 0) / wave.length);
      return Math.min(1, loudness * 8);
    },
    onLost(listener) {
      const lost = (): void => {
        if (!closed) listener();
      };
      media.getAudioTracks().forEach((track) => track.addEventListener('ended', lost));
    },
    close() {
      closed = true;
      void capture?.context.close();
      if (recorder && recorder.state !== 'inactive') recorder.stop();
      recorder = null;
      media.getTracks().forEach((track) => track.stop());
      void context.close();
    },
  };
};

/** Speaks sentences in order, making the next one while the current one plays. */
const createPlayer = ({
  speak,
  onStart,
  onSentence,
  onDone,
  onError,
}: ReplyPlayerOptions): ReplyPlayer => {
  const context = new AudioContext();
  const volume = context.createGain();
  const { preferences } = getAudioSettingsSnapshot();
  volume.gain.value = preferences.volume / 100;
  volume.connect(context.destination);
  let softened = false;
  let outputReady: Promise<void> | null = null;
  const setVolume = (): void => {
    if (context.state === 'closed') return;
    const level = getAudioSettingsSnapshot().preferences.volume / 100;
    volume.gain.setTargetAtTime(level * (softened ? 0.1 : 1), context.currentTime, 0.02);
  };
  const unsubscribeSettings = subscribeAudioSettings(() => {
    setVolume();
  });
  const queue: string[] = [];
  let nextStart = 0;
  let playing = 0;
  let making = false;
  let started = false;
  let finished = false;
  let stopped = false;

  const stop = (): void => {
    if (stopped) return;
    stopped = true;
    unsubscribeSettings();
    void context.close();
  };
  const endIfDone = (): void => {
    if (stopped || !finished || making || playing > 0 || queue.length > 0) return;
    stop();
    onDone();
  };
  const make = async (): Promise<void> => {
    if (making) return;
    making = true;
    try {
      outputReady ??= setAudioOutput(context, preferences.outputDeviceId);
      await outputReady;
      while (!stopped && queue.length > 0) {
        const sentence = queue.shift()!;
        const wav = await speak(sentence);
        if (stopped) return;
        const buffer = await context.decodeAudioData(wav.slice().buffer as ArrayBuffer);
        if (stopped) return;
        const source = context.createBufferSource();
        source.buffer = buffer;
        source.connect(volume);
        const startAt = Math.max(nextStart, context.currentTime + 0.03);
        source.start(startAt);
        nextStart = startAt + buffer.duration + SENTENCE_GAP_SECONDS;
        playing += 1;
        setTimeout(() => !stopped && onSentence(sentence), (startAt - context.currentTime) * 1000);
        source.onended = () => {
          playing -= 1;
          endIfDone();
        };
        if (!started) {
          started = true;
          onStart();
        }
      }
    } catch (error) {
      if (!stopped) {
        stop();
        onError(
          error instanceof AudioOutputUnavailableError ? 'output_unavailable' : 'playback_failed',
        );
      }
    } finally {
      making = false;
      endIfDone();
    }
  };

  return {
    say(sentence) {
      queue.push(sentence);
      void make();
    },
    soften(on) {
      if (stopped) return;
      softened = on;
      setVolume();
    },
    pause() {
      if (!stopped) void context.suspend();
    },
    resume() {
      if (!stopped) void context.resume();
    },
    finish() {
      finished = true;
      endIfDone();
    },
    stop,
  };
};

export const browserVoiceAudio: VoiceAudio = { openMicrophone, createPlayer };
