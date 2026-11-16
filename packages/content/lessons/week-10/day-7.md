# Week 10 · Day 7: Your Anti-Tangle Playbook and Project Handoff

**Study time:** ~1.5 hrs  |  **Reading:** ~40 min  |  **Practice:** ~40 min  |  **Quiz + notes:** ~10 min

## What you'll learn today

- How to turn the week's techniques into a reusable anti-tangle checklist
- What a useful project handoff needs to say
- How to keep an architecture map and decision log current without creating paperwork
- How to define a small, verifiable next task
- How to complete the Week 10 rescue-mission milestone

---

## 1. Keep the checklist short enough to use

A checklist helps when it reminds you to pause at the right moment. It should not become a form that every tiny edit must complete. Use it at the start and end of meaningful tasks, especially when work spans sessions or a bug has received repeated fixes.

### Before a task

- [ ] State one goal and what must not change.
- [ ] Find the relevant project rules and nearby example.
- [ ] Identify the files and module boundaries involved.
- [ ] Write observable acceptance criteria and focused checks.
- [ ] Confirm there is a safe checkpoint for work that could affect important behavior.

### During a task

- [ ] Ask for the smallest coherent change.
- [ ] Keep the assistant within the agreed scope.
- [ ] Pause if the same bug keeps returning or new fixes contradict earlier decisions.
- [ ] Separate observed facts from hypotheses.
- [ ] Ask for diagnosis before more edits when the cause is unclear.

### Before accepting a task

- [ ] Read the complete diff.
- [ ] Explain every changed file and check for unrelated edits.
- [ ] Run the focused checks and record exact results.
- [ ] Confirm important neighboring behavior still works.
- [ ] Update project notes if a real decision or boundary changed.

---

## 2. Make handoffs preserve state, not assumptions

A handoff should let a new session continue without repeating guesses:

```text
Goal and scope:
Current state:
Files changed:
Decisions and reasons:
Expected and actual behavior:
Checks run and exact results:
Open questions and risks:
Next smallest step:
```

Be explicit about what is unfinished. “Tests are good” is not a useful result unless you say which tests ran and what they reported.

---

## 3. Keep project notes alive but lightweight

Update the architecture note when a module responsibility or data flow changes. Record a decision when the team makes a choice that is likely to be revisited. Add technical debt when the project deliberately accepts a compromise that could matter later.

Avoid updating every document for every small edit. Change the notes that help someone make the next decision; remove or correct stale guidance when you find it.

---

## 4. Week 10 milestone: Rescue mission

The Week 10 milestone is a completed rescue mission and a personal **anti-tangle checklist** added to your project rules or notes.

Your milestone packet should include:

1. A short symptom report with expected and actual behavior.
2. The known-good state and relevant changes since then.
3. A reproduction or a clear note that it could not be reproduced.
4. Facts, hypotheses, and evidence kept separate.
5. A repair/revert/investigate decision with its reason.
6. Verification results and the exact checks run.
7. A blameless post-mortem and one prevention improvement.
8. A handoff naming the next smallest task.

If you did not run a real rescue, complete the fictional StudySprint mission from Day 6 and label it as a simulation. Do not invent test results or claim a production fix was verified.

---

## 5. Prepare for Week 11

The next phase moves from building locally to hosting and shipping. Keep your project map, known-good checkpoint, and open-risk notes handy. Deployment decisions should build on the same habits: clear scope, safe configuration, focused checks, and an intentional rollback plan.

---

## Key terms (add to your notes)

| Term | Meaning |
|---|---|
| **Anti-tangle checklist** | A short set of habits for keeping changes understandable and recoverable |
| **Handoff** | A factual summary that lets work continue without losing state or inventing progress |
| **Milestone packet** | The evidence and notes that show a learning milestone is complete |
| **Simulation** | A clearly labeled fictional exercise rather than a claim about a real system |
| **Open risk** | A concern that is not yet resolved or verified |

---

## Practice / Exercise (≈40 min): Assemble your anti-tangle kit

**Goal:** Create a one-page checklist and handoff from the fictional rescue exercise. Keep all details fictional.

### Step 1: Choose your checklist (10 min)

Use the Before, During, and Before Accepting sections above. Keep the items that would help you most; rewrite any vague item so it is observable.

**Completion check:** Your checklist is short, actionable, and includes scope, diff review, verification, and a pause signal.

### Step 2: Complete the milestone packet (15 min)

Using the simulated StudySprint case, write:

- symptom and expected behavior,
- known-good state and changes,
- facts and hypotheses,
- chosen next step,
- verification plan,
- one prevention improvement.

Clearly label any step that remains hypothetical or was not run.

**Completion check:** The packet distinguishes simulation from real test evidence.

### Step 3: Write a handoff (8 min)

Fill in the handoff template in Section 2. Identify one next task small enough to finish and review independently.

**Completion check:** A new learner could resume without assuming unfinished work is complete.

### Step 4: Review your project notes (7 min)

List which note should change after the fictional rescue: architecture map, project rules, decision log, technical-debt list, or none yet. Explain why.

**Completion check:** You update only the documentation that helps the next decision and do not invent a permanent rule from weak evidence.

### Final checklist

- [ ] I have a personal anti-tangle checklist
- [ ] My rescue packet includes evidence and a clear decision
- [ ] I recorded exact checks or marked them not run
- [ ] I wrote a factual handoff and a small next step
- [ ] I labeled fictional work as a simulation
- [ ] My Week 10 milestone is honest about unresolved risks

---

## Quiz (answers at the bottom)

1. When is an anti-tangle checklist most useful?
2. What should a handoff say about tests or checks?
3. Which project notes should be updated after a task?
4. What evidence belongs in a rescue-mission packet?
5. Why label a fictional rescue as a simulation?
6. What should the next task in a handoff look like?
7. Is a completed checklist proof that a project cannot tangle again?

<details>
<summary>Answers</summary>

1. At the start and end of meaningful tasks, especially cross-session work or repeated bug fixes.
2. Which checks actually ran and their exact results; mark anything not run as unfinished.
3. Only the notes whose guidance changed or will help someone make a future decision; correct stale guidance.
4. Symptom, baseline, reproduction, changes, evidence, decision, verification, post-mortem, and prevention.
5. So readers do not mistake a learning exercise for verified work on a real system.
6. One small, scoped step with an observable result that can be finished and reviewed independently.
7. No. It is a reusable aid, not a guarantee; continue to review evidence and adapt.

</details>

---

## Your notes template

```text
My anti-tangle checklist:
-
The pause signal I will take seriously:
-
The handoff detail I most often forget:
-
One open risk to carry into Week 11:
-
```

**Week 10 complete:** You can now recognize a tangle, pause safely, diagnose from evidence, and leave the project easier to continue.
