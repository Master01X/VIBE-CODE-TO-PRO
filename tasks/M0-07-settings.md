# M0-07a: AI Key Settings

**Milestone:** M0 · **Lane:** UI · **Owner:** Lead
**Depends on:** M0-03, M0-05 · **Branch:** `Master01X/M0-07-settings`
**PR base:** `feat/M0-03-app-frame`

## Goal

Build the dark-theme Settings page for managing Tutor and Scorer API keys through the frozen
preload IPC.

## Scope

- Replace the Settings navigation placeholder with a responsive key-management page.
- Use the typed `window.learnToVibeCode` methods for key set, remove, and test.
- Keep Tutor and Scorer state independent. A full key may exist only in the password input while
  the learner edits it; clear it after successful save. Show only the masked last four returned by
  IPC after saving.
- Testing is user-triggered. Do not send a provider request on page load.
- Display an unchecked state until the user tests a key, then show valid, missing-key, invalid-key,
  rate-limited, offline, or provider-error results. Show fixed safe save/remove errors. The current
  contract has no key-status read operation, so do not claim whether a key is saved on page load.
- Preserve keyboard access, visible focus, labels, and narrow-window usability.

## Explicitly deferred

Model selection, usage, per-role limits, workspace-folder selection, data export/import, and reset
are excluded from this task. Model, usage, and limit controls are handled by M0-07b. The frozen
shared IPC contract contains no workspace or backup operations; do not add placeholders, contracts,
preload methods, main handlers, or dependencies.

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
- Tutor and Scorer keys can be saved, explicitly tested, and removed independently.
- The full key is cleared after save; only masked metadata is shown afterward.
- UI states and safe key handling have focused tests.
- Lint, typecheck, tests, build, and secret scan pass; the PR is opened against
  `feat/M0-03-app-frame`.
