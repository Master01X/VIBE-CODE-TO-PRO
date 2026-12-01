# Week 6 · Optional: Test an AI-Written Change

**Study time:** ~1.25 hours | **Reading:** ~25 min | **Practice:** ~45 min | **Quiz + review:** ~15 min

## What you'll learn today
- Turn a small change request into an observable expectation.
- Check the behavior before and after an AI-written change.
- Use a focused test and review evidence before accepting the result.

## 1. Write down what should happen

Before asking for a change, state the starting condition, the action, and the expected result. A sentence such as "when a learner submits an empty note, the app shows a clear message and keeps the draft" is easier to test than "make notes better."

Keep the request small. A test should help answer one question, not hide several changes inside one result.

## 2. Capture a baseline

Record how the feature behaves before editing. Use a short manual check or an existing test, and note the expected result. If the check fails before the change, record that fact rather than claiming the new change caused it.

After the edit, run the same check. A before-and-after comparison helps you notice behavior that changed unexpectedly.

## 3. Review the test and the change

An AI-written test can repeat the implementation's mistake. Read the expectation, the input, and the assertion. Ask whether the test would fail if the requested behavior were missing.

The **Test Writer** can help draft a focused test, but you still decide whether the test matches the request and whether its result is meaningful.

## Worked example

For a fictional reading list, the expectation is: "Submitting a title with only spaces does not add a row and shows a short validation message." Check the existing behavior first, request only this change, then run a test with a spaces-only title and another with a normal title. The first should be rejected and the second should still work.

## Key terms (add to your notes)
- **Baseline:** the observed behavior before a change.
- **Assertion:** a check that an expected result is true.
- **Regression:** a previously working behavior that breaks after a change.
- **Focused test:** a small check aimed at one behavior.

## Practice (≈45 min)

1. **Expectation (10 min):** Write a starting condition, action, and expected result for one small change in a fictional app.
2. **Baseline (10 min):** Describe one check you would run before editing and the evidence you would keep.
3. **Test design (15 min):** Write two test cases: one that should pass and one edge case that should fail safely.
4. **Review (10 min):** List what you would inspect in an AI-written test before trusting it.

## You are done when
- [ ] The expectation describes an observable result.
- [ ] The baseline check can be repeated after the change.
- [ ] The test cases include a normal path and an edge case.
- [ ] The review notes explain how to catch a weak or misleading test.

## Quiz (answers at the bottom)
1. Why capture behavior before the change?
2. What should an assertion prove?
3. Why should you review a test written by an AI?

### Answers
1. It gives a comparison point and helps distinguish existing failures from new regressions.
2. It should prove the requested behavior using an observable expected result.
3. The test may repeat a wrong assumption or fail to detect the problem it is meant to catch.

## Your notes template
- Change under test:
- Expected result:
- Baseline evidence:
- Normal test:
- Edge case:
- Review question:

**Tomorrow:** Continue with the next regular lesson and use the same test-first habit.
