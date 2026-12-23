import { useSyncExternalStore } from 'react';
import {
  IPC_SCHEMA_VERSION,
  drawWeeklyTestAttempt,
  gradeWeeklyTestAttempt,
  validateIpcRequest,
  validateIpcResponse,
  WEEKLY_TEST_CONCEPTS,
  WEEKLY_TEST_MIN_WORDS,
  weeklyTestMarking,
  weeklyTestQuestions,
  weeklyTestWords,
  WeeklyTestAttemptSchema,
  type WeeklyTestAttempt,
  type WeeklyTestMarkedPart,
  type WeeklyTestResult,
} from '@learn-to-vibe-code/shared';
import { scorerErrorMessage, scorerPendingMessage, type ScorerTestApi } from './scorer-test.js';
import { loadWeeklyTestPasses, saveWeeklyTestPass } from './weekly-test-storage.js';

/** A test the learner has started and not handed in. The Tutor and Lab Guide are off meanwhile. */
export interface WeeklyTestInProgress {
  readonly attempt: WeeklyTestAttempt;
  readonly answers: Readonly<Record<string, string>>;
  /** Marks that already came back, so a failed second request never costs the first one. */
  readonly marks?: Readonly<Record<string, number>>;
  readonly feedback?: readonly string[];
}

export type WeeklyTestPart = 'choose' | WeeklyTestMarkedPart;

export const WEEKLY_TEST_PART_ORDER: readonly WeeklyTestPart[] = ['choose', 'write', 'solve'];

/** The question numbers of a part that still need an answer (or a longer one). */
export const weeklyTestLeft = (
  { attempt, answers }: WeeklyTestInProgress,
  part: WeeklyTestPart,
): number[] => {
  const done =
    part === 'choose'
      ? attempt.questions.map(({ id }) => Boolean(answers[id]))
      : weeklyTestQuestions(attempt.week, attempt.set ?? 1, part).map(
          ({ id }) => weeklyTestWords(answers[id]) >= WEEKLY_TEST_MIN_WORDS,
        );
  return done.flatMap((ready, index) => (ready ? [] : [index + 1]));
};

export interface WeeklyTestTry {
  readonly attemptNumber: number;
  /** Null when the learner ended the test without handing it in. */
  readonly score: number | null;
  /** Taken before the week got new questions. */
  readonly old?: true;
}

export interface WeeklyTestWeekLog {
  readonly tries: readonly WeeklyTestTry[];
  /** The last questions shown, so the next attempt asks them another way. */
  readonly last: WeeklyTestAttempt;
  /** The result of the last test handed in; null once a new one starts. */
  readonly result: WeeklyTestResult | null;
  /** What the Scorer said about the written parts of that test. */
  readonly feedback?: readonly string[];
  /** After a fail: the learner has opened one of the lessons to revisit. */
  readonly revisited: boolean;
}

export interface WeeklyTestState {
  readonly current: WeeklyTestInProgress | null;
  /** Tests of other weeks that wait with their answers. Empty whenever `current` is null. */
  readonly waiting: readonly WeeklyTestInProgress[];
  readonly weeks: Readonly<Record<number, WeeklyTestWeekLog>>;
}

const storageKey = 'learn-to-vibe-code:weekly-test-sessions:v1';
const EMPTY: WeeklyTestState = { current: null, waiting: [], weeks: {} };

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value);
const isTexts = (value: unknown): value is string[] =>
  Array.isArray(value) && value.every((item) => typeof item === 'string');

const readMarks = (value: unknown): Record<string, number> =>
  Object.fromEntries(
    Object.entries(isRecord(value) ? value : {}).filter(
      (entry): entry is [string, number] => typeof entry[1] === 'number',
    ),
  );
const readResult = (value: unknown): WeeklyTestResult | null => {
  if (!isRecord(value)) return null;
  const { choose, write, solve } = readMarks(value.parts);
  return typeof value.passed === 'boolean' &&
    typeof value.score === 'number' &&
    typeof value.passMark === 'number' &&
    isTexts(value.missedLessonIds) &&
    isTexts(value.missedConceptIds) &&
    choose !== undefined &&
    write !== undefined &&
    solve !== undefined
    ? {
        passed: value.passed,
        score: value.score,
        passMark: value.passMark,
        missedLessonIds: value.missedLessonIds,
        missedConceptIds: value.missedConceptIds,
        parts: { choose, write, solve },
        marks: readMarks(value.marks),
      }
    : null;
};

/** False once the week got new questions: its old test and result no longer match the page. */
const stillAsked = ({ week, questions, set }: WeeklyTestAttempt): boolean =>
  set !== undefined &&
  questions.every(({ conceptId }) =>
    WEEKLY_TEST_CONCEPTS[week]?.some(({ id }) => id === conceptId),
  );

const readOpenTest = (value: unknown): WeeklyTestInProgress[] => {
  if (!isRecord(value)) return [];
  const attempt = WeeklyTestAttemptSchema.safeParse(value.attempt);
  if (!attempt.success || !stillAsked(attempt.data)) return [];
  return [
    {
      attempt: attempt.data,
      answers: Object.fromEntries(
        Object.entries(isRecord(value.answers) ? value.answers : {}).filter(
          (entry): entry is [string, string] => typeof entry[1] === 'string',
        ),
      ),
      marks: readMarks(value.marks),
      feedback: isTexts(value.feedback) ? value.feedback : [],
    },
  ];
};

/** Reads saved text; anything damaged is left out, never thrown. */
const parse = (raw: string | null): WeeklyTestState => {
  if (!raw) return EMPTY;
  try {
    const saved: unknown = JSON.parse(raw);
    if (!isRecord(saved)) return EMPTY;
    const weeks: Record<number, WeeklyTestWeekLog> = {};
    for (const [week, log] of Object.entries(isRecord(saved.weeks) ? saved.weeks : {})) {
      if (!isRecord(log)) continue;
      const last = WeeklyTestAttemptSchema.safeParse(log.last);
      if (!last.success) continue;
      weeks[Number(week)] = {
        tries: (Array.isArray(log.tries) ? log.tries : [])
          .filter(
            (item): item is WeeklyTestTry =>
              isRecord(item) &&
              typeof item.attemptNumber === 'number' &&
              (item.score === null || typeof item.score === 'number'),
          )
          .map((item) => (stillAsked(last.data) ? item : { ...item, old: true as const })),
        last: last.data,
        result: stillAsked(last.data) ? readResult(log.result) : null,
        revisited: log.revisited === true,
        feedback: isTexts(log.feedback) ? log.feedback : [],
      };
    }
    const [current = null, ...waiting] = [
      saved.current,
      ...(Array.isArray(saved.waiting) ? saved.waiting : []),
    ].flatMap(readOpenTest);
    return { current, waiting, weeks };
  } catch {
    return EMPTY;
  }
};

const listeners = new Set<() => void>();
/** Holds the state when this PC refuses to save it, so the open test still works. */
let unsaved: WeeklyTestState | null = null;
let cache: { raw: string | null; state: WeeklyTestState } = { raw: null, state: EMPTY };

export const readWeeklyTests = (): WeeklyTestState => {
  if (unsaved) return unsaved;
  let raw: string | null;
  try {
    raw = typeof window === 'undefined' ? null : window.localStorage.getItem(storageKey);
  } catch {
    return cache.state;
  }
  if (raw !== cache.raw) cache = { raw, state: parse(raw) };
  return cache.state;
};

const write = (state: WeeklyTestState): void => {
  try {
    window.localStorage.setItem(storageKey, JSON.stringify(state));
    unsaved = null;
  } catch {
    unsaved = state;
  }
  for (const listener of listeners) listener();
};

const subscribe = (listener: () => void): (() => void) => {
  listeners.add(listener);
  return () => listeners.delete(listener);
};

export const useWeeklyTests = (): WeeklyTestState =>
  useSyncExternalStore(subscribe, readWeeklyTests, () => EMPTY);

/** True while the last change could not be saved on this PC. */
export const weeklyTestUnsaved = (): boolean => unsaved !== null;

/** Every open test, the one in use first. */
const openTests = ({ current, waiting }: WeeklyTestState): WeeklyTestInProgress[] =>
  current ? [current, ...waiting] : [];

/** Goes on with a test that waits; the one in use waits instead, with its answers. */
export const resumeWeeklyTest = (week: number): void => {
  const state = readWeeklyTests();
  const test = state.waiting.find(({ attempt }) => attempt.week === week);
  if (!test || marking.busy) return;
  write({ ...state, current: test, waiting: openTests(state).filter((item) => item !== test) });
  setMarking({ busy: false, error: null });
};

/** Starts a new attempt. An open test of another week waits, with its answers. */
export const startWeeklyTest = (week: number): void => {
  const state = readWeeklyTests();
  if (marking.busy || openTests(state).some(({ attempt }) => attempt.week === week)) return;
  const log = state.weeks[week];
  const earlier = Math.max(
    log?.last.attemptNumber ?? 0,
    loadWeeklyTestPasses()[week]?.attemptNumber ?? 0,
  );
  const attempt = drawWeeklyTestAttempt(week, earlier + 1, log?.last);
  write({
    current: { attempt, answers: {} },
    waiting: openTests(state),
    weeks: {
      ...state.weeks,
      [week]: { tries: log?.tries ?? [], last: attempt, result: null, revisited: false },
    },
  });
  setMarking({ busy: false, error: null });
};

export const answerWeeklyTest = (questionId: string, optionId: string): void => {
  const state = readWeeklyTests();
  if (!state.current) return;
  const { answers, marks = {} } = state.current;
  // A changed answer needs a new mark, and the Scorer marks a part as a whole.
  const group = questionId.replace(/\d+$/, '');
  const kept = Object.entries(marks).filter(([id]) => !id.startsWith(group));
  write({
    ...state,
    current: {
      ...state.current,
      answers: { ...answers, [questionId]: optionId },
      marks: Object.fromEntries(kept),
      feedback: kept.length === Object.keys(marks).length ? (state.current.feedback ?? []) : [],
    },
  });
};

/** Closes the test in use; one that waits takes its place, so the Tutor stays off. */
const close = (
  { current, waiting, weeks }: WeeklyTestState,
  score: number | null,
  result: WeeklyTestResult | null,
): void => {
  const { week, attemptNumber } = current!.attempt;
  write({
    current: waiting[0] ?? null,
    waiting: waiting.slice(1),
    weeks: {
      ...weeks,
      [week]: {
        tries: [...(weeks[week]?.tries ?? []), { attemptNumber, score }],
        last: current!.attempt,
        result,
        revisited: false,
        feedback: result ? (current!.feedback ?? []) : [],
      },
    },
  });
};

/** Closes a test that is marked. Returns an error message when a pass could not be saved. */
const submitWeeklyTest = (): string | null => {
  const state = readWeeklyTests();
  const { current } = state;
  if (!current || WEEKLY_TEST_PART_ORDER.some((part) => weeklyTestLeft(current, part).length))
    return null;
  const { week, attemptNumber } = current.attempt;
  const result = gradeWeeklyTestAttempt(current.attempt, current.answers, current.marks);
  close(state, result.score, result);
  // A practice run after a pass never lowers the score already earned.
  if (!result.passed || (loadWeeklyTestPasses()[week]?.score ?? 0) > result.score) return null;
  return saveWeeklyTestPass({
    week,
    score: result.score,
    attemptNumber,
    passedAt: new Date().toISOString(),
  });
};

export interface WeeklyTestMarkingState {
  readonly busy: boolean;
  readonly error: string | null;
  /** The week the error belongs to. */
  readonly week?: number;
}
let marking: WeeklyTestMarkingState = { busy: false, error: null };
const setMarking = (next: WeeklyTestMarkingState): void => {
  marking = next;
  for (const listener of listeners) listener();
};
/** Kept outside the page, so leaving it while the Scorer works changes nothing. */
export const useWeeklyTestMarking = (): WeeklyTestMarkingState =>
  useSyncExternalStore(
    subscribe,
    () => marking,
    () => marking,
  );

/** The same answers keep their request ID, so trying again never pays for the same mark twice. */
let requestIds: Readonly<Record<string, string>> = {};

/**
 * Hands in a test with written parts: the Scorer marks part 2, then part 3, and the test closes
 * with one score. When a mark cannot be fetched, the test stays open with every answer.
 */
export const markWeeklyTest = async (
  api: ScorerTestApi = window.learnToVibeCode,
): Promise<void> => {
  const test = readWeeklyTests().current;
  if (!test?.attempt.set || marking.busy) return;
  const { attempt, answers } = test;
  const set = test.attempt.set;
  if (WEEKLY_TEST_PART_ORDER.some((part) => weeklyTestLeft(test, part).length)) return;
  setMarking({ busy: true, error: null, week: attempt.week });
  let error: string | null = null;
  try {
    for (const part of ['write', 'solve'] as const) {
      const ids = weeklyTestQuestions(attempt.week, set, part).map(({ id }) => id);
      if (ids.every((id) => readWeeklyTests().current?.marks?.[id] !== undefined)) continue;
      const work = weeklyTestMarking(attempt.week, set, part, answers);
      const key = `${attempt.id}|${work.submission}`;
      const requestId = requestIds[key] ?? crypto.randomUUID();
      requestIds = { ...requestIds, [key]: requestId };
      const request = validateIpcRequest('scorer:submit', {
        schemaVersion: IPC_SCHEMA_VERSION,
        payload: {
          requestId,
          lessonId: work.rubric.id,
          ...work,
          evidence: { hintCount: 0, timeSpentSeconds: 0, toolChecks: [] },
        },
      });
      const { payload } = validateIpcResponse(
        'scorer:submit',
        request,
        await api.submitForScore(request),
      );
      if (payload.status !== 'scored') {
        error = scorerPendingMessage(payload.reason);
        break;
      }
      const state = readWeeklyTests();
      // Ended, or changed, while the Scorer was working: these marks no longer belong to it.
      if (
        state.current?.attempt.id !== attempt.id ||
        ids.some((id) => state.current!.answers[id] !== answers[id])
      )
        return;
      const { dimensions, gaps, nextAction } = payload.score;
      write({
        ...state,
        current: {
          ...state.current,
          marks: {
            ...state.current.marks,
            ...Object.fromEntries(dimensions.map(({ dimensionId, score }) => [dimensionId, score])),
          },
          feedback: [...(state.current.feedback ?? []), ...gaps, nextAction],
        },
      });
    }
    error ??= readWeeklyTests().current?.attempt.id === attempt.id ? submitWeeklyTest() : null;
  } catch (caught) {
    error = scorerErrorMessage(caught);
  } finally {
    setMarking({ busy: false, error, week: attempt.week });
  }
};

/** Stops the test without a score; the next attempt asks its questions another way. */
export const endWeeklyTest = (): void => {
  const state = readWeeklyTests();
  if (state.current) close(state, null, null);
  setMarking({ ...marking, error: null });
};

/** Opening a lesson that a failed test pointed at opens the retake. */
export const noteLessonOpened = (lessonId: string): void => {
  const state = readWeeklyTests();
  const weeks = Object.entries(state.weeks).filter(
    ([, log]) =>
      !log.revisited &&
      log.result?.passed === false &&
      log.result.missedLessonIds.includes(lessonId),
  );
  if (weeks.length === 0) return;
  write({
    ...state,
    weeks: {
      ...state.weeks,
      ...Object.fromEntries(weeks.map(([week, log]) => [week, { ...log, revisited: true }])),
    },
  });
};
