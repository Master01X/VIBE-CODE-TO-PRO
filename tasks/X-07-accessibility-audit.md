# X-07: Audit keyboard and mouse accessibility

**Milestone:** Cross-cutting hardening · **Lane:** UI/QA · **Owner:** Unassigned
**Size:** S · **Depends on:** none

## Goal

Check the merged M0 screens for keyboard and mouse operability and document reproducible accessibility gaps.

## Context

- `BUILD_PLAN.md` accessibility and Settings/Tutor/Scorer requirements
- `AGENTS.md` UI accessibility and Windows-first rules
- Current merged renderer routes and tests
- `reference/learn-to-vibe-code-prototype.html` for the chosen UI direction

## Allowed paths

- `tasks/X-07-accessibility-audit.md`
- `docs/audits/accessibility.md`
- `docs/handoff/X-07.md`

## Requirements

1. Audit only screens and behaviors already merged to current `main`.
2. Check keyboard reachability, visible focus, labels, escape/return behavior where applicable, mouse operation, narrow-width reflow, and reduced-motion handling.
3. Use no real keys or provider requests; synthetic or keyless states only.
4. Record each finding with screen, reproduction steps, expected behavior, observed behavior, and severity.
5. Do not edit UI or tests; propose separate, narrowly scoped follow-up tasks for confirmed gaps.

## Acceptance criteria

- The report covers the merged M0 Settings, Tutor, and Scorer surfaces that exist on the branch base.
- Every finding is reproducible and separates code-inspection concerns from runtime observations.
- The audit does not overlap or alter the active M1-05b UI worktree.

## Test plan

- Use existing accessibility tests and manual keyboard/mouse checks where the app can be launched.

## Out of scope

- UI fixes, new screens, real-key demo, or changes to prototype assets.
