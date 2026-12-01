import { z } from 'zod';
import { SlugSchema } from './common.js';
import { PASS_MARK, PublicRubricSchema, type PublicRubric } from './lesson.js';

export const MAX_EVIDENCE_LENGTH = 1_000;
export const MAX_FEEDBACK_LENGTH = 240;
export const NO_STRENGTH_REQUIRED_AT_OR_BELOW = 30;
export const NO_GAP_REQUIRED_AT_OR_ABOVE = 90;

const SHORTENED_FEEDBACK_SUFFIX = '…';

const FeedbackTextSchema = z.string().trim().min(1).max(MAX_FEEDBACK_LENGTH);
const ScoreValueSchema = z.number().int().min(0).max(100);

/**
 * Cuts text to `limit` code points, ending at the last whitespace in range so words stay whole.
 * Falls back to a hard cut when the text has no whitespace in range. Code points are sliced, so
 * a multibyte character (including an emoji's surrogate pair) is never split.
 */
const cutAtWordBoundary = (text: string, limit: number): string => {
  const codePoints = Array.from(text);
  if (codePoints.length <= limit) return text;
  const visible = codePoints.slice(0, limit);
  for (let index = visible.length - 1; index > 0; index -= 1) {
    if (/\s/u.test(visible[index] ?? '')) return visible.slice(0, index).join('');
  }
  return visible.join('');
};

/**
 * Shortens over-long evidence to `MAX_EVIDENCE_LENGTH` (T-06 section 5). Nothing is added, so
 * the result stays an exact excerpt of the learner submission.
 */
export const shortenEvidenceToLimit = (text: string, limit: number = MAX_EVIDENCE_LENGTH): string =>
  cutAtWordBoundary(text, limit);

/**
 * Shortens over-long feedback to `MAX_FEEDBACK_LENGTH` (T-06 section 5), ending at a word
 * boundary and marking the cut with an ellipsis, for a total of at most the limit.
 */
export const shortenFeedbackToLimit = (
  text: string,
  limit: number = MAX_FEEDBACK_LENGTH,
): string => {
  if (Array.from(text).length <= limit) return text;
  const body = cutAtWordBoundary(text, Math.max(0, limit - 1)).trimEnd();
  return `${body}${SHORTENED_FEEDBACK_SUFFIX}`;
};

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

const shortenFeedbackList = (value: unknown): unknown =>
  Array.isArray(value)
    ? value.map((entry) => (typeof entry === 'string' ? shortenFeedbackToLimit(entry) : entry))
    : value;

/**
 * Applies the local field shortening to one parsed model output, before schema validation in
 * `parseScoreModelOutput`. Length-only violations are therefore repaired locally and never
 * trigger the full-submission repair request.
 */
export const shortenScoreModelOutputFields = (output: unknown): unknown => {
  if (!isRecord(output)) return output;

  const shortened: Record<string, unknown> = { ...output };
  if ('dimensions' in output) {
    shortened.dimensions = Array.isArray(output.dimensions)
      ? output.dimensions.map((dimension) =>
          isRecord(dimension) && typeof dimension.evidence === 'string'
            ? { ...dimension, evidence: shortenEvidenceToLimit(dimension.evidence) }
            : dimension,
        )
      : output.dimensions;
  }
  if ('strengths' in output) shortened.strengths = shortenFeedbackList(output.strengths);
  if ('gaps' in output) shortened.gaps = shortenFeedbackList(output.gaps);
  return shortened;
};

export const normalizeEvidenceText = (text: string): string =>
  text
    .replace(/[“”„‟]/g, '"')
    .replace(/[‘’‚‛]/g, "'")
    .replace(/[‐‑‒–—―−]/g, '-')
    .replace(/\s+/gu, ' ')
    .trim()
    .replace(/^[\s"'`….]+|[\s"'`….]+$/gu, '')
    .toLowerCase();

export const isExactEvidenceExcerpt = (submission: string, evidence: string): boolean => {
  const normalizedEvidence = normalizeEvidenceText(evidence);
  return (
    normalizedEvidence.length > 0 && normalizeEvidenceText(submission).includes(normalizedEvidence)
  );
};

export const ScoreDimensionSchema = z
  .object({
    dimensionId: SlugSchema,
    score: ScoreValueSchema,
    evidence: z.string().trim().max(MAX_EVIDENCE_LENGTH),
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
      if (
        dimension.evidence.length > 0 &&
        !isExactEvidenceExcerpt(submission, dimension.evidence)
      ) {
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
