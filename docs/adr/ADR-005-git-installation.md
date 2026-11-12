# ADR-005: Git Installation

**Status:** Proposed — Owner decision required
**Date:** 2026-11-13

## Context

Week 2 introduces Git, and the app needs a clear path for learners who do not already have it installed.

## Options

- Bundle Git with the app.
- Guide the learner through installing Git from its official source.

## Recommendation

Use a guided install, as proposed in BUILD_PLAN.md. It keeps updates and licensing responsibilities clear and avoids silently managing a system-wide tool.

## Consequences if accepted

The app needs a first-run check, a beginner-friendly installation guide, and a clear recovery path when Git is unavailable.
