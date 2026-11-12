import { z } from 'zod';
import { NonEmptyTextSchema, SlugSchema } from './common.js';
import { PASS_MARK, type Rubric } from './lesson.js';

export const ScoreDimensionSchema = z
  .object({
    dimensionId: SlugSchema,
    score: z.number().int().min(0).max(100),
    feedback: NonEmptyTextSchema,
  })
  .strict();

export const ScoreSchema = z
  .object({
    overallScore: z.number().int().min(0).max(100),
    dimensions: z.array(ScoreDimensionSchema).min(4).max(6),
    strengths: z.tuple([NonEmptyTextSchema, NonEmptyTextSchema]),
    gaps: z.tuple([NonEmptyTextSchema, NonEmptyTextSchema, NonEmptyTextSchema]),
    nextAction: NonEmptyTextSchema,
    verdict: z.enum(['pass', 'revise']),
  })
  .strict()
  .superRefine((score, context) => {
    const dimensionIds = score.dimensions.map((dimension) => dimension.dimensionId);
    if (new Set(dimensionIds).size !== dimensionIds.length) {
      context.addIssue({
        code: 'custom',
        message: 'Score dimension IDs must be unique.',
        path: ['dimensions'],
      });
    }

    const shouldPass = score.overallScore >= PASS_MARK;
    if ((score.verdict === 'pass') !== shouldPass) {
      context.addIssue({
        code: 'custom',
        message: `Scores of ${PASS_MARK} or higher must pass; lower scores must be revised.`,
        path: ['verdict'],
      });
    }
  });

export const createScoreSchemaForRubric = (rubric: Rubric) =>
  ScoreSchema.superRefine((score, context) => {
    const expectedIds = rubric.dimensions.map((dimension) => dimension.id);
    const actualIds = score.dimensions.map((dimension) => dimension.dimensionId);
    if (
      expectedIds.length !== actualIds.length ||
      expectedIds.some((id) => !actualIds.includes(id))
    ) {
      context.addIssue({
        code: 'custom',
        message: 'Score dimensions must match the submitted rubric.',
        path: ['dimensions'],
      });
    }
  });

export type ScoreDimension = z.infer<typeof ScoreDimensionSchema>;
export type Score = z.infer<typeof ScoreSchema>;
