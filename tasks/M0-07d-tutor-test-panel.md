# M0-07d: Tutor Test Panel

**Milestone:** M0 · **Lane:** UI · **Owner:** GitHub Copilot (Lead) · **Size:** M

**Depends on:** M0-03, M0-06, M0-07c · **Branch:** `feat/M0-07d-tutor-test-panel-lead`

## Goal

Connect the app's Tutor pane to the existing main-process service so the M0 gate can exercise streaming and cancellation in a lesson context.

## Context

- `AGENTS.md`
- `BUILD_PLAN.md` §5 (M0-03, M0-06, M1-04b)
- `docs/contracts.md`
- `docs/gates/m0-foundations.md`
- `reference/lesson-interface.html`
- `apps/desktop/preload/index.cts`
- `TASKS.md`

## Allowed paths

- `apps/desktop/renderer/**`
- `tasks/M0-07d-tutor-test-panel.md`
- `docs/handoff/M0-07d.md`
- `TASKS.md`

## Requirements

1. Use the typed preload bridge for Tutor sends, chunks, completion, and cancellation.
2. Keep request IDs isolated and show safe, fixed error states.
3. Use a lesson context without passing rubric weights or private Scorer fields to Tutor.
4. Keep learner content editable and local; do not auto-write a submission.
5. Match the chosen prototype using extracted CSS; add accessible labels, keyboard paths, and mocked IPC tests.
6. Do not implement the full M1 slash-command/mode system in this M0 gate slice.

## Acceptance criteria

- A synthetic question streams incrementally and reaches a done state.
- Cancel stops the active stream without cancelling a later request.
- Renderer tests prove no private rubric material is sent to Tutor.
- No real network calls or keys are used in tests.

**Claim:** GitHub Copilot (Lead), 2026-11-15 00:29 +08. Cline has no launch path in the current coordinator.
