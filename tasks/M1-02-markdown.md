# M1-02: Safe Markdown renderer

**Milestone:** M1 · **Lane:** UI · **Owner:** GitHub Copilot (Lead, direct implementation)
**Size:** M (written waiver) · **Depends on:** M0-GATE, M0-03 · **Branch:** `Master01X/m1-02-markdown-renderer`

## Goal

Add a reusable renderer for local lesson Markdown that supports the prototype's
content features while sanitizing embedded HTML and unsafe links.

## Context

- `AGENTS.md`
- `BUILD_PLAN.md` §5 (M1-02) and §6
- `docs/contracts.md`
- `apps/desktop/renderer/app.css` (`.doc` styles)
- `apps/desktop/renderer/App.tsx` and existing renderer test conventions
- The earlier PR #82 was closed without merging; its reviewed task scope is
  retained here, but implementation and validation must be repeated on current
  main.

## Allowed paths

- `apps/desktop/renderer/MarkdownContent.tsx`
- `apps/desktop/renderer/MarkdownContent.test.tsx`
- `apps/desktop/renderer/app.css`
- `apps/desktop/package.json`
- `pnpm-lock.yaml`
- `tasks/M1-02-markdown.md`
- `docs/handoff/M1-02.md`
- `TASKS.md` (M1-02 row only)

## Requirements

1. Add a reusable `MarkdownContent` component accepting Markdown source as a
   string. Keep it independent of the current empty workspace; M1-03 owns
   mounting and placement.
2. Use maintained Markdown parsing and sanitization libraries. The Lead
   approves exact pins `react-markdown@10.1.0`, `remark-gfm@4.0.1`,
   `rehype-raw@7.0.0`, and `rehype-sanitize@6.0.0`; registry metadata confirmed
   each version is available before implementation.
3. Render GFM tables, fenced code, blockquotes, and lesson `<details>/<summary>`
   blocks. Extend the sanitizer narrowly for `details[open]` while retaining
   safe defaults except resource-loading `img` and `source` elements, which must
   be removed to keep lesson rendering local and prevent automatic remote fetches.
4. Do not use `dangerouslySetInnerHTML`, `innerHTML`, `eval`, or an ad hoc
   Markdown parser. Sanitize raw HTML and unsafe URLs before React renders it.
5. Reuse the existing `.doc` styles; add only the code-block adjustments needed
   for React Markdown's `<pre><code>` markup.
6. Add focused tests for required Markdown features and inert handling of
   scripts, event handlers, unsafe URL schemes, and active embedded content.

## Acceptance criteria

- Tables, fenced code, blockquotes, and safe details/summary blocks render.
- Dangerous HTML, event handlers, unsafe links, and active embedded content
  cannot execute.
- Rendering untrusted lesson HTML does not automatically request remote images
  or media.
- No raw HTML injection API or ad hoc Markdown parser is used.
- Lint, typecheck, tests, build, and Secretlint pass.

## Test plan

- Add focused tests beside the renderer implementation.
- Run `corepack pnpm lint`, `corepack pnpm typecheck`, `corepack pnpm test`,
  `corepack pnpm build`, and `corepack pnpm secret:scan`.

## Out of scope

- Mounting content in `App`, loading lessons, routing, or lesson-player UI.
- Changing any prototype/reference file or shared/content contract.
- External-link opening behavior; links remain in the current document.

## Dependency and integration notes

- M0-GATE and M0-03 are complete, so this task is unblocked.
- M1-02 is intentionally independent of M1-01; it accepts a Markdown string and
  can merge to main without waiting for the content loader PR.
- The previous PR #82 was closed without merge. This is a new, main-based PR;
  do not revive the old branch or PR.
- The package additions are Lead-approved, limited to the four required exact
  pins, and recorded here because project policy requires approval for new
  dependencies.
- **Written size waiver:** the transitive records for the four required
  renderer/sanitizer packages add about 1,000 lines to `pnpm-lock.yaml`, putting
  the complete task over the 800-line PR guideline. The lockfile additions are
  required to satisfy the maintained-library and sanitization requirements;
  no unrelated dependency updates are included.
