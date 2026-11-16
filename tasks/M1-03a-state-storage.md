# M1-03a: Persist lesson state and immutable checkpoints

**Milestone:** M1 · **Lane:** Shared + Service · **Owner:** GitHub Copilot (Lead, direct implementation)
**Size:** M · **Depends on:** M0-04, M1-01 · **Branch:** `feat/M1-03a-state-storage`
**Base:** PR #182 (`feat/M1-01-content-pipeline-2`), integrated with main

## Goal

Persist validated lesson-player state per local lesson and append immutable
checkpoints through authorized, typed IPC so M1-03 can restore learner position
after restart.

## Context

- `AGENTS.md`
- `BUILD_PLAN.md` §5, M1-00/M1-03/M1-06
- `docs/contracts.md`
- `apps/desktop/main/lesson-content.ts` and `lesson-ipc.ts`
- `apps/desktop/main/index.ts` and `apps/desktop/preload/index.cts`
- `packages/shared/src/ipc.ts` and `lesson-content.ts`
- `packages/db/src/migrations.ts`, `repositories.ts`, and `database.ts`
- `TASKS.md` M1-03a row

## Allowed paths

- `packages/shared/src/lesson-state.ts`
- `packages/shared/src/lesson-state.test.ts`
- `packages/shared/src/ipc.ts`
- `packages/shared/src/index.ts`
- `packages/shared/src/contracts.test.ts`
- `packages/db/src/migrations.ts`
- `packages/db/src/migrations/002_lesson_player_state.sql`
- `packages/db/src/types.ts`
- `packages/db/src/repositories.ts`
- `packages/db/src/index.ts`
- `packages/db/tests/database.test.ts`
- `apps/desktop/main/lesson-state-ipc.ts`
- `packages/db/tests/migrations.test.ts`
- `apps/desktop/tests/lesson-state-ipc.test.ts`
- `apps/desktop/main/index.ts`
- `apps/desktop/preload/index.cts`
- `apps/desktop/tests/preload.test.ts`
- `docs/contracts.md`
- `tasks/M1-03a-state-storage.md`
- `docs/handoff/M1-03a.md`
- `TASKS.md` (M1-03a and dependent M1-03 rows only)

## Requirements

1. Define a strict lesson-player state schema for active lesson/tab/section,
   completed sections, practice draft, notes, done-when checklist items, and
   quiz answers/reveal/self-assessment. Reject duplicate IDs and self-assessment
   before model-answer reveal.
2. Keep state keyed by stable local lesson ID, and reject requests where the
   outer lesson ID differs from `state.activeLessonId`.
3. Add SQLite migration 002 with per-lesson state and append-only checkpoints.
   Checkpoint update/delete attempts must fail at the database layer.
4. Expose typed `lesson-state:get`, `lesson-state:save`, and
   `lesson-checkpoint:create` contracts and named preload methods. Keep IPC
   schema version 3 because these channels are additive and the envelope is
   unchanged.
5. Authorize the expected local renderer URL in main, validate requests and
   responses, and reject unknown lesson IDs before database access.
6. Document the new state/checkpoint contract and migration.

## Acceptance criteria

- State and checkpoints survive a new database connection.
- Checkpoints have monotonically increasing per-lesson sequence values and are
  immutable.
- Invalid state, mismatched lesson IDs, unknown IDs, and unauthorized senders
  are rejected without persistence.
- Named preload methods expose no generic IPC surface.
- Lint, typecheck, tests, build, and Secretlint pass.

## Test plan

- Shared schema/IPC tests for state bounds, duplicate IDs, answer reveal
  consistency, and lesson-ID matching.
- Database tests for state upsert/readback, checkpoint ordering, and immutable
  update/delete triggers.
- Main IPC and preload tests for authorization, known lesson IDs, validation,
  and named bridge methods.
- Run all repository lint, typecheck, tests, build, and Secretlint checks.

## Out of scope

- Renderer autosave/UI, undo/redo, diff, progression, XP, and lesson-player
  layout.
- Changes to the existing structured `LessonContentSchema`, the IPC envelope
  version, or existing migrations.
- Content authoring and any changes to the preserved root worktree.

## Decision

The existing M1-03 UI work depends on persistence and is too coupled to review
as one oversized change. This task isolates the small, typed storage seam and
immutable checkpoint foundation; the lesson-player UI remains a separate task.

**Size waiver (Lead):** The complete PR is 1,022 changed lines, 222 above the
800-line limit. Keep the end-to-end schema, migration, repository, IPC,
documentation, and focused tests as one review unit so no state contract or
storage/authorization boundary is left incomplete. No unrelated changes are
included.
