# M1-02: Safe Markdown renderer

**Milestone:** M1 · **Lane:** UI · **Owner:** OpenCode (Owner-authorized UI-lane reassignment)
**Size:** S · **Depends on:** M0-03 · **Branch:** feat/M1-02-markdown

## Goal

Add a reusable renderer for local lesson Markdown that supports the prototype's content features while sanitizing embedded HTML and unsafe links.

## Context (read these)

- `AGENTS.md`
- `BUILD_PLAN.md` §5 (M1-02) and §6
- `docs/contracts.md`
- `tasks/M1-02-markdown.md`
- `apps/desktop/renderer/App.tsx`
- `apps/desktop/renderer/app.css` (`.doc` styles)
- `apps/desktop/renderer/App.test.tsx`

## Allowed paths

- `apps/desktop/renderer/**`
- `apps/desktop/package.json`
- `pnpm-lock.yaml`
- `tasks/M1-02-markdown.md`
- `docs/handoff/M1-02.md`
- `TASKS.md`

## Forbidden paths

- `packages/shared/**`, `packages/content/**`, and all prototype/reference files
- Electron main/preload code
- Any file not listed under Allowed paths

## Requirements

1. Add a reusable `MarkdownContent` React component accepting Markdown source as a string. Keep it independent of the current empty workspace; M1-03 will decide where to mount it.
2. Use maintained Markdown parsing and sanitization libraries. Registry versions were checked: `react-markdown@10.1.0`, `remark-gfm@4.0.1`, `rehype-raw@7.0.0`, and `rehype-sanitize@6.0.0`. Add only the dependencies this implementation needs.
3. Render GitHub-flavored tables, fenced code, blockquotes, and the HTML `<details>/<summary>` pattern used by lesson content. Extend the sanitizer schema narrowly for `details` and `summary` and only the required safe `open` attribute; retain the sanitizer's safe defaults for all other tags and attributes.
4. Do not use `dangerouslySetInnerHTML` or the prototype's hand-written parser. Reject script/event-handler injection, unsafe URL schemes, and active embedded content through sanitization.
5. Reuse the existing `.doc` styles in `renderer/app.css`; add only the small Markdown-specific style adjustments needed for rendered `pre/code` markup.
6. Add focused tests proving the required Markdown features render and injected `<script>`, event handlers, and `javascript:` links cannot execute. Use the existing Vitest/React server-rendering pattern unless the task needs a stronger DOM assertion.

## Acceptance criteria

- [ ] Tables, fenced code, quotes, and safe details/summary blocks render.
- [ ] Dangerous HTML, event handlers, and unsafe links are removed or rendered inert.
- [ ] No raw HTML injection API or ad hoc Markdown parser is used.
- [ ] Lint, typecheck, tests, build, and Secretlint pass.

## Test plan

- Add focused tests beside the renderer implementation.
- Run `corepack pnpm lint`, `typecheck`, `test`, `build`, and `secret:scan`.

## Out of scope

- Mounting content in `App`, loading lessons, routing, or lesson-player UI.
- Changing any prototype file or shared/content contracts.

## Dependency note

This worktree is based on the open M0-03 branch. If opening a PR, target `feat/M0-03-app-frame`; do not merge. The base branch is itself stacked on the open M0-02 PR.
