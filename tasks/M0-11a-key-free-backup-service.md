# M0-11a: Backup/import service and application log path

**Owner:** GitHub Copilot (Lead)
**State:** Ready after M0-00c contract merge
**Depends on:** M0-00c, M0-04, M0-05
**Allowed paths:** `packages/db/**`, `apps/desktop/main/**`, `apps/desktop/preload/**`, `packages/shared/src/**`, `docs/contracts.md`, `docs/gates/m0-foundations.md`, focused tests

## Goal

Implement the M0-00c `BackupDocumentSchema` in the main-process export/import path, and provide a documented application-log location for the exposure audit.

## Requirements

- Add typed, versioned IPC request/response contracts and named preload methods; do not expose generic IPC or filesystem paths to the renderer.
- Export only the v1 allowlisted domain data. Never include the separate key vault, app settings, logs, or SQLite migration metadata.
- Enforce and document a 50 MiB file-size cap before reading/parsing imported data.
- Validate the complete backup before any import mutation. Replace data in one database transaction; invalid files, unsupported versions, or failed imports must leave current data unchanged.
- Apply existing redaction/scanning safeguards before writing a backup; do not log backup contents, learner submissions, provider errors, or secrets. Use a fixed safe error surface.
- Verify and document the exact per-user application-log path. Logs must be local and redact sensitive strings.
- Keep the change to this task, add focused fake-based tests, and remain within the 800-line PR limit.
- Do not access `DEMO_ENV_FILE`, inspect environment variables, or make real provider requests.

## Acceptance

Tests cover a valid round trip, unknown/unsupported format rejection, key-field exclusion, failed-import atomicity, fixed safe errors, and the documented log location. Run the relevant shared/DB/desktop checks and all required CI gates before merging.
