# Week 5 · Day 3: The Anatomy of an Excellent Prompt — Clear Communication, Not Clever Tricks

**Study time:** ~1.6 hrs  |  **Reading:** ~45 min  |  **Practice:** ~40 min  |  **Quiz + notes:** ~10 min

## What you'll learn today
- What makes a prompt useful: **clear communication** of role, goal, context, task, constraints, examples, acceptance criteria, and output format
- Why each prompt element matters and how it reduces guessing, hidden assumptions, and off-target results
- How to compare a **vague** prompt with a **well-scoped** prompt in a beginner-friendly way
- How to use a reusable prompt template you can adapt to real project work
- How to apply the template to your existing **Spec Pack/project** as a paper-and-text exercise (no AI service calls, new accounts, network calls, or dependencies)
- How to protect privacy by never sharing secrets or sensitive data in prompts

---

## 1. A prompt is a work request, not a magic spell

When people first use AI tools, it is easy to think there must be a secret phrase that makes the tool "get it." In practice, strong prompting is much simpler: it is **clear communication**.

An excellent prompt is like handing a helpful teammate a good work ticket. If the request is vague, the teammate has to guess your goal, your codebase, your limits, and what "done" means. If the request is specific and grounded, the teammate can focus on the actual job.

This matters because AI systems generate responses based on the information and instructions they receive. Missing context invites assumptions. Mixed goals create mixed results. Unclear success criteria make it hard to tell whether the answer is useful.

> **Mindset for this week:** You are not trying to trick the model. You are trying to explain the work clearly enough that a capable helper can do the right thing.

---

## 2. The anatomy of an excellent prompt

You do not need every element in every tiny question, but for real coding and project tasks these parts work together:

| Element | What it is | Why it matters |
|---|---|---|
| **Role and goal** | Who the assistant should act as (if helpful) and what outcome you want | Sets the perspective and the purpose so the response aims at the right result |
| **Relevant context** | Files, stack, existing patterns, spec, and background the task depends on | Reduces guessing and helps the response fit your actual project instead of a generic one |
| **One specific scoped task** | A single, clear request with boundaries | Keeps the work focused and makes it easier to review |
| **Constraints** | What to use, what **not** to touch, libraries/tools to avoid, safety or scope limits | Prevents unwanted changes, risky choices, or work outside your needs |
| **Concrete codebase examples** | Real snippets, file paths, naming patterns, or existing conventions from your project | Shows what "consistent with this project" looks like |
| **Acceptance criteria** | Observable conditions that define success | Lets you check whether the result is done, not just whether it sounds confident |
| **Requested output format** | How you want the answer delivered (steps, checklist, diff, table, markdown section, etc.) | Makes the response easier to read, compare, and use |

### A note on "role"
Role can help ("act as a careful code reviewer"), but it is not the main source of quality. A fancy role cannot replace missing context, a clear task, or acceptance criteria. Treat role as a small clarity aid, not a shortcut.

---

## 3. Vague vs. well-scoped: a beginner-friendly comparison

Imagine you are working on your Spec Pack/project and want help improving a small part of it.

### Vague prompt

```text
Can you improve my app?
```

**What is missing?**
- No goal: improve design, performance, code quality, copy, or something else?
- No context: what app, what stack, what files, what existing patterns?
- No scope: one screen, one function, the whole project?
- No constraints: can it add libraries, rewrite everything, touch unrelated files?
- No examples: what does "good" look like in this codebase?
- No acceptance criteria: how will you know it worked?
- No output format: should it explain, plan, or produce edits?

A vague prompt often leads to generic advice or broad changes because the assistant must fill in blanks.

### Well-scoped prompt

```text
Role and goal:
You are a careful frontend helper. Help me improve the clarity of one settings section in my existing project.

Relevant context:
- Project: personal habit-tracker practice project from my Spec Pack
- Stack/patterns: plain HTML, CSS, and JavaScript files (no framework)
- Existing files: index.html, styles.css, app.js
- Existing pattern: labels are short sentence case, buttons use the class "primary-btn", and helper text appears under inputs in a <p class="help-text"> element

One specific scoped task:
Rewrite the copy and markup for the "Daily reminder" settings block only so it is easier for a beginner to understand.

Constraints:
- Edit only index.html and styles.css
- Do not touch app.js
- Do not add libraries, frameworks, build tools, accounts, or network calls
- Do not invent new features or settings
- Keep existing IDs and class naming patterns where possible

Concrete codebase example:
Current block:
<section class="settings-block">
  <h2>Reminder</h2>
  <label for="reminder-time">Time</label>
  <input id="reminder-time" type="time">
  <button class="primary-btn">Save</button>
</section>

Acceptance criteria:
- The section heading and labels are clearer to a first-time user
- A short helper text explains what the reminder does
- No files other than index.html and styles.css are changed
- Existing IDs remain the same

Requested output format:
1. Briefly explain the wording changes (2-4 bullets)
2. Provide the updated HTML for that section only
3. Provide any CSS additions needed for .help-text
```

**Why this works better:** it tells the helper what the project is, where to work, what not to touch, what consistency looks like, and how success will be judged. The assistant still needs to do good work, but it no longer has to guess the basics.

---

## 4. Why each element matters (in plain language)

### Role and goal
- **Helps with:** focus and tone (for example, reviewer, planner, explainer).
- **If missing:** the response may solve the wrong problem or aim at the wrong level of detail.

### Relevant context (files, stack, existing patterns, spec)
- **Helps with:** fit. The answer can match your real files, tools, and decisions.
- **If missing:** you may get generic advice that ignores your Spec Pack or suggests patterns your project does not use.

### One specific scoped task
- **Helps with:** control and reviewability. One task at a time is easier to understand and verify.
- **If missing:** the helper may rewrite too much, mix concerns, or "helpfully" change unrelated things.

### Constraints (use / do not touch / avoid)
- **Helps with:** safety and boundaries.
- **If missing:** you may see new dependencies, edits to files you wanted stable, or solutions that do not fit course or project limits.

### Concrete codebase examples
- **Helps with:** consistency. Examples show naming, structure, and style better than abstract descriptions alone.
- **If missing:** the result may be technically plausible but out of place in your project.

### Acceptance criteria
- **Helps with:** evaluation. You can check concrete outcomes instead of trusting confident wording.
- **If missing:** "done" becomes a feeling, and it is harder to notice gaps.

### Requested output format
- **Helps with:** usability. You get an answer in the shape you need.
- **If missing:** the response may bury key details, mix explanation and code, or skip a deliverable you expected.

---

## 5. Safety and privacy: what not to put in a prompt

Clear prompts should include relevant context, but **relevant does not mean sensitive**.

**Never share secrets or sensitive data in prompts, screenshots, logs, or code snippets.** This includes:
- API keys, passwords, tokens, cookies, session IDs, private URLs with credentials
- Personal data (yours or others'), customer/user data, private messages, addresses, phone numbers
- Private company/course source or documents you are not allowed to share
- Full `.env` files or configuration values that grant access

**Safer alternatives:**
- Replace secrets with placeholders like `API_KEY=your_api_key_here` or `nvapi-TEST-000`
- Share the smallest relevant excerpt instead of an entire file
- Describe the structure of data without exposing real values
- Use made-up example names, emails, and records in exercises

If a task seems to require sensitive information, stop and redact it first. When in doubt, treat the information as sensitive.

---

## 6. A reusable prompt template

Use this template as a starting point. Keep what you need, remove what does not apply, and be specific.

```text
Role and goal:
You are a [helpful role, if useful]. Help me [clear outcome].

Relevant context:
- Project/spec: [name or short description]
- Stack and tools: [languages, frameworks, or "plain HTML/CSS/JS"]
- Relevant files: [file paths]
- Existing patterns/conventions: [naming, structure, style rules]
- Background/spec notes: [only the relevant parts]

One specific scoped task:
[Do exactly one thing.]

Constraints:
- Use: [allowed tools/patterns]
- Do not touch: [files/areas that must stay unchanged]
- Avoid: [libraries, dependencies, approaches, accounts, network calls, etc.]
- Scope/safety limits: [what must not change]

Concrete codebase examples:
[Paste a small relevant snippet, file excerpt, or pattern example. Remove secrets and sensitive data.]

Acceptance criteria:
- [Observable outcome 1]
- [Observable outcome 2]
- [Observable outcome 3]

Requested output format:
[For example: numbered steps, markdown checklist, table, revised spec section, or code block for specific files/sections only.]
```

**Tip:** More words are not automatically better. Better prompts are clearer, more relevant, and easier to verify.

---

## 7. Key terms (add to your notes)

| Term | Meaning |
|---|---|
| **Prompt** | The request and instructions you give to an AI system |
| **Role** | An optional perspective for the assistant (for example, reviewer or planner) to guide tone and focus |
| **Goal** | The outcome you want the response to achieve |
| **Context** | Relevant background such as files, stack, existing patterns, and spec details |
| **Scope** | The boundary of the work: what is included and what is not |
| **Constraint** | A rule or limit on how the work should be done (including what not to touch or avoid) |
| **Concrete example** | A real snippet, path, or pattern from the project that shows what you mean |
| **Acceptance criteria** | Observable conditions used to decide whether the result meets the request |
| **Output format** | The structure you want the response to use |
| **Spec Pack** | Your planning materials from Weeks 7 and 8 (such as goals, requirements, and decisions) for a project |

---

## 8. Practice / Exercise (≈35 min): draft a clear prompt for your project

**Goal:** Apply the prompt anatomy to your existing Spec Pack/project by drafting a well-scoped prompt on paper or in a local text note. This is a writing and thinking exercise: **do not send the prompt to an AI service, do not create accounts, do not make network calls, and do not install dependencies**.

### Safety rules for this exercise
- Use your own Spec Pack/project notes or a safe practice description.
- **Do not include secrets or sensitive data** (API keys, passwords, tokens, private URLs, personal or customer data, or private source you cannot share).
- Use placeholders or small, safe excerpts if you need to show an example.
- Keep the task local and text-based (notes app, plain text file, or paper).

### Step 1: Pick one small, real task (7 min)
Choose **one specific** task related to your Spec Pack/project. Good examples:
- clarify one section of your spec (such as user goal, scope, or acceptance criteria)
- rewrite one confusing requirement into a testable statement
- plan the copy or structure for one screen/section you already specified
- identify questions or risks for one feature described in your Spec Pack

Write down:
1. The task in one sentence
2. Why this task matters to your project
3. What is **out of scope** for this task

**Completion check:** you have one clearly bounded task and at least one out-of-scope item.

### Step 2: Gather relevant, safe context (8 min)
From your Spec Pack/project notes, collect only the context needed for that one task:
- project name/description
- stack or intended format (for example, plain web files, notes, or planned structure)
- relevant files/sections/patterns (if they exist)
- one small concrete example (a requirement, snippet, or naming pattern) with sensitive details removed

**Completion check:** you listed relevant context items and confirmed there are no secrets or sensitive data.

### Step 3: Fill the reusable template (12 min)
Draft your prompt using all seven elements:
1. **Role and goal**
2. **Relevant context** (files, stack, existing patterns, spec)
3. **One specific scoped task**
4. **Constraints** (including what to use/not touch and libraries/approaches to avoid)
5. **Concrete codebase examples** (or a concrete spec/example excerpt)
6. **Acceptance criteria**
7. **Requested output format**

Make your acceptance criteria observable (for example, "returns a checklist with 5 items," "revises only the Scope section," or "keeps the existing field names unchanged").

**Completion check:** your draft includes every element and the task is limited to one scoped request.

### Step 4: Compare and self-review (8 min)
Write a quick "vague version" of the same request in one sentence. Then compare it to your drafted prompt and answer:
- Which missing details would force guessing?
- Which constraint protects your project or privacy?
- Which acceptance criterion would make the result easiest to check?

Revise your prompt so at least one constraint and at least two acceptance criteria are explicit.

### Use the Prompt Anatomy Builder

1. Open **Prompt Anatomy Builder** with the button at the top of this lesson, or from the Spec Pack, and work through three rounds of messy prompts.
2. Sort each sentence into its part of the prompt, then choose the rewrite that leaves the AI nothing to guess.

### Final checklist (observable completion criteria)
- [ ] I chose **one specific, scoped task** related to my existing Spec Pack/project
- [ ] I wrote a prompt draft that includes **role and goal, relevant context, one scoped task, constraints, concrete example(s), acceptance criteria, and requested output format**
- [ ] My **context** names relevant files/stack/patterns/spec details (or states clearly if not applicable)
- [ ] My **constraints** state what to use/not touch and what to avoid (including no unnecessary libraries/dependencies where relevant)
- [ ] My **acceptance criteria** are observable and specific (at least two)
- [ ] I included a **vague vs. well-scoped comparison** for my task (or used the lesson comparison to evaluate my draft)
- [ ] I confirmed the draft contains **no secrets or sensitive data** and used placeholders/safe examples only
- [ ] I completed this as a local drafting exercise with **no AI service calls, no new accounts, no network calls, and no dependencies**

### Use the Prompt Notepad

1. Open **Prompt Notepad** from the app's Tools tab.
2. Add the prompt you drafted and label its goal, scope, and acceptance checks.
3. Save it, then check that it still follows the reusable prompt structure.

---

## 9. Quiz (answers at the bottom)

1. Why is clear communication a better way to think about prompting than "clever prompt tricks"?
2. Name three elements of an excellent prompt and explain why each matters.
3. What problem does a **vague** prompt like "Can you improve my app?" create for the assistant?
4. How do **constraints** and **acceptance criteria** help you review the result?
5. Why are concrete codebase examples useful when asking for project work?
6. Give two examples of information you must **not** include in a prompt and one safe alternative.
7. In this lesson's exercise, why do you draft and review the prompt locally without sending it to an AI service?

<details>
<summary>Answers</summary>

1. Because good prompts work by explaining the work clearly (goal, context, scope, limits, and success criteria), not by using secret wording. Clear communication reduces guessing and makes results easier to evaluate.
2. Examples: **Relevant context** helps the response fit your files/stack/spec; **one specific scoped task** keeps the work focused; **constraints** prevent unwanted changes or tools; **acceptance criteria** define observable success; **output format** makes the response usable. (Any three correct elements with accurate reasons are acceptable.)
3. It leaves out goal, context, scope, constraints, examples, acceptance criteria, and output format, so the assistant must guess what to improve and how far to go, often producing generic or off-target results.
4. **Constraints** set boundaries on what can be used or changed, reducing unwanted work. **Acceptance criteria** provide observable checks so you can judge whether the result actually meets the request.
5. They show real project patterns (file paths, naming, structure, style) so the response can stay consistent with the existing codebase instead of relying on generic assumptions.
6. Examples to exclude: API keys, passwords, tokens, private URLs, personal/customer data, private source. Safe alternatives: use placeholders (e.g., `API_KEY=your_api_key_here`), redact values, or share a minimal sanitized example.
7. The goal is to practice prompt anatomy and clear communication safely and independently of external tools; drafting locally avoids sharing data with a service and follows the exercise limits (no AI calls, accounts, network calls, or dependencies).

</details>

---

## 10. Your notes / template

```text
Today I learned:
-

Prompt anatomy checklist:
- Role and goal:
- Relevant context (files, stack, patterns, spec):
- One specific scoped task:
- Constraints (use / do not touch / avoid):
- Concrete codebase examples:
- Acceptance criteria:
- Requested output format:

Vague prompt I want to avoid:
-

Well-scoped prompt I drafted for my Spec Pack/project:
-

Privacy/safety reminders (never share):
-

Something I'm still unsure about:
-
```

**Tomorrow:** Week 9 Day 4 — Core Prompt Techniques: practice planning before code, working in small slices, showing evidence, using examples and constraints, comparing options, and asking for critique while staying in control.
