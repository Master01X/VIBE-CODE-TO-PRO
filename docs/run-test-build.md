# Run, test, build, and package on Windows

## Prerequisites

- Windows 10 or 11.
- Node.js 24.21.0. The root manifest supports Node `>=24.21.0 <25`.
- Corepack, which selects the repository-pinned pnpm 12.18.0.

Run commands below from the repository root in PowerShell.

## Install and launch

```powershell
corepack enable
corepack pnpm install --frozen-lockfile
corepack pnpm dev
```

The development command builds the workspace, rebuilds Electron's native
modules, and launches the desktop app.

## Checks and production build

```powershell
corepack pnpm lint
corepack pnpm typecheck
corepack pnpm test
corepack pnpm build
corepack pnpm secret:scan
```

`lint` includes the Prettier check. CI runs these checks on `windows-latest`
with Node 24.21.0 and pnpm 12.18.0.

## Windows installer

The desktop package defines `pack:win`, which runs electron-builder to create
an x64 NSIS installer. It writes `Vibely-Setup-${version}-x64.exe` under
`apps/desktop/release/`. The root `dist:win` script first runs the production
build, then invokes the desktop `pack:win` script.

These packaging commands are not run by agents and require the owner's
approval. Do not run `pack:win` or `dist:win` without that approval. The
development build is not an installer and does not verify installed-app
launch. See the [X-04 packaging audit](audits/windows-installer.md) and X-11
tracking.

## Real-key demo

The M0 real-key demo is an authorized, local-only opt-in check and is not part
of CI. Use only its synthetic fixture content and the approved local runbook
in [`gates/m0-foundations.md`](gates/m0-foundations.md). Do not put key values
in commands, logs, screenshots, or repository files. The M0 gate is currently
blocked; do not treat this guide as evidence that the demo passed.
