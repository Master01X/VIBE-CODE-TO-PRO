# X-12 parity harness handoff (worker)

**Status:** not implemented. The Owner reassigned the X-12 slice C parity harness
to Copilot before coding began; this note preserves the investigation so the
Lead can build it without repeating setup work.

**Worktree/branch:** `x12-parity-harness` / `Master01X/x12-parity-harness`,
based on `origin/main` at `77eb85a`.

**Tree state:** only this file and a one-line pointer in `docs/handoff/LEAD.md`
changed. No harness, renderer, prototype, shared, IPC, or service files were
edited. No new dependencies.

## Dispatching task and staged acceptance

- Phase 1: a reusable harness that renders the canonical prototype reference and
  collects per-element DOM structure, exact class names, and computed styles at
  1280x800, 1024x640, and the narrow drawer viewport, with credential-free
  screenshot artifacts/baselines and a production-adapter seam.
- Staged acceptance (Owner revision): Stage 1 compares the production frame
  (#163/#164) and Settings (#165) at 1280x800 and 1024x640 with per-element DOM,
  class, and computed-style diffs plus side-by-side screenshots. Stage 2 adds
  the narrow drawer and remaining screens as they land. No PR is opened by this
  worker, and nothing merges before Lead review.

## Verified repository facts

- `reference/learn-to-vibe-code-prototype.html` is canonical. Its router runs
  `go(id)`, shows exactly one `section.view#v-<id>`, and accepts the hash route
  (`#settings` activates `#v-settings`). Frame chrome is
  `#shell > .top + .mid(#side + #stage) + .sbar + #bnav`; the Settings body is
  at lines 966-995. The footer `.pager`, “Prototype build” label, screen count,
  sample usage/key values, and fake window controls are prototype-only and must
  be reported as intentional differences, not parity failures.
- The static stylesheet breaks at 1101/1100, 901/900, and 720 px. The lesson
  player (`#v-p1`, shadow root) uses `@container(max-width:1000px)`, where the
  Brief/Tutor panes become overlay drawers (`.side.nf.open`), and
  `@container(max-width:600px)`, which hides the rail and widens drawers to
  88%/92%. A “narrow drawer” capture should therefore use a container width at
  or below 1000 px with `#bl`/`#tr` toggled `.open` in the shadow root.
- Extracted CSS already on main: `apps/desktop/renderer/prototype.css` (exact
  static `<style>`, checked by `scripts/extract-prototype-main-css.mjs
--check`), `prototype-player.css` (`@scope (.lesson-player)`), and
  `prototype-inline.css` with `docs/design/inline-style-map.json`. The renderer
  imports all three before `app.css` in `apps/desktop/renderer/main.tsx`.
- `electron@45.3.0` has no postinstall. `require('electron')` from
  `apps/desktop` lazily downloads the matching Chromium binary on first import;
  this was verified locally (binary present and launchable). CI implication: the
  first test that imports Electron downloads roughly 120 MB from the Electron
  CDN. `pnpm-workspace.yaml` needs no `allowBuilds` entry, and no new dependency
  is required to drive Chromium from a test.
- No DOM/CSS test engine exists in the repo today (no jsdom/happy-dom/Playwright
  install, no vitest browser provider). The only dependency-free route to real
  computed styles and layout is an Electron `BrowserWindow` driven from a
  `scripts/*.mjs` harness, matching the existing `scripts/*.mjs` + vitest
  pattern.

## Setup notes for the next owner

- The prototype links Google Fonts. Reference and production will only compare
  cleanly if the capture intercepts `fonts.googleapis.com` and serves local
  `@font-face` rules over `apps/desktop/node_modules/@fontsource/{inter,jetbrains-mono}/files`,
  which the renderer already bundles. Block every other remote request so no
  capture depends on the network. Do not copy prototype HTML/CSS/assets.
- `pnpm test` alone fails on a fresh worktree because `packages/shared/dist` is
  absent; CI runs typecheck before tests. Run
  `corepack pnpm typecheck` (or `build`) first.
- Add generated artifacts under a gitignored path (for example
  `parity-artifacts/`). Keep committed baselines small; screenshot PNGs are
  binary and count toward review noise, and Secretlint scans committed files.

## Suggested split against the 800 changed-line cap

A complete reference-capture, comparison, and side-by-side harness is roughly
800-1000 lines, so split it the same way the delivery is staged:

1. **C1 - reference capture + CI assertion (before #163-#165):**
   `scripts/parity/{config,capture,cli}.mjs`, `scripts/parity/parity.test.mjs`
   (validates the reference snapshot at all three viewports), the artifact
   ignore entry, and docs. Estimated 450-550 changed lines.
2. **C2 - production comparison + side-by-side:** adapter contract and
   registration, `scripts/parity/{compare,png}.mjs` (pure-Node PNG diff and
   composite), plus diff tests. Estimated 250-350 changed lines. Land it with
   the first production screen so intentional-difference lists are real.

Adapter seam to keep: each adapter returns a capture plan
(`{ id, label, resolve({ repoRoot, route, viewport }) -> { url | filePath,
activationScript?, waitForSelector? } }`). Reference uses the checked-in file
plus a hash route; production supplies its built renderer or preview URL. The
comparator must not hard-code production selectors.

## Checks run in this worktree (base `77eb85a`)

- `corepack pnpm install --frozen-lockfile`: passes.
- `corepack pnpm lint`: passes.
- `corepack pnpm typecheck`: passes.
- `corepack pnpm test`: 34 files / 264 tests pass.
- `corepack pnpm build`: passes.
- `corepack pnpm secret:scan`: passes.

## Left to do

Implement C1 then C2 as above, then wire the Stage 1 comparisons into the frame
and Settings PRs. No harness code exists yet, so nothing here needs reverting.
