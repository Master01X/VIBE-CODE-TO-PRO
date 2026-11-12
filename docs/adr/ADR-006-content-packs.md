# ADR-006: Content and Rubric Updates

**Status:** Proposed — Owner decision required
**Date:** 2026-11-13

## Context

Lesson text, tool configuration, and rubrics may evolve independently from the desktop application.

## Options

- Ship all lesson content only with application releases.
- Store versioned content packs separately from application updates.

## Recommendation

Use versioned content packs containing Markdown, JSON rubrics, and tool configuration, as proposed in BUILD_PLAN.md. Validate each pack before it becomes available to the lesson engine.

## Consequences if accepted

Content schemas need versions and migration/compatibility rules; packs must not execute arbitrary code.
