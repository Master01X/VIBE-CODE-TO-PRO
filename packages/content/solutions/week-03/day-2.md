# Worked solution: Week 3 · Day 2: Debugging Fundamentals — Reading Errors, Traces, and Browser DevTools

This practice asks you to turn a bug symptom into a small debugging evidence report. The worked example below uses the lesson's local counter scenario, and you can substitute a local bug you create yourself.

## Step 1: Describe the symptom and expected vs actual behavior

Use Option B from the lesson. The starting point is the local counter in Section 8. The symptom is: after clicking the Add one button twice, the displayed count does not increase from 1 to 2.

The expected behavior is that the first click displays `Clicks: 1`, and the second click displays `Clicks: 2`. The actual behavior is that both clicks display `Clicks: 1`.

The relevant starting point is `counter-practice.html` opened from the learner's own computer. This statement is enough to distinguish the correct behavior from the observed behavior and avoids guessing at a cause.

## Step 2: Capture the exact error and stack trace location

In the worked counter, the browser reaches the function but does not stop with an ordinary error. The visible clue is the wrong value in the paragraph. The relevant code location is the assignment in `addOne`, where the script sets `count = 1`.

If you use a local demo that produces an error, open Developer Tools, choose Console, and reproduce the issue once. Record the exact error and the first stack-trace location that points to your own file. A typical entry might be:

- Exact message: `Uncaught TypeError: ...`
- Relevant location: `app.js`, the line that updates or reads the variable
- Meaning: JavaScript tried to use a value in the wrong state.

Use placeholders or redact private details if any appear. The evidence should identify the browser message and location, not include personal data or real secrets.

## Step 3: Add or plan safe console logging

Add one or two temporary log statements that answer precise questions. In the counter, one safe log is: "updateCount ran; the current count is this value." It could print the count before and after the assignment.

In the counter scenario, the first log might be placed at the start of `addOne` and the second after the count is changed. Each log should answer a question: did the click function run, and what value does `count` hold before and after it?

Do not log passwords, API keys, tokens, private URLs or personal data. Logs are temporary evidence and should be removed or rewritten once the diagnosis is complete.

## Step 4: Inspect Console and Network observations

The counter example uses no network request. Record: "No network requests involved." If Console output is tested in a local page, note any exact errors, then note whether the planned logs ran.

For this paper scenario, the Console is not required to contain an exception because the wrong visible state is itself evidence. The relevant Network observation is that the file is loaded locally and no remote call contributes to the result.

If you use a different local demo and it unexpectedly sends a request, stop and inspect the request URL and status only if it is safe. Do not enter a real credential or inspect private live traffic.

## Step 5: Write a minimal repeatable reproduction

Use this completed structure:

- Bug title: Counter stays at 1.
- Starting point: Open the local counter practice file.
- Steps: 1. Click Add one once. 2. Click Add one again.
- Test data: None; use the starting count of zero.
- Expected behavior: The text changes to 1, then 2.
- Actual behavior: The text changes to 1, then remains 1.
- Evidence: The function assigns 1 instead of using the current count.
- How often it happens: Every time.

Remove any unnecessary step. Reloading the page is not needed if the original count starts at zero and both clicks produce the error. The report should allow someone else to reproduce the problem without your guess or private context.

## What a strong answer shows

- The learner separates the symptom from the cause.
- Expected and actual behavior are both visible and specific.
- Console and Network evidence are described safely.
- Logging answers a precise question and never includes secrets.
- The reproduction is short enough to repeat and contains only necessary steps.
