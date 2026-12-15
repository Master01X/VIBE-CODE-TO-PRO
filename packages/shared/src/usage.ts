import { z } from 'zod';

// Room for long voice sessions, and still a stop for runaway use.
export const DEFAULT_DAILY_REQUEST_CAP = 1_000;
export const DEFAULT_DAILY_TOKEN_CAP = 1_000_000;
export const DEFAULT_PER_MINUTE_REQUEST_LIMIT = 30;

export const DEFAULT_ROLE_USAGE_LIMITS = {
  dailyRequestCap: DEFAULT_DAILY_REQUEST_CAP,
  dailyTokenCap: DEFAULT_DAILY_TOKEN_CAP,
  perMinuteRequestLimit: DEFAULT_PER_MINUTE_REQUEST_LIMIT,
} as const;

export const DEFAULT_USAGE_LIMITS = {
  tutor: DEFAULT_ROLE_USAGE_LIMITS,
  scorer: DEFAULT_ROLE_USAGE_LIMITS,
} as const;

export const RoleUsageLimitsSchema = z
  .object({
    dailyRequestCap: z.number().int().nonnegative().nullable(),
    dailyTokenCap: z.number().int().nonnegative().nullable(),
    perMinuteRequestLimit: z.number().int().positive(),
  })
  .strict();

export const UsageLimitsSchema = z
  .object({
    tutor: RoleUsageLimitsSchema,
    scorer: RoleUsageLimitsSchema,
  })
  .strict();

export const UsageLimitsUpdateSchema = z
  .object({
    tutor: RoleUsageLimitsSchema.partial().optional(),
    scorer: RoleUsageLimitsSchema.partial().optional(),
  })
  .strict();

export const UsageTotalsSchema = z
  .object({
    requests: z.number().int().nonnegative(),
    requestsThisMinute: z.number().int().nonnegative(),
    inputTokens: z.number().int().nonnegative(),
    outputTokens: z.number().int().nonnegative(),
    estimatedCostUsd: z.number().finite().nonnegative(),
    tokenCountsEstimated: z.boolean(),
  })
  .strict();

export const UsageMeterSchema = z
  .object({
    date: z.iso.date(),
    byRole: z
      .object({
        tutor: UsageTotalsSchema,
        scorer: UsageTotalsSchema,
      })
      .strict(),
    total: UsageTotalsSchema,
    limits: UsageLimitsSchema,
  })
  .strict()
  .superRefine((meter, context) => {
    const expected = {
      requests: meter.byRole.tutor.requests + meter.byRole.scorer.requests,
      requestsThisMinute:
        meter.byRole.tutor.requestsThisMinute + meter.byRole.scorer.requestsThisMinute,
      inputTokens: meter.byRole.tutor.inputTokens + meter.byRole.scorer.inputTokens,
      outputTokens: meter.byRole.tutor.outputTokens + meter.byRole.scorer.outputTokens,
      estimatedCostUsd: meter.byRole.tutor.estimatedCostUsd + meter.byRole.scorer.estimatedCostUsd,
    };

    for (const field of [
      'requests',
      'requestsThisMinute',
      'inputTokens',
      'outputTokens',
      'estimatedCostUsd',
    ] as const) {
      const difference = Math.abs(meter.total[field] - expected[field]);
      const tolerance = field === 'estimatedCostUsd' ? 0.000001 : 0;
      if (difference > tolerance) {
        context.addIssue({
          code: 'custom',
          message: `Total ${field} must equal the sum of Tutor and Scorer usage.`,
          path: ['total', field],
        });
      }
    }

    const estimated =
      meter.byRole.tutor.tokenCountsEstimated || meter.byRole.scorer.tokenCountsEstimated;
    if (meter.total.tokenCountsEstimated !== estimated) {
      context.addIssue({
        code: 'custom',
        message: 'Total token estimation status must reflect both roles.',
        path: ['total', 'tokenCountsEstimated'],
      });
    }
  });

export const isUsageLimitReached = (
  role: keyof UsageLimits,
  usage: z.infer<typeof UsageTotalsSchema>,
  limits: z.infer<typeof UsageLimitsSchema>,
): boolean => {
  const roleLimits = limits[role];
  const dailyTokens = usage.inputTokens + usage.outputTokens;

  return (
    (roleLimits.dailyRequestCap !== null && usage.requests >= roleLimits.dailyRequestCap) ||
    (roleLimits.dailyTokenCap !== null && dailyTokens >= roleLimits.dailyTokenCap) ||
    usage.requestsThisMinute >= roleLimits.perMinuteRequestLimit
  );
};

export type RoleUsageLimits = z.infer<typeof RoleUsageLimitsSchema>;
export type UsageLimits = z.infer<typeof UsageLimitsSchema>;
export type UsageTotals = z.infer<typeof UsageTotalsSchema>;
export type UsageMeter = z.infer<typeof UsageMeterSchema>;
