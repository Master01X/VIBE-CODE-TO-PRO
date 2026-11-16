# Week 10 · Day 2: Prevent Tangles with Project Rules and a Map

**Study time:** ~1.5 hrs  |  **Reading:** ~45 min  |  **Practice:** ~35 min  |  **Quiz + notes:** ~10 min

## What you'll learn today

- How a short architecture note helps humans and AI share a project map
- What belongs in project rules, and what should stay in task-specific prompts
- How clear module responsibilities reduce duplicated or conflicting code
- How to keep decisions, conventions, and technical debt visible
- How to write a scoped update request before asking an AI to edit files

---

## 1. Give the project a small, reliable map

An assistant cannot infer every important decision from a handful of files. A concise architecture note gives the team a stable map: the major parts of the system, what each part owns, and how information moves between them.

A useful map is not a second copy of the entire codebase. Keep it short and update it when a meaningful boundary changes.

| Note | What it answers |
|---|---|
| **Architecture overview** | What are the main modules and how do they interact? |
| **Project rules** | Which patterns, commands, and constraints should changes follow? |
| **Decision log** | Why did the team choose one approach over another? |
| **Technical-debt list** | What known cleanup or risk is intentionally left for later? |
| **Task prompt** | What is the one change to make now, and how will we know it is done? |

Don't put credentials, private customer data, or sensitive operational details in these documents. Documentation should help people reason about the system without becoming a secret store.

---

## 2. Make module responsibilities clear

Modules are easier to maintain when each has a clear job. If every feature can change every file, changes become hard to scope and review.

For the fictional StudySprint app:

```text
routes/       receives requests and connects application steps
plans/        applies study-plan rules
storage/      reads and writes plan data
notifications/ schedules and sends reminders
```

This is only an example, not a required folder structure. The important part is to agree on responsibilities and follow the project's existing organization rather than inventing a new structure for every task.

When two modules appear to own the same behavior, pause and clarify the boundary before duplicating logic. When a module is growing, first identify its responsibilities; don't split files solely to reach a particular line count.

---

## 3. Write rules that can be followed

Good project rules are concrete and observable:

- Follow the existing route and validation patterns.
- Keep authorization checks on the server for every protected operation.
- Do not add a dependency without verifying its identity and documenting why it is needed.
- Make the smallest change that satisfies the acceptance criteria.
- Run the focused tests and report the exact result.
- Do not modify files outside the task scope without asking first.

Avoid vague rules such as “make everything clean” or “use best practices” unless you explain what that means in this codebase. Keep stable conventions in the project rules; put today's goal and acceptance criteria in the task prompt.

---

## 4. Preserve decisions and debt without freezing the project

A decision log should capture the choice, the reason, and important tradeoffs—not just the final answer.

```text
Decision: reminders are scheduled by one server-side job.
Reason: a single scheduler avoids duplicate delivery across app instances.
Tradeoff: reminder timing is not controlled by an individual browser session.
Review when: reminder volume or delivery requirements change.
```

A technical-debt list makes known compromises visible. Give each item a short description, impact, and trigger for revisiting it. Don't silently turn the list into a backlog of unrelated wishes.

Revisit notes when evidence changes. Documentation is useful when it reflects the system; stale documentation can be as confusing as no documentation.

---

## 5. Scope each AI change

Before asking an assistant to edit, specify:

1. **Goal:** one behavior or outcome.
2. **Context:** the relevant modules and existing pattern to follow.
3. **Boundary:** files or behaviors that must not change.
4. **Acceptance criteria:** observable outcomes, including important edge cases.
5. **Verification:** the focused checks to run and what to report.

Ask the assistant to inspect the relevant code first and state its proposed approach when the change crosses module boundaries. Review the diff before accepting it. If unrelated files changed, ask why and decide explicitly whether they belong in the task.

---

## Key terms (add to your notes)

| Term | Meaning |
|---|---|
| **Architecture overview** | A concise map of major parts and their responsibilities |
| **Project rules** | Stable conventions and constraints for working in a codebase |
| **Module boundary** | The responsibility and interface separating one part of a system from another |
| **Decision log** | A record of important choices, reasons, and tradeoffs |
| **Technical debt** | A known compromise or cleanup cost that may make future work harder |
| **Acceptance criteria** | Observable conditions that define when a task is complete |
| **Task scope** | The agreed behavior and files a particular change may affect |

---

## Practice / Exercise (≈35 min): Create a one-page project map

**Goal:** Build a short, fictional project map and use it to create a bounded task prompt. No code changes are required.

### Step 1: Assign responsibilities (10 min)

Use the StudySprint modules from Section 2. For each, write:

- what it owns,
- what it should not own,
- one other module it communicates with.

**Completion check:** Each module has one clear responsibility and a boundary.

### Step 2: Record a decision (8 min)

Use the reminder-job example or choose another fictional design choice. Record the decision, reason, tradeoff, and one condition that might make the team revisit it.

**Completion check:** The note explains why the decision exists, not only what was chosen.

### Step 3: Write three project rules (7 min)

Write three concrete rules for a future assistant, such as following an existing pattern, keeping access checks on the server, or reporting tests honestly.

**Completion check:** Another learner could tell whether each rule was followed.

### Step 4: Draft a scoped task prompt (10 min)

Choose a fictional small change, such as correcting the reminder frequency label. Include goal, relevant context, scope, acceptance criteria, and verification. Explicitly say not to modify unrelated files.

**Completion check:** The prompt has an observable outcome and a clear boundary.

### Final checklist

- [ ] I can explain what belongs in an architecture note versus a task prompt
- [ ] My module map describes responsibilities, not just filenames
- [ ] My project rules are specific and observable
- [ ] My decision log includes reasons and tradeoffs
- [ ] My task prompt has scope and acceptance criteria
- [ ] I avoided secrets and sensitive details in project documentation

---

## Quiz (answers at the bottom)

1. What should a concise architecture overview explain?
2. Why should project rules be concrete?
3. What is the difference between a project rule and a task prompt?
4. Name two useful fields in a decision log.
5. Why should a module have a clear responsibility?
6. What should you do when an assistant changes files outside the agreed scope?
7. Why is a technical-debt list useful?

<details>
<summary>Answers</summary>

1. The major parts of the system, their responsibilities, and how they interact.
2. Observable rules can be followed and reviewed; vague slogans are difficult to apply consistently.
3. Project rules capture stable conventions; a task prompt describes the current goal, scope, criteria, and verification.
4. Examples: decision, reason, tradeoff, and a condition for revisiting it.
5. Clear boundaries reduce overlap, duplication, and unintended changes.
6. Review the diff, ask why, and explicitly decide whether the extra changes belong; don't accept them silently.
7. It makes known compromises and future risks visible so they can be prioritized instead of rediscovered.

</details>

---

## Your notes template

```text
Today I learned:
-
A module boundary I want to make clearer:
-
A project rule I can make more observable:
-
One decision and its tradeoff:
-
```

**Tomorrow:** Practice keeping changes small and consistent with existing patterns, tests, and task boundaries.
