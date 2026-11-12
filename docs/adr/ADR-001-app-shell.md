# ADR-001: App Shell

**Status:** Accepted
**Date:** 2026-11-13
**Owner decision:** Electron

## Context

The app is a Windows-first local desktop product. It needs a main process that can safely own local services and Windows-backed key storage while keeping Node.js and secrets out of the renderer.

## Options

- **Electron:** mature desktop runtime with `safeStorage`, hardened renderer controls, and broad Windows tooling.
- **Tauri:** smaller runtime footprint, but would require a Rust service layer and a different secure-storage integration.

## Decision

Use Electron with a React/TypeScript renderer. The main process owns AI calls, secret storage, filesystem access, and other privileged operations. The renderer uses only a typed preload bridge.

## Consequences

- Electron's `contextIsolation`, `sandbox`, and `nodeIntegration: false` settings are mandatory.
- The renderer receives only masked key metadata and typed results, never full API keys.
- Windows packaging and tests must validate the hardened shell.
