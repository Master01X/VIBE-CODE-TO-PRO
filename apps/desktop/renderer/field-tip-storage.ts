const FIELD_TIPS_STORAGE_KEY = 'learn-to-vibe-code:field-tips:v1';

export interface TipSubmission {
  id: string;
  title: string;
  tip: string;
  example: string;
}

export interface FieldTipProgress {
  completedIds: string[];
  submissions: TipSubmission[];
}

export const emptyFieldTipProgress = (): FieldTipProgress => ({
  completedIds: [],
  submissions: [],
});

export const readFieldTipProgress = (): {
  progress: FieldTipProgress;
  error: string | null;
} => {
  if (typeof window === 'undefined') return { progress: emptyFieldTipProgress(), error: null };
  try {
    const raw = window.localStorage.getItem(FIELD_TIPS_STORAGE_KEY);
    if (!raw) return { progress: emptyFieldTipProgress(), error: null };
    const value: unknown = JSON.parse(raw);
    if (
      typeof value !== 'object' ||
      value === null ||
      !('completedIds' in value) ||
      !Array.isArray(value.completedIds) ||
      !value.completedIds.every((id) => typeof id === 'string') ||
      !('submissions' in value) ||
      !Array.isArray(value.submissions) ||
      !value.submissions.every(
        (submission) =>
          typeof submission === 'object' &&
          submission !== null &&
          'id' in submission &&
          typeof submission.id === 'string' &&
          'title' in submission &&
          typeof submission.title === 'string' &&
          'tip' in submission &&
          typeof submission.tip === 'string' &&
          'example' in submission &&
          typeof submission.example === 'string',
      )
    ) {
      return { progress: emptyFieldTipProgress(), error: 'Saved field-tip data is invalid.' };
    }
    return {
      progress: value as FieldTipProgress,
      error: null,
    };
  } catch {
    return {
      progress: emptyFieldTipProgress(),
      error: 'Saved field-tip data could not be read.',
    };
  }
};

export const clearFieldTipProgress = (): void => {
  window.localStorage.removeItem(FIELD_TIPS_STORAGE_KEY);
};

export const writeFieldTipProgress = (progress: FieldTipProgress): string | null => {
  try {
    window.localStorage.setItem(FIELD_TIPS_STORAGE_KEY, JSON.stringify(progress));
    return null;
  } catch {
    return 'Field-tip progress could not be saved on this device.';
  }
};
