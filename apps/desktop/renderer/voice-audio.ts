import { VOICE_SAMPLE_RATE } from '@learn-to-vibe-code/shared';

/** Sent when voice chat needs quiet, so a lesson being read aloud stops. */
export const VOICE_CHAT_QUIET_EVENT = 'vibely:voice-chat-quiet';

/** Sent when a lesson starts being read aloud, so the Tutor stops speaking. */
export const LESSON_READING_EVENT = 'vibely:lesson-reading';

/** The microphone while voice chat is open. It only hears anything between start and stop. */
export interface Microphone {
  start(): void;
  /** What was recorded since `start`, as 16 kHz mono samples. */
  stop(): Promise<Float32Array<ArrayBuffer>>;
  /** How loud it is now, 0 to 1, for the ring around the button. */
  level(): number;
  close(): void;
}

export interface ReplyPlayer {
  say(sentence: string): void;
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
  readonly onError: () => void;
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

const openMicrophone = async (): Promise<Microphone> => {
  const stream = await navigator.mediaDevices.getUserMedia({
    audio: {
      channelCount: 1,
      echoCancellation: true,
      noiseSuppression: true,
      autoGainControl: true,
    },
  });
  const listen = (on: boolean): void =>
    stream.getAudioTracks().forEach((track) => {
      track.enabled = on;
    });
  listen(false);
  const context = new AudioContext();
  const analyser = context.createAnalyser();
  analyser.fftSize = 512;
  context.createMediaStreamSource(stream).connect(analyser);
  const wave = new Float32Array(analyser.fftSize);
  let recorder: MediaRecorder | null = null;
  let chunks: Blob[] = [];

  return {
    start() {
      listen(true);
      chunks = [];
      recorder = new MediaRecorder(stream);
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
    level() {
      analyser.getFloatTimeDomainData(wave);
      const loudness = Math.sqrt(wave.reduce((sum, sample) => sum + sample ** 2, 0) / wave.length);
      return Math.min(1, loudness * 8);
    },
    close() {
      if (recorder && recorder.state !== 'inactive') recorder.stop();
      recorder = null;
      stream.getTracks().forEach((track) => track.stop());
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
      while (!stopped && queue.length > 0) {
        const sentence = queue.shift()!;
        const wav = await speak(sentence);
        if (stopped) return;
        const buffer = await context.decodeAudioData(wav.slice().buffer as ArrayBuffer);
        if (stopped) return;
        const source = context.createBufferSource();
        source.buffer = buffer;
        source.connect(context.destination);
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
    } catch {
      if (!stopped) {
        stop();
        onError();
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
    finish() {
      finished = true;
      endIfDone();
    },
    stop,
  };
};

export const browserVoiceAudio: VoiceAudio = { openMicrophone, createPlayer };
