# M0-05: Secure key vault

**Milestone:** M0 · **Lane:** Service · **Owner:** OpenCode
**Size:** M · **Depends on:** M0-02, M0-04 · **Branch:** feat/M0-05-key-ipc

## Goal

Implement encrypted local storage for Tutor and Scorer keys, main-process-only key IPC, safe redaction, and a secret-scanning utility. No key may reach the renderer, logs, database, or exports.

## Context (read these)

- `AGENTS.md`
- `BUILD_PLAN.md` §3, §5 (M0-05), and §6
- `docs/contracts.md`
- `packages/shared/src/ipc.ts`
- `packages/shared/src/common.ts`
- `apps/desktop/main/index.ts`
- `apps/desktop/main/security.ts`
- `apps/desktop/preload/index.cts`
- `docs/handoff/M0-02.md`
- `docs/handoff/M0-04.md`

## Allowed paths

- `apps/desktop/main/**`
- `apps/desktop/tests/**`
- `tasks/M0-05-key-vault.md`
- `docs/handoff/M0-05.md`
- `TASKS.md`

## Forbidden paths

- `packages/shared/**`, `packages/db/**`, `packages/content/**`, and all prototype/reference files
- `apps/desktop/preload/**` and `apps/desktop/renderer/**`
- Any file not listed under Allowed paths
- Real API keys or other secrets

## Requirements

1. Use Electron's built-in `safeStorage` for both roles. Store only encrypted bytes, in a separate vault file under `app.getPath('userData')`; do not store key fields or ciphertext in SQLite, exports, or backups. Never fall back to plaintext if encryption is unavailable. Use temporary directories and a fake `safeStorage` adapter in tests.
2. Implement `keys:set` and `keys:remove` using the frozen IPC contract and the existing named preload methods. Validate requests and responses with the shared helpers, authorize only the local renderer frame, and return only `MaskedKey` metadata (last four characters and prefix warning). Do not modify shared contracts or expose raw keys to the renderer.
3. Implement `keys:test` as a main-process handler that accepts only the role, reads that role's key from the vault, and delegates to an injected connection-test hook. Until M0-06 supplies a real provider check, the production hook must return a fixed safe `provider_error`; never report a fake successful test or make a network request in this task.
4. Add a `redact()` helper that replaces configured key values and recognizable `nvapi-` tokens with a fixed redaction marker, and a scanner that reports only whether a secret was found (never the secret itself). Do not add a logger or export feature; provide helpers for M0-06 and future backup code.
5. Normalize all key-validation and vault errors to fixed safe messages. Do not log IPC inputs, provider errors, filesystem content, or raw keys. Malformed vault data and unavailable encryption must fail explicitly without disclosing contents.
6. Add tests for encryption-unavailable failure, encrypted persistence/reload, no plaintext on disk, role-specific set/remove, last-four-only responses, prefix warnings, invalid-key safe errors, authorized/unauthorized IPC senders, the injected test hook, redaction, and secret scanning. Use only the obvious fake key `nvapi-TEST-000`.
7. M0-05 requires an independent security review of the completed diff before marking the task done. Do not handle or request real keys.

## Acceptance criteria

- [ ] Keys persist only in Electron-encrypted form under the app's user-data directory; there is no plaintext fallback or DB/export storage.
- [ ] Renderer-facing IPC only returns masked key metadata and fixed safe errors; unauthorized senders are rejected.
- [ ] `keys:test` uses the injectable hook and cannot return success until M0-06 provides the real check.
- [ ] Redaction and secret scanning never return full key values and have focused tests.
- [ ] Lint, typecheck, tests, build, Secretlint, and the independent security review pass.

## Test plan

- Unit tests use fake `safeStorage` and isolated temporary directories; no test writes a key into the real user-data directory.
- Run `corepack pnpm lint`, `typecheck`, `test`, `build`, and `secret:scan`.
- Verify Electron 45.3.0 can use `safeStorage` without logging or exposing a test key.

## Out of scope

- Real NVIDIA connection checks, AI requests, Settings UI, exports/backups, and any shared-contract changes.

## Dependency note

M0-04 (#95–#97), M0-02 (#90), and the vault/redaction layer (#98) are merged. This PR completes the IPC-handler layer. Run the independent security review on the completed M0-05 diff before marking the task done.
