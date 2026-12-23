# Week 5 · Day 10: Reviewing AI Changes Like a Pull Request

**Study time:** ~1.5 hrs  |  **Reading:** ~45 min  |  **Practice:** ~35 min  |  **Quiz + notes:** ~10 min

## What you'll learn today

- What a **pull request (PR) review** is, and why you should review every AI change the same way, even when you work alone
- How to **read every changed file** in a diff, including the ones you did not expect
- How to ask **"why is this change here?"** for each part, and what to do when there is no good answer
- How to spot the riskiest kind of change: **removed checks, tests, validation or error handling**
- How to write review comments that are specific, kind and actionable
- How to decide between **approve**, **request changes** and **start over**

---

## Safety and boundaries

This lesson uses **fictional diffs**.

- The practice is a paper review. You do not need a code-hosting account or a real repository today.
- When you review real changes later, check that a diff contains no keys, passwords or personal data before you paste it into an AI tool or a public comment.
- Review only code you own or have been asked to review.

---

## 1. Why review like a pull request

On a team, nobody merges their own work unread: a teammate reviews the **pull request** first. An AI is a very fast teammate that never gets tired and is sometimes confidently wrong. Reviewing its change as a pull request, even on a solo project, keeps you the person who decides what goes into your code.

You already read diffs with `git diff` in Week 5 Day 1. Today adds the habits of a careful reviewer: read everything, question everything, and look hardest at what was **removed**.

> **Rule:** You merge what you understand. If you cannot explain why a line changed, it is not ready.

---

## 2. Start from the request, not the code

Before opening the diff, write down:

- **What was asked:** the request, in one or two sentences
- **Which files should change:** your best guess
- **How you will know it works:** the acceptance check

Then compare. A change that touches files you did not expect, or does more than you asked, is the first thing to question. This is the same scope habit as the scoped prompts of Week 9 Day 4, applied after the fact.

---

## 3. Read every changed file

Start with the summary of changed files:

```text
 src/jar.js          | 24 ++++++++++++-----
 src/jar.test.js     |  9 +-------
 src/validate.js     |  6 +----
 package.json        |  1 +
 README.md           | 12 ++++++------
```

Then read each file's diff, top to bottom:

- `+` lines were added, `-` lines were removed, other lines are context.
- **Do not skip** small files, configuration or tests. Small changes there often matter most.
- Look for files that should **not** be there: lock files you did not expect, configuration, generated folders, `.env`.
- Check that nothing sensitive was added: keys, tokens, real emails, debug output.

---

## 4. Ask "why is this here?"

For each part of the diff, you should be able to give a reason that links back to the request:

| Change | Reason it is there | Verdict |
|---|---|---|
| New `resetToday()` in `jar.js` | The requested reset button | Expected |
| Renamed `count` to `tapCount` everywhere | Not requested | Ask to remove: unrelated refactor |
| New dependency in `package.json` | Not explained | Ask why; prefer no new dependency |
| `README.md` rewritten | Not requested | Ask to remove or split into its own change |

When there is no reason, ask the AI to explain that specific change, then decide. "It looked cleaner" is not a reason to accept unrelated changes inside a feature.

---

## 5. Look hardest at what was removed

AI tools sometimes make a failing check pass by **removing the check**. These are the changes to look for first:

| Removed or weakened | What it looks like in a diff |
|---|---|
| A test | `-  it('rejects an empty name', ...)` or a test changed to `it.skip` |
| An assertion | An `expect(...)` line deleted, or its expected value changed to match the new (wrong) output |
| Validation | `-  if (goal < 1 \|\| goal > 7) return error` |
| Error handling | A `try`/`catch` removed, or an error swallowed with an empty `catch {}` |
| An access check | `-  if (!user.canEdit(note)) return forbidden` |
| A guardrail | A new `eslint-disable`, `@ts-ignore`, `any`, or a loosened configuration (Week 10 Day 3) |

A removed test or check needs a written reason that you agree with, for example "this behaviour was removed on purpose and the spec says so". Otherwise, request changes.

---

## 6. Write useful review comments

A good comment names the place, the problem and the change you want:

- **Specific:** "`src/validate.js` line 12: the 1–7 range check was removed. Please restore it."
- **Actionable:** "Please split the README rewrite into a separate change."
- **Kind and factual:** describe the code, not the author.
- **Not useful:** "Looks wrong", "Fix this", "Why??".

Then choose:

| Decision | When |
|---|---|
| **Approve** | Every change is explained, nothing important was removed, the checks and tests pass, and the acceptance check works |
| **Request changes** | Some parts are fine, others need fixing; list each needed change |
| **Start over** | The change is mostly unrelated, too big to review, or keeps returning the same problem; narrow the request and try again |

---

## 7. Worked example: reviewing "Add a daily goal" for Habit Jar

**Request:** "Let the learner set a daily goal from 1 to 7 and show it under the jar." You expected changes in `jar.js`, `goal.js` and a test file. The AI's diff:

```diff
 src/goal.js
-export function setGoal(value) {
-  if (!Number.isInteger(value) || value < 1 || value > 7) {
-    throw new Error('Goal must be a whole number from 1 to 7');
-  }
-  goal = value;
-}
+export function setGoal(value) {
+  goal = Number(value);
+}

 src/goal.test.js
-  it('rejects a goal of 9', () => {
-    expect(() => setGoal(9)).toThrow();
-  });
+  it('sets the goal', () => {
+    setGoal(3);
+    expect(getGoal()).toBe(3);
+  });

 src/jar.js
+  goalLabel.textContent = `Goal: ${getGoal()} a day`;

 package.json
+    "lodash": "^4.17.21",
```

| Finding | Why it matters | Review comment |
|---|---|---|
| Range check removed from `setGoal` | A goal of 9, 0 or "abc" is now accepted | Restore the 1–7 whole-number check |
| Test for 9 replaced by a happy-path test | The rule is no longer tested | Keep the new test and restore the rejection test |
| `lodash` added | Not used anywhere in the diff | Remove the dependency |
| Goal label in `jar.js` | The requested feature | Fine |

**Decision:** request changes. The second version restored the check and the test, removed `lodash`, and kept the label. The tests passed, `npm run check` was clean, and setting 9 showed an error. Approve.

---

## Key terms (add to your notes)

| Term | Meaning |
|---|---|
| **Pull request (PR)** | A proposed change that is reviewed before it is merged into the main code |
| **Code review** | Reading a change to decide whether it is correct, safe and ready |
| **Diff** | The lines added and removed by a change |
| **Scope creep** | A change that does more than was asked |
| **Unrelated refactor** | Restructuring code that was not part of the request |
| **Regression** | Something that worked before and breaks after a change |
| **Request changes** | A review decision that lists what must be fixed before approval |
| **Approve** | A review decision that the change is ready to merge |

---

## Practice / Exercise (≈35 min): Review a fictional AI change

**Goal:** Review a fictional diff as a pull request, write comments and make a decision. Keep this exercise on paper.

### Step 1: Write the expectation (5 min)

**Request:** "In a fictional notes app, show a warning before deleting a note."

**Task:** Write the files you expect to change and the acceptance check.

**Completion check:** You named at most three files and a check that a person can observe.

### Step 2: Read the diff (12 min)

```text
 src/notes.js        | 18 ++++++++++------
 src/notes.test.js   | 11 ++--------
 src/auth.js         |  4 +---
 .eslintrc.json      |  2 +-
```

- `notes.js`: adds `confirm('Delete this note?')` before deleting
- `notes.test.js`: deletes the test "only the owner can delete a note"
- `auth.js`: removes `if (note.ownerId !== user.id) return forbidden()`
- `.eslintrc.json`: turns off the `no-alert` rule

**Task:** For each file, write why it might be there and whether it belongs in this change.

**Completion check:** You flagged the removed ownership check and its removed test as the most serious findings.

### Step 3: Write review comments (10 min)

**Task:** Write one specific, actionable comment for each file.

**Completion check:** Each comment names the file, the problem and the requested change; none says only "wrong".

### Step 4: Decide (8 min)

**Task:** Choose approve, request changes or start over, and explain. Then write the follow-up request you would send.

**Completion check:** Your decision is "request changes" or "start over", and the follow-up restores the access check and its test and keeps the lint rule.

### Use the Pull Request Desk

1. Open **Pull Request Desk** from Spec Pack (Prompting tools, Code review tab) and review three pull requests from an agent.
2. For each one, say what you expect, judge every file and leave your comments, then check the second version, decide and write the message.

### Final checklist

- [ ] I write down the request and expected files before reading a diff
- [ ] I read every changed file, including tests and configuration
- [ ] I can explain why each change is there, or I ask
- [ ] I look first for removed tests, checks, validation and error handling
- [ ] I write specific, kind, actionable review comments
- [ ] I can choose between approve, request changes and start over
- [ ] I used only fictional diffs and pasted no secrets

---

## Quiz (answers at the bottom)

1. Why review an AI change like a pull request when you work alone?
2. What should you write down before reading the diff?
3. Name three kinds of removed lines that deserve the closest look.
4. A test was changed to `it.skip`. What does that mean for the review?
5. What makes a review comment useful?
6. When should you choose "start over" instead of "request changes"?
7. A change touches a configuration file you did not expect. What do you do?

<details>
<summary>Answers</summary>

1. You decide what goes into your code; reviewing catches confident mistakes, unrelated changes and removed safety checks before they are merged.
2. The request, the files you expect to change, and the acceptance check.
3. Examples: tests or assertions, validation, error handling, access checks, and guardrails such as lint or type rules.
4. The test no longer runs, so its behaviour is no longer checked; it needs a reason you agree with, or it must be restored.
5. It names the file and line, explains the problem and states the change wanted, in a factual and kind way.
6. When the change is mostly unrelated, too big to review, or keeps returning the same problem.
7. Ask why it changed, and remove it from this change unless the reason is part of the request.

</details>

---

## Your notes template

```text
Today I learned:
-
My review checklist (in order):
-
The removed line I will always look for:
-
A review comment I wrote that I am proud of:
-
```

**Tomorrow:** Turn your expectations into real automated tests and run them with a test runner.
