# Decision log

Newest entry first. Past entries are never edited; a changed decision is a new entry with `Supersedes:`.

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
