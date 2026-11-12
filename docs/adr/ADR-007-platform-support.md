# ADR-007: Platform Support

**Status:** Proposed — Owner decision required
**Date:** 2026-11-13

## Context

The first release is designed around Windows security and packaging, while future platform support may be useful.

## Options

- Build only for Windows and use Windows-specific APIs throughout.
- Keep shared code portable, ship Windows only in v1, and isolate platform-specific modules.

## Recommendation

Keep shared code cross-platform where practical, isolate Windows-specific behavior, and ship Windows 10/11 only in v1, as proposed in BUILD_PLAN.md.

## Consequences if accepted

Cross-platform support is not promised in v1; portability must not weaken Windows security or delay the Windows release.
