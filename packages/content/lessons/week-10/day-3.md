# Week 10 · Day 3: Keep Changes Small, Consistent, and Testable

**Study time:** ~1.5 hrs  |  **Reading:** ~45 min  |  **Practice:** ~35 min  |  **Quiz + notes:** ~10 min

## What you'll learn today

- Why small, focused changes are easier to understand and verify
- How to ask an AI to follow patterns already used in a project
- How tests and acceptance criteria make intended behavior visible
- How to review scope and diffs before accepting a change
- How to leave a useful handoff when work must continue in another session

---

## 1. Make one change you can explain

A request that combines several unrelated goals is difficult to review. If the result breaks, it may also be difficult to identify which part caused the problem.

Prefer a sequence of small changes where each one has:

- one clear user-visible or internal outcome,
- a small, named scope,
- acceptance criteria,
- a focused verification step,
- a reviewable diff.

Small does not always mean “one line.” It means the change has one coherent purpose and can be evaluated on its own.

---

## 2. Follow the local pattern

An AI may know a common framework pattern but miss the convention your project already uses. Before asking it to add a similar feature:

1. Point to a nearby example that does the same kind of work.
2. Ask it to summarize the pattern it sees.
3. Confirm that pattern is still appropriate for the new task.
4. Ask for the smallest change that follows it.
5. Review the diff for duplicated helpers, inconsistent errors, or unrelated files.

Do not blindly preserve a nearby bug or outdated design. If the existing pattern appears wrong, ask for a diagnosis and propose a deliberate change instead of quietly creating a second pattern.

---

## 3. Turn behavior into checks

Acceptance criteria describe outcomes; tests provide repeatable evidence about those outcomes.

For a fictional StudySprint reminder label change:

```text
Acceptance criteria
- The settings page says "Weekly reminder".
- The existing reminder schedule does not change.
- The label remains readable on a narrow screen.
- The focused settings tests pass.
```

The criteria identify both what should change and an important behavior that must not change. A focused test is most valuable when it would fail if the required behavior regressed.

If automated tests do not exist for a behavior, record a manual check and its result. Do not claim tests passed if they were not run.

---

## 4. Review the diff as part of the task

Before accepting a change:

- Check every changed file against the agreed scope.
- Read the whole diff, not only the summary.
- Look for duplicated logic, changed defaults, removed checks, and unexplained configuration edits.
- Confirm error and loading states still make sense.
- Run the focused checks that match the acceptance criteria.
- Ask for an explanation of any change you cannot account for.

An assistant's completion message is not a substitute for reviewing the actual change and verification output.

---

## 5. End a session with a reliable handoff

When work must continue later, leave a short state summary:

```text
Goal:
What changed:
Files and decisions:
Checks run and exact results:
Open questions or known risks:
Next smallest step:
```

Keep it factual. Mark incomplete checks and uncertainties clearly. A new session should be able to resume without assuming that unverified work is complete.

---

## Key terms (add to your notes)

| Term | Meaning |
|---|---|
| **Focused change** | A coherent edit with one clear purpose |
| **Acceptance criteria** | Observable conditions that define success |
| **Regression** | A previously working behavior that breaks after a change |
| **Diff** | The line-by-line view of what changed |
| **Focused test** | A check aimed at the behavior the current task changes |
| **Handoff** | A concise record of current state and the next step for continuing work |

---

## Practice / Exercise (≈35 min): Scope and verify a small change

**Goal:** Use fictional requirements to plan one focused change and review evidence without editing a real project.

### Step 1: Narrow the request (8 min)

Starting request: “Improve reminders, clean up settings, and fix any related problems.”

Rewrite it as a single task: update the settings label to “Weekly reminder” without changing reminder scheduling or other settings.

**Completion check:** Your rewritten task has one observable outcome and explicit exclusions.

### Step 2: Add acceptance criteria (8 min)

Write at least three checks. Include the label, a behavior that must remain unchanged, and one usability condition.

**Completion check:** Another learner could decide whether each criterion passed.

### Step 3: Choose the example and test (9 min)

Name one existing settings label or component to inspect for style. Then describe a focused test or manual check that would verify the new label and the unchanged scheduling behavior.

**Completion check:** Your verification matches the scope and does not claim an unrun test passed.

### Step 4: Review a fictional diff summary (10 min)

```text
Requested: change one settings label.
Reported diff:
- settings label updated
- reminder scheduler rewritten
- new date-format package added
- unrelated README wording changed
Checks: "Everything should be fine."
```

List the changes that need explanation or removal, and write one concise follow-up question for the assistant.

**Completion check:** You flag scope drift, ask for exact verification evidence, and do not accept the summary as proof.

### Final checklist

- [ ] I can split broad requests into coherent tasks
- [ ] My acceptance criteria cover both intended change and important non-changes
- [ ] I know how to use a nearby pattern without copying a bug
- [ ] I review every changed file and ask about unexplained scope
- [ ] I report exact test results and uncertainty honestly
- [ ] My handoff names the next smallest step

---

## Quiz (answers at the bottom)

1. What makes a change “focused”?
2. Why should an assistant inspect a nearby example before adding similar behavior?
3. What is the purpose of acceptance criteria?
4. Why read the full diff rather than trusting a summary?
5. What should you do when a change touches files outside the agreed scope?
6. If a test was not run, how should the handoff describe it?
7. Name two useful items in a session handoff.

<details>
<summary>Answers</summary>

1. It has one coherent purpose and can be understood and verified independently.
2. To follow the project's conventions while checking whether the pattern is still appropriate.
3. They make success observable and clarify both what should change and what should remain true.
4. The summary can omit scope drift, changed defaults, duplicated logic, or other important details.
5. Review the files, ask why they changed, and explicitly decide whether they belong in the task.
6. State that it was not run; do not imply it passed.
7. Examples: goal, files changed, decisions, checks with exact results, risks, open questions, and next step.

</details>

---

## Your notes template

```text
Today I learned:
-
A request I can make more focused:
-
An acceptance criterion I will add:
-
The first thing I will inspect in a diff:
-
```

**Tomorrow:** Follow the untangling playbook to find a known-good state, reproduce a problem, and choose between a careful repair and a revert.
