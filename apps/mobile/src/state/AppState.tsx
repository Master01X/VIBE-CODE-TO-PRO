import AsyncStorage from '@react-native-async-storage/async-storage';
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import type { CompanionProgress } from '@learn-to-vibe-code/shared';
import { lessonById, type LessonPart } from '../course';
import { COURSE_EDITION, currentPlaces } from './saved-place';

export interface PlaybackSettings {
  readonly speed: number;
  readonly skipBack: 10 | 15 | 30;
  readonly skipForward: 15 | 30 | 60;
  readonly autoplay: boolean;
  readonly include: Readonly<Record<LessonPart, boolean>>;
  readonly intros: boolean;
  readonly thinkingSeconds: 3 | 5 | 10;
}

export interface PcLink {
  readonly passedLessonIds: readonly string[];
  readonly currentLessonId: string | null;
  /** When the PC made the code. */
  readonly createdAt: number;
  /** When this phone scanned it. */
  readonly linkedAt: number;
}

export interface SavedState {
  readonly settings: PlaybackSettings;
  readonly pcLink: PcLink | null;
  /** Lessons played to the end on this phone. */
  readonly finished: readonly string[];
  /** Where each lesson was left: segment index. */
  readonly positions: Readonly<Record<string, number>>;
  readonly lastLessonId: string | null;
  /** The course the positions belong to; missing before app 0.6.0. */
  readonly edition: number;
}

export const defaultSettings: PlaybackSettings = {
  speed: 1,
  skipBack: 15,
  skipForward: 30,
  autoplay: true,
  include: { lesson: true, solution: true, quiz: false },
  intros: true,
  thinkingSeconds: 5,
};

const initialState: SavedState = {
  settings: defaultSettings,
  pcLink: null,
  finished: [],
  positions: {},
  lastLessonId: null,
  edition: COURSE_EDITION,
};

const STORAGE_KEY = 'vibely-listen:state:v1';

interface AppStateValue extends SavedState {
  readonly ready: boolean;
  updateSettings(changes: Partial<PlaybackSettings>): void;
  setInclude(part: LessonPart, on: boolean): void;
  linkPc(progress: CompanionProgress): void;
  rememberPosition(lessonId: string, segment: number): void;
  markFinished(lessonId: string): void;
}

const AppStateContext = createContext<AppStateValue | null>(null);

export const AppStateProvider = ({ children }: { children: ReactNode }) => {
  const [state, setState] = useState<SavedState>(initialState);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    AsyncStorage.getItem(STORAGE_KEY)
      .then((raw) => {
        if (!raw) return;
        const saved = JSON.parse(raw) as Partial<SavedState>;
        setState({
          ...initialState,
          ...saved,
          positions: currentPlaces(
            saved.positions ?? {},
            (id) => lessonById(id)?.segments,
            saved.edition,
          ),
          edition: COURSE_EDITION,
          settings: {
            ...defaultSettings,
            ...saved.settings,
            include: { ...defaultSettings.include, ...saved.settings?.include, lesson: true },
          },
        });
      })
      .catch(() => undefined)
      .finally(() => setReady(true));
  }, []);

  useEffect(() => {
    if (ready) AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(state)).catch(() => undefined);
  }, [ready, state]);

  const updateSettings = useCallback((changes: Partial<PlaybackSettings>) => {
    setState((current) => ({ ...current, settings: { ...current.settings, ...changes } }));
  }, []);

  const setInclude = useCallback((part: LessonPart, on: boolean) => {
    if (part === 'lesson') return;
    setState((current) => ({
      ...current,
      settings: { ...current.settings, include: { ...current.settings.include, [part]: on } },
    }));
  }, []);

  const linkPc = useCallback((progress: CompanionProgress) => {
    setState((current) => ({
      ...current,
      pcLink: {
        passedLessonIds: progress.passedLessonIds,
        currentLessonId: progress.currentLessonId,
        createdAt: progress.createdAt,
        linkedAt: Date.now(),
      },
      lastLessonId: current.lastLessonId ?? progress.currentLessonId,
    }));
  }, []);

  const rememberPosition = useCallback((lessonId: string, segment: number) => {
    setState((current) =>
      current.positions[lessonId] === segment && current.lastLessonId === lessonId
        ? current
        : {
            ...current,
            positions: { ...current.positions, [lessonId]: segment },
            lastLessonId: lessonId,
          },
    );
  }, []);

  const markFinished = useCallback((lessonId: string) => {
    setState((current) =>
      current.finished.includes(lessonId)
        ? current
        : { ...current, finished: [...current.finished, lessonId] },
    );
  }, []);

  const value = useMemo<AppStateValue>(
    () => ({ ...state, ready, updateSettings, setInclude, linkPc, rememberPosition, markFinished }),
    [state, ready, updateSettings, setInclude, linkPc, rememberPosition, markFinished],
  );
  return <AppStateContext.Provider value={value}>{children}</AppStateContext.Provider>;
};

export const useAppState = (): AppStateValue => {
  const value = useContext(AppStateContext);
  if (!value) throw new Error('useAppState must be used inside AppStateProvider.');
  return value;
};

export type LessonStatus = 'passed' | 'current' | 'listened' | 'ahead';

/** Status shown beside a lesson: PC progress first, then what was played on the phone. */
export const lessonStatus = (state: SavedState, lessonId: string): LessonStatus => {
  if (state.pcLink?.passedLessonIds.includes(lessonId)) return 'passed';
  if ((state.pcLink?.currentLessonId ?? state.lastLessonId) === lessonId) return 'current';
  if (state.finished.includes(lessonId)) return 'listened';
  return 'ahead';
};
