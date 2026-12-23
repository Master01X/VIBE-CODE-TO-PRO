import { CODE_READER_CASES } from './code-reader-cases.js';
import { describeDrillBank } from './drill-bank-checks.js';
import { CODE_READER_STEPS } from './code-reader-steps.generated.js';
describeDrillBank('Code Reader cases', CODE_READER_CASES, {
  tiers: [1, 1, 1, 2, 2, 2, 3, 3],
  bugsFromTier: 2,
  steps: {
    file: './code-reader-steps.generated.ts',
    name: 'CODE_READER_STEPS',
    data: CODE_READER_STEPS,
  },
});
