# M0-08b: In-Memory Pending Score Queue

**Milestone:** M0 · **Lane:** Service · **Owner:** GitHub Copilot (Lead lane swap)
**Size:** M · **Depends on:** M0-06 · **Branch:** `feat/M0-08b-pending-queue`

## Goal

Retain Scorer submissions that fail transiently and automatically retry while the app process stays
open. The Owner selected an in-memory queue; queued submissions are intentionally lost on restart.

## Context

- `BUILD_PLAN.md` §5, M0-08
- `AGENTS.md` §§2-5
- `apps/desktop/main/ai-service.ts`
- `apps/desktop/main/index.ts`
- `apps/desktop/tests/ai-service-scorer.test.ts`
- `apps/desktop/tests/support/ai-harness.ts`
- Shared `ScorerSubmitResponse` returns `pending` for offline, rate-limited, and usage-limited
  requests. Keep the shared IPC contract unchanged.

## Allowed paths

- `apps/desktop/main/ai-service.ts`
- `apps/desktop/main/index.ts`
- `apps/desktop/tests/ai-service-scorer.test.ts`
- `apps/desktop/tests/support/ai-harness.ts`
- `tasks/M0-08b-pending-queue.md`
- `docs/handoff/M0-08b.md`
- `TASKS.md`

Do not modify shared contracts, database schema, preload, renderer, package manifests, or CI. Do not
use real keys or contact the real provider.

## Requirements

1. Retain requests that are pending because of offline, rate-limit, or usage-limit responses.
2. Retry automatically with bounded exponential delay while the app process stays open.
3. Keep a completed result in memory so resubmitting the same `requestId` returns that result
   instead of scoring twice, until the bounded cache reaches capacity; evict the oldest completed
   result then and document that a later resubmission can score again. Return the current pending
   response for an already queued ID.
4. Reject reuse of a queued or cached `requestId` with different request contents using a fixed,
   safe message.
5. Bound queue memory and retry delay. Do not retain non-retryable failures or missing-key requests.
6. Preserve current Scorer validation, usage accounting, and safe-error behavior.

## Acceptance criteria

- [x] Transiently unavailable submissions return `pending` immediately, stay queued, and retry
      automatically.
- [x] A later success is available by resubmitting the same request ID and never triggers a
      duplicate score request.
- [x] Request ID collisions with different content fail safely.
- [x] Queue and timer bounds have focused tests.
- [x] Lint, typecheck, tests, build, and secret scan pass.

## Test plan

- Unit tests with mocked provider responses and fake timers for retry, eventual success, de-duplication,
  collision, and queue bounds.
- Full gate: `pnpm lint`, `pnpm typecheck`, `pnpm test`, `pnpm build`, `pnpm secret:scan`.

## Out of scope

Persistence across app restarts, DB migrations, new IPC methods/events, renderer score UI, and real
provider requests.
