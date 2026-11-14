# M0-00b: Key-test usage-cap contract

**Milestone:** M0 · **Lane:** Shared · **Owner:** GitHub Copilot
**Size:** S · **Depends on:** M0-00 · **Branch:** `feat/M0-00b-key-test-cap`

## Goal

Extend the frozen key-test IPC response to report when a key-test request is blocked by that role's daily AI usage limit. This lets M0-06 count every provider attempt against its request/token caps without returning an inaccurate provider-error status.

## Context

- `AGENTS.md` §§1–6
- `BUILD_PLAN.md` §5 (M0-00) and §8
- `TASK_MANAGEMENT.md` §§4–5
- `docs/contracts.md`
- `packages/shared/src/ipc.ts`
- `packages/shared/src/common.ts`
- `packages/shared/src/contracts.test.ts`
- M0-06 requirement 7 in `tasks/M0-06-ai-service.md`

## Allowed paths

- `packages/shared/**`
- `docs/contracts.md`
- `docs/status.md`
- `tasks/M0-00b-key-test-cap.md`
- `docs/handoff/M0-00b.md`
- `TASKS.md`

## Requirements

1. Add `usage_limit_reached` as a valid `keys:test` failure status using the existing `SafeAiError` code and fixed message.
2. Bump `IPC_SCHEMA_VERSION` to 2 so older clients reject the changed response shape explicitly.
3. Keep all other request/response payloads unchanged; do not modify main-process handlers, preload, or renderer implementation in this contract task.
4. Document that key-test provider attempts count against the selected role's daily request/token caps and per-minute request limit.
5. Add contract tests for the new status, matching error code, and rejection of the old envelope version.

## Acceptance criteria

- [ ] `keys:test` accepts a valid `usage_limit_reached` response and rejects mismatched error codes.
- [ ] Version 1 key-test request envelopes are rejected by the version 2 schema.
- [ ] Contract documentation explains the new status and usage-accounting rule.
- [ ] Shared package lint, typecheck, tests, and build pass; `secret:scan` passes.
- [ ] No changes outside Allowed paths; handoff includes validation results.
- [ ] Owner reviews the changed shared API before merge.

## Test plan

- Run focused `packages/shared/src/contracts.test.ts`.
- Run `corepack pnpm lint`, `typecheck`, `test`, `build`, and `secret:scan`.
- Run `git diff --check` and audit changed paths.

## Out of scope

- Implementing usage accounting in M0-06.
- Changing any other IPC payload or channel.
- Runtime Electron handlers, preload, renderer UI, API calls, and real keys.
