import {
  MarkdownLessonContentSchema,
  buildLessonRubric,
  computeScore,
  type MarkdownLessonContent,
  type Score,
} from '@learn-to-vibe-code/shared';

export const TEST_LESSON: MarkdownLessonContent = MarkdownLessonContentSchema.parse({
  id: 'week-1-day-1',
  week: 1,
  day: 1,
  title: 'Build a safe file path',
  estimatedMinutes: 60,
  learningObjectives: ['Use path.join', 'Handle Windows paths'],
  sections: [
    {
      id: 'big-idea',
      kind: 'lesson',
      title: 'The big idea',
      markdown: 'Join path segments instead of gluing strings together.',
    },
    {
      id: 'practice',
      kind: 'practice',
      title: 'Practice',
      markdown: 'Build a path with path.join and test it.',
    },
  ],
});

export const TEST_SUBMISSION =
  'I used path.join to build the file path, then added a test for Windows separators. Next I will add a failing-input test.';

export const createTestScore = (value = 80): Score =>
  computeScore(
    {
      dimensions: buildLessonRubric(TEST_LESSON).dimensions.map((dimension) => ({
        dimensionId: dimension.id,
        score: value,
        evidence: 'path.join',
      })),
      strengths: ['Uses path.join correctly.'],
      gaps: ['Add a failing-input test.'],
      nextAction: 'Add one failing-input test.',
    },
    buildLessonRubric(TEST_LESSON),
    TEST_SUBMISSION,
  );
