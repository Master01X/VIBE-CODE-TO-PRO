# Week 6 · Day 5: Integration Milestone — Ship Version 0.1 with the Full Vibe Coding Workflow

**Study time:** ~2.85 hrs  |  **Reading:** ~45 min  |  **Worked example:** ~30 min  |  **Milestone practice:** ~80 min  |  **Quiz + review:** ~15 min

## What you'll learn today
- How to use the full Week 11 vibe coding loop as one connected workflow: plan, prompt, review, test, commit, and hand off
- How to confirm **entry criteria** before starting a bounded feature so the work begins from a known, understandable state
- How to follow a realistic sequence that includes a **commit after each step** and keeps changes small enough to review
- How to define **observable acceptance criteria** and run a self-review that separates "committed" from "correct"
- How to recover from a failed step without losing a **known-good state**
- How to put together **Version 0.1** of a learner project on paper: a specified core feature with its checks, a project rules file, a progress/handoff file, and a clean, understandable Git history
- How to keep milestone work safe: content and planning only, with no deployments, installs, accounts, credentials, or network calls

---

## 1. Why Day 5 is an integration milestone

Days 1–4 of Week 11 introduced the habits that make AI-assisted building reliable: a repeatable build loop, small commits and branch discipline, clear handoffs and basic test thinking, and choosing the right mode while timeboxing work. Day 5 brings those habits together in one bounded milestone.

The goal is not to build everything. The goal is to finish one **core slice** well enough that another person (or future-you) can understand what was planned, what changed, what was verified, and what is still left. A successful milestone is **observable and recoverable**: you can point to evidence, and you can return to a known-good checkpoint if a step fails.

> **Key idea:** A commit records a checkpoint in history. It does **not** prove the feature is correct, complete, secure, or ready for users. Correctness comes from review, tests/checks, and evidence.

---

## 2. Entry criteria: start only when the work is ready

Before you begin, confirm that the milestone is bounded and that you can work safely from a known-good state.

### Entry criteria checklist
- **Clear bounded feature:** you can describe one core feature in 1–2 sentences.
- **Known-good starting point:** the current project state is understood (for example, last notes/commit represent a state you trust as a baseline).
- **Project rules file available or planned:** a short file that states constraints, naming/structure expectations, and safety boundaries for AI help.
- **Progress/handoff file available or planned:** a place to record goal, steps completed, evidence, blockers, and next actions.
- **Acceptance criteria drafted:** observable outcomes you can check without guessing.
- **Step plan sized for commits:** each step is small enough to review and commit on its own.
- **Scope is safe:** content-only/planning-level work for this lesson; no code changes to the learner's app, no deployments, installs, accounts, credentials, or network calls.

If entry criteria are not met, do not "push through." Tighten the scope, clarify the rules, or restore/identify the last known-good state first.

---

## 3. A realistic sequence: one bounded feature with the full loop

A realistic milestone sequence repeats the same loop at each step and creates a checkpoint after every meaningful, reviewable change.

1. **Define the slice and acceptance criteria.** Write what "done for Version 0.1" means in observable terms.
2. **Confirm rules and handoff context.** Capture constraints, assumptions, and how evidence will be recorded.
3. **Plan Step 1 (smallest valuable change).** State intent, files/artifacts affected, and how you will check it.
4. **Prompt/request the change.** Give focused context and constraints (connected to the prompt and mode choices from earlier Week 11 practice).
5. **Review the result.** Read carefully, compare against rules and acceptance criteria, and look for ambiguity or risk.
6. **Test/check.** Run the planned check or inspection and record evidence.
7. **Commit Step 1.** Use a clear message that explains what changed at this checkpoint.
8. **Update handoff/progress notes.** Record outcome, evidence, and any open questions.
9. **Repeat for Steps 2–N** until the bounded feature meets acceptance criteria or you reach a safe stopping point.
10. **Run final self-review and prepare handoff.** Confirm Version 0.1 artifacts: the specified core feature with its checks and evidence, project rules file, progress/handoff file, and clean history.

**Commit after each step** means every completed loop iteration ends in a checkpoint you can understand and, if needed, return to. If a step is too large to explain or verify, split it before committing.

---

## 4. Observable acceptance criteria and honest evidence

Acceptance criteria should describe what can be **seen, checked, or demonstrated**. Avoid vague criteria like "works well" or "looks good."

| Weak criterion | Observable criterion | Example evidence |
| --- | --- | --- |
| "The feature works." | "A user can add a task title and see it appear in the task list with the entered text." | Checklist walkthrough notes, screenshot/description of observed result, recorded test steps |
| "History is clean." | "Each commit represents one step with a message that states the step's intent." | `git log --oneline` shows ordered, understandable checkpoints |
| "Handoff is done." | "The progress/handoff file includes goal, completed steps, evidence, blockers, and next actions." | File contains all required sections with current content |

**Do not imply that a successful commit proves correctness.** A commit can be created even when behavior is wrong, untested, or incomplete. Treat commits as checkpoints; treat acceptance as an evidence-based judgment.

---

## 5. Recovering from a failed step without losing a known-good state

Failures are normal in iterative work. Recovery is part of the workflow, not a separate emergency.

### Recovery principles
- **Stop and name the failure.** What was expected, what happened, and what evidence shows it?
- **Protect the known-good state.** Do not pile speculative fixes onto an unclear state.
- **Use your checkpoints.** Because you committed after each step, you can compare against or return to the last understandable commit.
- **Reduce scope.** Retry with a smaller change, clearer prompt, or narrower acceptance check.
- **Record the outcome.** Update the handoff file with the failure, what was learned, and the next safe action.

### Common recovery moves (conceptual)
- Re-read the diff/review notes to isolate what introduced the problem.
- Re-run the specific check that failed and capture the exact observation.
- Return to the last known-good checkpoint and reapply a smaller, clearer step.
- If blocked by missing information or unsafe requirements, escalate or pause instead of guessing.

The aim is to keep momentum **without** losing trust in the project history.

---

## 6. Worked example: "Focus Shelf" reading list (Version 0.1)

**Scenario:** A learner is building a small personal reading tracker called *Focus Shelf*. This is a fictional, content-level planning example (no real app changes, deployment, or external services).

**Version 0.1 bounded feature:** "Add a reading item by title and see it in a visible 'Up Next' list."

### Entry criteria (confirmed)
- Feature is bounded to adding and viewing titles in one list.
- Known-good baseline: current notes and project structure are understood.
- Planned artifacts exist: `PROJECT_RULES.md` (rules/constraints), `PROGRESS.md` (handoff/progress), and a readable commit history.
- Scope excludes installs, accounts, credentials, deployment, and network calls.

### Step-by-step sequence with commits

| Step | Intent | Full-loop actions | Observable check | Commit checkpoint |
| --- | --- | --- | --- | --- |
| 1 | Define rules and milestone scope | Draft project rules and Version 0.1 acceptance criteria | Rules state scope/safety; criteria are observable | `docs: add project rules and v0.1 acceptance criteria` |
| 2 | Create progress/handoff tracker | Add progress file with goal, plan, evidence log template | Progress file includes required handoff sections | `docs: add progress and handoff tracker` |
| 3 | Specify the core feature slice | Document "add title -> appears in Up Next" flow and edge notes (e.g., empty title rejected) | Written flow matches acceptance criteria | `docs: specify up-next core feature` |
| 4 | Record implementation/test notes for the slice | Capture planned/manual check steps and evidence placeholders | Check steps map directly to criteria | `docs: record verification plan and evidence for v0.1` |
| 5 | Finalize Version 0.1 review | Complete self-review rubric, update progress, summarize what is left | All Version 0.1 artifacts present; history understandable | `docs: finalize v0.1 milestone review and handoff` |

### Example acceptance criteria for this slice
- A documented flow shows how a user adds a reading title.
- The expected observable result states that the entered title appears in the "Up Next" list.
- The documented check describes what happens for an empty title (clear, observable behavior).
- `PROJECT_RULES.md` includes scope/safety constraints for AI-assisted work.
- `PROGRESS.md` records completed steps, evidence, blockers (if any), and next actions.
- Git history shows one commit per step with messages that explain each checkpoint.

### Recovery example
During Step 4, the learner realizes the verification notes do not actually check the empty-title case required by the acceptance criteria.

- **Failure observed:** acceptance criterion is not covered by evidence.
- **Known-good state preserved:** Step 3 commit is still a clear checkpoint.
- **Recovery:** revise only the verification notes to add the missing observable check, re-review against criteria, update evidence, then create a new Step 4 checkpoint commit. No claim is made that "committed" means "correct"—the added check provides evidence.

### Templates that connect to prior Week 11 lessons

**Project rules file template (`PROJECT_RULES.md`)** — connects to build loop, mode/timebox, and safety habits:
```text
# Project Rules (Version 0.1)

## Goal and bounded scope
- Core feature:
- Out of scope for this milestone:

## Working agreements (build loop)
- Plan before prompting/requesting changes
- Keep steps small; one reviewable change per commit
- Review every change before treating it as accepted

## Modes and timeboxing
- Preferred mode(s) for this task:
- Timebox per step:
- Stop/escalate when:

## Safety and privacy
- No secrets, credentials, private URLs, tokens, or personal data in prompts, notes, logs, or commits
- No deployments, installs, accounts, or network calls unless explicitly in scope and approved

## Definition of evidence
- Observable checks/tests to run:
- Where evidence is recorded (progress/handoff file):
```

**Progress/handoff file template (`PROGRESS.md`)** — connects to handoffs, tests/checks, and commit discipline:
```text
# Progress / Handoff — Version 0.1

## Goal
-

## Entry criteria status
- Known-good starting point:
- Bounded feature:
- Acceptance criteria:

## Step log (commit after each step)
| Step | Intent | Commit/checkpoint | Evidence | Status | Notes |
| --- | --- | --- | --- | --- | --- |
| 1 |  |  |  |  |  |

## Current known-good state
- Last trusted checkpoint:

## Blockers / risks
-

## Recovery notes (if any failed step)
- Failed step:
- What was observed:
- Recovery action taken:

## Next actions
-
```

---

## 7. Milestone practice/checklist: ship Version 0.1 (content-only)

Use this checklist to complete the Day 5 milestone in your notes or project planning artifacts. **Do not** make code changes to the learner's app, deploy, install tools/packages, create accounts, use credentials, or make network calls.

### A. Plan and prepare
- [ ] I named one bounded core feature for Version 0.1 in 1–2 sentences.
- [ ] I confirmed entry criteria (known-good starting point, scope, rules, handoff location, drafted acceptance criteria).
- [ ] I wrote or updated a **project rules file** with scope, workflow agreements, and safety constraints.
- [ ] I wrote or updated a **progress/handoff file** with goal, step log, evidence, blockers, and next actions.

### B. Execute the full loop with checkpoints
- [ ] I broke the feature into small steps and recorded intent for each step.
- [ ] For each step, I planned: prompt/request, review, and an observable check.
- [ ] I recorded evidence for each step (not just "done").
- [ ] I committed after each step conceptually/in my history plan with clear, step-specific messages (or documented the exact intended checkpoints if working content-only).
- [ ] I kept a **clean, understandable history** narrative: each checkpoint tells one story.

### C. Acceptance, recovery, and self-review
- [ ] I evaluated outcomes against **observable acceptance criteria**.
- [ ] I did **not** treat a successful commit as proof of correctness.
- [ ] If a step failed, I documented the failure and how I would recover without losing the known-good state.
- [ ] I completed the self-review rubric below.
- [ ] I can explain what Version 0.1 includes and what is left for later.

### Self-review rubric

| Area | What to look for | Evidence I can point to |
| --- | --- | --- |
| Scope control | Feature is bounded; out-of-scope work was deferred | Rules/scope statement, step plan |
| Workflow discipline | Full loop used each step (plan, prompt, review, test/check, commit, handoff) | Step log with checkpoints |
| Observable acceptance | Criteria are specific and checked with evidence | Acceptance list + recorded results |
| Commit integrity | Commits/checkpoints are small and understandable; commit != correctness | History/messages and review notes |
| Recovery readiness | Known-good state identified; failed-step recovery is documented or explainable | Recovery notes/checkpoint reference |
| Handoff quality | Rules and progress/handoff files are complete enough for someone else to continue | `PROJECT_RULES.md`, `PROGRESS.md` |
| Safety and privacy | No secrets/credentials/personal data; no out-of-scope installs/deployments/network actions | Notes/review confirmation |

---

### Use the Build Loop Tracker

1. Open **Build Loop Tracker** in the Spec Pack's Build workflow tools.
2. Record the plan, check, and next fix for one milestone step.

### Use Diff Reviewer

1. Open **Diff Reviewer** in the Spec Pack's Build workflow tools.
2. Review a small proposed change and identify one unrelated edit to reject.

### Use Handoff Notes Generator

1. Open **Handoff Notes Generator** in the Spec Pack's Build workflow tools.
2. Draft a concise status with evidence, open risks, and the next owner; remove unsupported claims.

### Use Test Writer

1. Open **Test Writer** in the Spec Pack's Build workflow tools.
2. Turn one acceptance criterion into a focused check and name its expected result.

## 8. Privacy and scope safety

- **Do not include secrets or sensitive data** in prompts, notes, screenshots, commit messages, or handoff files. This includes passwords, API keys, tokens, private URLs, credentials, and personal data.
- **Keep practice local and content-only for this lesson.** Do not deploy, install packages/tools, create accounts, or make network calls as part of this milestone.
- **You do not change your app's code in this lesson.** Focus on the templates, checklists, and handoff notes described here.
- **Share only what is necessary.** When handing off, include goals, steps, evidence, and blockers—without exposing private information.
- **If a request requires unsafe or out-of-scope actions, stop and escalate** rather than guessing or improvising around the boundary.

---

## 9. Key terms

| Term | Plain-language meaning |
| --- | --- |
| **Integration milestone** | A checkpoint where previously learned skills are combined to deliver one coherent, reviewable outcome. |
| **Entry criteria** | Conditions that must be true before starting work so you begin from a clear, safe baseline. |
| **Bounded feature** | A small, clearly limited slice of functionality chosen to be finishable and testable. |
| **Observable acceptance criteria** | Specific outcomes you can see or check, used to judge whether a step or feature meets expectations. |
| **Known-good state** | A checkpoint (such as a reviewed commit or documented baseline) you trust enough to return to if something fails. |
| **Commit checkpoint** | A saved point in Git history after a step; useful for tracking and recovery, but not proof of correctness. |
| **Self-review rubric** | A structured set of questions/checks you use to evaluate your own work against evidence and standards. |
| **Handoff** | A clear summary of goal, progress, evidence, blockers, and next actions so work can continue safely. |

---

## 10. Quiz (with answers)

### Questions
1. Why are entry criteria important before starting a milestone feature?
2. What does "commit after each step" help you do, and what does it **not** prove?
3. Give one example of an observable acceptance criterion and explain why it is better than a vague criterion.
4. If a step fails after a commit, what is a safe first recovery approach?
5. Name three artifacts required for Version 0.1 in this lesson's milestone.
6. Why must handoff notes avoid secrets, credentials, and personal data?

### Answers
1. **Entry criteria** confirm you have a bounded scope, a known-good starting point, and clear checks/rules, which reduces confusion and risky changes.
2. It creates understandable **checkpoints** you can review and return to; it does **not** prove the work is correct, complete, or secure.
3. Example: "Entering a title adds it to the 'Up Next' list." It is better because the result can be directly seen/checked, unlike "works well."
4. Stop and record the observed failure, protect the **known-good state**, compare against the last checkpoint, and retry with a smaller or clearer step.
5. A specified core feature (with its checks and evidence), a **project rules file**, and a **progress/handoff file** (plus a clean, understandable Git history as part of the milestone).
6. These materials may be shared or stored in history; exposing sensitive data creates security/privacy risk and is outside safe workflow practice.

---

## 11. Notes / review template

```text
# Week 11 Day 5 — Integration Milestone Notes

## Version 0.1 goal (bounded feature)
-

## Entry criteria
- Known-good starting point:
- Project rules file:
- Progress/handoff file:
- Observable acceptance criteria:

## Realistic sequence and checkpoints
| Step | Intent | Check/evidence | Commit/checkpoint | Result |
| --- | --- | --- | --- | --- |
| 1 |  |  |  |  |

## Self-review rubric (evidence)
- Scope control:
- Workflow discipline:
- Observable acceptance:
- Commit integrity (commit != correctness):
- Recovery readiness:
- Handoff quality:
- Safety and privacy:

## Recovery log (if needed)
- Failed step:
- Observed symptom/evidence:
- Known-good state used:
- Recovery action:

## Handoff summary
- What is done:
- What is verified (with evidence):
- Blockers/risks:
- Next actions:

## Week 12 preview (to prepare)
-
```

---

## 12. Concise Week 12 preview (grounded in the canonical full-stack outline)

Week 12 moves from workflow discipline into **full-stack implementation foundations** in the canonical course sequence: you will begin turning planned, scoped work into real product-building steps, starting with frontend-facing fundamentals and the habits needed to connect user-visible behavior to the codebase. Bring your Version 0.1 artifacts forward—clear rules, observable criteria, checkpoints, and handoff notes—because the same loop (plan, implement in small steps, review, verify, and document) will guide implementation work in Week 12.