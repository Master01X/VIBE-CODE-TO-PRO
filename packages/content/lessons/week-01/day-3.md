# Week 1 · Day 3: What AI Is Great At, and What It's Bad At

**Study time:** ~1.5 hrs  |  **Reading:** ~35 min  |  **Experiments:** ~45 min  |  **Quiz + notes:** ~10 min

## What you'll learn today
- A reliable rule for predicting whether the AI will do well on a task
- The strengths to lean on, with examples
- The weaknesses to guard against, and the *reason* behind each
- How to hand work to the AI in a way that plays to its strengths

---

## 1. One rule that predicts almost everything

> **The AI is strong where the answer is a well-worn pattern, and weak where the answer depends on information it can't see or judgment it can't make.**

Hold onto this. Every strength and weakness below is just this rule in action.

---

## 2. Where AI is great

### a) Boilerplate
Boilerplate is repetitive scaffolding every project needs: a form with validation, a navigation bar, a basic server. Millions of examples exist, so the AI produces it near-perfectly.
*Example:* "Create an Express server with one route `/health` that returns `{ status: 'ok' }`."

### b) Standard patterns
Login forms, to-do lists, pagination, sorting, CRUD (create, read, update, delete). The shape is well known.

### c) Translating between languages or formats
Convert JavaScript to Python, CSV to JSON, an old syntax to a modern one. Transformation tasks are pattern-matching at its best.

### d) Explaining code
Paste a confusing function and ask for a plain-English walkthrough. This is one of the most valuable uses for a learner, because the AI can explain at *your* level, as many times as you like.

### e) Writing tests
Given a function, it can list the cases to check (normal input, empty input, extreme values) and write the test code.

### f) Refactoring
"Make this clearer without changing what it does." Reshaping working code is pattern work, as long as you can verify behavior is unchanged.

### g) Brainstorming options
"Give me three ways to store user settings and the trade-offs of each." It lays out the common approaches quickly. (You still choose.)

### h) Fixing well-described bugs
If you give it the **error message, the relevant code, and what you expected vs. what happened**, it's often excellent. It has seen that error thousands of times.

---

## 3. Where AI is bad, and why

### a) Knowing your business rules
*Why:* They exist only in your head. They aren't in its training data or on the desk.
*Example:* "Orders over RM100 get 7% off, except on Tuesdays, and never for returning customers." If you don't say it, the AI can't follow it. If you say it once and bury it, it may drop a clause.

### b) Holding a large codebase in its head
*Why:* The context window is finite. A big project doesn't fit. The AI sees fragments and builds on guesses about the rest.
*Symptom:* It creates a new function that duplicates one you already have in another file.

### c) Remembering what it did 40 messages ago
*Why:* Old material fades or gets dropped as the conversation grows.
*Symptom:* It "undoes" a fix from earlier, or ignores a rule you set at the start.

### d) Saying "I don't know"
*Why:* It always generates a likely continuation. Refusing to answer isn't the default pattern. A confident, fluent guess is.
*Symptom:* Invented function names, made-up settings. (Tomorrow's topic.)

### e) Judging security
*Why:* Insecure code is extremely common in its training data. Secure code takes deliberate thought about attackers, which pattern-matching doesn't supply.
*Example:* It may build a login that works perfectly but stores passwords in plain text, or an API where any user can read any other user's data.

### f) Choosing architecture without guidance
*Why:* "Right structure" depends on your goals, scale, budget and future plans. None of that is visible. Left alone, it picks whatever is trendy or common.
*Symptom:* A tiny to-do app that arrives with five frameworks and a database server.

---

## 4. Strength vs. weakness: quick sorting table

Use this when deciding how much to trust a result.

| Task | Risk level | How to handle |
|---|---|---|
| Boilerplate / standard feature | Low | Run it, skim it |
| Explaining code | Low | Cross-check anything surprising |
| Writing tests | Medium | Read the tests, since weak tests give false confidence |
| Bug fix with full error + code | Low–Medium | Verify the fix, confirm nothing else broke |
| Implementing your business rule | High | Spell out every rule; test each one yourself |
| Anything touching passwords, money, personal data | **Very high** | Review carefully; Week 15 covers this |
| Big structural decisions | **Very high** | You decide; use AI only to list options |

---

## 5. Playing to its strengths: three habits

1. **Delegate patterns, keep decisions.** Let the AI write the form; *you* decide what the form collects and who can see it.
2. **Put the hidden stuff on the desk.** Anything the AI can't see (rules, constraints, preferences) must be in the prompt.
3. **Verify in proportion to the risk.** A color change needs a glance. A payment feature needs line-by-line review.

---

## Key terms

| Term | Meaning |
|---|---|
| **Boilerplate** | Standard, repetitive setup code |
| **Refactoring** | Restructuring code without changing what it does |
| **Business rule** | A decision specific to your product (prices, permissions, limits) |
| **Architecture** | How the parts of a system are organized and connected |

---

## Experiments (≈45 min)

Run each, then score the AI 1 to 5 and note **why**.

**Experiment 1: Strength.**
> "Write an HTML page with a header, three list items, and a button. Keep it simple."

**Experiment 2: Explain.** Paste its own answer back:
> "Explain this to a complete beginner, line by line."

**Experiment 3: Business rule.**
> "Write a JavaScript function `price(total, isReturningCustomer, dayOfWeek)`. Orders over 100 get 7% off, but only on Tuesdays, and never for returning customers."

Now **test it yourself** with these cases:

| total | returning? | day | expected |
|---|---|---|---|
| 150 | no | Tuesday | 139.50 |
| 150 | yes | Tuesday | 150 |
| 150 | no | Monday | 150 |
| 100 | no | Tuesday | 100 (rule says *over* 100) |

Did it get all four right? (The boundary case at exactly 100 trips up many answers.)

**Experiment 4: Memory.** In one chat: say "From now on, always end your replies with the word 'Done.'" Then ask 10+ unrelated questions. Does it still follow the rule at message 10? 15?

---

## Quiz (answers at the bottom)

1. State the one rule that predicts AI strengths and weaknesses.
2. Why is explaining code a particularly good use for a beginner?
3. Why can't the AI follow your business rules unless you tell it?
4. Why is security a weak spot?
5. A task is "add a payment feature." How much should you verify, and why?

<details>
<summary>Answers</summary>

1. It's strong on well-worn patterns, weak where it needs information it can't see or judgment it can't make.
2. It explains at your level, patiently, as many times as you need, and you can ask follow-ups.
3. Your rules exist only in your head; they aren't in its training data or in its context.
4. Insecure code is common in its training data, and security needs deliberate thinking about attackers.
5. Heavily: line by line. Money is high-risk, and errors are costly and may be invisible until real users are hurt.
</details>

---

**Tomorrow:** Hallucinations: invented functions, fake packages, and confident wrong answers.
