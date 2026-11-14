# M0-06: Main-process AI services

**Milestone:** M0 · **Lane:** Service · **Owner:** OpenCode
**Size:** L · **Depends on:** M0-00, M0-05 · **Replacement PRs:** #100–#106, #108

## Goal

Wire NVIDIA-backed Tutor and Scorer services in Electron's main process, with streaming/cancellation, strict score validation and one repair retry, bounded transient retries, role-specific usage limits, and safe key testing.

## Context (read these)

- `AGENTS.md`
- `BUILD_PLAN.md` §3, §5 (M0-06), §6, and the risk table
- `docs/contracts.md`
- `docs/adr/ADR-002-default-models.md`
- `packages/shared/src/ipc.ts`
- `packages/shared/src/tutor.ts`
- `packages/shared/src/score.ts`
- `packages/shared/src/usage.ts`
- `packages/shared/src/common.ts`
- `apps/desktop/main/index.ts`
- `apps/desktop/main/key-vault.ts`
- `apps/desktop/main/key-ipc.ts`
- `apps/desktop/main/redact.ts`
- `docs/handoff/M0-05.md`

## Allowed paths

- `apps/desktop/main/**`
- `apps/desktop/tests/**`
- `tasks/M0-06-ai-service.md`
- `docs/handoff/M0-06.md`
- `docs/contracts.md`
- `TASKS.md`

## Forbidden paths

- `packages/shared/**`, `packages/db/**`, `packages/content/**`, and all prototype/reference files
- `apps/desktop/preload/**` and `apps/desktop/renderer/**`
- Root configuration and dependency manifests
- Any file not listed under Allowed paths
- Real API keys or other secrets

## Requirements

1. Use the accepted defaults from ADR-002: Tutor `nvidia/nemotron-3.5-super-vl-120b-a12b`; Scorer `nvidia/nemotron-3.5-lightning-30b-a3b`. Verify the exact NVIDIA inference endpoint, request model IDs, stream format, image format, and current rate/pricing behavior from official NVIDIA API documentation before coding; cite those sources in the handoff. Keep display names separate from request IDs. Never invent endpoint details.
2. Make all network requests from the Electron main process using the built-in `fetch`; keep the NVIDIA host fixed/allowlisted (no user-configurable URL or SSRF path). Inject `fetch`/clock for tests. Do not add dependencies without approval.
3. Implement all existing AI IPC channels without changing the frozen contracts or preload API: `keys:test`, `tutor:send`, `tutor:cancel`, `scorer:submit`, `settings:get`, `settings:update`, and `usage:get`. Validate requests and responses with the shared validators; authorize only the local renderer frame; use `createSafeAiError` for provider/network errors. Never log keys, request headers, raw provider errors, or learner content.
4. Tutor: use the Tutor key and approved model, consume only the strict Tutor request context, stream chunks with the same request ID, and support cancellation. Parse SSE incrementally across arbitrary network chunk boundaries; handle `[DONE]`, malformed events, premature EOF, timeouts, and provider errors without leaking raw response text.
5. Scorer: use the separate Scorer key and approved model; accept only the strict Scorer request (never Tutor history or Tutor images). Parse JSON, validate with `createModelScoreOutputSchemaForRubric`, retry exactly once with a bounded repair prompt if JSON/schema validation fails, and compute total/pass-or-revise in code via `computeScore`. After one failed repair, return an explicit fixed safe failure; do not invent success or a pending result for invalid output.
6. Retry only transient network failures, 429, and retryable 5xx responses with bounded exponential backoff; use named constants for retry count, timeouts, and output bounds. Retry/repair attempts count against the selected role's caps. Stop immediately for unauthorized/invalid requests and non-retryable 4xx responses.
7. Enforce separate Tutor and Scorer daily request/token caps and per-minute request limits using `isUsageLimitReached`; Tutor usage must never consume the Scorer budget. Before each provider attempt, atomically and durably reserve the estimated prompt tokens plus the request's maximum output tokens; include concurrent reservations in cap checks and conservatively account for unsettled reservations after restart. Persist role-specific daily usage and AI settings across app restarts in a versioned, atomic JSON state file under `app.getPath('userData')`; store no keys in that file. Reset daily totals by UTC date and keep minute-window counts bounded. If the state file is corrupt, fail explicitly rather than silently resetting caps.
8. Use the named shared defaults (100 requests/day, 100,000 tokens/day, 5 requests/minute per role). Use provider token counts when present; when counts are estimated, set `tokenCountsEstimated` accurately. Populate `estimatedCostUsd` only from verified official pricing; if no applicable price is published, document the estimate limitation rather than inventing a rate.
9. Wire the M0-05 `keys:test` hook to a real minimal provider test using the role's own key, with a tightly bounded response and fixed safe status mapping. Tests must use mock endpoints only; never request or use a real key.
   Every provider attempt for `keys:test` must reserve estimated prompt plus maximum output tokens and increment the selected role's daily request counter and minute-window count. Enforce the selected role's daily request/token and per-minute caps; return `usage_limit_reached` before contacting the provider when a cap is reached.
10. Add tests for Tutor SSE chunking/done/error/cancel and request-ID isolation; Scorer valid/invalid/repair flows and computed totals; retry/backoff boundaries; key separation; strict IPC validation; daily/per-minute caps across roles and restarts; usage estimation; state corruption; and key/prompt redaction. Include a large enough mock response to exercise response limits.
11. M0-06 requires an independent security review of the completed diff before marking the task done.

## Acceptance criteria

- [x] Tutor streaming and cancellation work against a mock NVIDIA-compatible server.
- [x] Scorer validates model output, repairs once, and computes total/verdict in code.
- [x] Bounded retries, persisted role-specific usage/settings, and caps work without cross-role blocking.
- [x] Daily token caps reserve maximum output and account for concurrent and interrupted requests.
- [x] Provider errors and responses never expose API keys or arbitrary provider messages.
- [x] All required local checks, Windows CI, and the independent security review pass.

## Test plan

- Mock HTTP/SSE responses only; tests must not make external requests or use real keys.
- Run `corepack pnpm lint`, `typecheck`, `test`, `build`, and `secret:scan`.
- Verify behavior on the pinned Electron 45.3.0 runtime without a real provider call.

## Out of scope

- Tutor pedagogical scope guard and slash commands (M1-04a), Scorer evidence-packet construction (M1-05a), UI, and shared contract changes.
- Changing model defaults or exposing private rubric data to Tutor.

## Dependency note

M0-05 is merged as PRs #98 and #99, and M0-04 is merged as PRs #95–#97. M0-06 landed as PRs #100–#106: provider transport, persisted usage state, `keys:test` accounting, Tutor, Scorer, IPC/main-process wiring, then accounting documentation. PR #108 is the M0-06 security follow-up for conservative token estimates. M0-08b is separate in #107. Each replacement PR is based on `main` after its dependencies merge. Stop at the M0 gate and do not start M1.
