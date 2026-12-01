# Week 10 · Optional: Read and Repair an Existing Codebase

**Study time:** ~1.25 hours | **Reading:** ~25 min | **Practice:** ~45 min | **Quiz + review:** ~15 min

## What you'll learn today
- Map the files and data path involved in one existing behavior.
- Identify project rules and tests before suggesting a change.
- Make a small repair that preserves behavior outside the requested area.

## 1. Trace one behavior before editing

Choose one visible action and follow it from its entry point to the result. Note the files, data, and tests involved. Do not assume a file name tells you the whole story; confirm how the pieces connect.

The **Project Structure Explorer** can help you find likely owners. Verify its suggestions by opening the relevant files and following actual references.

## 2. Check boundaries and evidence

Read the project instructions and identify what must stay unchanged, such as saved data, public interfaces, or security boundaries. Find a related test and note what it already proves.

Before changing anything, describe the smallest observable problem. If evidence does not support a repair, do not broaden the change to "clean up" nearby code.

## 3. Make and review a small repair

Change one behavior at a time. Compare the patch with the request, run the narrowest relevant tests, and check that neighboring behavior still works. A **Diff Reviewer** can help surface a missed file or unexpected edit, but it does not replace reading the change yourself.

If the evidence points to a different subsystem or a change that would affect unrelated behavior, pause and clarify the boundary before editing.

## Worked example

In a fictional task tracker, completed tasks disappear from the list after refresh. Trace the save and load path, find the relevant project rules and test, and compare the stored task with the visible list. If the list filter is wrong, make a focused filter change and test both completed and active tasks. Do not rewrite storage if the evidence points only to display filtering.

## Key terms (add to your notes)
- **Code path:** the sequence of files or functions involved in a behavior.
- **Boundary:** a rule that limits what a change may affect.
- **Diff:** the exact set of changes between two versions.
- **Regression:** a new failure in behavior that used to work.

## Practice (≈45 min)

1. **Behavior map (10 min):** Pick a fictional feature and list the entry point, likely data path, display point, and one related test.
2. **Boundary check (10 min):** Write three project rules or data boundaries to verify before editing.
3. **Repair plan (15 min):** State the smallest supported change and one test for the requested behavior plus one neighboring behavior.
4. **Diff review (10 min):** Make a short review checklist covering scope, unexpected files, and test evidence.

## You are done when
- [ ] The behavior map names a traceable path rather than guessed files.
- [ ] The repair plan is supported by evidence and respects boundaries.
- [ ] The tests cover the requested behavior and a nearby behavior.
- [ ] The diff checklist would catch unrelated edits.

## Quiz (answers at the bottom)
1. What should you do before changing an unfamiliar feature?
2. Why check project rules and related tests first?
3. What does a diff review add to a test run?

### Answers
1. Trace one behavior through the code and identify the evidence for the problem.
2. They show the required boundaries and what behavior is already covered.
3. It helps find out-of-scope edits and implementation risks that tests may not cover.

## Your notes template
- Behavior:
- Files and data path:
- Rules or boundaries:
- Evidence:
- Smallest repair:
- Tests and review:

**Tomorrow:** Continue with Week 11 Day 1 and carry the code map into the next project phase.
