export const MAX_STREAK_POINTS = 100;
export const ACHIEVEMENT_CODES = {
  FIRST_SUBMISSION: 'first-submission',
  FIRST_PASS: 'first-pass',
  THREE_PASSES: 'three-passes',
  PERFECT_SCORE: 'perfect-score',
  SPEC_PACK_COMPLETE: 'spec-pack-complete',
  LESSON_MASTER: 'lesson-master',
  WEEK_COMPLETE: 'week-complete',
} as const;

export type AchievementCode = (typeof ACHIEVEMENT_CODES)[keyof typeof ACHIEVEMENT_CODES];

export const achievementDescriptions: Record<AchievementCode, string> = {
  [ACHIEVEMENT_CODES.FIRST_SUBMISSION]: 'Submit your first practice for scoring',
  [ACHIEVEMENT_CODES.FIRST_PASS]: 'Pass your first lesson (70% or higher)',
  [ACHIEVEMENT_CODES.THREE_PASSES]: 'Pass 3 lessons in a row',
  [ACHIEVEMENT_CODES.PERFECT_SCORE]: 'Achieve a perfect score of 100 on a lesson',
  [ACHIEVEMENT_CODES.SPEC_PACK_COMPLETE]: 'Complete all 8 spec pack artifacts',
  [ACHIEVEMENT_CODES.LESSON_MASTER]: 'Complete all lessons in a week',
  [ACHIEVEMENT_CODES.WEEK_COMPLETE]: 'Complete all lessons in a phase week',
};

export const AchievementAwarder = {
  awardFirstSubmission(): Promise<never> {
    throw new Error('DB not initialized');
  },

  awardFirstPass(): Promise<never> {
    throw new Error('DB not initialized');
  },

  awardThreePasses(): void {
    throw new Error('DB not initialized');
  },

  awardPerfectScore(): void {
    throw new Error('DB not initialized');
  },

  awardSpecPackComplete(): void {
    throw new Error('DB not initialized');
  },

  awardLessonMaster(): void {
    throw new Error('DB not initialized');
  },

  awardWeekComplete(): void {
    throw new Error('DB not initialized');
  },
};
