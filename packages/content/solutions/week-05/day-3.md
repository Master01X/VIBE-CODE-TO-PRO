# Worked solution: Week 5 · Day 3: The Anatomy of an Excellent Prompt — Clear Communication, Not Clever Tricks

This practice asked you to turn one small task on your Week 4 project into a fully structured prompt, then review it. Here is one good way to do it, using a plain habit-tracker practice project; your own task and wording can differ.

## Step 1: Pick one small, real task

My project is a small habit tracker built from a Week 4 Spec Pack. It has three files, index.html, styles.css and app.js, and a settings area with a few blocks, one of which is called "Daily reminder".

The task in one sentence: rewrite the heading, the field labels and the helper text in the "Daily reminder" block so a first-time user understands what the reminder does and when it will appear.

Why it matters: the block is the only place a learner sees the reminder feature, and today it shows a heading, the label "Time" and a Save button, with nothing explaining that the reminder repeats every day or that it can be turned off.

What is out of scope: the reminder logic in app.js, every other settings block, the page header, the visual design of the whole settings area, and any new setting such as choosing days of the week. I also ruled out adding a "test reminder" button, which would be a feature, not a copy change.

That last line is the useful part of this step. Writing down one thing you are not doing makes the prompt shorter and gives the reviewer something to check against.

If your task feels large, cut it in half. A task you can describe in one sentence, and finish in one file, is the right size for this exercise.

## Step 2: Gather relevant, safe context

I collected five context items, and nothing else.

The project: a personal habit-tracker practice project from my Week 4 Spec Pack. The stack: plain HTML, CSS and JavaScript, no framework, no build step. The files that matter: index.html for the block, styles.css if the helper text needs a style. The existing patterns: labels are short and sentence case, buttons use the class primary-btn, and helper text sits in a paragraph with the class help-text.

The concrete example is the current block, described rather than pasted: a section with the class settings-block, a level-two heading reading "Reminder", a label reading "Time", a time input with the id reminder-time, and a button with the class primary-btn reading "Save".

That example is safe. It contains no keys, no tokens, no real addresses, no account ids and no personal data. It shows structure and naming, which is exactly what the prompt needs.

Before moving on I asked one question: could a stranger read this context and know where the work happens? If the answer is no, one more line of context is worth adding. If the answer is yes, more context is just noise, and the lesson is clear that longer is not better.

## Step 3: Fill the reusable template

Seven parts, in order.

Role and goal: "You are a careful frontend helper. Help me make one settings block easier to understand."

Relevant context: the five items from Step 2, written as short lines rather than a paragraph.

One specific scoped task: rewrite the heading, labels and helper text of the "Daily reminder" block only, so a first-time user knows the reminder repeats daily and can be turned off.

Constraints: edit only index.html and styles.css, do not touch app.js, do not add libraries or build tools, do not rename the id reminder-time, do not invent new settings, keep the primary-btn and help-text classes.

Concrete example: the current block, described in words, plus one line showing the pattern I want, a label in sentence case followed by a help-text paragraph.

Acceptance criteria: the heading names the feature in plain words; the helper text says the reminder repeats daily and can be turned off; the existing id is unchanged; no file other than index.html and styles.css is edited. Four checks, each observable by reading the file.

Requested output format: first a short list of the wording changes, then the updated block, then any CSS addition, and nothing else.

Filling all seven took about ten minutes and produced a prompt of roughly twenty lines. The length is a side effect of the structure, not the goal.

## Step 4: Compare and self-review

The vague version of the same request is one sentence: "Can you improve my reminder settings?"

Read next to the full prompt, the guessing becomes obvious. The vague version does not say which app, which block, which files, what "improve" means, whether new features are allowed, or how anyone would know it worked. A helper would have to invent all of that, and the result would be plausible and probably wrong for this project.

Three answers from the self-review.

Which missing details would force guessing? The scope, the file boundary and the meaning of "improve". The full prompt removes all three.

Which constraint protects the project? "Do not touch app.js" protects the working reminder logic, and "do not rename reminder-time" protects the link between the input and that logic. Without those, a harmless copy change could quietly break saving.

Which acceptance criterion is easiest to check? "The helper text says the reminder repeats daily and can be turned off." It is a sentence you can read and confirm, not a feeling.

My revision added one constraint, that the page must still work if the browser has no reminder support, and split the acceptance criteria into four single checks instead of one combined sentence. Small edits, but they make the result easier to accept or reject.

## What a strong answer shows

- One task small enough to state in a sentence and finish in one or two named files, with at least one thing explicitly out of scope.
- Context that names the project, the stack, the files and the existing patterns, and contains nothing private.
- All seven prompt parts present, with constraints that say what not to touch and acceptance criteria a person can check by reading.
- A vague version written down for comparison, so the value of each added detail is visible.
- A short self-review that names the guessing, the protective constraint and the easiest check, plus one real revision.
