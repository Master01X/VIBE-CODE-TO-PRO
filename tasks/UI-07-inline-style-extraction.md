# UI-07b: Extract prototype inline styles

**Lane:** UI/Docs · **Owner:** Copilot (Lead) · **Size:** M
**Depends on:** UI-07a · **Branch:** `feat/UI-07b-inline-style-extraction`

## Goal

Map every prototype inline-style occurrence to deterministic generated CSS
classes and a compact source map, without changing the reference or renderer
markup.

## Context

- `reference/learn-to-vibe-code-prototype.html` is read-only and authoritative.
- `docs/design/css-extraction.md` describes the extraction boundary.
- `docs/design/view-component-map.md` maps all 22 canonical views.

## Allowed paths

- `.prettierignore`
- `apps/desktop/renderer/main.tsx`
- `apps/desktop/renderer/prototype-inline.css`
- `scripts/extract-prototype-inline-styles.mjs`
- `docs/design/css-extraction.md`
- `docs/design/inline-style-map.json`
- `docs/handoff/UI-07.md`
- `tasks/UI-07-inline-style-extraction.md`
- `TASKS.md`

## Requirements

1. Map all 465 source occurrences to deterministic classes and a compact,
   readable source map.
2. Keep progress widths and score-result states data-driven; do not substitute
   sample values.
3. Validate that every source occurrence is accounted for and generated CSS
   and mappings match the source. Fail explicitly on unmapped or changed data.
4. Keep this PR under 800 changed lines; split further if exact mapping cannot
   fit without obscuring the source map.
5. Do not modify prototype/reference files, app contracts, services, IPC, or
   unrelated screens.

## Acceptance

- Focused extraction checks and existing renderer checks pass.
- The generated CSS and map are reproducible and exact.
- Handoff lists unmatched or intentionally dynamic styles without claiming
  visual parity that has not been measured.
