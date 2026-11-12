import { z } from 'zod';
import { SlugSchema } from './common.js';

export const PrivateRubricAnchorExampleSchema = z
  .object({
    quality: z.enum(['poor', 'average', 'excellent']),
    submission: z.string().min(1).max(20_000),
    expectedScore: z.number().int().min(0).max(100),
  })
  .strict();

export const PrivateRubricDataSchema = z
  .object({
    rubricId: SlugSchema,
    scoringPrompt: z.string().trim().min(1).max(20_000),
    anchorExamples: z.array(PrivateRubricAnchorExampleSchema).length(3),
  })
  .strict();
