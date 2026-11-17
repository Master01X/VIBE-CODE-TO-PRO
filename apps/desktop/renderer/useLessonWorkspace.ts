import { useCallback, useEffect, useRef, useState } from 'react';
import {
  IPC_SCHEMA_VERSION,
  type LessonPlayerState,
  type MarkdownLessonCatalogEntry,
  type MarkdownLessonContent,
} from '@learn-to-vibe-code/shared';
import {
  buildLessonProgress,
  lessonProgressMap,
  type LessonProgressEntry,
} from './lesson-progress.js';

type LoadStatus = 'loading' | 'ready' | 'error';
type SaveStatus = 'idle' | 'saving' | 'saved' | 'error';

export interface LessonWorkspaceModel {
  catalog: MarkdownLessonCatalogEntry[];
  catalogStatus: LoadStatus;
  selectedLessonId: string | null;
  lesson: MarkdownLessonContent | null;
  playerState: LessonPlayerState | null;
  loadStatus: LoadStatus;
  loadError: string | null;
  saveStatus: SaveStatus;
  saveError: string | null;
  updatedAt: string | null;
  checkpointCount: number;
  checkpointError: string | null;
  /** Course order with lock, pass and best-score state per lesson. */
  lessonProgress: LessonProgressEntry[];
  lessonProgressError: string | null;
  refreshLessonProgress: () => void;
  selectLesson: (lessonId: string) => Promise<boolean>;
  retryCatalog: () => void;
  updatePlayerState: (state: LessonPlayerState) => void;
  saveNow: () => Promise<boolean>;
  createCheckpoint: () => Promise<boolean>;
}

export const lessonHash = (entry: Pick<MarkdownLessonCatalogEntry, 'week' | 'day'>): string =>
  entry.week === 1 ? `#day-${entry.day}` : `#week-${entry.week}-day-${entry.day}`;

export const resolveLessonFromHash = (
  hash: string,
  catalog: MarkdownLessonCatalogEntry[],
): MarkdownLessonCatalogEntry | null => {
  const weekOneMatch = /^#day-(\d+)$/.exec(hash);
  const weekMatch = /^#week-(\d+)-day-(\d+)$/.exec(hash);
  const week = weekOneMatch ? 1 : Number(weekMatch?.[1]);
  const day = Number(weekOneMatch?.[1] ?? weekMatch?.[2]);

  if (Number.isSafeInteger(week) && Number.isSafeInteger(day)) {
    const match = catalog.find((entry) => entry.week === week && entry.day === day);
    if (match) return match;
  }

  return catalog.find((entry) => entry.week === 1) ?? catalog[0] ?? null;
};

const writeLessonHash = (entry: MarkdownLessonCatalogEntry): void => {
  const hash = lessonHash(entry);
  if (window.location.hash === hash) return;
  window.history.replaceState(
    window.history.state,
    '',
    `${window.location.pathname}${window.location.search}${hash}`,
  );
};

export const createInitialLessonState = (lesson: MarkdownLessonContent): LessonPlayerState => {
  const firstSection = lesson.sections.find(
    (section) =>
      section.kind === 'lesson' && !/^what you'll (?:learn|do) today$/i.test(section.title),
  );

  return {
    activeLessonId: lesson.id,
    activeTab: 'lesson',
    activeSectionId:
      firstSection?.id ?? lesson.sections.find((section) => section.kind === 'lesson')?.id ?? null,
    completedSectionIds: [],
  };
};

export const useLessonWorkspace = (): LessonWorkspaceModel => {
  const [catalog, setCatalog] = useState<MarkdownLessonCatalogEntry[]>([]);
  const [catalogStatus, setCatalogStatus] = useState<LoadStatus>('loading');
  const [catalogAttempt, setCatalogAttempt] = useState(0);
  const [selectedLessonId, setSelectedLessonId] = useState<string | null>(null);
  const [lesson, setLesson] = useState<MarkdownLessonContent | null>(null);
  const [playerState, setPlayerState] = useState<LessonPlayerState | null>(null);
  const [loadStatus, setLoadStatus] = useState<LoadStatus>('loading');
  const [loadError, setLoadError] = useState<string | null>(null);
  const [loadAttempt, setLoadAttempt] = useState(0);
  const [saveStatus, setSaveStatus] = useState<SaveStatus>('idle');
  const [saveError, setSaveError] = useState<string | null>(null);
  const [updatedAt, setUpdatedAt] = useState<string | null>(null);
  const [checkpointCount, setCheckpointCount] = useState(0);
  const [checkpointError, setCheckpointError] = useState<string | null>(null);
  const [lessonProgress, setLessonProgress] = useState<LessonProgressEntry[]>([]);
  const [lessonProgressError, setLessonProgressError] = useState<string | null>(null);
  const [lessonProgressAttempt, setLessonProgressAttempt] = useState(0);
  const stateRef = useRef<LessonPlayerState | null>(null);
  const selectedLessonIdRef = useRef<string | null>(null);
  const dirtyRef = useRef(false);
  const saveTimerRef = useRef<number | null>(null);
  const saveInFlightRef = useRef<Promise<boolean> | null>(null);

  const persist = useCallback(async (state: LessonPlayerState): Promise<boolean> => {
    if (saveTimerRef.current !== null) {
      window.clearTimeout(saveTimerRef.current);
      saveTimerRef.current = null;
    }

    if (saveInFlightRef.current) await saveInFlightRef.current;
    if (stateRef.current !== state) return false;
    if (!dirtyRef.current) return true;

    setSaveStatus('saving');
    setSaveError(null);
    const request = window.learnToVibeCode
      .saveLessonState({
        schemaVersion: IPC_SCHEMA_VERSION,
        payload: { lessonId: state.activeLessonId, state },
      })
      .then(({ payload }) => {
        if (stateRef.current === state) {
          dirtyRef.current = false;
          setUpdatedAt(payload.updatedAt);
          setSaveStatus('saved');
        }
        return true;
      })
      .catch((error: unknown) => {
        if (stateRef.current === state) {
          setSaveStatus('error');
          setSaveError(error instanceof Error ? error.message : 'The lesson could not be saved.');
        }
        return false;
      });
    saveInFlightRef.current = request;
    try {
      const saved = await request;
      if (saveInFlightRef.current === request) saveInFlightRef.current = null;
      return saved && stateRef.current === state;
    } finally {
      if (saveInFlightRef.current === request) saveInFlightRef.current = null;
    }
  }, []);

  const selectLesson = useCallback(
    async (lessonId: string): Promise<boolean> => {
      const entry = catalog.find((candidate) => candidate.id === lessonId);
      if (!entry) return false;
      if (selectedLessonIdRef.current === lessonId) {
        writeLessonHash(entry);
        if (loadStatus === 'error') {
          setLoadError(null);
          setLoadStatus('loading');
          setLoadAttempt((attempt) => attempt + 1);
        }
        return true;
      }

      const current = stateRef.current;
      if (current && dirtyRef.current && !(await persist(current))) return false;
      selectedLessonIdRef.current = lessonId;
      stateRef.current = null;
      dirtyRef.current = false;
      setLesson(null);
      setPlayerState(null);
      setLoadStatus('loading');
      setSelectedLessonId(lessonId);
      writeLessonHash(entry);
      return true;
    },
    [catalog, loadStatus, persist],
  );

  useEffect(() => {
    let active = true;
    setCatalogStatus('loading');
    void window.learnToVibeCode
      .listLessons({ schemaVersion: IPC_SCHEMA_VERSION, payload: {} })
      .then(({ payload }) => {
        if (!active) return;
        setCatalog(payload.lessons);
        setCatalogStatus('ready');
        const selected = resolveLessonFromHash(window.location.hash, payload.lessons);
        selectedLessonIdRef.current = selected?.id ?? null;
        setSelectedLessonId(selected?.id ?? null);
        if (selected) writeLessonHash(selected);
      })
      .catch(() => {
        if (!active) return;
        setCatalogStatus('error');
      });

    return () => {
      active = false;
    };
  }, [catalogAttempt]);

  const retryCatalog = useCallback((): void => {
    setCatalogAttempt((attempt) => attempt + 1);
  }, []);

  useEffect(() => {
    if (catalogStatus !== 'ready' || catalog.length === 0) {
      setLessonProgress([]);
      return;
    }

    let active = true;
    setLessonProgressError(null);
    void window.learnToVibeCode
      .listLessonScores({ schemaVersion: IPC_SCHEMA_VERSION, payload: {} })
      .then(({ payload }) => {
        if (!active) return;
        setLessonProgress(buildLessonProgress(catalog, lessonProgressMap(payload.summaries)));
      })
      .catch(() => {
        if (!active) return;
        setLessonProgress([]);
        setLessonProgressError('Lesson scores could not be loaded.');
      });

    return () => {
      active = false;
    };
  }, [catalog, catalogStatus, lessonProgressAttempt]);

  const refreshLessonProgress = useCallback((): void => {
    setLessonProgressAttempt((attempt) => attempt + 1);
  }, []);

  useEffect(() => {
    if (catalog.length === 0) return;
    const onHashChange = (): void => {
      const selected = resolveLessonFromHash(window.location.hash, catalog);
      if (!selected || selected.id === selectedLessonIdRef.current) return;
      void selectLesson(selected.id).then((changed) => {
        if (!changed) {
          const current = catalog.find((entry) => entry.id === selectedLessonIdRef.current);
          if (current) writeLessonHash(current);
        }
      });
    };
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, [catalog, selectLesson]);

  useEffect(() => {
    if (selectedLessonId === null) {
      setLesson(null);
      setPlayerState(null);
      stateRef.current = null;
      setLoadStatus(catalogStatus === 'ready' ? 'ready' : 'loading');
      return;
    }

    let active = true;
    selectedLessonIdRef.current = selectedLessonId;
    setLoadStatus('loading');
    setLoadError(null);
    setLesson(null);
    setPlayerState(null);
    stateRef.current = null;
    dirtyRef.current = false;
    setSaveStatus('idle');
    setSaveError(null);
    setCheckpointError(null);

    void Promise.all([
      window.learnToVibeCode.getLesson({
        schemaVersion: IPC_SCHEMA_VERSION,
        payload: { lessonId: selectedLessonId },
      }),
      window.learnToVibeCode.getLessonState({
        schemaVersion: IPC_SCHEMA_VERSION,
        payload: { lessonId: selectedLessonId },
      }),
    ])
      .then(([lessonResponse, stateResponse]) => {
        if (!active || selectedLessonIdRef.current !== selectedLessonId) return;
        const loadedLesson = lessonResponse.payload.lesson;
        if (!loadedLesson) throw new Error('The selected lesson is missing from this device.');
        const savedState = stateResponse.payload.state;
        const loadedState =
          savedState?.activeLessonId === loadedLesson.id
            ? savedState
            : createInitialLessonState(loadedLesson);
        setLesson(loadedLesson);
        setPlayerState(loadedState);
        stateRef.current = loadedState;
        setCheckpointCount(stateResponse.payload.checkpointCount);
        setUpdatedAt(stateResponse.payload.updatedAt);
        setLoadStatus('ready');
      })
      .catch((error: unknown) => {
        if (!active || selectedLessonIdRef.current !== selectedLessonId) return;
        setLoadError(error instanceof Error ? error.message : 'The lesson could not be loaded.');
        setLoadStatus('error');
      });

    return () => {
      active = false;
    };
  }, [catalogStatus, loadAttempt, selectedLessonId]);

  useEffect(() => {
    if (!playerState || !dirtyRef.current || playerState.activeLessonId !== selectedLessonId) {
      return;
    }
    saveTimerRef.current = window.setTimeout(() => {
      void persist(playerState);
    }, 500);

    return () => {
      if (saveTimerRef.current !== null) {
        window.clearTimeout(saveTimerRef.current);
        saveTimerRef.current = null;
      }
    };
  }, [persist, playerState, selectedLessonId]);

  const updatePlayerState = useCallback((state: LessonPlayerState): void => {
    if (state.activeLessonId !== selectedLessonIdRef.current) {
      throw new Error('Lesson state cannot be changed while a different lesson is active.');
    }
    dirtyRef.current = true;
    stateRef.current = state;
    setPlayerState(state);
  }, []);

  const saveNow = useCallback(async (): Promise<boolean> => {
    const current = stateRef.current;
    if (!current || !dirtyRef.current) return true;
    return persist(current);
  }, [persist]);

  const createCheckpoint = useCallback(async (): Promise<boolean> => {
    const current = stateRef.current;
    if (!current || current.activeLessonId !== selectedLessonIdRef.current) return false;

    if (dirtyRef.current && !(await persist(current))) return false;
    setCheckpointError(null);
    try {
      const { payload } = await window.learnToVibeCode.createLessonCheckpoint({
        schemaVersion: IPC_SCHEMA_VERSION,
        payload: { lessonId: current.activeLessonId, state: current },
      });
      setCheckpointCount(payload.sequence);
      setUpdatedAt(payload.createdAt);
      return true;
    } catch (error) {
      setCheckpointError(
        error instanceof Error ? error.message : 'The checkpoint could not be created.',
      );
      return false;
    }
  }, [persist]);

  return {
    catalog,
    catalogStatus,
    selectedLessonId,
    lesson,
    playerState,
    loadStatus,
    loadError,
    saveStatus,
    saveError,
    updatedAt,
    checkpointCount,
    checkpointError,
    lessonProgress,
    lessonProgressError,
    refreshLessonProgress,
    selectLesson,
    retryCatalog,
    updatePlayerState,
    saveNow,
    createCheckpoint,
  };
};
