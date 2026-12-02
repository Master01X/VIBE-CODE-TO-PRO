# Worked solution: Week 5 · Day 4: Core Prompt Techniques — Plan, Scope, and Show the Work Clearly

This practice asked you to rewrite three vague requests, draft one small-slice request for a fictional project, then review your own draft. Here is one good way to do it with the Garden Log example from the lesson; your wording can differ and still be strong.

## Part 1 — Rewrite vague requests into concrete prompts

Three rewrites, each with a named scope and one concrete constraint.

The first: "Make this form better." Rewritten, it becomes: "In Garden Log, plan first and list the files you would change, then edit only index.html to reduce the Add plant form to three fields, name, date and note, and move the message 'Bad input' so it appears below the field it refers to. Do not add fields, libraries or validation rules beyond an empty-name check. Acceptance: the form has three fields, the message sits below the name input, and app.js is unchanged." The vague adjective is gone, replaced by a count and a position.

The second: "It doesn't work, fix it." Rewritten as evidence: "In Garden Log, expected behavior is that leaving the plant name empty shows 'Please enter a plant name.' below the input. Actual behavior is that the page shows 'Bad input' at the top of the form. To reproduce, leave Name blank and click Save plant. Plan first, then change only the message text in index.html, and tell me what could break." The constraint is the single-file boundary, and the plan-first request comes before any code.

The third: "Clean up the code." Rewritten as a refactor with a rule: "In app.js only, plan a refactor of the savePlant function. Goal is readability. Keep every function name and every stored key exactly as they are, and keep behavior identical. Remove variables that are computed and never used. No new libraries, no reformatting of other functions, no renames. Output the plan, then the changed function, then how I can check that saving still works."

Each rewrite passes the lesson's test: one scoped task, and at least one constraint someone could observe. The third also shows a refactor request, which is useful practice.

## Part 2 — Draft a small-slice request with examples and critique

I chose the confusing button feedback on the "Save plant" button. The draft opens by approving one slice: update the empty-name message and the button label in index.html only. No plan-first request, because the slice is already approved and tiny.

Then the evidence. Expected: with an empty name, the message "Please enter a plant name." appears below the Name input, and the button reads "Save plant". Actual: the message "Bad input" appears at the top of the form, and the button reads "Submit". To reproduce, leave Name blank and click the button.

Both examples follow. Positive: labels are sentence case, like "Add note" and "Save changes", and errors sit directly under their field. Negative: do not rename the input with the id plant-name, do not add a second error area at the top of the form, and do not change how a valid save works.

Next, two options with trade-offs. Option one keeps a single message below the field: simplest, but long errors will push the layout down. Option two adds a short inline hint plus the message, which reads better for a beginner but means one more line of markup. I asked which is better for a small practice app, and said not to change anything yet.

Then the critique role: "Then switch to a tester and list inputs that might still show the wrong message, such as a name of only spaces."

Acceptance criteria, three checks: the message text matches exactly, it appears below the Name input, and only index.html changed. Output format: brief explanation, the updated snippet, then what might break.

## Part 3 — Self-review checklist

Four answers about my own draft.

Where did I keep learner control? In two places. I approved exactly one slice rather than the whole form, and I asked for options with trade-offs with "do not change anything yet" attached. The draft keeps the decision about the wording with me, and treats the reply as a proposal.

What did I leave out to protect privacy? No real file paths outside the project, no keys, no logs, no user data, and no screenshots of anything but the invented form. The plant names in the examples are made up. If this were a real project, an error log would have to be trimmed to one line and any token or email removed before it went in.

Which part would help me spot breakage? The request to explain what might break, plus the tester role asking about inputs such as a name of only spaces. Both push the reply toward edge cases I might otherwise forget, instead of a confident summary.

If the reply were wrong, what next? A smaller request: "Show me only the changed lines of index.html and the exact text of the new message, with no explanation." That is easy to compare against the acceptance criteria before anything else is discussed.

## What a strong answer shows

- Rewrites that replace vague words with something countable or observable, and that name exactly where the work happens.
- At least one request for a plan and one place where expected and actual behavior are both stated as evidence.
- A small-slice draft with a single file boundary, a positive example, a negative example, and a clear list of what must not change.
- A critique role and either options with trade-offs or an explanation of possible breakage, never both skipped.
- A self-review that names where control sits, what was deliberately left out, and the smallest next step if the answer is wrong.
