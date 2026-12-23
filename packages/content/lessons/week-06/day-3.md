# Week 6 · Day 3: Fresh Sessions, Handoff Notes, and Test-First Safety Nets

**Study time:** ~1.6 hrs  |  **Reading:** ~45 min  |  **Practice:** ~40 min  |  **Quiz + notes:** ~10 min

## What you'll learn today
- Why and when to **start a fresh AI coding session** intentionally when context becomes long or confused
- What makes a **session handoff note** useful: completed work, current state, decisions, next steps, and known issues
- How handoff notes preserve **continuity** so you (or a future session) can resume work without guessing
- How **tests** act as a **safety net** that helps catch **regressions** when behavior changes
- How to ask for **tests before implementing a behavior** (test-first planning) so the expected outcome is observable before code is written
- Why AI output and tests are helpful but **not infallible**, and how to review both with evidence
- How to apply these practices to a small, local beginner project with **no AI services, accounts, network access, or dependencies** required

---

## 1. Continuity is a workflow skill, not a memory test

On Days 1 and 2 you practiced Vibe Coding Workflow habits on the fictional Snack Shelf. Today's example is another small fictional project: a **Mini Reading Log** page that runs locally in your browser. Imagine that you and an AI assistant have already clarified goals, planned small changes, and iterated on features such as adding a book title, marking a book as finished, and showing a simple count of finished books.

As work continues across messages and sessions, two problems often appear:

1. **Context becomes long or confused.** A chat history grows, earlier decisions get buried, and the assistant (or you) may start mixing old and new goals.
2. **Changes risk breaking what already worked.** A small edit to "add one more thing" can accidentally change existing behavior.

Professional-feeling workflow habits solve these problems with two practices:

- **Intentional fresh sessions + handoff notes** preserve continuity.
- **Tests as a safety net (including test-first planning)** help catch regressions.

These practices do not make AI output correct, and they do not make tests perfect. They make your process easier to inspect, resume, and verify.

---

## 2. When to start a fresh session intentionally

A **session** is one working conversation or coding period with a particular context. Starting a **fresh session** means beginning a new conversation or clean workspace context instead of continuing to pile messages onto a confusing one.

Starting fresh is not "giving up." It is a deliberate reset that protects clarity.

### Signs context is long or confused

| Sign | What it can look like | Why a fresh session helps |
|---|---|---|
| **Buried decisions** | You scroll up to remember whether you chose one list or two separate lists | A handoff summary makes the decision visible again |
| **Contradictory instructions** | The assistant follows an earlier constraint you no longer want | A fresh prompt can state only the current, correct constraints |
| **Repeated mistakes** | The same misunderstanding appears after several corrections | Resetting removes noisy history and lets you restate the goal clearly |
| **Topic drift** | The conversation now mixes debugging, redesign, and new features | A new session can focus on one small, scoped task |
| **Missing files/state awareness** | The assistant refers to code that no longer exists or forgets what changed | A handoff note restates the real current state |

### How to start fresh well

1. **Pause before resetting.** Capture what is true right now.
2. **Write a handoff note** (see the template below).
3. **Start a new session** with a short, scoped prompt that includes the handoff note or its key parts.
4. **Ask the assistant to restate understanding** of the current state, constraints, and next step before making changes.

> **Beginner rule:** if you spend more time correcting confusion than making progress, consider a fresh session with a clear handoff.

---

## 3. Session handoff notes: your continuity bridge

A **session handoff note** is a short written summary that lets the next person or the next session continue work without guessing. "Next person" might be future-you tomorrow.

A useful handoff note is specific, factual, and scoped. It is not a full transcript.

### What to include

| Section | Purpose | Example questions to answer |
|---|---|---|
| **Completed work** | Record what is already done | What behavior or file change is finished? |
| **Current state** | Describe what is true now | What works? What does the page/app do at this moment? |
| **Decisions** | Capture choices that affect future work | What approach, name, or constraint was chosen and why (briefly)? |
| **Next steps** | Define the immediate, scoped work ahead | What is the next small task? In what order? |
| **Known issues** | Name problems you already know about | What is broken, unclear, risky, or intentionally deferred? |

### Safe session-handoff template

Use this template in a local note, project document, or message. Keep it free of secrets and private data.

```text
# Session Handoff

## Completed work
- [What is finished]

## Current state
- [What is true right now; what works]
- [Relevant files or areas, if any]

## Decisions
- [Decision]: [brief reason or constraint]

## Next steps
1. [Next small, scoped step]
2. [Following step, if helpful]

## Known issues
- [Bug, limitation, risk, or open question]

## Safety/scope notes (optional but recommended)
- Environment: [local only / no network / no accounts / etc.]
- Do not share: secrets, private URLs, tokens, personal data, or unrelated files
```

A good handoff note reduces rework, prevents accidental reversals of earlier decisions, and makes AI assistance more reliable because the prompt starts from current facts.

---

## 4. Tests as a safety net (and why they are not infallible)

A **test** is a check that compares expected behavior with actual behavior. Tests are valuable because they can quickly tell you whether a change preserved behavior you care about.

A **regression** is when something that used to work stops working after a change. Tests help catch regressions early, before you build more work on top of a broken state.

### What tests can do

- confirm that a specific behavior still works after an edit
- make expectations explicit and observable
- give fast feedback on small changes
- support safer refactoring and iteration

### What tests cannot do

- prove the whole program is correct
- replace human judgment about whether the behavior is the *right* behavior
- catch problems they were never written to check
- guarantee that AI-generated test code, expected values, or assumptions are correct

> **Important:** treat AI output and tests as evidence, not authority. If a test passes, ask, "Does it check the behavior I actually care about?" If a test fails, ask, "Is the code wrong, the test wrong, or the expectation unclear?"

### Asking for tests before implementing a behavior

**Test-first planning** means defining the check for a behavior before (or while planning) the implementation. You do not need a testing framework to practice the idea as a beginner. You can write a plain-language test plan with observable completion criteria.

When asking an AI assistant for help, you can say:

```text
Before writing the implementation, propose 2-3 small checks for this behavior.
For each check include: starting state, action, expected result, and how I can observe it locally.
Do not assume network access, accounts, services, or dependencies.
```

This keeps the goal concrete. It also makes it easier to notice when the implementation satisfies the request—or when the request was ambiguous.

---

## 5. Worked example: continuing the Mini Reading Log after a confusing session

### Scenario (fictional, local project)

You are building a local **Mini Reading Log** in a single folder on your computer. Yesterday's chat became long and mixed several ideas. You are no longer sure what is finished.

**Current reality you verify locally:**
- `index.html` shows a title, an input for a book name, an **Add book** button, and a list.
- Adding a book works.
- Clicking a book marks it as finished (strikethrough style), but the finished count is sometimes wrong after adding a second book.
- You and the assistant decided yesterday to keep everything in one simple page (no frameworks, no external libraries), but the chat also contains an old suggestion to split files that you did not adopt.

### Step A: Start a fresh session intentionally

You recognize confusion (buried decisions, mixed suggestions, a lingering bug). Instead of asking, "Can you fix everything?", you write a handoff note and open a fresh session.

### Step B: Write the handoff note

```text
# Session Handoff

## Completed work
- Created a local Mini Reading Log page (index.html).
- User can type a book title and click "Add book" to add it to the list.
- User can click a book item to toggle a finished (strikethrough) state.

## Current state
- Page runs locally in a browser by opening index.html.
- Add-book flow works for the first item.
- Finished count label exists but does not always update correctly.

## Decisions
- Keep the project as one simple local HTML/CSS/JavaScript page (no frameworks, no external libraries, no network calls).
- Use clear, beginner-readable function names.

## Next steps
1. Define observable checks for the finished-count behavior (test-first planning).
2. Fix the finished-count update so it matches the checks.
3. Re-run the checks after the change to confirm no regression in adding books.

## Known issues
- Finished count becomes incorrect after adding a second book and toggling finished state.
- Old chat suggested splitting into multiple files; that is out of scope for now.

## Safety/scope notes
- Local practice only. No AI services, accounts, network, or dependencies.
- Do not include secrets, private URLs, tokens, or personal data in notes or prompts.
```

### Step C: Begin the fresh session with a scoped request

A clear opening message to a new session could be:

```text
I'm continuing a local Mini Reading Log project. Here is the handoff note: [paste note].
Before implementing changes, propose 3 observable checks for the finished-count behavior.
Use the current local setup only (no network, no accounts, no dependencies).
After I confirm the checks, suggest the smallest code change to satisfy them.
```

### Step D: Review AI output and test ideas critically

If the assistant proposes checks, you verify:
- Are the checks observable in your browser without extra tools?
- Do they match the behavior you actually want?
- Do they cover the known issue **and** protect existing behavior (like adding a book)?

If the assistant suggests a code fix, you compare it to the decisions in the handoff note (one simple local page, no frameworks) and you re-run the checks. A passing result is useful evidence; it is not proof that every case is correct.

---

## 6. Privacy and scope safety

When writing handoff notes, asking for tests, or sharing debugging context:

- **Keep practice local.** Use files on your computer and safe example data (for example, book titles like "Example Book").
- **Do not share secrets or private data.** Never include passwords, API keys, tokens, private URLs, cookies, personal data, or customer data in notes, prompts, screenshots, or logs.
- **State scope clearly.** If the work must avoid network access, accounts, services, or dependencies, say so in the handoff and in your request.
- **Share only relevant context.** A handoff note should include what the next session needs, not your entire history or unrelated files.
- **Review before trusting.** AI suggestions, generated tests, and even your own notes can be incomplete or mistaken—verify against the real current state.

---

## Key terms (add to your notes)

| Term | Meaning |
|---|---|
| **Session** | One working conversation or coding period with a particular context |
| **Fresh session** | A new session started intentionally to reset confusing or overloaded context |
| **Context** | The information available during a session (messages, files, decisions, constraints) |
| **Session handoff note** | A written summary that helps the next session or person continue work without guessing |
| **Continuity** | The ability to resume work smoothly with shared understanding of state and decisions |
| **Current state** | What is true right now: what works, what exists, and what is in progress |
| **Known issue** | A bug, limitation, risk, or open question that is already identified |
| **Test** | A check that compares expected behavior with actual behavior |
| **Safety net** | A practice (such as tests) that helps catch problems early when changes are made |
| **Regression** | A case where behavior that used to work stops working after a change |
| **Test-first planning** | Defining checks/expected outcomes before implementing a behavior so success is observable |
| **Observable completion criteria** | Specific, visible conditions that show whether a behavior is complete |

---

## Practice / Exercise (≈35 min): handoff + test-first plan for a local page

**Goal:** Produce a safe session-handoff note and a small test-first planning checklist for a fictional local change. You will do planning and documentation only. **No AI services, accounts, network access, or dependencies are required.**

### Scenario

You are continuing the fictional **Mini Reading Log** (local `index.html` opened in a browser). The requested behavior for the next change is:

> "Show a finished-count label that always matches the number of books marked as finished."

Assume the current state from the worked example: adding books works, toggling finished works, but the finished count can become incorrect after adding a second book.

### Step 1: Identify why to start fresh (5 min)

Write 2–3 bullet points describing signs that a fresh session would help in this scenario (for example, buried decisions or mixed suggestions).

**Completion check:** you named concrete confusion/context problems, not just "it feels messy."

### Step 2: Write a session handoff note (12 min)

Fill in the safe template with scenario-appropriate content. Include:
- **Completed work:** at least 2 items
- **Current state:** what works and what does not
- **Decisions:** at least 1 scope/approach decision (local, no frameworks/dependencies/network)
- **Next steps:** 2–3 scoped steps, with test-first planning before implementation
- **Known issues:** the finished-count problem

```text
# Session Handoff

## Completed work
-

## Current state
-

## Decisions
-

## Next steps
1.
2.
3.

## Known issues
-

## Safety/scope notes
-
```

**Completion check:** someone new could read your note and understand what is done, what is true now, what was decided, what to do next, and what is broken—without seeing the old chat.

### Step 3: Create a test-first planning checklist (12 min)

Before "implementing" anything, define **3 observable checks** for the finished-count behavior. Each check must be doable locally by looking at the page (no tools, services, accounts, network, or dependencies).

Use this format:

```text
Check 1: [name]
- Starting state:
- Action:
- Expected result:
- How to observe locally:

Check 2: [name]
- Starting state:
- Action:
- Expected result:
- How to observe locally:

Check 3: [name]
- Starting state:
- Action:
- Expected result:
- How to observe locally:
```

Your checks should include:
- a case where the count starts at zero or a known value
- the case that exercises the known issue (adding a second book and toggling finished state)
- at least one check that protects existing behavior (a **non-regression** check), such as "adding a book still adds a visible list item"

**Completion check:** each check has an observable expected result (what text/number/visual state you would see) and can be performed in a local browser.

### Step 4: Review for limits and safety (6 min)

Answer briefly in your notes:
1. Name one thing these checks do **not** prove about the whole page.
2. Name one way an AI-generated test or suggestion could be wrong even if it sounds confident.
3. Confirm that your handoff and checks contain **no** secrets, private URLs, tokens, personal data, accounts, network steps, or external dependencies.

### Use Checkpoint history

1. Open **Checkpoint history** from the app's Tools tab and review the most recent saved checkpoint.
2. Compare its title and time with your handoff note so the next person starts from the same known-good state.

### Use the Handoff Notes Generator and the Test Writer

1. Open **Handoff Notes Generator** with the button at the top of this lesson, or from the Spec Pack, and work through three rounds. Put each fact in the right section, and catch the lines that are vague or contradict the evidence.
2. Open **Test Writer** the same way and work through three rounds. Find the weak checks and the missing one, then decide which test results you can trust.

### Final checklist
- [ ] I identified concrete signs that a fresh session is useful
- [ ] I wrote a handoff note with **completed work, current state, decisions, next steps, and known issues**
- [ ] I created **3 observable, local test-first checks** including a known-issue case and a non-regression case
- [ ] I stated scope/safety constraints (local only; no services/accounts/network/dependencies; no sensitive data)
- [ ] I noted that AI output and tests are helpful but not infallible

---

## Quiz (answers at the bottom)

1. Name two signs that an AI coding session has become long or confused enough that starting fresh may help.
2. What five core elements should a useful session handoff note include?
3. How do handoff notes preserve continuity?
4. What is a **regression**, and how can tests act as a safety net?
5. What does it mean to ask for **tests before implementing a behavior**, and why is it useful even without a test framework?
6. Give two reasons tests (including AI-generated tests) are not infallible.
7. Why should handoff notes and test plans avoid secrets, private URLs, tokens, and personal data?

<details>
<summary>Answers</summary>

1. Examples include buried decisions, contradictory instructions, repeated misunderstandings, topic drift, or the assistant referring to outdated/missing state. A fresh session with a clear handoff reduces noisy or conflicting context.
2. **Completed work, current state, decisions, next steps, and known issues.** (A safety/scope note is also helpful but the five core elements are those listed.)
3. They capture what is done, what is true now, what was decided, what remains, and what problems are known, so the next session or person can resume from facts instead of guessing or re-deriving context.
4. A **regression** is when previously working behavior breaks after a change. Tests act as a safety net by checking expected behaviors after edits so regressions are more likely to be noticed early.
5. It means defining observable checks/expected outcomes before writing the implementation. It clarifies what "done" means, guides the smallest useful change, and provides a way to verify behavior—even as a plain-language checklist run locally.
6. Tests may be incomplete, check the wrong thing, encode mistaken expectations, miss edge cases, or pass while other behavior is broken. AI-generated tests can also be based on incorrect assumptions. Human review and evidence still matter.
7. They may be shared in chats, notes, screenshots, or tools and could expose sensitive information. Using local, safe example data protects privacy and keeps practice within scope.

</details>

---

## Your notes template

```text
Today I learned:
-

Signs I should start a fresh session:
-

My session handoff template (5 core elements):
- Completed work:
- Current state:
- Decisions:
- Next steps:
- Known issues:

How tests help catch regressions:
-

Why AI output/tests are not infallible:
-

One test-first check I can write before implementing:
- Starting state:
- Action:
- Expected result:
- How to observe locally:

Privacy/scope reminders:
-
```

**Tomorrow:** Day 4 preview — using multiple AIs or modes thoughtfully, knowing when to take the wheel yourself, and time-boxing work so experiments stay focused and productive.
