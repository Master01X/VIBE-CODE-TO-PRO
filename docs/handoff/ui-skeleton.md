# Handoff: desktop UI skeleton (preparatory prototype)

## Plan (written before coding)
- Review the incomplete prior pass: `prototype/desktop-ui-skeleton.html` + `desktop-ui-skeleton.css` (untracked, task incomplete).
- Fix class-name mismatches between HTML and CSS so every HTML class resolves to a stylesheet rule.
- Consolidate the duplicated inline `<style>` block into `desktop-ui-skeleton.css` as the single source of truth.
- Keep the deliverable a preparatory static HTML/CSS prototype only: no React/Electron/Tauri scaffold, no app shell choice, no manifest changes, no M0 work (ADR-001–004 not approved).
- Commit the skeleton, add this handoff report, advance the `Master01X/ui-skeleton-cline` branch ref, and attempt to push to `origin`.

## Summary
Finished the desktop UI skeleton prototype in `prototype/`. The skeleton renders a title bar (brand, subtitle, status tags, window controls), a shell with a rail navigation, a brief panel, a workspace (PRD draft placeholder), a tutor panel (chat + modes), and a status bar, using the dark design-token set from BUILD_PLAN.md §2 with a light-set system-theme override.

## What was done
- `desktop-ui-skeleton.html`:
  - `class="tag tag-ok"` → `class="tag ok"` and `class="tag tag-tut"` → `class="tag tu"` so the existing CSS selectors `.tag.ok` / `.tag.tu` match (previously they never matched because HTML used single hyphenated classes).
  - Removed the duplicated inline `<style>` block; those styles now live in the CSS file.
- `desktop-ui-skeleton.css`:
  - Added standalone `.muted { color: var(--mu); }` (HTML uses a standalone `muted` class; CSS previously only scoped it under `.panel-head .muted`).
  - Added `.dot-ok { color: var(--ok); }` and `.dot-tu { color: var(--tu); }`.
  - Added `.accent-text { color: var(--ac); font-weight: 700; }` and `.primary-key { font-family: "JetBrains Mono", monospace; }`.
- Committed the skeleton as `f217135` (`feat(prototype): finish desktop UI skeleton`).
- Created this handoff report.

## What was found
- Prior pass left both prototype files untracked (`git status`: `?? prototype/`) and never committed, so the task was incomplete.
- HTML/CSS class mismatches meant status dots/tags and the accent/muted/primary-key text would render unstyled.
- No `package.json`/workspace scripts exist at root; no lint/typecheck/test/build gate to run (content/prototype-only task, consistent with prior C2 handoffs).
- `AGENTS.md`, `BUILD_PLAN.md`, and `TASK_MANAGEMENT.md` referenced by the brief do not exist in this worktree (they lived in the original `D:\VIBE CODE PRO\` environment). Proceeded from the CSS comments ("Design tokens: BUILD_PLAN.md §2") and the established handoff/commit convention of prior tasks (C2-01…C2-06).

## What is left
- Push branch `Master01X/ui-skeleton-cline` to `origin` (attempted below; network/auth may be unavailable in this worktree).
- Open a PR to `main` if push succeeds and the review process requires it.

## Files modified
- `prototype/desktop-ui-skeleton.html` (new, committed in f217135)
- `prototype/desktop-ui-skeleton.css` (new, committed in f217135)
- `docs/handoff/ui-skeleton.md` (this file)

## Acceptance criteria
- [x] HTML classes resolve to CSS selectors (tag ok/tu, dot-ok/dot-tu, muted, accent-text, primary-key).
- [x] No duplicated inline styles; `desktop-ui-skeleton.css` is the single stylesheet.
- [x] Standalone static HTML/CSS prototype; no framework, no app shell, no manifest changes, no M0.
- [x] Skeleton committed (`f217135`) plus this handoff report.
- [ ] Branch pushed to `origin` and PR opened (network/auth dependent).

## Blockers
- `Master01X/ui-skeleton-cline` is checked out in another worktree (`C:/Users/DoubleM/orca/workspaces/VIBE-CODE-TO-PRO/ui-skeleton-cline`), so it cannot be checked out here; branch ref will be advanced with `git branch -f` instead (both worktrees share commit c0a42cf, so no history is lost).
- Push/PR may be blocked if network or GitHub auth is unavailable in this worktree.
