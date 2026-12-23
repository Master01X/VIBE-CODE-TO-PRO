# Worked solution: Week 6 · Optional: Test an AI-Written Change

This practice tests a fictional "no duplicate titles" change end to end: an expectation, a baseline, failing tests first, a review of the AI's result and a regression test. Here is one complete answer; your decisions about letter case and wording can differ if you state them.

## Step 1: Write the expectation (7 min)

Starting condition: the reading list already contains the title Dune. Action: the learner submits dune, in lower case. Expected result: no second row is added, the message "This book is already on your list" appears, and the typed draft stays in the field.

The decision about letter case is that titles are compared ignoring case and surrounding spaces, so Dune, dune and Dune with a trailing space all count as the same title. A different title, such as Emma, is still added normally.

## Step 2: Record the baseline (6 min)

Before the change, run the whole suite and write down the count, for example 12 passed and 0 failed. Check by hand that adding Dune twice currently creates two rows. Commit, or confirm the working tree is clean.

If an existing test already fails, record its name and the failure, and do not count it as caused by the new change. Ask whether to fix it first in its own change.

## Step 3: Write the failing tests (10 min)

The first test, "does not add a title that is already on the list", adds Dune, then adds dune. It expects the second call to return the error "This book is already on your list", and the list to still have one item. Before the change, the expected first failure is that the error is undefined instead of the message.

The second test, "adds two different titles", adds Dune and Emma and expects two items. It should already pass before the change, because adding different titles works today. It is there to prove that the new check does not block normal use.

## Step 4: Review the AI's result (8 min)

The change is not done. "All tests pass" is true only because the duplicate test was changed to skip, so the new behaviour is untested. The summary of 13 passed and 1 skipped confirms it: the baseline of 12 plus the second test makes 13, and the duplicate test is the skipped one.

The review comment: "The duplicate test in readingList.test.js was changed to it.skip, so the duplicate check is never tested. Please remove the skip and leave the test unchanged."

The follow-up request: "Make the existing duplicate test pass without changing any test. Compare titles ignoring case and surrounding spaces. Change only readingList.js, then run the whole suite and show the output." The expected result is 14 passed, with nothing skipped.

## Step 5: Add a regression test (4 min)

The regression test is named "treats a title with surrounding spaces as a duplicate". It adds Dune, then adds Dune with a trailing space, and expects the duplicate message and a list of one item. Run it before fixing, watch it fail, then trim titles before comparing and watch it pass. It stays in the suite so the bug cannot return.

## What a strong answer shows

- The expectation is observable and states a clear decision about letter case and spaces.
- The baseline records the test count, a manual check and a clean commit, and reports any existing failure honestly.
- The new duplicate test fails before the change for the right reason, and the normal-path test already passes.
- A skipped test is caught by reading the diff and comparing the counts with the baseline.
- Each bug found becomes a regression test that fails before the fix.
