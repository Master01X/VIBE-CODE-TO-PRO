# M1-01: Load local lesson content

**Milestone:** M1 · **Lane:** Service · **Owner:** GitHub Copilot (Lead, direct implementation)
**Size:** M (≤1 day) · **Branch:** feat/M1-01-content-pipeline-2
**Depends on:** M1-00b contract PR #181

## Goal

Load locally authored Markdown lessons through the source-backed shared schema and expose them through validated, authorized `lessons:list` and `lessons:get` IPC.

## Context (read these)

- AGENTS.md
- BUILD_PLAN.md §5, Milestone M1
- TASKS.md M1-00b and M1-01 rows
- docs/contracts.md source-backed lesson and IPC sections
- docs/handoff/M1-01.md (preserved implementation findings)
- Existing source files in `packages/content/lessons`

## Allowed paths

- apps/desktop/main/index.ts
- apps/desktop/main/lesson-content.ts
- apps/desktop/main/lesson-ipc.ts
- apps/desktop/main/validate-lesson-content.ts
- apps/desktop/preload/index.cts
- apps/desktop/package.json
- apps/desktop/scripts/copy-lessons.mjs
- apps/desktop/tests/lesson-content.test.ts
- apps/desktop/tests/lesson-ipc.test.ts
- apps/desktop/tests/preload.test.ts
- packages/shared/src/ipc.ts (named preload methods only)
- packages/content/lessons/week-01/day-1.md through day-7.md (preserve wording; remove only trailing whitespace required by `git diff --check`)
- tasks/M1-01-content-pipeline.md
- docs/handoff/M1-01.md
- docs/handoff/LEAD.md (current project status only)
- TASKS.md (M1-01 row only)

## Forbidden paths

- Renderer/UI, database and migrations, Tutor/Scorer services, other lesson weeks, dependencies, and all other paths.

## Requirements

1. Parse local Markdown metadata and level-two lesson sections without inventing fields absent from the source; ignore heading-like text inside fenced code.
2. Discover lesson files dynamically, sort by week/day, and validate every parsed lesson/catalog against the M1-00b schemas. Do not hard-code a fixed course size.
3. Fail clearly with the source path for malformed content, especially missing or mismatched quiz/model-answer pairs.
4. Copy the local lessons directory into desktop build output and validate the copied lessons before the renderer build.
5. Register authorized `lessons:list` and `lessons:get` main-process handlers using the shared IPC validators; expose only named typed preload methods.
6. Add the seven existing Week 1 Markdown files from the preserved worktree, preserving their wording and normalizing only trailing whitespace required by `git diff --check`. Do not add or rewrite other course content.

## Acceptance criteria

- [x] All seven Week 1 lessons load and validate from local Markdown; optional source-absent fields remain absent.
- [x] Existing tracked lesson files are discovered without fixed week/day counts.
- [x] Malformed quiz answer structures and invalid schemas fail with file-specific errors.
- [x] IPC rejects unauthorized senders and malformed requests/responses; preload exposes named methods only.
- [x] Desktop build copies and validates local lessons before packaging.
- [x] Lint, typecheck, tests, build, and Secretlint pass.

## Test plan

- Unit tests for heading/fence parsing, optional fields, quiz pairing, dynamic catalog ordering, and path-specific failures.
- IPC tests for valid list/get results, unknown IDs, invalid payloads, and unauthorized senders.
- Preload test confirms only the named lesson methods bridge to the two channels.
- Run `corepack pnpm lint`, `corepack pnpm typecheck`, `corepack pnpm test`, `corepack pnpm build`, and `corepack pnpm secret:scan`.

## Out of scope

Markdown rendering/sanitization, lesson-player UI, learner-state persistence, quiz interaction, Tutor/Scorer calls, and content authoring beyond the unchanged Week 1 source files.

## Risks / notes

- This task is stacked on PR #181 because the source-backed schema and IPC channels must land first. Do not merge this task ahead of #181.
- The preserved root worktree contains M1-01 and later M1 changes together. Port only the bounded loader/IPC/build-copy slice; do not alter or commit the root worktree.
- **Written size waiver:** the combined change exceeds 800 lines because the seven required Week 1 source files ship with the loader that validates them. Keeping the source and end-to-end loader validation together makes the app's live sample reproducible; only three trailing spaces on empty note-template bullets were removed to satisfy `git diff --check`. No later-week content or M1-02/M1-03 implementation is included.
