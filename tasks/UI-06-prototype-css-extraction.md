# UI-06: Extract and verify the prototype base CSS

**Lane:** UI/Docs · **Owner:** Copilot (Lead) · **Size:** M
**Depends on:** UI-05 · **Branch:** `feat/UI-06-prototype-css-extraction`

## Goal

Make the selected prototype's main stylesheet a reproducible production base
without losing the current M0 Settings, Tutor, and Scorer behavior.

## Context

- `reference/learn-to-vibe-code-prototype.html` is the canonical visual source.
- `docs/design/view-component-map.md` is the merged UI-05 route map.
- `apps/desktop/renderer/app.css` is the current functional stylesheet.
- Earlier UI-01 artifacts exist in stale worktrees. Reuse only verified,
  relevant files; do not modify or rebase those worktrees.

## Allowed paths

- `apps/desktop/renderer/app.css`
- `apps/desktop/renderer/prototype.css` if a separate exact base is required
- `apps/desktop/renderer/main.tsx`
- `.prettierignore`
- `scripts/extract-prototype-main-css.mjs`
- `docs/design/css-extraction.md`
- `docs/design/visual-comparison.md`
- `docs/handoff/UI-06.md`
- `tasks/UI-06-prototype-css-extraction.md`
- `TASKS.md`

## Requirements

1. Extract the single main `<style>` block from the prototype without changing
   its declarations, values, order, or whitespace.
2. Provide deterministic `--check` and `--write` modes. Fail with a clear error
   if the source block is missing or ambiguous.
3. Keep production-only styles separate from the extracted source and preserve
   existing Settings, Tutor, and Scorer behavior. Do not replace working M0
   styles with an unverified stale stylesheet. Load the extracted stylesheet
   before the app-specific stylesheet.
4. Document source-to-output behavior and the Owner's intentional UI
   differences. Label unmeasured visual comparisons as pending; do not invent
   parity evidence or approve the proposed Light palette.
5. Add no dependencies and do not edit the prototype/reference files.

## Acceptance

- The checker proves the production base is byte-for-byte derived from the
  prototype.
- Existing renderer tests/typecheck/build remain green.
- The task stays under 800 changed lines and introduces no unrelated UI screen.
- Handoff records changed files, exact checks, and any remaining differences.
