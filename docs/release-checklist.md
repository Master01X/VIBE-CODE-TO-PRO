# T-13 release checklist

**Summary:** 9 items verified; 7 areas verified by test; 3 owner-to-verify
items remain.

**Verdict: READY for owner review and merge (live-key checks pending).**

Results below were verified by the coordinator on `release/vibely-update` at
`c7ce775` on 2026-12-01. The test baseline on `main` (`1630b69`) was 442 tests.

## Verified

- [x] **Frozen install** — `corepack pnpm install --frozen-lockfile`: pass.
- [x] **Typecheck** — `corepack pnpm typecheck`: pass.
- [x] **Test run 1** — `corepack pnpm test`: 70 files, 562/562 tests passed.
- [x] **Test run 2** — `corepack pnpm test`: 562/562 tests passed.
- [x] **Build** — `corepack pnpm build`: pass; 88 local lesson files validated.
- [x] **Secret scan** — `corepack pnpm secret:scan`: pass.
- [x] **Lint** — ESLint passes and Prettier passes on all committed files.
      `corepack pnpm lint` in the owner's folder fails only because of the
      owner's untracked `AGENTS.md`, which is not part of the repository; this
      is not recorded as a plain lint pass.
- [x] **Manual startup and layout** — `corepack pnpm dev` opened the window
      maximized at full size (Windows bounds `-8,-8 1936x1048` on a
      `1920x1040` work area) and the layout fit.
- [x] **Curriculum phase counts** — Course screen counts optional lessons by
      phase: Workflow 6, Full-stack 13, Security 8, Tangles 8, Hosting 9,
      Pro and capstone 9.

## Verified by test

- [x] **Tutor behavior and T-03 New reply button** — `keeps the scrolled-up
position when a reply arrives`, `follows replies and streaming chunks
while near the bottom`, `scrolls to the bottom on send after the learner
has scrolled up`, `clicking the jump button scrolls to latest, hides it,
and does not steal input focus`, `keeps textarea focus through scrolling
and reply updates`, `keeps rapid follow-up replies in order under their
questions`, `ignores a prior request after cancellation and keeps safe
errors fixed`, and `keeps cancelled partial text but clears it when a new
question starts` in `apps/desktop/renderer/TutorPanel.test.tsx` and
      `apps/desktop/renderer/tutor-test.test.ts`. T-03 was owner-approved and
      built.
- [x] **Scorer behavior and limits** — `R1: a timed-out scorer request stops
after one attempt with the specific message`, `R5: the submission marker
never reaches diagnostics or the learner-facing error`, `T-06: scores a
300,000-character submission under the default daily limits`, and
      `T-06: fails at once when one request can never fit the daily token cap`
      in `apps/desktop/tests/ai-service-scorer.test.ts`; plus `shows the
specific scorer failure message: %s` in
      `apps/desktop/renderer/SpecPackInterviewScoring.test.tsx`.
- [x] **Course additions, placement, bridges, unlocks, and progress** —
      `validates every new lesson structure, rubric, tool reference, and
generated sample score`, `includes every approved bridge with an exact
label unlocked by that lesson`, `keeps the approved numeric position
while adding an optional lesson ID suffix`, `keeps the original tool and
Spec Pack unlock references unchanged`, `resolves every original unlock
coordinate to its required lesson`, `keeps every original locked and
passed state for progress through W8D3`, and `keeps optional lessons from
gating later required lessons` in `apps/desktop/tests/lesson-catalog.test.ts`,
      `apps/desktop/tests/lesson-placement.test.ts`, and
      `apps/desktop/renderer/lesson-progress.test.ts`. The catalog tests verify
      the protected 80 original lessons and all approved additions. The
      `Day N · Optional` label is verified by `keeps the first course day
available while locking later days` in
      `apps/desktop/renderer/CurriculumScreen.test.tsx`, not by clicking each
      new lesson during the walkthrough.
- [x] **T-04 test environment option A** — `jsdom` and `@testing-library/react`
      are exact-pinned desktop dev dependencies and tests select jsdom with
      `// @vitest-environment jsdom`; no runtime dependency was added.
- [x] **Tool audit and Markdown safety** — `docs/tools-check.md` records all
      46 learner-facing tools as working. Primary-action coverage is in
      `saves checklist, review, and manifesto changes for every Phase 1 tool`,
      `runs every Phase 2 exercise as a saved local simulation`, and the
      corresponding Phase 3–6 action tests in
      `apps/desktop/renderer/phase-tool-actions.test.tsx`, plus all nine
      cross-cutting tool tests in `ToolsScreen.test.tsx`. Markdown tests cover
      literal tags, inline code, sanitization, and links in
      `apps/desktop/renderer/MarkdownContent.test.tsx`.
- [x] **Settings and manual update-check contracts** — `loads the current app
version without checking for releases automatically`, `shows release
details and opens only the returned download URL`,
      `reports no release, rate limits, offline errors, and malformed release
data safely`, and `opens only allow-listed URLs from a trusted renderer`
      in `apps/desktop/renderer/settings-updates.test.tsx` and
      `apps/desktop/tests/update-check.test.ts`.
- [x] **Spec Pack and approved scope** — `renders a usable interview form and
explains required client context` and `renders saved tool replies with
literal HTML tag examples` in
      `apps/desktop/renderer/SpecPackAiConversation.test.tsx`, plus
      `routes Spec Pack to its project work areas without roadmap labels` in
      `apps/desktop/renderer/App.test.tsx`; these cover the unchanged Spec Pack
      conversation and navigation. Review confirmed the cleanup commits
      removed their targeted dead code; the changed bug fixes have focused
      regression tests above. Review of the release changes and manifests
      found no unapproved environment variables, dependencies, services, or
      permissions. Owner approvals and implementation decisions are recorded
      in `docs/decision-log.md`, with the merge, Windows distribution, and
      release publication decisions still open below.

The bridged lessons were not opened one by one in the app; they are verified
by the T-12 lesson-catalog tests listed above.

## Owner-requested additions

- [x] Startup window fix — commit `cb0351b`.
- [x] Tutor prompt-envelope tag removal — commit `a9e36aa`.
- [x] Tutor spacing — commit `2cd85be`.
- [x] Bonus resources section — commit `5dff0fe`.
- [x] Learner tool audit — `docs/tools-check.md`, 46/46 tools work.
- [x] Manual GitHub release check — commit `7e083ec`.
- [x] Markdown tag text rendering — commit `6b5b860`.
- [x] Spec Pack timeout and daily-cap error messages — commit `c49c05a`.

## Owner to verify with own key

Do not put a key, submission, or reply body in this checklist, logs, or
screenshots. Use only benign, non-sensitive test content.

- [ ] **Long Scorer submission (~200,000 characters)**
  1. Open the app and select **Settings**.
  2. Enter the owner's own key in **Scorer API key**, save it, and return to the
     curriculum.
  3. Open a lesson with scored practice and prepare a synthetic answer locally
     of roughly 200,000 characters, within the 320,000-character cap.
  4. Submit it for scoring.
  5. Confirm scoring reaches a terminal result without shortening the answer;
     record only the outcome and character count, not the text.
- [ ] **Live Tutor scroll, New reply button, and send**
  1. In **Settings**, save the owner's own key in **Tutor API key**.
  2. Open a lesson and its **Tutor** panel; send a benign question.
  3. While a reply arrives, scroll up and confirm the reading position stays in
     place.
  4. When **New reply ↓** appears, click it and confirm the view moves to the
     newest message.
  5. Send a second benign question and confirm the latest conversation content
     is in view. Record behavior only, not question or reply text.
- [ ] **Check for updates after publishing a release**
  1. Publish a GitHub Release in the public repository with a tag above
     `v0.1.0` and attach the Windows `.exe` installer.
  2. Open **Settings** and select **Check for updates**.
  3. Confirm the new version downloads in the background, that **Restart and
     install** appears in the status bar, and that it opens the installer after
     the app has closed; record only the outcome.

## Owner decisions

- [ ] Merge the PR into `main`.
- [ ] Run `dist:win`.
- [ ] Publish the GitHub Release.
