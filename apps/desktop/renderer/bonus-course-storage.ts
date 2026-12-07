export const BONUS_COURSE_STORAGE_KEY = 'learn-to-vibe-code:bonus-html-css:v1';

export interface BonusCourseProgress {
  completedLessonIds: string[];
}

export const emptyBonusCourseProgress = (): BonusCourseProgress => ({
  completedLessonIds: [],
});

export const readBonusCourseProgress = (): {
  progress: BonusCourseProgress;
  error: string | null;
} => {
  if (typeof window === 'undefined') {
    return { progress: emptyBonusCourseProgress(), error: null };
  }
  try {
    const raw = window.localStorage.getItem(BONUS_COURSE_STORAGE_KEY);
    if (!raw) return { progress: emptyBonusCourseProgress(), error: null };
    const value: unknown = JSON.parse(raw);
    if (
      typeof value !== 'object' ||
      value === null ||
      !('completedLessonIds' in value) ||
      !Array.isArray(value.completedLessonIds) ||
      !value.completedLessonIds.every((id) => typeof id === 'string')
    ) {
      return { progress: emptyBonusCourseProgress(), error: 'Saved course progress is invalid.' };
    }
    return { progress: { completedLessonIds: value.completedLessonIds }, error: null };
  } catch {
    return {
      progress: emptyBonusCourseProgress(),
      error: 'Saved course progress could not be read.',
    };
  }
};

export const writeBonusCourseProgress = (progress: BonusCourseProgress): string | null => {
  try {
    window.localStorage.setItem(BONUS_COURSE_STORAGE_KEY, JSON.stringify(progress));
    return null;
  } catch {
    return 'Course progress could not be saved on this device.';
  }
};
