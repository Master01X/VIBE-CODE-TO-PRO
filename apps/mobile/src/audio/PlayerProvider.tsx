import {
  createAudioPlayer,
  setAudioModeAsync,
  type AudioPlayer,
  type AudioStatus,
} from 'expo-audio';
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Speech from 'expo-speech';
import { AppState as SystemAppState } from 'react-native';
import { useKeepAwake } from 'expo-keep-awake';
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import { parsePlayerSession, stepIntro } from '@learn-to-vibe-code/shared';
import {
  lessonById,
  segmentsFor,
  type CourseLesson,
  type CourseSegment,
  type LessonPart,
} from '../course';
import { useAppState } from '../state/AppState';
import { COURSE_EDITION, currentPlace } from '../state/saved-place';
import { usePacks, type RecordedChapter } from './packs';

export type RepeatMode = 'off' | 'lesson' | 'chapter' | 'week';
export const REPEAT_MODES: readonly RepeatMode[] = ['off', 'lesson', 'chapter', 'week'];
export const REPEAT_LABELS: Record<RepeatMode, string> = {
  off: 'Off',
  lesson: 'This lesson',
  chapter: 'This chapter',
  week: 'Whole queue',
};
export type SleepTimer = 'off' | 15 | 30 | 60 | 'end';
export const SLEEP_OPTIONS: readonly SleepTimer[] = ['off', 15, 30, 60, 'end'];

type Status = 'idle' | 'playing' | 'paused' | 'thinking';

interface Position {
  readonly queue: readonly string[];
  readonly lessonIndex: number;
  readonly segment: number;
  readonly sentence: number;
  /** Overrides the Player filters, e.g. the Learn walkthrough plays every part. */
  readonly include?: Readonly<Record<LessonPart, boolean>>;
  /** Seconds into the recorded chapter to resume from (after a pause or a restart). */
  readonly resumeAt?: number;
}

/** Where the player was left; restored, paused, when the app starts again. */
const SESSION_KEY = 'vibely-listen:player:v1';

/**
 * A minute of silence, looped while the player plays. It keeps a media notification and
 * Android's playback service running for the phone voice too, and its status updates keep
 * arriving when the app is in the background, where JavaScript timers do not run.
 */
// eslint-disable-next-line @typescript-eslint/no-require-imports
const SILENCE = require('../../assets/silence.m4a') as number;

/** Spoken seconds for a sentence at normal speed (about 150 words a minute). */
const sentenceSeconds = (sentence: string): number =>
  (sentence.split(/\s+/).length / 150) * 60 + 0.35;

/** Called about 10 times a second while a recorded chapter plays: its loudness and position. */
export type ProgressListener = (levels: string | null, seconds: number) => void;

export interface PlayerValue {
  readonly status: Status;
  readonly lesson: CourseLesson | undefined;
  readonly segments: readonly CourseSegment[];
  readonly segmentIndex: number;
  readonly sentenceIndex: number;
  readonly sentence: string;
  readonly queue: readonly string[];
  readonly lessonIndex: number;
  readonly repeat: RepeatMode;
  readonly shuffle: boolean;
  readonly sleep: SleepTimer;
  readonly sleepEndsAt: number | null;
  /** `recorded` when this chapter has its Michael recording here, else the phone's own voice. */
  readonly voice: 'recorded' | 'phone';
  /** Seconds played and total for the current lesson, estimated from the text. */
  readonly elapsed: number;
  readonly total: number;
  /** Chapter boundaries as fractions of the lesson (for the progress bar). */
  readonly chapterMarks: readonly number[];
  /** Follows the recorded voice without re-rendering the whole player. */
  subscribeProgress(listener: ProgressListener): () => void;
  playQueue(
    lessonIds: readonly string[],
    startIndex?: number,
    segment?: number,
    include?: Readonly<Record<LessonPart, boolean>>,
  ): void;
  toggle(): void;
  stop(): void;
  nextChapter(): void;
  previousChapter(): void;
  jumpToChapter(segment: number): void;
  nextLesson(): void;
  previousLesson(): void;
  skipBack(): void;
  skipForward(): void;
  cycleRepeat(): void;
  toggleShuffle(): void;
  setSleep(timer: SleepTimer): void;
  removeFromQueue(lessonId: string): void;
  clearUpNext(): void;
}

const PlayerContext = createContext<PlayerValue | null>(null);

/** The part of the player that lists need; it changes per lesson, not per sentence. */
export interface PlayerControls extends Pick<PlayerValue, 'playQueue'> {
  readonly lessonId: string | null;
}
const PlayerControlsContext = createContext<PlayerControls | null>(null);

const KeepAwake = () => {
  useKeepAwake();
  return null;
};

export const PlayerProvider = ({ children }: { children: ReactNode }) => {
  const app = useAppState();
  const packs = usePacks();
  const [position, setPosition] = useState<Position>({
    queue: [],
    lessonIndex: 0,
    segment: 0,
    sentence: 0,
  });
  const [status, setStatus] = useState<Status>('idle');
  const [repeat, setRepeat] = useState<RepeatMode>('off');
  const [shuffle, setShuffle] = useState(false);
  const [sleep, setSleepState] = useState<SleepTimer>('off');
  const [sleepEndsAt, setSleepEndsAt] = useState<number | null>(null);
  /** False until the saved session has been read, so it is not overwritten first. */
  const [restored, setRestored] = useState(false);
  const token = useRef(0);
  const audio = useRef<AudioPlayer | null>(null);
  /** The recorded chapter being played, for the status listener. */
  const recorded = useRef<{
    run: number;
    at: Position;
    segs: readonly CourseSegment[];
    chapter: RecordedChapter;
    offset: number;
    /** Set once the chapter has started, so a later stop can be told from loading. */
    started?: boolean;
  } | null>(null);
  const thinkTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  /** A pause between chapters; fired by a timer or, in the background, by the silent track. */
  const pendingWait = useRef<{ until: number; run: number; go: () => void } | null>(null);
  /** The looping silent track (see SILENCE) and whether we want it playing. */
  const ticker = useRef<AudioPlayer | null>(null);
  const tickerWanted = useRef(false);
  /** When playback was last stopped by us, to tell our own pauses from lock-screen ones. */
  const haltedAt = useRef(0);
  const progressListeners = useRef(new Set<ProgressListener>());
  /**
   * What the lock screen shows now. Android drops an app's media notification (and stops its
   * playback service) when it is updated more than about 5 times a second, so it is only
   * updated when the chapter or the voice changes, never per sentence.
   */
  const lockScreenKey = useRef('');
  const showOnLockScreen = (key: string, show: () => void) => {
    if (lockScreenKey.current === key) return;
    lockScreenKey.current = key;
    show();
  };
  /**
   * Recorded chapters take audio focus (other apps pause, calls pause us). The phone voice
   * mixes instead: Android's speech engine takes focus while it talks, which would otherwise
   * pause our own silent track and so the reading.
   */
  const focusMode = useRef<'doNotMix' | 'mixWithOthers'>('doNotMix');
  const applyFocusFor = (phoneVoice: boolean): Promise<void> => {
    const mode = phoneVoice ? 'mixWithOthers' : 'doNotMix';
    if (focusMode.current === mode) return Promise.resolve();
    focusMode.current = mode;
    return setAudioModeAsync({
      playsInSilentMode: true,
      shouldPlayInBackground: true,
      interruptionMode: mode,
    }).catch(() => undefined);
  };
  const subscribeProgress = useCallback((listener: ProgressListener) => {
    progressListeners.current.add(listener);
    return () => {
      progressListeners.current.delete(listener);
    };
  }, []);

  const settings = app.settings;
  const lesson = lessonById(position.queue[position.lessonIndex]);
  const segments = useMemo(
    () => (lesson ? segmentsFor(lesson, position.include ?? settings.include) : []),
    [lesson, position.include, settings.include],
  );

  const latest = useRef({
    position,
    segments,
    settings,
    repeat,
    shuffle,
    status,
    sleep,
    sleepEndsAt,
    packs,
    restored,
  });
  latest.current = {
    position,
    segments,
    settings,
    repeat,
    shuffle,
    status,
    sleep,
    sleepEndsAt,
    packs,
    restored,
  };

  const clearThinking = () => {
    if (thinkTimer.current) clearTimeout(thinkTimer.current);
    thinkTimer.current = null;
    pendingWait.current = null;
  };

  /** Runs a due pause. Called by its timer and by every silent-track update. */
  const fireWaitIfDue = () => {
    const wait = pendingWait.current;
    if (!wait || Date.now() < wait.until - 30) return;
    clearThinking();
    if (wait.run === token.current) wait.go();
  };

  /** Waits `ms`, also while the app is in the background, then runs `go` unless cancelled. */
  const waitThen = (ms: number, run: number, go: () => void) => {
    clearThinking();
    pendingWait.current = { until: Date.now() + ms, run, go };
    thinkTimer.current = setTimeout(fireWaitIfDue, ms);
  };

  const startTicker = () => {
    tickerWanted.current = true;
    if (ticker.current && !ticker.current.playing) ticker.current.play();
  };

  const stopTicker = () => {
    tickerWanted.current = false;
    ticker.current?.pause();
  };

  const halt = useCallback(() => {
    token.current += 1;
    haltedAt.current = Date.now();
    clearThinking();
    Speech.stop();
    recorded.current = null;
    audio.current?.pause();
  }, []);

  /** Seconds into the recorded chapter now playing, if one is. */
  const recordedTime = (): number | undefined =>
    recorded.current && recorded.current.run === token.current && audio.current
      ? audio.current.currentTime
      : undefined;

  /** Pauses and remembers the exact second, so Play continues mid-sentence. */
  const pauseHere = useCallback(() => {
    const time = recordedTime();
    halt();
    stopTicker();
    setStatus('paused');
    if (time !== undefined) setPosition((current) => ({ ...current, resumeAt: time }));
  }, [halt]);

  /** Moves on after a sentence or a recorded chapter, with any pause in between. */
  const continueFrom = (run: number, at: Position, segs: readonly CourseSegment[]) => {
    const next = advance(at, segs);
    if (!next) return;
    if (next.pause > 0) {
      setStatus('thinking');
      waitThen(next.pause, run, () => speakFrom(next.position));
    } else {
      speakFrom(next.position);
    }
  };

  // One audio player for recorded chapters: background playback and lock-screen controls.
  useEffect(() => {
    void setAudioModeAsync({
      playsInSilentMode: true,
      shouldPlayInBackground: true,
      interruptionMode: 'doNotMix',
    });
    const player = createAudioPlayer(null, { updateInterval: 100 });
    audio.current = player;
    const silence = createAudioPlayer(SILENCE, { updateInterval: 250 });
    silence.loop = true;
    ticker.current = silence;
    /** Our own play/pause calls also send updates; only later ones come from the lock screen. */
    const fromLockScreen = () => Date.now() - haltedAt.current > 800;
    const tickerSubscription = silence.addListener('playbackStatusUpdate', (update) => {
      fireWaitIfDue();
      const { sleepEndsAt: ends, status: now, position: at } = latest.current;
      if (ends !== null && Date.now() >= ends) {
        pauseHere();
        setSleepState('off');
        setSleepEndsAt(null);
        return;
      }
      // With the phone voice the silent track owns the lock-screen controls.
      if (recorded.current || !fromLockScreen()) return;
      if (!update.playing && tickerWanted.current && now !== 'paused') pauseHere();
      else if (update.playing && !tickerWanted.current && now === 'paused' && at.queue.length) {
        speakFrom(at);
      }
    });
    const subscription = player.addListener('playbackStatusUpdate', (update: AudioStatus) => {
      const active = recorded.current;
      if (!active || active.run !== token.current) {
        // Play pressed on the lock screen while paused on a recorded chapter.
        const { status: now, position: at } = latest.current;
        if (update.playing && now === 'paused' && at.queue.length && fromLockScreen()) {
          player.pause();
          speakFrom(at);
        }
        return;
      }
      if (update.playing) active.started = true;
      const finishing = update.didJustFinish || update.currentTime >= active.chapter.seconds - 0.3;
      if (active.started && !update.playing && !finishing && fromLockScreen()) {
        // Paused from the lock screen, headphones or a phone call.
        pauseHere();
        return;
      }
      const { chapter, offset } = active;
      progressListeners.current.forEach((listener) =>
        listener(chapter.levels ?? null, update.currentTime),
      );
      let index = 0;
      chapter.starts.forEach((start, i) => {
        if (update.currentTime + 0.05 >= start) index = i;
      });
      const sentence = Math.max(0, index - offset);
      if (sentence !== latest.current.position.sentence) {
        setPosition((current) => ({ ...current, sentence }));
      }
      if (update.didJustFinish) {
        recorded.current = null;
        const segment = active.segs[active.at.segment]!;
        continueFrom(
          active.run,
          { ...active.at, sentence: segment.sentences.length - 1 },
          active.segs,
        );
      }
    });
    return () => {
      subscription.remove();
      tickerSubscription.remove();
      player.remove();
      silence.remove();
      audio.current = null;
      ticker.current = null;
    };
    // The handlers only read refs.
  }, []);

  /** Speaks the sentence at `at`, then moves on. Any call to halt() cancels the chain. */
  const speakFrom = useCallback(
    (from: Position) => {
      halt();
      const run = token.current;
      // The resume point is used once, here; positions built from `at` start at sentences.
      const { resumeAt, ...at } = from;
      const current = lessonById(at.queue[at.lessonIndex]);
      if (!current) {
        setStatus('idle');
        return;
      }
      const segs = segmentsFor(current, at.include ?? latest.current.settings.include);
      const segment = segs[at.segment];
      if (!segment) {
        setStatus('idle');
        return;
      }
      setPosition(at);
      setStatus('playing');
      app.rememberPosition(current.id, at.segment);
      const nowPlaying = {
        title: segment.title,
        artist: `Vibely Mobile · Week ${current.week}`,
        albumTitle: current.title,
      };
      const spokenIntro = stepIntro(current.opening, segs, segment.id);
      const opensLesson = segs.find((seg) => seg.kind === 'step') === segment;
      const intro =
        at.sentence === 0 && latest.current.settings.intros && spokenIntro !== null
          ? `${spokenIntro} `
          : at.sentence === 0 && opensLesson
            ? `${current.opening} `
            : '';
      const chapter = latest.current.packs.recordedChapter(current.week, current.id, segment);
      if (chapter && audio.current) {
        // Recorded steps start with one intro ("Week 3, day 2: … Step 1 of 8.") before the lesson text.
        const offset = spokenIntro === null ? 0 : 1;
        const player = audio.current;
        void applyFocusFor(false);
        startTicker();
        recorded.current = { run, at, segs, chapter, offset };
        player.replace({ uri: chapter.file });
        player.setPlaybackRate(latest.current.settings.speed, 'high');
        const sentenceStart = at.sentence > 0 ? (chapter.starts[at.sentence + offset] ?? 0) : 0;
        const start =
          resumeAt !== undefined && resumeAt < chapter.seconds - 0.2 ? resumeAt : sentenceStart;
        void player.seekTo(start).then(() => {
          if (run === token.current) player.play();
        });
        showOnLockScreen(`recorded|${current.id}|${segment.id}`, () =>
          player.setActiveForLockScreen(true, nowPlaying, {
            showSeekBackward: true,
            showSeekForward: true,
          }),
        );
        return;
      }
      showOnLockScreen(`phone|${current.id}|${segment.id}`, () =>
        ticker.current?.setActiveForLockScreen(true, nowPlaying),
      );
      // The phone voice gives no audio to measure; the waveform falls back to breathing bars.
      progressListeners.current.forEach((listener) => listener(null, 0));
      const sentence = intro + (segment.sentences[at.sentence] ?? '');
      void applyFocusFor(true).then(() => {
        if (run !== token.current) return;
        startTicker();
        Speech.speak(sentence, {
          language: 'en-US',
          rate: latest.current.settings.speed,
          onDone: () => {
            if (run === token.current) continueFrom(run, at, segs);
          },
          onError: () => {
            if (run === token.current) pauseHere();
          },
        });
      });
    },
    // `advance` (below) reads only refs, so it is not a dependency.
    [app.rememberPosition, halt],
  );

  /** The next place to read, honouring chapter/lesson repeat, autoplay and the queue. */
  const advance = (
    at: Position,
    segs: readonly CourseSegment[],
  ): { position: Position; pause: number } | null => {
    const { repeat: mode, settings: s, sleep: timer } = latest.current;
    const segment = segs[at.segment]!;
    if (at.sentence + 1 < segment.sentences.length) {
      return { position: { ...at, sentence: at.sentence + 1 }, pause: 0 };
    }
    const pause = segment.kind === 'question' ? s.thinkingSeconds * 1000 : 450;
    if (mode === 'chapter') return { position: { ...at, sentence: 0 }, pause };
    if (at.segment + 1 < segs.length) {
      return { position: { ...at, segment: at.segment + 1, sentence: 0 }, pause };
    }
    // End of the lesson.
    const finishedId = at.queue[at.lessonIndex];
    if (finishedId) app.markFinished(finishedId);
    if (mode === 'lesson') return { position: { ...at, segment: 0, sentence: 0 }, pause: 1200 };
    if (timer === 'end') {
      setSleepState('off');
      setStatus('paused');
      return null;
    }
    const nextLesson = at.lessonIndex + 1;
    if (s.autoplay && nextLesson < at.queue.length) {
      return { position: { ...at, lessonIndex: nextLesson, segment: 0, sentence: 0 }, pause: 1500 };
    }
    if (s.autoplay && mode === 'week' && at.queue.length > 0) {
      return { position: { ...at, lessonIndex: 0, segment: 0, sentence: 0 }, pause: 1500 };
    }
    setStatus('idle');
    return null;
  };

  useEffect(() => () => halt(), [halt]);

  // A new speed applies at once to recorded audio (the phone voice picks it up per sentence).
  useEffect(() => {
    if (recorded.current) audio.current?.setPlaybackRate(settings.speed, 'high');
  }, [settings.speed]);

  // Sleep timer.
  useEffect(() => {
    if (sleepEndsAt === null) return;
    const wait = sleepEndsAt - Date.now();
    const timer = setTimeout(
      () => {
        pauseHere();
        setSleepState('off');
        setSleepEndsAt(null);
      },
      Math.max(0, wait),
    );
    return () => clearTimeout(timer);
  }, [sleepEndsAt, pauseHere]);

  // Restore where the player was left (paused; Play continues from there), once the
  // saved settings are loaded, since they decide which chapters a lesson has.
  const appReady = app.ready;
  useEffect(() => {
    if (!appReady) return;
    AsyncStorage.getItem(SESSION_KEY)
      .then((raw) => {
        const session = parsePlayerSession(raw, (id) => lessonById(id) !== undefined);
        if (!session) return;
        const saved = lessonById(session.queue[session.lessonIndex])!;
        const segs = segmentsFor(saved, session.include ?? latest.current.settings.include);
        const place = currentPlace(saved.id, segs, session.segment, session.edition);
        const segment = segs[place];
        const fits = segment !== undefined && session.sentence < segment.sentences.length;
        setPosition({
          queue: session.queue,
          lessonIndex: session.lessonIndex,
          segment: fits ? place : 0,
          sentence: fits ? session.sentence : 0,
          include: session.include,
          resumeAt: fits ? session.resumeAt : undefined,
        });
        setRepeat(session.repeat);
        setShuffle(session.shuffle);
        setStatus('paused');
      })
      .catch(() => undefined)
      .finally(() => setRestored(true));
  }, [appReady]);

  /** Saves where the player is, including the exact second of a recorded chapter. */
  const saveSession = useCallback(() => {
    const { position: at, repeat: mode, shuffle: shuffled } = latest.current;
    if (at.queue.length === 0) {
      AsyncStorage.removeItem(SESSION_KEY).catch(() => undefined);
      return;
    }
    const resumeAt = recordedTime() ?? at.resumeAt;
    AsyncStorage.setItem(
      SESSION_KEY,
      JSON.stringify({
        ...at,
        resumeAt,
        repeat: mode,
        shuffle: shuffled,
        edition: COURSE_EDITION,
      }),
    ).catch(() => undefined);
  }, []);

  // Save on every move (a new sentence is a few seconds apart) and when the app is left.
  useEffect(() => {
    if (restored) saveSession();
  }, [restored, position, repeat, shuffle, status, saveSession]);
  useEffect(() => {
    const subscription = SystemAppState.addEventListener('change', (state) => {
      if (state !== 'active' && latest.current.restored) saveSession();
    });
    return () => subscription.remove();
  }, [saveSession]);

  const playQueue = useCallback(
    (
      lessonIds: readonly string[],
      startIndex = 0,
      segment = 0,
      include?: Readonly<Record<LessonPart, boolean>>,
    ) => {
      if (lessonIds.length === 0) return;
      speakFrom({ queue: lessonIds, lessonIndex: startIndex, segment, sentence: 0, include });
    },
    [speakFrom],
  );

  const toggle = useCallback(() => {
    const { status: now, position: at } = latest.current;
    if (now === 'playing' || now === 'thinking') {
      pauseHere();
    } else if (at.queue.length > 0) {
      speakFrom(at);
    }
  }, [pauseHere, speakFrom]);

  const moveTo = useCallback(
    (target: Position) => {
      // Moving anywhere starts at a sentence, not at a remembered second.
      const at = { ...target, resumeAt: undefined };
      if (latest.current.status === 'playing' || latest.current.status === 'thinking')
        speakFrom(at);
      else {
        halt();
        setPosition(at);
      }
    },
    [halt, speakFrom],
  );

  const chapterStep = (delta: number) => {
    const { position: at, segments: segs } = latest.current;
    if (delta < 0 && at.sentence > 1) return moveTo({ ...at, sentence: 0 });
    const target = at.segment + delta;
    if (target < 0) return moveTo({ ...at, sentence: 0 });
    if (target >= segs.length) return lessonStep(1);
    moveTo({ ...at, segment: target, sentence: 0 });
  };

  const lessonStep = (delta: number) => {
    const { position: at } = latest.current;
    const target = at.lessonIndex + delta;
    if (target < 0 || target >= at.queue.length) return;
    moveTo({ ...at, lessonIndex: target, segment: 0, sentence: 0 });
  };

  /** Moves by about `seconds` of speech, sentence by sentence, across chapters. */
  const skipSeconds = (seconds: number) => {
    const { position: at, segments: segs, settings: s } = latest.current;
    const active = recorded.current;
    if (active && audio.current && active.run === token.current) {
      const player = audio.current;
      void player.seekTo(
        Math.max(0, Math.min(active.chapter.seconds - 0.2, player.currentTime + seconds)),
      );
      return;
    }
    const flat = segs.flatMap((seg, si) => seg.sentences.map((text, ti) => ({ si, ti, text })));
    let index = flat.findIndex((item) => item.si === at.segment && item.ti === at.sentence);
    if (index < 0) return;
    let left = Math.abs(seconds) * s.speed;
    const step = seconds < 0 ? -1 : 1;
    while (left > 0 && index + step >= 0 && index + step < flat.length) {
      index += step;
      left -= sentenceSeconds(flat[index]!.text);
    }
    const target = flat[index]!;
    moveTo({ ...at, segment: target.si, sentence: target.ti });
  };

  const total = useMemo(
    () =>
      segments.reduce(
        (sum, seg) => sum + seg.sentences.reduce((n, t) => n + sentenceSeconds(t), 0),
        0,
      ),
    [segments],
  );
  const chapterMarks = useMemo(() => {
    let acc = 0;
    return segments.slice(0, -1).map((seg) => {
      acc += seg.sentences.reduce((n, t) => n + sentenceSeconds(t), 0);
      return total > 0 ? acc / total : 0;
    });
  }, [segments, total]);
  const elapsed = useMemo(() => {
    let acc = 0;
    segments.forEach((seg, si) => {
      seg.sentences.forEach((text, ti) => {
        if (si < position.segment || (si === position.segment && ti < position.sentence))
          acc += sentenceSeconds(text);
      });
    });
    return acc;
  }, [segments, position.segment, position.sentence]);

  const chapter = segments[position.segment];
  const value: PlayerValue = {
    status,
    voice:
      lesson && chapter && packs.recordedChapter(lesson.week, lesson.id, chapter)
        ? 'recorded'
        : 'phone',
    lesson,
    segments,
    segmentIndex: position.segment,
    sentenceIndex: position.sentence,
    sentence: segments[position.segment]?.sentences[position.sentence] ?? '',
    queue: position.queue,
    lessonIndex: position.lessonIndex,
    repeat,
    shuffle,
    sleep,
    sleepEndsAt,
    elapsed: elapsed / settings.speed,
    total: total / settings.speed,
    chapterMarks,
    subscribeProgress,
    playQueue,
    toggle,
    stop: () => {
      halt();
      setStatus('idle');
    },
    nextChapter: () => chapterStep(1),
    previousChapter: () => chapterStep(-1),
    jumpToChapter: (segment) => moveTo({ ...latest.current.position, segment, sentence: 0 }),
    nextLesson: () => lessonStep(1),
    previousLesson: () => lessonStep(-1),
    skipBack: () => skipSeconds(-settings.skipBack),
    skipForward: () => skipSeconds(settings.skipForward),
    cycleRepeat: () =>
      setRepeat((mode) => REPEAT_MODES[(REPEAT_MODES.indexOf(mode) + 1) % REPEAT_MODES.length]!),
    toggleShuffle: () => {
      setShuffle((on) => {
        if (!on) {
          // Shuffle what comes after the current lesson; the current one keeps playing.
          setPosition((at) => {
            const head = at.queue.slice(0, at.lessonIndex + 1);
            const rest = [...at.queue.slice(at.lessonIndex + 1)];
            for (let i = rest.length - 1; i > 0; i -= 1) {
              const j = Math.floor(Math.random() * (i + 1));
              [rest[i], rest[j]] = [rest[j]!, rest[i]!];
            }
            return { ...at, queue: [...head, ...rest] };
          });
        }
        return !on;
      });
    },
    setSleep: (timer) => {
      setSleepState(timer);
      setSleepEndsAt(typeof timer === 'number' ? Date.now() + timer * 60_000 : null);
    },
    removeFromQueue: (lessonId) =>
      setPosition((at) => {
        const index = at.queue.indexOf(lessonId);
        if (index <= at.lessonIndex) return at;
        return { ...at, queue: at.queue.filter((id) => id !== lessonId) };
      }),
    clearUpNext: () =>
      setPosition((at) => ({ ...at, queue: at.queue.slice(0, at.lessonIndex + 1) })),
  };

  const lessonId = lesson?.id ?? null;
  const controls = useMemo(() => ({ lessonId, playQueue }), [lessonId, playQueue]);

  return (
    <PlayerControlsContext.Provider value={controls}>
      <PlayerContext.Provider value={value}>
        {status === 'playing' || status === 'thinking' ? <KeepAwake /> : null}
        {children}
      </PlayerContext.Provider>
    </PlayerControlsContext.Provider>
  );
};

export const usePlayer = (): PlayerValue => {
  const value = useContext(PlayerContext);
  if (!value) throw new Error('usePlayer must be used inside PlayerProvider.');
  return value;
};

export const usePlayerControls = (): PlayerControls => {
  const value = useContext(PlayerControlsContext);
  if (!value) throw new Error('usePlayerControls must be used inside PlayerProvider.');
  return value;
};

export const formatClock = (seconds: number): string => {
  const whole = Math.max(0, Math.round(seconds));
  return `${Math.floor(whole / 60)}:${String(whole % 60).padStart(2, '0')}`;
};
