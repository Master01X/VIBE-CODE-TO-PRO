# M0-03: App frame from prototype

**Milestone:** M0 · **Lane:** UI · **Owner:** Cline (Lead-assigned UI worker)
**Size:** M · **Depends on:** M0-01, M0-02 · **Branch:** feat/M0-03-frame-final

## Goal

Implement the React desktop frame in the Electron renderer, matching the supplied prototype's exact dark visual system and the M0-03 layout. This is the foundation for the Settings and Week 1 lesson UI tasks.

## Context (read these)

- `AGENTS.md`
- `BUILD_PLAN.md` §3 and §5 (M0-03)
- `docs/adr/ADR-001-app-shell.md`
- `packages/shared/src/ipc.ts`
- `tasks/M0-02-electron-shell.md`
- Prototype: `D:\VIBE CODE PRO\VIBE-CODE-TO-PRO\prototype\learn-to-vibe-code-prototype.html`
- Exact app stylesheet extracted from the prototype's `CSSTXT`: `C:\Users\DoubleM\.copilot\session-state\a67c4a2a-de23-4d72-9c29-4a6d2c201822\files\prototype-shadow.css`

## Allowed paths

- `apps/desktop/renderer/**`
- `apps/desktop/main/index.ts` (only renderer build-path glue)
- `apps/desktop/package.json`
- `apps/desktop/tsconfig.json`
- `apps/desktop/tsconfig.renderer.json`
- `package.json`
- `pnpm-lock.yaml`
- `tasks/M0-03-app-frame.md`
- `docs/handoff/M0-03.md`
- `TASKS.md`

## Forbidden paths

- `packages/shared/**`, `packages/content/**`, and all prototype/reference files
- Any file not listed under Allowed paths
- Real API keys or secrets

## Requirements

1. Reimplement the frame in React/TypeScript. Do not copy the prototype's HTML or JavaScript; keep the supplied prototype read-only.
2. Use the extracted `CSSTXT` as the visual source: retain its dark palette, typography, 34px toolbar, 56px rail, 304px Brief pane, flexible Workspace, 344px Tutor pane, 28px status bar, and container-query breakpoints. Adapt selectors only as required for the production renderer and record any adaptation in the handoff.
3. Use the named `window.learnToVibeCode` preload API only. Display the app version using `getAppVersion` and a versioned IPC envelope. Do not use a generic channel invocation, Node/Electron imports, remote fonts, or renderer-side secrets.
4. Implement working rail selection and Brief/Tutor pane controls. `Ctrl+B` toggles Brief and `Ctrl+J` toggles Tutor. Narrow-window overlays must be dismissible by Escape and remain keyboard accessible.
5. Keep the requested prototype theme dark-only. The Owner chose this because the supplied app CSS has no light palette; do not invent one. Bundle the exact named fonts locally to preserve the prototype appearance under the shell CSP.
6. Preserve visible focus, semantic labels, reduced-motion support, and avoid horizontal overflow. At narrow widths, interactive targets must remain usable by touch.
7. Leave all features that require M0-04 through M0-08 services out of this task; do not add fake Tutor, key, or scoring results.

## Acceptance criteria

- [ ] Electron launches the React frame with the prototype layout and exact dark tokens.
- [ ] The status bar shows the version returned by the named preload method; safe error UI appears if the call fails.
- [ ] Rail selection, pane toggles, keyboard shortcuts, Escape dismissal, and narrow overlays work.
- [ ] No Node/Electron globals or generic IPC methods are exposed to the renderer.
- [ ] Keyboard and responsive behavior have focused tests; the app builds and passes lint, typecheck, tests, build, and Secretlint.

## Test plan

- Unit tests for shortcut/pane state transitions.
- Renderer tests for accessible controls and version/error states.
- Run `corepack pnpm lint`, `typecheck`, `test`, `build`, and `secret:scan`.
- Launch the Electron app and verify wide and narrow layouts.

## Approved dependencies

The Lead checked the npm registry and approved exact versions: `react@19.3.1`, `react-dom@19.3.1`, `@types/react@19.3.0`, `@types/react-dom@19.3.0`, `@fontsource/inter@5.3.0`, and `@fontsource/jetbrains-mono@5.3.0`. Reuse root `vite@8.3.8`; do not add other dependencies without approval.

## Out of scope

- Settings/key management, database persistence, Tutor/Scorer services, lesson content rendering, and scoring UI; those have separate dependent tasks.
- Light theme; no matching palette exists in the source prototype.
