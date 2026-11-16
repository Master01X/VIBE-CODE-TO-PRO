# Week 10 · Day 4: The Untangling Playbook — Stop, Compare, Decide

**Study time:** ~1.5 hrs  |  **Reading:** ~45 min  |  **Practice:** ~35 min  |  **Quiz + notes:** ~10 min

## What you'll learn today

- How to pause safely when a project has accumulated uncertain fixes
- How to identify a known-good version-control state
- When a deliberate revert is safer than continuing to patch
- How to reproduce a problem and record a useful baseline
- How to choose a small next step without losing work or hiding evidence

---

## 1. Stop adding changes to an unclear state

When fixes keep stacking up, another edit can make it harder to understand what is broken. Start by pausing feature work and preserving the current state so you can compare it with a known-good point.

“Stop” does not mean delete work or abandon the project. It means do not add another speculative patch until you understand what changed and what outcome you need.

---

## 2. Find the last known-good state

A **known-good state** is a commit or saved checkpoint with evidence that the relevant behavior worked. It is not necessarily the newest commit, and it may not represent the whole app as perfect.

Use the project's normal version-control tools to:

- identify when the behavior last worked,
- inspect the commits and files changed since then,
- compare the current state with that point,
- keep any valuable uncommitted work safe while investigating.

Do not overwrite or discard work you do not understand. If you are new to version control, ask for a read-only comparison first and confirm what would be changed before running a destructive operation.

---

## 3. Decide: revert or repair

| Situation | A reasonable next step |
|---|---|
| A small, recent change clearly caused the problem and can be safely undone | Consider reverting that change, then redo it in smaller steps |
| Several changes overlap or the cause is uncertain | Preserve the state and diagnose before deciding |
| The current branch contains valuable work that must not be lost | Create a safe checkpoint or ask for help before changing history |
| The issue can be reproduced and the cause is supported by evidence | Make one focused repair with a test |

A **revert** creates a new change that undoes a previous change while keeping history. Avoid rewriting or deleting history unless your team explicitly approves and you understand the consequences. When unsure, stop and ask for guidance.

---

## 4. Reproduce the behavior before repairing it

Write down:

- the expected result,
- the actual result,
- the smallest steps that produce it,
- the environment and state needed,
- how often it happens,
- a test or observation that would show a fix worked.

A reliable reproduction turns a vague report into evidence. If it cannot be reproduced, record that too; do not claim a cause is proven.

---

## 5. Ask for diagnosis before edits

An effective request can set a no-edit boundary:

```text
Do not edit files or run commands that change project state.

Expected: the learner receives one reminder.
Actual: the fictional test scenario receives two.
Known-good point: saved checkpoint "reminder-single-job".
Observed since then: two reminder handlers were added.

Compare the relevant changes, list likely causes with evidence, and suggest
small read-only checks that could distinguish them. Tell me what you cannot
confirm yet. Wait for approval before proposing an edit.
```

Ask for a diagnosis, ranked possibilities, and small checks. Then review that evidence yourself before authorizing a repair.

---

## 6. Keep a safe trail of the investigation

Record:

```text
Symptom:
Expected behavior:
Reproduction:
Known-good state:
Changes since then:
Checks performed:
Decision (revert / repair / investigate):
Reason and evidence:
Next step:
```

Keep the note free of secrets, private data, and unnecessary internal details. A good trail makes it easier to resume in a fresh session without repeating guesses.

---

## Key terms (add to your notes)

| Term | Meaning |
|---|---|
| **Known-good state** | A saved point with evidence that the relevant behavior worked |
| **Revert** | A new version-control change that undoes an earlier change |
| **Reproduction** | Minimal steps that make a reported behavior happen consistently |
| **Baseline** | The recorded behavior and state used for comparison |
| **Read-only check** | An inspection that does not alter project files or state |
| **Speculative patch** | A change made without enough evidence that it addresses the cause |

---

## Practice / Exercise (≈35 min): Choose a safe untangling path

**Goal:** Plan a fictional investigation without touching a real repository or running commands.

### Step 1: Read the timeline (8 min)

```text
StudySprint reminder history (fictional)
- Monday: checkpoint "one reminder" passes its focused test.
- Tuesday: a formatting update changes the notification template.
- Wednesday: a new scheduler is added while the old job remains.
- Thursday: a quick browser-side check is added; duplicate reminders continue.
- Current state: test report is incomplete; local work is not yet committed.
```

**Task:** Identify what is known, what is unknown, and which change is the strongest lead—not yet a proven cause.

**Completion check:** You separate evidence from guesses and notice the uncommitted work.

### Step 2: Choose a safe comparison (8 min)

Write what you would inspect between the Monday checkpoint and the current state. Include how you would preserve uncommitted work before any change.

**Completion check:** Your plan starts with comparison and preservation, not deletion or another patch.

### Step 3: Decide what evidence is missing (10 min)

List two read-only checks that could help distinguish whether duplicate delivery comes from scheduling or message formatting. Mark any check that needs a test environment or teammate approval.

**Completion check:** Your checks are small and do not modify production or real user data.

### Step 4: Draft the decision note (9 min)

Write a short note choosing one of: revert, repair, or investigate further. State the evidence that supports your choice and what would change your mind.

**Completion check:** The decision is reversible where possible and does not claim certainty without evidence.

### Final checklist

- [ ] I know to pause before adding another speculative patch
- [ ] I can explain what makes a state “known-good”
- [ ] I know to preserve valuable uncommitted work
- [ ] I can distinguish revert from history rewriting
- [ ] I can write expected/actual behavior and a reproduction
- [ ] I can request read-only diagnosis before approving edits

---

## Quiz (answers at the bottom)

1. What should you do when you no longer understand the effects of recent fixes?
2. Is the newest commit always the known-good state?
3. What is the difference between reverting a change and deleting history?
4. Name three details to include in a reproduction note.
5. Why preserve uncommitted work before an untangling step?
6. When is a repair more appropriate than a revert?
7. What boundary can you set when asking an assistant for a diagnosis?

<details>
<summary>Answers</summary>

1. Pause new edits, preserve the current state, and gather evidence before choosing another change.
2. No. A known-good point is one with evidence that the relevant behavior worked.
3. A revert adds a new change that undoes an earlier one; deleting or rewriting history removes or changes the historical record and can affect collaborators.
4. Examples: expected result, actual result, minimal steps, environment, frequency, and a check for success.
5. So valuable work is not lost while comparing or changing project state.
6. When the problem is reproducible and evidence supports a specific, focused correction.
7. Ask for read-only inspection, no edits, likely causes with evidence, and small checks; require approval before changes.

</details>

---

## Your notes template

```text
Today I learned:
-
The last known-good point I would compare against:
-
One thing I would preserve before changing state:
-
The evidence I need before choosing revert or repair:
-
```

**Tomorrow:** Practice reproducing a bug, tracing evidence to a root cause, and checking one focused fix.
