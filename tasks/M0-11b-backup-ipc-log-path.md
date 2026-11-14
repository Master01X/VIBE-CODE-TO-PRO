# M0-11b: Versioned backup IPC, file operations, and log path

**Owner:** GitHub Copilot (Lead)
**State:** Blocked until M0-11a is merged
**Depends on:** M0-11a, M0-05
**Allowed paths:** `packages/shared/src/ipc.ts`, `packages/shared/src/contracts.test.ts`, `apps/desktop/main/**`, `apps/desktop/preload/**`, `docs/contracts.md`, `docs/gates/m0-foundations.md`, focused tests

## Goal

Expose backup export/import through the existing versioned IPC envelope and implement local file selection, safe serialization, and a documented Electron log directory.

## Requirements

- Add only named `settings:export` and `settings:import` methods; do not expose generic IPC or filesystem paths to the renderer.
- Enforce and document a 50 MiB input-file cap before reading/parsing.
- Export only the v1 allowlisted records. Never serialize key-vault contents, app settings, logs, or SQLite migration metadata.
- Redact configured key values and recognizable NVIDIA tokens recursively; scan the final serialized file and fail closed if any secret remains.
- Write backups atomically to the user-selected local path. Validate format and secret scan before confirming/importing; failed imports must leave the database unchanged.
- Return only fixed status codes/messages. Do not log paths, backup contents, learner submissions, provider errors, or secrets.
- Verify and document `app.getPath('logs')` as the local application-log location; do not add telemetry or remote behavior.
- Keep this task in its own PR within the 800-line limit; tests use fakes and make no provider calls.

## Acceptance

Tests cover authorized senders, valid export/import, file cancellation, size/version rejection, secret redaction, missing/invalid files, fixed safe errors, atomic file writing, and the documented log path.
