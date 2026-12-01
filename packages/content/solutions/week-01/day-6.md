# Worked solution: Week 1 · Day 6: Exercise: The Assumption Hunter

This exercise uses a baseline habit tracker to find silent decisions, compare them with the AI's own view and rewrite the original request.

## Task 1: Hunt

Use at least ten entries in a simple table. Here is a realistic set:

1. The app assumed an individual adult user. Category: audience. For a phone habit tracker, this is probably right for v1.
2. It assumed habits were daily. Category: rules. If you want weekly habits, tell it to support both daily and weekly.
3. It stored data in memory or browser storage. Category: data storage. If it vanishes on refresh, specify local storage.
4. It used a desktop layout. Category: devices. Specify mobile-first if you use it on a phone.
5. It selected a framework and build tool. Category: tech stack. State whether you want plain HTML, CSS and JavaScript.
6. It started with sample habits. Category: content. Specify that the list begins empty.
7. It used a dark or neon appearance. Category: look and feel. Name a light, minimal design if that is your preference.
8. It allowed a habit to be marked twice today. Category: errors and rules. This is a defect and should be prohibited.
9. It reset a streak after one missed day without showing a rule. Category: rules. Define whether a missed day resets or adds a grace period.
10. It offered no account or login. Category: accounts. This is acceptable only if local data is the intended model.
11. It used a US date format. Category: locale. Specify DD/MM/YYYY if that matches the learner.
12. It deleted habits without confirmation. Category: errors. Ask for a confirmation before deletion.

Mark real defects separately from preferences. Losing data on refresh and double counting a day are defects. A dark theme or framework choice may be an unwanted preference, but it is not automatically broken.

## Task 2: Compare

Ask the AI: "From now on, act as a senior developer. List the assumptions you made while building this baseline habit tracker that I did not specify. Do not change or write code."

A typical reply may notice the framework, sample habits, a daily streak, browser storage and lack of accounts. It may miss defects that only appear in behaviour, such as double marking today or a missing delete confirmation.

Compare the two lists side by side. When the AI identifies an assumption you missed, add it with a reason. When you find something the AI missed, keep it and explain the evidence. A useful comparison is: "The AI noticed mobile uncertainty; I noticed the delete confirmation and duplicate mark bug."

## Task 3: Rewrite

Combine the decisions into one improved prompt:

"Build a mobile-first habit tracker as a single-page app in plain HTML, CSS and JavaScript, with no framework. Use a light, minimal layout with one blue accent. Start with an empty habit list. Let me add a habit and mark a habit complete once per day. Show the current consecutive-day streak next to each habit. Allow me to remove today's mark. Save habits and completion dates in local storage. Ask for confirmation before deletion. Use DD/MM/YYYY for dates. Do not add accounts, reminders, charts or sharing."

Run this prompt in a fresh chat. Do not edit or clean the first result before using it for the comparison. Save both the baseline and improved versions where you can reopen each one.

## Task 4: Compare results

Place both apps beside each other and count the assumptions that are gone. The improved app should have an empty habit list, a local-storage design, a one-mark-per-day rule and a mobile-first layout. It may still make additional guesses, so use the same assumption checklist rather than treating better visuals as success.

Keep a separate count for defects fixed and preferences matched. For example: "Two defects fixed: persistence and duplicate marks. Four preferences matched: mobile-first, plain technology, no accounts and light layout." This gives you evidence about the improved prompt rather than a vague impression.

## What a strong answer shows

- The table contains at least ten assumptions with the correct category.
- Real defects are separated from preferences.
- The learner compares their list with the AI's list and records differences.
- The improved prompt is specific, small and contains no hidden major features.
- Baseline and improved results are saved for later comparison.
