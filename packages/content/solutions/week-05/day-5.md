# Worked solution: Week 5 · Day 5: Building a Personal Reusable Prompt Library

This practice asked you to build a starter prompt library, fill one template for a fictional project, check it for privacy, and add a short note on when to use two of the templates. Here is one good version of that work, using the Trail Notes example from the lesson.

## Part 1 — Create your library structure

I made one local file with six labelled sections: feature request, bug report, refactor, code review, explain this to me like I am new, and security review, defensive and authorized.

Every section has the same five fields, because that is what makes a library reusable. Context, so I remember to describe the project, the stack and the files. Scoped task, so the request is one thing. Constraints, so the boundaries travel with the template. Requested output, so I get an answer I can review. Acceptance criteria, so "done" is checkable.

The bug report section carries five extra fields before the task: symptom, expected behavior, actual behavior, what was tried, and relevant code or logs marked as redacted. Naming them separately keeps me from writing "it is broken" and stopping there.

The security review section opens with an authorization line and a purpose line, both fixed text rather than placeholders. It says: my own code or explicit permission only, defensive review only, no exploit steps, no third-party targets, redact anything sensitive. Those four sentences belong at the top, above the task, so they cannot be forgotten while filling in the middle.

I also gave each section a short name I would recognise later, such as feature-one-slice, bug-with-evidence, refactor-keep-behavior, review-check-acceptance, explain-plainly, and security-bounded.

Six short templates took about eight minutes. The value is not the wording; it is that the structure forces the missing context into the room before I start typing.

## Part 2 — Fill in one template with a fictional scenario

I filled the feature request template for Trail Notes, a fictional practice app for saving hiking notes in local files, built with plain HTML, CSS and JavaScript.

Context: Trail Notes, one page for adding a note with a title and a description. Relevant files are index.html and styles.css, in the Add note form section. Existing patterns are sentence-case labels, buttons with the class primary-btn, and helper text in a paragraph with the class help-text.

Scoped task: add one short line under the form heading, above the fields, saying that notes are saved only on this device. That is all.

Constraints, four of them. Use the existing help-text pattern rather than new CSS. Edit index.html only. Do not touch app.js or change how saving works. Do not add accounts, sync, network calls, new fields or libraries. Keep every existing id unchanged.

Requested output: a two-bullet plan, the updated form section, and any CSS only if the existing class is not enough.

Acceptance criteria, three checks. The line reads "Notes stay on this device." It uses the existing help-text class. No file other than index.html is changed, and the ids title and description are unchanged.

No placeholder brackets are left in the finished version. Everything that says "Trail Notes" or "index.html" is real for this fictional project, and everything else is gone rather than left half-filled.

## Part 3 — Privacy and safety check

Four questions, answered before I would consider sharing this prompt.

Did I include secrets, tokens, passwords, private URLs or personal data? No. The only names in it are a made-up app and two made-up field ids. If the real version needed an example note, it would use a placeholder such as "Route: ridge loop" rather than anyone's actual hike, location or photo.

If this were a bug report or security review, are logs and snippets minimised and redacted? The check applies forward, not just now. The library's bug section says to keep one relevant log line, with redaction noted, rather than a full console dump, because dumps carry file paths, query strings and sometimes headers.

Does the security template stay inside its limits? Yes. It names authorized or own code, defensive purpose, identification and remediation and safe verification, and it explicitly excludes exploit steps and third-party targets. It also says findings must stay inside the provided scope, and that missing context is a note, not a guess.

Is the request scoped to one task with clear boundaries? Yes. One line of text, one file, plus an explicit list of what not to touch, including app.js and the existing ids.

The final prompt also contains one explicit out-of-scope boundary in plain words: no accounts and no sync. That single line prevents the most likely drift, which is a helpful reply that quietly adds a settings screen.

## Part 4 — Make it reusable for yourself

Two "when I use this" notes, each with a reminder specific to the type.

Bug report. When I use this: when something behaves differently from what I expected, and I can describe the difference. Reminder: always write expected and actual as two separate lines, include the shortest reproduction steps, and trim logs to the one line that matters before pasting. A bug report without a reproduction path invites a guess.

Refactor. When I use this: when the code works and I want it easier to read, not when something is broken. Reminder: say "keep behavior identical" in the constraints, and name the function signatures or ids that must not change. If I cannot name what stays the same, the task is probably a rewrite and needs a plan first.

Those two notes cover the mistakes I would actually make: describing a bug as a feeling, and asking for a cleanup that quietly changes behavior. A library that only holds templates is a folder of text. The notes are what turn it into a habit.

## What a strong answer shows

- Six labelled sections, each with context, a scoped task, constraints, requested output and acceptance criteria, so nothing important is left to memory.
- A bug section with symptom, expected, actual, what was tried and redacted evidence kept separate, and a security section that states authorization and defensive limits before the task.
- One template fully filled for a fictional project, with one small slice, at least two constraints and at least two observable checks.
- A privacy pass that answers all four questions honestly and shows a placeholder or a clear statement that none was needed.
- Two "when I use this" notes with type-specific reminders, showing judgement about when a template is the wrong tool.
