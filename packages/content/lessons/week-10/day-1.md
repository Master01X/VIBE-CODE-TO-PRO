# Week 10 · Day 1: Why AI Projects Tangle

**Study time:** ~1.5 hrs  |  **Reading:** ~45 min  |  **Practice:** ~35 min  |  **Quiz + notes:** ~10 min

## What you'll learn today

- Why a longer project can become harder for an AI assistant to reason about
- How missing context and undocumented decisions lead to inconsistent changes
- How to recognize early signs of a project tangle
- Why repeated patches are a signal to pause and diagnose rather than ask for another quick fix
- How to separate what the evidence shows from what you guess, and pick a safe first step

---

## 1. What is a project tangle?

A project tangle is a state where small changes become hard to reason about. The AI may duplicate a helper, contradict a prior decision, or fix one symptom while breaking another. The result can be confusing even when every individual change seemed reasonable at the time.

This is not simply “the AI forgot.” A growing project has more files, history, conventions, and user expectations than fit into one conversation. People also forget decisions, and rushed changes create hidden dependencies. The goal is to make the project's current state and rules easier for both the human and the assistant to understand.

---

## 2. Why tangles happen

| Cause | What it can look like |
|---|---|
| **Limited context** | The assistant sees only some relevant files and guesses how the rest works |
| **Long conversations** | Early requirements are lost or contradicted later |
| **Symptoms over causes** | A change hides an error without fixing the reason it occurred |
| **Missing conventions** | Similar features are built in different ways |
| **Unreviewed scope** | Extra files change without a clear reason |
| **Accumulated patches** | Temporary fixes remain after the original issue is resolved |
| **Missing tests or notes** | Nobody can tell whether a behavior is intentional or broken |

These are warning signs, not proof that the project is beyond repair. A pause and a clear inventory can prevent further confusion.

---

## 3. Notice the red flags early

Pause feature work and review the situation when:

- The same bug keeps returning after several fixes.
- Fixing one behavior repeatedly breaks another.
- The assistant proposes a new pattern that conflicts with nearby code.
- Similar logic appears in several places with slightly different behavior.
- A file or module has grown so large that its responsibilities are unclear.
- The assistant changes files outside the task's agreed scope.
- You can no longer explain what a recent workaround is for.
- A long conversation contains conflicting requirements or decisions.

Do not respond to every red flag with a large rewrite. First record the evidence and agree on a small diagnosis step.

---

## 4. A calm first response

When you suspect a tangle:

1. **Pause new changes.** Avoid layering another patch onto a state you do not understand.
2. **Describe what you observe.** Record the expected behavior, actual behavior, and when it started.
3. **Check the scope.** Identify the files, decisions, and tests related to the symptom.
4. **Protect a known-good state.** Use the project's normal version-control process before changing more.
5. **Ask for diagnosis before edits.** Request possible causes and ways to verify them; do not ask for a fix until the evidence is clearer.

The assistant should help organize evidence, not replace your judgment. If it is unsure, ask it to say what information is missing.

---

## 5. Fictional example: repeated reminder bug

StudySprint should send one weekly reminder. Learners report receiving duplicates.

The project history shows:

- A previous change added a second reminder handler.
- A quick fix added a check in the browser, but reminders are sent by the server.
- The test suite has no case for duplicate reminders.
- An older architecture note says there should be one server-side reminder job.

This evidence suggests a useful next step: pause feature edits, map the reminder flow, compare the code with the architecture note, and add a focused test before choosing a repair. It does **not** yet prove which file or line caused the duplicate.

### A diagnosis-first prompt

```text
Do not edit files yet.

Expected: a learner receives one reminder each week.
Actual: some fictional test accounts receive two.
Relevant evidence: the reminder flow has two server handlers, and the architecture
note describes one scheduled job.

List the most likely causes, what evidence supports each, and the smallest safe
check that could distinguish them. State what files or information you still need.
```

The prompt gives a bounded task and asks for evidence. It does not invite a broad rewrite.

---

## Key terms (add to your notes)

| Term | Meaning |
|---|---|
| **Project tangle** | A state where changes and behavior are difficult to understand because context, patterns, or fixes have become inconsistent |
| **Symptom** | The visible behavior or error that indicates something may be wrong |
| **Root cause** | The underlying reason the behavior occurs |
| **Workaround** | A temporary change that may reduce a symptom without addressing its cause |
| **Scope** | The agreed files and behavior a task is allowed to change |
| **Known-good state** | A project state with evidence that important behavior works |
| **Diagnosis** | Gathering and testing evidence to understand a problem before choosing a fix |

---

## Practice / Exercise (≈35 min): Spot the tangle signals

**Goal:** Use fictional project notes to identify signals and propose a safe first step. Do not edit or test a real project for this exercise.

### Step 1: Read the fictional notes (8 min)

```text
StudySprint demo review (fictional)
- The same reminder bug has had three patches this week.
- One patch changes a browser component; another changes a server job.
- A new helper duplicates formatting logic already in a nearby module.
- A recent assistant response changed six files although the task named two.
- No one has written down whether reminders should be per-user or per-team.
```

**Task:** Mark each line as a possible context, consistency, scope, duplication, or missing-decision signal.

**Completion check:** You have at least four signals grouped by type.

### Step 2: Separate facts from guesses (8 min)

Write two columns:

- **Observed:** directly stated in the notes.
- **Possible explanation:** a hypothesis that still needs evidence.

**Completion check:** You do not label a suspected cause as proven.

### Step 3: Write a diagnosis-first request (12 min)

Draft a short prompt that:

- says not to edit files yet,
- describes expected and actual behavior,
- names the observed signals,
- asks for ranked causes and a small way to check each,
- asks what additional context is needed.

**Completion check:** The request has a clear stop condition and does not ask for a broad rewrite.

### Step 4: Pick the first safe action (7 min)

Choose one action: pause feature work, map the reminder flow, review the scope diff, clarify the per-user/per-team decision, or add a focused test. Explain why it is a better first step than another patch.

**Completion check:** Your reason refers to evidence and keeps the change small.

### Final checklist

- [ ] I can explain at least three reasons a project can tangle
- [ ] I can name red flags that mean “pause and diagnose”
- [ ] I can distinguish observed facts from hypotheses
- [ ] I know to ask for diagnosis before edits when the cause is unclear
- [ ] I can keep a first investigation bounded

---

## Quiz (answers at the bottom)

1. Name two reasons a growing project can become harder for an AI to reason about.
2. What is one difference between a symptom and a root cause?
3. The same bug has received several patches. What should you do before asking for another edit?
4. Why is a change outside the agreed task scope a signal to review?
5. What should a diagnosis-first request ask for?
6. Why should a suspected cause be recorded as a hypothesis until checked?
7. Does a project tangle automatically mean the whole app needs a rewrite?

<details>
<summary>Answers</summary>

1. Examples: limited context, long chats, missing conventions, undocumented decisions, duplicate logic, or unreviewed changes.
2. A symptom is visible behavior; a root cause is the underlying reason it occurs.
3. Pause, record expected versus actual behavior, check scope and evidence, and request a bounded diagnosis.
4. It may add unintended behavior or debt; ask why it changed and verify the scope before accepting it.
5. Ranked possible causes, supporting evidence, small checks to distinguish them, and missing information—without editing yet.
6. A hypothesis is not evidence; checking prevents a guess from becoming an unnecessary or harmful change.
7. No. First understand the evidence and choose the smallest safe corrective step.

</details>

---

## Your notes template

```text
One tangle signal I will watch for:
-
An observed fact from today's example:
-
A hypothesis that still needs checking:
-
My first safe action when fixes keep repeating:
-
```

**Tomorrow:** Prevent tangles with a living architecture note, clear project rules, and small modules with consistent responsibilities.
