# T-13 release checklist

Every result is intentionally unverified. Run the automated checks and
walkthrough on the release branch at T-13; do not treat this draft as release
evidence.

## Automated checks

- [ ] **Frozen install** — Verification: from the repository root, run
      `corepack pnpm install --frozen-lockfile`. Result: not run yet: run at T-13 by
      the coordinator.
- [ ] **Lint** — Verification: run `corepack pnpm lint` from the repository
      root. Result: not run yet: run at T-13 by the coordinator.
- [ ] **Typecheck** — Verification: run `corepack pnpm typecheck` from the
      repository root. Result: not run yet: run at T-13 by the coordinator.
- [ ] **Test run 1** — Verification: run `corepack pnpm test` from the
      repository root; record pass count and duration, and compare the count with
      the T-01 baseline (62 files, 442 tests). Result: not run yet: run at T-13 by
      the coordinator.
- [ ] **Test run 2** — Verification: run `corepack pnpm test` a second time
      from the repository root; record pass count and duration, and compare the
      count with the T-01 baseline (62 files, 442 tests). Result: not run yet: run
      at T-13 by the coordinator.
- [ ] **Build** — Verification: run `corepack pnpm build` from the repository
      root. Result: not run yet: run at T-13 by the coordinator.
- [ ] **Secret scan** — Verification: run `corepack pnpm secret:scan` from the
      repository root. Result: not run yet: run at T-13 by the coordinator.

## Tutor chat items

- [ ] **Near-bottom follow, including streaming** — Verification: manually
      open a lesson Tutor panel, send a message, and observe whether the view
      follows incoming streamed content while already near the bottom. Result: not
      run yet.
- [ ] **Position retained while scrolled up** — Verification: manually open a
      lesson Tutor panel, scroll above the newest message while a reply arrives,
      and confirm the reading position does not jump. Result: not run yet.
- [ ] **Send returns to bottom** — Verification: manually scroll up in a lesson
      Tutor conversation, send a follow-up, and confirm the newest conversation
      content is brought into view. Result: not run yet.
- [ ] **Reply order; late and cancelled replies ignored** — Verification:
      exact tests `keeps rapid follow-up replies in order under their questions`
      and `ignores a prior request after cancellation and keeps safe errors fixed`
      in `apps/desktop/renderer/tutor-test.test.ts`. Result: not run yet.
- [ ] **Error state follows the T-01 decision** — Verification: exact test
      `clears a streamed partial reply when the active request errors` in
      `apps/desktop/renderer/tutor-test.test.ts`; confirm cancellation retains and
      labels partial content, while a new question clears it. Result: not run yet.
- [ ] **Focus retained** — Verification: manually keep keyboard focus in the
      Tutor composer while a reply streams and confirm focus does not move.
      Result: not run yet.
- [ ] **T-03 New reply button is approved and built** — Verification: manually
      scroll up, allow unseen reply content to arrive, click **New reply ↓**, and
      confirm the view jumps to the newest message. Owner approval is recorded in
      `docs/decision-log.md`. Result: not run yet.
- [ ] **History storage and cap unchanged** — Verification: exact tests
      `restores a lesson conversation after the Tutor panel is reopened` and
      `limits each saved conversation to the latest 100 messages` in
      `apps/desktop/renderer/tutor-history.test.ts`. Result: not run yet.
- [ ] **T-04 environment option A** — Verification: manually inspect the
      approved test setup: jsdom and `@testing-library/react` are exact-pinned
      desktop dev dependencies, selected per test file with
      `// @vitest-environment jsdom`; no runtime dependency is added. Result: not
      run yet.

## Scorer items

Decision-log reference: the T-05 diagnosis records timeout retries and a
full-submission repair after length-only validation failures. The T-06 decision
sets `SCORER_REQUEST_TIMEOUT_MS = 120_000`, makes scorer timeouts non-retryable,
and approves this learner-facing message: “Scoring took longer than 2 minutes
and was stopped. Your answer was not shortened. Please try again in a moment.”
The T-05 pre-fix worst case was about 362 seconds (six attempts, including a
repair); the intended T-06 timeout is 120 seconds per scorer request. T-06/T-07
behavior remains pending their merge.

- [ ] **T-05 root cause recorded and T-06 aligned** — Verification: compare the
      root cause and evidence in `docs/decision-log.md` with the merged T-06 change
      and approved timeout decision above. Result: not run yet.
- [ ] **Long answer scored in full** — Verification: after T-06/T-07 merge,
      submit an approximately 200,000-character synthetic answer and confirm
      scoring completes without shortening or resending the full submission.
      Result: pending T-06/T-07 merge.
- [ ] **Fast timeout and approved message** — Verification: after T-06/T-07
      merge, confirm a scorer request stops at the 120-second timeout and shows the
      exact approved message above; check the owner-verification procedure below
      if a slow request can be reproduced. Result: pending T-06/T-07 merge.
- [ ] **Over-long fields do not cause a full re-request; evidence stays an
      exact excerpt** — Verification: exact test `accepts a longer exact evidence
excerpt from a detailed practice submission` in
      `apps/desktop/tests/ai-service-scorer.test.ts`, plus after T-06/T-07 merge
      confirm length-only failures do not resend the full submission. Result:
      pending T-06/T-07 merge.
- [ ] **Usage, caps, and warnings intact** — Verification: exact tests
      `enforces the Scorer request cap without touching the Tutor cap` and
      `enforces the Scorer daily token cap` in
      `apps/desktop/tests/ai-service-scorer.test.ts`, and
      `warns by default before sending long requests` in
      `apps/desktop/renderer/request-warning-settings.test.ts`. Result: not run yet.
- [ ] **No submission text in logs** — Verification: exact test `R5: the
submission marker never reaches diagnostics or the learner-facing error` in
      `apps/desktop/tests/ai-service-scorer.test.ts`. Result: not run yet.

## Course items

- [ ] **TOPIC-1 — Logs, alerts, and incident diagnosis** — File:
      `packages/content/lessons/week-11/day-7-optional.md`. Verification: exact
      test `validates every new lesson structure, rubric, tool reference, and
generated sample score` in `apps/desktop/tests/lesson-catalog.test.ts`; also
      open the lesson, build its rubric, and score it in the manual walkthrough.
      Result: not run yet.
- [ ] **TOPIC-2 — Test an AI-written change** — File:
      `packages/content/lessons/week-06/day-5-optional.md`. Verification: exact
      test `validates every new lesson structure, rubric, tool reference, and
generated sample score` in `apps/desktop/tests/lesson-catalog.test.ts`; also
      open the lesson, build its rubric, and score it in the manual walkthrough.
      Result: not run yet.
- [ ] **TOPIC-3 — Read and repair an existing codebase** — File:
      `packages/content/lessons/week-10/day-7-optional.md`. Verification: exact
      test `validates every new lesson structure, rubric, tool reference, and
generated sample score` in `apps/desktop/tests/lesson-catalog.test.ts`; also
      open the lesson, build its rubric, and score it in the manual walkthrough.
      Result: not run yet.
- [ ] **TOPIC-4 — AI costs, rate limits, and token budgets** — File:
      `packages/content/lessons/week-09/day-7-optional.md`. Verification: exact
      test `validates every new lesson structure, rubric, tool reference, and
generated sample score` in `apps/desktop/tests/lesson-catalog.test.ts`; also
      open the lesson, build its rubric, and score it in the manual walkthrough.
      Result: not run yet.
- [ ] **TOPIC-5 — Accessibility verification for AI-generated UI** — File:
      `packages/content/lessons/week-07/day-5-optional.md`. Verification: exact
      test `validates every new lesson structure, rubric, tool reference, and
generated sample score` in `apps/desktop/tests/lesson-catalog.test.ts`; also
      open the lesson, build its rubric, and score it in the manual walkthrough.
      Result: not run yet.
- [ ] **TOPIC-6 — Maintain, back up, and retire a shipped app** — File:
      `packages/content/lessons/week-11/day-8-optional.md`. Verification: exact
      test `validates every new lesson structure, rubric, tool reference, and
generated sample score` in `apps/desktop/tests/lesson-catalog.test.ts`; also
      open the lesson, build its rubric, and score it in the manual walkthrough.
      Result: not run yet.
- [ ] **TOPIC-7 — Choose and switch AI tools by task** — File:
      `packages/content/lessons/week-12/day-2-optional.md`. Verification: exact
      test `validates every new lesson structure, rubric, tool reference, and
generated sample score` in `apps/desktop/tests/lesson-catalog.test.ts`; also
      open the lesson, build its rubric, and score it in the manual walkthrough.
      Result: not run yet.
- [ ] **TOPIC-8 — Human collaboration and handoff** — File:
      `packages/content/lessons/week-12/day-5-optional.md`. Verification: exact
      test `validates every new lesson structure, rubric, tool reference, and
generated sample score` in `apps/desktop/tests/lesson-catalog.test.ts`; also
      open the lesson, build its rubric, and score it in the manual walkthrough.
      Result: not run yet.
- [ ] **BRIDGE-1 — W5D3, Prompt Notepad** — File:
      `packages/content/lessons/week-05/day-3.md`; tool unlock target: W5D3.
      Verification: exact test `includes every approved bridge with an exact label
unlocked by that lesson` in `apps/desktop/tests/lesson-catalog.test.ts`.
      Result: not run yet.
- [ ] **BRIDGE-2 — W1D7, Assumption Hunter** — File:
      `packages/content/lessons/week-01/day-7.md`; tool unlock target: W1D7
      (retargeted from W1D6). Verification: exact test `includes every approved
bridge with an exact label unlocked by that lesson` in
      `apps/desktop/tests/lesson-catalog.test.ts`. Result: not run yet.
- [ ] **BRIDGE-3 — W1D7, Hallucination Spotter** — File:
      `packages/content/lessons/week-01/day-7.md`; tool unlock target: W1D7
      (retargeted from W1D4). Verification: exact test `includes every approved
bridge with an exact label unlocked by that lesson` in
      `apps/desktop/tests/lesson-catalog.test.ts`. Result: not run yet.
- [ ] **BRIDGE-4 — W1D7, Manifesto Editor** — File:
      `packages/content/lessons/week-01/day-7.md`; tool unlock target: W1D7.
      Verification: exact test `includes every approved bridge with an exact label
unlocked by that lesson` in `apps/desktop/tests/lesson-catalog.test.ts`.
      Result: not run yet.
- [ ] **BRIDGE-5 — W3D7, Git Playground** — File:
      `packages/content/lessons/week-03/day-7.md`; tool unlock target: W3D7.
      Verification: exact test `includes every approved bridge with an exact label
unlocked by that lesson` in `apps/desktop/tests/lesson-catalog.test.ts`.
      Result: not run yet.
- [ ] **BRIDGE-6 — W3D7, Debug Lab** — File:
      `packages/content/lessons/week-03/day-7.md`; tool unlock target: W3D7.
      Verification: exact test `includes every approved bridge with an exact label
unlocked by that lesson` in `apps/desktop/tests/lesson-catalog.test.ts`.
      Result: not run yet.
- [ ] **BRIDGE-7 — W3D7, Data and API Lab** — File:
      `packages/content/lessons/week-03/day-7.md`; tool unlock target: W3D7.
      Verification: exact test `includes every approved bridge with an exact label
unlocked by that lesson` in `apps/desktop/tests/lesson-catalog.test.ts`.
      Result: not run yet.
- [ ] **BRIDGE-8 — W6D3, Checkpoint history** — File:
      `packages/content/lessons/week-06/day-3.md`; tool unlock target: W6D3.
      Verification: exact test `includes every approved bridge with an exact label
unlocked by that lesson` in `apps/desktop/tests/lesson-catalog.test.ts`.
      Result: not run yet.
- [ ] **BRIDGE-9 — W6D5, Build Loop Tracker** — File:
      `packages/content/lessons/week-06/day-5.md`; tool unlock target: W6D5.
      Verification: exact test `includes every approved bridge with an exact label
unlocked by that lesson` in `apps/desktop/tests/lesson-catalog.test.ts`.
      Result: not run yet.
- [ ] **BRIDGE-10 — W6D5, Diff Reviewer** — File:
      `packages/content/lessons/week-06/day-5.md`; tool unlock target: W6D5.
      Verification: exact test `includes every approved bridge with an exact label
unlocked by that lesson` in `apps/desktop/tests/lesson-catalog.test.ts`.
      Result: not run yet.
- [ ] **BRIDGE-11 — W6D5, Handoff Notes Generator** — File:
      `packages/content/lessons/week-06/day-5.md`; tool unlock target: W6D5.
      Verification: exact test `includes every approved bridge with an exact label
unlocked by that lesson` in `apps/desktop/tests/lesson-catalog.test.ts`.
      Result: not run yet.
- [ ] **BRIDGE-12 — W6D5, Test Writer** — File:
      `packages/content/lessons/week-06/day-5.md`; tool unlock target: W6D5.
      Verification: exact test `includes every approved bridge with an exact label
unlocked by that lesson` in `apps/desktop/tests/lesson-catalog.test.ts`.
      Result: not run yet.
- [ ] **BRIDGE-13 — W9D2, Secrets Scanner** — File:
      `packages/content/lessons/week-09/day-2.md`; tool unlock target: W9D2.
      Verification: exact test `includes every approved bridge with an exact label
unlocked by that lesson` in `apps/desktop/tests/lesson-catalog.test.ts`.
      Result: not run yet.
- [ ] **BRIDGE-14 — W5D2, Spec Pack** — File:
      `packages/content/lessons/week-05/day-2.md`; tool is always unlocked.
      Verification: exact test `includes every approved bridge with an exact label
unlocked by that lesson` in `apps/desktop/tests/lesson-catalog.test.ts`.
      Result: not run yet.
- [ ] **BRIDGE-15 — W8D7, Full-stack design** — File:
      `packages/content/lessons/week-08/day-7.md`; phase unlock point: W8D7.
      Verification: exact test `includes every approved bridge with an exact label
unlocked by that lesson` in `apps/desktop/tests/lesson-catalog.test.ts`.
      Result: not run yet.
- [ ] **Placement option A** — Verification: exact test `keeps the approved
numeric position while adding an optional lesson ID suffix` in
      `apps/desktop/tests/lesson-placement.test.ts`; compare the placement with
      `docs/decision-log.md`. Result: not run yet.
- [ ] **Original lesson IDs** — Verification: exact test `loads all originals
and approved lessons with unique IDs and typed positions` in
      `apps/desktop/tests/lesson-catalog.test.ts`; confirm the protected original
      set remains 80 files. Result: not run yet.
- [ ] **Unlock targets** — Verification: exact tests `keeps the original tool
and Spec Pack unlock references unchanged` and `resolves every original
unlock coordinate to its required lesson` in
      `apps/desktop/tests/lesson-catalog.test.ts`. Result: not run yet.
- [ ] **Saved progress** — Verification: exact tests `keeps every original
locked and passed state for progress through W8D3` in
      `apps/desktop/tests/lesson-catalog.test.ts` and `keeps optional lessons from
gating later required lessons` in `apps/desktop/renderer/lesson-progress.test.ts`.
      Result: not run yet.

## Scope items

- [ ] **Spec Pack chat and unrelated screens unchanged** — Verification:
      compare the T-13 diff with the approved scope and manually inspect the Spec
      Pack chat and unrelated screens. Result: not run yet.
- [ ] **Dead code removed with commits** — Verification: inspect the T-13
      cleanup commits and their changed-file diffs. Result: not run yet.
- [ ] **Bugs fixed with commits and tests** — Verification: inspect each bug-fix
      commit and its linked test evidence. Result: not run yet.
- [ ] **No unapproved env variables, dependencies, services, or permissions**
      — Verification: inspect the release diff, manifests, environment
      configuration, and permission declarations against approved decisions.
      Result: not run yet.
- [ ] **Decision log complete** — Verification: compare implemented decisions
      and owner approvals with `docs/decision-log.md`; record any remaining open
      decision. Result: not run yet.

## Manual walkthrough (T-13 section 3)

Run `corepack pnpm dev` from the repository root. Do not enter or use an API
key. In the curriculum, open the listed week and day, select the lesson, and
check that the lesson renders, its named tool appears, and that tool's locked
or unlocked state matches the bridge record above. Repeat for every listed new
and bridged lesson; do not run the real-key demo runner.

- [ ] **Launch without a key** — Verification: run `corepack pnpm dev`, leave
      both key fields empty, and confirm the app opens. Result: not run yet.
- [ ] **Open each new and bridged lesson** — Verification: using the launch
      steps above, visit TOPIC-1 through TOPIC-8 and BRIDGE-1 through BRIDGE-15 at
      their listed week/day positions; inspect rendering, tool names, and locked
      or unlocked states. Result: not run yet.
- [ ] **Curriculum Optional label** — Verification: in the curriculum screen,
      inspect each approved TOPIC lesson placement and confirm it is marked
      **Optional** and does not gate later required lessons. Result: not run yet.

## Owner to verify with own key

These are real-AI checks for the owner only. Use the app's Settings screen to
enter the owner's own key in the appropriate labeled field; do not put a key,
submission, or reply body in this checklist, logs, or screenshots.

- [ ] **Long scorer submission (~200,000+ characters)** — Verification:
  1. Open the app and select **Settings**.
  2. Enter the owner's own key in **Scorer API key**, save it, and return to
     the curriculum.
  3. Open a lesson with a scored practice and prepare a synthetic, non-sensitive
     answer locally of roughly 200,000 or more characters, within the 320,000
     character cap.
  4. Paste it into the answer field and click the score/submit control.
  5. Confirm the request reaches a terminal scoring result and was not
     shortened; record only the outcome and character count, not the text.
     Result: not run yet.
- [ ] **Slow scorer timeout, if reproducible** — Verification:
  1. In **Settings**, save the owner's own key in **Scorer API key**.
  2. Open a scored lesson and submit a synthetic, non-sensitive answer using
     the normal scoring flow.
  3. If the provider request remains slow, wait up to 120 seconds from the
     request start and check that scoring stops with the approved message:
     “Scoring took longer than 2 minutes and was stopped. Your answer was not
     shortened. Please try again in a moment.”
  4. If a slow request cannot be reproduced, record that outcome without
     changing configuration or forcing retries. Result: not run yet.
- [ ] **Live Tutor scroll, New reply, and send** — Verification:
  1. In **Settings**, save the owner's own key in **Tutor API key**.
  2. Open a lesson and open its **Tutor** panel.
  3. Enter a benign, non-sensitive question and click send.
  4. While the reply is arriving, scroll up and confirm the reading position
     stays in place.
  5. When **New reply ↓** appears, click it and confirm the view moves to the
     newest message.
  6. Enter and send a second benign question; confirm the latest conversation
     content is in view. Record only the behavior, not question or reply text.
     Result: not run yet.
