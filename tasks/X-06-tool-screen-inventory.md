# X-06: Inventory planned tool-screen states

**Milestone:** Cross-cutting hardening · **Lane:** Docs/QA · **Owner:** Unassigned
**Size:** S · **Depends on:** none

## Goal

Compare the tool screens named in the build plan with the current application and record which are implemented, clearly locked, or missing.

## Context

- `BUILD_PLAN.md` milestone and Definition-of-Done sections
- Current renderer routes, navigation, and screen components
- `reference/learn-to-vibe-code-prototype.html` as the selected visual reference

## Allowed paths

- `tasks/X-06-tool-screen-inventory.md`
- `docs/audits/tool-screen-inventory.md`
- `docs/handoff/X-06.md`

## Requirements

1. Derive the inventory only from screens explicitly in the build plan; do not add product scope.
2. For each planned screen, cite the plan section and the current route/component or the absence of one.
3. Classify each screen as implemented, clearly locked, or missing; distinguish observed behavior from code-inspection inference.
4. Record gaps as proposed follow-up tasks rather than implementing screens or changing UI.
5. Do not copy prototype code; use it only as a visual and behavioral reference.

## Acceptance criteria

- Every planned tool screen has one evidence-backed status.
- No missing screen is described as complete or safely locked without visible evidence.
- The report identifies the highest-priority follow-ups without introducing new features.

## Test plan

- Cross-check the inventory against `BUILD_PLAN.md` and the current navigation/routes.

## Out of scope

- UI implementation, design changes, new tools, or changes to shared contracts.
