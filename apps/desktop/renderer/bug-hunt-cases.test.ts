import { BUG_HUNT_CASES } from './bug-hunt-cases.js';
import { describeDrillBank } from './drill-bank-checks.js';
import { BUG_HUNT_STEPS } from './bug-hunt-steps.generated.js';

// A bug hunt: every set, from level 1, has a real bug to find and an AI claim to check.
describeDrillBank('Building Blocks Bug Hunt cases', BUG_HUNT_CASES, {
  tiers: [1, 1, 1, 2, 2, 2, 3, 3],
  bugsFromTier: 1,
  steps: { file: './bug-hunt-steps.generated.ts', name: 'BUG_HUNT_STEPS', data: BUG_HUNT_STEPS },
});
