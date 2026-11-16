import { z } from 'zod';
import { SlugSchema } from './common.js';
import { LessonTabIdSchema } from './lesson-content.js';

export const LessonQuizAnswerStateSchema = z
  .object({
    questionId: SlugSchema,
    answer: z.string().max(20_000),
    modelAnswerRevealed: z.boolean(),
    selfAssessment: z.enum(['got_it', 'not_yet']).nullable(),
  })
  .strict()
  .superRefine((answer, context) => {
    if (answer.selfAssessment !== null && !answer.modelAnswerRevealed) {
      context.addIssue({
        code: 'custom',
        message: 'A quiz answer can only be self-assessed after revealing its model answer.',
        path: ['selfAssessment'],
      });
    }
  });

export const LessonPlayerStateSchema = z
  .object({
    activeLessonId: SlugSchema,
    activeTab: LessonTabIdSchema,
    activeSectionId: SlugSchema.nullable(),
    completedSectionIds: z.array(SlugSchema).max(500),
    practiceDraft: z.string().max(100_000).optional(),
    notes: z.string().max(50_000).optional(),
    doneWhenCompletedIds: z.array(SlugSchema).max(4).optional(),
    quizAnswers: z.array(LessonQuizAnswerStateSchema).max(30).optional(),
  })
  .strict()
  .superRefine((state, context) => {
    if (new Set(state.completedSectionIds).size !== state.completedSectionIds.length) {
      context.addIssue({
        code: 'custom',
        message: 'Completed lesson section IDs must be unique.',
        path: ['completedSectionIds'],
      });
    }

    for (const [field, ids] of [
      ['doneWhenCompletedIds', state.doneWhenCompletedIds],
      ['quizAnswers', state.quizAnswers?.map((answer) => answer.questionId)],
    ] as const) {
      if (!ids || new Set(ids).size === ids.length) continue;
      context.addIssue({
        code: 'custom',
        message: `${field} IDs must be unique.`,
        path: [field],
      });
    }
  });

export type LessonQuizAnswerState = z.infer<typeof LessonQuizAnswerStateSchema>;
export type LessonPlayerState = z.infer<typeof LessonPlayerStateSchema>;
