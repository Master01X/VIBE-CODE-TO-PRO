# Decision log

Newest entry first. Past entries are never edited; a changed decision is a new entry with `Supersedes:`.

## 2026-12-23: Lessons on organizing an app, and added steps that keep old recordings

- Task: owner request to expand three lessons and add a required lesson "Organize the whole app" with a lab.
- Decision:
  1. The new lesson is `week-07/day-6`, shown on the free Week 12 Day 6, so no lesson moves. Its lab is App Organizer, a case-file lab in Full-stack design.
  2. A step added to an existing lesson carries a fixed name (`<!-- section: name -->`). It gets its own ID and is not counted, so saved ticks and the recordings of the other steps stay valid.
  3. Only new text is recorded. The recordings go into a new release, `listen-audio-v4`; `listen-audio-v3` stays public for older phone apps, and the phone keeps weeks it already downloaded.
  4. A weekly test may have 13 topics to choose from (was 12), because Week 12 was full and every required lesson is tested.
- Decided by: owner (content, placement, "do not change any existing audio"); points 2 to 4 are how the agent carried it out.
- Alternatives considered: numbering the added steps like the others (every later step would need a new recording); replacing an existing Week 12 topic.

## 2026-12-23: Reviews get their own page; lessons hold lesson work only

- Task: owner request to pull the manifesto out of the review, and to do the same for every lesson that mixes the two.
- Decision: the recap, week quiz and self-check move out of `week-01/day-7`, `week-02/day-7` and `week-03/day-7`, and the Week 9 recap out of `week-05/day-7`, to a review page at the end of the week they look back on (Weeks 1, 3, 5 and 9), above that week's test. The lesson files keep their IDs, places and unlocks, so passes and scores stay.
- Supersedes: the 2026-12-07 plan's "Day 7 as a review page" only in form: a review is a row of its own, not a lesson day.
- Decided by: owner (the separation); the review of Week 9 and the new quiz questions of Weeks 5 and 9 are proposals to review.
- Alternatives considered: new lesson files for the manifesto and the other exercises (would change lesson IDs and lose passes).

## 2026-12-22: Eight new required lessons in the light weeks, each with a lab

- Task: owner request after a course review found 8 missing topics.
- Decision:
  1. Add 8 required lessons on the free days of the light weeks (the second week of a topic, which held one lesson), so no existing lesson moves and no week is added: Week 4 Day 2 core coding building blocks (`week-02/day-8`), Week 4 Day 3 securing developer accounts (`week-02/day-9`), Week 10 Days 2-5 safe AI agent permissions, linting/formatting/type checking, reviewing AI changes like a pull request, and running real tests with a test runner (`week-05/day-8` to `day-11`), Week 16 Day 2 common web attacks and Day 3 privacy law and legal basics (`week-09/day-8`, `day-9`).
  2. "Test an AI-written change" becomes required on Week 11 Day 6, keeping its `week-06-day-5-optional` ID so saved progress still matches, and is rewritten in the full lesson format.
  3. The Week 15 Day 2 secrets lesson gains a short accounts recap; content is only added.
  4. A lesson the learner already passed is never shown locked, so a lesson added before it cannot relock it.
  5. Every new lesson gets the full lesson format, a worked solution, its quiz, a weekly-test concept and its own Spec Pack lab (new tools; Week 16's in a new "Security & launch" work area). Lessons and placement land first; the labs follow one at a time, with an owner review after the first.
- Supersedes: AGENTS.md 2.3 and 5.4 for this change only (placement through the schedule layer, as authorised on 2026-12-07); the 2026-12-03 "Weeks 9–12 get no new work area for now".
- Decided by: owner (chose light weeks over a new week, required over optional, and a hands-on lab per lesson).
- Alternatives considered: a 23rd week (renumbers 67 week references in 38 lesson files and the saved weekly-test passes); optional bonus lessons; moving existing lessons to make room.

## 2026-12-07: Owner authorizes 7-day course restructuring

- Task: Reorganize the Vibely course into 7-day weeks with mandatory end-of-week tests.
- Decision: The owner authorized reordering and renumbering the existing course structure, which overrides AGENTS.md section 2.3's prohibition on restructuring, renumbering and changing unlock rules. Existing lesson files and IDs may be mapped to new week/day positions through a schedule layer. Existing learners keep passed lesson progress, scores and notes; saved progress is not removed or reset.
- Proposed Phase A plan: `docs/course-weekly-structure-plan.md`.
- Decided by: owner (direct authorization in the task brief)

## 2026-12-04: Spec Pack labs (AI practice, scoring, lesson hand-off, + button)

- Task: owner request to turn every Spec Pack tool into a working, AI-assisted practice lab connected to the lessons
- Decision: adopt `docs/spec-pack-labs-plan.md`. Each tool becomes a lab on its own page with Learn, Practise with the AI, Your turn, and Review and score (Scorer, rubric per tool). Lessons send the learner to a lab for 3 rounds (target 70) and the result is shown as a ticked "done when" item when they return. Add Tutor roles careless assistant, bug reporter and literal model. Add a floating + button with New note, Save a prompt and Create checkpoint. Build M1 (foundation plus the AI foundations pilot) first, then stop for owner review.
- Decided by: owner
- Alternatives considered: converting all 35 tools at once; practice not counting towards the lesson; one round only; a New flashcard quick action.

## 2026-12-03: Connect lessons and the Spec Pack; per-tool unlocks; three stages

- Task: owner request "connect the lesson with the spec pack, reorganize the pack and make sure they work as intended"
- Decision:
  1. Links both ways. A lesson shows "Use it in the Spec Pack" buttons for the tools it teaches and any tool it names in its text; each opens the Spec Pack at that tool. Each Spec Pack tool says "Taught in Week N · Day N: <lesson>" with an "Open lesson" button.
  2. Each Spec Pack tool unlocks when the lesson that teaches it is passed (`SPEC_PACK_TOOL_UNLOCKS`). A work area opens with its first tool. Every tool opens on or before the day its work area used to open, so no learner loses access.
  3. The Spec Pack overview groups the 10 work areas into three stages: Practice labs (weeks 1–3), Plan your project (weeks 4–5, the 8 outputs) and Build it (weeks 5–8), with tools-open and outputs counts.
  4. Weeks 9–12 get no new work area for now.
- Supersedes: 2026-12-01 T-09 "No 'open tool' link: plain-text directions only", and the Spec Pack phase unlock points kept unchanged by T-12. Tool-tab unlocks (`COURSE_TOOL_TABS`) and the HTML & CSS unlock are unchanged.
- Decided by: owner (chose the recommended option for all four questions)
- Alternatives considered: links from lessons only; keeping end-of-week unlocks; one list ordered by week; adding weeks 9–12 work areas now.

## 2026-12-01: Lightning Scorer invalid-output resilience

- Task: urgent live Scorer failure in Vibely 0.2.0
- Decision:
  1. Apply `/no_think` and `reasoning_budget: 0` only to the configured Nemotron 3.5 Lightning Scorer model. Keep `MAX_SCORER_OUTPUT_TOKENS` (4,096), `MAX_SCORER_RESPONSE_CHARS` (64,000), `response_format`, and usage reservation behavior unchanged; a `finish_reason: length` response is rejected as truncated and receives the existing single repair attempt.
  2. Parse the first complete balanced JSON object after ignoring complete or unclosed `<think>` blocks and removing code fences. Normalize evidence comparisons for whitespace, case, typographic quotes and dashes, and surrounding quotes/ellipses; drop a quote that still is not an excerpt by storing empty evidence and preserve the score.
  3. Record only safe Scorer diagnostics: failure stage, sanitized Zod paths/codes, finish reason, content/reasoning lengths, formatting booleans, and the dropped-evidence count. Sanitize through `writeAiDiagnosticSafely` and `redact.ts`; never include answer, reasoning, submission, issue values, or previews.
  4. Map unreadable scorer output to a specific retry/model-selection message while leaving timeout, daily-limit, and Tutor messages unchanged.
- Why: The owner's report and follow-up establish that Super VL scores successfully while Lightning repeatedly returns `invalid_output`; the available live evidence contains codes only, so it cannot distinguish truncated output from reasoning-only content or strict evidence rejection. Fake NVIDIA responses reproduce those failure modes and cover recovery without using a real key. Targeting only Lightning preserves the working Super VL behavior while tests cover empty `content` with `reasoning_content`, reasoning/token truncation, extraction formats, evidence normalization/drop, and diagnostics privacy.
- Decided by: agent (technical, based on owner evidence)
- Alternatives considered: raising the output-token or response-character caps (not supported by the evidence and would affect usage limits); parsing `reasoning_content` as a score (rejected because it is internal reasoning, not the answer); silently accepting unverified evidence (rejected in favor of dropping only the quote).

## 2026-12-01: Owner-approved Spec Pack scorer error messaging exception

- Task: Job D
- Decision: Use the existing `scorerErrorMessage` helper in `SpecPackInterviewScoring` to show the specific timeout and daily-cap errors. This is the owner-approved, single exception to AGENTS 2.2; the Spec Pack AI conversation behavior remains unchanged.
- Why: The generic catch hid specific Scorer guidance that is already used by the lesson scoring panel.
- Decided by: owner (directly approved)

## 2026-12-01: Owner-requested manual GitHub release check

- Task: owner-requested Job B
- Decision: Add a manual Settings update check against the repository's latest GitHub release, using a main-process-only request with no token, telemetry, polling, automatic installation or new dependency. Opening a download is restricted to this repository's HTTPS GitHub release URLs.
- Why: The owner requested a safe manual release check and explicitly ruled out `electron-updater` and automatic installation.
- Decided by: owner

## 2026-12-01: T-06 scorer fix: 120 s Scorer timeout, no timeout retry, local shortening, 4-chars-per-token reservation estimate

- Task: T-06
- Decision:
  1. `SCORER_REQUEST_TIMEOUT_MS = 120_000` in `apps/desktop/main/nvidia.ts`, used for the first and the repair scorer request and still overridable through `dependencies.requestTimeoutMs`. `REQUEST_TIMEOUT_MS` (Tutor, 60 s) is unchanged. 120 s is twice the 60 s that T-05 showed expiring on a 52,591-character prompt, so an ordinary long submission finishes; the worst case for one request is one 120 s wait, and 240 s when the first reply needs one repair, instead of T-05's 3 x 60 s + 900 ms backoff and about 362 s overall.
  2. A Scorer failure whose diagnostic code is `timeout` is not retried. Network, 408, 429 and 5xx retries and their backoff are unchanged.
  3. Timeout message, exact text: "Scoring took longer than 2 minutes and was stopped. Your answer was not shortened. Please try again in a moment." Implemented as a Scorer-specific mapping (`SCORER_TIMEOUT_MESSAGE` in `packages/shared/src/common.ts`), the smaller of the two allowed changes, so no new `SafeAiErrorCode` changes the Tutor safe-error contract or Tutor handling. The Scorer surfaces this message through the existing scorer error helper instead of the fixed generic failure text.
  4. Over-long evidence is shortened to `MAX_EVIDENCE_LENGTH` at a word boundary with nothing added, so it stays an exact excerpt; over-long feedback is shortened at a word boundary with "…" to `MAX_FEEDBACK_LENGTH` (240). Both happen in `shortenScoreModelOutputFields` before schema validation, so length-only violations never trigger the full-submission repair. The repair stays for invalid JSON, wrong shape and evidence that is not an excerpt.
  5. Reservation estimate: `SCORER_ASCII_CHARS_PER_TOKEN = 4` with one token per non-ASCII character (`estimateScorerPromptTokens` in `nvidia.ts`). Four ASCII characters per token is the conservative side of the usual 3.5-4.5 range, and one token per non-ASCII character over-reserves instead of under-reserving. Reservations only gate the caps; recorded usage still comes from the provider's reported usage. A 319,000-character submission reserves about 80,000 input tokens, so with the 4,096 reserved output tokens it fits the default 100,000-token daily cap, where the old byte-based estimate (about one token per character) refused it before any request. If one request can never fit the configured daily cap it fails at once with `SCORER_DAILY_LIMIT_TOO_SMALL_MESSAGE` and is not queued or retried. A request that only exceeds today's remaining allowance keeps the existing pending/queue behaviour and the existing pending learner message.
  6. `MAX_SCORER_OUTPUT_TOKENS` / `MAX_SCORER_RESPONSE_CHARS` are unchanged: T-05's truncated reply was a simulated provider cut, not a hit on the output cap.
- Why: T-05 evidence R1 to R6 and the queue check, plus the T-06 scope entry above. The owner delegated the message wording and these sign-offs to the agent recommendation.
- Decided by: agent (technical, within rules)
- Alternatives considered: a new `timeout` safe-error code (larger, touches the Tutor safe-error union); retrying a timeout once (still doubles the learner's wait); a 4-chars-per-token estimate for every role (rejected: Tutor accounting is out of scope and must not change).

## 2026-12-01: T-06 scope from the T-05 evidence

- Task: T-06
- Decision:
  1. Add `SCORER_REQUEST_TIMEOUT_MS = 120_000` for the first and repair scorer requests (still overridable). `REQUEST_TIMEOUT_MS` (tutor) is unchanged. A live check with the owner's own key is listed for T-13 as "owner to verify".
  2. A scorer `timeout` is not retried. Network, 408, 429 and 5xx retries are unchanged.
  3. Learner-facing timeout message: "Scoring took longer than 2 minutes and was stopped. Your answer was not shortened. Please try again in a moment." Use the smaller change (scorer-specific mapping or a new `timeout` safe code) that keeps tutor handling unchanged.
  4. Over-long evidence and feedback are shortened locally before validation (T-06 section 5); length-only failures never trigger the full-submission repair.
  5. Token estimate vs daily cap: the scorer's pre-request reservation must not stop a submission under the 320,000-character cap from being scored with default settings. T-06 replaces the about-one-token-per-character reservation estimate with a documented, conservative characters-to-tokens estimate for reservation only (recorded usage still comes from the provider's reported usage), keeps the daily caps and warnings working, and when one request can never fit inside the configured daily cap it fails at once with a specific message instead of being queued and retried. A request that only exceeds today's remaining allowance keeps the existing pending/queue behaviour, and the learner sees a clear pending state, not an endless spinner.
- Why: T-05 evidence (R1 to R6 and the queue check). The owner delegated these sign-offs to the agent's recommendation.
- Decided by: owner (delegated to agent recommendation)
- Alternatives considered: raise the default daily token cap (more spend exposure); keep the timeout at 60 s (long prompts already exceed it).

## 2026-12-01: T-10 optional lesson placement mechanism

- Task: T-10
- Decision: Place each optional lesson in the approved week using `day-N-optional.md`, where N is the preceding required lesson day; keep the existing numeric week/day coordinates and give the optional lesson a `-optional` ID suffix. The loader will recognize the suffix, and curriculum ordering will put it directly after its required lesson. `buildLessonProgress` will unlock it from that required lesson while excluding it as a prerequisite for every later required lesson.
- Why: `buildLessonProgress` currently gates each catalog entry on the immediately preceding entry, so inserting lessons would otherwise relock originals; week 12 topics must sit after day 2 and day 5 rather than after the whole week. The loader currently accepts only `day-N.md`, and `CurriculumScreen` already groups weeks 1–12, so no phase change is needed.
- Decided by: agent (technical, within rules)
- Alternatives considered: append after all week days (does not honor W12 placements); add an optional property to the saved lesson/catalog schema (unnecessary schema change).

## 2026-12-01: T-09 topic and bridge approval

- Task: T-09
- Decision: Approved topics (all optional lessons, option A placement, never gating later lessons): TOPIC-1 Logs, alerts, and incident diagnosis (W11, after day 7); TOPIC-2 Test an AI-written change (W6, after day 5); TOPIC-3 Read and repair an existing codebase (W10, after day 7); TOPIC-4 AI costs, rate limits, and token budgets (W9, after day 7); TOPIC-5 Accessibility verification for AI-generated UI (W7, after day 5); TOPIC-6 Maintain, back up, and retire a shipped app (W11, after day 7); TOPIC-7 Choose and switch AI tools by task (W12, after day 2); TOPIC-8 Human collaboration and handoff (W12, after day 5). Approved bridges: BRIDGE-1 to BRIDGE-15 as listed in docs/course-gap-scan.md, with BRIDGE-2 (Assumption Hunter) and BRIDGE-3 (Hallucination Spotter) retargeted to W1D7, where both unlock. Not approved: none. No "open tool" link: plain-text directions only.
- Why: Owner chose "All 8 topics" and "All 13 + move 2,3".
- Decided by: owner

## 2026-12-01: Original lesson count is 80, not 84

- Task: T-08, T-10, T-12
- Decision: The protected set of original lessons is the 80 files on `main` at `1630b69` (weeks 6 and 7 have days 1-5 only). T-10 and T-12 checks use 80 wherever the plan says 84.
- Why: Verified with `git ls-tree` on `main`; found by the T-08 scan.
- Decided by: agent (technical, within rules)

## 2026-12-01: T-01 terminal error and cancellation presentation

- Task: T-01
- Decision: Clear partial reply text on terminal error; keep already-shown partial text on cancellation but label it as stopped, and clear it when a new question starts.
- Why: The owner delegated pending sign-offs to the agent's recommendation (release/vibely-update
  decision-log entry "Owner delegates pending sign-offs to the agent's recommendation"). This meets
  T-01 4.5 without misrepresenting terminal states.
- Decided by: owner (delegated to agent recommendation)
- Alternatives considered: Clear partial text on cancellation; leave current labels unchanged.

## 2026-12-01: Owner delegates pending sign-offs to the agent's recommendation

- Task: T-06, T-10
- Decision: For the sign-offs the plan reserves for the owner, the coordinating agent applies its recommended option and logs it here. Specifically: (1) T-06 scorer timeout message wording is chosen by the agent from T-05 evidence and logged when T-06 lands; (2) T-10 lesson placement is option A, optional `day-8+` lessons within their week that never gate later lessons, subject to the T-10 §4 proofs that no original lesson relocks.
- Why: Owner: "The things you said that needs my sign off, you recommend. i stated all the issues in the plan."
- Decided by: owner (delegated to agent recommendation)
- Alternatives considered: T-10 option B (bonus week-13), option C (separate bonus module).

## 2026-12-01: Only one GitHub Copilot worker at a time

- Task: all
- Decision: At most one Copilot worker runs at once. Other parallel work uses a different agent.
- Why: Owner: "you cant use 2 copilot at once".
- Decided by: owner

## 2026-12-01: T-05 root cause: a long scorer request is retried on timeout and repaired in full

- Task: T-05
- Decision: The long-input failure is reproduced and its cause recorded, with no limit, timeout, retry count or cap changed. Cause 1: a request timeout is treated as retryable. `requestNvidiaText` raises `NvidiaTransientFailure('provider_error', undefined, 'timeout')`, `callScorer` retries it up to `MAX_TRANSIENT_RETRIES` (2) with 300 ms and 600 ms backoff, and the third failure becomes `SafeAiFailure('provider_error')`, which `mapScorerFailure` throws as the generic provider error. Cause 2: a reply rejected only for length still triggers the full-submission repair. Evidence (tests R1-R6 in `apps/desktop/tests/ai-service-scorer.test.ts`, fake timers and a 200 ms injected timeout): a 50,081-character submission makes 3 attempts with diagnostics `timeout, timeout, timeout` and a 52,591-character prompt, which is 180,900 ms of waiting with the 60 s production timeout. A 1,001-character evidence field (limit 1,000) and a truncated reply each cause a second request that resends the whole submission: the 300,094-character submission produces a 300,753-character prompt twice. A repair that then times out adds 3 more attempts (diagnostics `invalid_output, timeout, timeout, timeout`, 150,000 ms simulated), so the worst case is 6 attempts and about 362 s. Queue check: a `provider_error` never enters the pending-score queue; `startScoreAttempt` deletes the entry and rethrows. Separate finding, not fixed: with the default limits (daily token cap 100,000, prompt estimate in bytes, about one token per character) a 50,000-character submission is allowed one attempt and then returns `pending`/`usage_limit_reached`, and a 300,000-character submission sends no request at all; those pending responses are auto-queued and retried by `ai-service.ts`, which can spin instead of showing an error.
- Why: T-05 must reproduce and diagnose before any limit changes (owner rule 4.1, T-05 section 4). Tests R1 and R4 fail as intended where they assert the desired behaviour.
- Decided by: agent (technical, within rules)
- Alternatives considered: changing a timeout now (deferred to T-06 so the fix follows the evidence); treating the token-estimate/cap interaction as the only cause (rejected: the timeout path reproduces with limits lifted, and the cap interaction is a separate guard to raise with the owner).

## 2026-12-01: Worker worktrees may live outside the repository folder

- Task: all
- Decision: Agent workers run in separate Orca worktrees (under the Orca workspaces folder), one per task, and are merged back into `release/vibely-update` in the repository folder.
- Why: Owner chose "Separate worktrees" so tasks can run in parallel without clashing. This is an exception to owner rule 1.4 for worktree folders only.
- Decided by: owner

## 2026-12-01: T-03 "New reply ↓" button approved

- Task: T-03
- Decision: Build the "New reply ↓" button, last in M1. It shows only when the learner has scrolled up and unseen content has arrived, and it jumps to the newest message.
- Why: Owner answered "Yes, build it".
- Decided by: owner
- Supersedes: Open: T-03 "New reply ↓" button, awaiting the owner.

## 2026-12-01: Test environment is option A (jsdom)

- Task: T-01, T-02, T-03, T-04
- Decision: Add `jsdom` and `@testing-library/react` as exact-pinned dev dependencies of `apps/desktop`, enabled per test file with `// @vitest-environment jsdom`. No runtime dependency is added.
- Why: Owner chose option A (T-04 §2.2).
- Decided by: owner
- Alternatives considered: B, no new packages (pure helpers and static markup only).

## 2026-12-01: Baseline recorded

- Task: all (owner rule 1.1)
- Decision: Baseline is `main` at `1630b69`. build pass, typecheck pass, test pass (62 files, 442 tests). lint fails only on Prettier style for untracked files (`.orca-studio/**` generated by Orca Studio, and `AGENTS.md`). Committed code passes ESLint and Prettier. Fixed by adding `.orca-studio/` to `.prettierignore`.
- Decided by: agent (technical, within rules)

## 2026-12-01: Seed decisions from the approved plan

- Task: all
- Decided by: owner
- Decisions:
  1. Fix only the lesson tutor chat. The Spec Pack AI chat is unchanged.
  2. Auto-follow only near the bottom. Keep the learner's position when they have scrolled up.
  3. Replies are tracked by an in-memory request ID. Only terminal replies for the active request update the chat. Errors are explicit. `REQUEST_ID` is not configuration.
  4. The chat fix, scorer fix and course upgrade ship together.
  5. Missing lessons: scan first, then owner approval. Nothing is written before approval.
  6. New lessons use the existing format (brief, practice, scoring).
  7. Lessons to tools: scan and report first.
  8. Add bridges, don't reorder. Existing lesson order, IDs and unlocks are unchanged.
  9. Verification: tests plus a walkthrough checklist.
  10. Scorer: a long spin, then an error. Score the full input (never trimmed), fix the reply checks and limits, and add long-input tests.
  11. Owner build rules: identify the recent build, clear dead code and don't build on it, fix bugs along the way, stay in the repo directory, and work to the highest standard. These override "leave unrelated features unchanged", with separate commits and owner approval for visible changes.
  12. Out of scope: the Spec Pack chat fix (m10) and reordering or restructuring lessons (m11).
  13. Open: T-03 "New reply ↓" button, awaiting the owner.
  14. Open: deletion of the untracked `.env.example`, awaiting the owner.
  15. Open: whether local commits on a feature branch need owner approval (currently allowed).

## 2026-12-04: Terminal Sandbox and Git Playground are realistic simulations

- Task: Spec Pack tool upgrades, batch 1 (owner request)
- Decided by: owner
- Decision: The upgraded Terminal Sandbox and Git Playground are built-in simulations (a
  pretend file system and Git that respond like PowerShell, Bash and git) instead of running
  real commands in the workspace folder, as the course plan §26 describes. Missions check the
  resulting state, not the exact words typed. Nothing touches the disk.
- Why: running real commands would add command execution to the app (a new security surface,
  AGENTS.md §7.3), needs Git installed, and takes much longer to build safely.

## 2026-12-08: Interview tools get offline practice inside the current page

- Task: Spec Pack tool upgrades, Week 5 Day 1 (owner request)
- Decided by: owner
- Decision: The Tutor interview and Client interview tools gain an Own project | Practice cases
  toggle in place, on the existing Interview page. Practice cases are fictional interviews the
  learner judges and corrects; they are checked locally and never call the AI. The Spec Pack
  AI conversation (AGENTS.md 2.2), the pass gates between Parts A to D, Export and Pass are
  unchanged. The Interview stage is not turned into labs, so practice has no Scorer
  "File my verdict"; a case closes with a local score from first-check accuracy.
- Why: an experience the lesson cannot give, without touching the working AI chat or the
  stage's gating.
- 2026-12-08 addendum (owner: "same for day 2"): Final spec summary (Part C) and the project
  readiness review (Part D) get the same offline practice inside the current page. Each case
  holds a small fictional Spec Pack, shared by one Part C and one Part D case.

## 2026-12-08: Own-project modes get local checks too

- Task: Spec Pack tool upgrades (owner request: "also upgrade the own project")
- Decided by: owner
- Decision: Every upgraded tool's Own project side also gets an upgrade, not only a Practice
  cases mode. For the Prompt Anatomy Builder: part-by-part checks (empty, needs work, good,
  with a one-line reason), a guard that warns about keys, passwords, logins, emails and phone
  numbers, and a "What the AI would still guess" panel. Not chosen: filling Context from the
  Spec Pack. The checks run locally, never call the AI, never block saving, and do not change
  the tool's saved fields or its export. The screen says plainly that the guard cannot spot
  every name or private detail.
- Why: the own work should get the same immediate, specific feedback the practice cases give,
  before the learner asks the Guide or the Scorer.
- 2026-12-08 addendum (owner: "apply this to the interview as well"): the interview stage's own
  side gets local checks beside the existing chat, never changing it (AGENTS.md 2.2): Part A
  flags short, vague or unsafe answers; Part B flags two-in-one, leading and solution-first
  questions; Part C marks summary lines that nothing in the interview backs. Not chosen: a
  Part D readiness checklist.

## 2026-12-16: Higher starting limits for AI use

- Task: voice chat with the Tutor
- Decided by: owner
- Decision: New installs start at 1,000 requests and 1,000,000 tokens a day, and 30 requests a
  minute, for each of the Tutor and the Scorer (before: 100, 100,000 and 5). Saved limits are
  not changed, so existing learners keep theirs until they change them in Settings.
- Why: a spoken conversation sends many short requests, and Explain it back sends the lesson
  text each time. The owner reached the old daily limit while testing.

## 2026-12-16: Resources replaces the bonus course

- Task: bonus course
- Decided by: owner
- Decision: The bonus course and the Bonus resources section on the course map are removed. A
  Resources menu under Spec Pack holds what they held (HTML elements, CSS properties, how to ask
  for a style, field tips) plus the names of screen parts, page sections, layouts, style words,
  states and icons. Each has a drawing, other names for it and a sentence to give an AI.
- Why: learners should get familiar with designs and know how to name and describe them to an AI.
- Details chosen by the agent: Resources is open from the first day, with no lessons, scores or
  progress. Field tips still open with the lesson that teaches them.
- Change the same day, decided by owner: the field tips are removed from Resources and from Home,
  because the lessons already teach them.
- Added the same day, approved by owner: three more parts of Resources, one at a time. First "Real
  screens" (click a part of a complete example screen to learn its name), then words for what looks
  wrong, then error messages.
- Added the same day, approved by owner: Tech words (with seven small things to try) and App features
  (with the size of each job). The owner then named Helius, Solana tools, AI chats and agents,
  editors and games as places where they met unknown settings, so each has its own tab. The tabs are
  in four groups: Design, Tech, Settings in, and Asking an AI.
- Changed the same day, decided by owner: the Solana tab became Crypto, with general crypto words and
  a group for the Solana words.
