# M0-11a: Atomic database backup/restore

**Owner:** GitHub Copilot (Lead)
**State:** In Progress; branch is stacked on the merged M0-00c contract and must be rebased to current main before its PR
**Depends on:** M0-00c, M0-04
**Allowed paths:** `packages/db/**`, focused tests

## Goal

Implement the M0-00c `BackupDataSchema` in the SQLite package with a complete domain-data export and atomic replacement import.

## Requirements

- Export and import only the v1 allowlisted domain data; never include SQLite migration metadata.
- Validate the complete record structure and cross-record references before importing. Replace rows in one SQLite transaction; invalid data, constraint failures, or failed imports must leave current rows unchanged.
- Validate stored scores against their referenced lesson rubric and submission evidence.
- Keep the change to this task, add focused fake-based tests, and remain within the 800-line PR limit.
- No application keys or settings are available to this package. Do not add a dependency on the key vault or AI state store.

## Acceptance

Tests cover a valid round trip across every persisted table, key-vault/settings exclusion by schema boundary, relationship and score validation, and unchanged data after failed imports. Run the DB and workspace checks before merging.
