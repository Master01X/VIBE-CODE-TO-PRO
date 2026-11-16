# M0-12c: Complete M0 Exposure-Audit Coverage

**Milestone:** M0 · **Lane:** Service · **Owner:** OpenCode (Orca helper) · **Size:** S

**Depends on:** M0-12, X-03 · **Branch:** `fix/m0-12c-exposure-audit`

## Goal

Close the M0-12 runtime exposure-audit coverage gap so the demo audit inspects
every in-scope source and recognizes the repository's NVIDIA token shape without
printing or persisting matched content, secrets, or paths.

## Context

- `AGENTS.md` §3 and `docs/HELPER_BRIEF.md`
- `tasks/M0-12-local-demo-runner.md` (requirement 9)
- `apps/desktop/scripts/exposure-audit.mjs`
- `docs/audits/m0-real-key-demo.md`

## Allowed paths

- `apps/desktop/scripts/exposure-audit.mjs`
- `apps/desktop/tests/exposure-audit.test.ts`
- `tasks/M0-12c-exposure-audit.md`
- `docs/handoff/M0-12c.md`
- `docs/audits/m0-real-key-demo.md`
- `docs/gates/m0-foundations.md`
- `TASKS.md`

## Requirements

1. Scan tracked, untracked, ignored, and nested working-tree files, including
   `.env*` files and `node_modules`, while still skipping only the explicitly
   designated Owner environment file and Git metadata.
2. Scan staged/index blobs and reachable Git-history object content.
3. Detect supplied exact values and the repository's long `nvapi-` token shape.
4. Report only fixed pass/fail categories; never expose matched content, secret
   values, or paths in the public audit result.
5. Keep audit failures fail-closed, including Git and filesystem errors.
6. Add synthetic tests for NVIDIA-pattern detection, exact-value detection,
   environment-file and `node_modules` coverage, staged-index content, and
   reachable Git-history content.

## Out of scope

- Running the real-key demo or reading the designated Owner key file.
- Reading or modifying Cline's `err.txt` or `out.txt`.
- Changing the audit's public result shape or application behavior.

## Acceptance criteria

- [ ] A synthetic secret in a nested ignored `.env*` file fails the audit.
- [ ] A synthetic secret in a nested ignored `node_modules` file fails the audit.
- [ ] A synthetic long NVIDIA-shaped token fails the audit, while short
      documented placeholders remain allowed.
- [ ] A secret that exists only in the staged index or an older reachable commit
      fails the audit.
- [ ] The public detailed result contains only `passed` and a fixed category.
- [ ] Focused tests and the repository gates pass; no real secret is read.
