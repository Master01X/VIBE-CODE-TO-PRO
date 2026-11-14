# M0-11b: Settings backup/import controls

**Owner:** GitHub Copilot (Lead)
**State:** Blocked until M0-11a is merged
**Depends on:** M0-11a, M0-07a
**Allowed paths:** Existing Settings UI files, matching UI tests, `docs/gates/m0-foundations.md`

## Goal

Expose the main-process backup export/import actions from the existing Settings screen without adding product scope or bypassing the typed preload API.

## Requirements

- Use the exact Settings prototype styles and existing layout conventions.
- Add clear export/import controls and fixed safe success, cancel, and failure states.
- Do not show filesystem paths, backup contents, key values, raw exceptions, or provider text in the renderer.
- Keep file selection and persistence in the main process; use named versioned preload methods only.
- Add focused tests for user-visible states; no real keys or network calls.
- Keep the task in its own PR within the 800-line limit.

## Acceptance

Settings can export and import the supported backup format through typed IPC, cancel safely, and display only fixed safe status text. Existing key-management and keyless flows remain unchanged.
