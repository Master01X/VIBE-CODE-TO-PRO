import { z } from 'zod';

export const NonEmptyTextSchema = z.string().trim().min(1).max(2_000);

export const SlugSchema = z
  .string()
  .min(1)
  .max(100)
  .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/);

export const RequestIdSchema = z.string().min(1).max(128);

export const AiRoleSchema = z.enum(['tutor', 'scorer']);

export const TutorModeSchema = z.enum([
  'coach',
  'interviewee',
  'interviewer',
  'builder-under-test',
  'critic',
  'summarizer',
  'careless-assistant',
  'bug-reporter',
  'literal-model',
  'explain-back',
  'explain-back-review',
  'client-interview',
  'client-interview-review',
  'final-interview',
]);

export const SafeAiErrorCodeSchema = z.enum([
  'missing_key',
  'invalid_key',
  'rate_limited',
  'offline',
  'usage_limit_reached',
  'provider_error',
]);

export const SAFE_AI_ERROR_MESSAGES = {
  missing_key: 'Add an API key in Settings to use this feature.',
  invalid_key: 'The saved API key was rejected. Check it in Settings.',
  rate_limited: 'The AI provider is busy. Wait a moment and try again.',
  offline: 'No internet connection is available. Try again when online.',
  usage_limit_reached: 'The daily AI usage limit has been reached.',
  provider_error: 'The AI provider could not complete the request. Try again later.',
} as const satisfies Record<z.infer<typeof SafeAiErrorCodeSchema>, string>;

/**
 * Scorer-only learner messages (T-06).
 *
 * These are deliberately not `SafeAiErrorCode` values: the Scorer maps these two failures
 * itself, so the Tutor safe-error contract and the Tutor error handling stay unchanged.
 */
export const SCORER_TIMEOUT_MESSAGE =
  'Scoring took longer than 2 minutes and was stopped. Your answer was not shortened. Please try again in a moment.';

export const SCORER_DAILY_LIMIT_TOO_SMALL_MESSAGE =
  'This answer is larger than the Scorer daily token limit, so it cannot be scored. Raise the Scorer daily token limit in Settings.';

export const SCORER_INVALID_OUTPUT_MESSAGE =
  'The scoring model sent back an answer Vibely could not read. Try again, or choose a different Scorer model in Settings.';

export const SafeAiErrorSchema = z.discriminatedUnion('code', [
  z
    .object({
      code: z.literal('missing_key'),
      message: z.literal(SAFE_AI_ERROR_MESSAGES.missing_key),
    })
    .strict(),
  z
    .object({
      code: z.literal('invalid_key'),
      message: z.literal(SAFE_AI_ERROR_MESSAGES.invalid_key),
    })
    .strict(),
  z
    .object({
      code: z.literal('rate_limited'),
      message: z.literal(SAFE_AI_ERROR_MESSAGES.rate_limited),
    })
    .strict(),
  z
    .object({
      code: z.literal('offline'),
      message: z.literal(SAFE_AI_ERROR_MESSAGES.offline),
    })
    .strict(),
  z
    .object({
      code: z.literal('usage_limit_reached'),
      message: z.literal(SAFE_AI_ERROR_MESSAGES.usage_limit_reached),
    })
    .strict(),
  z
    .object({
      code: z.literal('provider_error'),
      message: z.literal(SAFE_AI_ERROR_MESSAGES.provider_error),
    })
    .strict(),
]);

export const createSafeAiError = (code: z.infer<typeof SafeAiErrorCodeSchema>) =>
  SafeAiErrorSchema.parse({ code, message: SAFE_AI_ERROR_MESSAGES[code] });

export type AiRole = z.infer<typeof AiRoleSchema>;
export type TutorMode = z.infer<typeof TutorModeSchema>;
export type SafeAiErrorCode = z.infer<typeof SafeAiErrorCodeSchema>;
export type SafeAiError = z.infer<typeof SafeAiErrorSchema>;
