# Week 6 · Day 4: Multiple AIs, Taking the Wheel, and Time-Boxing Stuck Loops

**Study time:** ~1.5 hrs  |  **Reading:** ~45 min  |  **Practice:** ~35 min  |  **Quiz + notes:** ~10 min

## What you'll learn today
- How to use **multiple AIs or modes** for different jobs (for example, planning vs implementation, or asking for a second opinion) without treating any answer as final
- Decision cues for **when to take the wheel** and make a small edit by hand instead of prompting again
- How **time-boxing** a stuck loop (the outline's 30-minute example) helps you step back, gather evidence, and change approach
- Why a **second model is not independent proof** and why **human review remains necessary**
- How these choices connect to the established **build loop**: state the goal, give context, get a change, review it, test/check it, and decide the next step

---

## 1. Where this fits in the Week 11 build loop

By now you know the rhythm of building with AI: define a small goal, provide the right context, ask for a focused change, review the result, test or verify it, then decide what to do next. Day 4 is about the **decide what to do next** moment when progress is unclear.

Sometimes the best next move is to ask a different model or switch modes. Sometimes the best move is to stop prompting and make a tiny edit yourself. Sometimes the best move is to stop the loop entirely for a short period, step back, and choose a different approach. These are trade-offs, not rigid rules. The goal is to keep momentum while protecting understanding, safety, and quality.

> **Safety and scope:** this lesson uses a fictional beginner project and paper/planning exercises only. You do **not** need AI services, accounts, network access, dependencies, installs, or code execution. Do not paste secrets, private source, API keys, passwords, tokens, or personal data into any tool.

---

## 2. Fictional scenario: the "Book Nook" reading tracker

Imagine you are building **Book Nook**, a simple beginner project: a local reading tracker where you can add a book title, mark it as "reading" or "finished," and see a short list on one page. You are working in small steps inside the build loop.

You asked an AI helper to add a "finished" badge next to completed books. The change mostly works, but the badge appears on every book, including ones still being read. You tried one follow-up prompt, then another, and now you are unsure whether to keep prompting, ask elsewhere, or fix it yourself.

This is a common moment in vibe coding: the task is small, but the loop can become expensive in time and attention. The rest of this lesson uses Book Nook to practice decision cues.

---

## 3. Using multiple AIs or modes: planning, implementation, and second opinions

Different tools and modes can be useful for different kinds of work. "Mode" here means the kind of help you ask for (planning, drafting, explaining, refactoring, reviewing) whether you use one product with different settings or different assistants.

### 3.1 Planning vs implementation

| Mode or use | Good for | Watch out for |
|---|---|---|
| **Planning / design** | Clarifying the goal, listing steps, identifying edge cases, proposing file-level changes, writing acceptance criteria | Plans can sound complete while hiding assumptions, missing constraints, or inventing details |
| **Implementation** | Producing a concrete draft: text, pseudocode, a small code change, or a checklist turned into artifacts | Drafts may optimize for "looks done" rather than correctness, fit, or your project's conventions |
| **Review / explanation** | Asking "what could be wrong?", "what assumptions are here?", or "explain this diff/logic" | A reviewer (human or AI) can miss issues; agreement does not guarantee correctness |

A practical pattern is to separate thinking from typing: use a planning pass to define what "done" means, then an implementation pass to make the smallest change that satisfies it, then a review pass against your own criteria.

### 3.2 Asking for a second opinion

A second AI or mode can help when you want:
- a different explanation of the same confusing behavior
- alternative approaches to compare ("show two ways to track finished status")
- a critique of a plan or a proposed change
- help spotting missing test cases or unclear requirements

A second opinion is most useful when you give it the same evidence: the goal, the current behavior, the expected behavior, relevant context, and what you already tried. Without shared evidence, you may get two confident but incompatible guesses.

### 3.3 Trade-offs (not rigid rules)

Using more than one AI or mode can improve perspective, but it has costs:
- **More context switching:** you spend time restating the problem and comparing answers.
- **Conflicting advice:** different outputs can increase uncertainty if you do not have a clear success criterion.
- **False confidence:** two answers that agree can still be wrong in the same way.
- **Privacy/scope risk:** sharing context with more tools increases the chance of exposing something sensitive.

**Decision cues:** consider a second model or mode when the problem is ambiguous, you need a plan before editing, you want a critique, or you are stuck interpreting an explanation. Consider staying with one focused thread when the task is tiny, the success criterion is clear, and you already have enough evidence to verify the next step.

### 3.4 A second model is not independent proof

Two models can be trained on similar data, prompted in similar ways, or anchored by the same mistaken assumption in your prompt. Agreement may mean "plausible," not "verified."

**Human review remains necessary.** You are responsible for checking whether the suggestion matches the goal, fits the project, respects constraints, and actually works by evidence you can observe (reading the change, tracing logic, running a safe check, or comparing against acceptance criteria). Treat AI output as input to your judgment.

---

## 4. When to take the wheel: making a small edit by hand

Prompting is powerful, but it is not always the fastest or clearest path. **Taking the wheel** means you make a small, intentional change yourself because you understand the fix well enough to apply it safely.

### 4.1 Good cues to edit by hand

Consider a small manual edit when:
- the fix is **localized and obvious** (a typo, wrong label, off-by-one in a condition you understand, incorrect variable name you can trace)
- you can describe the change in one sentence ("show the badge only when `status` is `finished`")
- another prompt would require restating lots of context for a tiny adjustment
- the AI keeps rewriting nearby code you did not ask to change
- you need to learn or confirm how the code behaves by touching it directly

In Book Nook, if you can see that the badge condition checks whether a book exists instead of whether `status === "finished"`, a careful one-line edit may be faster and safer than another generation round.

### 4.2 Cues to keep collaborating with AI (carefully)

A manual edit may not be the best next move when:
- you do not understand what the code does yet
- the change could affect multiple files or behaviors you cannot verify
- you are guessing
- the "small" fix is really a symptom of a missing requirement or unclear design

In those cases, step back to planning, ask for an explanation, or gather evidence first. Taking the wheel is about informed control, not random trial and error.

### 4.3 Trade-off: speed, learning, and risk

Manual edits can build understanding and reduce churn, but they can also introduce mistakes if you skip review. AI-assisted edits can produce drafts quickly, but they can hide reasoning and create larger diffs than necessary. The decision is situational: choose the move that gives you the clearest path to a verified result.

---

## 5. Time-boxing a stuck loop (30-minute example)

A **stuck loop** is when repeated attempts stop producing useful progress: prompts get longer, answers repeat, fixes create new problems, or you can no longer explain what changed.

### 5.1 Why time-box

**Time-boxing** means deciding in advance how long you will spend on one approach before pausing to reassess. The course outline gives a **30-minute** example: not because 30 is magic, but because a fixed limit prevents an unbounded "just one more prompt" spiral.

A time-box protects attention, reduces frustration, and forces a decision point. It is a trade-off: a shorter box may interrupt deep focus; a longer box may waste time. Pick a limit that fits the task size and your energy, then honor the pause.

### 5.2 What to do during the box

While the clock is running, work deliberately inside the build loop:
- keep the goal visible ("badge shows only for finished books")
- make one change or ask one focused question at a time
- record what you tried and what you observed
- compare actual behavior to expected behavior

### 5.3 What to do when the box ends

When time is up, stop generating new attempts for a moment and **step back**:

1. **State the evidence:** What is happening now? What did you expect? What changed since the last known-good state?
2. **Name the uncertainty:** Is the problem in requirements, logic, data/state, wording, or verification?
3. **Choose a new approach:** switch to planning mode, ask for a second opinion with full context, take the wheel on a tiny verified edit, simplify the task, revert to the last good checkpoint, or ask a human for help.
4. **Set the next small goal:** one observable outcome for the next loop.

In Book Nook, after 30 minutes you might realize you never defined whether "finished" is stored as text, a boolean, or a checkbox state. The new approach could be a 5-minute planning note to define the status field before any more UI prompts.

### 5.4 Decision cues

Time-boxing is especially helpful when you notice: repeated similar failures, growing confusion, larger unreviewed diffs, or pressure to "just trust it." Stepping back is not quitting; it is choosing a better next experiment.

---

## 6. Connecting back to the build loop

These skills strengthen the same loop you have been practicing:

- **State the goal:** one clear outcome and acceptance criterion.
- **Choose the mode:** planning, implementation, review, or manual edit.
- **Limit the blast radius:** one small change, one question, one time-box.
- **Review and verify:** evidence over vibes; human judgment over agreement.
- **Checkpoint:** keep notes/commits/checklists so you can return to a known-good state.

The mature habit is not "always use two AIs" or "always stop at 30 minutes." The habit is to notice signals, weigh trade-offs, and pick the next action deliberately.

---

## Key terms

| Term | Meaning |
|---|---|
| **Planning mode** | Using an AI or workflow step to clarify goals, steps, risks, or acceptance criteria before making changes |
| **Implementation mode** | Using an AI or workflow step to produce a concrete draft or change toward a defined goal |
| **Second opinion** | Asking another AI, mode, or person to review, explain, or propose alternatives using shared evidence |
| **Independent proof** | Evidence that would verify a claim on its own; agreement between models is not independent proof |
| **Taking the wheel** | Making a small, understood edit yourself instead of generating another AI response |
| **Time-boxing** | Setting a fixed amount of time for an attempt before pausing to reassess and change approach |
| **Stuck loop** | Repeated attempts that no longer produce useful progress toward the goal |
| **Build loop** | The iterative cycle of goal, context, change, review, verify, and next decision |
| **Acceptance criterion** | An observable condition that tells you whether a change meets the goal |

---

## Practice / Exercise (≈35 min): "Unstick the Book Nook" decision lab

**Goal:** practice choosing between a second opinion, a small manual edit, and a time-box reset using the fictional Book Nook scenario. This is a paper/planning exercise: no AI services, accounts, network, dependencies, installs, or code execution required.

### Scenario

Book Nook should show a **"Finished"** badge only next to books whose status is `finished`. Current behavior: **every book shows the badge**. You have already tried two prompt-based fixes. The latest suggestion says, "Add a badge element to each book card," but does not mention the status condition. You have 30 minutes left in your study session.

### Step 1: Define the observable goal (5 min)
Write:
1. the **expected behavior** in one sentence
2. the **actual behavior** in one sentence
3. one **acceptance criterion** you could observe (for example, "A book marked `reading` shows no badge; a book marked `finished` shows one badge")

**Completion check:** you have written expected behavior, actual behavior, and one observable acceptance criterion.

### Step 2: Choose a mode for the next move (8 min)
Pick one next move for this moment and justify it in 2-4 sentences using decision cues from the lesson:
- **Option A: Planning/second opinion** — ask for a critique or alternative plan (on paper, write the exact question and the evidence you would include)
- **Option B: Take the wheel** — make a small manual edit (describe the specific condition or text you would change and why it is small/safe enough)
- **Option C: Time-box reset** — stop at the 30-minute mark and change approach (write what evidence you would record and what the next small goal would be)

There is no single correct answer. Your justification must mention at least one trade-off.

**Completion check:** you selected one option, wrote 2-4 sentences, and named at least one trade-off.

### Step 3: Draft a decision note (10 min)
Complete this template for the option you chose:

```text
Current goal:
Evidence I have:
What I tried (max 3 bullets):
Why I am choosing this next move:
What human review/check will confirm it worked:
Privacy/scope check (what I will NOT share/use):
Next time-box or next small step:
```

If you chose Option A, your "human review/check" must explain how you would verify the advice (not just accept agreement). If you chose Option B, it must name the specific observable check. If you chose Option C, it must state the new approach after stepping back.

**Completion check:** every field in the template is filled with scenario-specific content.

### Step 4: Stress-test your decision (7 min)
Answer briefly:
1. What could go wrong with the option you chose?
2. What signal would tell you to switch to a different option?
3. In one sentence, explain why a second AI agreeing with your plan would **not** count as independent proof for Book Nook.

**Completion check:** all three questions are answered with concrete reasoning.

### Step 5: Self-check (5 min)
Confirm:
- [ ] My plan uses evidence (expected vs actual behavior), not just frustration
- [ ] My next step is small and observable
- [ ] I included a human review/verification step
- [ ] I did not assume access to AI services, accounts, network, dependencies, or execution
- [ ] I did not include or request secrets, private source, credentials, or personal data

---

## Quiz (answers at the bottom)

1. Give one good reason to use a planning mode before an implementation mode, and one trade-off of splitting work across modes.
2. Why is a second AI model's agreement not the same as independent proof?
3. Name two decision cues that suggest you should take the wheel and make a small edit by hand.
4. What is a time-box in a stuck loop, and what is the purpose of the 30-minute example from the outline?
5. After a time-box ends, what are two useful things to do before starting another attempt?
6. In the Book Nook scenario, what must remain necessary even if two assistants suggest the same fix?

<details>
<summary>Answers</summary>

1. **Reason:** planning can clarify goals, steps, and acceptance criteria before changes are made. **Trade-off (any one):** extra time/context switching, conflicting advice, more opportunities to overshare context, or possible false confidence.
2. Models may share similar training/patterns or be influenced by the same prompt assumptions, so agreement can reflect plausibility rather than verification. You still need evidence and human review.
3. Any two: the fix is localized/obvious, you can state it in one sentence, repeated prompting is rewriting unrelated code, you already understand the behavior, or another prompt would cost more context than the edit. (Other reasonable cues from the lesson are acceptable.)
4. A time-box is a fixed period for one approach before pausing to reassess. The 30-minute example illustrates choosing a limit to avoid an unbounded stuck loop and to force a step-back/change-of-approach decision (the number is an example, not a rigid rule).
5. Any two: state the evidence (expected vs actual, what changed), name the uncertainty, choose a new approach (plan, second opinion with evidence, small manual edit, simplify/revert, or ask for help), and set the next small observable goal.
6. **Human review and verification** remain necessary (check the change against the goal/acceptance criteria and observable behavior). Agreement alone is not proof.
</details>

---

## Notes / decision template

Use this template when you feel stuck or need to choose your next move:

```text
Build-loop checkpoint
- Goal (one outcome):
- Expected behavior:
- Actual behavior / evidence:
- Current mode (planning / implementation / review / manual edit):
- Time-box (start/end or duration):

Options considered
- [ ] Ask a different AI/mode or get a second opinion (evidence to include):
- [ ] Take the wheel with a small manual edit (exact small change):
- [ ] Step back and change approach (new plan):

Decision and trade-off
- Chosen next move:
- Why this now:
- Trade-off/risk accepted:

Verification and safety
- Human review/check I will perform:
- Acceptance criterion for "done":
- Privacy/scope: no secrets, private source, credentials, or personal data shared

If still stuck after the time-box
- What I learned:
- What I will try differently next:
```

---

## Privacy, scope, and safety

- **No sensitive data:** do not paste API keys, passwords, tokens, private repositories, customer data, or personal information into prompts, notes, screenshots, or shared examples.
- **Use placeholders:** prefer fictional data and examples like Book Nook, `book-001`, or "sample title."
- **Second opinions increase exposure:** sharing the same context with multiple tools means more places your text could be stored or seen; share the minimum needed.
- **Human responsibility:** review suggestions, understand changes you accept, and verify behavior against evidence. A confident answer or model agreement is not proof.
- **Stay in scope:** this lesson requires no AI services, accounts, network access, dependencies, installs, or code execution.

---

## Tomorrow

**Day 5:** complete the Week 11 build-loop exercise and milestone — bring together small goals, review, checkpoints, and safe recovery habits into one finished practice run. You will focus on demonstrating the full loop clearly rather than adding new scope.