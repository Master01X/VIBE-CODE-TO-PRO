# X-01: Add the App Build Kit and Reference Assets

**Milestone:** Owner prep · **Lane:** Lead · **Owner:** GitHub Copilot
**Size:** M (documentation and reference assets)
**Depends on:** Owner approval of ADR-001 through ADR-004
**Branch:** `docs/X-01-build-kit-reference-assets`

## Goal

Copy the approved build instructions and read-only design/course references into the repository so future tasks can follow the app plan without relying on machine-specific paths.

## Allowed paths

- `AGENTS.md`, `BUILD_PLAN.md`, `TASK_MANAGEMENT.md`, `TASKS.md`
- `.clinerules`, `.github/copilot-instructions.md`
- `docs/adr/**`, `docs/handoff/X-01.md`, `docs/BRANCH_PROTECTION_SETUP.md`
- `tasks/X-01-build-kit-reference-assets.md`
- `reference/**`

## Requirements

1. Copy the build kit from `D:\VIBE CODE PRO\For the agent`.
2. Record the Owner-approved ADR decisions and keep ADR-005 through ADR-008 explicitly pending.
3. Keep the lesson prototype, UI board, stylesheet, course plan, and Week 1 sources under `reference/`; do not modify those assets.
4. Include the Week 1 Markdown sources under `reference/week-1` for the M1 importer.
5. Link the original source CSS as a read-only reference, not a replacement product stylesheet.
6. Copy the branch-protection setup instructions into `docs/BRANCH_PROTECTION_SETUP.md`; do not weaken the required gate.

## Acceptance criteria

- [x] Unchanged build-kit files and copied references match their supplied source files; `TASKS.md` contains only the approved decision and dependency updates.
- [x] The UI board contains all 24 referenced screens.
- [x] Week 1 day 1 through day 7 are present in `reference/week-1`.
- [x] The app plan, lesson prototype, provided prototype, UI-board HTML/CSS, and course plan are present under `reference/`.
- [x] Owner-approved ADR decisions are recorded; remaining decisions stay pending.
- [x] No application code or reference source is modified.

## Test plan

- Compare source and copied file hashes (excluding the intentionally updated task board).
- Count the UI-board screen sections and Week 1 lesson files.
- Check whitespace in authored files and run `git diff --check`.
- No application test runner applies to reference-only changes.
