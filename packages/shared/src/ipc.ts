import { z } from 'zod';
import {
  AiRoleSchema,
  NonEmptyTextSchema,
  RequestIdSchema,
  SafeAiErrorSchema,
  SlugSchema,
} from './common.js';
import { RubricSchema, type Rubric } from './lesson.js';
import { createScoreSchemaForRubric } from './score.js';
import {
  TutorCancelRequestSchema,
  TutorCancelResponseSchema,
  TutorSendRequestSchema,
  TutorSendResponseSchema,
  TutorStreamEventSchema,
} from './tutor.js';
import { DailyUsageCapsSchema, UsageMeterSchema } from './usage.js';

const EmptyRequestSchema = z.object({}).strict();

export const AiSettingsSchema = z
  .object({
    models: z
      .object({
        tutor: z.string().min(1).max(200),
        scorer: z.string().min(1).max(200),
      })
      .strict(),
    dailyCaps: DailyUsageCapsSchema,
  })
  .strict();

export const SettingsUpdateRequestSchema = z
  .object({
    models: z
      .object({
        tutor: z.string().min(1).max(200).optional(),
        scorer: z.string().min(1).max(200).optional(),
      })
      .strict()
      .optional(),
    dailyCaps: DailyUsageCapsSchema.partial().optional(),
  })
  .strict()
  .superRefine((settings, context) => {
    const hasModelUpdate =
      settings.models !== undefined &&
      Object.values(settings.models).some((value) => value !== undefined);
    const hasCapUpdate =
      settings.dailyCaps !== undefined &&
      Object.values(settings.dailyCaps).some((value) => value !== undefined);
    if (!hasModelUpdate && !hasCapUpdate) {
      context.addIssue({
        code: 'custom',
        message: 'At least one settings value must be provided.',
      });
    }
  });

export const KeySetRequestSchema = z
  .object({
    role: AiRoleSchema,
    key: z.string().min(8).max(4_096),
  })
  .strict();

export const MaskedKeySchema = z
  .object({
    role: AiRoleSchema,
    lastFour: z.string().length(4),
    configured: z.literal(true),
  })
  .strict();

export const KeyRemoveRequestSchema = z
  .object({
    role: AiRoleSchema,
  })
  .strict();

export const KeyTestRequestSchema = KeyRemoveRequestSchema;

export const KeyTestResponseSchema = z
  .discriminatedUnion('status', [
    z
      .object({
        status: z.literal('valid'),
        role: AiRoleSchema,
      })
      .strict(),
    z
      .object({
        status: z.enum(['missing_key', 'invalid_key', 'rate_limited', 'offline', 'provider_error']),
        role: AiRoleSchema,
        error: SafeAiErrorSchema,
      })
      .strict(),
  ])
  .superRefine((result, context) => {
    if ('error' in result && result.error.code !== result.status) {
      context.addIssue({
        code: 'custom',
        message: 'Key test status and error code must match.',
        path: ['error', 'code'],
      });
    }
  });

export const ScorerEvidenceSchema = z
  .object({
    hintCount: z.number().int().nonnegative(),
    timeSpentSeconds: z.number().int().nonnegative(),
    toolChecks: z.array(
      z
        .object({
          id: SlugSchema,
          description: NonEmptyTextSchema,
          status: z.enum(['pass', 'fail', 'warning']),
        })
        .strict(),
    ),
  })
  .strict();

export const ScorerSubmitRequestSchema = z
  .object({
    requestId: RequestIdSchema,
    lessonId: SlugSchema,
    submission: z.string().min(1).max(100_000),
    rubric: RubricSchema,
    evidence: ScorerEvidenceSchema,
  })
  .strict();

export const createScorerSubmitResponseSchemaForRubric = (rubric: Rubric) =>
  z.discriminatedUnion('status', [
    z
      .object({
        status: z.literal('scored'),
        score: createScoreSchemaForRubric(rubric),
      })
      .strict(),
    z
      .object({
        status: z.literal('pending'),
        requestId: RequestIdSchema,
        reason: z.enum(['missing_key', 'offline', 'rate_limited', 'usage_limit_reached']),
      })
      .strict(),
  ]);

export const IpcContracts = {
  'app:get-version': {
    request: EmptyRequestSchema,
    response: z.object({ version: z.string().min(1) }).strict(),
  },
  'settings:get': {
    request: EmptyRequestSchema,
    response: AiSettingsSchema,
  },
  'settings:update': {
    request: SettingsUpdateRequestSchema,
    response: AiSettingsSchema,
  },
  'keys:set': {
    request: KeySetRequestSchema,
    response: MaskedKeySchema,
  },
  'keys:remove': {
    request: KeyRemoveRequestSchema,
    response: z
      .object({
        role: AiRoleSchema,
        removed: z.boolean(),
      })
      .strict(),
  },
  'keys:test': {
    request: KeyTestRequestSchema,
    response: KeyTestResponseSchema,
  },
  'tutor:send': {
    request: TutorSendRequestSchema,
    response: TutorSendResponseSchema,
  },
  'tutor:cancel': {
    request: TutorCancelRequestSchema,
    response: TutorCancelResponseSchema,
  },
  'scorer:submit': {
    request: ScorerSubmitRequestSchema,
    response: (request: z.output<typeof ScorerSubmitRequestSchema>) =>
      createScorerSubmitResponseSchemaForRubric(request.rubric),
  },
  'usage:get': {
    request: EmptyRequestSchema,
    response: UsageMeterSchema,
  },
} as const;

export const IpcEventSchemas = {
  'tutor:stream': TutorStreamEventSchema,
} as const;

export type IpcChannel = keyof typeof IpcContracts;
export type IpcRequest<C extends IpcChannel> = z.input<(typeof IpcContracts)[C]['request']>;
type IpcResponseSchema<T> = T extends z.ZodType
  ? T
  : T extends (...args: infer _Arguments) => infer Schema
    ? Schema extends z.ZodType
      ? Schema
      : never
    : never;
export type IpcResponse<C extends IpcChannel> = z.output<
  IpcResponseSchema<(typeof IpcContracts)[C]['response']>
>;
export type IpcEventName = keyof typeof IpcEventSchemas;
export type IpcEventPayload<C extends IpcEventName> = z.output<(typeof IpcEventSchemas)[C]>;
export type AiSettings = z.infer<typeof AiSettingsSchema>;
export type SettingsUpdateRequest = z.infer<typeof SettingsUpdateRequestSchema>;
export type KeySetRequest = z.infer<typeof KeySetRequestSchema>;
export type MaskedKey = z.infer<typeof MaskedKeySchema>;
export type KeyRemoveRequest = z.infer<typeof KeyRemoveRequestSchema>;
export type KeyTestRequest = z.infer<typeof KeyTestRequestSchema>;
export type KeyTestResponse = z.infer<typeof KeyTestResponseSchema>;
export type ScorerEvidence = z.infer<typeof ScorerEvidenceSchema>;
export type ScorerSubmitRequest = z.infer<typeof ScorerSubmitRequestSchema>;
export type ScorerSubmitResponseForRubric = z.output<
  ReturnType<typeof createScorerSubmitResponseSchemaForRubric>
>;
export type ScorerSubmitResponse = ScorerSubmitResponseForRubric;
