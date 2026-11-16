import { describe, expect, it } from 'vitest';
import { LessonPlayerStateSchema } from './lesson-state.js';

const state = {
  activeLessonId: 'week-1-day-1',
  activeTab: 'lesson',
  activeSectionId: 'section-1',
  completedSectionIds: ['section-1'],
};

describe('LessonPlayerStateSchema', () => {
  it('accepts bounded local lesson state', () => {
    expect(
      LessonPlayerStateSchema.parse({
        ...state,
        practiceDraft: 'A local draft',
        notes: 'A local note',
        doneWhenCompletedIds: ['done-when-1'],
        quizAnswers: [
          {
            questionId: 'quiz-1',
            answer: 'My answer',
            modelAnswerRevealed: true,
            selfAssessment: 'got_it',
          },
        ],
      }),
    ).toEqual({
      ...state,
      practiceDraft: 'A local draft',
      notes: 'A local note',
      doneWhenCompletedIds: ['done-when-1'],
      quizAnswers: [
        {
          questionId: 'quiz-1',
          answer: 'My answer',
          modelAnswerRevealed: true,
          selfAssessment: 'got_it',
        },
      ],
    });
  });

  it('rejects duplicate IDs and self-assessment before answer reveal', () => {
    expect(
      LessonPlayerStateSchema.safeParse({
        ...state,
        completedSectionIds: ['section-1', 'section-1'],
      }).success,
    ).toBe(false);
    expect(
      LessonPlayerStateSchema.safeParse({
        ...state,
        quizAnswers: [
          {
            questionId: 'quiz-1',
            answer: 'Answer',
            modelAnswerRevealed: false,
            selfAssessment: 'not_yet',
          },
        ],
      }).success,
    ).toBe(false);
    expect(
      LessonPlayerStateSchema.safeParse({
        ...state,
        doneWhenCompletedIds: ['done-when-1', 'done-when-1'],
      }).success,
    ).toBe(false);
  });

  it('rejects unknown fields and oversized drafts', () => {
    expect(LessonPlayerStateSchema.safeParse({ ...state, unexpected: true }).success).toBe(false);
    expect(
      LessonPlayerStateSchema.safeParse({
        ...state,
        practiceDraft: 'x'.repeat(100_001),
      }).success,
    ).toBe(false);
  });
});
