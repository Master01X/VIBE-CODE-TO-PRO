/** Orientation checklist progress, kept on this PC next to the other local learner data. */

export const ORIENTATION_ITEM_IDS = ['install-tools', 'accounts', 'project', 'baseline'] as const;
export type OrientationItemId = (typeof ORIENTATION_ITEM_IDS)[number];

export interface OrientationProgress {
  done: OrientationItemId[];
  projectIdea: string;
  baselinePrompt: string;
  baselineNotes: string;
}

export const ORIENTATION_STORAGE_KEY = 'learn-to-vibe-code:orientation:v1';
const MAX_TEXT_LENGTH = 20_000;

export const emptyOrientationProgress: OrientationProgress = {
  done: [],
  projectIdea: '',
  baselinePrompt: '',
  baselineNotes: '',
};

const isItemId = (value: unknown): value is OrientationItemId =>
  ORIENTATION_ITEM_IDS.some((id) => id === value);

const text = (value: unknown): string =>
  typeof value === 'string' ? value.slice(0, MAX_TEXT_LENGTH) : '';

export const parseOrientationProgress = (raw: string | null): OrientationProgress => {
  if (raw === null) return emptyOrientationProgress;
  try {
    const parsed: unknown = JSON.parse(raw);
    if (typeof parsed !== 'object' || parsed === null) return emptyOrientationProgress;
    const record = parsed as Record<string, unknown>;
    const done = Array.isArray(record.done) ? record.done.filter(isItemId) : [];
    return {
      done: [...new Set(done)],
      projectIdea: text(record.projectIdea),
      baselinePrompt: text(record.baselinePrompt),
      baselineNotes: text(record.baselineNotes),
    };
  } catch {
    return emptyOrientationProgress;
  }
};

export const loadOrientationProgress = (
  storage: Pick<Storage, 'getItem'> | null = typeof window === 'undefined'
    ? null
    : window.localStorage,
): OrientationProgress => {
  try {
    return parseOrientationProgress(storage?.getItem(ORIENTATION_STORAGE_KEY) ?? null);
  } catch {
    return emptyOrientationProgress;
  }
};

/** Returns false when the browser storage refused the write. */
export const saveOrientationProgress = (
  progress: OrientationProgress,
  storage: Pick<Storage, 'setItem'> | null = typeof window === 'undefined'
    ? null
    : window.localStorage,
): boolean => {
  try {
    storage?.setItem(ORIENTATION_STORAGE_KEY, JSON.stringify(progress));
    return true;
  } catch {
    return false;
  }
};
