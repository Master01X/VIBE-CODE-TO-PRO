# Week 5 · Day 4: Core Prompt Techniques — Plan, Scope, and Show the Work Clearly

**Study time:** ~1.5 hrs  |  **Reading:** ~45 min  |  **Practice:** ~35 min  |  **Quiz + notes:** ~10 min

## What you'll learn today
- How to **plan before code** by asking for a plan, files, and approach before approving changes
- How to work in **small slices** so each request stays reviewable and under your control
- How to **show, don't tell** with exact errors, screenshots, and expected-vs-actual behavior
- How to use **positive and negative examples** to clarify what you want and what to avoid
- How to ask for **options with trade-offs** instead of accepting the first idea
- How to ask the AI to **explain its work and possible breakage** before you trust or apply it
- How to use **role-switching for critique** (reviewer, tester, skeptic) without giving up learner control
- How to replace **vague adjectives** with **concrete constraints** you can check
- How to apply these techniques to a fictional or learner-owned course project with clear scope boundaries and no sensitive information

---

## 1. From prompt anatomy to prompt technique

Yesterday you learned that a strong prompt is clear communication: goal, context, task, constraints, examples, acceptance criteria, and output format. Today adds practical techniques for *how* to use that communication while work is in progress.

These techniques do not make AI correct, safe, or complete. They help you reduce guessing, keep requests small, review results, and decide what happens next. You remain responsible for the scope, the evidence, and the final choice.

> **Guiding rule:** Ask for clarity before code, request one slice at a time, and judge results against observable criteria.

---

## 2. Plan before code: review the map before the trip

When a task could affect multiple files or decisions, ask for a plan first. A useful first prompt sounds like: "Before writing code, propose a plan, list the files you would change, and explain why." Then review and approve (or revise) that plan before asking for implementation.

**Why this helps**
- You see assumptions early.
- You can catch out-of-scope work before it happens.
- You can split a large plan into safe, small slices.

**What to ask for in a plan**
- Goal and scope of the change
- Files likely to be read or edited
- Steps in order
- Risks, unknowns, or dependencies
- How the result will be checked

**Learner control:** A plan is a proposal, not permission to do everything. Approve only the next slice you actually want.

---

## 3. Small slices: keep work reviewable

A **small slice** is one focused change you can understand, test, and accept or reject on its own. Instead of "build the whole feature," ask for one step: update copy in one section, add one validation rule, or explain one bug.

**Good slice qualities**
- One clear objective
- Named files or boundaries
- Limited blast radius
- Observable completion criteria

Small slices make it easier to notice mistakes, compare expected vs actual behavior, and stop when the work drifts outside scope.

---

## 4. Show, don't tell: give concrete evidence

Vague reports like "it doesn't work" or "make it better" force guessing. **Show, don't tell** means providing the exact material needed to understand the issue.

Include what is relevant:
- **Exact error text** (copied as text when possible)
- **Screenshot or visual description** (what you see, where it appears)
- **Expected behavior** vs **actual behavior**
- **Steps to reproduce** (what you did, in order)
- **Relevant file names/snippets** from your own project

**Privacy and safety:** Share only information you own or are allowed to share. Do not include secrets, passwords, tokens, private keys, personal data, or sensitive customer/business information. Use placeholders or fictional examples when needed.

---

## 5. Positive and negative examples: define the target

Examples reduce ambiguity.

- **Positive example:** "Match this style" — shows what good looks like (naming, tone, structure, format).
- **Negative example:** "Do not do this" — shows what to avoid (extra features, wrong tone, unsafe changes, unwanted libraries).

You can pair them: "Use sentence-case labels like `Save changes` (positive). Do not rename existing IDs or add new settings (negative)." Examples guide the response, but they do not guarantee the result is correct; you still review it.

---

## 6. Ask for options with trade-offs

For non-trivial choices, ask for 2-3 options with **trade-offs** instead of one answer. This keeps you in the decision seat.

**Useful trade-off dimensions**
- Simplicity vs flexibility
- Speed to implement vs long-term clarity
- Scope/risk vs completeness
- Consistency with existing patterns vs introducing a new pattern

Ask: "Give me options, the pros/cons of each, what files each would affect, and which you recommend for a beginner project — but do not make changes yet." Recommendations are input, not authority.

---

## 7. Ask the AI to explain its work and possible breakage

Before accepting a change, ask the AI to explain:
- What it changed and why
- Which assumptions it made
- What could break or behave differently
- What was intentionally not changed
- How you can verify the result

This is a review aid, not proof of safety. Explanations can be incomplete or wrong, so compare them against the actual diff, behavior, and acceptance criteria.

---

## 8. Role-switching for critique

**Role-switching** means asking the same work to be viewed from a different perspective, such as:
- **Reviewer:** "Check this against my acceptance criteria and point out gaps."
- **Tester:** "What inputs or cases might fail?"
- **Skeptic:** "What assumptions here are risky or unverified?"

Use critique roles to surface questions and edge cases. Do not treat a role label as expertise, approval, or a guarantee. The learner decides what to accept, revise, or reject.

---

## 9. Replace vague adjectives with concrete constraints

Words like "better," "cleaner," "modern," "simple," or "professional" are subjective. Replace them with constraints someone can observe.

| Vague adjective | Concrete constraint |
|---|---|
| "Make it better" | "Reduce the form to 3 fields and show one error message below the invalid field" |
| "Make it cleaner" | "Keep function names unchanged, remove unused comments, and limit edits to `app.js`" |
| "Make it modern" | "Use the existing color variables in `styles.css` and increase button padding to 12px" |
| "Make it user-friendly" | "Add a helper text under the email input: `We only use this for reminders.`" |

Concrete constraints improve scope control, reviewability, and acceptance criteria.

---

## 10. Worked example: a fictional course project (small slice)

**Project (fictional, learner-owned style):** *Garden Log*, a simple practice app from a course Spec Pack where a learner tracks plant watering notes in local files. No real accounts, services, credentials, or personal data are involved.

### Situation
The learner sees a confusing message on the "Add plant" form. They want help, but they do not want the AI to rewrite the app.

### Step A — Plan before code
```text
Before writing code, propose a plan for fixing a confusing message on the "Add plant" form in my fictional Garden Log project.
Context: plain HTML/CSS/JS files: index.html, styles.css, app.js.
Task: address only the empty-name message.
Constraints: do not change unrelated features, do not rename IDs, do not add libraries or network calls.
Output: plan, files to change, risks, and how I can verify the fix. Wait for my approval before editing.
```

### Step B — Show, don't tell (small slice request)
The plan shows that the message is a hidden paragraph in `index.html`, and that `app.js` only shows and hides it. So the wording and the place can change without touching `app.js`.

```text
Approved slice: update only the empty-name message text and helper copy in index.html.

Show, don't tell:
- Expected: when the plant name is empty, show "Please enter a plant name." below the input.
- Actual: the page shows "Bad input" at the top of the form.
- Repro: leave Name blank and click "Save plant".

Positive example: helper text style like <p class="help-text">Keep it short.</p>
Negative example: do not add new fields, do not change app.js logic, do not rename the #plant-name input.

Acceptance criteria:
- Message text is "Please enter a plant name."
- Helper/error text appears below the Name input
- Only index.html is edited

Requested output format: 1) brief explanation, 2) updated HTML snippet, 3) what might break.
```

### Step C — Ask for critique and explanation
```text
Switch roles to a careful reviewer: check the proposed snippet against my acceptance criteria.
Then explain your work and possible breakage: what changed, assumptions made, and one way I can verify it manually in my local copy.
```

### Why this worked example is effective
- It uses a **plan before code** and waits for approval.
- It limits work to a **small slice** and specific file(s).
- It **shows** expected vs actual behavior and reproduction steps.
- It includes **positive and negative examples**.
- It asks for **explanation and possible breakage** and uses **role-switching for critique**.
- It replaces "fix it/make it better" with **concrete constraints** and acceptance criteria.
- It stays within a fictional/learner-owned project and shares **no real sensitive information**.
- It treats the AI as a helper: useful proposals, but no guarantee of correctness or safety.

---

## Key terms

| Term | Plain-language meaning | How it helps |
|---|---|---|
| **Plan before code** | Ask for an approach, file list, and risks before implementation | Surfaces assumptions and protects scope |
| **Small slice** | One focused, reviewable change | Keeps work understandable and controlled |
| **Show, don't tell** | Provide exact errors, visuals, expected-vs-actual, and repro steps | Reduces guessing |
| **Positive example** | A sample of what to match | Clarifies desired style or outcome |
| **Negative example** | A sample of what to avoid | Prevents unwanted patterns or changes |
| **Trade-offs** | Pros/cons between options | Supports informed learner decisions |
| **Explain work / possible breakage** | Request reasoning, assumptions, risks, and verification ideas | Aids review without guaranteeing safety |
| **Role-switching for critique** | Ask for reviewer/tester/skeptic feedback | Finds gaps while learner stays in control |
| **Concrete constraint** | An observable, specific requirement or boundary | Replaces vague adjectives with checkable criteria |

---

## Practice (no AI service, accounts, network, or dependencies)

**Scenario:** You are working on *Garden Log* (fictional) or your own learner project notes on paper/in a local text file. A button labeled "Save plant" sometimes gives confusing feedback. You will draft prompt messages only — **do not send them to any AI service** and do not install or run anything.

### Part 1 — Rewrite vague requests into concrete prompts (10 min)
Rewrite each vague request into one improved prompt instruction using at least two techniques from today:

1. "Make this form better."
2. "It doesn't work, fix it."
3. "Clean up the code."

**Observable completion criteria**
- [ ] You produced 3 rewritten prompts.
- [ ] Each rewrite includes a **specific scoped task**.
- [ ] Each rewrite replaces vague adjectives with at least **one concrete constraint**.
- [ ] At least one rewrite asks for a **plan/files before code**.
- [ ] At least one rewrite uses **show, don't tell** (expected vs actual or exact error placeholder).

### Part 2 — Draft a small-slice request with examples and critique (15 min)
Choose one issue: confusing button label, unclear empty-state message, or misplaced helper text. Draft a single prompt that includes:

- A request to **plan before code** (or explicitly approves one small slice only)
- **One small slice** with named file boundary (`index.html` or `styles.css` or `app.js` — pick one)
- **Expected vs actual** behavior
- One **positive example** and one **negative example**
- A request for **2 options with trade-offs** OR a request to **explain work and possible breakage**
- One **role-switching critique** instruction (reviewer, tester, or skeptic)
- **Acceptance criteria** written as observable checks

**Observable completion criteria**
- [ ] Your draft names exactly **one** primary file/slice boundary.
- [ ] Your draft contains labeled **Expected** and **Actual** lines.
- [ ] Your draft contains both a **positive** and **negative** example.
- [ ] Your draft asks for **options with trade-offs** or **explanation/possible breakage**.
- [ ] Your draft includes a **role-switch critique** request.
- [ ] Your draft lists at least **2 observable acceptance criteria**.

### Part 3 — Self-review checklist (10 min)
Review your Part 2 draft and answer in writing:

1. Where did you keep **learner control** (approval, choice, or scope limit)?
2. What information did you **not** include to protect privacy/safety?
3. Which part of your prompt would help you detect **possible breakage** or incorrect assumptions?
4. If the response were wrong, what small next step would you ask for?

**Observable completion criteria**
- [ ] You answered all 4 questions.
- [ ] Your answers mention scope/approval/control at least once.
- [ ] Your answers confirm no secrets or real sensitive information were required.

---

## Quiz

1. Why is "plan before code" useful when working with AI on a coding task?
2. What makes a change a **small slice**?
3. Give two things you should include when you "show, don't tell."
4. How do positive and negative examples help a prompt?
5. Why ask for options with trade-offs instead of one answer?
6. What should you ask for when you want the AI to explain possible breakage?
7. What is role-switching for critique, and what is it *not*?
8. Rewrite this vague request as a concrete constraint: "Make the error message better."
9. Do clear prompt techniques guarantee correct or safe results? Why or why not?

<details>
<summary>Answers</summary>

1. It reveals the proposed approach, files, assumptions, and risks before changes are made, so you can review scope and approve only what you want.
2. A small slice is one focused, reviewable change with a clear objective, limited boundaries/blast radius, and observable completion criteria.
3. Examples include exact error text, screenshot/visual description, expected vs actual behavior, reproduction steps, and relevant file/snippet context (any two).
4. Positive examples show what to match; negative examples show what to avoid. Together they reduce ambiguity about style, scope, and unwanted changes.
5. It helps you compare approaches, understand pros/cons and risks, and make an informed decision instead of surrendering control to the first suggestion.
6. Ask what changed and why, what assumptions were made, what could break or behave differently, what was not changed, and how to verify the result.
7. It is asking for feedback from a perspective like reviewer/tester/skeptic to surface gaps and risks. It is not proof of expertise, correctness, approval, or safety.
8. Example: "Change the empty-name error text to `Please enter a plant name.` and display it below the Name input; do not change other messages." (Any observable, specific rewrite is acceptable.)
9. No. They improve clarity, reviewability, and control, but outputs can still be wrong, incomplete, or unsafe; you must verify against evidence and acceptance criteria.
</details>

---

## Notes / template

Use this in your own notes or local file:

```text
Week 9 Day 4 — Core Prompt Techniques

Project/context (fictional or learner-owned, no secrets):
-

Technique checklist for my next request:
- [ ] Plan before code (ask for plan/files/risks; approve a slice)
- [ ] Small slice (one objective, named boundary)
- [ ] Show, don't tell (exact error/screenshot, expected vs actual, repro)
- [ ] Positive example:
- [ ] Negative example:
- [ ] Options with trade-offs (if choosing an approach)
- [ ] Explain work and possible breakage
- [ ] Role-switch critique (reviewer/tester/skeptic)
- [ ] Concrete constraints instead of vague adjectives

My acceptance criteria (observable):
-

What I will verify myself:
-

Privacy/scope reminder:
-
```

---

## Tomorrow

**Tomorrow:** Week 9 Day 5 — Building a Personal Reusable Prompt Library: collect and refine reusable prompt templates for common tasks with clear context, constraints, and acceptance criteria.
