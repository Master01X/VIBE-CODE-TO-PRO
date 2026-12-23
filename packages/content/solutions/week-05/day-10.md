# Worked solution: Week 5 · Day 10: Reviewing AI Changes Like a Pull Request

This practice reviews a fictional "warn before deleting a note" change as a pull request. Here is one complete answer; your comments can be worded differently if they stay specific and actionable.

## Step 1: Write the expectation (5 min)

The expected files are notes.js, where the delete happens, and notes.test.js, for a test that the warning appears and that cancelling keeps the note. The acceptance check is: when a learner clicks delete, a warning asks them to confirm; choosing cancel keeps the note, and choosing confirm deletes it.

## Step 2: Read the diff (12 min)

notes.js adds a confirmation before deleting. That is the requested change, and it belongs.

notes.test.js deletes the test that only the owner can delete a note. Nothing in the request touches ownership, so this does not belong, and it is the most serious finding together with the next one.

auth.js removes the check that returns forbidden when the note's owner is not the current user. Without it, any signed-in user could delete anyone's note. It does not belong, and it is a security regression.

.eslintrc.json turns off the no-alert rule so the browser confirm box passes the linter. It is an unexplained weakening of a guardrail. A small in-page confirmation dialog would fit the request without changing the rule.

## Step 3: Write review comments (10 min)

On notes.js: "The confirmation is what was asked for. Please also add a test that cancelling keeps the note."

On notes.test.js: "The test 'only the owner can delete a note' was deleted. Ownership is outside this change. Please restore it unchanged."

On auth.js: "The ownership check before deleting was removed, so any user can delete any note. Please restore it."

On .eslintrc.json: "Please keep no-alert on. Use an in-page confirmation dialog instead of the browser confirm box, or explain why the rule should change in a separate change."

## Step 4: Decide (8 min)

The decision is request changes. One part is correct, but the change removes an access check and its test, and it loosens a lint rule. If the next version repeats these problems, start over with a narrower request.

A follow-up request could read: "Keep the delete confirmation in notes.js and add a test that cancelling keeps the note. Restore the ownership check in auth.js and the owner-only delete test exactly as they were. Do not change .eslintrc.json; use an in-page confirmation dialog. Change only notes.js and notes.test.js, then run the tests and show the output."

## What a strong answer shows

- The expectation names the files and an observable acceptance check before the diff is read.
- Every changed file is read and given a reason, or flagged as not belonging.
- The removed ownership check and its removed test are treated as the most serious findings.
- Each comment names the file, the problem and the change wanted.
- The decision is request changes, or start over, with a follow-up that restores the removed checks.
