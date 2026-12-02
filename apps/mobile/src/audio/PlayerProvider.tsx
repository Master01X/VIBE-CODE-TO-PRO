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
import { parsePlayerSession, type WalkthroughSegment } from '@learn-to-vibe-code/shared';
import { lessonById, segmentsFor, type CourseLesson, type LessonPart } from '../course';
import { useAppState } from '../state/AppState';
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

/** Spoken seconds for a sentence at normal speed (about 150 words a minute). */
const sentenceSeconds = (sentence: string): number =>
  (sentence.split(/\s+/).length / 150) * 60 + 0.35;

export interface PlayerValue {
  readonly status: Status;
  readonly lesson: CourseLesson | undefined;
  readonly segments: readonly WalkthroughSegment[];
  readonly segmentIndex: number;
  readonly sentenceIndex: number;
  readonly sentence: string;
  readonly queue: readonly string[];
  readonly lessonIndex: number;
  readonly repeat: RepeatMode;
  readonly shuffle: boolean;
  readonly sleep: SleepTimer;
  readonly sleepEndsAt: number | null;
  /** `recorded` when the week's Michael pack is installed, else the phone's own voice. */
  readonly voice: 'recorded' | 'phone';
  /** Seconds played and total for the current lesson, estimated from the text. */
  readonly elapsed: number;
  readonly total: number;
  /** Chapter boundaries as fractions of the lesson (for the progress bar). */
  readonly chapterMarks: readonly number[];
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
    segs: readonly WalkthroughSegment[];
    chapter: RecordedChapter;
    offset: number;
  } | null>(null);
  const thinkTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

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
    packs,
    restored,
  };

  const clearThinking = () => {
    if (thinkTimer.current) clearTimeout(thinkTimer.current);
    thinkTimer.current = null;
  };

  const halt = useCallback(() => {
    token.current += 1;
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
    setStatus('paused');
    if (time !== undefined) setPosition((current) => ({ ...current, resumeAt: time }));
  }, [halt]);

  /** Moves on after a sentence or a recorded chapter, with any pause in between. */
  const continueFrom = (run: number, at: Position, segs: readonly WalkthroughSegment[]) => {
    const next = advance(at, segs);
    if (!next) return;
    if (next.pause > 0) {
      setStatus('thinking');
      thinkTimer.current = setTimeout(() => {
        if (run === token.current) speakFrom(next.position);
      }, next.pause);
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
    const player = createAudioPlayer(null, { updateInterval: 250 });
    audio.current = player;
    const subscription = player.addListener('playbackStatusUpdate', (update: AudioStatus) => {
      const active = recorded.current;
      if (!active || active.run !== token.current) return;
      const { chapter, offset } = active;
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
      player.remove();
      audio.current = null;
    };
    // continueFrom only reads refs.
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
      const steps = segs.filter((seg) => seg.kind === 'step');
      const stepNumber = steps.indexOf(segment) + 1;
      const intro =
        at.sentence === 0 && latest.current.settings.intros && stepNumber > 0
          ? `Step ${stepNumber} of ${steps.length}. `
          : '';
      const chapter = latest.current.packs.recordedChapter(current.week, current.id, segment.id);
      if (chapter && audio.current) {
        // Recorded steps start with a "Step N of M" sentence before the lesson text.
        const offset = stepNumber > 0 ? 1 : 0;
        const player = audio.current;
        recorded.current = { run, at, segs, chapter, offset };
        player.replace({ uri: chapter.file });
        player.setPlaybackRate(latest.current.settings.speed, 'high');
        const sentenceStart = at.sentence > 0 ? (chapter.starts[at.sentence + offset] ?? 0) : 0;
        const start =
          resumeAt !== undefined && resumeAt < chapter.seconds - 0.2 ? resumeAt : sentenceStart;
        void player.seekTo(start).then(() => {
          if (run === token.current) player.play();
        });
        player.setActiveForLockScreen(
          true,
          {
            title: segment.title,
            artist: `Vibely Listen · Week ${current.week}`,
            albumTitle: current.title,
          },
          { showSeekBackward: true, showSeekForward: true },
        );
        return;
      }
      const sentence = intro + (segment.sentences[at.sentence] ?? '');
      Speech.speak(sentence, {
        language: 'en-US',
        rate: latest.current.settings.speed,
        onDone: () => {
          if (run === token.current) continueFrom(run, at, segs);
        },
        onError: () => {
          if (run === token.current) setStatus('paused');
        },
      });
    },
    // `advance` (below) reads only refs, so it is not a dependency.
    [app.rememberPosition, halt],
  );

  /** The next place to read, honouring chapter/lesson repeat, autoplay and the queue. */
  const advance = (
    at: Position,
    segs: readonly WalkthroughSegment[],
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
        const segment = segs[session.segment];
        const fits = segment !== undefined && session.sentence < segment.sentences.length;
        setPosition({
          queue: session.queue,
          lessonIndex: session.lessonIndex,
          segment: fits ? session.segment : 0,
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
      JSON.stringify({ ...at, resumeAt, repeat: mode, shuffle: shuffled }),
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

  const value: PlayerValue = {
    status,
    voice: lesson && packs.installed.has(lesson.week) ? 'recorded' : 'phone',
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

  return (
    <PlayerContext.Provider value={value}>
      {status === 'playing' || status === 'thinking' ? <KeepAwake /> : null}
      {children}
    </PlayerContext.Provider>
  );
};

export const usePlayer = (): PlayerValue => {
  const value = useContext(PlayerContext);
  if (!value) throw new Error('usePlayer must be used inside PlayerProvider.');
  return value;
};

export const formatClock = (seconds: number): string => {
  const whole = Math.max(0, Math.round(seconds));
  return `${Math.floor(whole / 60)}:${String(whole % 60).padStart(2, '0')}`;
};
