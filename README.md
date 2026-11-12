# Learn to Vibe Code

Windows-first local desktop app for learning to build software by doing.

## Development setup

1. Install Node.js 24.21.0.
2. Enable Corepack, then install dependencies with `corepack pnpm install`.
3. Use `pnpm lint`, `pnpm typecheck`, `pnpm test`, and `pnpm build` before opening a pull request.
4. `pnpm secret:scan` checks the workspace for exposed credentials. The same scan runs before commits and in CI.

The app plan and source prototypes are in `BUILD_PLAN.md` and `reference/`. Reference assets are read-only and are not shipped as the application.
