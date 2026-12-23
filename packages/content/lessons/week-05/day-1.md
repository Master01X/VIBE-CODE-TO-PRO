# Week 5 · Day 1: Interview the AI

**Study time:** ~1.5 hrs  |  **Reading:** ~40 min  |  **Practice:** ~40 min  |  **Quiz + notes:** ~10 min

## What you'll learn today
- Why having an AI **interview** you can uncover missing context better than asking it to immediately invent a complete product plan
- How to run an **interview loop**: state the goal, answer one focused question at a time, allow "unknown," label facts/assumptions/open questions, and stop when enough information is gathered
- How to use a **prompt template** that keeps the AI from inventing requirements, asking multiple questions at once, or jumping to a solution too early
- How to review a resulting **summary** and correct it so the learner stays in control
- What safety boundaries to keep when sharing product information with an AI interviewer

---

## 1. Flip the usual prompt: let the AI ask first

In Weeks 7 and 8, you practiced turning an idea into a spec, PRD, user stories and flows, MVP, data model, architecture, stack choice, and wireframes. A common beginner move is to say, "Build me a full plan for my app," and hope the AI fills in every gap. That can sound impressive, but it often hides missing decisions behind confident guesses.

When you ask an AI to **interview** you, you reverse the pattern. Instead of producing a complete answer immediately, the AI gathers context first. Your job is to provide the information you know, say when you do not know, and correct anything the summary gets wrong.

This matters because most early product ideas are incomplete. You may know the problem but not the audience, the audience but not the workflow, or the workflow but not the limits. A good interview surfaces those gaps before they turn into shaky requirements.

**Defined before use:** An **interview loop** is a back-and-forth process where the interviewer asks focused questions, the person with the idea answers, and the interviewer uses those answers to decide what to ask next.

## 2. Why interviews uncover missing context

A direct "give me the full plan" prompt rewards speed and completeness. If the AI does not have enough information, it may quietly invent details to make the answer feel finished. An interview slows that down in a useful way.

| Approach | What it tends to produce | Risk | What an interview does differently |
|---|---|---|---|
| "Invent a complete product plan now" | A polished-looking plan with many assumptions | Missing or wrong requirements hidden inside confident text | Exposes gaps by asking for specifics |
| "Ask me questions, then summarize" | A slower start, but a clearer picture of what is known | Requires patience and review | Separates confirmed facts from assumptions and open questions |

An interview is especially helpful when:
- the idea is still fuzzy
- you are not sure who the user is
- you know the goal but not the constraints
- you want a reviewable summary before making product decisions

The AI is not discovering objective truth. It is helping you articulate and organize what you know. You remain responsible for deciding what is accurate.

## 3. The interview loop

Use this loop when you want the AI to clarify an idea before proposing solutions.

1. **State the goal and context.** Tell the AI what you want help clarifying (for example, "help me clarify a product idea for a habit-tracking app for busy students"). Include only information needed for that goal.
2. **Ask one focused question at a time.** A focused question targets one decision or gap, such as "Who is the primary user?" instead of "Who is the user, what features do you want, and how should it be built?"
3. **Answer, or say "unknown."** "Unknown" is a valid answer. It is better than guessing.
4. **Ask relevant follow-ups.** Each new question should build on what was just learned.
5. **Label facts, assumptions, and open questions.** A **fact** is information the user confirmed. An **assumption** is a guess that has not been confirmed. An **open question** is something still unanswered.
6. **Stop when enough information is gathered.** "Enough" depends on the goal: for example, enough to write a rough problem statement, an MVP scope, or a spec-pack draft.

A useful interviewer does not keep asking forever. It should stop and summarize when the goal is met, or clearly state what remains unknown.

**Learner control:** You can correct a question, refuse to answer, narrow the scope, or stop the interview at any time.

## 4. Prompt template: one-question interview, no invention

Use or adapt this template when you want a structured interview. It is a planning aid, not a production prompt system.

```text
You are interviewing me to clarify a product idea.

Goal:
[Describe what I want to clarify, such as "a rough problem statement and MVP scope for a habit tracker."]

Context I can share:
[Share only non-sensitive information needed for this goal.]

Interview rules:
1. Ask exactly one focused question at a time. Do not ask multiple questions in the same turn.
2. Wait for my answer before asking the next question.
3. Do not invent requirements, users, features, constraints, metrics, or facts.
4. Do not propose a solution, design, architecture, or implementation plan prematurely.
5. If I answer "unknown" or "prefer not to answer," accept it and move on or ask a different relevant question.
6. Ask only for information needed to clarify the product problem and scope for the stated goal.
7. After each answer, briefly track what is a confirmed fact, what is an assumption, and what is still an open question.
8. Stop interviewing when you have enough information for the stated goal.

When you stop, summarize in three sections:
- Confirmed facts
- Assumptions (clearly labeled)
- Open questions

Then ask me to review and correct the summary.
```

Why these rules matter:
- **One question at a time** reduces cognitive load and keeps answers specific.
- **No invention** prevents the AI from filling gaps with fiction.
- **No premature solution** keeps the conversation focused on understanding before deciding.
- **A reviewable summary** makes it easy to confirm, correct, or remove items.

## 5. Worked fictional interview and corrected summary

The example below is **fictional** and for learning only. Do not treat it as real user research or evidence about actual customers.

**Learner's goal:** Clarify a simple product idea for a neighborhood plant-watering reminder.

### Interview excerpt

**AI:** What problem are you trying to solve?
**Learner:** People forget to water their houseplants, and the plants suffer.

**AI:** Who is the primary user you have in mind?
**Learner:** Adults who keep a few houseplants at home and feel busy during the week.

**AI:** What outcome would tell you the product is helping?
**Learner:** Unknown. I think fewer dead plants, but I haven't decided how to measure that.

Notice the pattern: one question, one answer, then a useful follow-up. The AI did not ask for a feature list, tech stack, and business model all at once. It also accepted "unknown" instead of inventing a success metric.

### AI summary (first draft)

**Confirmed facts**
- The problem: people forget to water houseplants.
- Primary user: busy adults who keep a few houseplants at home.
- Desired direction: help users remember watering.

**Assumptions**
- Users want reminders on their phones.
- Users have more than five plants.

**Open questions**
- What outcome would show the product is helping?
- How often users need reminders (for example, daily, weekly, or plant-specific)?
- What constraints matter (time, budget, devices, privacy)?

### Learner review and correction

The learner stays in control and corrects the summary:

- "Phone reminders" stays out of the confirmed facts, because the learner never said it. It can remain an assumption or be deleted.
- "Users have more than five plants" is marked wrong; the learner only said "a few houseplants."
- The learner adds a confirmed constraint: "I want this to work without sharing personal location data."

### Corrected summary

**Confirmed facts**
- The problem: people forget to water houseplants.
- Primary user: busy adults who keep a few houseplants at home.
- Desired direction: help users remember watering.
- Constraint: the idea should not require sharing personal location data.

**Assumptions**
- Fewer neglected plants may indicate success, but the exact outcome measure is not decided.

**Open questions**
- What outcome would show the product is helping?
- What reminder timing is needed?
- What device or format is acceptable, given the stated privacy constraint?

This correction step is the point of the exercise: the summary is a draft to inspect, not an answer to accept.

## 6. Safety boundaries for AI interviews

An interview should collect only what is needed to clarify the product problem. More detail is not always better.

- **Do not share secrets or sensitive personal data.** This includes passwords, API keys, private tokens, financial account details, medical details, government ID numbers, home addresses, or private customer data.
- **Share only need-to-know context.** If a detail does not help clarify the user, problem, goal, or constraint, leave it out.
- **Ask for problem-level information, not private life details.** A good interviewer can ask about tasks, frustrations, goals, and constraints without asking for sensitive personal history.
- **Accept "prefer not to answer."** You can decline any question, give a general answer, or stop the interview.
- **Use fictional or placeholder details in practice.** When learning, examples like "a busy student" or "a small neighborhood shop" are safer than real private stories.

If an AI interviewer asks for unnecessary sensitive information, treat that as a prompt-quality problem: redirect it back to the stated goal.

## Key terms (add to your notes)

| Term | Meaning |
|---|---|
| **Interview loop** | A back-and-forth process where an interviewer asks focused questions, receives answers, and decides relevant follow-ups |
| **Focused question** | A question that targets one gap or decision at a time |
| **Fact** | Information the user explicitly confirmed |
| **Assumption** | A guess or inference that has not been confirmed |
| **Open question** | An important point that is still unknown or undecided |
| **Premature solution** | A proposed design, feature set, or implementation before the problem and context are clear enough |
| **Reviewable summary** | A structured recap the user can inspect, correct, and approve or reject |

---

## Practice (≈40 min): run and refine an interview prompt (no AI service required)

You will not call an AI service, create accounts, make network calls, or add dependencies. You can complete this by role-playing the interview on paper (or in a local text file) and/or refining the prompt template.

### Safety rules
- Use a fictional idea or a non-sensitive idea you are comfortable writing down.
- Do not include secrets, passwords, tokens, private URLs, or sensitive personal data.
- If a question feels too personal, answer with "prefer not to answer" or "unknown."

### Step 1: Choose a goal and idea (5 min)
Pick one fictional product idea (examples: a library book reminder, a study-break timer, a shared grocery list for roommates). Write:
- **Goal:** what you want the interview to clarify (problem, user, and constraints; or a rough MVP scope)
- **Context:** 2-3 non-sensitive facts you can share

**Completion check:** you have a clear goal and limited, non-sensitive context.

### Step 2: Prepare your interviewer prompt (5 min)
Copy the prompt template from Section 4 and fill in the goal/context. Keep the rules that require one question at a time, honest uncertainty, no invention, no premature solution, and a reviewable summary.

**Completion check:** your prompt explicitly tells the interviewer how to behave and when to stop.

### Step 3: Run a short role-play interview (15 min)
Role-play at least 4 turns total. You can play both roles on paper:
1. Write the interviewer's first **single** question.
2. Write your answer (or "unknown"/"prefer not to answer").
3. Write one relevant follow-up question based on that answer.
4. Repeat until you have at least two answers.

Include at least one answer that is "unknown" or a limited answer.

**Completion check:** the interview shows one question per turn, at least one useful follow-up, and at least one honest uncertainty.

### Step 4: Draft and correct the summary (10 min)
Write a summary with three sections:
- Confirmed facts
- Assumptions (clearly labeled)
- Open questions

Then review it as the learner and make at least one correction (change, remove, or relabel an item). Mark what changed.

**Completion check:** the final summary is different from the first draft because you corrected it.

### Step 5: Reflect (5 min)
Answer briefly:
- What missing context did the interview uncover?
- Where did you prevent invention by answering "unknown" or correcting the summary?
- Would this summary be ready for a solution proposal yet? Why or why not?

### Use the AI interview and the Client interview

1. Open **AI interview** with the button at the top of this lesson, or from the Spec Pack, and work through three rounds. Judge each interview question, then label every line of the draft summary: fact, assumption, open question or invented.
2. Open **Client interview** the same way and work through three rounds. Pick the follow-up question that gets a clear answer, then decide which requirements really came from the client.

### Final checklist
- [ ] I stated a goal and shared only non-sensitive context
- [ ] My prompt requires one focused question at a time and honest uncertainty
- [ ] My prompt forbids invention and premature solutions and requires a reviewable summary
- [ ] My role-play includes a useful follow-up and at least one "unknown"/limited answer
- [ ] I labeled facts, assumptions, and open questions, then corrected the summary
- [ ] I did **not** call an AI service, create accounts, make network calls, or add dependencies

---

## Quiz (answers at the bottom)

1. Why can asking an AI to interview you produce a better starting point than asking it to immediately invent a complete product plan?
2. What does "one focused question at a time" mean, and why is it useful?
3. In an interview summary, what is the difference between a **fact**, an **assumption**, and an **open question**?
4. Name two things the prompt template should explicitly forbid.
5. The AI summary says, "Users definitely want push notifications," but you never said that. What should you do?
6. Why is "prefer not to answer" an acceptable response during a product interview?

<details>
<summary>Answers</summary>

1. An interview gathers missing context before committing to details, so gaps are surfaced instead of being hidden inside confident guesses. It helps separate what is known from what is assumed.
2. It means the interviewer asks about only one gap or decision per turn. This keeps answers specific, reduces confusion, and makes follow-up questions easier to choose.
3. A **fact** is something the user confirmed, an **assumption** is an unconfirmed guess or inference, and an **open question** is an important point that still needs an answer or decision.
4. Examples: inventing requirements/users/facts, asking multiple questions at once, proposing a solution or implementation prematurely, or skipping the reviewable summary/corrections. (Any two valid forbidden behaviors from the lesson are correct.)
5. Correct the summary. Relabel it as an assumption, mark it as an open question, or remove it if unsupported. Do not treat it as a confirmed fact.
6. An interview should collect only information needed to clarify the product problem. The learner stays in control of what they share, and declining protects privacy and boundaries without stopping progress.

</details>

---

## Notes / interview template

```text
Interview goal:
Non-sensitive context I can share:

Prompt rules I included:
- [ ] Ask one focused question at a time
- [ ] Accept "unknown" / "prefer not to answer"
- [ ] Do not invent requirements or facts
- [ ] Do not propose a solution prematurely
- [ ] Label facts, assumptions, and open questions
- [ ] Stop and provide a reviewable summary

Interview turns:
1. Q:
   A:
2. Q:
   A:
3. Q:
   A:
4. Q:
   A:

Summary draft:
- Confirmed facts:
  -
- Assumptions:
  -
- Open questions:
  -

Corrections I made:
-

Questions I chose not to answer (and why):
-
```

**Tomorrow:** Week 9 Day 2 — Assembling and Reviewing Your Spec Pack: bring your PRD, stories/flow, data model, architecture, wireframes, and notes together into one coherent, reviewable package.
