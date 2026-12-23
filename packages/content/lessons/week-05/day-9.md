# Week 5 · Day 9: Linting, Formatting and Type Checking as Early Guardrails

**Study time:** ~1.5 hrs  |  **Reading:** ~45 min  |  **Practice:** ~35 min  |  **Quiz + notes:** ~10 min

## What you'll learn today

- What a **linter**, a **formatter** and a **type checker** each catch, and what none of them can catch
- Why these checks are **early guardrails** for AI-written code: they flag many mistakes in seconds, before you run the app
- How to **read a lint or type error**: file, line, rule name and message
- How to decide between **fixing the cause**, changing a rule on purpose, and the bad habit of silencing a warning
- How to run all three checks with one project command and make them part of every change
- How to ask an AI to fix check failures without hiding them

---

## Safety and boundaries

This lesson uses **fictional files and fictional check output**.

- The practice is reading and deciding on paper. You do not need to install or configure any tool today.
- When you try these tools later, run them in a practice project first. Checks only read your files, but automatic "fix" options rewrite them, so commit first.
- Do not paste private code or keys into a website that offers to "check your code"; use the tools inside your own project.

---

## 1. Three checks, three jobs

| Check | Question it answers | Example tools | Example finding |
|---|---|---|---|
| **Formatter** | Is the code laid out consistently? | Prettier, Black | Mixed quotes, long lines, uneven indentation |
| **Linter** | Does the code contain a likely mistake or a risky pattern? | ESLint, Ruff | A variable that is never used, `==` instead of `===`, a missing `await` |
| **Type checker** | Do the kinds of values fit where they are used? | TypeScript (`tsc`), mypy | Passing text where a number is expected, reading a property that may not exist |

None of them knows **what you meant**. A program can pass all three and still do the wrong thing. They clear away whole families of small mistakes so your review (Week 10 Day 4) and your tests (Week 10 Day 5) can focus on behaviour.

> **Rule:** Formatting is about looks, linting is about likely bugs, type checking is about values fitting together. Run all three before you review a change.

---

## 2. Why guardrails matter with AI-written code

An AI can produce many lines quickly, and its mistakes tend to be the small, repeated kind these tools are good at: a variable it declared and never used, an `await` it forgot, a function called with the wrong kind of value, an import of something that does not exist. Running the checks takes seconds and turns a vague worry ("is this right?") into a short list of specific lines to look at.

They also keep the **diff readable**. If the formatter runs on every change, a review shows only real changes, not a thousand lines of re-indented code.

---

## 3. Reading the output

Most tools print one finding per line in a similar shape:

```text
src/jar.js
  12:9   error    'total' is assigned a value but never used   no-unused-vars
  27:5   error    Expected '===' and instead saw '=='          eqeqeq

src/goal.ts:8:14 - error TS2345: Argument of type 'string' is not assignable to parameter of type 'number'.
```

| Part | Meaning |
|---|---|
| `src/jar.js` / `src/goal.ts` | The file |
| `12:9` | Line 12, column 9 |
| `error` / `warning` | How seriously the project treats it |
| The message | What the tool noticed, in words |
| `no-unused-vars`, `TS2345` | The rule name or code; search it to read the full explanation |

Read the **first** error first. One root mistake often causes several later errors, and fixing it can clear the rest.

---

## 4. Fix the cause, do not silence the alarm

Every finding leaves three choices:

1. **Fix the cause.** Almost always the right answer. Remove the unused variable, use `===`, convert the text to a number.
2. **Change the rule on purpose.** Sometimes a rule does not fit the project. Change it in the configuration, for the whole project, with a written reason, and agree it with anyone you work with.
3. **Silence it.** Comments such as `// eslint-disable-next-line`, `// @ts-ignore` or the type `any` turn the alarm off without fixing anything.

AI tools sometimes "fix" a failing check by adding a silencing comment, loosening the configuration or deleting the line that was checked. Treat that as a failed fix. If a disable comment is ever truly needed, it should name the rule and explain why on the same line, and you should be able to defend it in review.

---

## 5. One command for all three

Projects usually wire the checks into scripts so everyone runs them the same way:

```json
{
  "scripts": {
    "format": "prettier --write .",
    "format:check": "prettier --check .",
    "lint": "eslint .",
    "typecheck": "tsc --noEmit",
    "check": "npm run format:check && npm run lint && npm run typecheck"
  }
}
```

- `format` **rewrites** files; `format:check` only **reports**. Run the rewriting version on your own machine, the checking version in automated checks.
- `npm run check` runs the steps in order and stops at the first one that fails. To see every finding at once, run the steps one by one: `npm run format:check`, `npm run lint`, `npm run typecheck`.
- Put "run `npm run check` before every commit" in your project rules, and in your agent permissions allow-list once you trust it (Week 10 Day 2).

Later, the same command runs automatically when you push (continuous integration, Week 19 Day 3), so a mistake is caught even on a day you forget.

---

## 6. Asking an AI to fix check failures

A good request names the findings and forbids the shortcuts:

```text
npm run lint and npm run typecheck fail with the errors below. Fix the cause of each in src/jar.js and
src/goal.ts only. Do not add disable comments, do not use `any`, do not change the lint or
TypeScript configuration, and do not delete code that is checked. Show the diff, then run
npm run check again and show the output.

<paste the error lines here: file, line, message, rule; no secrets>
```

Then read the diff (did it really fix the cause?) and the new output (is it clean?). A clean run you saw yourself is evidence; "I fixed it" is a claim.

---

## 7. Worked example: guarding "Habit Jar"

Before reviewing an AI change to Habit Jar, you run `npm run check`. It stops at the lint errors, so you run `npm run typecheck` as well. Together they show:

```text
src/jar.js
  14:7   error  'oldCount' is assigned a value but never used   no-unused-vars
  31:11  error  Expected '===' and instead saw '=='             eqeqeq
src/goal.ts:9:22 - error TS2345: Argument of type 'string' is not assignable to parameter of type 'number'.
```

| Finding | Cause | Fix |
|---|---|---|
| Unused `oldCount` | Leftover from an earlier attempt | Delete the line |
| `==` on line 31 | `entry.done == 'true'` compares a boolean with text | Store and compare a real boolean: `entry.done === true` |
| TS2345 in `goal.ts` | The form's value is text, passed straight into `setGoal(goal: number)` | Convert with `Number(value)` and reject values that are not whole numbers from 1 to 7 |

The AI's first attempt added `// @ts-ignore` above line 9. You rejected it, repeated the request with "no disable comments", and the second attempt converted and checked the value. `npm run check` then printed no errors, and you moved on to reviewing behaviour.

---

## Key terms (add to your notes)

| Term | Meaning |
|---|---|
| **Formatter** | A tool that rewrites code into one consistent layout |
| **Linter** | A tool that flags likely mistakes and risky patterns |
| **Type checker** | A tool that checks that values fit where they are used |
| **Rule** | One specific thing a linter checks, with a name you can look up |
| **Static check** | A check that reads the code without running it |
| **Disable comment** | A comment that turns a check off for a line or file |
| **`any`** | A TypeScript type that turns type checking off for a value |
| **Check script** | One project command that runs the format, lint and type checks together |
| **Continuous integration (CI)** | Checks that run automatically on every push |

---

## Practice / Exercise (≈35 min): Triage a failing check

**Goal:** Read fictional check output, find each cause, and write a fix request that forbids shortcuts. Keep this exercise on paper.

### Step 1: Sort the findings (8 min)

Here is the output of the three checks, each run on its own:

```text
src/list.js
  4:10   warning  'formatDate' is defined but never used        no-unused-vars
  18:3   error    Unexpected console statement                   no-console
  22:15  error    Promise returned in function argument ...      no-misused-promises
src/save.ts:11:5 - error TS2322: Type 'string | undefined' is not assignable to type 'string'.
[warn] src/list.js: Code style issues found. Run Prettier with --write to fix.
```

**Task:** Label each line as formatter, linter or type checker.

**Completion check:** Five lines, five labels, and you can say which one rewriting would fix automatically.

### Step 2: Explain each cause (10 min)

**Task:** For each finding, write in plain words what is probably wrong and a likely fix. For `TS2322`, explain what `undefined` means and how the code could handle it.

**Completion check:** Every finding has a cause and a fix, and none of your fixes is "disable the rule".

### Step 3: Judge three AI fixes (10 min)

An AI proposes:

- A. Adds `// eslint-disable-next-line no-console` above line 18
- B. Changes `tsconfig.json` to `"strict": false`
- C. Replaces `name` with `name ?? 'Untitled'` on line 11 and adds a test for a missing name

**Task:** Accept or reject each, with a reason.

**Completion check:** You rejected A and B as silencing, accepted C, and explained what C does when the value is missing. (`??` steps in only for `null` and `undefined`; an empty text `''` still gets through.)

### Step 4: Write the request (7 min)

**Task:** Write a fix request in the shape of Section 6: the findings, the files allowed to change, the shortcuts that are forbidden, and the proof you want back.

**Completion check:** Your request forbids disable comments, `any` and configuration changes, and asks for a fresh check run.

### Use the Check Runner

1. Open **Check Runner** from Spec Pack (Prompting tools, Code checks tab) and work through three rounds of check output.
2. For each finding, name the check, read the cause and choose the fix, then accept or reject the agent's own changes and write the request that sends the rejected ones back.

### Final checklist

- [ ] I can say what a formatter, a linter and a type checker each catch
- [ ] I can read a finding's file, line, message and rule
- [ ] I fix causes instead of silencing warnings
- [ ] I can spot an AI fix that only hides a finding
- [ ] I know the difference between `format` and `format:check`
- [ ] I can run all checks with one command before a commit
- [ ] I wrote a fix request that forbids shortcuts and asks for proof
- [ ] I used only fictional files and output today

---

## Quiz (answers at the bottom)

1. What does a formatter change, and what does it never check?
2. Give one example of a mistake a linter catches and one a type checker catches.
3. Can code pass all three checks and still be wrong? Why?
4. Which error should you read first, and why?
5. Name two ways an AI might "fix" a check without fixing the code.
6. What is the difference between `prettier --write` and `prettier --check`?
7. What should a request to fix check failures forbid?

<details>
<summary>Answers</summary>

1. It changes layout (spacing, quotes, line breaks); it never checks whether the code is correct.
2. Linter: an unused variable, `==` instead of `===`, a missing `await`. Type checker: text passed where a number is expected, a property that may not exist.
3. Yes. The tools do not know what you meant; behaviour still needs review and tests.
4. The first one, because one root mistake can cause several later errors.
5. Examples: adding disable comments, using `any`, loosening the configuration, deleting the checked code.
6. `--write` rewrites files into the standard format; `--check` only reports files that are not formatted.
7. Disable comments, `any`, configuration changes and deleting checked code; it should also ask for a fresh check run as proof.

</details>

---

## Your notes template

```text
Today I learned:
-
The check command for my project:
-
A shortcut I will not accept from an AI:
-
One finding I can now read on my own:
-
```

**Tomorrow:** Review an AI's change the way a teammate reviews a pull request: every file, every reason, and every removed check.
