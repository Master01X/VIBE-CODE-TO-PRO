# Week 6 · Day 1: The Vibe Coding Build Loop

**Study time:** ~1.5 hrs  |  **Reading:** ~45 min  |  **Practice:** ~35 min  |  **Quiz + notes:** ~10 min

## What you'll learn today

- What the **vibe coding workflow** is and why it works best as a repeatable, learner-controlled **build loop**
- How to run one loop: pick one small **slice**, ask for a **plan** and approve or adjust it, implement only that slice, run or use the app, review the **diff**, feed back precise issues or accept, commit a **working checkpoint**, then repeat
- Why a **working app** and an **inspected diff** are stronger evidence than a confident AI answer
- How a fictional beginner project's **Week 7 spec** and **Week 9 prompts** can guide a bounded, low-risk change
- How to handle failure and iteration without blaming yourself, while protecting privacy and keeping changes in scope

---

## 1. Why a build loop matters

Vibe coding is not "ask for an app and hope it appears." It is a partnership: you set direction, the AI helps draft plans and code, and **you** stay responsible for checking what changed and whether it works.

A **build loop** is a short, repeatable cycle that turns a big idea into a series of small, testable steps. Each pass through the loop should produce evidence: a plan you approved, a focused change, a running result you tried, a diff you inspected, and a checkpoint you can return to.

This matters because AI systems can sound confident even when they are wrong, incomplete, or off-scope. Confidence is tone; evidence is behavior. A working app you actually used and a diff you actually read tell you far more than "This should work" in a chat message.

> **Privacy and scope safety:** Keep practice work local and use safe example data. Do not paste secrets, passwords, API keys, private URLs, tokens, personal data, or sensitive customer information into AI chats, screenshots, logs, or commits. Ask for and make only the slice you intended; if a suggestion reaches beyond scope, pause and narrow it.

---

## 2. The repeatable build loop (learner-controlled)

Use this loop for each small slice of work:

1. **Pick one small slice.** Choose one user-visible outcome or fix you can describe and test (for example, "show an empty-state message when the list has no items").
2. **Ask for a plan and approve or adjust it.** Request a short plan: files likely to change, steps, and how to verify. Read it, tighten scope, correct assumptions, then approve the adjusted plan before implementation.
3. **Implement only that slice.** Ask for changes that match the approved plan. Avoid bundling unrelated refactors, new features, or "nice-to-have" cleanup.
4. **Run or use the app.** Try the behavior yourself with safe example data. Confirm the expected result and look for obvious regressions nearby.
5. **Review the diff.** Read what actually changed. Check whether the diff matches the plan, stays within scope, and avoids risky or unrelated edits.
6. **Feed back precise issues or accept.** If something is wrong, describe the symptom, expected vs actual behavior, and the smallest correction needed. If it meets the goal, accept it.
7. **Commit a working checkpoint.** Save a known-good state with a clear message so you can continue safely or recover later.
8. **Repeat.** Pick the next small slice and start the loop again.

The loop is **learner-controlled** because you decide the slice, approve the plan, judge the evidence, and choose whether to accept or request changes. The AI can assist, but it does not own the definition of "done."

```text
Pick slice → Plan → Approve/adjust → Implement slice → Run/use → Review diff → Feedback or accept → Commit checkpoint → Repeat
```

---

## 3. Why a working app and an inspected diff matter more than a confident answer

A confident answer can be helpful, but it is not proof. Treat it as a suggestion until you verify it.

| Evidence | What it tells you | What it cannot tell you alone |
|---|---|---|
| **Confident AI answer** | A possible explanation, plan, or code idea | Whether it matches your files, runs in your project, or solves your exact problem |
| **Working app (run/used)** | The behavior you tested actually happened in your environment | Whether hidden side effects, unrelated edits, or fragile code were introduced |
| **Inspected diff** | Exactly what changed: added, removed, or modified lines and files | Whether the behavior is correct unless you also run and use the app |

**Strong verification uses both:** run or use the app to observe behavior, and review the diff to understand the change. Together they answer, "Does it work?" and "What did we change to make it work?"

A useful habit: before accepting, ask yourself, *If I had to explain this diff and demonstrate the result, could I do it?* If not, gather more evidence.

---

## 4. Worked example: one bounded change in a fictional beginner project

### The project: "Snack Shelf"

**Snack Shelf** is a fictional beginner project: a simple local list of snacks you have at home. The learner wants to make one small improvement without rewriting the app.

### What the Week 7 spec provides

In Week 7, the learner wrote a short spec (a plain-language description of what to build and how to know it works). Relevant parts:

- **Goal:** Help someone quickly see which snacks are available.
- **Current behavior:** The page shows a list of snack names.
- **Planned small improvement:** When there are no snacks, show a friendly message: "No snacks on the shelf yet."
- **Acceptance check:** If the snack list is empty, the message appears. If at least one snack exists, the message does not appear and the list shows normally.
- **Out of scope for this slice:** adding snack categories, editing snacks, saving to a database, styling redesign, or deploying online.

The spec keeps the slice bounded: one visible outcome, clear acceptance, and explicit non-goals.

### What the Week 9 prompt provides

In Week 9, the learner practiced writing clear prompts. For this slice, they use a prompt shaped by that practice:

```text
Project: Snack Shelf (fictional local beginner project).

Context: My Week 7 spec says that when there are no snacks, the page should show
"No snacks on the shelf yet." If at least one snack exists, show the list as usual.

Request: Plan a small change to implement only this empty-state message.

Constraints:
- Change only what is needed for this slice.
- Do not add categories, editing, persistence, styling redesign, or deployment.
- List the likely file(s) to change and how I can verify the result locally.
- Wait for my approval before writing code.

Verification I will do: I will run/use the app with an empty list and with one
example snack, then review the diff.
```

This prompt carries forward Week 7 decisions (goal, acceptance, out-of-scope) and Week 9 prompting habits (context, request, constraints, verification).

### Walking one loop with Snack Shelf

1. **Pick one small slice:** show the empty-state message only.
2. **Ask for a plan and approve/adjust it:** the AI proposes updating the list-rendering logic and checking for an empty list. The learner notices the plan also suggests "cleaning up variable names" and adjusts it: "No refactors; only the empty-state behavior."
3. **Implement only that slice:** after approval, the AI makes the focused change.
4. **Run or use the app:** the learner tests with an empty list and sees "No snacks on the shelf yet." Then they test with one example snack ("Apple slices") and confirm the list displays normally.
5. **Review the diff:** the learner checks that only the expected rendering logic changed and no unrelated files were modified.
6. **Feed back precise issues or accept:** if the message appeared in the wrong place, the learner would report: "Expected: message replaces the empty list area. Actual: message appears above the heading. Please move it to the list area only." In this example, it looks correct, so they accept.
7. **Commit a working checkpoint:** they save the working state with a message like `Add empty-state message for Snack Shelf list`.
8. **Repeat:** next slice could be a different spec item, again bounded and verified.

### How this stays bounded

The Week 7 spec defined *what* success means and what is out of scope. The Week 9 prompt communicated that boundary clearly. The build loop enforced it through plan approval, diff review, and a checkpoint. Each step reduces the chance of accidental scope creep.

---

## 5. When something goes wrong: iterate without blame

Mistakes, misunderstandings, and imperfect first drafts are normal parts of the loop. A failed attempt is information, not a verdict on your ability.

Use this failure-handling approach:

- **Pause and observe.** What did you try, what did you expect, and what actually happened?
- **Name the evidence.** Point to the exact message, screen result, step, or diff line that shows the problem.
- **Shrink the slice if needed.** If the change is too big to understand, split it into a smaller step and try again.
- **Give precise feedback.** Ask for one correction at a time: "When the list is empty I see nothing. I expected 'No snacks on the shelf yet.' Please update only the empty-list branch."
- **Return to a checkpoint.** If a change becomes confusing, you can go back to the last working committed state and retry with a clearer plan.
- **Protect yourself and others.** If debugging would require sharing secrets or private data, stop and replace them with safe placeholders first.

Iteration is the loop working as designed. You are not "failing at vibe coding" when you revise a plan or reject a diff—you are practicing control.

---

## 6. Day 2 preview: workflow skills that support the loop

Tomorrow (Day 2) builds on today's loop with workflow skills that make iteration safer:

- **Commit early and often:** create small working checkpoints so progress is saved in understandable steps and recovery is easier.
- **Branches for experiments:** try ideas in an isolated branch when you want to explore without risking your known-good path.

Today, focus on the core rhythm: one bounded slice, evidence at every step, and a checkpoint you trust.

---

## Key terms

| Term | Meaning |
|---|---|
| **Build loop** | A short, repeatable cycle for making and verifying one small change at a time |
| **Slice** | A small, bounded piece of work with a clear outcome you can test |
| **Plan** | A proposed set of steps/files/verification checks to review before implementation |
| **Approve/adjust** | The learner's decision to accept a plan as-is or tighten/correct it before coding |
| **Run/use the app** | Trying the behavior yourself to observe what actually happens |
| **Diff** | A view of exactly what text/files changed between versions |
| **Inspected diff** | A diff you read carefully to confirm scope, intent, and risk |
| **Working checkpoint** | A known-good saved state (often a commit) you can build on or return to |
| **Feedback** | Precise information about what is wrong, expected, or needed next |
| **Scope** | The boundary of what a slice includes and excludes |
| **Evidence** | Observable proof such as app behavior, error text, or diff content |

---

## Worked example summary (quick reference)

**Project:** Snack Shelf (fictional beginner project)
**Slice:** Show "No snacks on the shelf yet." when the list is empty
**Week 7 spec informs:** goal, acceptance check, and out-of-scope boundaries
**Week 9 prompt informs:** clear context, request, constraints, and verification
**Evidence used:** app behavior in both states (empty and non-empty) + inspected diff
**Checkpoint:** commit only after the slice works and the diff matches the plan

---

## Practice / Exercise: run a paper build loop (no tools required)

**Goal:** Practice one complete learner-controlled build loop on paper using safe example data. You will **not** use AI services, accounts, network access, dependencies, or a running code editor for this exercise.

### Scenario

You are improving the fictional **Snack Shelf** app. Your Week 7 spec says: "When the snack list is empty, show 'No snacks on the shelf yet.'" Your Week 9 prompt must ask for a plan before any code. This exercise is planning and review only.

### Step 1 — Pick one small slice (5 min)

Write:
- **Slice:** the one outcome you want
- **In scope:** exactly what this change includes
- **Out of scope:** at least two things you will not change in this slice
- **Acceptance check:** how you will know it works (two cases: empty list and non-empty list)

**Completion check:** your slice names one visible behavior and includes in-scope, out-of-scope, and acceptance criteria.

### Step 2 — Draft a plan request using Week 7 spec + Week 9 prompting (8 min)

Write a short prompt draft that includes:
- project/context (Snack Shelf, fictional/local)
- the Week 7 spec outcome and acceptance check
- a request for a **plan first** (files/steps/verification)
- constraints to implement only this slice
- a note that you will approve/adjust before implementation
- verification you will perform (run/use app states and review diff)

**Completion check:** your prompt draft clearly asks for a plan, states boundaries, and names verification evidence.

### Step 3 — Approve or adjust a sample plan (7 min)

Imagine the AI returns this plan:

```text
Plan:
1. Update the list view to show "No snacks on the shelf yet." when empty.
2. Rename variables for clarity in the list component.
3. Add category labels to each snack and update styles.
4. Verify by checking the empty state.
```

Write:
- **Approve or adjust:** your decision
- **What stays:** plan items that match the slice
- **What changes/removes:** out-of-scope or risky items and why
- **Adjusted instruction:** one or two sentences you would send back

**Completion check:** you explicitly remove or revise out-of-scope work (renaming/refactor and categories/styles) and keep only the bounded slice.

### Step 4 — Interpret run/use evidence and an inspected diff (8 min)

Imagine you later tested and reviewed these results (safe example data):

```text
Run/use result A (empty list): page shows "No snacks on the shelf yet."
Run/use result B (list has "Apple slices"): page shows "Apple slices" and no empty-state message.

Diff summary:
- Modified: src/snackListView.example
  - added condition: if list is empty, render empty-state text
  - no other files changed
```

Write:
- **Does behavior meet acceptance?** yes/no and why
- **Does diff match the approved slice?** yes/no and why
- **Accept or request feedback:** your decision
- **If feedback were needed:** one precise issue statement in expected-vs-actual form

**Completion check:** your answer refers to both run/use evidence and diff evidence.

### Step 5 — Write a checkpoint and iteration note (7 min)

Write:
- **Checkpoint message:** a short commit-style message for this working slice
- **Next slice:** one small follow-up slice (do not implement it)
- **If it had failed:** one blame-free iteration step you would take (e.g., shrink slice, give precise feedback, return to last checkpoint)

**Completion check:** you recorded a checkpoint, named a next bounded slice, and described one constructive iteration action.

### Use the Build Loop Tracker

1. Open **Build Loop Tracker** with the button at the top of this lesson, or from the Spec Pack, and work through three rounds of small slices.
2. Check the plan before the code and the evidence after it, then choose the next move: accept, send feedback, shrink the slice or go back to the checkpoint.

### Exercise checklist

- [ ] I picked one small slice with in-scope, out-of-scope, and acceptance checks
- [ ] I drafted a Week 9-style prompt that uses Week 7 spec information and asks for a plan first
- [ ] I approved/adjusted a sample plan to keep it learner-controlled and in scope
- [ ] I evaluated both run/use evidence and an inspected diff before deciding to accept or give feedback
- [ ] I wrote a working-checkpoint message and a blame-free iteration note
- [ ] I used only safe, fictional example data and did not rely on AI services, accounts, network access, or dependencies

---

## Quiz (answers at the bottom)

1. What is the first step of the build loop, and why should it be "small"?
2. Why do you ask for a plan and approve or adjust it before implementation?
3. Give one reason a working app matters and one reason an inspected diff matters.
4. How do a Week 7 spec and Week 9 prompt help keep a change bounded in the Snack Shelf example?
5. If an AI returns a confident answer but you have not run the app or reviewed the diff, what should you treat that answer as?
6. A change mostly works but the diff includes an unrelated refactor. What is a learner-controlled response?
7. Name two blame-free actions you can take when a slice does not work on the first try.
8. Why is "commit a working checkpoint" part of the loop?
9. What kinds of information should you keep out of prompts, diffs shared for help, logs, and commits?

<details>
<summary>Answers</summary>

1. **Pick one small slice.** A small slice is easier to plan, implement, test, review, and roll back, which makes evidence clear and keeps risk low.
2. It lets you confirm scope, files, and verification steps before code changes happen. Approving or adjusting keeps the work learner-controlled and aligned with the intended slice.
3. A **working app** shows the behavior actually works when you run/use it. An **inspected diff** shows exactly what changed so you can verify it matches the plan and stays in scope.
4. The **Week 7 spec** defines the goal, acceptance check, and out-of-scope items. The **Week 9 prompt** communicates that context, constraints, and verification clearly so the requested plan/change stays bounded.
5. Treat it as a **suggestion or hypothesis**, not proof, until you verify with evidence (run/use the app and inspect the diff).
6. Do not accept it as-is. Give precise feedback to remove the unrelated refactor (or revert it), keep only the approved slice, re-run/use the app, and re-review the diff before committing.
7. Examples: pause and compare expected vs actual behavior, gather exact evidence, shrink the slice, request one precise correction, or return to the last working checkpoint. (Any two blame-free, evidence-based actions are correct.)
8. It saves a known-good state you can trust, continue from, or return to if the next iteration introduces problems.
9. Secrets and sensitive information: passwords, API keys, tokens, private URLs, personal data, and customer/confidential data. Use safe example data and placeholders instead.

</details>

---

## Notes / build-loop template

```text
Date:
Project / context (fictional or local, safe data only):

1) Slice
- Outcome:
- In scope:
- Out of scope:
- Acceptance check:

2) Plan (from AI, before implementation)
- Proposed steps/files:
- Verification proposed:
- My approve/adjust decision:
- Adjustments I requested:

3) Implement (only approved slice)
- What was changed (expected):

4) Run/use evidence
- Test case / input (safe example data):
- Expected behavior:
- Actual behavior:

5) Diff review
- Files changed:
- Matches plan/scope? (yes/no):
- Risks or unrelated changes noted:

6) Feedback or accept
- Decision:
- Precise issue(s), if any (expected vs actual):

7) Working checkpoint
- Commit/checkpoint message:
- Why this is a safe point:

8) Next slice
-
Iteration note (blame-free):
-
Privacy/scope check:
- No secrets, private URLs, tokens, or personal/sensitive data shared
- Change stayed within the approved slice
```

**Tomorrow:** Workflow skills for safer iteration — commit early and often, and use branches for experiments.