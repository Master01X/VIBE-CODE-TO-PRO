# M0-07: Settings UI

**Milestone:** M0 · **Lane:** UI · **Owner:** Lead
**Depends on:** M0-03, M0-05 · **Branch:** `Master01X/M0-07-settings`
**PR base:** `feat/M0-03-app-frame`

## Goal

Build the dark-theme Settings page and wire the controls supported by the frozen preload IPC:
Tutor and Scorer keys, models, usage, and role limits.

## Scope

- Replace the Settings navigation placeholder with a responsive Settings page.
- Use the typed `window.learnToVibeCode` methods for key set/remove/test, settings get/update,
  and usage get.
- Keep Tutor and Scorer state independent. A full key may exist only in the password input while
  the learner edits it; clear it after successful save. Show only the masked last four returned by
  IPC after saving.
- Testing is user-triggered. Do not send a provider request on page load.
- Display loading, unchecked/no-key, testing, valid, invalid-key, rate-limited, offline,
  provider-error, and local save/remove/load failure states with fixed safe messages.
- Allow the two verified model IDs from ADR-002 and edit daily request, daily token, and per-minute
  limits for each role.
- Display per-role request/token usage. Do not present zero cost as free; explain that cost
  estimates are unavailable.
- Preserve keyboard access, visible focus, labels, and narrow-window usability.

## Explicitly deferred

Workspace-folder selection, data export/import, and reset are excluded. The frozen shared IPC
contract contains no corresponding operations. Do not add a shared contract, preload method, main
handler, placeholder action, or dependency in this task. Create follow-up work when the Owner
authorizes those service/contract changes.

## Allowed paths

- `apps/desktop/renderer/**`
- `tasks/M0-07-settings.md`
- `docs/handoff/M0-07.md`
- `TASKS.md`

Do not modify `packages/shared/**`, `apps/desktop/main/**`, `apps/desktop/preload/**`, package
manifests, root configs, or the prototype. Use mocked IPC tests only; no real keys or provider
requests.

## Acceptance criteria

- The Settings navigation item displays a real Settings page rather than the placeholder.
- Key operations use only named preload methods and never persist or log a raw key.
- Settings and usage are loaded, updated, and refreshed through typed IPC with explicit errors.
- Role-specific model and limit values are editable and validated before save.
- UI states and limit parsing have focused tests.
- Lint, typecheck, tests, build, and secret scan pass; the PR is opened against
  `feat/M0-03-app-frame`.
