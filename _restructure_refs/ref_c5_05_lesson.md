# Week 5 ┬╖ Day 5: Prompting Mastery Milestone ΓÇö Personal Prompt Library and Project Rules

**Study time:** ~2 hrs  |  **Reading:** ~45 min  |  **Practice:** ~60 min  |  **Quiz + notes:** ~15 min

## What you'll learn today
- How Week 5 skills fit together: prompt anatomy, core prompting techniques, and reusable templates
- How to select and organize prompts into a **personal prompt library** you can adapt instead of blindly pasting
- How to create a concise **project rules/instructions file** that reflects your actual stack, conventions, goals, constraints, and review/testing expectations
- How to redact secrets and sensitive data before sharing prompts, examples, logs, or project context
- How to use a worked fictional project example to turn reusable patterns into project-specific guidance
- How a rules/instructions file supports AI collaboration but does **not** replace checking current code and reviewing AI output
- How to complete a milestone with observable, offline criteria (no AI services, accounts, network, or dependencies required)

---

## 1. The Week 5 milestone: from one-off prompts to reusable systems

Across Week 5 you learned how to ask for better help from AI: write clearer prompts, apply reliable techniques, and reuse strong patterns. Today's milestone turns those skills into two durable assets:

1. **Personal prompt library** ΓÇö a small, organized set of prompts/templates you can quickly select, adapt, and improve over time.
2. **Project rules/instructions file** ΓÇö a concise guide that tells an AI (and reminds you) how to work in a specific project: what it is, how it is built, what must be followed, and how work should be checked.

These assets save time, reduce repeated mistakes, and make collaboration more consistent. They are not magic. Their value comes from being **accurate, specific, maintained, and reviewed**.

> **Important:** A rules/instructions file supports but does **not** replace checking the current codebase and reviewing AI output. Always verify claims, file paths, APIs, and changes against the actual project and your acceptance criteria.

---

## 2. Integrating Week 5 learning

### 2.1 Prompt anatomy (the building blocks)

Strong prompts usually combine these parts:

| Part | Purpose | Example question to answer |
|---|---|---|
| **Role/goal** | Set the perspective and outcome | "Act as a careful frontend reviewer..." / "Help me plan..." |
| **Relevant context** | Provide facts the AI needs | Current files, stack, constraints, user story, error evidence |
| **Scoped task** | Define exactly what to do now | "Update only the login form validation..." |
| **Constraints** | Set boundaries and non-goals | "Do not change the API", "no new dependencies" |
| **Examples** | Show desired style or pattern | Sample input/output, existing code style, tone example |
| **Acceptance criteria** | Define what "done" looks like | Tests pass conditions, required sections, edge cases |
| **Output format** | Control structure | Bullet plan, diff, checklist, table, step-by-step explanation |

You do not need every part in every prompt, but missing context, scope, or acceptance criteria often leads to vague or risky output.

### 2.2 Core techniques (how to get better results)

Use these techniques intentionally:

- **Plan first:** ask for a plan or approach before implementation when the task is non-trivial.
- **Small slices:** break work into one focused change at a time to reduce errors and make review easier.
- **Show exact evidence:** include exact error messages, logs, snippets, file paths, or observed behavior (redacted as needed).
- **Examples:** provide a good example of the format, style, or result you want.
- **Options/trade-offs:** ask for 2ΓÇô3 options with pros/cons when decisions matter.
- **Explain work:** request reasoning, assumptions, or a walkthrough so you can verify understanding.
- **Reviewer roles:** ask the AI to review as a tester, maintainer, security-minded reviewer, or beginner explainer as appropriate.
- **Concrete constraints:** specify boundaries (files, time, tools, style, no secrets, no external dependencies, must preserve behavior, etc.).

### 2.3 Reusable templates (starting points, not final answers)

Templates give you a proven structure for common tasks:

- **Feature template:** add a scoped capability with context, constraints, and acceptance criteria.
- **Bug report template:** describe expected vs actual behavior, reproduction steps, evidence, and environment.
- **Refactor template:** improve structure while preserving behavior, with clear boundaries and verification.
- **Code review template:** evaluate correctness, clarity, risks, tests, and alignment with project conventions.
- **Beginner explanation template:** explain code/concepts in plain language with examples and checks for understanding.
- **Bounded defensive security review template:** identify likely risks and mitigations in a defined scope, without inventing threats, running attacks, or claiming certainty.

> **Bounded defensive security review** means reviewing code/configuration/design for common risks (e.g., exposed secrets, missing validation, unsafe assumptions) within provided materials and stating limits. It is not a full penetration test or a guarantee of security.

A template should be **adapted** to the current task: fill in real context, remove irrelevant parts, and update acceptance criteria.

---

## 3. Personal prompt library: select, organize, adapt, and protect

### 3.1 What belongs in a prompt library

Include prompts you expect to reuse, such as:
- recurring task templates (feature, bug, refactor, review, explanation)
- role prompts you trust (e.g., "careful reviewer", "implementation planner")
- checklists (pre-submit review, evidence checklist, redaction checklist)
- project-agnostic snippets (acceptance criteria formats, output formats)

Do **not** store real secrets, private tokens, personal data, customer data, or confidential proprietary content in your library. Use placeholders instead.

### 3.2 How to organize for reuse

A simple organization scheme works best:

- **Category:** feature, bug, refactor, review, explain, security review, planning
- **When to use:** the situation where this prompt fits
- **Inputs needed:** what you must fill in (files, errors, constraints, examples)
- **Template:** the reusable prompt text with placeholders
- **Adaptation notes:** what to change per project/task
- **Quality checks:** how to verify the response before using it

Name prompts clearly (e.g., `bug-report-with-evidence`, `refactor-preserve-behavior`, `code-review-checklist`) so you can select the right one quickly.

### 3.3 Adapt, don't blindly paste

Blind copy-paste causes common failures: wrong file paths, irrelevant constraints, missing context, or unsafe requests. Before using a saved prompt:
1. **Select** the closest template.
2. **Fill** placeholders with current, accurate context.
3. **Remove** sections that do not apply.
4. **Add** task-specific acceptance criteria and evidence.
5. **Redact** secrets/sensitive data.
6. **Review** the prompt for scope and clarity.

### 3.4 Redaction and safe sharing

Redact before including text in prompts, libraries, screenshots, or handoffs:
- API keys, passwords, tokens, session cookies, private keys
- private URLs/endpoints that expose internal systems
- personal data (emails, phone numbers, addresses, IDs)
- customer or proprietary data not safe to share

Use placeholders like `<API_KEY>`, `<INTERNAL_URL>`, `<USER_EMAIL>`, or synthetic examples. If the exact value matters for debugging, describe its **shape** or **state** (e.g., "environment variable is set but request returns 401") rather than revealing it.

---

## 4. Project rules/instructions file: concise, current, project-specific

A project rules/instructions file is a short document that helps an AI produce work aligned with your project. Different tools may look for different filenames or locations; **do not assume a tool-specific filename is universal**. Choose a clear name and location for your workflow (for example, a project rules markdown file in your repo or notes), and make sure collaborators know where it lives.

### 4.1 What to include

Keep it concise and factual. Good sections include:

- **Project overview and goals:** what the project does and current priorities
- **Stack and structure:** languages, frameworks, key folders, important entry points
- **Conventions:** naming, formatting, file organization, patterns to follow/avoid
- **Constraints:** what must not change, dependency/tooling limits, compatibility needs
- **Quality expectations:** review checklist, testing expectations, documentation updates
- **Safety/data handling:** no secrets in prompts/logs, redaction rules, sensitive areas
- **Working agreement:** plan first for complex work, small slices, show evidence, state assumptions

### 4.2 What to avoid

- Long essays or duplicated documentation that will go stale quickly
- Vague rules ("write clean code") without concrete guidance
- Invented details about the stack or architecture
- Hardcoded secrets or private data
- Treating the rules file as a substitute for reading current code, running relevant checks, or human review

### 4.3 Keep it accurate over time

Update the rules file when the stack, conventions, or expectations change. If you are unsure, state the uncertainty and verify in the codebase before relying on it.

---

## 5. Worked fictional project example

**Project:** *Campus Club Planner* ΓÇö a simple web app for student clubs to post meetings and track RSVPs.

**Current context (fictional):**
- Stack: HTML, CSS, and vanilla JavaScript (no framework, no backend yet)
- Key files: `index.html`, `styles.css`, `app.js`, `data/sample-events.js`
- Goal this week: improve the "Add event" form validation and show clearer error messages
- Conventions: small functions, descriptive names, keep styles in `styles.css`, no inline event handlers
- Constraints: do not add dependencies, do not change sample data format, preserve existing event list rendering
- Review/testing expectations: manually test empty title/date/time, invalid date text, and a valid submission in the browser; check console for errors
- Sensitive data note: no real student emails or IDs in examples (use placeholders)

### 5.1 Selecting and adapting a prompt from a library

A learner selects the **feature template** (closest match) but adapts it because the work is a small UI validation improvement, not a large feature.

**Adapted prompt (example):**
```text
Role/goal: Act as a careful frontend coding assistant helping me make a small, safe change.

Relevant context (fictional project: Campus Club Planner):
- Stack: HTML, CSS, vanilla JavaScript (no framework, no backend).
- Files likely involved: index.html, app.js, styles.css.
- Current behavior: "Add event" form accepts empty/unclear values and shows weak feedback.
- Convention: small functions, descriptive names, no inline event handlers, keep styles in styles.css.
- Sensitive data: use placeholders only (e.g., <STUDENT_EMAIL>), no real student data.

Scoped task:
- Improve client-side validation for the Add event form (title, date, time) and display clear inline error messages.
- Do not change the sample data format or existing event list rendering.

Constraints:
- No new dependencies or build tools.
- Keep changes limited to the files above unless you explain why another file is necessary.
- Preserve existing behavior for valid submissions.

Acceptance criteria:
- Empty title/date/time shows specific, user-friendly messages.
- Invalid date input is rejected with clear guidance.
- Valid input submits as before and renders in the event list.
- No console errors during manual test cases listed below.

Output format:
1) Brief plan (small slices)
2) Proposed code changes by file
3) Manual test checklist (empty title/date/time, invalid date, valid submission)
4) Any assumptions or risks
```

This prompt works because it includes anatomy elements (role, context, scope, constraints, criteria, output format), uses techniques (plan first, small slices, concrete constraints), and adapts a reusable template to the real task.

### 5.2 Project rules/instructions file for the fictional project

```markdown
# Campus Club Planner ΓÇö Project Rules (Fictional Example)

## Project overview and goals
- Simple web app for posting club meetings and tracking RSVPs.
- Current goal: improve "Add event" form validation and user feedback.

## Stack and structure
- Stack: HTML, CSS, vanilla JavaScript (no framework, no backend yet).
- Key files: `index.html`, `styles.css`, `app.js`, `data/sample-events.js`.
- Keep logic in `app.js`, styles in `styles.css`, and markup in `index.html`.

## Conventions
- Use small, descriptive functions and clear variable names.
- Do not use inline event handlers in HTML.
- Reuse existing UI patterns/classes before adding new ones.

## Constraints
- No new dependencies, build tools, or network calls.
- Do not change `data/sample-events.js` format.
- Preserve existing event list rendering for valid inputs.

## Review and testing expectations
- Manually test: empty title/date/time, invalid date, valid submission.
- Check browser console for errors/warnings introduced by changes.
- Review AI suggestions against current files before applying.

## Safety and collaboration
- Do not include real student emails, IDs, or other sensitive data; use placeholders like `<STUDENT_EMAIL>`.
- State assumptions and keep changes scoped.
- These rules support AI collaboration but do not replace checking current code and reviewing AI output.
```

Notice the file is concise, project-specific, and careful not to claim universal tool behavior.

---

## 6. Templates you can reuse

### 6.1 Personal prompt library template

Copy this structure into your own notes/document and fill it with your prompts:

```markdown
# Personal Prompt Library

## How I use this library
- I select the closest prompt, adapt it to the current task, and redact sensitive data before use.
- I treat templates as starting points, not final answers.
- I review AI output against current code and acceptance criteria.

## Entry: [Prompt name]
- **Category:** (feature / bug report / refactor / code review / beginner explanation / bounded defensive security review / other)
- **When to use:**
- **Inputs I must provide:** (context, files, evidence, constraints, examples)
- **Template:**
  ```text
  [Role/goal]
  [Relevant context]
  [Scoped task]
  [Constraints]
  [Examples (optional)]
  [Acceptance criteria]
  [Output format]
  ```
- **Adaptation notes:** (what to customize each time)
- **Redaction checklist:** (secrets, tokens, private URLs, personal/customer data removed?)
- **Quality/review checks:** (how I verify the response)
- **Last updated:** YYYY-MM-DD

## Redaction quick list (placeholders only)
- `<API_KEY>`, `<TOKEN>`, `<PASSWORD>`, `<PRIVATE_URL>`, `<USER_EMAIL>`, `<CUSTOMER_ID>`
```

### 6.2 Project rules/instructions file template

Use this as a starting point and replace placeholders with your actual project details:

```markdown
# Project Rules / Instructions (Template)

> Note: Choose a filename/location that fits your tools and workflow. Tool-specific filenames are not universal.
> These rules support AI collaboration but do not replace checking current code and reviewing AI output.

## Project overview and goals
- What this project does:
- Current goal(s):

## Stack and structure
- Languages/frameworks/runtime:
- Key folders/files:
- Important entry points or modules:

## Conventions
- Naming/style patterns:
- File organization expectations:
- Preferred patterns / patterns to avoid:

## Constraints
- Must not change:
- Dependency/tooling limits:
- Compatibility/performance/accessibility constraints:

## Review and testing expectations
- Required checks/tests before considering work done:
- How to verify behavior (manual steps, test commands if applicable):
- Documentation updates expected:

## Safety and data handling
- Never include secrets or sensitive data in prompts, examples, logs, or commits.
- Redaction placeholders to use: `<API_KEY>`, `<TOKEN>`, `<PRIVATE_URL>`, `<USER_EMAIL>`
- Sensitive areas/files requiring extra care:

## Working agreement for AI-assisted changes
- Plan first for non-trivial tasks; work in small slices.
- Provide/show exact evidence when debugging.
- State assumptions, trade-offs, and files changed.
- Keep changes scoped and review all output against current code.
```

---

## 7. Milestone exercise (offline, observable completion)

**Goal:** Create your own personal prompt library and a project rules/instructions file using the templates above. You can use *Campus Club Planner* (fictional) or another project you know well. **No AI services, accounts, network access, or dependencies are required.**

### Part A ΓÇö Build a personal prompt library (30 min)
Create a document (paper or local file) that includes:
1. A short "How I use this library" note (2-4 bullets) stating you will adapt prompts and redact sensitive data.
2. **At least 5 prompt entries** covering: feature, bug report, refactor, code review, and beginner explanation **or** bounded defensive security review (include all six if you want extra practice).
3. For each entry: category, when to use, inputs needed, reusable template text, adaptation notes, and quality/review checks.
4. At least **3 placeholders** for redaction (e.g., `<API_KEY>`, `<TOKEN>`, `<PRIVATE_URL>`).

### Part B ΓÇö Write a project rules/instructions file (20 min)
Create a concise rules/instructions file for one chosen project (fictional or real) that includes:
1. Project overview and current goal(s)
2. Actual/known stack and key files or structure
3. Conventions and constraints (specific to that project)
4. Review/testing expectations
5. Safety/data-handling rules including redaction
6. A statement that the rules file supports but does not replace checking current code and reviewing AI output
7. A note that tool-specific filenames/locations are not universal (use a name/location that fits your workflow)

### Part C ΓÇö Adaptation and safety check (10 min)
1. Pick one prompt from your library and write a short "adapted for this task" version for your chosen project (show filled-in context, scope, and acceptance criteria).
2. List at least **3 items** you would redact or replace with placeholders before sharing real project material.
3. Write 2-3 sentences explaining why you should not blindly paste prompts and why reviewing AI output is still required.

### Observable completion criteria (self-check)
- [ ] I created a personal prompt library with at least 5 reusable prompt entries.
- [ ] Each library entry includes category, when to use, inputs, template, adaptation notes, and review checks.
- [ ] My library includes redaction placeholders and a clear "adapt, don't blindly paste" practice.
- [ ] I created a project rules/instructions file with project overview/goals, stack/structure, conventions, constraints, review/testing expectations, and safety/data handling.
- [ ] My rules file reflects a specific project (not vague generic advice only) and states it does not replace checking current code/reviewing AI output.
- [ ] I avoided claiming any tool-specific filename is universal.
- [ ] I produced one adapted prompt example for my chosen project and identified at least 3 redaction items.
- [ ] All work was completed without AI services, accounts, network access, or dependencies.

---

## 8. Self-check rubric

Use this rubric to evaluate your milestone artifacts:

| Area | Strong (ready) | Needs revision |
|---|---|---|
| **Prompt anatomy coverage** | Templates include relevant role/goal, context, scoped task, constraints, criteria, and output format | Prompts are vague or missing key parts (especially scope/criteria/context) |
| **Technique integration** | Library/rules encourage plan-first, small slices, evidence, examples/options, and review roles where useful | Techniques are listed but not reflected in templates or workflow |
| **Organization & reuse** | Entries are clearly named/categorized with "when to use" and inputs | Prompts are hard to find, duplicated, or unclear when to apply |
| **Adaptation** | Adapted example shows project-specific context and tailored constraints/criteria | Example is mostly copy-pasted with placeholders left generic |
| **Rules file quality** | Concise, factual, project-specific; includes stack/conventions/constraints/review/testing | Generic, overly long, or contains invented/uncertain project details stated as fact |
| **Safety & redaction** | Clear placeholders and redaction practice; no secrets/sensitive data included | Realistic secret-like values included or redaction guidance missing |
| **Review mindset** | Explicitly states rules/prompts do not replace checking current code and reviewing AI output | Implies AI output or rules file can be trusted without verification |

If any row is "Needs revision," make one small improvement and re-check.

---

## Quiz (answers at the bottom)

1. What are the two milestone artifacts created in this lesson, and why are they useful?
2. Name four parts of strong prompt anatomy and explain why scoped task and acceptance criteria matter.
3. Why should you adapt a prompt template instead of blindly pasting it?
4. Give three examples of information that should be redacted before sharing prompts or project context.
5. What should a project rules/instructions file include to be useful for a specific project?
6. Why must a rules/instructions file not replace checking current code and reviewing AI output?
7. Why should you avoid asserting that a tool-specific rules filename is universal?
8. What makes this milestone's completion criteria "observable"?

<details>
<summary>Answers</summary>

1. A **personal prompt library** and a **project rules/instructions file**. They make AI collaboration more consistent and efficient by reusing clear prompts and documenting project-specific guidance, while still requiring review and adaptation.
2. Possible parts: role/goal, relevant context, scoped task, constraints, examples, acceptance criteria, output format. **Scoped task** prevents vague or overly broad work; **acceptance criteria** define what "done" means so results can be checked.
3. Because each task/project differs. Blind pasting can include wrong context, irrelevant constraints, missing evidence, or unsafe details. Adapting ensures the prompt is accurate, scoped, and aligned with current goals and constraints.
4. Examples: API keys/passwords/tokens, private URLs/endpoints, personal data (emails/IDs), customer or proprietary confidential data. Replace them with placeholders or synthetic examples.
5. It should include project overview/goals, stack and structure, conventions, constraints, review/testing expectations, and safety/data-handling guidance, all specific to the actual project and kept concise.
6. Because the rules file may become outdated or incomplete, and AI output can be wrong or misaligned. You must verify against the current codebase, run/review relevant checks, and apply human judgment.
7. Different tools and workflows use different filenames and locations. Stating one filename as universal can mislead learners; instead, choose a clear location that fits the workflow and communicate it.
8. The criteria can be directly checked by inspecting artifacts (e.g., number of prompt entries, required sections present, adapted example included, redaction items listed, required statements included) without needing AI services, accounts, network, or dependencies.

</details>

---

## Key terms

| Term | Meaning |
|---|---|
| **Prompt anatomy** | The parts that make up a clear prompt (role/goal, context, scoped task, constraints, examples, acceptance criteria, output format) |
| **Prompt library** | An organized collection of reusable prompts/templates with guidance for when and how to use them |
| **Template** | A reusable prompt structure with placeholders to fill in for a specific task |
| **Adaptation** | Modifying a template or prior prompt to fit current context, scope, constraints, and goals |
| **Redaction** | Removing or replacing sensitive information (secrets, private URLs, personal/customer data) with placeholders or safe examples |
| **Project rules/instructions file** | A concise, project-specific document describing goals, stack, conventions, constraints, and review/testing/safety expectations for collaboration |
| **Acceptance criteria** | Observable conditions that define when a task or output is complete |
| **Small slice** | A focused, limited change or request that is easier to implement, review, and verify |
| **Bounded defensive security review** | A scoped review for likely security risks and mitigations based on provided materials, without claiming exhaustive coverage |
| **Evidence** | Concrete information used to support debugging or decisions (exact errors, logs, file paths, observed behavior), shared safely |

---

## Your notes template

```text
Today I learned:
-
-
-

My two milestone artifacts:
- Personal prompt library location/name:
- Project rules/instructions file location/name:

Prompt anatomy parts I want to always include:
-
-

Techniques I will use most often (plan first, small slices, evidence, etc.):
-
-

Reusable templates I selected for my library:
-
-

Redaction placeholders I will use:
- <API_KEY>
- <TOKEN>
- <PRIVATE_URL>
- <USER_EMAIL>
-

Project-specific details my rules file must reflect (stack, conventions, constraints, review/testing):
-
-

Why my rules file does not replace checking current code/reviewing AI output:
-
-

Something I need to improve or verify next:
-
```

**Tomorrow (Week 6 preview):** The build loop in practice ΓÇö grounded in the canonical build-loop outline: define a small goal, plan and slice the work, implement one slice, test and review the result, capture feedback/evidence, and iterate with updated context and constraints. You will apply your prompt library and project rules to guide each step while verifying outcomes in the real project.
