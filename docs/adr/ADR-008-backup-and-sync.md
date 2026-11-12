# ADR-008: Backup and Sync

**Status:** Proposed — Owner decision required
**Date:** 2026-11-13

## Context

Learner progress is local and may contain private work. The app needs recovery and portability without introducing an app-operated account or server.

## Options

- Add cloud backup or synchronization.
- Keep data local and support explicit export/import.

## Recommendation

Do not provide cloud backup or sync in v1. Provide explicit export/import, excluding API keys and other secrets, as proposed in BUILD_PLAN.md.

## Consequences if accepted

Exports must be validated, secrets must be excluded, and import must handle incompatible or malformed data safely.
