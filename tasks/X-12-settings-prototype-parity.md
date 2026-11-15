# X-12: Settings and shared frame prototype parity

**Assigned:** OpenCode2 (Orca helper); dispatch after this brief is merged to main  
**Branch:** To be created by Orca in a separate worktree

## Goal

Replace the current Settings presentation with the selected prototype's exact
Settings view and make the app frame route-aware, preserving current behavior
and real service data. Keep this to one PR, within the repository's 800 changed
line limit.

## Canonical design sources

- Selected prototype: `reference/learn-to-vibe-code-prototype.html`, especially
  its inline `CSSTXT` stylesheet and `#v-settings` markup.
- The production renderer currently has `apps/desktop/renderer/app.css`; verify
  its selectors against the selected prototype and reuse the extracted base CSS
  and class mappings rather than inventing selectors or styling.
- `prototype/desktop-ui-skeleton.css` is explicitly labeled preparatory, not
  production; it is not a substitute for the selected prototype.
- `docs/design/visual-comparison.md` was not present on `main` at assignment
  time. Create it from the real comparison evidence if it remains absent; do
  not invent a baseline.

## Scope and constraints

- Implement the shared full-screen frame with prototype markup/classes: top bar,
  brand mark, route breadcrumb, real Tutor/Scorer status chips, Ctrl+K command
  palette button, icon rail and bottom controls, section navigation where
  applicable, stage, and status bar. Brief/Tutor panes are lesson-route only.
- Remove duplicate Brief/Tutor controls on non-lesson routes. Keep all existing
  navigation, command palette, keyboard behavior, and app-version behavior.
- Build the Settings section navigation and card layout from the prototype:
  Tutor key / Scorer key; Models / Usage and limits; Workspace / Shortcuts and
  input; Appearance and accessibility / Data; Updates.
- Preserve key test/save/replace/remove flows, masked-last-four display,
  Windows-protection note, real per-role usage, editable real model IDs, key
  help action, caps, estimated token usage, request-minute counts, warning
  switch, Settings preferences, and backup/import/export actions where those
  real services/settings already exist.
- Cap edits save on blur or Enter, with inline validation and a brief “Saved”
  confirmation; no separate Save button. Record this as an intentional decision.
- Use only real app state. Any unavailable setting or service (including
  Vim-style keys or update controls if not implemented) must be visibly disabled
  and labeled “Coming later”; do not fabricate values or behavior.
- Do not add CSS overrides, component-scoped styling, UI-library styling,
  contracts, services, IPC, or product features. Update affected selectors and
  tests while preserving all current behavior.
- Do not ship prototype-only captions, beige page margin, fake window controls,
  pager/footer screen-stepping buttons, “21 / 22”, “Prototype build”, sample
  streak/usage/key values, or sample `C:\Users\you\VibeCode`.
- Keep real credentials out of screenshots, tests, logs, fixtures, and PR text.
  Use synthetic fixtures only; no real network calls in CI.

## Verification and report

- Compare the selected prototype and production Settings/frame at 1280x800 and
  1024x640 using DOM structure, class names, and computed styles. Fix every
  discrepancy except the intentional removals and disabled/not-built states
  above; document any remaining unmatched items and why.
- Add Settings/frame parity tests: DOM structure/class snapshots and screenshot
  baselines, running in Windows CI. Reuse existing test infrastructure where
  possible; if absent, add only the smallest required test support.
- Run the focused tests and repository quality gates. Do not weaken or skip
  checks. Confirm the status bar reports the app's own version, not Electron's.
- Keep the PR under 800 changed lines and on this single Settings/frame task.
  If that cannot be met without violating parity or scope, stop and report a
  concrete split proposal rather than silently exceeding the limit.
- Include a before/after comparison report, intentional differences and
  unmatched items, the cap-save decision and any other judgment calls, and a
  checklist of each requirement marked followed or not followed.

## Follow-up screens

After X-12 merges, handle each existing non-lesson screen separately, one PR per
screen. X-13 through X-15 are separate board items and are not part of this PR.
