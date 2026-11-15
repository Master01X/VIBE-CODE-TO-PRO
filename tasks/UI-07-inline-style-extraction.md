# UI-07: Extract inline styles and player CSS mappings

**Lane:** UI/Docs · **Owner:** Copilot (Lead) · **Size:** M
**Depends on:** UI-06 · **Branch:** `feat/UI-07-inline-style-extraction`

## Goal

Turn the prototype's inline declarations and lesson-player CSS into exact,
tested classes and a compact source map that production views can reuse.

## Context

- `reference/learn-to-vibe-code-prototype.html` is read-only and authoritative.
- `docs/design/css-extraction.md` describes the intended extraction boundary.
- `docs/design/view-component-map.md` maps all 22 canonical views.
- Prior generated mappings are in a dirty M1 worktree; preserve it and verify
  outputs against the prototype before reuse.

## Allowed paths

- `apps/desktop/renderer/app.css`
- `apps/desktop/renderer/prototype.css`
- `scripts/extract-prototype-main-css.mjs`
- `scripts/extract-prototype-inline-styles.mjs`
- `docs/design/css-extraction.md`
- `docs/design/inline-style-map.json`
- `docs/handoff/UI-07.md`
- `tasks/UI-07-inline-style-extraction.md`
- `TASKS.md`

## Requirements

1. Extract the player `CSSTXT` rules without changing declarations; scope them
   under the existing lesson-player boundary.
2. Map each static inline style to a deterministic class. Keep dynamic progress
   widths and score-result states data-driven; do not substitute sample values.
3. Keep generated output within the 800 changed-line PR limit using a compact,
   readable map representation. If exact mapping cannot fit, split the task
   before exceeding the limit.
4. Validate that every source occurrence is accounted for and generated CSS
   and mappings match the source. Fail explicitly on unmapped or changed data.
5. Do not modify prototype/reference files, app contracts, services, IPC, or
   unrelated screens.

## Acceptance

- Focused extraction checks and existing renderer checks pass.
- The generated CSS and map are reproducible and exact.
- Handoff lists unmatched or intentionally dynamic styles without claiming
  visual parity that has not been measured.
