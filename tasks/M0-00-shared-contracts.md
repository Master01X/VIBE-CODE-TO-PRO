# M0-00: Shared contracts

**Milestone:** M0 · **Lane:** Shared · **Owner:** GitHub Copilot
**Size:** M (1–2 days) · **Depends on:** ADR-001, M0-01 · **Branch:** `feat/M0-00-contracts`

## Goal

Create the shared, runtime-validated contracts that the Electron main process and renderer will consume for M0 foundations. Keep the package framework-neutral and document every public schema and IPC channel.

## Context (read these)

- `AGENTS.md` §§1–6
- `BUILD_PLAN.md` §§3, 5 (M0), and 6
- `TASKS.md` M0 sequencing note
- `TASK_MANAGEMENT.md` §§4–5
- `docs/adr/ADR-001-app-shell.md`
- `reference/course-plan.md` §§23, 25, 28

## Allowed paths

- `packages/shared/**`
- `apps/desktop/package.json`
- Root `package.json` and `pnpm-lock.yaml`
- `docs/contracts.md`, `docs/status.md`
- `tasks/M0-00-shared-contracts.md`, `TASKS.md`, `docs/handoff/M0-00.md`

## Requirements

1. Add a private `@learn-to-vibe-code/shared` workspace package, with Zod pinned to an exact registry-verified version. Export its TypeScript types and schemas; make it a desktop workspace dependency.
2. Define strict schemas and inferred types for:
   - **Score:** overall 0–100; 4–6 per-dimension scores; exactly two strengths and three gaps; one next action; `pass` at 70 or above and `revise` below 70. Provide a rubric-bound response schema so model dimension IDs must match the submitted rubric.
   - **Tutor:** the five plan modes, user/assistant messages, send/cancel requests, and stream delta/completion/failure events.
   - **Lesson/rubric/tool config:** stable M0 metadata and rubric dimensions with integer weights totaling 100. Keep detailed lesson steps/tabs/quiz for M1-00.
   - **Usage:** daily input/output tokens, request counts and estimated cost per AI role, aggregate totals, and nullable daily request/token caps.
   - **IPC:** typed request/response contracts for version, settings, key set/remove/test, Tutor send/cancel, Scorer submit, and usage. Include Tutor streaming as a main-to-renderer event. The Scorer response schema must bind to the parsed request rubric. Do not return or log raw keys; Scorer requests must reject any Tutor conversation fields.
3. Keep model identifiers as validated strings; do not hard-code unverified provider IDs. IPC error messages must be safe for renderer display and must not expose raw provider responses or secrets.
4. Add focused Vitest coverage for valid payloads, required bounds/cardinalities, score/verdict consistency and rubric matching, rubric weight totals, usage aggregation, safe error messages, and rejection of unexpected Tutor-history fields in Scorer submissions.
5. Add `docs/contracts.md` with schema invariants, TypeScript usage, IPC channel directions/payloads, security boundaries, and the explicit split between M0 lesson metadata and M1 lesson content.
6. Update root typecheck/build scripts so the shared package is validated and built before the desktop package; preserve existing commands and Windows compatibility.
7. Add `docs/status.md` summarizing completed work, current PR status, approved decisions, remaining Owner review items, and what is not yet implemented.

## Acceptance criteria

- [x] Shared package builds and exports runtime schemas plus inferred types.
- [x] All listed IPC channels and Tutor events have documented, tested Zod schemas.
- [x] Score, rubric, lesson/tool, Tutor, and usage invariants are enforced by schemas and focused tests.
- [x] Scorer submission input rejects Tutor messages and other unknown fields.
- [x] Rubric-bound Scorer response validation rejects mismatched dimension IDs; error messages are code-mapped and cannot carry arbitrary provider text.
- [x] The Scorer IPC response schema is created from the validated request, making rubric matching mandatory at that boundary.
- [x] `pnpm lint`, `pnpm typecheck`, `pnpm test`, `pnpm build`, and `pnpm secret:scan` pass on Windows.
- [x] No changes outside Allowed paths; references and lesson content remain untouched.
- [x] `docs/status.md` summarizes completed work, current review state, Owner attention items, and unbuilt scope.
- [ ] Owner reviews the shared API before merge because downstream tasks depend on these contracts.

## Test plan

- Run the focused shared-contract tests during implementation.
- Run all five root quality commands on Windows.
- Run `git diff --check` and audit changed paths against Allowed paths.
- Use only obvious fake values in tests; no real API keys or provider requests.

## Out of scope

- Electron IPC handlers/preload implementation, AI calls, settings UI, storage, lesson importer, and full M1 lesson content.
- Changing `BUILD_PLAN.md`, accepted ADRs, repository visibility, or branch protection.

## Notes

- M0-01 was intentionally merged before M0-00 under the Owner-approved sequencing exception recorded in `TASKS.md`.
- The contract shapes are a proposal for Owner review; do not merge until the Owner has reviewed the public API.
