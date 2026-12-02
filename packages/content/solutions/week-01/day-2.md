# Worked solution: Week 1 · Day 2: The Magic Wand Fallacy

This practice asks you to turn a vague app idea into clear decisions and a thin working slice. The following example uses a habit tracker, but you can replace it with your own learning project.

## Task 1: Interrogate your project

Imagine you are building a habit tracker for people who want to mark a few daily routines. Ask and answer at least ten questions across the six groups:

- Who is it for? It is for one person using their own phone.
- What matters most? It must let the person add a habit and mark today complete.
- What can wait? Friends, leaderboards and social sharing are not needed.
- What data is stored? The habit name and one completion date for each day.
- Who can see it? Only the person using the device.
- Does it persist? Yes, a browser or phone app should keep it after closing.
- Can a habit be marked twice today? No. One mark per habit each day.
- What counts as a streak? A streak is consecutive completed calendar days.
- What happens for missed or wrong entries? The learner can remove today's mark or edit yesterday.
- What happens with bad input? An empty habit name is rejected with a short message.
- What is not included in version 1? Accounts, reminders, charts and sharing.
- What is the smallest useful scope? Add habits, mark one day, show a streak and save locally.

Mark every point you cannot confidently answer with "I don't know yet." That is useful: it shows which choices you still need to make rather than letting the AI choose quietly.

## Task 2: Ask for gaps

Paste the questions and answers into the AI with this prompt: "Act as a senior developer. Review these requirements for a simple habit tracker. What important questions am I missing? Do not write code."

A typical reply may ask about time zones, cancelled habits, duplicate names, deleting data, device storage limits, accessibility, or the meaning of a streak around a missed day. It may also mention whether completion is stored for a week or for longer.

Add only the questions that match your goal. For example, you might add:

- How should a streak behave after a missed day?
- Can the learner archive a habit instead of deleting it?
- Which date is "today" if the learner changes time zones?
- How is the first version displayed on a narrow phone screen?

For each useful addition, write a direct answer. For example, a missed day resets the streak to zero, deleted habits require confirmation, and the app uses the device's local date. Leave uncertain items marked "I don't know yet" rather than guessing to finish the list.

## Task 3: Draw your walking skeleton

Write: "In the first useful version, you enter a habit name and add it to a list. The app marks the habit complete for today, prevents a second mark for the same day, and shows the current streak beside it. It saves the habit and its dates locally so they remain after a refresh. You can remove today's mark if you made a mistake."

Then add: "Not included: accounts, multiple devices, reminders, charts, sharing, social features or a server."

This slice works from the learner's input through saved data and back to a visible result. It is small enough to test and explain, but it is complete enough to provide a real use: recording one day and seeing the next streak. The walking skeleton also gives you a clear stop point before you add more ambitious features.

## What a strong answer shows

- The learner answered the six question groups and labelled real gaps honestly.
- Questions cover audience, purpose, data, rules, failure and scope.
- The gap review is used to improve decisions, not to generate code.
- The walking skeleton is end to end and has real local data.
- The "Not included" line clearly protects version 1 from expansion.
