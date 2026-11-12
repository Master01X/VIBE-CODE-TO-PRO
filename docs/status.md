# Project status

- **Updated:** 2026-11-13
- **Repository:** `Master01X/VIBE-CODE-TO-PRO` (private)
- **Overall:** planning/reference setup and the M0 toolchain are complete. Shared contracts are implemented in PR #78 and await the Owner's review. The production app has not been built yet.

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
- Defined strict lesson metadata, tool configuration, weighted rubric, Score, Tutor message/stream, usage meter, and typed IPC contracts.
- Bound Scorer response validation to the parsed submission's rubric. Scorer inputs reject Tutor history; Tutor context excludes the rubric.
- Key-setting responses expose masked metadata only. IPC errors use fixed, code-mapped messages instead of provider text.
- Added `docs/contracts.md`. PR #78 is open; both Windows CI checks pass, and an independent review's findings were resolved. Owner review of the public API is still required before merge.

## Approved product decisions

- **App shell:** Electron with a React/TypeScript renderer; privileged services belong in the main process.
- **AI models:** Tutor = Nemotron 3.5 Super VL; Scorer = Nemotron 3.5 Lightning. Provider model IDs and current availability must still be verified before wiring the AI service.
- **Terminal:** PowerShell is the Windows default; Git Bash equivalents may be taught where useful.
- **Execution safety:** real terminal/Git work is confined to the learner workspace; risky lessons use guided simulation.
- **M0 sequencing exception:** M0-01 scaffold was intentionally merged before M0-00 contracts so contracts could use the toolchain. M0-00 still precedes dependent implementation work.
- ADR-005 through ADR-008 (Git distribution, content updates, later platforms, backup/sync) remain proposals, not accepted v1 requirements.

## Items for Owner attention

Review the contract choices in PR #78, especially:

- Daily request/token caps currently apply to combined Tutor and Scorer usage; `null` means no cap.
- Rubrics require 4–6 dimensions with integer weights totaling 100; a score of 70 passes.
- The key-setting contract rejects keys shorter than 8 characters and returns only the last four characters.
- Tutor message, history, draft, and Scorer submission lengths have explicit limits in the schemas.

No NVIDIA API key, account, or external access is needed for this review. Real-key checks are reserved for the Owner at the M0 gate.

## Not built yet

- Production Electron shell, hardened preload bridge, and React app frame.
- Local SQLite storage, migrations, key vault, redaction, and secrets scanner utilities.
- NVIDIA Tutor/Scorer service, streaming, score validation in the service, usage enforcement, and keyless/offline queue.
- Settings UI, lesson player, content importer, and any production replacement for the HTML prototype.
- Week 1 is present as reference content; it has not yet been imported into the lesson engine.

## Next steps

1. Owner reviews and approves or requests changes on PR #78; merge the shared contracts only after that review.
2. Continue M0 with the hardened Electron shell and app frame, then SQLite, key vault, AI services, Settings, and graceful failure behavior according to `TASKS.md`.
3. Pass the M0 gate before beginning the M1 lesson engine and Week 1 importer.
