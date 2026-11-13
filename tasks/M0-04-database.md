# M0-04: SQLite persistence layer

**Milestone:** M0 · **Lane:** Service · **Owner:** OpenCode (Lead-assigned service worker)
**Size:** M · **Depends on:** M0-00, M0-02 · **Branch:** feat/M0-04-db

## Goal

Implement the local SQLite persistence layer, append-only migrations, and typed repositories for the first-version data model. The database is main-process owned and stores no raw API keys.

## Context (read these)

- `AGENTS.md`
- `BUILD_PLAN.md` §3, §5 (M0-04), and §6
- `docs/adr/ADR-001-app-shell.md`
- `docs/contracts.md`
- `packages/shared/src/ipc.ts`
- `tasks/M0-02-electron-shell.md`
- `docs/handoff/M0-02.md`

## Allowed paths

- `packages/db/**`
- `apps/desktop/main/**`
- `apps/desktop/package.json`
- `apps/desktop/tsconfig.json`
- `package.json`
- `pnpm-lock.yaml`
- `pnpm-workspace.yaml`
- `tasks/M0-04-database.md`
- `docs/handoff/M0-04.md`
- `TASKS.md`

## Forbidden paths

- `packages/shared/**`, `packages/content/**`, and all prototype/reference files
- `apps/desktop/renderer/**`
- Any file not listed under Allowed paths
- API keys or other secrets

## Requirements

1. Implement a `@learn-to-vibe-code/db` package using SQLite, with ordered, append-only SQL migrations and a migration ledger. Applying migrations twice must be safe; a database with an unknown newer schema version must fail explicitly.
2. Cover the planned tables: users, courses, phases, lessons, tool_sessions, checkpoints, submissions, scores, ai_messages, spec_packs, and achievements. Use foreign keys, useful indexes, strict tables where supported, and transactional migrations. Document the minimal v1 fields and any schema assumptions.
3. Provide typed repository operations for the records needed by M0/M1. Use prepared statements and bound parameters; do not build SQL from user text.
4. Open persistent files only under Electron `app.getPath('userData')`; support in-memory/temp databases for tests. Keep full API keys out of this package and database; M0-05 owns key storage.
5. Use `better-sqlite3@13.1.1` with `@types/better-sqlite3@9.6.0`; use `@electron/rebuild@4.2.1` if required for Electron compatibility. The Lead verified current registry metadata, recent releases, and substantial monthly downloads and approves these exact versions. Do not add other dependencies without approval.
6. Do not add or change shared IPC contracts. Do not expose a generic database API to the renderer. Keep app integration limited to main-process startup/lifecycle and the allowed paths.
7. Tests must cover fresh migration, migration against an existing database, migration idempotence/version rejection, CRUD, foreign-key behavior, and transaction rollback.

## Schema assumptions

- The local `users` table represents learner profiles; v1 has no authentication or remote identity.
- Courses contain ordered phases, and phases contain ordered lessons. A lesson stores the frozen shared `Lesson` contract as JSON alongside indexed order/week/day fields and its title.
- Tool session state, checkpoint content, Spec Pack content, and achievement metadata are JSON values. Their containing records/relationships are strongly typed; M0-04 does not add a separate content schema.
- A submission may have no tool session, but any referenced session must belong to the same user and lesson. Resubmits create separate submission records; each submission has at most one score, and the repository can retrieve the learner's best lesson score. A learner has one current Spec Pack per course; its version is stored with that record.
- Tutor conversation records store only the shared `TutorMessage` fields. API credentials and provider configuration are not database records.
- Foreign keys use `RESTRICT` so parent records cannot be deleted while referenced learning history exists. Timestamps are UTC ISO-8601 strings; generated IDs are UUIDs unless a stable content ID is supplied.

## Acceptance criteria

- [x] Fresh and existing local databases migrate to the current schema; migration history is append-only and tested.
- [x] CRUD repositories cover the required M0/M1 records and preserve foreign-key constraints.
- [x] Database path is rooted in Electron's user-data directory; tests use isolated in-memory databases.
- [x] The database package typechecks and its tests run on Windows; no API key is stored or returned.
- [x] Lint, typecheck, tests, build, and Secretlint pass.

## Test plan

- Unit/integration tests in `packages/db` use isolated in-memory SQLite; native Electron compatibility is verified with an in-memory smoke test.
- Verify Electron native-module compatibility on the pinned Electron 45 runtime.
- Run `corepack pnpm lint`, `typecheck`, `test`, `build`, and `secret:scan`.

## Out of scope

- API-key storage, Tutor/Scorer requests, renderer UI, and export/backup behavior.
- Changes to the frozen shared contracts.

## Dependency note

This worktree is based on the open M0-02 branch so implementation can proceed without waiting. Keep the PR stacked on `feat/M0-02-shell` until that prerequisite is merged; do not merge. `@electron/rebuild@4.2.1` is used by the desktop development script because `better-sqlite3` is a native module and must match Electron's ABI.
