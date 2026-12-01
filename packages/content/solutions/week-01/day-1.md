# Worked solution: Week 1 · Day 1: How AI Coding Tools Actually Work

This practice asks you to save a baseline, distinguish what the AI knew from what it guessed, and compare repeated answers. The following is one good way to do it; your own app and observations may differ.

## Task 1: Save your baseline

For this example, imagine the pre-week prompt "build me an app" produced a habit tracker. It has a heading, a few hard-coded habit names, and a button beside each one. Use a folder such as `week-1-baseline` and keep the generated files exactly as they are. Add a short note showing the original prompt and what you ran to open or start the app.

Do not tidy or rename anything yet. The point is to preserve the first output before you learn more about the tool. If you do not already have a saved app, open a fresh chat and enter only "build me an app." Accept the first result, save it, and record what platform or files it used. This first version is evidence, not a final product.

After saving, open the app and write down three things you can observe without reading the code: what the screen shows, what action works, and what happens after you refresh. This gives you a small baseline for later exercises. A visual result may look complete while the underlying data disappears, so preserve both the files and your observations.

## Task 2: Interrogate it

Ask the AI: "Explain every decision you made when building this habit tracker. For each decision, tell me whether it came directly from my prompt or whether you guessed. Separate the two clearly."

A typical reply will identify three prompt-based facts, even if the original prompt was very broad. For example, it may say that you asked for an app, that the app needs some visible interface, and that the example content is not fixed. It may then expose guesses such as choosing habits as the subject, storing data only in browser memory or not at all, selecting a desktop layout, using a particular framework, and starting with hard-coded sample habits.

Write three known items and three guesses in your own words. Known items should be traceable to the words you actually gave it. Guesses should include hidden choices that changed the result. A useful table in your notes might be:

- I knew: the app is a habit tracker.
- I knew: it should show habits and some sort of action.
- I knew: it is for practice, not a production service.
- I guessed: daily streaks are required.
- I guessed: data should persist.
- I guessed: a desktop layout is acceptable.

Notice that "I knew" means your prompt supplied the idea. A generic app about habits is still a guess if you never specified whether it should track habits, meals, reading or exercise.

## Task 3: Repeat test

Use one fresh chat for each test and ask both: "Write a JavaScript function that removes duplicate values from a list." Keep the prompt exactly the same. A typical reply in each chat will work for common arrays, but the implementation may differ. One answer might use a `Set`, while another may use `filter` with `indexOf`.

Compare the same three areas in both answers:

- The output is usually the same for simple values.
- The code structure and variable names may differ.
- One answer may handle numbers and strings, while the other may mutate the input or preserve the original differently.

Run each function on examples such as `[1, 1, 2]`, `["red", "red", "blue"]`, and an empty array. Write down which behaviour is identical and which detail is only one implementation choice. Do not judge one answer as better solely because it looks more confident.

## What a strong answer shows

- The baseline app is saved unchanged and the prompt is recorded.
- Known prompt details are separated clearly from inferred or guessed decisions.
- The repeat test uses fresh chats and an identical prompt.
- Results are compared by running them, not only by reading the explanations.
- The learner recognises that context and likely patterns shape the AI's answer.
