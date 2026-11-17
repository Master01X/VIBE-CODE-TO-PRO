import { z } from 'zod';
import { SlugSchema } from './common.js';
import { PASS_MARK, PublicRubricSchema, type PublicRubric } from './lesson.js';

export const MAX_EVIDENCE_LENGTH = 1_000;
export const NO_STRENGTH_REQUIRED_AT_OR_BELOW = 30;
export const NO_GAP_REQUIRED_AT_OR_ABOVE = 90;

const FeedbackTextSchema = z.string().trim().min(1).max(240);
const ScoreValueSchema = z.number().int().min(0).max(100);

const normalizeEvidenceText = (text: string): string =>
  text
    .replace(/[“”„‟]/g, '"')
    .replace(/[‘’‚‛]/g, "'")
    .replace(/\s+/gu, ' ')
    .trim();

export const ScoreDimensionSchema = z
  .object({
    dimensionId: SlugSchema,
    score: ScoreValueSchema,
    evidence: z.string().trim().min(1).max(MAX_EVIDENCE_LENGTH),
  })
  .strict();

export const ModelScoreOutputSchema = z
  .object({
    dimensions: z.array(ScoreDimensionSchema).min(4).max(6),
    strengths: z.array(FeedbackTextSchema).max(2),
    gaps: z.array(FeedbackTextSchema).max(3),
    nextAction: z.string().trim().min(1).max(280),
  })
  .strict()
  .superRefine((output, context) => {
    const dimensionIds = output.dimensions.map((dimension) => dimension.dimensionId);
    if (new Set(dimensionIds).size !== dimensionIds.length) {
      context.addIssue({
        code: 'custom',
        message: 'Score dimension IDs must be unique.',
        path: ['dimensions'],
      });
    }
  });

export const ScoreSchema = z
  .object({
    overallScore: ScoreValueSchema,
    dimensions: z.array(ScoreDimensionSchema).min(4).max(6),
    strengths: z.array(FeedbackTextSchema).max(2),
    gaps: z.array(FeedbackTextSchema).max(3),
    nextAction: z.string().trim().min(1).max(280),
    verdict: z.enum(['pass', 'revise']),
  })
  .strict()
  .superRefine((score, context) => {
    const shouldPass = score.overallScore >= PASS_MARK;
    if ((score.verdict === 'pass') !== shouldPass) {
      context.addIssue({
        code: 'custom',
        message: `Scores of ${PASS_MARK} or higher must pass; lower scores must be revised.`,
        path: ['verdict'],
      });
    }
  });

const calculateWeightedScore = (
  dimensions: readonly z.infer<typeof ScoreDimensionSchema>[],
  rubric: PublicRubric,
): number => {
  const scores = new Map(dimensions.map((dimension) => [dimension.dimensionId, dimension.score]));
  const weightedTotal = rubric.dimensions.reduce(
    (total, dimension) => total + (scores.get(dimension.id) ?? 0) * dimension.weight,
    0,
  );
  return Math.round(weightedTotal / 100);
};

export const createModelScoreOutputSchemaForRubric = (
  rubricInput: PublicRubric,
  submission: string,
) => {
  const rubric = PublicRubricSchema.parse(rubricInput);

  return ModelScoreOutputSchema.superRefine((output, context) => {
    const normalizedSubmission = normalizeEvidenceText(submission);
    const expectedIds = rubric.dimensions.map((dimension) => dimension.id);
    const actualIds = output.dimensions.map((dimension) => dimension.dimensionId);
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

    output.dimensions.forEach((dimension, index) => {
      if (!normalizedSubmission.includes(normalizeEvidenceText(dimension.evidence))) {
        context.addIssue({
          code: 'custom',
          message: 'Evidence must be an exact excerpt from the learner submission.',
          path: ['dimensions', index, 'evidence'],
        });
      }
    });

    const weightedScore = calculateWeightedScore(output.dimensions, rubric);
    const minStrengths = weightedScore <= NO_STRENGTH_REQUIRED_AT_OR_BELOW ? 0 : 1;
    const minGaps = weightedScore >= NO_GAP_REQUIRED_AT_OR_ABOVE ? 0 : 1;
    if (output.strengths.length < minStrengths) {
      context.addIssue({
        code: 'custom',
        message: 'Scores above the low-score threshold require at least one strength.',
        path: ['strengths'],
      });
    }
    if (output.gaps.length < minGaps) {
      context.addIssue({
        code: 'custom',
        message: 'Scores below the high-score threshold require at least one gap.',
        path: ['gaps'],
      });
    }
  });
};

export const createScoreSchemaForRubric = (rubricInput: PublicRubric) => {
  const rubric = PublicRubricSchema.parse(rubricInput);

  return ScoreSchema.superRefine((score, context) => {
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

    const expectedScore = calculateWeightedScore(score.dimensions, rubric);
    if (score.overallScore !== expectedScore) {
      context.addIssue({
        code: 'custom',
        message: 'Overall score must equal the weighted dimension score.',
        path: ['overallScore'],
      });
    }

    const minStrengths = expectedScore <= NO_STRENGTH_REQUIRED_AT_OR_BELOW ? 0 : 1;
    const minGaps = expectedScore >= NO_GAP_REQUIRED_AT_OR_ABOVE ? 0 : 1;
    if (score.strengths.length < minStrengths) {
      context.addIssue({
        code: 'custom',
        message: 'Scores above the low-score threshold require at least one strength.',
        path: ['strengths'],
      });
    }
    if (score.gaps.length < minGaps) {
      context.addIssue({
        code: 'custom',
        message: 'Scores below the high-score threshold require at least one gap.',
        path: ['gaps'],
      });
    }
  });
};

export const computeScore = (
  modelOutput: unknown,
  rubricInput: unknown,
  submission: string,
): Score => {
  const rubric = PublicRubricSchema.parse(rubricInput);
  const output = createModelScoreOutputSchemaForRubric(rubric, submission).parse(modelOutput);
  const overallScore = calculateWeightedScore(output.dimensions, rubric);

  return createScoreSchemaForRubric(rubric).parse({
    ...output,
    overallScore,
    verdict: overallScore >= PASS_MARK ? 'pass' : 'revise',
  });
};

export type ScoreDimension = z.infer<typeof ScoreDimensionSchema>;
export type ModelScoreOutput = z.infer<typeof ModelScoreOutputSchema>;
export type Score = z.infer<typeof ScoreSchema>;
