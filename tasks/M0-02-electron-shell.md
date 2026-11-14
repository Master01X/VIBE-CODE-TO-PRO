# M0-02: Hardened Electron shell

**Milestone:** M0 · **Lane:** Service · **Owner:** OpenCode
**Size:** M (1–2 days) · **Depends on:** M0-00, M0-01 · **Branch:** `feat/M0-02-shell`

## Goal

Create the minimal runnable Electron shell with security defaults, a strict renderer boundary, and a typed named-method preload bridge. This is the first production app runtime; it must not load or ship either standalone HTML prototype.

## Context

- `AGENTS.md` and `TASK_MANAGEMENT.md`
- `BUILD_PLAN.md` §§3, 5 (M0-02), 6, and 8
- `docs/adr/ADR-001-app-shell.md`
- `docs/contracts.md`
- `packages/shared/src/ipc.ts`
- User-supplied design source (read-only): `D:\VIBE CODE PRO\VIBE-CODE-TO-PRO\prototype\learn-to-vibe-code-prototype.html`

## Allowed paths

- `apps/desktop/**`
- Root `package.json` and `pnpm-lock.yaml`
- `TASKS.md`
- `tasks/M0-02-electron-shell.md`
- `docs/handoff/M0-02.md`

## Requirements

1. Add the minimum Electron runtime and scripts needed to run the desktop app on Windows; pin any new dependency exactly and preserve the existing workspace scripts.
2. Keep privileged code in `apps/desktop/main/**`, preload code in `apps/desktop/preload/**`, and renderer files in `apps/desktop/renderer/**`.
3. Configure `BrowserWindow` with `contextIsolation: true`, `nodeIntegration: false`, `sandbox: true`, and a local preload path. Disable insecure content and deny untrusted navigation/window creation.
4. Acquire an Electron single-instance lock and focus the existing window on a second launch.
5. Apply a strict Content Security Policy in development and production. Keep development-only allowances narrowly scoped and do not use `unsafe-eval`.
6. Expose only named preload methods; never expose `ipcRenderer`, generic `invoke(channel)`, Node APIs, or secrets. Validate main-process IPC requests/responses using the shared contracts where implemented.
7. Leave the user prototype and reference CSS untouched; M0-03 will implement the React UI from those exact source styles. Do not copy the deleted UI skeleton.
8. Add tests for window security settings, navigation denial, single-instance behavior where testable, and renderer isolation from Node/Electron APIs.

## Acceptance criteria

- [ ] `corepack pnpm dev` launches a native Electron window on Windows.
- [ ] The renderer has no Node integration or direct Electron API access; a test proves this.
- [ ] Context isolation, sandboxing, CSP, external navigation, and second-instance behavior are enforced and tested.
- [ ] The preload surface contains only explicitly named methods.
- [ ] `corepack pnpm lint`, `typecheck`, `test`, `build`, and `secret:scan` pass.
- [ ] No changes outside Allowed paths; references remain byte-identical.
- [ ] `docs/handoff/M0-02.md` records implementation, test output, and any remaining limitations.

## Out of scope

- React app frame and prototype-derived CSS (M0-03).
- Settings, key vault, SQLite, AI services, lesson importer/player, and Week 1 content integration.
- Packaging/signing, auto-update, telemetry, and modifying reference assets.
