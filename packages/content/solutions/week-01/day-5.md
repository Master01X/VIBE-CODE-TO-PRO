# Worked solution: Week 1 · Day 5: The Director Mindset and the Learning Mindset

This practice asks you to restate the Seven Principles in your own words and review a real piece of AI-generated code. The example below uses a habit-streak function.

## Task 1: Restate the principles

Rewrite the principles as direct habits you can check:

1. **AI does not read minds.** I put rules, sample data and desired behaviour on the desk. For my habit tracker, I specify that a streak counts consecutive completed local dates.
2. **You own the architecture.** I decide where habits, completion dates and settings live. I tell the AI to follow that structure instead of adding a database or framework on its own.
3. **Small steps, always working.** I ask for one change at a time and keep the app runnable. I might add streak display only after today's completion already works.
4. **Understand before accepting.** I can explain each new block of code and identify what breaks if it is removed. A streak calculation without a date filter, for example, may count old entries incorrectly.
5. **Context is a resource.** I give relevant project rules and remove irrelevant chat. I do not assume that a rule remains visible after many turns.
6. **Trust, then verify.** I accept a reasonable approach as a starting point, then run normal and odd cases. I verify that the streak is zero after a missed day.
7. **Security is not optional.** I avoid pasting passwords or private keys and review personal-data, payment and access rules from the start.

These restatements are most useful when they point to your project. Write the exact rule you would check rather than a broad promise such as "I will be careful."

## Task 2: Do a review

Ask the AI: "Write a small JavaScript function that calculates the current habit streak from a list of completed date strings. Treat each date in local calendar format. Do not mark a habit complete twice for the same date."

A typical reply may sort the dates, compare them and return a count. First run it with normal input, such as three consecutive dates. Then try an odd but realistic case, such as duplicate dates or a gap. You might also test that the date just before today does not count if it belongs to an older streak.

Next ask: "Explain every line in plain English." Check that the explanation matches the code. For example, if it says that sorting makes the newest date first, confirm whether the implementation truly sorts in that direction. If the answer says input is valid but still uses values without checking them, that is something you need to clarify.

Then ask: "Quiz me on this function with three questions." Answer honestly. Typical questions might ask why `Set` or a similar structure prevents duplicates, how a date gap ends the streak, or what happens with an empty list.

One thing you might have missed without the review is duplicate dates. You may initially test only distinct consecutive dates and assume the result is correct. The review reveals that counting duplicates twice, or relying on string comparison, may give the wrong streak. Write one concrete catch: "I would have missed that duplicate completion entries can inflate the streak."

## What a strong answer shows

- Each principle is restated with a checkable project example.
- The review uses normal input and at least two odd cases.
- The learner compares the code with the AI's explanation.
- Scope and edge cases are checked before acceptance.
- The response records what the review helped them notice.
