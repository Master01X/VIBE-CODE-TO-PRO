import { useCallback, useEffect, useRef, useState } from 'react';
import { IPC_SCHEMA_VERSION } from '@learn-to-vibe-code/shared';
import { LESSON_READING_EVENT, VOICE_CHAT_QUIET_EVENT } from './voice-audio.js';
import {
  AudioOutputUnavailableError,
  getAudioSettingsSnapshot,
  setAudioOutput,
  subscribeAudioSettings,
} from './audio-settings.js';

export type LessonReaderStatus = 'idle' | 'loading' | 'playing' | 'paused' | 'finished' | 'error';
/** `vibely` is the downloaded lesson voice; `system` is the Windows voice fallback. */
export type LessonReaderEngine = 'vibely' | 'system';

export interface LessonReaderState {
  readonly status: LessonReaderStatus;
  readonly engine: LessonReaderEngine | null;
  readonly sentenceIndex: number;
  readonly sentenceCount: number;
  /** The sentence being read, shown as a caption. */
  readonly sentenceText: string;
  readonly error: string | null;
}

export const LESSON_READER_RATES = [0.8, 1, 1.2, 1.5] as const;
export type LessonReaderRate = (typeof LESSON_READER_RATES)[number];
const RATE_STORAGE_KEY = 'learn-to-vibe-code:lesson-audio-rate';
/** Pause between sentences, and how much speech is kept ready ahead of what is playing. */
const SENTENCE_GAP_SECONDS = 0.18;
const BUFFER_AHEAD_SECONDS = 20;

const idleState: LessonReaderState = {
  status: 'idle',
  engine: null,
  sentenceIndex: 0,
  sentenceCount: 0,
  sentenceText: '',
  error: null,
};

const loadRate = (): LessonReaderRate => {
  try {
    const stored = Number(window.localStorage.getItem(RATE_STORAGE_KEY));
    return LESSON_READER_RATES.find((rate) => rate === stored) ?? 1;
  } catch {
    return 1;
  }
};

/** Read through a function so TypeScript does not narrow the state across awaits. */
const isClosed = (context: AudioContext): boolean => context.state === 'closed';

const request = <T extends object>(payload: T) => ({ schemaVersion: IPC_SCHEMA_VERSION, payload });

/** Picks an installed (offline) English Windows voice, preferring a natural one. */
const pickSystemVoice = (): SpeechSynthesisVoice | null => {
  const voices = window.speechSynthesis.getVoices().filter((voice) => voice.lang.startsWith('en'));
  return (
    voices.find((voice) => voice.localService && /natural/i.test(voice.name)) ??
    voices.find((voice) => voice.localService && voice.lang === 'en-US') ??
    voices.find((voice) => voice.localService) ??
    voices[0] ??
    null
  );
};

/** One continuous audio stream for a whole step, so no sentence start is clipped. */
interface VibelyPlayback {
  readonly context: AudioContext;
  readonly count: number;
  /** Next sentence to fetch and queue. */
  nextIndex: number;
  /** When the next queued sentence may start, on the context clock. */
  nextStart: number;
  /** Sentences queued but not yet finished, oldest first. */
  readonly queued: number[];
  readonly gain: GainNode;
  readonly unsubscribeSettings: () => void;
  fetching: boolean;
}

/**
 * Reads one lesson section aloud, sentence by sentence. Stops on its own when the lesson or
 * step changes or the component unmounts.
 */
export const useLessonReader = (
  lessonId: string,
  sectionId: string,
  stepOutroMode: 'manual' | 'ask' | 'automatic' = 'manual',
) => {
  const [state, setState] = useState<LessonReaderState>(idleState);
  const [rate, setRateState] = useState<LessonReaderRate>(loadRate);
  const session = useRef(0);
  const playback = useRef<VibelyPlayback | null>(null);
  const sentencesRef = useRef<readonly string[]>([]);
  const rateRef = useRef(rate);
  rateRef.current = rate;
  const systemUtterance = useRef<SpeechSynthesisUtterance | null>(null);

  const closePlayback = useCallback((): void => {
    const current = playback.current;
    playback.current = null;
    current?.unsubscribeSettings();
    if (current && current.context.state !== 'closed') void current.context.close();
  }, []);

  const stop = useCallback((): void => {
    session.current += 1;
    closePlayback();
    systemUtterance.current = null;
    if (typeof window.speechSynthesis !== 'undefined') window.speechSynthesis.cancel();
    setState(idleState);
  }, [closePlayback]);

  useEffect(() => stop, [lessonId, sectionId, stop]);

  useEffect(() => {
    window.addEventListener(VOICE_CHAT_QUIET_EVENT, stop);
    return () => window.removeEventListener(VOICE_CHAT_QUIET_EVENT, stop);
  }, [stop]);

  useEffect(
    () =>
      subscribeAudioSettings(() => {
        const utterance = systemUtterance.current;
        if (utterance) {
          utterance.volume = getAudioSettingsSnapshot().preferences.volume / 100;
        }
      }),
    [],
  );

  const fail = (id: number, error: string): void => {
    if (session.current !== id) return;
    closePlayback();
    setState((current) => ({ ...current, status: 'error', error }));
  };

  /** Fetches and queues sentences until enough speech is ready ahead; one request at a time. */
  const fillQueue = async (id: number): Promise<void> => {
    const current = playback.current;
    if (!current || current.fetching || session.current !== id) return;
    current.fetching = true;
    try {
      while (
        session.current === id &&
        current.nextIndex < current.count &&
        (current.queued.length === 0 ||
          current.nextStart - current.context.currentTime < BUFFER_AHEAD_SECONDS)
      ) {
        const index = current.nextIndex;
        const { payload } = await window.learnToVibeCode.speakLessonSentence(
          request({
            lessonId,
            sectionId,
            stepOutroMode,
            index,
            speed: rateRef.current,
          }),
        );
        if (session.current !== id || isClosed(current.context)) return;
        const bytes = payload.wav;
        const buffer = await current.context.decodeAudioData(
          bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength) as ArrayBuffer,
        );
        if (session.current !== id || isClosed(current.context)) return;
        const source = current.context.createBufferSource();
        source.buffer = buffer;
        source.connect(current.gain);
        const startAt = Math.max(current.nextStart, current.context.currentTime + 0.05);
        source.start(startAt);
        current.nextStart = startAt + buffer.duration + SENTENCE_GAP_SECONDS;
        current.queued.push(index);
        current.nextIndex = index + 1;
        source.onended = () => {
          if (session.current !== id) return;
          current.queued.shift();
          if (current.queued.length === 0 && current.nextIndex >= current.count) {
            closePlayback();
            setState((state) => ({ ...state, status: 'finished' }));
            return;
          }
          const nextIndex = Math.min(index + 1, current.count - 1);
          setState((state) => ({
            ...state,
            sentenceIndex: nextIndex,
            sentenceText: sentencesRef.current[nextIndex] ?? '',
          }));
          void fillQueue(id);
        };
        if (current.queued.length === 1 && index === 0) {
          setState((state) => ({
            ...state,
            status: 'playing',
            sentenceIndex: 0,
            sentenceText: sentencesRef.current[0] ?? '',
          }));
        }
      }
    } catch {
      fail(id, 'The lesson voice could not read this step. Try again.');
    } finally {
      current.fetching = false;
    }
  };

  const playSystem = (id: number, sentences: readonly string[], index: number): void => {
    if (session.current !== id) return;
    const sentence = sentences[index];
    if (sentence === undefined) {
      setState((current) => ({ ...current, status: 'finished' }));
      return;
    }
    const utterance = new SpeechSynthesisUtterance(sentence);
    utterance.volume = getAudioSettingsSnapshot().preferences.volume / 100;
    systemUtterance.current = utterance;
    const voice = pickSystemVoice();
    if (voice) utterance.voice = voice;
    utterance.rate = rateRef.current;
    utterance.onend = () => {
      if (systemUtterance.current === utterance) systemUtterance.current = null;
      playSystem(id, sentences, index + 1);
    };
    utterance.onerror = (event) => {
      if (event.error !== 'interrupted' && event.error !== 'canceled') {
        fail(id, 'The Windows voice could not read this step.');
      }
    };
    setState((current) => ({
      ...current,
      status: 'playing',
      sentenceIndex: index,
      sentenceText: sentence,
    }));
    window.speechSynthesis.speak(utterance);
  };

  const start = async (): Promise<void> => {
    stop();
    window.dispatchEvent(new Event(LESSON_READING_EVENT));
    const id = session.current;
    setState({ ...idleState, status: 'loading' });
    try {
      const [{ payload: sentencesPayload }, { payload: voiceStatus }] = await Promise.all([
        window.learnToVibeCode.getLessonAudioSentences(
          request({ lessonId, sectionId, stepOutroMode }),
        ),
        window.learnToVibeCode.getLessonAudioStatus(request({})),
      ]);
      if (session.current !== id) return;
      const { sentences } = sentencesPayload;
      sentencesRef.current = sentences;
      const engine: LessonReaderEngine | null =
        voiceStatus.state === 'ready'
          ? 'vibely'
          : typeof window.speechSynthesis !== 'undefined'
            ? 'system'
            : null;
      if (!engine || sentences.length === 0) {
        fail(id, engine ? 'This step has nothing to read.' : 'No voice is available on this PC.');
        return;
      }
      setState({ ...idleState, status: 'loading', engine, sentenceCount: sentences.length });
      if (engine === 'system') {
        playSystem(id, sentences, 0);
        return;
      }
      const context = new AudioContext();
      const { preferences } = getAudioSettingsSnapshot();
      try {
        await setAudioOutput(context, preferences.outputDeviceId);
        await context.resume();
      } catch (error) {
        await context.close();
        throw error;
      }
      if (session.current !== id) {
        await context.close();
        return;
      }
      const gain = context.createGain();
      gain.gain.value = preferences.volume / 100;
      gain.connect(context.destination);
      const unsubscribeSettings = subscribeAudioSettings(() => {
        const current = playback.current;
        if (current && current.context.state !== 'closed') {
          current.gain.gain.setTargetAtTime(
            getAudioSettingsSnapshot().preferences.volume / 100,
            current.context.currentTime,
            0.02,
          );
        }
      });
      const currentPlayback: VibelyPlayback = {
        context,
        count: sentences.length,
        nextIndex: 0,
        nextStart: context.currentTime,
        queued: [],
        gain,
        unsubscribeSettings,
        fetching: false,
      };
      playback.current = currentPlayback;
      await fillQueue(id);
    } catch (error) {
      fail(
        id,
        error instanceof AudioOutputUnavailableError
          ? error.message
          : 'This step could not be read aloud.',
      );
    }
  };

  const pause = (): void => {
    if (state.status !== 'playing') return;
    if (state.engine === 'vibely') void playback.current?.context.suspend();
    else window.speechSynthesis.pause();
    setState((current) => ({ ...current, status: 'paused' }));
  };

  const resume = (): void => {
    if (state.status !== 'paused') return;
    if (state.engine === 'vibely') void playback.current?.context.resume();
    else window.speechSynthesis.resume();
    setState((current) => ({ ...current, status: 'playing' }));
  };

  /** New speed applies from the next sentence the voice reads. */
  const setRate = (next: LessonReaderRate): void => {
    setRateState(next);
    rateRef.current = next;
    try {
      window.localStorage.setItem(RATE_STORAGE_KEY, String(next));
    } catch {
      // The speed simply resets next time.
    }
  };

  return { state, rate, start, pause, resume, stop, setRate };
};
