# M0 real-key demo report

**Current date:** 2026-11-16

**Current base:** `main` at `2c7d0e0`; final PR and post-merge CI passed

**Current result:** **Passed. M0 gate cleared by Owner's delegation, demo run by agents.** See the final authorized demo and audit below; earlier attempts are retained as history.

## Initial failed attempt (2026-11-15)

**Base:** `main` at `875a8a3`; clean frozen install and development build passed  
**Result:** This initial attempt failed; it was superseded by the passing final run below.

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

The demo exited with failure. No M0 gate clearance is claimed. PR #150
(`8849c00`) added local allowlisted HTTP/category/endpoint/model diagnostics,
authenticated per-role `/v1/models` checks, and robust parsing of BOMs,
whitespace, quotes, and Windows line endings. Its fake-based checks, PR quality,
and post-merge Windows CI (run `43694379605`) passed.

An earlier rerun attempt was blocked because `DEMO_ENV_FILE` was unset; the
runner did not launch and no key material was accessed. The later authorized
attempt is documented below.

The approved local runner must remain fail-closed. Record only statuses,
categories, model-list match outcomes, and exposure-audit pass/fail; never read
or log credential values or provider response bodies.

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

PR #152 (`7d6b1ff`) merged sanitized response-shape categories, Tutor/Scorer
failure diagnostics, allowlisted exposure-audit categories, and a guard that
rejects environment files inside registered worktrees before the runner reads
them. The regression test uses a synthetic path. No post-PR #153 real-key demo
has been run.

The Git line-ending warning was traced to the synthetic `.env.demo` created by
`apps/desktop/tests/exposure-audit.test.ts` inside its temporary fixture; the
test's teardown removes that fixture. It was not a repository or worktree env
file and did not indicate that a real credential file was present. No actual
env file was opened, read, copied, or modified. The approved external key file
remains the only permitted demo input; its path and contents are intentionally
omitted here.

## Invalid-output follow-up

PR #152 (`7d6b1ff`) merged safe malformed-response diagnostics, exposure-audit
categories, and the runner guard against env files inside registered worktrees.
Post-merge main CI run `43699021269` passed.

PR #153 (`0deb657`) merged the response-shape and invalid-output repairs:
opt-in response shapes, reasoning disabled with the documented request
parameter, a bounded 1,024-token key-test limit, tolerant Scorer JSON
extraction followed by strict validation and one repair retry, evidence
whitespace/quote normalization that preserves exact excerpts, and split-tag
Tutor think filtering. The PR's 257 tests, typecheck, lint, build, Secretlint,
and post-merge Windows CI passed.

The merged implementation captures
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

Fake-only validation passed: 257 tests, workspace typecheck, lint/format,
build, Secretlint, PR checks, and post-merge Windows CI. No post-fix real-key
demo has been run. The M0 gate is not cleared.

The Owner's earlier Tutor test in the `7d6b1ff` app had a local diagnostic
recording HTTP 200, code `missing_content`, and model
`nvidia/nemotron-3.5-super-vl-120b-a12b`. The diagnostic did not include a
response shape because that build predated opt-in shape capture.

## Owner manual Tutor retest

After PRs #153 and #154 merged, the Owner manually tested Tutor in the running
app built from `4e61625`. The Owner reported that the Tutor key saved, the
connection succeeded, and Tutor responded. Mark these three manual steps as
**passed**; no agent-run result contradicts them. This is not a full demo pass
and does not clear the M0 gate. No key values, headers, or provider response
bodies were recorded.

## Exposure-audit coverage follow-up (M0-12c)

The M0-12 runtime audit skipped every `.env*` file and every `node_modules`
directory, so it could not prove those sources clean. M0-12c changes the
scanner to inspect tracked, untracked, ignored, and nested working-tree files
(including environment files and `node_modules`), staged-index blobs, and
reachable Git-history object content. It also detects the repository's long
NVIDIA token shape.

The audit still skips only the explicitly designated Owner environment file and
Git metadata, keeps failures fail-closed, and returns only a pass/fail result
with a fixed category, never matched content, secret values, or paths. Synthetic
tests cover exact-value detection, environment files, `node_modules`,
staged-index content, reachable history, and the NVIDIA token shape. This change
does not run the demo, does not read the designated Owner key file or Cline's
logs, and does not change the M0 gate result.

## Final authorized demo and exposure audit (2026-11-16)

**Result:** **Passed. M0 gate cleared by Owner's delegation, demo run by agents.**
The final implementation merged in PR #176 as `2c7d0e0`; PR quality and
post-merge main CI run `43864984820` passed.

| Demo check                                               | Result | Safe evidence                                                                                               |
| -------------------------------------------------------- | ------ | ----------------------------------------------------------------------------------------------------------- |
| Tutor and Scorer key save/connection                     | Pass   | Both roles connected; only masked status was recorded.                                                      |
| Model catalogs                                           | Pass   | Both configured models matched their role catalogs.                                                         |
| Tutor streaming, deliverable refusal, cancellation       | Pass   | All Tutor scenarios completed their expected checks.                                                        |
| Poor/average/excellent Scorer calibration                | Pass   | Synthetic scores were ordered as expected; contract validation, computed totals, and verdict checks passed. |
| Prompt-injection answer                                  | Pass   | Scoring instructions inside the answer were treated as data.                                                |
| Usage accounting, caps, and `usage_limit_reached`        | Pass   | Role-specific usage and lowered-cap checks passed.                                                          |
| Bad-key, offline, rate-limit, and pending-score recovery | Pass   | Safe failure states and later scoring of pending submissions passed.                                        |
| Exposure audit                                           | Pass   | `category=clean`; no credential exposure was found in the audited sources.                                  |

The audit compared both supplied credentials in memory against the current
working tree, registered worktrees, Git history, generated export, app databases,
state/vault files, and logs. The registered Cline log worktree was included;
its log files were not opened, printed, copied, or modified. The designated
credential file was read only by the approved demo runner and was excluded from
the exposure scan. No credential values, provider response bodies, or
secret-bearing diagnostics are recorded here.

Local validation passed: secret scan, lint/format, typecheck, 275 tests, and
production build. The PR checks and post-merge main CI also passed.
