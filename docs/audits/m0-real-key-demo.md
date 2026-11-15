# M0 real-key demo report

**Date:** 2026-11-15  
**Base:** `main` at `875a8a3`; clean frozen install and development build passed  
**Result:** **Failed; M0 gate remains blocked**

The Owner-provided demo path was passed only to the approved local demo runner.
The runner loaded both required values and the app's key-setting path returned
masked suffixes. No agent opened, printed, copied, searched, or summarized the
environment file or its contents. No credential values or provider response
bodies are recorded here.

| Demo check                                         | Result              | Notes                                                                                                                                                                              |
| -------------------------------------------------- | ------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Clean dependency install and app build             | Pass                | `corepack pnpm install --frozen-lockfile` and `corepack pnpm build` passed.                                                                                                        |
| Save Tutor and Scorer keys through app path        | Pass                | Both saves were accepted; the runner showed only masked suffixes.                                                                                                                  |
| Tutor and Scorer connection tests                  | Fail                | Both reported connection failure. The runner does not expose a safe failure category, so invalid credentials, model rejection, and provider/network failure are not distinguished. |
| Model IDs                                          | Fail / unverified   | Runner reported failure because the connection prerequisite failed; model acceptance was not established.                                                                          |
| Deliberately wrong key and safe failure            | Pass                | The wrong-key check returned the expected safe failure.                                                                                                                            |
| Tutor streaming, deliverable refusal, cancellation | Fail                | No scenario passed in this run.                                                                                                                                                    |
| Scorer calibration and prompt injection            | Fail                | No scenario passed in this run.                                                                                                                                                    |
| Offline and rate-limit recovery                    | Fail                | Recovery scenarios did not pass.                                                                                                                                                   |
| Usage accounting and lowered-cap behavior          | Pass                | Both checks passed.                                                                                                                                                                |
| Runtime exposure audit                             | Fail / inconclusive | The fail-closed audit did not pass. Its public result does not identify a location or confirm that a credential was found; do not treat this as a clean leak check.                |

The demo exited with failure. No M0 gate clearance is claimed. Preserve the
fail-closed behavior; diagnose the connection status and exposure-audit failure
without reading or logging credential values before another real-key run.
