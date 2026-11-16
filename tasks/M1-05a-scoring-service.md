# M1-05a: Submit and score service verification

**Milestone:** M1 · **Lane:** Service · **Owner:** GitHub Copilot (Lead)
**Size:** S (verification of existing service behavior)
**Depends on:** M1-00, M0-06 · **Branch:** feat/M1-05a-scoring-service

## Goal

Close M1-05a by proving that the existing Scorer path accepts only the learner submission, public rubric, and evidence, and that existing score persistence selects the best submission result. Reuse the established AI service and database contracts; do not duplicate them.

## Context (read these)

- BUILD_PLAN.md §5, Milestone M1
- packages/shared/src/ipc.ts, score.ts, learning-records.ts
- apps/desktop/main/ai-service.ts, ai-scorer-service.ts, ai-ipc.ts
- packages/db/src/repositories.ts

## Allowed paths

- apps/desktop/tests/ai-ipc.test.ts
- packages/db/tests/database.test.ts
- tasks/M1-05a-scoring-service.md
- docs/handoff/M1-05a.md
- TASKS.md (M1-05a row only)

## Forbidden paths

- packages/shared/**, apps/desktop/main/**, database migrations, and all other paths

## Requirements

1. Prove a request containing Tutor history is rejected before the Scorer service is called.
2. Prove the existing score repository returns the highest score across a learner's submissions for one lesson.
3. Keep the existing strict Scorer output validation, retry queue, and 70-point verdict behavior unchanged.

## Acceptance criteria

- [ ] An IPC test shows Tutor conversation fields cannot reach the Scorer.
- [ ] A repository test shows a lower resubmission does not replace the best score, and a higher resubmission does.
- [ ] Existing offline-queue and weighted-score/pass-mark tests remain green.
- [ ] Full lint, typecheck, tests, and build pass.
- [ ] A handoff report records the verified behavior and any integration boundary.

## Test plan

- Unit: AI IPC and database repository tests.
- Regression: `corepack pnpm lint`, `corepack pnpm typecheck`, `corepack pnpm test`, `corepack pnpm build`.

## Out of scope

- Changing IPC or score contracts, adding database migrations, wiring the lesson UI, or persisting an offline queue across application restarts.

## Risks / notes

- The AI service already owns strict JSON validation and automatic pending-score retries. The database already owns best-score selection; this task adds focused regression coverage rather than duplicate production logic.
- Scorer changes are security-sensitive and require an independent read-only review and Owner glance before merge.
