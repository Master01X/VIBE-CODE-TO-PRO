import { z } from 'zod';

export const DailyUsageCapsSchema = z
  .object({
    dailyRequestCap: z.number().int().nonnegative().nullable(),
    dailyTokenCap: z.number().int().nonnegative().nullable(),
  })
  .strict();

export const UsageTotalsSchema = z
  .object({
    requests: z.number().int().nonnegative(),
    inputTokens: z.number().int().nonnegative(),
    outputTokens: z.number().int().nonnegative(),
    estimatedCostUsd: z.number().finite().nonnegative(),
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
    caps: DailyUsageCapsSchema,
  })
  .strict()
  .superRefine((meter, context) => {
    const expected = {
      requests: meter.byRole.tutor.requests + meter.byRole.scorer.requests,
      inputTokens: meter.byRole.tutor.inputTokens + meter.byRole.scorer.inputTokens,
      outputTokens: meter.byRole.tutor.outputTokens + meter.byRole.scorer.outputTokens,
      estimatedCostUsd: meter.byRole.tutor.estimatedCostUsd + meter.byRole.scorer.estimatedCostUsd,
    };

    for (const field of ['requests', 'inputTokens', 'outputTokens', 'estimatedCostUsd'] as const) {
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
  });

export type DailyUsageCaps = z.infer<typeof DailyUsageCapsSchema>;
export type UsageTotals = z.infer<typeof UsageTotalsSchema>;
export type UsageMeter = z.infer<typeof UsageMeterSchema>;
