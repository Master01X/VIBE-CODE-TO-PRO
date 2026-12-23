# Week 4 - Day 2: The One-Page PRD

**Study time:** ~1.5 hrs  |  **Reading:** ~45 min  |  **Practice:** ~40 min  |  **Quiz + notes:** ~10 min

## What you'll learn today
- What a **PRD** (Product Requirements Document) is and why a one-page version works as a **communication and decision document**
- Why a PRD is **not** a guarantee, a contract of certainty, or an implementation plan
- How to write a compact One-Page PRD covering problem/context, target user, goal, must-haves, nice-to-haves, explicit out-of-scope items, constraints/assumptions, risks, and measurable success criteria
- How to prioritize **must-haves** versus **nice-to-haves**, and how **explicit exclusions** prevent scope creep
- How to label **facts**, **assumptions**, and **open questions** so uncertainty is visible instead of hidden
- How to turn your Day 1 idea-to-spec work into a clear PRD you can share, review, and revise

---

## 1. Why write a One-Page PRD?

Yesterday (Day 1) you moved from a fuzzy idea to a clearer spec: a problem, an audience, a core feature, scope, constraints, and success criteria. That thinking is valuable, but it can still live in scattered notes. A **One-Page PRD** gathers the most important decisions in one place so you and others can read, discuss, and challenge them.

A PRD is a **communication and decision document**. It helps you:
- **Communicate** what you intend to build and why
- **Align** expectations with collaborators, stakeholders, or an AI assistant
- **Decide** what matters now, what can wait, and what you will not do
- **Create a checkpoint** you can review before implementation begins

A PRD is **not**:
- a guarantee that the product will succeed
- a promise that every detail is final
- a step-by-step implementation plan, task list, or schedule
- proof that your assumptions are validated facts

Treat the PRD as a living summary of current decisions. When you learn something new, you update the document.

---

## 2. A compact One-Page PRD template

Use short, specific statements. The goal is clarity, not length. If you cannot fit everything, that is a signal to tighten scope.

| Section | Purpose | What to include |
|---|---|---|
| **Problem / context** | Why this matters now | The situation, pain point, or opportunity in plain language |
| **Target user** | Who this is for | A specific user or role (not "everyone") |
| **Goal** | What outcome you want | The change or value this version should deliver |
| **Must-haves** | The core of this version | Capabilities required for the version to be useful |
| **Nice-to-haves** | Valuable but not essential now | Items that can wait without breaking the core goal |
| **Explicit out of scope** | What you will not do now | Clear exclusions to prevent scope creep |
| **Constraints / assumptions** | Limits and current beliefs | Time, tools, skills, platform limits; assumptions stated as assumptions |
| **Risks** | What could go wrong | Uncertainties, dependencies, or failure points |
| **Measurable success criteria** | How you will judge this version | Observable signals, counts, or checks you can evaluate |

### Tips for writing each section
- **Problem / context:** describe the situation, not the solution. "People forget to review weekly goals" is clearer than "build an app."
- **Target user:** be specific enough to guide decisions (for example, "a solo student tracking weekly study goals").
- **Goal:** focus on an outcome, not a feature list.
- **Must-haves:** include only what is necessary for the goal.
- **Nice-to-haves:** good ideas that are intentionally deferred.
- **Out of scope:** name tempting extras explicitly. Exclusions are decisions, not failures.
- **Constraints / assumptions:** separate hard limits (constraints) from beliefs you have not confirmed (assumptions).
- **Risks:** state what could reduce usefulness, clarity, or feasibility.
- **Success criteria:** make them measurable or observable (for example, "a user can complete X in under Y minutes in a test run" or "all must-have items are demonstrated in a checklist review").

---

## 3. Prioritizing must-haves vs nice-to-haves

Prioritization is deciding what must be true for this version to solve the core problem for the target user.

### Must-haves
A **must-have** is required for the stated goal. If you remove it, the version no longer delivers its core value. Ask:
- Does the target user need this to solve the stated problem?
- Would the goal be unmet without it?
- Is this part of the smallest useful version?

### Nice-to-haves
A **nice-to-have** improves the experience but is not essential right now. Ask:
- Would the core goal still be met without it?
- Is this polish, convenience, or an extra use case?
- Can it wait until after the core works and is reviewed?

### Why explicit exclusions prevent scope creep
**Scope creep** is the gradual expansion of work beyond what was agreed. It often starts with "just one more thing." **Explicit out-of-scope** items prevent this by making boundaries visible. When a new idea appears, you can compare it to the PRD:
- Is it required for the goal? If yes, reconsider priorities deliberately.
- If no, park it as a future idea instead of silently adding it.

Clear exclusions protect focus, time, and decision quality. They also help an AI assistant stay on track, because "do not build this now" is as important as "build this."

---

## 4. What can users change?
<!-- section: user-settings -->

A **setting** is something the user can change about how the product works for them. Settings are product decisions, so they belong in the PRD. If you leave them out, the AI will guess: it may add twenty switches nobody asked for, or forget the one your user needs.

### Start from a user need, not from a list of ideas

For each possible setting, finish this sentence: "**Some users need ___, and others need ___.**" If you cannot fill in both blanks with real people from your target group, it is not a setting. Pick one good behavior and build only that.

| Idea | Do users really differ? | Decision |
|---|---|---|
| First day of the week | Yes: some plan from Monday, others from Sunday | Setting |
| Text size | Yes: some users cannot read small text | Setting |
| Color of the Save button | No: nobody's task gets easier | Not a setting |
| "Turn on faster saving" | No: everyone wants it | Not a setting, just make it fast |

### Give every setting a good default

A **default** is the value a setting has before anyone touches it. Most people never open Settings, so the default is what most of your users get. Choose the value that suits most of your target users and that is safe if they never change it. For example, a profile starts private, and reminders start off until the user asks for them.

### Settings people expect

Users look for these without being told, so plan them when they fit your product:

- **Theme:** light, dark, or the same as the device. The device's choice is the usual default.
- **Account:** change the name, email or password.
- **Sign out:** easy to find on every device, especially a shared one.

An app without accounts needs no account settings and no sign out. Write that in the PRD too, so nobody adds them by habit.

### Settings you must offer

If your app stores personal data, plan these two from the first version:

- **Export my data:** the user can take a copy of what they put in.
- **Delete my data:** the user can remove their data, or their whole account, after a clear warning.

Many privacy laws give people these rights, and they are fair even where no law asks for them. The exact duties depend on the country, and you will look at them later in the course.

> **Example:** for the Weekly Study Planner, the PRD could say: "Users can change: first day of the week (default: Monday) and theme (default: same as the device). Users can always export and delete their plans. No account settings, because this version has no accounts."

---

## 5. Facts, assumptions, and open questions

A strong PRD is honest about what is known and unknown. Mixing guesses into facts creates false confidence.

| Label | Meaning | Example |
|---|---|---|
| **Fact** | Something you know from the stated context or an explicit source | "Day 1 identified the target user as a solo student planning weekly study tasks." |
| **Assumption** | Something you currently believe but have not validated | "Assumption: students prefer a single-page checklist over multiple screens." |
| **Open question** | Something you still need to learn or decide | "Open question: Which reminder format is most useful for this user?" |

### How to use labels in a PRD
- Mark assumptions and open questions inline (for example, prefix with `Assumption:` or `Open question:`).
- Do **not** present invented user research, survey results, interviews, market data, or usage metrics as fact. If you have no evidence, label it as an assumption or question.
- Keep facts tied to what you actually know (your own stated idea, constraints, or provided context).
- Revisit labels over time: a validated assumption can become a fact, and an open question can become a decision.

This discipline makes the PRD a reliable decision document instead of a persuasive story.

---

## 6. Worked example: from Day 1 idea-to-spec to a One-Page PRD

**Scenario (safe example):** In Day 1, a learner drafted an idea-to-spec for a simple **Weekly Study Planner** to help a solo student choose three study priorities for the week and review progress at the end of the week. No user interviews or research data were collected.

### One-Page PRD (example)

**Problem / context**
- **Fact:** The Day 1 spec states that a solo student can lose track of weekly study priorities when tasks are scattered across notes.
- **Fact:** The learner wants a small, clear way to decide and review weekly priorities.

**Target user**
- **Fact:** A solo student who plans their own weekly study tasks.

**Goal**
- Help the target user choose up to three weekly study priorities and record a simple end-of-week review in one place.

**Must-haves**
1. A way to write the week label (for example, "Week of May 4").
2. A way to list up to three study priorities for that week.
3. A way to mark each priority as not started, in progress, or done.
4. A short end-of-week reflection note (plain text).
5. A clear view of the week's priorities and statuses on one page.

**Nice-to-haves**
- Color labels for priorities.
- A history view of previous weeks.
- Suggested priority templates.

**Explicit out of scope (this version)**
- Multi-user accounts, sharing, or collaboration.
- Calendar sync, reminders, notifications, or email.
- Automatic progress tracking from other apps.
- Grades, analytics dashboards, or AI-generated study plans.

**Constraints / assumptions**
- **Constraint (fact):** This is a planning exercise for a one-page PRD; no code will be written in this lesson.
- **Constraint (fact):** The PRD must be understandable without private data or external services.
- **Assumption:** Three priorities are enough for a weekly focus without overwhelming the user.
- **Assumption:** A simple status (not started/in progress/done) is sufficient for end-of-week review.

**Risks**
- The weekly review may be too vague to show progress.
- "Three priorities" may be too few for some weeks (**open question**).
- The user may want reminders, which are out of scope for this version.

**Measurable success criteria**
1. In a paper or document walkthrough, the target user can identify the weekly goal area and list three priorities in under 5 minutes.
2. In the same walkthrough, the user can mark each priority's status and write one reflection sentence in under 3 minutes.
3. A reviewer can confirm that all must-have items are present and every out-of-scope item is clearly excluded.

**Open questions**
- **Open question:** Should priorities be editable after the week starts, or locked to reduce changes?
- **Open question:** Is a three-status scale clear enough, or is a simple done/not-done check better for this user?

### Why this example works
- It builds directly on Day 1 elements (problem, audience, core feature/scope, constraints, success criteria).
- It states **facts** from the scenario, labels **assumptions**, and lists **open questions**.
- It avoids invented user research (no claims like "80% of students said..." because no data was collected).
- It separates must-haves, nice-to-haves, and explicit out-of-scope items to control scope creep.
- Success criteria are observable and measurable without building software.

---

## 7. Common PRD mistakes (and better choices)

| Mistake | Why it causes trouble | Better choice |
|---|---|---|
| Vague target user ("everyone") | Decisions become unfocused | Name a specific user and context |
| Must-have list includes everything | No real prioritization | Keep only what the core goal requires |
| No out-of-scope section | Scope creep happens quietly | Write explicit exclusions |
| Assumptions written as facts | Creates false confidence | Label assumptions and open questions |
| Success criteria like "users like it" | Hard to evaluate | Use observable, measurable criteria |
| PRD reads like a build plan | Confuses decisions with implementation | Keep it focused on what/why/for whom/boundaries |

---

## Key terms (add to your notes)

| Term | Meaning |
|---|---|
| **PRD (Product Requirements Document)** | A document that communicates product decisions: what to build, for whom, why, and within what boundaries |
| **One-Page PRD** | A compact PRD that fits the most important decisions on a single page for clarity and focus |
| **Communication and decision document** | A document used to align people and make choices; not a guarantee or implementation plan |
| **Target user** | The specific person or role the version is designed to serve |
| **Goal** | The outcome the version should achieve for the target user |
| **Must-have** | A capability required for the version to meet its core goal |
| **Nice-to-have** | A valuable improvement that is not essential for this version |
| **Out of scope** | Work or features explicitly excluded from this version |
| **Scope creep** | Gradual expansion of work beyond the agreed boundaries |
| **Constraint** | A real limit such as time, tools, skills, platform, or policy |
| **Assumption** | A belief treated as plausible but not yet validated; should be labeled |
| **Fact** | Information known from stated context or explicit evidence |
| **Open question** | Something unknown or undecided that needs clarification later |
| **Risk** | A potential issue that could affect usefulness, feasibility, or outcomes |
| **Success criteria** | Measurable or observable conditions used to judge whether the version met its goal |

---

## Practice / Exercise (~40 min): turn your Day 1 idea-to-spec into a One-Page PRD

**Goal:** Produce a One-Page PRD for your own idea using your Day 1 thinking (problem, audience, core feature, scope, constraints, and success criteria). This is a **writing and decision-making exercise** -- no code, no private data, and no external services.

### Safety and integrity rules
- Use **safe example context only**. Do not include real credentials, personal data, or confidential information.
- Do **not** claim user research, interviews, surveys, analytics, or market facts unless they were actually provided to you. If not provided, label them as **assumptions** or **open questions**.
- Do **not** treat the PRD as an implementation plan; focus on decisions and boundaries.

### Step 1: Gather your Day 1 inputs (5 min)
Write down (from memory or your Day 1 notes):
1. Problem
2. Audience / target user
3. Core feature idea
4. Scope notes
5. Constraints
6. Any early success criteria

**Completion check:** You have all six inputs listed, even if some are rough.

### Step 2: Draft the core PRD sections (10 min)
Using the template below, fill in:
- Problem / context
- Target user
- Goal
- Must-haves (aim for 3-5 items)
- Nice-to-haves (aim for 2-4 items)
- Explicit out of scope (aim for at least 3 exclusions)

**Completion check:** Each section has specific content; must-haves support the goal; out-of-scope items name things you will not do now.

### Step 3: Add constraints, assumptions, risks, and success criteria (10 min)
Fill in:
- Constraints / assumptions (label assumptions clearly with `Assumption:`)
- Risks (at least 2)
- Measurable success criteria (at least 2; make them observable)

**Completion check:** At least one assumption is labeled, at least two risks are listed, and at least two success criteria are measurable/observable.

### Step 4: Label facts, assumptions, and open questions (5 min)
Review your PRD and:
- Mark at least 2 items as `Fact:` where you are stating known context
- Mark at least 2 items as `Assumption:` where you have not validated
- Add at least 1 `Open question:` that would improve the PRD if answered

**Completion check:** Facts, assumptions, and open questions are explicitly labeled and not mixed together.

### Step 5: Scope-creep check (5 min)
Read your must-haves and nice-to-haves and ask: "If I could only deliver the must-haves, would the goal still be met?" Move anything non-essential to nice-to-haves or out of scope.

**Completion check:** You can explain why each must-have is necessary and why each out-of-scope item is excluded for now.

### Step 6: Decide what users can change (5 min)
Fill in the **Users can change** line of the template:
- List 1-3 settings that come from a real difference between your users, each with its default
- Write which expected settings fit (theme, account, sign out), and which do not and why
- If you store personal data, write how users export it and how they delete it

**Completion check:** Every setting has a user need and a default, and export and delete are planned or marked as not needed because nothing personal is stored.

### One-Page PRD template (copy into your notes)

```text
One-Page PRD

Problem / context:
- Fact:
-

Target user:
-

Goal:
-

Must-haves:
1.
2.
3.

Nice-to-haves:
-
-

Users can change (setting, who needs it, default):
-
- Export my data / delete my data:

Explicit out of scope (this version):
-
-
-

Constraints / assumptions:
- Constraint:
- Assumption:

Risks:
-
-

Measurable success criteria:
1.
2.

Open questions:
- Open question:
```

### Use the One-page PRD Builder

1. Open **One-page PRD Builder** with the button at the top of this lesson, or from the Spec Pack, and work through three rounds of draft PRDs.
2. Find what is wrong with each weak line, decide what the first version needs, and handle the late request without growing the scope.

### Final checklist (observable completion criteria)
- [ ] I produced a One-Page PRD based on my Day 1 idea-to-spec inputs
- [ ] The PRD states a specific **target user**
- [ ] The PRD lists **must-haves** and **nice-to-haves** as separate sections
- [ ] The PRD includes **explicit out-of-scope** boundaries (at least 3)
- [ ] The PRD includes at least **one measurable/observable success criterion** (and I included at least 2)
- [ ] The PRD labels **facts, assumptions, and open questions** (not presented as validated research)
- [ ] The PRD says **what users can change**, with a default for each setting, and how they export and delete their data
- [ ] I did **not** write code, use private data, or rely on external services

---

## Quiz (answers at the bottom)

1. What is a One-Page PRD, and why is it described as a communication and decision document rather than a guarantee or implementation plan?
2. Name three sections that should appear in a compact One-Page PRD and explain the purpose of each.
3. What is the difference between a **must-have** and a **nice-to-have**?
4. How do explicit out-of-scope items help prevent scope creep?
5. Why is it important to label **assumptions** and **open questions** instead of presenting them as facts?
6. Give one example of a measurable or observable success criterion for a small product idea.
7. You have no interview or survey data for your idea. How should you describe a belief about user behavior in the PRD?
8. A teammate wants a setting for the color of the Save button. How do you decide whether it belongs in the product?
9. Your app stores users' names and plans. Which two things must users be able to do with their data, and why does the default of every other setting matter so much?

<details>
<summary>Answers</summary>

1. A One-Page PRD is a compact document that captures key product decisions (problem, user, goal, priorities, boundaries, risks, and success criteria). It is a communication and decision document because it aligns understanding and records choices; it is not a guarantee of outcomes or a detailed implementation plan.
2. Examples: **Problem/context** explains why the work matters; **Target user** identifies who it is for; **Must-haves** define what is essential for this version; **Out of scope** states exclusions; **Success criteria** define how to judge outcomes. (Any three valid sections with correct purposes are acceptable.)
3. A **must-have** is required for the version to meet its core goal for the target user. A **nice-to-have** is valuable but not essential now and can be deferred without breaking the core goal.
4. Explicit out-of-scope items make boundaries visible. When new ideas appear, the team can compare them to the agreed exclusions and avoid silently adding work, which reduces gradual scope expansion.
5. Labeling keeps uncertainty honest and prevents false confidence. It helps readers distinguish known information from beliefs or unknowns, leading to better decisions and clearer follow-up questions.
6. Examples: "In a walkthrough, a user can complete the core task in under 5 minutes," or "A reviewer can confirm all must-have items are present using a checklist." (Any observable/measurable criterion is acceptable.)
7. Label it as an **assumption** (or an **open question** if it needs to be investigated). Do not present it as validated fact or invented research.
8. Ask whether users really differ: "Some users need ___, and others need ___." Nobody's task gets easier with another button color, so it is not a setting. Pick one good color and leave the choice out.
9. They must be able to **export** their data and **delete** it. Defaults matter because most people never open Settings, so the default is what they get; it should suit most users and be safe if nobody changes it.

</details>

---

## Your notes / PRD template

```text
Today I learned:
-

One-page PRD I drafted:

Problem / context:
- Fact:
-

Target user:
-

Goal:
-

Must-haves:
1.
2.
3.

Nice-to-haves:
-
-

Users can change (setting, who needs it, default):
-
- Export my data / delete my data:

Explicit out of scope (this version):
-
-
-

Constraints / assumptions:
- Constraint:
- Assumption:

Risks:
-
-

Measurable success criteria:
1.
2.

Facts / assumptions / open questions check:
- Facts I stated:
- Assumptions I labeled:
- Open questions I still have:

One thing I cut or deferred to prevent scope creep:
-

Something I'm still unsure about:
-
```

**Tomorrow:** User stories and flows -- turning your PRD into "As a user..." stories and mapping the path through the screens.
