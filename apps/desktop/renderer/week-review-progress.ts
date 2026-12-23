import { useSyncExternalStore } from 'react';
import { WEEK_REVIEWS } from './week-reviews.js';

/** What the learner did in one week's review, by the position of the question or check. */
export interface WeekReviewProgress {
  readonly answers: Readonly<Record<string, string>>;
  readonly shown: Readonly<Record<string, boolean>>;
  /** The learner's own mark once the answer is shown: right or missed. */
  readonly marks: Readonly<Record<string, boolean>>;
  readonly checks: Readonly<Record<string, boolean>>;
}

type Saved = Readonly<Record<string, WeekReviewProgress>>;

const storageKey = 'learn-to-vibe-code:week-reviews:v1';
const EMPTY: WeekReviewProgress = { answers: {}, shown: {}, marks: {}, checks: {} };
const NONE: Saved = {};

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

const only = <T>(value: unknown, type: 'string' | 'boolean'): Record<string, T> =>
  Object.fromEntries(
    Object.entries(isRecord(value) ? value : {}).filter(([, item]) => typeof item === type),
  ) as Record<string, T>;

/** Reads saved text; anything damaged is left out, never thrown. */
const parse = (raw: string | null): Saved => {
  try {
    const saved: unknown = JSON.parse(raw ?? '{}');
    return Object.fromEntries(
      Object.entries(isRecord(saved) ? saved : {}).flatMap(([week, item]) =>
        isRecord(item)
          ? [
              [
                week,
                {
                  answers: only<string>(item.answers, 'string'),
                  shown: only<boolean>(item.shown, 'boolean'),
                  marks: only<boolean>(item.marks, 'boolean'),
                  checks: only<boolean>(item.checks, 'boolean'),
                },
              ],
            ]
          : [],
      ),
    );
  } catch {
    return NONE;
  }
};

const listeners = new Set<() => void>();
/** Holds the work when this PC refuses to save it, so the open review still works. */
let unsaved: Saved | null = null;
let cache: { raw: string | null; saved: Saved } = { raw: null, saved: NONE };

const read = (): Saved => {
  if (unsaved) return unsaved;
  let raw: string | null;
  try {
    raw = typeof window === 'undefined' ? null : window.localStorage.getItem(storageKey);
  } catch {
    return cache.saved;
  }
  if (raw !== cache.raw) cache = { raw, saved: parse(raw) };
  return cache.saved;
};

const subscribe = (listener: () => void): (() => void) => {
  listeners.add(listener);
  return () => listeners.delete(listener);
};

export const useWeekReviews = (): Saved => useSyncExternalStore(subscribe, read, () => NONE);

/** True while the last change could not be saved on this PC. */
export const weekReviewUnsaved = (): boolean => unsaved !== null;

export const weekReviewProgress = (saved: Saved, week: number): WeekReviewProgress =>
  saved[week] ?? EMPTY;

export const setWeekReview = <K extends keyof WeekReviewProgress>(
  week: number,
  part: K,
  index: number,
  value: WeekReviewProgress[K][string],
): void => {
  const saved = read();
  const progress = weekReviewProgress(saved, week);
  const next = { ...saved, [week]: { ...progress, [part]: { ...progress[part], [index]: value } } };
  try {
    window.localStorage.setItem(storageKey, JSON.stringify(next));
    unsaved = null;
  } catch {
    unsaved = next;
  }
  for (const listener of listeners) listener();
};

/** The numbers (from 1) of what is still open in the quiz and the self-check. */
export const weekReviewLeft = (
  week: number,
  { marks, checks }: WeekReviewProgress,
): { readonly quiz: readonly number[]; readonly checks: readonly number[] } => {
  const review = WEEK_REVIEWS[week];
  const open = (items: readonly unknown[], done: Readonly<Record<string, boolean>>) =>
    items.flatMap((_, index) => (index in done ? [] : [index + 1]));
  return { quiz: open(review?.quiz ?? [], marks), checks: open(review?.checks ?? [], checks) };
};

export const weekReviewStatus = (
  week: number,
  progress: WeekReviewProgress,
): 'new' | 'started' | 'done' => {
  const left = weekReviewLeft(week, progress);
  if (left.quiz.length + left.checks.length === 0) return 'done';
  return Object.values(progress).some((part) => Object.keys(part).length > 0) ? 'started' : 'new';
};
