# Week 4 · Day 1: From Idea to a Testable First Spec

**Study time:** ~1.5 hrs  |  **Reading:** ~45 min  |  **Practice:** ~35 min  |  **Quiz + notes:** ~10 min

## What you'll learn today
- The difference between an **idea**, a **user problem**, a **target audience**, a **core feature**, **scope**, **constraints**, and **measurable success criteria**
- Why a rough idea is not yet a spec — and how to turn it into a first pass you can test
- A repeatable sequence for moving from "I have an idea" to a clear, testable starting spec
- How to separate **evidence** from **assumptions** and label **open questions** instead of guessing
- How to write a compact idea-to-spec that helps you decide what to build first, without writing code

---

## 1. Why ideas need a first spec pass

Beginners often start with a sentence like: "I want to build an app that helps people stay organized." That is a fine starting point, but it is still an **idea**, not a plan you can test.

If you hand a vague idea to an AI tool, it will usually fill in the gaps with guesses: who the user is, what the app should do, what "organized" means, and what success looks like. Some guesses may sound reasonable, but they are still guesses. In Week 1 you learned to treat AI output as a draft you verify. The same rule applies here: **turn the idea into a small, clear spec before you build.**

A **spec** (short for specification) is a written description of what you intend to make and how you will know whether it is working. Today's goal is not a perfect product document. It is a **first spec pass**: a concise, testable starting point that makes your thinking visible.

---

## 2. The seven building blocks (and how they differ)

These terms are related, but they are not the same thing. Mixing them up is a common source of confusion.

| Building block | What it means | Example question it answers |
|---|---|---|
| **Idea** | A rough thought about something you might build | "What am I imagining?" |
| **User problem** | The specific difficulty, frustration, or need a person experiences | "What is hard or painful for the user right now?" |
| **Target audience** | The specific group of people who have that problem and would use the solution | "Who is this for?" |
| **Core feature** | The single most important capability that directly addresses the user problem | "What must the first version do?" |
| **Scope** | The boundary of what this version includes and excludes | "What is in, and what is out, for now?" |
| **Constraints** | Limits you must work within, such as time, skills, tools, budget, platform, or privacy rules | "What limits shape this version?" |
| **Measurable success criteria** | Specific, observable signs that the first version is doing its job | "How will we tell if it worked?" |

### How to tell them apart

- An **idea** can be vague and solution-shaped: "a study planner app."
- A **user problem** is about the user's situation, not your solution: "first-year students forget assignment deadlines because due dates are scattered across messages and notes."
- A **target audience** names who has that problem: "first-year college students managing 3-5 classes" is clearer than "students."
- A **core feature** is the main action or capability that tackles the problem: "show upcoming assignments in one dated list."
- **Scope** draws the boundary around this version: "include adding assignments and viewing this week's list; exclude calendar sync, reminders, and group sharing."
- **Constraints** are facts or limits that affect choices: "must be usable in a browser, built in two weekends, and use only placeholder sample data."
- **Success criteria** are measurable checks: "a tester can add 3 sample assignments and identify the next due item in under 60 seconds without help."

Notice the pattern: the **problem** explains why, the **audience** explains who, the **core feature** explains what the first version does, the **scope** explains where you stop, **constraints** explain what limits you, and **success criteria** explain how you will judge the result.

---

## 3. A repeatable sequence for a first spec pass

Use this sequence whenever you have a rough idea. It keeps you from jumping straight to features or code.

1. **Write the rough idea in one sentence.** Keep the original wording so you can see what was vague.
2. **Name the user problem.** Describe what is difficult today. If you do not have evidence, label it as an assumption.
3. **Define the target audience.** Be specific enough that you can picture a real user and a real situation.
4. **Choose one core feature.** Pick the smallest capability that directly addresses the problem.
5. **Set the scope boundary.** List what is in for this first pass and what is out for now.
6. **List constraints.** Include time, tools, skills, platform, budget, privacy, or data limits that are true right now.
7. **Write measurable success criteria.** Use observable outcomes (time, steps, completion, accuracy) instead of vague goals like "easy" or "fun."
8. **Record assumptions and open questions.** Anything you guessed or still need to learn goes in its own section, not hidden inside the spec.

A helpful rule: **if you cannot check it, it is not yet a success criterion.** "Users like it" is vague. "3 out of 5 testers can complete the main task without help" is measurable.

---

## 4. Evidence, assumptions, and open questions

A good first spec is honest about what you know.

- **Evidence** is information you actually observed or were given. Example: "In a class survey, 6 of 8 students said they check due dates in more than one place."
- **Assumption** is something you believe might be true but have not confirmed. Example: "Assumption: students would prefer one list over calendar reminders."
- **Open question** is something you still need to answer. Example: "Open question: do students want due dates only, or due dates plus estimated study time?"

Label these clearly. Do not present guesses as facts. This matters even more when using AI: if you ask for help, the tool may invent details confidently. Your job is to keep facts, guesses, and unknowns separate.

For this course, use **safe placeholder examples** in specs and exercises. Do not include private messages, real student records, passwords, API keys, or other sensitive data. If you need sample information, invent it clearly (for example, "Sample Assignment A, due Friday").

---

## 5. Worked example: from rough idea to a testable first spec

### Rough idea
"An app to help people remember to water their plants."

### Evidence vs assumptions vs open questions

| Type | Note |
|---|---|
| **Evidence** | Given for this example: a roommate says they forgot to water two desk plants last month because the plants are in different rooms. |
| **Assumption** | Assumption: a simple reminder/checklist will help more than detailed plant-care articles. |
| **Assumption** | Assumption: users can tell us plant names and watering frequency when they add a plant. |
| **Open question** | Open question: do users want reminders by day of week, every N days, or both? |
| **Open question** | Open question: is tracking 5-10 plants enough for the first version? |

### First spec pass

**Idea (original):** An app to help people remember to water their plants.

**User problem:** People with a few houseplants sometimes forget which plant needs water and when, because reminders are not in one place.

**Target audience:** Busy adults who care for 3-10 indoor plants at home and want a simple way to track watering.

**Core feature:** A single checklist that shows each plant's name and whether it needs watering today.

**Scope (first pass):**
- **In:** add a plant with a name and watering schedule (placeholder data), view today's watering checklist, mark a plant as watered for today.
- **Out:** push notifications, plant identification, photo uploads, care tips, calendar sync, social sharing, accounts, or cloud backup.

**Constraints:**
- First pass is a planning spec only (no coding in this lesson).
- Must use safe placeholder/sample plant data only.
- Designed to be understandable by a beginner and testable as a paper or text walkthrough.
- Time constraint for this exercise: one focused study session.

**Measurable success criteria:**
1. A tester using placeholder data can add 3 sample plants and see which ones need watering today in under 2 minutes.
2. A tester can mark one plant as watered and correctly explain what changed in the checklist.
3. A reviewer can identify the user problem, target audience, core feature, scope boundary, constraints, and at least one measurable success criterion from the spec without asking for clarification.

### Why this is a useful first spec

This example does **not** claim to be a complete product plan. It makes one core problem visible, chooses one audience, narrows to one main feature, and states checks we can observe. It also keeps assumptions and open questions separate, so the next step can focus on learning instead of pretending certainty.

---

## 6. What this lesson does (and does not) cover

This is the **first spec pass**. It helps you decide what problem you are solving and what the smallest testable version should focus on.

**In this lesson:** problem, audience, core feature, scope, constraints, success criteria, plus assumptions and open questions.

**Not in this lesson (coming later):**
- Writing a full **One-Page PRD** with a more structured product summary (Day 2)
- Detailed **user flows** and step-by-step screen journeys
- **MVP cuts** and prioritization tradeoffs across multiple ideas
- **Data modeling** (what information to store and how it relates)
- **Architecture** and **stack choice**
- **Wireframing** or visual interface design
- **AI interview** techniques for refining requirements

Preview: **Tomorrow (Day 2)**, you will take this first spec pass and turn it into a **One-Page PRD** — a compact, organized product requirements document you can share and review. Today, stay focused on getting the core thinking clear and testable.

---

## 7. Common mistakes to avoid

- **Starting with features instead of the problem.** "It needs reminders, profiles, and AI tips" skips the question of what user difficulty matters most.
- **Making the audience too broad.** "Everyone" is usually not a useful target audience.
- **Bundling multiple core features.** If everything is core, nothing is clearly first.
- **Writing vague success criteria.** Words like "better," "easy," or "engaging" are hard to test.
- **Hiding guesses as facts.** Label assumptions and open questions explicitly.
- **Adding implementation details too early.** Today's output is a spec you can review, not code.

---

## Key terms (add to your notes)

| Term | Meaning |
|---|---|
| **Idea** | A rough, early thought about something you might build |
| **User problem** | The specific difficulty or need experienced by the user |
| **Target audience** | The specific group of people the first version is for |
| **Core feature** | The single most important capability that addresses the user problem in the first version |
| **Scope** | The boundary of what is included and excluded in this version |
| **Constraints** | Limits such as time, skills, tools, platform, budget, privacy, or data that shape the solution |
| **Measurable success criteria** | Observable checks that show whether the first version worked |
| **Spec** (specification) | A written description of what you intend to make and how you will evaluate it |
| **Evidence** | Information you observed or were given, not guessed |
| **Assumption** | Something you believe may be true but have not confirmed |
| **Open question** | Something important you still need to learn or decide |

---

## Practice / Exercise (≈35 min): Convert a rough idea into a testable first spec

**Goal:** produce a compact idea-to-spec you (or a reviewer) can check without writing code or using external services.

### Safety rules for this exercise
- Use only **safe placeholder examples** (fictional names, sample items, made-up numbers).
- Do **not** include private, sensitive, or real user data.
- Do **not** make network calls, create accounts, install dependencies, or write implementation code.
- Label guesses as **Assumption** and unknowns as **Open question**.

### Step 1: Choose a rough idea (5 min)
Pick one beginner-friendly idea from this list, or write your own in one sentence:
- "An app to help roommates remember shared chores"
- "A tool to help someone track library books they borrowed"
- "An app to help beginners remember to take short study breaks"

Write the idea exactly as it first comes to mind.

### Step 2: Fill the compact idea-to-spec template (20 min)
Copy this template into your notes and complete it:

```text
IDEA-TO-SPEC (First Pass)

1) Rough idea (original):
-

2) User problem (what is difficult now?):
-

3) Target audience (who specifically? in what situation?):
-

4) Core feature (one main capability for the first version):
-

5) Scope
- In (first pass):
  -
  -
- Out (not now):
  -
  -
  -

6) Constraints (limits you must work within):
-
-

7) Measurable success criteria (observable checks):
- [ ]
- [ ]
- [ ]

8) Evidence (what you know, or "None provided"):
-

9) Assumptions (label each):
- Assumption:
- Assumption:

10) Open questions (label each):
- Open question:
- Open question:
```

### Step 3: Make it testable (7 min)
Review your draft and improve it:
- Replace vague words ("easy," "better," "fast enough") with observable checks (time, steps, completion).
- Make sure the core feature directly addresses the stated user problem.
- Confirm scope has both **In** and **Out** items.
- Ensure every guess is in **Assumptions** or **Open questions**, not stated as fact.

### Step 4: Self-check (3 min)
Ask: could another person read this and tell what the first version is for, what it includes, and how to judge it? If not, clarify one sentence.

### Use the Idea to Spec Pipeline

1. Open **Idea to Spec Pipeline** with the button at the top of this lesson, or from the Spec Pack, and work through three rounds of rough pitches.
2. Sort each statement into evidence, assumption, solution or success, then pick the smallest version that would still be useful.

### Observable completion criteria
You are done when all of the following are true:
- [ ] The spec includes all seven elements: **problem, target audience, core feature, scope, constraints, measurable success criteria**, plus the original idea
- [ ] **Scope** clearly lists at least 2 items **In** and 2 items **Out**
- [ ] At least **one** success criterion is measurable/observable (for example, time, number of steps, or successful completion of a task)
- [ ] **Evidence**, **Assumptions**, and **Open questions** are separated and labeled (use "None provided" for evidence if needed)
- [ ] The spec uses only safe placeholder examples and contains no private/sensitive/real user data
- [ ] No code, network calls, accounts, or external services were used to produce the result
- [ ] A reviewer can understand the first-pass plan and check the criteria by reading the document

---

## Quiz (answers at the bottom)

1. What is the difference between a **user problem** and a **core feature**?
2. Why is "everyone who wants to be productive" a weak target audience for a first spec?
3. Give one example of a **constraint** and one example of a **measurable success criterion** for a beginner project.
4. Why should assumptions and open questions be labeled separately from evidence?
5. What does **scope** mean in a first spec pass, and why should it include both "in" and "out" items?
6. A draft says: "Users will love this app because it is simple." Rewrite that idea as a measurable success criterion.
7. What will Day 2 do with today's first spec pass, and what will it **not** do yet?

<details>
<summary>Answers</summary>

1. A **user problem** describes the difficulty or need the user experiences now; a **core feature** is the main capability your first version provides to address that problem.
2. It is too broad to guide decisions. A specific audience and situation make it easier to choose a core feature, set scope, and define success criteria you can test.
3. Example constraint: "two evenings to plan, no budget, and only placeholder data." Example measurable success criterion: "a tester can complete the main task in under 2 minutes without help." (Other clear, observable answers are correct.)
4. Because evidence is known, while assumptions are unconfirmed guesses and open questions are unknowns. Labeling them prevents you (and AI tools) from treating guesses as facts.
5. **Scope** is the boundary of what this version includes and excludes. Including both "in" and "out" items prevents the first pass from growing unclear or too large.
6. Example rewrite: "In a walkthrough with placeholder data, at least 4 of 5 testers can complete the main task without asking for help." (Any observable, checkable criterion is acceptable.)
7. Day 2 will turn today's first spec pass into a **One-Page PRD**. It will not yet cover detailed user flows, MVP prioritization across many options, data modeling, architecture, stack choice, wireframing, or AI interview techniques.

</details>

---

## Your notes template

```text
IDEA-TO-SPEC (First Pass)

1) Rough idea (original):
-

2) User problem:
-

3) Target audience:
-

4) Core feature:
-

5) Scope
- In:
  -
  -
- Out:
  -
  -

6) Constraints:
-
-

7) Measurable success criteria:
- [ ]
- [ ]

8) Evidence:
-

9) Assumptions:
- Assumption:
-

10) Open questions:
- Open question:
-

11) One thing I learned about separating facts from guesses:
-
```

**Tomorrow:** Turn this first spec pass into a One-Page PRD — a compact product requirements document that organizes the problem, audience, solution, and success checks in one place.