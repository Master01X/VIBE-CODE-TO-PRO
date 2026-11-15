# X-03: NVIDIA Token Secret Scan

**Milestone:** M0 · **Lane:** CI/Service · **Owner:** GitHub Copilot (Lead) · **Size:** S · **Claimed:** 2026-11-15 12:16 +08

**Depends on:** M0-01 · **Branch:** `fix/X-03-nvidia-secret-scan-lead`

## Goal

Close the verified false negative where the current Secretlint setup accepts an NVIDIA-style token, and prevent ignored environment files from being staged accidentally.

## Context

- `AGENTS.md` §2.5
- `BUILD_PLAN.md` §5 (M0-01), §6
- `.gitignore`
- `.husky/pre-commit`
- `.secretlintrc.json`
- `docs/handoff/LEAD.md`

## Allowed paths

- `.husky/pre-commit`
- `apps/desktop/scripts/**`
- `apps/desktop/tests/**`
- `tasks/X-03-nvidia-secret-scan.md`
- `docs/handoff/X-03.md`
- `TASKS.md`

## Requirements

1. Add an explicit staged-file detector for recognizable long `nvapi-` tokens; preserve the existing Secretlint scan.
2. Reject a staged `.env*` path by filename without opening or reading its contents.
3. Scan staged index blobs, not unstaged worktree contents. Never scan or read any demo environment file.
4. Report only file path and line number; never include a match, context, masked fragment, key suffix, or source line.
5. Test detection with a clearly synthetic long token and verify short documented placeholders such as `nvapi-TEST-000` do not fail.
6. Do not add a dependency or alter checks to get green. No external network calls.

## Acceptance criteria

- The fake long token is rejected by the pre-commit check with no token text in output.
- An attempted staged `.env*` file is rejected without opening its contents.
- Existing Secretlint and repository quality gates remain unchanged and pass.

## Implementation status

- Added `apps/desktop/scripts/check-staged-secrets.mjs` and called it before the unchanged Secretlint command in `.husky/pre-commit`.
- The detector rejects staged `.env*` filenames before requesting any index blob; it never opens or reads those files.
- Other staged content is loaded only with `git cat-file blob :<path>`. The detector reports matching paths and line numbers only; the threshold excludes short placeholders.
- Focused scanner tests and all repository gates pass locally; see `docs/handoff/X-03.md`.
