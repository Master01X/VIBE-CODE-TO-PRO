# M0-07b: Models, Limits, and Usage

**Milestone:** M0 · **Lane:** UI · **Owner:** Lead
**Depends on:** M0-07a · **Branch:** `feat/M0-07b-settings-preferences`
**PR base:** `Master01X/M0-07-settings`

## Goal

Complete Settings with the supported model, usage, and per-role limit controls, building on M0-07a
key management.

## Scope

- Load and update Tutor/Scorer models and usage limits through typed preload IPC.
- Allow the two verified model IDs from ADR-002.
- Edit daily request, daily token, and per-minute limits independently for each role; validate
  whole-number values before saving.
- Display per-role request/token usage and refresh it through IPC.
- Explain that cost estimates are unavailable; do not imply zero usage cost means free.
- Show loading, saved, invalid-input, and fixed safe IPC error states with retry actions where
  supported.
- Preserve keyboard access, visible focus, labels, and narrow-window usability.

## Explicitly deferred

Workspace-folder selection, data export/import, and reset are excluded. The frozen shared IPC
contract contains no corresponding operations. Do not add a shared contract, preload method, main
handler, placeholder action, or runtime dependency in this task. The Owner approved the test-only
dev dependencies `@testing-library/react@16.3.3` and `jsdom@30.1.3` to exercise async UI states.

## Allowed paths

- `apps/desktop/renderer/SettingsPage.tsx`
- `apps/desktop/renderer/SettingsPage.test.tsx`
- `apps/desktop/renderer/app.css`
- `tasks/M0-07b-settings-preferences.md`
- `docs/handoff/M0-07b.md`
- `TASKS.md`
- `package.json`
- `pnpm-lock.yaml`
- `pnpm-workspace.yaml`

Do not modify shared contracts, main-process code, preload, application dependencies, root configs,
or the prototype. Use mocked IPC tests only; no real keys or provider requests.

## Acceptance criteria

- Settings and usage are loaded, updated, and refreshed through typed IPC with explicit errors.
- Role-specific model and limit values are editable and validated before save.
- Per-role usage is visible and refreshable; cost estimates are accurately described.
- UI states and limit parsing have focused tests.
- Lint, typecheck, tests, build, and secret scan pass; the PR is opened against
  `Master01X/M0-07-settings`.

## Test plan

Use Testing Library and jsdom with mocked IPC to test loading, validation, save, error, and retry
states. Do not use real keys or contact the provider.
