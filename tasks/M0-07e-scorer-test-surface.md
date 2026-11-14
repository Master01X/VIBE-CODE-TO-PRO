# M0-07e: Scorer Test-Submit Surface

**Milestone:** M0 · **Lane:** UI · **Owner:** GitHub Copilot (Lead) · **Size:** M

**Depends on:** M0-00b, M0-03, M0-06 · **Branch:** `feat/M0-07e-scorer-test-surface`

## Goal

Expose a small in-app synthetic submit surface for verifying the existing Scorer service and its validated result shape at the M0 gate.

## Context

- `AGENTS.md`
- `BUILD_PLAN.md` §5 (M0-06, M0-07)
- `docs/contracts.md`
- `docs/gates/m0-foundations.md`
- `packages/shared/src/score.ts`
- `apps/desktop/preload/index.cts`
- `TASKS.md`

## Allowed paths

- `apps/desktop/renderer/**`
- `tasks/M0-07e-scorer-test-surface.md`
- `docs/handoff/M0-07e.md`
- `TASKS.md`

## Requirements

1. Submit only through the existing typed Scorer preload method; never calculate or override scores in the renderer.
2. Show schema-validated dimensions, evidence, computed total, and verdict from the service contract.
3. Keep Scorer input independent of Tutor conversation and display safe failure/offline states.
4. Add mocked-IPC tests for poor, average, excellent, malformed, and prompt-injection fixtures.
5. Use synthetic text only; no real network calls or keys in tests or CI.
6. Keep the surface within the M0 test flow; do not add new tool/product scope.

## Acceptance criteria

- Valid results render according to the existing contract; invalid output is not shown as a score.
- The UI does not derive score totals/verdicts or send Tutor history.
- Tests demonstrate the score display remains driven by service results.

**Claim:** GitHub Copilot (Lead), 2026-11-14 23:56 +08. Taken over because the Cline
launch path is unavailable; work is limited to this task's allowed paths.
