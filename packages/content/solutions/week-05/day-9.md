# Worked solution: Week 5 · Day 9: Linting, Formatting and Type Checking as Early Guardrails

This practice sorts fictional check output, explains each cause, judges three AI fixes and writes a request that forbids shortcuts. Here is one complete answer.

## Step 1: Sort the findings (8 min)

The unused formatDate warning comes from the linter. The unexpected console statement error comes from the linter. The misused promise error comes from the linter. The TS2322 error in save.ts comes from the type checker. The warning about code style issues comes from the formatter, and it is the one that running Prettier with the write option fixes automatically.

## Step 2: Explain each cause (10 min)

formatDate is defined on line 4 of list.js but never used. It is probably left over from an earlier attempt. Delete it, or use it where the date is shown.

The console statement on line 18 is debug output left in the code. Remove it, or replace it with the project's logging helper if the message is needed.

The misused promise on line 22 means an async function is passed somewhere that does not wait for it, such as an event handler. Errors from it may be lost. Wrap it so the result is awaited and its errors are handled.

TS2322 on line 11 of save.ts says a value that may be undefined is used where a string is required. Undefined means there is no value, for example a field that was never filled in or sent. Handle that case: give a clear default, or reject the save with a message, before the value is used.

For the formatting warning, run the formatter in write mode and commit the result separately, so the review stays readable.

## Step 3: Judge three AI fixes (10 min)

Fix A, a disable comment for no-console: reject. It silences the rule while leaving the debug output in place.

Fix B, turning strict mode off in the TypeScript configuration: reject. It switches off many type checks for the whole project to hide one error.

Fix C, using name with a fallback of 'Untitled' and adding a test for a missing name: accept. When the value is missing, the code now uses 'Untitled' instead of passing undefined on, and the test proves that behaviour. It fixes the cause, and it states the decision openly in the code.

## Step 4: Write the request (7 min)

A request could read: "The lint and type checks fail with these four findings: the unused formatDate in list.js line 4, the console statement in list.js line 18, the misused promise in list.js line 22, and TS2322 in save.ts line 11. Fix the cause of each, changing only list.js and save.ts. Do not add eslint-disable or ts-ignore comments, do not use any, do not change the lint or TypeScript configuration, and do not delete code that is being checked. Show me the diff, then run npm run check again and show the full output."

## What a strong answer shows

- Each finding is matched to the formatter, the linter or the type checker.
- Every cause is explained in plain words, with a fix that addresses it.
- Disable comments and loosened configuration are recognised as silencing, not fixing.
- The request lists the findings, limits the files, forbids shortcuts and asks for a fresh check run as proof.
