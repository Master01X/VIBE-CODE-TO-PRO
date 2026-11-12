import { z } from 'zod';
import { NonEmptyTextSchema, SlugSchema } from './common.js';

export const ToolKindSchema = z.enum([
  'structured-editor',
  'canvas',
  'terminal',
  'simulation',
  'prompt-runner',
  'custom',
]);

export const SubmissionFormatSchema = z.enum(['text', 'markdown', 'json', 'diagram', 'mixed']);

export const ToolConfigSchema = z
  .object({
    id: SlugSchema,
    title: NonEmptyTextSchema,
    kind: ToolKindSchema,
    submissionFormat: SubmissionFormatSchema,
  })
  .strict();

export const RubricDimensionSchema = z
  .object({
    id: SlugSchema,
    title: NonEmptyTextSchema,
    description: NonEmptyTextSchema,
    weight: z.number().int().min(1).max(100),
  })
  .strict();

export const PASS_MARK = 70;

export const RubricSchema = z
  .object({
    id: SlugSchema,
    passMark: z.literal(PASS_MARK),
    dimensions: z.array(RubricDimensionSchema).min(4).max(6),
  })
  .strict()
  .superRefine((rubric, context) => {
    const weights = rubric.dimensions.reduce((total, dimension) => total + dimension.weight, 0);
    if (weights !== 100) {
      context.addIssue({
        code: 'custom',
        message: 'Rubric dimension weights must total 100.',
        path: ['dimensions'],
      });
    }

    const ids = rubric.dimensions.map((dimension) => dimension.id);
    if (new Set(ids).size !== ids.length) {
      context.addIssue({
        code: 'custom',
        message: 'Rubric dimension IDs must be unique.',
        path: ['dimensions'],
      });
    }
  });

export const LessonSchema = z
  .object({
    id: SlugSchema,
    week: z.number().int().positive(),
    day: z.number().int().positive(),
    title: NonEmptyTextSchema,
    estimatedMinutes: z.number().int().positive(),
    learningObjectives: z.array(NonEmptyTextSchema).min(1).max(8),
    tool: ToolConfigSchema,
    rubric: RubricSchema,
  })
  .strict();

export type ToolKind = z.infer<typeof ToolKindSchema>;
export type SubmissionFormat = z.infer<typeof SubmissionFormatSchema>;
export type ToolConfig = z.infer<typeof ToolConfigSchema>;
export type RubricDimension = z.infer<typeof RubricDimensionSchema>;
export type Rubric = z.infer<typeof RubricSchema>;
export type Lesson = z.infer<typeof LessonSchema>;
