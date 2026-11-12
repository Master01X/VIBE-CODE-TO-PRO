# M0-01: Scaffold the pnpm monorepo and CI

**Milestone:** M0 · **Lane:** Shared (Lead-owned root toolchain) · **Owner:** GitHub Copilot
**Size:** M (≤1 day) · **Depends on:** ADR-001 · **Branch:** `feat/M0-01-scaffold`

## Goal

Create the Windows-first pnpm workspace and its quality gates so contract and app work can typecheck, lint, test, build, and scan for secrets from a reproducible baseline.

## Context (read these)

- `BUILD_PLAN.md` §3, §5 M0, §6
- `AGENTS.md` §1–§5
- `TASKS.md` M0 sequencing note
- `docs/adr/ADR-001-app-shell.md`
- `reference/README.md` (read-only policy)

## Allowed paths

- Root toolchain files: `package.json`, `pnpm-workspace.yaml`, `pnpm-lock.yaml`, `.npmrc`, `.nvmrc`, `.gitignore`, `.gitattributes`, TypeScript/ESLint/Prettier/Secretlint configuration
- `.github/workflows/**`
- `.husky/**`, `scripts/**`, root `README.md`
- `apps/desktop/package.json`, `apps/desktop/tsconfig*.json`, `apps/desktop/src/**`
- `packages/*/package.json` only if required to define the workspace
- `tasks/M0-01-scaffold.md`, `TASKS.md`, `docs/handoff/M0-01.md`

## Forbidden paths

- `packages/shared/**` contract source, except a package manifest if strictly needed
- Existing lesson content under `packages/content/lessons/**`
- `prototype/**`, `reference/**`, prior handoffs, or any unrelated course files
- Electron/React product features, AI calls, database code, keys, or IPC contracts
- Any file not listed under Allowed paths

## Requirements

1. Pin Node to major 24 for local guidance and Windows CI. Pin Corepack's pnpm version to `12.18.0`; commit the lockfile.
2. Use exact versions for the approved toolchain packages: TypeScript `6.0.3`, ESLint `10.14.0`, `@eslint/js` `10.0.1`, `typescript-eslint` `8.72.2`, Prettier `3.10.0`, Vite `8.3.8`, Vitest `5.1.0`, `@types/node` `24.19.2`, Secretlint `13.1.0`, `@secretlint/secretlint-rule-preset-recommend` `13.1.0`, and Husky `9.1.7`. Do not add product dependencies.
3. Configure pnpm workspaces for `apps/*` and `packages/*`, strict TypeScript defaults, ESLint, Prettier, Vitest, and repeatable `lint`, `typecheck`, `test`, `build`, and `secret:scan` scripts.
4. Configure a GitHub Actions workflow on `windows-latest` for pull requests and pushes to `main` and `feat/**`. The feature-branch push trigger lets the newly introduced workflow run before its first merge. Install with the frozen lockfile and run every required quality command.
5. Add a pre-commit Secretlint hook and run the same secret scan in CI. Keep reports masked; do not add real credentials or weaken detection to make examples pass.
6. Configure LF line endings and ignore generated output, dependencies, and local secret files without hiding `.env.example`.
7. Leave all lesson, prototype, reference, and existing course files unchanged. Do not change repository visibility. The Owner authorized proceeding without branch protection; keep the work on this feature branch and use the normal PR workflow.
8. M0-01 runs before M0-00 under the Owner-approved exception recorded in `TASKS.md`; M0-00 still precedes dependent implementation work.

## Acceptance criteria

- [x] `pnpm install --frozen-lockfile` succeeds on Node 24.
- [x] `pnpm lint`, `pnpm typecheck`, `pnpm test`, `pnpm build`, and `pnpm secret:scan` all exit successfully on Windows.
- [ ] GitHub Actions runs those same checks on `windows-latest`.
- [x] A staged credential-like test fixture is rejected by the pre-commit hook without exposing its value in output.
- [x] The worktree diff changes only Allowed paths; existing lessons and read-only references remain unchanged.

## Test plan

- Install via Corepack and pnpm using the committed lockfile.
- Run all five scripts locally.
- Verify the pre-commit scan using a temporary fake credential fixture; remove it before committing.
- Inspect the GitHub Actions workflow and confirm the Windows job uses the frozen lockfile.

## Out of scope

- Electron shell, React UI, shared contracts, lesson import, SQLite, AI services, or any user-facing feature.
- Making the repository public or changing branch protection.

## Risks / notes

- TypeScript `6.0.3` is supported by the selected `typescript-eslint` peer range; Vitest `5.1.0` requires Vite `8.x`.
- Secretlint scans must not print matched secret values. Keep the prototype and course sources unchanged if a sample triggers detection; investigate and document the exact false positive rather than editing the source.
- Root configuration is Lead-owned under `AGENTS.md`; this task is therefore assigned to the Lead as a Shared-lane exception to the Service lane label in the build plan.
