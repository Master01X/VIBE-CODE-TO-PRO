# Worked solution: Week 5 · Day 11: Writing and Running Real Automated Tests with a Test Runner

This practice turns a fictional habit-name rule into a real test file, reads a failure and proves a test can fail. Here is one complete answer; your test names can differ if they read as clear sentences.

## Step 1: List the cases (8 min)

The rule is: a habit name is required, is 1 to 30 characters after trimming spaces, and may not be only spaces.

Seven cases cover it. The name Read is a normal case and is accepted. A one-character name, such as W, is the lower edge and is accepted. A name of exactly 30 characters is the upper edge and is accepted. A name of 31 characters is just over the limit and is rejected. A name of only three spaces is rejected. An empty name is rejected. A missing value, undefined, is rejected. A good extra case is the word Read with spaces around it, which is accepted because it is 4 characters after trimming.

## Step 2: Write the test file (12 min)

The file habit.test.js imports describe, it and expect from the test runner, and isValidHabitName from habit.js. One describe block is named isValidHabitName.

The first test, "accepts names from 1 to 30 characters", expects true for W, for Read, and for a 30-character name built with the letter a repeated 30 times.

The second test, "rejects names longer than 30 characters", expects false for the letter a repeated 31 times.

The third test, "rejects empty, missing and spaces-only names", expects false for an empty string, for three spaces, and for undefined.

The fourth test, "trims spaces before checking the length", expects true for Read with spaces around it, and false for 31 letters with a space on each side.

Each test arranges its own input, acts by calling isValidHabitName once per value, and asserts with expect and toBe.

## Step 3: Read a failure (8 min)

The failing test is "rejects names longer than 30 characters". It expected false, but the code returned true, so the code accepted a name over 30 characters. The line to look at is line 19 of habit.test.js, which points at the 31-character assertion. In habit.js, the likely cause is a limit written as less than or equal to 31 instead of less than or equal to 30, or a length checked in a way that does not match the rule, for example before trimming. Five other tests passed, so only the upper limit is wrong.

## Step 4: Prove a test works (7 min)

A deliberate break: in isValidHabitName, remove the trim, so the length is checked on the untrimmed text. The test "rejects empty, missing and spaces-only names" should fail, because three spaces now count as a name. The trimming test should fail too. After seeing those failures, undo the break and confirm every test passes again.

Two signs of a test that proves nothing: it has no assertion at all, or its expected value was copied from whatever the code returned, even when that was wrong. Others are an always-true check, testing a fake instead of the real code, and a forgotten skip.

## What a strong answer shows

- The cases include the normal value, both length edges, just over the limit, spaces only, empty and missing.
- Each test checks one behaviour, has a sentence name and at least one assertion.
- The failure is read as expected versus received, with the line and a likely cause in the code.
- One test is proven by making it fail for the right reason, and the break is undone.
- No expected value is changed just to make a test pass.
