# M0-07a: Settings Key Management

**Milestone:** M0 · **Lane:** UI · **Owner:** GitHub Copilot (Lead) · **Size:** M

**Depends on:** M0-03, M0-05 · **Branch:** `feat/M0-07a-settings-key-management`

## Goal

Provide the Settings surface for adding, removing, and testing the Tutor and Scorer keys through the existing typed preload API.

## Context

- `AGENTS.md`
- `BUILD_PLAN.md` §5 (M0-07), §6
- `TASK_MANAGEMENT.md`
- `docs/contracts.md`
- `docs/gates/m0-foundations.md`
- `apps/desktop/preload/index.cts`
- `apps/desktop/renderer/App.tsx`
- `apps/desktop/renderer/app.css`
- `TASKS.md`

## Allowed paths

- `apps/desktop/renderer/**`
- `tasks/M0-07a-settings-key-management.md`
- `docs/handoff/M0-07a.md`
- `TASKS.md`

## Requirements

1. Add labeled Tutor and Scorer key controls using the existing `setKey`, `removeKey`, and `testKey` preload methods.
2. Clear raw input state after save; after save, render only the masked metadata returned by the main process.
3. Show distinct no-key, saving, testing, valid, invalid, rate-limited, offline, and safe-error states.
4. Keep role controls independent and accessible by keyboard, with visible focus and responsive layout consistent with the extracted prototype CSS.
5. Add focused component tests with mocked IPC. Tests and CI must not make provider calls or use real keys.
6. Do not change IPC contracts, preload code, storage, model settings, export/import, or unrelated screens.

## Acceptance criteria

- Neither role's full key is rendered or stored in renderer state after save.
- Save, remove, and test controls call only the matching role's IPC method.
- Safe connection messages do not render provider error text.
- All new states have behavior tests; lint, typecheck, test, build, and Secretlint pass.

## Test plan

- Component tests with fake key metadata and mocked IPC results.
- Focused keyboard and responsive checks.
- Full repository quality gates before PR.
