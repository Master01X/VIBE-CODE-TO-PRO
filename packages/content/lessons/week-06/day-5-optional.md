# Week 6 · Optional: Test an AI-Written Change

**Study time:** ~1.5 hrs  |  **Reading:** ~45 min  |  **Practice:** ~35 min  |  **Quiz + notes:** ~10 min

## What you'll learn today

- How to turn a small change request into an **observable expectation** before any code changes
- How to capture a **baseline**: what the feature does now, checked by hand and by the existing tests
- How to write the new test **first** and watch it fail, so you know it tests the requested behaviour
- How to check that an AI change did not **weaken, skip or rewrite** the tests to make them pass
- How to add a **regression test** when you find a bug, so it can never quietly return
- How to keep **before-and-after evidence** that a reviewer, or you next month, can trust

---

## Safety and boundaries

This lesson uses a **fictional reading list app**.

- The practice is planning and reviewing on paper, with an optional run in a practice project. Do not use a real project with real users.
- Tests use made-up titles and names only, and never call real email, payment or AI services; use fakes instead (Week 10 Day 5).
- Do not paste private code or keys into an AI tool to get tests written. Share only the fictional files from this lesson.

---

## 1. Why test an AI-written change on purpose

In Week 10 Day 5 you learned to write and run tests, and in Week 11 Day 3 you asked for tests before implementing. Today puts it together for the most common real situation: **an AI is about to change working code**. The risk is not only that the new feature is wrong. It is that something which worked yesterday quietly stops working, and the AI adjusts the tests so nobody notices.

The loop for every AI change:

1. **Expectation:** what should happen, in words
2. **Baseline:** what happens now, and which tests pass now
3. **Failing test first:** a new test that fails because the feature is missing
4. **Change:** the AI implements only the request
5. **Evidence:** the new test passes, the old tests still pass, and the tests were not weakened

> **Rule:** An AI change is done when your tests say so, and you have checked the tests themselves.

---

## 2. Write down what should happen

State the **starting condition**, the **action** and the **expected result**:

| Vague | Observable |
|---|---|
| "Make adding books better" | "When a learner submits a title containing only spaces, no row is added and the message 'Enter a title' appears; the typed draft is kept." |
| "Fix the counter" | "After adding three books, the header shows '3 books'; after removing one, it shows '2 books'." |

Keep it small. One expectation should answer one question. If the request hides several changes, split it into several expectations and several tests.

---

## 3. Capture a baseline

Before the AI touches anything:

- Run the **whole test suite** and write down the result, for example "24 passed, 0 failed".
- Check the feature **by hand** once and note what you saw.
- **Commit** (or confirm the working tree is clean), so the change is easy to see and undo (Week 10 Day 2).

If something already fails before the change, write that down. Otherwise you may later blame the new change for an old problem, or miss that the AI "fixed" it by deleting a test.

---

## 4. The new test comes first

Write (or ask for) the test for the new behaviour **before** the implementation, run it, and confirm it **fails for the right reason**:

```js
it('does not add a book when the title is only spaces', () => {
  const list = createReadingList();
  const result = list.add('   ');
  expect(result.error).toBe('Enter a title');
  expect(list.items()).toHaveLength(0);
});
```

Expected first run: it fails because there is no validation yet, for example "expected undefined to be 'Enter a title'". That failure proves the test is checking the missing behaviour. A new test that **passes before the change** is testing something else.

The **Test Writer** lab in Spec Pack can help you draft focused tests for a feature, but you still decide whether each test matches the expectation.

---

## 5. Check the change and the tests

After the AI implements the change, run the whole suite again. Then review the **test files in the diff** as carefully as the code (Week 10 Day 4):

| Warning sign in the diff | What it means |
|---|---|
| A test deleted, or changed to `.skip` / `.todo` | Behaviour is no longer checked |
| `.only` added | Only one test runs; the rest are silently ignored |
| An expected value changed to match new output | The test now agrees with the bug |
| An assertion removed or loosened (`toBe('3 books')` to `toBeTruthy()`) | The test can no longer fail usefully |
| The real code replaced by a fake inside the test | The test no longer tests your code |
| The test count went down | Something stopped running |

Compare the summary with your baseline: if the baseline was "24 passed" and the new run shows "25 passed" (24 old plus your new one), that is the evidence you want. "23 passed" or "24 passed, 1 skipped" needs an explanation.

---

## 6. Turn every bug into a regression test

When you or a learner finds a bug, first write a test that **reproduces** it and fails. Then fix the bug and watch the test pass. The test stays in the suite as a **regression test**, so the same bug cannot quietly come back during a later AI change.

Name it after the behaviour, not the bug number: "keeps the draft when adding fails", not "fix bug 12".

---

## Worked example

Spaces-only titles in the fictional reading list, step by step.

**Expectation:** "Submitting a title containing only spaces does not add a row and shows 'Enter a title'. Normal titles still work."

| Step | What happened |
|---|---|
| Baseline | `npm test`: 12 passed. By hand, a spaces-only title added a blank row. Committed. |
| Failing test first | Added the test from Section 4 and a second test: "adds a normal title". Run: the spaces test failed with "expected undefined to be 'Enter a title'"; the normal test passed. |
| Change | Asked the AI: "Make the failing test pass by validating the title in `add`. Change only `readingList.js`. Do not edit any test." |
| First result | 14 passed, but the diff also changed `expect(list.items()).toHaveLength(0)` to `toHaveLength(1)` in the new test. Rejected: the test had been changed to agree with the bug. |
| Second result | Tests unchanged; `add` now trims the title and returns the error. 14 passed (12 old, 2 new). By hand: no blank row, message shown, draft kept. |
| Evidence kept | Baseline count, the failing first run, the final count, and the reviewed diff, in the commit message and notes. |

---

## Key terms (add to your notes)

| Term | Meaning |
|---|---|
| **Baseline** | The observed behaviour and test results before a change |
| **Expectation** | A starting condition, action and observable expected result |
| **Assertion** | A check that an expected result is true |
| **Test-first** | Writing the test before the implementation and watching it fail |
| **Regression** | Something that worked before and breaks after a change |
| **Regression test** | A test that reproduces a fixed bug so it cannot return unnoticed |
| **Weakened test** | A test changed so it can no longer catch the problem it was written for |
| **Focused test** | A small test aimed at one behaviour |
| **Evidence** | Results you saw yourself and can show: counts, failing first runs, reviewed diffs |

---

## Practice / Exercise (≈35 min): Test an AI-written change end to end

**Goal:** Plan, check and review a fictional AI change using a baseline, a failing test first and a test-file review. Keep this on paper, or use a practice project if you have one.

### Step 1: Write the expectation (7 min)

**Request:** "In the fictional reading list, do not allow the same title twice."

**Task:** Write the starting condition, action and expected result, including what happens to letter case (is `Dune` the same as `dune`?) and what message is shown.

**Completion check:** Your expectation is observable and names one decision about letter case.

### Step 2: Record the baseline (6 min)

**Task:** Write the three things you record before the change, and what you would do if one existing test already fails.

**Completion check:** You named the test count, a manual check and a clean commit, and you would record an existing failure instead of hiding it.

### Step 3: Write the failing tests (10 min)

**Task:** Write two tests: one that adds a duplicate and expects it to be rejected, and one that confirms two different titles are both added. Write the failure message you expect from the first run.

**Completion check:** The duplicate test should fail before the change, and you can say why the second test should already pass.

### Step 4: Review the AI's result (8 min)

The AI reports "All tests pass". Its diff shows: the duplicate check added in `readingList.js`, your duplicate test changed to `it.skip`, and the summary "13 passed, 1 skipped".

**Task:** Decide whether the change is done, write your review comment, and write the follow-up request.

**Completion check:** You rejected the change, named the skipped test, and asked for the test to run unchanged.

### Step 5: Add a regression test (4 min)

After launch, a learner finds that `Dune ` (with a trailing space) is accepted as a new title next to `Dune`.

**Task:** Write the name and the assertion of the regression test you add before fixing it.

**Completion check:** The test is named after the behaviour and fails before the fix.

### Use the Test Writer

1. Open **Test Writer** from Spec Pack and draft tests for one fictional feature from this exercise.
2. Check each drafted test against your expectation: would it fail if the behaviour were missing?

### Final checklist

- [ ] My expectation names a starting condition, an action and an observable result
- [ ] I record the test count, a manual check and a clean commit before the change
- [ ] I write the new test first and watch it fail for the right reason
- [ ] I review test files in the diff for deleted, skipped, loosened or rewritten tests
- [ ] I compare the new test count with the baseline
- [ ] I turn every bug I find into a regression test
- [ ] I keep evidence I saw myself, not only "all tests pass"
- [ ] I used only fictional data and no real services

---

## Quiz (answers at the bottom)

1. Why capture a baseline before an AI change?
2. A new test passes before the feature is implemented. What does that tell you?
3. Name three ways an AI change can weaken tests.
4. The baseline was 20 passed; after the change it is 20 passed, 1 skipped, and you added one test. What do you check?
5. What is a regression test, and when do you write it?
6. What should an assertion prove?
7. Why is "All tests pass" from the AI not enough evidence?

<details>
<summary>Answers</summary>

1. It gives a comparison point, shows which tests already failed, and makes it possible to notice anything the change broke or removed.
2. The test is not checking the missing behaviour, so it would not catch it.
3. Examples: deleting a test, adding `.skip` or `.only`, changing an expected value to match the output, loosening or removing an assertion, replacing real code with a fake.
4. Which test is skipped, and why. Your new test is probably the skipped one, so the feature is untested.
5. A test that reproduces a bug and stays in the suite after the fix; write it before fixing the bug, and watch it fail first.
6. The requested behaviour, using an observable expected result.
7. The tests themselves may have been weakened or skipped; you need the counts, the failing first run and a reviewed diff that you checked yourself.

</details>

---

## Your notes template

```text
Change under test:
-
Expected result:
-
Baseline evidence (test count and manual check):
-
New test and its first failure:
-
Test-file warning signs I checked:
-
```

**Next week:** Start Week 12 with front-end component thinking, and keep testing every AI change the same way.
