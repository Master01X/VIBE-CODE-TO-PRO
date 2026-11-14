# M0-07b: Settings Models, Usage, and Caps

**Milestone:** M0 · **Lane:** UI · **Owner:** GitHub Copilot (Lead) · **Size:** M

**Depends on:** M0-06, M0-07a · **Branch:** `feat/M0-07b-settings-usage-lead`

## Goal

Complete the Settings model selectors, per-role usage display, and cap controls using the existing typed IPC and shared contracts.

## Context

- `BUILD_PLAN.md` §5 (M0-07)
- `docs/contracts.md`
- `packages/shared/src/ipc.ts`
- `packages/shared/src/usage.ts`
- `apps/desktop/renderer/SettingsScreen.tsx`
- `apps/desktop/preload/index.cts`
- `TASKS.md`

## Allowed paths

- `apps/desktop/renderer/**`
- `apps/desktop/main/nvidia.ts`
- `packages/shared/src/ai-models.ts`
- `packages/shared/src/index.ts`
- `tasks/M0-07b-settings-models-usage.md`
- `docs/handoff/LEAD.md`
- `TASKS.md`

## Requirements

1. Load and update models, usage limits, and usage counters through the existing typed preload API.
2. Keep Tutor and Scorer models, counters, and limits visibly separate; expose the existing model IDs from one shared metadata source without changing their defaults.
3. Show request/token usage, whether token counts are estimated, daily caps, and the per-minute request limit.
4. Allow nullable daily request/token caps to represent unlimited; keep the positive per-minute constraint and existing schema validation.
5. Show explicit loading, save, and fixed safe error states; never display keys or raw provider text.
6. Add mocked-IPC tests; do not make real provider calls or change shared IPC schemas.
7. Leave workspace selection, export/import, reset, and keyless/failure flows out of this task.

## Acceptance criteria

- Settings loads and displays the persisted model IDs, limits, and independent Tutor/Scorer usage.
- Model and cap changes persist through `settings:update` and reflect the returned settings.
- Unlimited daily caps and invalid per-minute values behave according to the existing contracts.
- Tests cover loading, saving, limit display, and safe failures without keys or network access.

**Claim:** GitHub Copilot (Lead), 2026-11-15 00:49 +08. Cline has no launch path in the current coordinator.
