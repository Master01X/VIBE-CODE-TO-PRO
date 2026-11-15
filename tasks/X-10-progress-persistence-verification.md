# X-10: Verify progress and curriculum persistence

**Milestone:** Cross-cutting hardening · **Lane:** Service/QA · **Owner:** Unassigned
**Size:** S · **Depends on:** none

## Goal

Verify that learner progress, XP, levels, and Curriculum map data use saved local data
and persist across app restarts, as required by the Definition of Done.

## Context

- `BUILD_PLAN.md` Definition of Done and progress/Curriculum requirements
- `AGENTS.md` Windows-first and local-data rules
- Root and desktop package scripts and current progress/Curriculum implementation

## Allowed paths

- `tasks/X-10-progress-persistence-verification.md`
- `docs/audits/progress-persistence.md`
- `docs/handoff/X-10.md`

## Requirements

1. Use a clean Orca worktree based on current `main`.
2. Trace the existing progress, XP, level, and Curriculum map persistence paths.
3. Verify persistence across restart using existing tests or a reproducible local fixture; do not use real keys or make provider requests.
4. Record exact commands, observations, and any unverified behavior.
5. If behavior is missing or fails, document the evidence and propose a separate scoped implementation task; do not change product code in this verification task.

## Acceptance criteria

- The report distinguishes stored data from in-memory UI state and cites evidence for each persistence claim.
- Any gap or failure has a reproducible description and a separately scoped follow-up.
- No claim of Definition-of-Done completion is made for unverified persistence behavior.

## Test plan

- Run the narrow existing progress/Curriculum tests and relevant typecheck; use a synthetic local profile only.

## Out of scope

- New product behavior, schema or shared-contract changes, real keys, provider calls, and unrelated refactors.
