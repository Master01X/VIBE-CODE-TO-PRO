# Worked solution: Week 6 · Optional: Test an AI-Written Change

This optional practice uses a fictional reading list to define an expectation, record a baseline, design a focused test and review an AI-written check. Here is one good approach; your own small change and evidence can differ.

## Expectation (10 min)

For the example change, the starting condition is a reading list with an empty title field. The action is to submit a title containing only spaces. The expected result is that no blank book row is added and a short validation message appears.

A normal title such as "Example Book" should still be accepted and displayed. Keeping both cases in the expectation prevents the change from blocking valid entries while rejecting empty-looking ones.

A focused request could say: "For this fictional reading list, handle a title containing only spaces as empty. Before implementation, describe the expected behavior and a small check. Do not add unrelated features." This wording gives a bounded goal. It does not claim that a real AI service was contacted.

## Baseline (10 min)

Before editing, repeat the same check and write down what actually happens. For this worked example, assume the spaces-only title currently creates a blank-looking row; mark that as the observed baseline only if you see it in your own scenario. If it does not happen, record the actual result instead.

Also test "Example Book" before the change and note that it appears normally. Keep the starting condition, action, visible result and whether the check passed. After the change, repeat both checks with the same inputs.

This baseline separates an existing behavior from a new regression. If a check already fails before the edit, do not report that failure as caused by the new change. The evidence can be a short written observation; no screenshot or personal data is needed.

## Test design (15 min)

**Test 1, normal path:** Start with an empty list. Enter "Example Book" and submit. Expected result: one row appears with that title. The check passes only if the visible list contains the entered title.

**Test 2, edge case:** Start with an empty list. Enter spaces only and submit. Expected result: no blank row appears and a validation message explains that a title is needed.

Together, the checks show that the feature accepts valid input and rejects an empty-looking title safely. They are focused on one behavior and can be observed in a local browser. If the implementation has a separate test, compare its setup and expected result with these plain-language checks rather than assuming the test covers the same behavior.

## Review (10 min)

Read the test's starting state, input, action, assertion and expected result. Ask whether it would fail if the validation were missing. A strong test checks both the message and the absence of a blank row for spaces-only input, and checks that a normal title still appears.

An AI-written test might merely assert that the submit button exists, or might check a hard-coded message without verifying that no row was added. Those tests can pass while the requested behavior is broken. Confirm that the test matches the stated expectation and that the implementation change stays within scope.

Passing tests are useful evidence, not proof of the whole page. Keep the baseline result, after-change result and any remaining limitation in your notes.

## What a strong answer shows

- The expectation names a starting condition, action and visible result.
- Baseline evidence is recorded before the change and repeated afterward.
- Normal input and an edge case are both covered.
- Test assertions are checked against the actual requested behavior.
- AI-generated tests and passing results are treated as evidence, not authority.
