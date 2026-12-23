# Handoff: new-lesson labs (2026-12-22)

Written for the next agent session. Read `AGENTS.md` first; its rules bind. The work below was committed and pushed on 2026-12-23 to branch `feat/labs-tests-reviews` (GitHub's checks passed); item 8 followed with version 0.13.0. **All of it was merged into `main` and published on 2026-12-23 (item 9).** Version 0.14.0 followed the same day: see `handoff-2026-12-23-organize-lessons.md`. Do not commit, push or run `dist:win` unless the owner asks.

## Where things stand

| Work                                                                                             | State                                                                         |
| ------------------------------------------------------------------------------------------------ | ----------------------------------------------------------------------------- |
| Scroll fix (Spec Pack two-column labs)                                                           | Done, verified by the owner. Keep it separate from lesson work if committing. |
| Brief panel fixes (raw Markdown marks, spacing, scrollbar at the edge)                           | Done, verified.                                                               |
| 8 new required lessons + converted W11D6 lesson, quizzes, weekly-test concepts, worked solutions | Done.                                                                         |
| Lab 1: Building Blocks Bug Hunt (W4D2, lesson `week-2-day-8`)                                    | Done, retested by the owner.                                                  |
| Lab 2: Account Lockdown (W4D3, `week-2-day-9`)                                                   | Done; owner was testing.                                                      |
| Lab 3: Agent Gatekeeper (W10D2, `week-5-day-8`)                                                  | Done; owner was testing.                                                      |
| Lab 4: Check Runner (W10D3, `week-5-day-9`)                                                      | Built; waiting for the owner's test.                                          |
| Lab 5: Pull Request Desk (W10D4, `week-5-day-10`)                                                | Built; waiting for the owner's test.                                          |
| Lab 6: Test Bench (W10D5, `week-5-day-11`)                                                       | Built; waiting for the owner's test.                                          |
| Lab 7: Flaw Spotter (W16D2, `week-9-day-8`), in the new Security & launch area                   | Built; waiting for the owner's test.                                          |
| Lab 8: Privacy Desk (W16D3, `week-9-day-9`), in the Security & launch area                       | Built; waiting for the owner's test.                                          |
| Weekly test as a dedicated page                                                                  | Built with new questions for all 22 weeks; waiting for the owner's test.      |
| Review lessons rebuilt                                                                           | Queued. Plan first, show the owner, then build.                               |

Last full check (after lab 3 and the save fix): `corepack pnpm build` 0, `typecheck` 0, `test` 231 files, 2982 passed, 2 skipped. ESLint and Prettier clean on changed files. `corepack pnpm lint` fails only on the untracked `.spike/` folder and the Orca-generated `AGENTS.md` (not ours).

## Labs

All eight planned labs are built.

**What the Scorer reads (all labs).** Every question in words, with the learner's answer in words, never bare option codes:

- Labs that save codes in `practice…` fields: add their questions to `practice-work.ts`. `practice-work.test.ts` checks each case against the tool's own marking.
- Labs whose `result` holds everything: set `summaryOnly: true`, so the raw option numbers stay out.
- Every lab with cases blocks the verdict until the case is finished (`lab-unfinished.ts`, or the question table for practice labs).
- The Guide gets the answers without right or wrong.

Real AI scoring of these texts has not been tested.

The converted W11D6 lesson (`week-6-day-5-optional`, now required) uses the existing Test Writer; it needs no new lab.

The "Security & launch" area now exists (phase id `security`, screen `PhaseSevenTools.tsx`, in the "Build it" stage). Labs 7 and 8 live there.

Build one lab at a time and stop for the owner's review after each. The owner tests in the dev app (`cd apps/desktop && corepack pnpm dev`); after a build, a reload (Ctrl+R) picks up renderer changes, a restart picks up main-process or shared-schema changes.

## How a new lab is wired (follow labs 2 and 3)

1. **Cases** `apps/desktop/renderer/<name>-cases.ts`: a `LabCase` list (6 cases, tiers `[1,1,2,2,3,3]`) with an `answerKey` built from the data, and a `twist` string. Every person, key and address invented.
2. **Tool** `<Name>.tsx` + `<name>.css`: reads `session`, writes fields with `onChangeField`, always writes `result` (the summary the Guide and Scorer read), sets `CASE_FIELDS.twist` when the twist lands, shows a `Debrief` when `caseClosed(...)`. Use `InlineMarkdown` for any text that may contain backticks.
3. **Register** in four places plus two tests:
   - `packages/shared/src/spec-pack.ts` `SPEC_PACK_TOOLS` (then `corepack pnpm --filter @learn-to-vibe-code/shared build`), and bump the count in `spec-pack.test.ts` (now 43).
   - `apps/desktop/renderer/course-resource-unlocks.ts` `LEGACY_SPEC_PACK_TOOL_LESSONS`: `{ week: <folder week>, day: <folder day> }`.
   - The area screen (`PhaseTwoLiteracyTools.tsx`, or `PhaseFourTools.tsx` with a tab id in `ui-memory.ts` `PROMPTING_TOOL_TABS` and `LAB_PROMPTING_TABS` in `spec-pack-labs.ts`).
   - The lab definition (`spec-pack-labs-practice.ts` or `spec-pack-labs-build.ts`): persona, cases, brief `{what, why, good[3]}`, turn, rubric (weights sum to 100).
   - `spec-pack-labs.all.test.tsx`: add the tool id to the list of 6-case labs.
   - `apps/desktop/tests/lesson-catalog.test.ts` `labsOfAddedLessons`: tool id → lesson id (the test checks the lab opens on its lesson's day).
4. **Lesson bridge**: add `### Use the <Tool>` (two numbered lines) before `### Final checklist` in the lesson's practice section. Then `corepack pnpm build` and `node apps/desktop/scripts/build-companion-content.mjs` (phone course file).
5. **Tests**: a `<name>-cases.test.ts` (structure, one best answer, best answer not always in the same position, first step never listed first, answer key complete) and a `<Name>.test.tsx` screen test (answer saved, twist lands, debrief). Run the full suite, then check the lab visually in a private app copy (see below).

## Things learned the hard way

- Owner rule, permanent: no blank space under a tool, and only font sizes the other screens already use. Give the tool's section `lab-fill`, give its body `flex: 1 1 auto`, and do not wrap it in a second `.pn`. Check the first, emptiest state at full window size.
- Owner rule, permanent: a verdict never scores unfinished work. Add each new case lab to `lab-unfinished.ts` and set `unfinished` in its definition; the page then lists what is left and keeps the verdict button off.
- Owner rule, permanent: play every case at every level to its verdict and debrief yourself, at 1920×983 and 1366×768, before handing a lab over for testing.
- Closed cases: once every case at a level has had a verdict, New case reopens one as a retry and its new score counts (`isRetry` and `reopenCase` in `lab-engine.ts`).
- Questions with several parts are shown one at a time, with marks and a **Next question** button (labs 3 and 4). `readChoices` in `lab-engine.ts` reads the saved answers.
- `exactOptionalPropertyTypes` is on: optional fields that may hold `undefined` need `?: T | undefined`.
- The tool-session cap now follows `SPEC_PACK_TOOLS.length` (`packages/shared/src/spec-pack.ts`). It was a fixed 35 and broke saving once there were more tools.
- Spec Pack tool unlocks are in app weeks; folder weeks map through `getScheduledLessonPosition` (`packages/shared/src/course-schedule.ts`). New lessons sit in `ADDED_LESSON_POSITIONS`.
- A rule in `lesson-catalog.test.ts` keeps existing tools from opening later than their area did; new labs are exempt and must open on their lesson's day.
- The trace drill (`CodeReader.tsx`) is shared by Code Reader and the Bug Hunt. Its step-through data is generated by the bank checks (`drill-bank-checks.ts`) into `*-steps.generated.ts` (Prettier-ignored). After changing a drill bank: `corepack pnpm exec vitest run <bank test> -u`, then run it again without `-u`.
- Owner preferences for the drill: step by clicking lines only (no Back/Next buttons); a line question never highlights its answer; answered line questions lock and show the pick and the right line.
- Python edits on Windows: open with `newline=''` to keep LF; non-ASCII quotes in a heredoc can be mangled, so write such scripts with the Write tool or use `\u` escapes.

## Private app copy for visual checks

`scratchpad/wrapper.mjs` (session scratchpad, not in the repo) started Electron on a copy of the owner's profile (without `key-vault.json` or voice files) on CDP port 9334, driven with a small `cdp.mjs` (eval / shot / reload). A new session must recreate these in its own scratchpad. Never stop the owner's own dev app unless asked.

## Queued after the labs

1. **Weekly test as its own page**: step 1 built (2026-12-23), waiting for the owner's test. `WeeklyTestScreen.tsx` opens as the `weekly-test` page (no menu entry); progress is in `weekly-test-session.ts`; `WeeklyTestNotice.tsx` blocks the Tutor, the voice Tutor and the Lab Guide while a test is in progress. A retake opens after one named lesson is opened.
   - Step 2, built for all 22 weeks (2026-12-23). The owner approved Week 2; Weeks 1 and 3–22 follow the same form and wait for their test. Every topic is tested once, in one part: easy topics by choosing (8 to 12, 30%), topics to remember in writing (4, 30%), practical topics by solving a case (4 tasks, 40%), with three sets for retakes. Each week is one file, `packages/shared/src/weekly-tests/week-NN.ts` (`defineWeeklyTest` in `define.ts`); `weekly-tests.test.ts` there guards option length, repeats, wording, guides and the size of a case, and `apps/desktop/tests/lesson-catalog.test.ts` guards that every required lesson is tested. The older `concept(...)` form and the one-part test page are removed.
   - How it works: the Scorer marks parts 2 and 3 in one request each (`markWeeklyTest` in `weekly-test-session.ts`), and a failed request keeps the answers and earlier marks. One question at a time, centered, with its answer under it (owner's decision; they rejected a list beside the question and a page with every question). In part 3 the case has its own screen first and can be opened again above each answer; the rules show only before the start. Each week keeps its own open test (`waiting`), and the Tutor stays off while any test is open. Scores from before a week got new questions show "(old test)".
   - Checked: every choose question of weeks 3–22 was answered blind by a second agent, and all 22 weeks were played in all three sets at 1366×768 and 1920×983 with a stand-in Scorer. Not yet tried: marking by the real AI.
   - Lesson mistakes found on the way, fixed on 2026-12-23 (files under `packages/content/lessons/`): garbled dashes on 25 lines of `week-04/day-6.md`; bare `cd` said to show the current folder (`week-02/day-4.md`); a dropped connection said to prove that nothing was saved (`week-02/day-2.md`); new files said to show in `git diff`, and `git stash` offered for `git clean -fd` without `-u` (`week-05/day-8.md`); "four bugs" where the table has three (`week-02/day-8.md`); authoring notes left in `week-06/day-2.md` (last line) and `week-06/day-5.md` (section 8); no word in `week-03/day-7.md` that a page opened from disk cannot fetch a local JSON file; "Tomorrow" lines that name the wrong lesson in `week-02/day-3.md` and `day-5.md`.
   - Open question for the owner: a failed test does not lock the next week, because `useLessonWorkspace.ts` never passes the test results to `buildLessonProgress`.
2. **Review and test kept apart from lessons** (owner: "not to mix a lesson with the review, and the test with review"): built (2026-12-23), waiting for the owner's test.
   - Every week has a "Week N review" row above the test on the Course map (all 22 since 2026-12-23, waiting for the owner's test). It opens `WeekReviewScreen.tsx` (page `week-review`, no menu entry): recap, quiz, self-check. Content: one file per week in `renderer/week-reviews/` (`week-reviews.ts` joins them); 12 to 15 questions, 5 ideas and 6 to 10 checks each, guarded by `lesson-catalog.test.ts`. A week with one lesson shows its main points instead of a list of days. Saved work goes by position, so only add questions and checks at the end. Saved work: `week-review-progress.ts` (localStorage). Marks are the learner's own; the test does not require the review.
   - `week-01/day-7`, `week-02/day-7`, `week-03/day-7` and `week-05/day-7` hold lesson work only. IDs are unchanged. A test in `lesson-catalog.test.ts` keeps recaps out of lessons.
   - `lesson-state-ipc.ts` now opens a lesson whose file lost a step or question, and keeps the old quiz answers in the saved row.
   - Open: the voice "explain it back" exercise covered a whole week only on lessons titled "Review", so it now covers one lesson; the phone app does not have the reviews.
   - `week-01/day-7` (Write Your Manifesto) rewritten as a full lesson with its worked solution and its own four "done when" marking points; waiting for the owner's test. No quiz on purpose: saved answers to the old week quiz use the same question IDs.
   - Lesson scoring: every lesson now sends its practice tasks to the Scorer (`buildLessonTasks`, added in `ai-ipc.ts`; the renderer cannot send them). The general "Reflection" point became "Completes every task". Scores marked with earlier points still restore from a backup. Not yet tried with the real AI.
   - Lesson and tool links: a tool is hidden in a lesson that comes before it opens, and every tool is named in the practice of its own lesson (tests in `lesson-catalog.test.ts`).
3. **Checkboxes that work**: 746 task-list items in 82 lessons render as disabled checkboxes; self-check tables have a "Yes / Not yet" column with no input.
4. Add a `docs/decision-log.md` entry (newest first; never edit past entries) for the labs and the save-cap fix.
5. **Voice packs**: with the owner's yes, branch `feat/voice-recording` (from `origin/main`; only `apps/mobile/assets/course.json` and the release name in `record-voice.yml` differ) was pushed on 2026-12-23 and the "Record voice packs" run 51229739120 was started by hand. It recorded all 22 weeks into the release `listen-audio-v3` (public since 2026-12-23); `listen-audio-v2` stays public for older phone apps. The run finished and all 22 packs were checked against the course (2569 chapters, 36 hours, 425 MB). The release matches the corrected lessons, and the phone app 0.5.0 reads it. The course fingerprint covers the lesson list only, so a later lesson edit makes just the changed chapters out of date; the phone's own voice reads those until they are recorded again.
6. **Small lesson slips found while writing the reviews: fixed (2026-12-23)** in 21 lessons and 4 worked solutions, after the recording was made. The 33 changed chapters were recorded again on GitHub (run 51244873148; `reuseRun` in `.github/voice-recording.json` reuses the unchanged ones). Left as is: a few headings that use the old week numbers.
7. Export for every tool: later, owner's call.
8. **Update screen and phone app name (2026-12-23, published)**:
   - PC: `updates:status` now carries the release found by the last check, so Settings → Updates shows "What's new" without pressing Check. The update dot is also on the Updates entry inside Settings.
   - Phone: the app is called **Vibely Mobile**. The Android package, storage keys (`vibely-listen:*`) and the `Vibely-Listen-<version>-arm64.apk` file name must stay, or installed phones lose their data or stop finding updates. `apps/mobile/android` is generated: run `expo prebuild` after changing `app.json` (keep `local.properties`).
   - Phone: every week has its own cover drawing (`apps/mobile/src/components/WeekDrawing.tsx`). Version 0.5.0 (versionCode 8) reads the `listen-audio-v3` packs into the folder `listen-v3` and deletes the older recording folders. Its APK is in `apps/mobile/release/`, checked on the emulator (update from 0.4.1 keeps the place and settings); that APK and the installer 0.13.0 (built on the owner's PC) hold the corrected lessons. Gradle can skip repacking changed lessons: run `:app:createBundleReleaseJsAndAssets --rerun` after a change to `course.json`.
9. **Published on 2026-12-23**, in this order: recordings `listen-audio-v3`, phone app `listen-v0.5.0`, PC version `v0.13.0` (it carries the APK too). Keep this order, so the phone app finds its recordings.
   - Checked after publishing: both public files match the tested ones; the phone app downloaded weeks 2 and 3 and played a lesson on the emulator; the packaged PC app, run as 0.12.0, showed the summary, downloaded the real installer and offered to install it (GitHub's answer was fetched signed in, because the hourly limit of 60 anonymous requests was used up).
   - Not checked: running the installer, the phone app on a real phone, and marking by the real AI.
   - The recording workflow never changes a public release. After the next lesson edits it still records, but its last step stops and leaves the packs in the run's `voice-packs` download; the owner then decides how to publish them. That download holds only the weeks recorded in that run (51244873148: 15 weeks; 51229739120: all 22, before the lesson fixes), so take the full current set from the public release.
   - Open owner decisions: lock the next week after a failed test, clickable checkboxes in lessons, reviews on the phone app, a spoken "explain it back" for a whole week.
