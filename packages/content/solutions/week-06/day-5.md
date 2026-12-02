# Worked solution: Week 6 · Day 5: Integration Milestone — Ship Version 0.1 with the Full Vibe Coding Workflow

This content-only milestone combines scope, rules, checkpoints, evidence and handoff for a small Focus Shelf feature. This is one good way to make Version 0.1 reviewable without changing app code or claiming a real build was completed.

## A. Plan and prepare

**Bounded feature:** Version 0.1 of Focus Shelf lets a learner add a reading title and see it in an "Up Next" list. Empty titles are rejected with a clear message.

**Entry criteria:** The known-good starting point is understood from the current notes. The scope is limited to adding and viewing titles. Acceptance checks are written before work. `PROJECT_RULES.md` and `PROGRESS.md` are planned as content artifacts.

**Project rules:** Record the goal, the exclusions, plan-before-change agreement, small steps, review expectations and privacy rules. Keep installs, accounts, credentials, deployment and network calls out of scope.

**Progress/handoff:** Record the goal, step log, evidence, blockers and next actions. This allows someone else to continue without assuming that a commit proves correctness.

If any entry criterion is missing, pause and clarify it before beginning. The point is to start from a known, safe baseline rather than building on uncertain state.

## B. Execute the full loop with checkpoints

Use five content steps, each with a plan, review and evidence note:

1. Define scope and acceptance checks; checkpoint: `docs: add project rules and v0.1 acceptance criteria`.
2. Create the progress and handoff outline; checkpoint: `docs: add progress and handoff tracker`.
3. Describe the add-title flow and empty-title rule; checkpoint: `docs: specify up-next core feature`.
4. Record the normal and empty-title check plan; checkpoint: `docs: record verification plan and evidence for v0.1`.
5. Complete the self-review and handoff; checkpoint: `docs: finalize v0.1 milestone review and handoff`.

These are intended checkpoint messages, not commits claimed as executed. After each step, the learner reviews the artifact against the scope and records what was checked. The Build Loop Tracker can record plan, check and next fix; Diff Reviewer can identify an unrelated edit to reject; Handoff Notes Generator can draft status for factual review; Test Writer can turn one criterion into a focused expected result.

## C. Acceptance, recovery, and self-review

**Acceptance checks:** A documented flow shows a title being added to "Up Next." A separate check shows how an empty title is rejected. The rules file states the scope and safety limits, and the progress file records completed steps, evidence, blockers and next actions.

Review the rubric by pointing to evidence: the scope statement shows what is deferred; the step log shows the loop; the checks show observable acceptance; checkpoint messages describe one step each; recovery notes identify a known-good state; the two planning files make handoff possible; and the safety note confirms no secrets, installs, accounts, deployment or network calls.

If a check is missing, stop and update only the relevant planning artifact. Preserve the last understandable checkpoint, record what was not verified, and define the next small action. A commit is a history marker, not evidence that the feature is correct. Version 0.1 includes only the add-and-view slice; future features remain explicitly deferred.

The final handoff should distinguish verified evidence from planned checks and should name the next owner or next action clearly.

## What a strong answer shows

- Entry criteria and a bounded feature are written before the loop begins.
- Rules and handoff artifacts cover scope, evidence, blockers and next actions.
- Checkpoints represent distinct reviewable steps and are not mistaken for proof.
- Acceptance and recovery decisions point to observable evidence.
- The content-only safety limits are respected.
