export interface WeeklyTestPassRecord {
  readonly week: number;
  readonly score: number;
  readonly attemptNumber: number;
  readonly passedAt: string;
}

const storageKey = 'learn-to-vibe-code:weekly-tests:v1';

export const loadWeeklyTestPasses = (
  storage?: Pick<Storage, 'getItem'> | null,
): Record<number, WeeklyTestPassRecord> => {
  let source = storage;
  if (source === undefined) {
    try {
      source = typeof window === 'undefined' ? null : window.localStorage;
    } catch {
      return {};
    }
  }
  if (source === null) return {};
  try {
    const parsed: unknown = JSON.parse(source.getItem(storageKey) ?? '{}');
    return typeof parsed === 'object' && parsed !== null
      ? (parsed as Record<number, WeeklyTestPassRecord>)
      : {};
  } catch {
    return {};
  }
};

export const saveWeeklyTestPass = (
  record: WeeklyTestPassRecord,
  storage?: Pick<Storage, 'getItem' | 'setItem'> | null,
): string | null => {
  let destination = storage;
  if (destination === undefined) {
    try {
      destination = typeof window === 'undefined' ? null : window.localStorage;
    } catch {
      return 'The weekly test result could not be saved.';
    }
  }
  if (destination === null) return null;
  try {
    const passes = loadWeeklyTestPasses(destination as unknown as Pick<Storage, 'getItem'>);
    destination.setItem(storageKey, JSON.stringify({ ...passes, [record.week]: record }));
    return null;
  } catch {
    return 'The weekly test result could not be saved.';
  }
};
