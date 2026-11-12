# M0-00: Shared contracts

**Milestone:** M0 · **Lane:** Shared · **Owner:** GitHub Copilot
**Size:** M (1–2 days) · **Depends on:** ADR-001, M0-01 · **Branch:** `feat/M0-00-contracts`

## Goal

Create strict, runtime-validated shared contracts for the Electron main process and renderer, including the requested usage, scoring, privacy, key, size, and IPC boundaries. Keep the package framework-neutral and document every public schema and channel.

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

1. Add the private `@learn-to-vibe-code/shared` workspace package with an exact Zod dependency, inferred TypeScript types, and a desktop workspace dependency.
2. Define separate Tutor and Scorer usage counters and daily request/token caps, plus a per-minute request-limit field. Token-count estimates must be flagged; defaults must be named constants. A role-limit helper must check only that role's usage.
3. Keep model score output free of total and verdict fields. Export one `computeScore` function that calculates the rubric-weighted total, rounds with documented behavior, and sets pass at 70 or above. Require short verbatim evidence excerpts, exactly one next action, bounded feedback, and adaptive strength/gap minimums at score extremes.
4. Separate renderer-safe public rubric data (dimension ID, name, description, weight) from private scoring prompts and anchor examples. Build Tutor lesson context by explicit allowlist; only public rubric shapes may cross renderer-facing contracts.
5. Trim API keys, reject internal whitespace, enforce a maximum, and accept unknown prefixes with a non-blocking warning. Responses and normalized validation errors must not expose more than a last-four-character suffix.
6. Cap Scorer submissions to fit a realistic compiled Week 4 Spec Pack containing eight tool outputs; document the character assumption and test a large fixture. Allow optional Tutor-only image attachments with MIME allowlist, count, per-image, and aggregate size caps. Scorer requests must reject attachments.
7. Keep IPC channel names and typed request/response/event schemas in one contract map. Every IPC envelope must include a schema version. Provide request/response validation helpers, request-ID-bound Tutor chunk/done/error/cancel events, and a named-method-only `PreloadApi` interface without a generic channel invoke method.
8. Use strict allowlisted input schemas, not `.omit`-based schemas. Add boundary tests proving Tutor rejects rubric data, Scorer rejects Tutor history, the Tutor context builder excludes private rubric data, and response schemas cannot carry a full key.
9. Document caps, scoring/rounding, public/private rubric separation, key behavior, and the IPC channel table in `docs/contracts.md`.
10. Keep runtime Electron main handlers and preload implementation in M0-02; M0-00 supplies their contract/interface and validation functions because those runtime files do not exist yet.
11. Update `docs/status.md`, this brief, and the handoff with completed work, accepted assumptions, validation results, and remaining Owner review.

## Acceptance criteria

- [x] Shared package builds and exports runtime schemas and inferred types.
- [x] Role-specific usage caps, counters, per-minute limits, estimated-token status, and named defaults are implemented and tested.
- [x] Model scores are computed from rubric weights; evidence, adaptive feedback cardinality, pass threshold, and rounding are tested.
- [x] Public/private rubric schemas are separated; Tutor builder and IPC boundary tests prevent private rubric leakage.
- [x] Key normalization, whitespace rejection, length, prefix warning, masked responses, and sanitized validation errors are tested.
- [x] Eight-output large Spec Pack fixture fits the documented Scorer character cap.
- [x] Tutor-only versioned image attachment contracts enforce allowlist/count/size limits; versioned IPC request, response, and event contracts are tested.
- [x] Named preload API type, main-process request/response validators, and request-ID-bound stream event variants are defined.
- [x] `docs/contracts.md` and `docs/status.md` reflect current contracts and M0-02 runtime integration boundary.
- [x] `pnpm lint`, `pnpm typecheck`, `pnpm test`, `pnpm build`, and `pnpm secret:scan` pass on Windows.
- [x] No changes outside Allowed paths; references and lesson content remain untouched.
- [ ] Owner reviews the updated shared API before merge.

## Test plan

- Run focused shared-contract tests during implementation.
- Run all five root quality commands on Windows.
- Run `git diff --check` and audit changed paths against Allowed paths.
- Use only obvious fake values in tests; no real API keys or provider requests.

## Out of scope

- Electron IPC handlers/preload implementation, AI calls, settings UI, storage, lesson importer, and full M1 lesson content.
- Changing `BUILD_PLAN.md`, accepted ADRs, repository visibility, or branch protection.

## Notes

- M0-01 was intentionally merged before M0-00 under the Owner-approved sequencing exception recorded in `TASKS.md`.
- The contract shapes are a proposal for Owner review; do not merge until the Owner has reviewed the public API.
- Default usage limits are 100 requests/day, 100,000 tokens/day, and 5 requests/minute per role. Images allow 4 items, 2 MiB each, 6 MiB total. Scorer submission cap is 320,000 characters, sized for eight outputs of up to 32,000 characters plus wrapper text.
