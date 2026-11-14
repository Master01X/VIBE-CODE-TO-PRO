# X-08: Verify first-run, Settings, and keyless flows

**Milestone:** Cross-cutting hardening · **Lane:** UI/QA · **Owner:** Unassigned
**Size:** S · **Depends on:** none

## Goal

Verify the existing first-run, Settings, and keyless user flows using current fake-only tests and local UI behavior.

## Context

- `BUILD_PLAN.md` M0 first-run, Settings, and keyless requirements
- `AGENTS.md` secret-handling rules
- Existing M0-07 and M0-08a handoffs, renderer tests, and main-process IPC tests

## Allowed paths

- `tasks/X-08-keyless-flow-verification.md`
- `docs/audits/keyless-flow-verification.md`
- `docs/handoff/X-08.md`

## Requirements

1. Verify app startup without configured keys, Settings navigation, keyless Tutor/Scorer states, and safe connection-failure presentation using existing fakes or tests.
2. Confirm any displayed key metadata is masked; use only obvious synthetic test values if needed.
3. Make no real provider requests and never read or inspect an environment file or environment variables.
4. Record exact test names or manual steps and results; identify missing coverage without changing source or tests.
5. Propose separate follow-up tasks for confirmed gaps.

## Acceptance criteria

- Each required keyless flow has reproducible evidence.
- The report does not imply the real-key demo or M0 gate passed.
- No secret material or real learner content is used.

## Test plan

- Run focused existing renderer and IPC tests for keyless states; launch the app locally only if the existing setup supports safe fake-only behavior.

## Out of scope

- Real-key testing, network calls, edits to product code, and changes to shared contracts.
