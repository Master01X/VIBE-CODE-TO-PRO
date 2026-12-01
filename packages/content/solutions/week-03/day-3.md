# Worked solution: Week 3 · Day 3: The Scientific Debugging Method

This practice asks you to apply reproduce, isolate, hypothesize, test, fix and confirm to a local greeting snippet. The result below is a paper solution, with no code installation or network activity.

## Part A: Reproduce and isolate

The reproduction steps are:

- Starting point: Open the practice snippet and load the page in a browser.
- First action: Click the button labelled Use name.
- Expected result: The paragraph reads `Hello, Ari`.
- Actual result: The paragraph reads `Hello, name`.
- Reliability: This happens every time because the text is constructed the same way on every click.

The smallest case contains the paragraph, the button and the `showName` function. The relevant state has a variable named `name` with the value `Ari`, and the function reads a string in place of that variable.

The inputs and output are:

- Input: a button click.
- State: `name` is `Ari`.
- Output: `greeting.textContent` becomes the visible text.

No other part of the page needs to change for this problem to appear.

## Part B: Hypothesize and plan a one-change test

A testable hypothesis is: "I think `showName` is displaying the literal word 'name' because the function concatenates a quoted string instead of the `name` variable. If I change `"name"` to `name`, then the same click should produce `Hello, Ari`."

The only change to test is replacing the quoted `"name"` with the variable `name`. The expected actual result is that the first click changes the paragraph from `Hello, guest` to `Hello, Ari`.

Do not also fix spacing, rename variables or restyle the page. A one-change test lets the result confirm or reject this specific explanation.

## Part C: Test, fix, and confirm

Mentally applying the change means the function contains `Hello, ` followed by the value in `name`. That value is `Ari`, so the predicted paragraph is `Hello, Ari`. It should happen after the first and only click.

If that prediction matches, the smallest fix is to keep the variable reference and no broader rewrite. The page does not need a new function or new event listener. The cause is the literal string in the output expression.

Confirmation has two parts:

- Repeat the original reproduction. Click Use name and verify that the paragraph says `Hello, Ari`.
- Check a nearby case. Before the click, the paragraph should still say `Hello, guest`. This confirms the fix did not change the initial page state.

A full confirmation should not claim that unrelated browser behavior is fixed. It shows that the original reproduction passes and one nearby case does not regress.

## Part D: Reflect on the method

Changing multiple lines at once would leave you unsure which change solved or caused the problem. Renaming the variable, changing the listener and editing the HTML together could hide the evidence.

If the first hypothesis is wrong, return to the reproduction and isolation. Read a new clue, form a different testable hypothesis and test only that one change. A wrong hypothesis is useful when it is stated in advance because it narrows the remaining possibilities.

Confirmation matters because code that appears reasonable may still miss the original interaction or introduce a nearby regression. The phrase "confirmed, no regression" should describe a repeated reproduction plus a nearby check, not merely a clean-looking edit.

## What a strong answer shows

- The reproduction names starting state, action, actual result and expected result.
- The smallest case includes only the relevant elements and function.
- The hypothesis connects a suspected cause to a single predicted outcome.
- Only one change is tested before the fix is kept.
- Confirmation repeats the original case and checks one nearby behavior.
