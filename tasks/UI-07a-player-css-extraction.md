# UI-07a: Extract lesson-player CSS

**Lane:** UI/Docs · **Owner:** Copilot (Lead) · **Size:** S
**Depends on:** UI-06 · **Branch:** `feat/UI-07a-player-css`

## Goal

Extract the prototype's lesson-player `CSSTXT` into a reproducible stylesheet
scoped to `.lesson-player`.

## Requirements

1. Decode the single static `CSSTXT` string without evaluating prototype code.
2. Preserve declaration values and order; replace only the leading `:host`
   boundary with `.lesson-player` and scope the rules.
3. Provide deterministic `--check` and `--write` modes with explicit failures
   for missing or changed source/output.
4. Import the generated stylesheet after `prototype.css` and before app-specific
   `app.css`.
5. Do not modify prototype/reference files, app contracts, services, IPC, or
   unrelated screens. Keep the PR under 800 changed lines.

## Acceptance

- The focused extraction check passes.
- Existing lint, typecheck, tests, and build pass.
- Handoff reports the extraction accurately and makes no unmeasured parity
  claim.
