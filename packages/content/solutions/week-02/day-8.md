# Worked solution: Week 2 · Day 8: Core Coding Building Blocks — Variables, Conditions, Loops, Functions, Async and Types

This practice traces fictional Habit Jar code, predicts its results and turns the bugs into a precise fix request. Here is one complete answer; your wording can differ as long as each block is named and each prediction follows the code.

## Step 1: Label the blocks (8 min)

The first line, const dailyGoal equals 3, is a variable that is never reassigned. The second line, let streak equals 0, is a variable that will change. The line starting with function updateStreak declares a function with one parameter, doneToday.

Inside the function, the if line is a condition that compares doneToday with dailyGoal using greater than or equal. The line streak equals streak plus 1 updates the variable in the true branch. The else branch sets streak back to 0. The final line, return streak, is the return value handed back to whoever called the function.

When doneToday is 2, the condition 2 greater than or equal to 3 is false, so the else branch runs and streak becomes 0.

## Step 2: Predict the results (10 min)

The first call, updateStreak with 3, checks 3 greater than or equal to 3, which is true. Streak goes from 0 to 1, and the call returns 1.

The second call, updateStreak with 4, checks 4 greater than or equal to 3, which is true. Streak goes from 1 to 2, and the call returns 2.

The third call, updateStreak with 1, checks 1 greater than or equal to 3, which is false. The else branch resets streak to 0, and the call returns 0. A missed day breaks the streak, which is what the else branch is for.

## Step 3: Find the type and async bugs (10 min)

Because input is the text '4', the expression input plus 1 joins text instead of adding numbers, so goal becomes the text '41', not the number 5. The fix is to convert on purpose with Number of input, then check that the result is a whole number in the allowed range.

The fetch call has no await in front of it. The function carries on immediately and returns 'Saved!' before the request has finished, and even if the request fails.

There is also no failure path. Nothing checks response.ok and nothing catches a network error, so the learner can see 'Saved!' when nothing was saved. The function should await the request, check the response, and return a different message when saving fails.

## Step 4: Write a fix request (7 min)

A focused request could read: "In saveGoal, fix only these three bugs. First, convert input to a number with Number, and reject values that are not whole numbers from 1 to 7. Second, await the fetch call. Third, check response.ok and catch network errors, and return 'Could not save your goal' when either fails. Do not change any other function. Afterwards I will check that the input '4' saves the number 5, and that a failed request shows the not-saved message."

The request names each bug, the expected behaviour and an observable check, and it keeps the AI from rewriting unrelated code.

## What a strong answer shows

- Every line is labelled with the right building block.
- Each prediction comes from plugging real values into the condition, not from guessing.
- The text-plus-number bug, the missing await and the missing failure path are all named.
- The fix request is limited to the bugs found and includes a check that a person can observe.
- No code was run without being read first, and all data is fictional.
