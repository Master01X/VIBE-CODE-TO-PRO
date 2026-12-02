# Worked solution: Week 5 · Day 7: Prompting Mastery Milestone — Personal Prompt Library and Project Rules

This milestone asked you to build two lasting assets, a personal prompt library and a project rules file, then show one adapted prompt and a safety check. Here is one good version of that work, using a small fictional Reading List project.

## Part A — Build a personal prompt library

The library opens with a short note on how I use it. I pick the closest template rather than the first one. I fill it with current context and delete sections that do not apply. I redact anything sensitive before the prompt leaves my notes. I treat every reply as a draft that gets checked against the real files.

Five entries, each with a category, when to use it, the inputs I must supply, the template text, adaptation notes and review checks.

The first is a feature request, one-slice. It applies when I want a small, bounded addition. Inputs are the project, the stack, the files, the existing pattern and three acceptance checks. Adaptation note: cut the task to a single file before sending. Review check: does every acceptance check describe something visible?

The second is a bug report with evidence. It applies when behaviour differs from what I expected and I can show the difference. Inputs are symptom, expected, actual, reproduction steps and one trimmed log line. Review check: could a stranger reproduce it from this text alone?

The third is a refactor that keeps behaviour. It applies when code works but is hard to read. Inputs are the target function, what makes it hard to read, and the names that must not change. Review check: does the reply promise identical behaviour, or does it quietly change something?

The fourth is a code review against acceptance criteria. It applies before I accept a change. Inputs are the criteria and the diff or file. Review check: does each finding point at a location, or is it a general opinion?

The fifth is an explanation for a beginner, for when I cannot follow a piece of code or an error. Inputs are the smallest safe excerpt, what I already know, and my actual question. Review check: are unfamiliar terms defined, and does it stay inside what I provided?

Redaction placeholders travel with the file: an API key, a token, a private URL and a user email, each in angle brackets so a real value cannot slip in unnoticed.

## Part B — Write a project rules/instructions file

The file is for Reading List, a small practice app where a learner keeps a list of books and marks them finished. I named it reading-list-rules.md and kept it in the project folder. The file itself opens with a note that names differ between tools and workflows, so the name is a choice, not a standard.

Overview and goal: track books, mark one finished, and show a clear empty state. The current goal is a finished toggle plus clearer empty-state text.

Stack and structure: plain HTML, CSS and JavaScript, no framework and no build step. Key files are index.html, styles.css, app.js and data/sample-books.js. Markup belongs in the HTML file, styles in the stylesheet, and logic in app.js.

Conventions: small functions with descriptive names, no inline event handlers, sentence-case labels, reuse the existing list and card classes before adding new ones.

Constraints: no new dependencies or build tools, do not change the sample data format, preserve the existing list rendering, and keep the ids book-title and book-list stable.

Review and testing: check an empty list, one book, and marking a book finished, reload to confirm the change survives, and look at the console for errors.

Safety and data handling: no real emails, no real reading history, no keys, placeholders only.

Two closing statements carry the honest part. The file supports AI collaboration but does not replace reading the current code and reviewing output, and it is kept short so the facts stay true.

## Part C — Adaptation and safety check

For the adapted prompt I took the bug report entry and filled it for one real-seeming issue in Reading List. Context: plain files, book list rendered by app.js from the sample data. Symptom: clicking "Mark finished" changes the label but the book returns to unfinished after a reload. Expected: the finished state survives a reload. Actual: it resets. What was tried: reloaded twice, checked that the click registers. Scoped task: find the smallest cause in app.js only and propose one fix, without touching styles.

Constraints and checks followed: no libraries, no changes to the sample data format, keep the existing ids, and state assumptions. Acceptance: the label and the finished state both survive a reload, and other books are unaffected. Output format: likely cause, smallest fix, then how to verify.

Redaction, before this went anywhere near a real project: a stored access token in a copied console line, a real email in an error message, a private preview URL, and a genuine book title from someone's personal list, replaced with a made-up one.

Why not paste blindly: a template written for a form does not fit a list, and stale file paths or an old storage key will send the work in the wrong direction. Why review is still required: a clear prompt improves the odds and changes nothing about who is responsible. The reply is a draft, and the reload check is what actually decides whether the fix is real.

## What a strong answer shows

- A library of at least five entries, each named and categorised, with when to use it, the inputs needed, the template, adaptation notes and review checks.
- Redaction placeholders present, and a stated habit of adapting rather than pasting, so safety is built into the workflow.
- A rules file that is short, specific to one project, and true about its stack, conventions, constraints and testing, with no invented detail stated as fact.
- The two honest statements in place: the file does not replace checking current code, and no single filename is universal.
- One adapted prompt with filled context, scope and acceptance checks, at least three redaction items named, and a clear reason that review still belongs to the learner.
