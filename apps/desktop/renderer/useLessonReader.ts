import { useCallback, useEffect, useRef, useState } from 'react';
import { IPC_SCHEMA_VERSION } from '@learn-to-vibe-code/shared';

export type LessonReaderStatus = 'idle' | 'loading' | 'playing' | 'paused' | 'finished' | 'error';
/** `vibely` is the downloaded lesson voice; `system` is the Windows voice fallback. */
export type LessonReaderEngine = 'vibely' | 'system';

export interface LessonReaderState {
  readonly status: LessonReaderStatus;
  readonly engine: LessonReaderEngine | null;
  readonly sentenceIndex: number;
  readonly sentenceCount: number;
  readonly error: string | null;
}

export const LESSON_READER_RATES = [0.8, 1, 1.2, 1.5] as const;
export type LessonReaderRate = (typeof LESSON_READER_RATES)[number];
const RATE_STORAGE_KEY = 'learn-to-vibe-code:lesson-audio-rate';

const idleState: LessonReaderState = {
  status: 'idle',
  engine: null,
  sentenceIndex: 0,
  sentenceCount: 0,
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

/**
 * Reads one lesson section aloud, sentence by sentence. Stops on its own when the lesson or
 * step changes or the component unmounts.
 */
export const useLessonReader = (lessonId: string, sectionId: string) => {
  const [state, setState] = useState<LessonReaderState>(idleState);
  const [rate, setRateState] = useState<LessonReaderRate>(loadRate);
  const session = useRef(0);
  const audio = useRef<HTMLAudioElement | null>(null);
  const audioUrl = useRef<string | null>(null);
  const prefetched = useRef(new Map<number, Promise<Uint8Array>>());
  const rateRef = useRef(rate);
  rateRef.current = rate;

  const releaseAudio = useCallback((): void => {
    audio.current?.pause();
    audio.current = null;
    if (audioUrl.current) URL.revokeObjectURL(audioUrl.current);
    audioUrl.current = null;
  }, []);

  const stop = useCallback((): void => {
    session.current += 1;
    releaseAudio();
    prefetched.current.clear();
    if (typeof window.speechSynthesis !== 'undefined') window.speechSynthesis.cancel();
    setState(idleState);
  }, [releaseAudio]);

  useEffect(() => stop, [lessonId, sectionId, stop]);

  const fail = (id: number, error: string): void => {
    if (session.current !== id) return;
    releaseAudio();
    setState((current) => ({ ...current, status: 'error', error }));
  };

  const fetchSentence = (index: number): Promise<Uint8Array> => {
    let pending = prefetched.current.get(index);
    if (!pending) {
      pending = window.learnToVibeCode
        .speakLessonSentence(request({ lessonId, sectionId, index }))
        .then(({ payload }) => payload.wav);
      prefetched.current.set(index, pending);
    }
    return pending;
  };

  const playVibely = async (id: number, index: number, count: number): Promise<void> => {
    if (session.current !== id) return;
    if (index >= count) {
      releaseAudio();
      setState((current) => ({ ...current, status: 'finished' }));
      return;
    }
    let wav: Uint8Array;
    try {
      wav = await fetchSentence(index);
    } catch {
      fail(id, 'The lesson voice could not read this step. Try again.');
      return;
    }
    if (session.current !== id) return;
    prefetched.current.delete(index);
    if (index + 1 < count) void fetchSentence(index + 1).catch(() => undefined);

    releaseAudio();
    const url = URL.createObjectURL(new Blob([wav as BlobPart], { type: 'audio/wav' }));
    const element = new Audio(url);
    element.preservesPitch = true;
    element.playbackRate = rateRef.current;
    element.onended = () => void playVibely(id, index + 1, count);
    audio.current = element;
    audioUrl.current = url;
    setState((current) => ({ ...current, status: 'playing', sentenceIndex: index }));
    try {
      await element.play();
    } catch {
      fail(id, 'Audio could not play on this PC.');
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
    const voice = pickSystemVoice();
    if (voice) utterance.voice = voice;
    utterance.rate = rateRef.current;
    utterance.onend = () => playSystem(id, sentences, index + 1);
    utterance.onerror = (event) => {
      if (event.error !== 'interrupted' && event.error !== 'canceled') {
        fail(id, 'The Windows voice could not read this step.');
      }
    };
    setState((current) => ({ ...current, status: 'playing', sentenceIndex: index }));
    window.speechSynthesis.speak(utterance);
  };

  const start = async (): Promise<void> => {
    stop();
    const id = session.current;
    setState({ ...idleState, status: 'loading' });
    try {
      const [{ payload: sentencesPayload }, { payload: voiceStatus }] = await Promise.all([
        window.learnToVibeCode.getLessonAudioSentences(request({ lessonId, sectionId })),
        window.learnToVibeCode.getLessonAudioStatus(request({})),
      ]);
      if (session.current !== id) return;
      const { sentences } = sentencesPayload;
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
      if (engine === 'vibely') await playVibely(id, 0, sentences.length);
      else playSystem(id, sentences, 0);
    } catch {
      fail(id, 'This step could not be read aloud.');
    }
  };

  const pause = (): void => {
    if (state.status !== 'playing') return;
    if (state.engine === 'vibely') audio.current?.pause();
    else window.speechSynthesis.pause();
    setState((current) => ({ ...current, status: 'paused' }));
  };

  const resume = (): void => {
    if (state.status !== 'paused') return;
    if (state.engine === 'vibely') void audio.current?.play();
    else window.speechSynthesis.resume();
    setState((current) => ({ ...current, status: 'playing' }));
  };

  const setRate = (next: LessonReaderRate): void => {
    setRateState(next);
    if (audio.current) audio.current.playbackRate = next;
    try {
      window.localStorage.setItem(RATE_STORAGE_KEY, String(next));
    } catch {
      // The speed simply resets next time.
    }
  };

  return { state, rate, start, pause, resume, stop, setRate };
};
