# Week 5 · Day 11: Writing and Running Real Automated Tests with a Test Runner

**Study time:** ~1.5 hrs  |  **Reading:** ~45 min  |  **Practice:** ~35 min  |  **Quiz + notes:** ~10 min

## What you'll learn today

- What a **test runner** does: finds test files, runs every test and reports which passed and which failed
- How a test file is built: **`describe`**, **`it`** (or `test`) and **`expect`**, and the **arrange, act, assert** pattern
- How to turn a plain-language expectation into a real test, including **edge cases**
- How to **read a failing test**: the test name, the expected value, the received value and the line
- How to prove a test really works by watching it **fail for the right reason**
- How to run one file, use **watch mode**, and make `npm test` part of every change

---

## Safety and boundaries

This lesson uses **fictional code and fictional test output**.

- The practice is writing and reading tests on paper. You do not need to install a test runner today.
- When you try one later, use a practice project. Tests should use made-up data, never real names, emails, keys or customer records.
- Tests should never call real payment, email or AI services. Use fake ("mock") versions so a test run costs nothing and sends nothing.

---

## 1. From "I checked it" to "it checks itself"

So far you have checked behaviour by hand: click, look, write down the result. That works once. A **test** writes the check down as code, so it can run again in seconds after every change, forever. A **test runner** (for example Vitest or Jest for JavaScript, pytest for Python) finds the tests, runs them and prints a report.

Tests matter most with AI-written code: the AI changes many lines quickly, and a test you trust tells you at once whether something that used to work still works. In Week 11 you will use this on every change in the build loop; today you learn to write and read the tests themselves.

> **Rule:** A test is an expectation that runs itself. Write the expectation in words first, then in code.

---

## 2. The shape of a test file

Test files usually sit next to the code they test, with `.test` in the name: `goal.js` and `goal.test.js`.

```js
import { describe, it, expect } from 'vitest';
import { isValidGoal } from './goal.js';

describe('isValidGoal', () => {
  it('accepts a whole number from 1 to 7', () => {
    expect(isValidGoal(4)).toBe(true);
  });

  it('rejects a goal above 7', () => {
    expect(isValidGoal(9)).toBe(false);
  });
});
```

| Part | Meaning |
|---|---|
| `describe('isValidGoal', ...)` | A group of related tests, named after what they test |
| `it('accepts ...', ...)` | One test; its name is a sentence that says the expected behaviour |
| `expect(actual).toBe(expected)` | The **assertion**: the check that passes or fails |
| `import ...` | Loads the test tools and the code under test |

Other common checks: `toEqual` (same contents, for lists and objects), `toContain` (a list or text contains something), `toThrow` (the code raises an error).

---

## 3. Arrange, act, assert

Most good tests follow three steps:

```js
it("counts only today's taps", () => {
  // Arrange: set up the starting state
  const entries = [{ date: '2026-03-02' }, { date: '2026-03-01' }];

  // Act: do the one thing being tested
  const result = completedToday(entries, '2026-03-02');

  // Assert: check the result
  expect(result).toBe(1);
});
```

Keep each test about **one behaviour**. If a test name needs "and", it is probably two tests. Give every test its own fresh data so tests do not depend on each other or on the order they run in.

---

## 4. Choosing what to test

For each behaviour, test the **normal case** and the **edges** where bugs hide:

| Kind of case | Example for "goal from 1 to 7" |
|---|---|
| Normal | `4` is accepted |
| Lower edge | `1` is accepted, `0` is rejected |
| Upper edge | `7` is accepted, `8` is rejected |
| Wrong type | the text `'four'` is rejected |
| Missing | `undefined` is rejected |
| Odd value | `2.5` is rejected (not a whole number) |

Edges are where off-by-one bugs live (Week 4 Day 2). A test suite that only checks `4` would pass even if the code accepted `8`.

---

## 5. Running tests and reading the report

```text
$ npm test

 ✓ src/goal.test.js (6 tests)
 ✗ src/jar.test.js (3 tests | 1 failed)
   ✗ completedToday > counts only today's taps
     AssertionError: expected 2 to be 1

     - Expected   1
     + Received   2

      ❯ src/jar.test.js:14:20

 Test Files  1 failed | 1 passed (2)
      Tests  1 failed | 8 passed (9)
```

| Part | What it tells you |
|---|---|
| `✓` / `✗` | Which files and tests passed or failed |
| `completedToday > counts only today's taps` | The group and test name: what behaviour broke |
| Expected `1`, Received `2` | What the test wanted, and what the code actually gave |
| `src/jar.test.js:14:20` | The line of the failing assertion |
| The summary | How many failed; anything above 0 means "not done" |

Useful ways to run tests:

| Command | What it does |
|---|---|
| `npm test` | Runs every test once |
| `npx vitest run src/jar.test.js` | Runs one file |
| `npx vitest` (watch mode) | Re-runs affected tests every time you save |

A failing test is not bad news. It is the test doing its job: telling you exactly which expectation broke.

---

## 6. Make it fail on purpose

A test that can never fail proves nothing. After writing a test, check it once by breaking the code on purpose (for example change `>= 1` to `>= 0`) and confirm the test **fails, with a message that matches the bug**. Then undo the break and watch it pass.

Signs of a test that proves nothing:

- No `expect` at all, or one that checks something always true (`expect(true).toBe(true)`)
- The expected value was copied from whatever the code returned, even if that was wrong
- It tests a fake instead of the real code
- It is marked `.skip` or `.only` and forgotten

Never fix a failing test by changing the expected value to match the code, unless you have decided the old expectation was wrong.

---

## 7. Worked example: real tests for Habit Jar's daily goal

**Expectation in words:** "A daily goal is a whole number from 1 to 7. Anything else is rejected."

```js
import { describe, it, expect } from 'vitest';
import { isValidGoal } from './goal.js';

describe('isValidGoal', () => {
  it('accepts the lowest and highest goals', () => {
    expect(isValidGoal(1)).toBe(true);
    expect(isValidGoal(7)).toBe(true);
  });

  it('rejects goals outside 1 to 7', () => {
    expect(isValidGoal(0)).toBe(false);
    expect(isValidGoal(8)).toBe(false);
  });

  it('rejects values that are not whole numbers', () => {
    expect(isValidGoal(2.5)).toBe(false);
    expect(isValidGoal('four')).toBe(false);
    expect(isValidGoal(undefined)).toBe(false);
  });
});
```

The AI's implementation was `return goal >= 1 && goal <= 7;`. Running `npm test` printed:

```text
 ✗ isValidGoal > rejects values that are not whole numbers
   AssertionError: expected true to be false
    ❯ src/goal.test.js:16:31
```

Line 16 is the `2.5` check: the code accepted a fraction. The fix was `return Number.isInteger(goal) && goal >= 1 && goal <= 7;`. All three tests passed. As a final check you changed `1` to `0` in the code, saw "accepts the lowest and highest goals" stay green but "rejects goals outside 1 to 7" fail, then undid the change.

---

## Key terms (add to your notes)

| Term | Meaning |
|---|---|
| **Automated test** | Code that checks other code and reports pass or fail |
| **Test runner** | A tool that finds and runs tests and prints a report (Vitest, Jest, pytest) |
| **Test suite** | All of a project's tests together |
| **Assertion** | One check of an expected result, such as `expect(x).toBe(1)` |
| **Arrange, act, assert** | Set up, do the one thing, then check the result |
| **Edge case** | A value at or beyond a limit, where bugs often hide |
| **Expected / received** | What the test wanted versus what the code gave |
| **Watch mode** | Re-running tests automatically each time you save |
| **Mock** | A fake stand-in for a real service, so tests send and cost nothing |
| **Unit test** | A test of one small piece of code on its own |

---

## Practice / Exercise (≈35 min): Write and read real tests

**Goal:** Turn a fictional rule into a real test file, then diagnose fictional runner output. Keep this on paper or in a practice folder.

### Step 1: List the cases (8 min)

**Rule:** "A habit name is required, is 1 to 30 characters after trimming spaces, and may not be only spaces." The function is `isValidHabitName(name)`.

**Task:** List at least six cases: normal, both length edges, just over the limit, spaces only, and missing.

**Completion check:** Each case has an input and the expected result (`true` or `false`).

### Step 2: Write the test file (12 min)

**Task:** Write `habit.test.js` with one `describe` and at least three `it` blocks that group your cases. Use arrange, act, assert, and name each test as a sentence.

**Completion check:** Every test has at least one `expect`, and the names would tell a stranger what broke.

### Step 3: Read a failure (8 min)

```text
 ✗ isValidHabitName > rejects names longer than 30 characters
   AssertionError: expected true to be false
    ❯ src/habit.test.js:19:44
 Tests  1 failed | 5 passed (6)
```

**Task:** Write which behaviour broke, what the code returned, the line to look at, and a likely cause in the code.

**Completion check:** Your notes say the code accepted a name over 30 characters and point to the length check (for example `<= 31`, or a check before trimming).

### Step 4: Prove a test works (7 min)

**Task:** Describe one small, deliberate break you would make in `isValidHabitName`, which test should fail, and what you do afterwards. Then list two signs of a test that proves nothing.

**Completion check:** Your break is undone afterwards, and your two signs come from Section 6.

### Use the Test Bench

1. Open **Test Bench** from Spec Pack (Prompting tools, Automated tests tab) and work through three cases.
2. For each one, pick five tests from the rule, run them, fix what they find, and break the code on purpose to see which test notices.

### Final checklist

- [ ] I can explain what a test runner does
- [ ] I can read `describe`, `it` and `expect` in a test file
- [ ] I write tests with arrange, act, assert, one behaviour each
- [ ] I include normal cases and edge cases
- [ ] I can read expected, received and the line from a failing test
- [ ] I prove a test works by making it fail for the right reason
- [ ] I never change an expected value just to make a test pass
- [ ] I used only fictional data and no real services

---

## Quiz (answers at the bottom)

1. What does a test runner do?
2. What are the three steps of arrange, act, assert?
3. For "a goal from 1 to 7", name three edge cases.
4. A failing test shows Expected `1`, Received `2`. What does that mean?
5. Why make a test fail on purpose?
6. Name two signs of a test that proves nothing.
7. A test fails after an AI change. Is it acceptable to change the expected value so it passes?

<details>
<summary>Answers</summary>

1. It finds the test files, runs every test and reports which passed and which failed.
2. Arrange the starting state, act by doing the one thing being tested, assert by checking the result.
3. Examples: `1` and `7` accepted, `0` and `8` rejected, `2.5`, text or a missing value rejected.
4. The test wanted the value 1 but the code returned 2, so the code (or the expectation) is wrong.
5. To prove the test can catch the bug it is meant to catch; a test that never fails proves nothing.
6. Examples: no assertion, an always-true assertion, an expected value copied from wrong output, testing a fake, a forgotten `.skip`.
7. Only if you have decided the old expectation was wrong. Otherwise the change broke the behaviour and the code must be fixed.

</details>

---

## Your notes template

```text
Today I learned:
-
The test command for my project:
-
An edge case I would have missed before today:
-
How I will check that a new test can fail:
-
```

**Tomorrow:** Start Week 11 with the vibe coding build loop, and use your tests on every slice you build.
