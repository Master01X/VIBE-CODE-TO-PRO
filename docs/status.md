# Project status

- **Updated:** 2026-11-13
- **Repository:** `Master01X/VIBE-CODE-TO-PRO` (private)
- **Overall:** Build kit and M0 toolchain are complete. Shared contracts are in PR #78 and await Owner review. The production app has not been built yet.

## What this project is

Learn to Vibe Code is planned as a local-first Windows desktop learning app. Each lesson combines a short brief, an interactive workspace, live Tutor coaching, and a separate Scorer that returns structured feedback. `BUILD_PLAN.md` is the product source of truth; `TASKS.md` is the task board.

## Work completed

### Build kit and references — merged PR #76

- Added the build plan, task workflow, ADRs, and project guidance.
- Preserved the course plan, UI prototypes, original CSS, UI board, and Week 1 lesson source under `reference/`.
- References are read-only source material. The HTML prototype is not the production app.
- The repository remains private. The Owner authorized work to proceed without branch-protection setup; visibility was not changed.

### Monorepo scaffold and CI — merged PR #77

- Added a pnpm workspace, strict TypeScript, ESLint, Prettier, Vitest, Secretlint, and a Husky pre-commit scan.
- Added the minimal desktop workspace and Windows GitHub Actions quality workflow.
- Pinned Node 24.21.0 and pnpm 12.18.0.
- Validation and Windows CI passed.

### Shared contracts — open PR #78

- Added `@learn-to-vibe-code/shared` with Zod 4.6.7 and inferred TypeScript types.
- Added role-independent usage limits and counters, estimated-token status, a per-minute limit, and role-only limit checking.
- Separated public rubric fields from private prompts/examples; Tutor context uses an explicit allowlist.
- Added model-output and computed-score shapes, weighted score calculation, verbatim evidence excerpts, and adaptive feedback minimums.
- Added trimmed/masked key handling with non-blocking prefix warnings and fixed validation errors.
- Added a 320,000-character Scorer submission cap, a documented eight-output fixture assumption, Tutor-only bounded image attachments, versioned IPC envelopes, validation helpers, and a named `PreloadApi` interface.
- Updated `docs/contracts.md`, this status file, the M0-00 task brief, and its handoff. Runtime preload and main-process handler integration remain M0-02 work.
- Local lint, typecheck, tests (13), build, Secretlint, and `git diff --check` pass for this update. Both Windows GitHub Actions quality checks also passed on commit `cd0f92f`.
- PR #78 remains open. Owner review of the updated public API is required before merge.

## Approved product decisions

- **App shell:** Electron with a React/TypeScript renderer; privileged services belong in the main process.
- **AI models:** Tutor = Nemotron 3.5 Super VL; Scorer = Nemotron 3.5 Lightning. Provider model IDs and current availability must still be verified before wiring the AI service.
- **Terminal:** PowerShell is the Windows default; Git Bash equivalents may be taught where useful.
- **Execution safety:** real terminal/Git work is confined to the learner workspace; risky lessons use guided simulation.
- **M0 sequencing exception:** M0-01 scaffold was intentionally merged before M0-00 contracts so contracts could use the toolchain. M0-00 still precedes dependent implementation work.
- ADR-005 through ADR-008 (Git distribution, content updates, later platforms, backup/sync) remain proposals, not accepted v1 requirements.

## Contract assumptions for Owner review

- Each role defaults to 100 requests/day, 100,000 tokens/day, and 5 requests/minute. Daily caps can be independently set to `null` for unlimited use.
- Scores round to the nearest integer via `Math.round`; a rounded score of 70 passes. At 30 or below, strength feedback is optional; at 90 or above, gap feedback is optional.
- Scorer submissions cap at 320,000 characters, sized for eight outputs of up to 32,000 characters each plus headings/context.
- Tutor accepts up to four JPEG/PNG/WebP images at 2 MiB each and 6 MiB total.
- The `PreloadApi` contract is in M0-00; the actual preload bridge and main-process handlers are scheduled for M0-02.

## Not built yet

- Production Electron shell, hardened preload bridge, and React app frame.
- Local SQLite storage, migrations, key vault, redaction, and secrets scanner utilities.
- NVIDIA Tutor/Scorer service, streaming, score validation in the service, persisted usage enforcement, and keyless/offline queue.
- Settings UI, lesson player, content importer, and any production replacement for the HTML prototype.
- Week 1 is present as reference content; it has not yet been imported into the lesson engine.

## Next steps

1. Owner reviews and approves or requests changes on PR #78; merge the shared contracts only after that review.
2. Continue M0 with the hardened Electron shell and app frame, then SQLite, key vault, AI services, Settings, and graceful failure behavior according to `TASKS.md`.
3. Pass the M0 gate before beginning the M1 lesson engine and Week 1 importer.
