# X-05: Document run, test, build, and package steps

**Milestone:** Cross-cutting hardening · **Lane:** Docs · **Owner:** Unassigned
**Size:** S · **Depends on:** none

## Goal

Give a developer a concise, accurate guide to install dependencies, run the app, run checks, build, and package it on Windows.

## Context

- `BUILD_PLAN.md` Definition of Done
- `AGENTS.md` Windows-first rules
- Root and desktop package scripts, CI workflows, and existing installer configuration

## Allowed paths

- `tasks/X-05-run-test-build-guide.md`
- `TASKS.md`
- `docs/run-test-build.md`
- `docs/handoff/X-05.md`

## Requirements

1. Verify every documented command against the current manifests or workflow.
2. Include prerequisites, a clean install command, development launch, lint, typecheck, test, build, Secretlint, and the known installer command if one exists.
3. Clearly label any packaging step that remains unverified; link to X-04 rather than claiming the installer works.
4. State that real-key demo execution is local, opt-in, synthetic-content-only, and not part of CI; do not disclose or request key values.
5. Keep the guide focused on running, testing, building, and packaging the existing app.

## Acceptance criteria

- A new contributor can follow the guide without guessing command names.
- Commands and caveats match the repository at the branch's base.
- No secrets, environment-file paths, or unsupported product instructions are included.

## Test plan

- Run the documented non-destructive commands that are practical for the task; compare command names with CI and package scripts.

## Out of scope

- Changing scripts, dependencies, product behavior, installer configuration, or the real-key demo.
