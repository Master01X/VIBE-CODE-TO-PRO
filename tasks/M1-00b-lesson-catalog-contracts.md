# M1-00b: Add source-backed lesson catalog contracts

**Milestone:** M1 · **Lane:** Shared · **Owner:** GitHub Copilot (Lead)
**Size:** S (≤0.5 day)
**Depends on:** M1-00 · **Branch:** feat/M1-00b-lesson-catalog-contracts

## Goal

Add strict shared contracts for reading the existing Markdown lesson files and listing or retrieving them over typed IPC. Preserve the existing structured `LessonContentSchema`; source-absent fields must remain absent rather than being fabricated.

## Context (read these)

- BUILD_PLAN.md §5, Milestone M1
- packages/shared/src/lesson-content.ts, lesson.ts, ipc.ts
- docs/contracts.md, TASKS.md
- Existing source format: `packages/content/lessons/week-NN/day-N.md`

## Allowed paths

- packages/shared/src/lesson-content.ts
- packages/shared/src/ipc.ts
- packages/shared/src/contracts.test.ts
- docs/contracts.md
- tasks/M1-00b-lesson-catalog-contracts.md
- docs/handoff/M1-00b.md
- docs/handoff/LEAD.md (current project status only)
- TASKS.md (M1-00, M1-00b, and M1-01 rows only)

## Forbidden paths

- Existing contract schemas, `packages/shared/src/lesson.ts`, app/main/preload code, renderer code, database files, and all other paths

## Requirements

1. Add a strict Markdown-backed lesson schema with source-optional objectives, intro, next lesson, key idea, done-when checklist, micro-challenge, hint, and quiz content.
2. Add a bounded catalog entry/list schema with unique lesson IDs and unique week/day positions.
3. Add strict typed `lessons:list` and `lessons:get` IPC contracts; do not change existing channel payloads or `IPC_SCHEMA_VERSION`.
4. Keep the existing structured `LessonContentSchema` unchanged and document why the source-backed form is separate.

## Acceptance criteria

- [x] A source-backed lesson without optional metadata validates, while malformed IDs, duplicate positions, or unknown fields fail.
- [x] List/get request and response schemas validate and reject unexpected fields.
- [x] Existing shared contract tests remain green.
- [x] Contracts documentation identifies the additive channels and notes that the version-3 envelope is unchanged.
- [x] Lint, typecheck, tests, and build pass.

## Test plan

- Unit: source-backed lesson schema and catalog uniqueness tests.
- Unit: `lessons:list` and `lessons:get` request/response validation.
- Regression: `corepack pnpm lint`, `corepack pnpm typecheck`, `corepack pnpm test`, `corepack pnpm build`.
- Results: lint, typecheck, build, and Secretlint passed; all 36 test files and 282 tests passed.

## Out of scope

- Markdown parsing, filesystem loading, main-process handlers, preload implementation, lesson UI, player state, or changing the existing structured lesson contract.

## Risks / notes

- The merged M1-00 schema describes a structured lesson and requires fields absent from the source Markdown. A separate additive schema preserves that contract and avoids inventing course content.
- Adding only new channels is backward-compatible with existing version-3 messages; the next M1-01 task adds their named preload methods and handlers.
