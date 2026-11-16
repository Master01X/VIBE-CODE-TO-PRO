import { z } from 'zod';
import { RequestIdSchema, SlugSchema } from './common.js';
import { MAX_SCORER_SUBMISSION_CHARS, ScorerEvidenceSchema } from './ipc.js';
import { LessonTabIdSchema } from './lesson-content.js';
import { PublicRubricSchema } from './lesson.js';

const IsoTimestampSchema = z.iso.datetime();

export const LessonSubmissionSchema = z
  .object({
    id: RequestIdSchema,
    lessonId: SlugSchema,
    content: z.string().min(1).max(MAX_SCORER_SUBMISSION_CHARS),
    submittedAt: IsoTimestampSchema,
  })
  .strict();

export const SubmissionEvidencePacketSchema = z
  .object({
    submission: LessonSubmissionSchema,
    rubric: PublicRubricSchema,
    evidence: ScorerEvidenceSchema,
  })
  .strict();

export const LessonProgressSchema = z
  .object({
    lessonId: SlugSchema,
    activeTab: LessonTabIdSchema,
    activeStepId: SlugSchema.nullable(),
    completedStepIds: z.array(SlugSchema).max(100),
    updatedAt: IsoTimestampSchema,
  })
  .strict()
  .superRefine((progress, context) => {
    if (new Set(progress.completedStepIds).size !== progress.completedStepIds.length) {
      context.addIssue({
        code: 'custom',
        message: 'Completed step IDs must be unique.',
        path: ['completedStepIds'],
      });
    }
  });

const ProgressEventBaseSchema = z.object({
  eventId: RequestIdSchema,
  lessonId: SlugSchema,
  occurredAt: IsoTimestampSchema,
});

export const LessonProgressEventSchema = z.discriminatedUnion('type', [
  ProgressEventBaseSchema.extend({
    type: z.literal('lesson_started'),
  }).strict(),
  ProgressEventBaseSchema.extend({
    type: z.literal('step_completed'),
    stepId: SlugSchema,
  }).strict(),
  ProgressEventBaseSchema.extend({
    type: z.literal('quiz_completed'),
    quizId: SlugSchema,
  }).strict(),
  ProgressEventBaseSchema.extend({
    type: z.literal('lesson_completed'),
  }).strict(),
]);

export const XpAwardEventSchema = z
  .object({
    eventId: RequestIdSchema,
    sourceEventId: RequestIdSchema,
    points: z.number().int().positive(),
    awardedAt: IsoTimestampSchema,
  })
  .strict();

export type LessonSubmission = z.infer<typeof LessonSubmissionSchema>;
export type SubmissionEvidencePacket = z.infer<typeof SubmissionEvidencePacketSchema>;
export type LessonProgress = z.infer<typeof LessonProgressSchema>;
export type LessonProgressEvent = z.infer<typeof LessonProgressEventSchema>;
export type XpAwardEvent = z.infer<typeof XpAwardEventSchema>;
