# M0 real-key demo report

**Date:** 2026-11-15  
**Base:** `main` at `875a8a3`; clean frozen install and development build passed  
**Result:** **Failed; M0 gate remains blocked**

The Owner-provided demo path was passed only to the approved local demo runner.
The runner loaded both required values and the app's key-setting path returned
masked suffixes. No agent opened, printed, copied, searched, or summarized the
environment file or its contents. No credential values or provider response
bodies are recorded here.

| Demo check                                         | Result              | Notes                                                                                                                                                                                  |
| -------------------------------------------------- | ------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Clean dependency install and app build             | Pass                | `corepack pnpm install --frozen-lockfile` and `corepack pnpm build` passed.                                                                                                            |
| Save Tutor and Scorer keys through app path        | Pass                | Both saves were accepted; the runner showed only masked suffixes.                                                                                                                      |
| Tutor and Scorer connection tests                  | Fail                | Both reported connection failure. The runner did not expose a safe HTTP status/category, so invalid credentials, model rejection, and provider/network failure were not distinguished. |
| Model IDs                                          | Fail / unverified   | Runner reported failure because the connection prerequisite failed; model acceptance was not established.                                                                              |
| Deliberately wrong key and safe failure            | Pass                | The wrong-key check returned the expected safe failure.                                                                                                                                |
| Tutor streaming, deliverable refusal, cancellation | Fail                | No scenario passed in this run.                                                                                                                                                        |
| Scorer calibration and prompt injection            | Fail                | No scenario passed in this run.                                                                                                                                                        |
| Offline and rate-limit recovery                    | Fail                | Recovery scenarios did not pass.                                                                                                                                                       |
| Usage accounting and lowered-cap behavior          | Pass                | Both checks passed.                                                                                                                                                                    |
| Runtime exposure audit                             | Fail / inconclusive | The fail-closed audit did not pass. Its public result does not identify a location or confirm that a credential was found; do not treat this as a clean leak check.                    |

The demo exited with failure. No M0 gate clearance is claimed. A follow-up fix is
in progress on `fix/m0-demo-connection-diagnostics`: it records only HTTP status,
an allowlisted diagnostic category, fixed endpoint host/path, role, and sanitized
model ID to the local app log; verifies each role's configured model against an
authenticated `/v1/models` response using the key retrieved from the encrypted
vault; and hardens the local parser for BOMs, whitespace, quotes, and Windows
line endings. The fix has passed fake-based tests, lint, typecheck, build, and
Secretlint locally. It merged as PR #150 (`8849c00`); PR quality and
post-merge Windows CI passed (run `43694379605`).

The demo rerun is currently blocked because `DEMO_ENV_FILE` is unset. Per the
demo safety rules, record **“Demo blocked: keys not available”** and do not
search for, read, or otherwise access the env file. No rerun was attempted and
no key material was accessed.

Preserve the fail-closed behavior. Retry the approved local demo once
`DEMO_ENV_FILE` is available. Record only the resulting statuses, categories,
model-list match outcomes, and exposure-audit pass/fail; never read or log
credential values or provider response bodies.

## Latest authorized demo attempt

The demo was subsequently run from clean main at `381af1b`, after PR #150 had
merged. Both real-role completion requests returned HTTP 200 with category
`invalid_output`; both authenticated model catalogs matched their configured
models. The deliberate wrong-key check returned HTTP 401 with category
`invalid_key` and its safe-failure assertion passed. Tutor streaming and
cancellation passed; deliverable refusal, Scorer calibration, prompt-injection
resistance, offline/rate-limit recovery, and exposure audit did not pass.
Usage accounting and lowered-cap behavior passed. The exposure audit did not
provide an actionable safe category, so its result remains inconclusive: no
credential leak is established, and the audit is not considered clean.

The follow-up on `fix/m0-demo-audit-and-output-diagnostics` adds sanitized
response-shape codes, Tutor/Scorer failure diagnostics, and allowlisted
exposure-audit categories including registered worktrees. It has not been
merged or rerun against real keys. The runner now rejects environment files
inside registered worktrees before invoking its reader; its regression test
uses only a synthetic path. Secretlint, typecheck, lint, and the focused path
test pass. Full tests/build and another real-key demo remain pending.

The previously mentioned `.env.demo` path was checked by existence only and
was not found at the integration worktree root. It was not opened, read, copied,
or modified. The supplied external key file remains the only approved input to
the opt-in demo runner; its path and contents are intentionally omitted here.

## Invalid-output follow-up

PR #152 (`7d6b1ff`) merged safe malformed-response diagnostics, exposure-audit
categories, and the runner guard against env files inside registered worktrees.
Post-merge main CI run `43699021269` passed.

The current fix branch, `fix/m0-response-shape-and-scorer-repair`, captures
response JSON field names/types, finish reason, content length/empty state, and
up to 200 characters of final content only in the opt-in local diagnostic log.
The normal production diagnostic writer does not include response shapes. Tutor
and Scorer requests disable reasoning using the documented
`chat_template_kwargs.enable_thinking` option; the key-test limit is now a
bounded 1,024 tokens. Scorer parsing accepts prose/fences only as extraction
wrappers, then strictly validates and makes one retry with schema feedback.
Evidence remains an exact excerpt, with whitespace and quote variants
normalized only for comparison. Tutor stream filtering handles think tags split
across chunks, empty deltas, and the final `[DONE]` marker.

Fake-only targeted validation currently passes: 90 focused tests, workspace
typecheck, lint/format, and Secretlint. The full suite/build, PR checks, and
post-merge authorized real-key demo are pending. The M0 gate is not cleared.

The Owner subsequently tested the Tutor key in the separate green-main test
app. Its local diagnostic recorded HTTP 200, code `missing_content`, and model
`nvidia/nemotron-3.5-super-vl-120b-a12b`. The diagnostic did not include a
response shape because the running build predates opt-in shape capture. No key,
header, or provider response body was copied into this report.
