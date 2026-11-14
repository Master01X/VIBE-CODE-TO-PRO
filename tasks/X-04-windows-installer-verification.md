# X-04: Verify clean Windows installer packaging

**Milestone:** Cross-cutting hardening · **Lane:** CI/Service · **Owner:** Unassigned
**Size:** S · **Depends on:** none

## Goal

Verify that a clean checkout can build the Windows installer, install it, and start the app. Record exact commands and results; do not infer success from a development build.

## Context

- `BUILD_PLAN.md` Definition of Done and M0/M1 gate sections
- `AGENTS.md` Windows-first rules
- Root and desktop package scripts and the existing installer configuration

## Allowed paths

- `tasks/X-04-windows-installer-verification.md`
- `docs/handoff/X-04.md`
- `docs/audits/windows-installer.md`

## Requirements

1. Use a clean Orca worktree based on current `main`.
2. Identify the repository's existing Windows packaging command; do not invent or silently change one.
3. Run the clean-checkout install, build, installer, install, and launch steps on Windows and record exact commands and outcomes.
4. Use no demo keys, no real provider requests, and no environment-file access.
5. If any step fails or is not supported by the current repository, record the exact blocker and propose a separate scoped follow-up; do not change product or packaging code in this verification task.

## Acceptance criteria

- The report distinguishes successful development build from verified installer build/install/start.
- Every result is backed by command output or a reproducible manual observation.
- No claim of Definition-of-Done packaging completion is made if any step is unverified.

## Test plan

- Clean Windows checkout: install dependencies with the repository's frozen-lockfile command, run required build checks, create the installer, install, and launch.

## Out of scope

- Real-key demo, provider calls, packaging fixes, new dependencies, or product changes.
