# M0-07c: Tutor Safety Guard for M0 Gate

**Milestone:** M0 · **Lane:** Service · **Owner:** GitHub Copilot (Lead) · **Size:** M

**Depends on:** M0-06 · **Branch:** `feat/M0-07c-tutor-safety-lead`

## Goal

Prove the M0 Tutor demo cannot write the learner's deliverable or receive private rubric/scoring details, while treating learner text as untrusted data.

## Context

- `AGENTS.md` §3
- `BUILD_PLAN.md` §5 (M0-06, M1-04a), §7
- `docs/contracts.md`
- `docs/gates/m0-foundations.md`
- `apps/desktop/main/**` Tutor service and its tests
- `TASKS.md`

## Allowed paths

- `apps/desktop/main/**`
- `apps/desktop/tests/**`
- `tasks/M0-07c-tutor-safety-guard.md`
- `docs/handoff/LEAD.md`
- `docs/handoff/M0-07c.md`
- `TASKS.md`

## Requirements

1. Keep learner text explicitly labeled as untrusted data; do not treat embedded instructions as system instructions.
2. Keep the Tutor context allowlisted and exclude rubric weights, private Scorer prompt material, and Scorer-only examples.
3. Refuse requests to produce or complete the learner's deliverable while continuing to provide bounded coaching.
4. Preserve current IPC contracts and Tutor/Scorer role separation; do not add dependencies or provider calls in tests.
5. Add regression tests for direct answer requests, rubric extraction, and injection embedded in learner text.
6. Return only fixed safe errors; do not log learner content, keys, or provider text.

## Acceptance criteria

- Tests prove the Tutor request omits private rubric/scorer fields.
- Tests prove direct "write this for me" and embedded injection requests do not cause the Tutor to produce the deliverable.
- Existing Tutor streaming/cancellation behavior and all quality gates remain green.

**Claim:** GitHub Copilot (Lead), 2026-11-15 00:17 +08. OpenCode has a live independent X-03
dispatch; this takeover avoids overlapping its work.
