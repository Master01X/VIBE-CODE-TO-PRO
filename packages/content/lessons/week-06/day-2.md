# Week 6 · Day 2: Commits and Branches for Safe Experiments

**Study time:** ~1.5 hrs  |  **Reading:** ~45 min  |  **Practice:** ~35 min  |  **Quiz + notes:** ~10 min

## What you'll learn today

- What a **commit** is in beginner-safe terms: a saved snapshot of your project with a message, so a working state becomes a **save point** you can understand and return to
- Why committing **early and often** supports the Week 11 **build loop** by turning each small, verified slice into a checkpoint
- What a **branch** is: a separate line of work for a **risky experiment**, so you can review or abandon the experiment without losing stable work
- How to inspect **status** and **diff** before committing, keep commits **focused and understandable**, and avoid using destructive **reset** or **force** operations as casual undo
- Why a branch is **not** a substitute for backups or review, and how to protect privacy and project scope while practicing

---

## 1. Commits are save points, not magic undo buttons

In Git, a **commit** is a saved snapshot of the changes you chose to include, paired with a short message that explains what that snapshot does. You do not need deep Git theory to use commits well. For now, think: **"I reached a working state I trust—save it as a checkpoint."**

This connects directly to the Week 11 build loop:

```text
Pick slice → Plan → Approve/adjust → Implement slice → Run/use → Review diff → Feedback or accept → Commit checkpoint → Repeat
```

The **commit checkpoint** step is where a verified slice becomes history you can rely on. A confident AI answer is not a save point. A working app you tried and a diff you inspected give you evidence; a commit preserves that evidence-backed state so the next loop starts from solid ground.

### Commit early and often

"Early and often" does not mean committing broken work on purpose. It means: **after a small slice works and the diff matches your plan, save it before starting the next change.** Benefits for beginners:

- **Clear progress:** each commit tells a short story about one bounded improvement
- **Easier recovery:** if the next experiment goes sideways, you can return to the last checkpoint instead of untangling many mixed edits
- **Safer review:** smaller commits are easier to read than one giant "everything changed" snapshot

A helpful rule: if you would struggle to describe the change in one sentence, the slice may be too big. Shrink it, verify it, then commit.

> **Privacy and scope safety:** Keep practice work local and use safe example data. Do not put secrets, passwords, API keys, private URLs, tokens, personal data, or sensitive customer information into commit messages, diffs, screenshots, logs, or AI chats. Commit only the files and changes that belong to the approved slice.

---

## 2. Inspect before you commit: status and diff

Before creating a commit, pause and look at what Git sees. Two beginner-friendly checks are **status** and **diff** (conceptually: "what changed?" and "what exactly changed?").

| Check | Plain-language question | What you learn |
|---|---|---|
| **Status** | "Which files are changed, added, or not yet included?" | Whether you are about to save the right files—and nothing extra |
| **Diff** | "What lines were added, removed, or modified?" | Whether the change matches your plan, stays in scope, and avoids surprises |

### Why this matters in the build loop

After you **run or use the app** and **review the diff**, status/diff checks confirm that the checkpoint you are about to save is the same focused slice you intended. If you see unrelated files, debug leftovers, or secret values, stop and fix that before committing.

A commit should be **focused and understandable**:

- **Focused:** one slice or one logical fix, not a bundle of unrelated refactors and experiments
- **Understandable:** a short message that says what changed (for example, "Add empty-state message for snack list"), not a vague "updates" or "stuff"

This discipline makes future review easier for you and for anyone you might collaborate with later.

---

## 3. Branches: a safe place for risky experiments

A **branch** is a separate line of work. In plain language: it lets you try something without moving your known-good path forward until you are ready.

Imagine your stable work lives on a main line (often called the main or default branch in many projects). When an idea feels risky—an unfamiliar refactor, a new approach you might abandon, or a change that could break what already works—you can create a branch for that experiment.

### Why branches help

- **Isolation:** experimental edits stay on the experiment's line while your stable checkpoint remains available
- **Review:** you can compare what the experiment changed before deciding to keep it
- **Abandon without losing stable work:** if the idea fails, you can stop using that branch and return to the last good checkpoint on your stable line, without pretending the experiment never existed in a confusing tangle of half-edits

This is especially useful after you have a working checkpoint. The loop becomes: save a good state, branch for the risky slice, test and review, then keep or discard the experiment's path based on evidence.

### What a branch is not

A branch is **not** a substitute for:

- **Backups:** branches live in your repository; they do not replace copies stored elsewhere, device backups, or team backup practices
- **Review:** a branch does not prove code is correct, safe, or in scope—you still run/use the app, inspect diffs, and apply judgment
- **Automatic safety:** you can still make mistakes on a branch; the benefit is clearer separation and easier choices

---

## 4. Avoid destructive reset/force as casual undo

When something goes wrong, it can feel tempting to reach for powerful commands that rewrite history or force changes through. For beginners, treat destructive **reset** and **force** operations as **not** casual undo tools.

Why?

- **They can hide or discard context** you need to understand what happened
- **They can make recovery harder**, especially when you are still learning what each state contains
- **They can create confusion** when collaborating, because others may rely on shared history

Prefer safer, evidence-based habits instead:

- **Return to a checkpoint:** use your last known-good commit as the place to continue from
- **Make a new corrective change:** if the working state is mostly right, fix forward with another small, reviewed slice
- **Use a branch for experiments:** if you are unsure, isolate risk rather than rewriting stable history
- **Ask for help with caution:** if you must share context, remove secrets and private data first

You do not need advanced recovery commands today. The goal is to build a habit: **save good states, inspect before saving, and avoid "nuclear" shortcuts when confused.**

---

## 5. Worked example: "Snack Shelf" tries a risky filter idea

### The project

**Snack Shelf** is the same fictional beginner project from Day 1: a simple local list of snacks you have at home. The learner uses safe example data only (for example, snack names like "Apple slices" or "Pretzels"). No accounts, network services, or real personal information.

### Starting point (stable checkpoint)

The learner has completed a bounded slice from Day 1 and committed a working checkpoint:

- **Working behavior:** if the snack list is empty, the app shows "No snacks on the shelf yet." If items exist, the list shows normally.
- **Evidence gathered earlier:** they ran/used the app in both states and inspected the diff; the change matched the approved plan.
- **Checkpoint:** commit message similar to `Add empty-state message for Snack Shelf list`

### The risky experiment

Now the learner wants to try: **"Add a quick filter so I can type and narrow the snack list."** This feels risky because it touches user input and list rendering together, and the learner is not sure the first attempt will be clean.

### Week 7 spec and Week 9 prompt keep it bounded

The learner writes a small spec note (Week 7 habit):

- **Goal:** let someone type a short word to see matching snack names
- **Acceptance check:** typing "app" in a safe example list containing "Apple slices" and "Pretzels" shows "Apple slices" and hides "Pretzels"; clearing the filter shows both again
- **Out of scope for this experiment:** saving filters, adding categories, changing styling, connecting to any service, or refactoring unrelated code
- **Privacy/scope:** use only fictional snack names; no personal data, no secrets

They draft a prompt (Week 9 habit) asking for a **plan first**, listing constraints, and stating they will run/use the app and inspect status/diff before any commit.

### Using the build loop with a branch mindset

1. **Pick one small slice:** add basic in-memory filtering only
2. **Ask for a plan and approve/adjust it:** the AI proposes filtering plus "while we're here, reorganize the component." The learner adjusts: keep only filtering; no reorganization
3. **Create a space for the experiment (branch concept):** because the change is risky, the learner treats this work as an experiment branch separate from their stable checkpoint (on paper, they label it clearly, e.g. `experiment/snack-filter`)
4. **Implement only that slice:** make the approved change
5. **Run/use the app:** test with safe example data ("Apple slices", "Pretzels") and the filter text "app"
6. **Inspect status and diff:** confirm only expected files changed; no unrelated edits; no secrets or private data
7. **Feed back precise issues or accept:**
   - **If it works:** commit a focused, understandable checkpoint on the experiment line, then review whether to keep it
   - **If it fails:** describe expected vs actual behavior, keep the stable checkpoint safe, and either fix forward in a small step or abandon the experiment line and return to the last stable commit
8. **Repeat:** choose the next small slice based on evidence

### Outcome A: accept after review

The filter behaves correctly for the acceptance check, the diff is focused, and status shows only intended files. The learner commits with a clear message such as `Add basic snack name filter` on the experiment line. After review, they decide this slice is good to keep as part of their project history.

### Outcome B: abandon without losing stable work

The first attempt breaks the empty-state message. Because the learner kept a stable checkpoint and treated the filter as an experiment, they can abandon that experiment path and return to the known-good state where the empty-state behavior still works. No destructive reset is needed as a panic button; the stable save point remains trustworthy.

In both outcomes, the branch concept protects the stable line, but it does **not** replace careful testing, diff review, or backups.

---

## 6. Day 3 preview

Tomorrow is about **fresh sessions, handoff notes and tests**: when to start a new chat, how to pass on what matters, and how a test protects what already works. Today’s commits and experiment branches give you the clear checkpoints that make this easier.

---

## Key terms

| Term | Meaning |
|---|---|
| **Commit** | A saved snapshot of selected changes with a message, used as a checkpoint |
| **Save point / checkpoint** | A known-good state you can return to or build on |
| **Commit early and often** | Saving small, verified slices frequently so progress is clear and recoverable |
| **Status** | A view of which files are changed, added, or ready/not ready to include in a commit |
| **Diff** | A view of the exact line-level changes between versions |
| **Focused commit** | A commit that contains one logical slice, not unrelated mixed changes |
| **Branch** | A separate line of work for developing or experimenting without moving the stable line until ready |
| **Risky experiment** | A change that might break behavior or be abandoned, worth isolating from stable work |
| **Backup** | A separate copy or protection practice outside the branch itself; branches do not replace backups |
| **Review** | Human judgment supported by evidence (run/use behavior, status, diff) to decide if work is correct and in scope |
| **Destructive reset/force** | History-rewriting or forcing operations that are risky as casual undo, especially for beginners |
| **Scope** | The boundary of what a slice includes and excludes |

---

## Worked example summary (quick reference)

**Project:** Snack Shelf (fictional beginner project, safe example data only)
**Stable checkpoint:** empty-state behavior works, verified by run/use + inspected diff, then committed
**Risky experiment:** add basic snack-name filter on an experiment branch/line
**Boundaries from Weeks 7 and 9:** clear goal, acceptance check, out-of-scope items, plan-first prompt, and verification steps
**Before commit:** inspect status and diff; keep the commit focused and understandable
**Safety reminders:** branch is not backup or review; do not use destructive reset/force as casual undo; keep secrets and private data out of commits and messages

---

## Practice / Exercise: paper simulation of commits and a branch experiment (no tools required)

**Goal:** Practice beginner-safe commit and branch decisions on paper. You will **not** use Git commands, AI services, accounts, network access, dependencies, or a running code editor.

### Scenario

You are working on the fictional **Snack Shelf** app locally. You already have a stable working checkpoint: the empty list shows "No snacks on the shelf yet." You want to try a risky experiment: add a basic filter box for snack names. Use only safe example data (e.g., "Apple slices", "Pretzels").

### Step 1 — Plan one small slice and its checkpoint (7 min)

Write:
- **Slice:** the one filtering behavior you will try
- **In scope / out of scope:** at least two items out of scope
- **Acceptance check:** expected behavior for at least two cases (match and no-match or cleared filter)
- **Checkpoint rule:** when in the build loop you would create a commit for this slice (only after which evidence?)

**Completion check:** your answer names a bounded slice, scope boundaries, acceptance checks, and states that commit happens after run/use and diff/status review of a working result.

### Step 2 — Simulate "inspect before commit" with status and diff (8 min)

Imagine you are about to commit and you see this:

```text
Status (simulated):
- modified: src/snackListView.example
- modified: src/snackFilter.example
- modified: notes/personal-passwords.txt   (accidental)

Diff summary (simulated):
- src/snackListView.example: adds filter input and conditional list rendering
- src/snackFilter.example: adds simple text matching helper
- notes/personal-passwords.txt: contains a private password
```

Write:
- **Should you commit now?** yes/no
- **What must be removed or excluded and why?** (include privacy/scope reasoning)
- **What makes a good commit message if/when it is safe?** write one focused, understandable message
- **Which build-loop evidence should exist before the commit?** list at least two items

**Completion check:** you refuse to commit unsafe/unrelated content, protect privacy, propose a focused commit message, and name evidence (run/use behavior and inspected diff/status).

### Step 3 — Branch planning for a risky experiment (10 min)

Fill in a branch plan on paper:

- **Stable checkpoint name/description:** what is already known-good
- **Experiment branch label (fictional):** a clear name (e.g., `experiment/...`)
- **Why a branch is helpful here:** one sentence
- **What a branch does NOT replace:** name backups and review explicitly
- **Abandon plan:** if the experiment breaks the empty-state message, how you return to stable work without using destructive reset/force as casual undo

**Completion check:** your plan isolates the risky experiment, states branch limits (not backup/review), and includes a safe abandon/return path.

### Step 4 — Decide outcomes from evidence (10 min)

Evaluate two simulated outcomes. For each, write **Keep**, **Fix forward (new small slice)**, or **Abandon experiment**, and justify using evidence.

**Outcome X (simulated):**
- Run/use: typing "app" shows "Apple slices" only; clearing shows all items; empty list still shows "No snacks on the shelf yet."
- Status/diff: only `src/snackListView.example` and `src/snackFilter.example` changed; matches plan

**Outcome Y (simulated):**
- Run/use: filter works, but empty list now shows a blank area instead of "No snacks on the shelf yet."
- Status/diff: same two files changed, but behavior regressed

**Completion check:** you make two evidence-based decisions, reference run/use and diff/status, and avoid recommending destructive reset/force as casual undo.

### Use the Diff Reviewer

1. Open **Diff Reviewer** with the button at the top of this lesson, or from the Spec Pack, and work through three rounds of changes waiting to be committed.
2. Decide which files belong in the commit and what is wrong with each part of the diff. Then commit, fix forward or abandon the experiment.

### Exercise checklist

- [ ] I defined a bounded slice with scope, acceptance checks, and a commit-after-evidence rule
- [ ] I simulated inspecting status/diff and refused to commit unsafe or unrelated content
- [ ] I wrote a focused, understandable commit message for a safe change
- [ ] I planned a risky experiment on a branch and stated that branches do not replace backups or review
- [ ] I chose keep/fix/abandon outcomes based on evidence without using destructive reset/force as casual undo
- [ ] I used only safe, fictional example data and did not rely on Git commands, AI services, accounts, network access, or dependencies

---

## Quiz (answers at the bottom)

1. In beginner-safe terms, what is a commit, and why is it useful in the Week 11 build loop?
2. What does "commit early and often" mean in this lesson, and what does it *not* mean?
3. Why should you inspect status and diff before committing?
4. Give two qualities of a good beginner commit described in this lesson.
5. What is a branch, and how can it help with a risky experiment?
6. Name two things a branch is **not** a substitute for.
7. Why should destructive reset or force operations not be used as casual undo?
8. In the Snack Shelf example, what evidence helps you decide to keep or abandon the filter experiment?
9. What kinds of information must be kept out of commits, messages, diffs, and practice materials?

<details>
<summary>Answers</summary>

1. A **commit** is a saved snapshot of selected changes with a message—a checkpoint. In the build loop, it preserves a verified working state after you run/use the app and review the diff, so you can repeat safely from a known-good point.
2. It means saving small, verified, working slices frequently so progress is clear and recoverable. It does **not** mean committing broken work on purpose or bundling unrelated changes into one snapshot.
3. **Status** shows which files are included or changed; **diff** shows exact line-level edits. Together they help confirm the commit is focused, in scope, and free of surprises or unsafe content.
4. A good commit is **focused** (one logical slice) and **understandable** (a clear message describing what changed). (Other valid phrasing from the lesson may also be accepted.)
5. A **branch** is a separate line of work. It helps by isolating risky experiments so they can be reviewed or abandoned without losing the stable checkpoint/line of work.
6. A branch is not a substitute for **backups** and not a substitute for **review** (testing, diff inspection, and judgment are still required).
7. They can discard or obscure context, make recovery harder, and cause confusion—especially for beginners and collaborators—so they should not be treated as everyday undo shortcuts.
8. Evidence such as **run/use behavior** against acceptance checks, and **inspected status/diff** showing the change is focused and in scope (and no regressions or unsafe content).
9. Secrets and sensitive/private information: passwords, API keys, tokens, private URLs, personal data, and customer/confidential data. Use safe example data and placeholders instead.

</details>

---

## Notes / branch-planning template

```text
Date:
Project / context (fictional or local, safe data only):

Stable checkpoint (known-good)
- Last working behavior:
- Commit/checkpoint description or message:
- Evidence it was verified (run/use + diff/status):

Proposed risky experiment (one slice)
- Goal:
- In scope:
- Out of scope:
- Acceptance check(s):
- Why this is risky:

Branch plan (separate line of work)
- Experiment branch label (conceptual/fictitious name):
- What stays stable while experimenting:
- Reminder: branch is NOT a backup and NOT a review

Before any commit (inspect)
- Status: which files changed/added?
- Diff: does it match the plan and scope?
- Privacy/scope check: no secrets, tokens, private URLs, or personal/sensitive data

Commit plan (if safe and verified)
- Focused change summary (one logical slice):
- Understandable commit message:
- Evidence gathered (run/use results + diff/status reviewed):

Decision after review
- Keep / fix forward (new small slice) / abandon experiment:
- Reason (expected vs actual, scope, risk):

If abandoning (safe recovery)
- Return to stable checkpoint:
- What I learned for the next slice:
- Note: avoid destructive reset/force as casual undo

Next slice
-
```

**Tomorrow:** Prepare verified, well-checkpointed changes for review and sharing when your course outline calls for it, building on clear commits and focused diffs.

