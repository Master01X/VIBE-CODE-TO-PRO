# Week 10 · Day 5: Find the Root Cause Before Fixing the Symptom

**Study time:** ~1.5 hrs  |  **Reading:** ~45 min  |  **Practice:** ~35 min  |  **Quiz + notes:** ~10 min

## What you'll learn today

- How to turn a vague bug report into a repeatable observation
- How to use evidence to rank possible causes without guessing
- How to ask an AI for a diagnosis and small checks before requesting edits
- How to test one root-cause fix and check for regressions
- How to document what remains uncertain

---

## 1. Start with a clear symptom

A useful bug report separates expectation from observation:

```text
Expected: a learner receives one reminder for the week.
Actual: the test account receives two reminders.
When: after the scheduler runs twice in the test scenario.
Scope: reminder delivery only; other notification types are not checked yet.
```

Avoid adding an unverified explanation such as “the database is duplicating rows.” That may be a useful hypothesis, but it is not yet a fact.

---

## 2. Build a small evidence trail

Before editing code:

1. Reproduce the behavior using the smallest safe test case.
2. Record the steps, environment, and observed result.
3. Check recent changes and the relevant code path.
4. Read existing tests, logs, and decisions that relate to the behavior.
5. List plausible causes and the evidence for or against each.
6. Choose one small, non-destructive check to distinguish the leading causes.

Prefer checks that observe before they change. If a check may alter data or affect a shared system, stop and get approval for a safe test environment.

---

## 3. Ask the assistant to reason from evidence

Use a prompt that makes the boundary clear:

```text
Do not edit files yet.

Expected: one reminder per learner each week.
Observed: two deliveries in the fictional test run after the scheduler runs twice.
Relevant evidence: two scheduler handlers are registered; the current test does
not cover repeated runs.

Rank plausible causes, cite the evidence for each, and propose the smallest
read-only check that could distinguish them. State what is unknown. Wait for
approval before changing anything.
```

Ask for a diagnosis, not a confident-sounding guess. If the assistant proposes a change immediately, ask what evidence supports it and whether a smaller check is possible.

---

## 4. Fix one cause, then verify the behavior

Once evidence supports a root cause:

- Agree on one focused fix and its scope.
- Add or update a test that would fail before the fix and pass afterward.
- Check important neighboring behavior for regressions.
- Read the full diff and confirm no unrelated changes were included.
- Record the exact checks run and their results.

If the test does not reproduce the original behavior or the fix does not resolve it, stop and update the diagnosis. Do not layer another patch on without understanding the new evidence.

---

## 5. Separate facts, hypotheses, and decisions

| Label | Example |
|---|---|
| **Fact** | Two handlers are registered in the current test setup |
| **Hypothesis** | Both handlers send the same reminder |
| **Check** | Observe which handler runs in an isolated test |
| **Decision** | Remove the duplicate registration if the check confirms it |

This makes reasoning auditable and helps a new session continue without treating an earlier guess as established truth.

---

## Key terms (add to your notes)

| Term | Meaning |
|---|---|
| **Root-cause analysis** | Finding and verifying the underlying reason for a behavior |
| **Reproduction** | Minimal steps that make a symptom happen reliably |
| **Hypothesis** | A possible explanation that still needs a check |
| **Evidence** | An observation or test result supporting or weakening an explanation |
| **Regression test** | A repeatable check that protects behavior from breaking again |
| **Regression** | A previously working behavior that breaks after a change |

---

## Practice / Exercise (≈35 min): Rank the fictional causes

**Goal:** Practice evidence-based diagnosis without editing or running a real project.

### Step 1: Read the report (7 min)

```text
StudySprint demo (fictional)
Expected: one weekly reminder.
Observed: two reminders in a test run.
Evidence A: two scheduler registrations appear in the configuration note.
Evidence B: the test runs the scheduler once; no repeated-run case exists.
Evidence C: the email template was changed in the same week.
```

**Task:** List the facts separately from at least three hypotheses.

**Completion check:** You do not state that the template change caused duplication without evidence.

### Step 2: Rank causes (8 min)

For each hypothesis, write supporting evidence, missing evidence, and confidence (low/medium/high).

**Completion check:** Confidence reflects the evidence rather than how plausible a story sounds.

### Step 3: Choose a small check (10 min)

Choose a safe, read-only check that could distinguish scheduler duplication from a repeated-delivery behavior. State where it would run and what result would support each cause.

**Completion check:** The check is isolated and does not send real messages or alter production data.

### Step 4: Write a diagnosis prompt (10 min)

Draft a prompt that says “do not edit,” includes expected/actual behavior and evidence, asks for ranked causes and a small check, and requires unknowns to be named.

**Completion check:** The AI is asked to reason from evidence and wait for approval before edits.

### Final checklist

- [ ] I can separate observed facts from hypotheses
- [ ] I can describe a minimal reproduction
- [ ] I can rank causes with supporting and missing evidence
- [ ] I ask for read-only checks before speculative edits
- [ ] I know to test the root-cause fix and relevant regressions

---

## Quiz (answers at the bottom)

1. Why should a bug report separate observed behavior from a suspected cause?
2. What makes a reproduction useful?
3. What should an assistant provide in a diagnosis-first response?
4. Why prefer a read-only check early in an investigation?
5. When should a test be added or updated?
6. If a fix does not resolve the symptom, what should happen next?
7. Name the difference between a fact and a hypothesis.

<details>
<summary>Answers</summary>

1. It prevents an unverified explanation from being treated as fact and helps choose a test that distinguishes causes.
2. It uses minimal, repeatable steps and records the relevant environment and result.
3. Ranked possible causes, supporting evidence, small distinguishing checks, and explicit unknowns without editing.
4. It gathers evidence while reducing the risk of changing state or adding new variables.
5. Alongside the focused fix, so the original behavior is checked and future regressions are visible.
6. Stop, record the new evidence, and revise the diagnosis rather than adding another blind patch.
7. A fact is observed or verified; a hypothesis is a possible explanation that still needs testing.

</details>

---

## Your notes template

```text
Today I learned:
-
One fact from the exercise:
-
One hypothesis that still needs evidence:
-
The smallest check I would run:
-
```

**Tomorrow:** Apply the untangling process to a fictional rescue mission, from baseline and diagnosis through one verified repair.
