# Week 10 · Day 6: The Rescue Mission — Untangle a Project Safely

**Study time:** ~2 hrs  |  **Reading:** ~35 min  |  **Practice:** ~60 min  |  **Quiz + notes:** ~15 min

## What you'll learn today

- How to organize a rescue before making another change
- How to compare the current state with a known-good checkpoint
- How to reproduce a fictional bug and rank possible causes
- How to choose a focused repair or a deliberate revert
- How to verify behavior and write a useful post-mortem

---

## Safety and boundaries

This is a **paper-based fictional rescue exercise**.

- Do not alter a real repository or delete, reset, or rewrite real project history.
- Do not use production data, credentials, or live services.
- If you apply the playbook to a real project, preserve uncommitted work and follow your team's version-control and review process.
- Make changes only in a project you own or are explicitly authorized to work on.

---

## 1. The rescue sequence

Use the sequence from Days 4 and 5:

1. **Pause** new feature work and preserve the current state.
2. **Compare** with a known-good point and list changes since then.
3. **Reproduce** the behavior with a small, safe test case.
4. **Diagnose** causes from evidence before edits.
5. **Choose** a small repair, a deliberate revert, or another investigation.
6. **Verify** the original behavior and important neighboring behavior.
7. **Clean up** failed workarounds and update the project notes.
8. **Write a post-mortem** that records learning without blame.

The sequence is a guide, not a reason to run risky commands. When the current state or team process is unclear, stop and ask for help.

---

## 2. Fictional rescue brief

StudySprint's weekly reminder should be sent once per learner. In a fictional test, some learners receive two.

Known notes:

- A checkpoint named `single-reminder` passed the focused reminder test.
- Since that checkpoint, two scheduler registrations were introduced.
- A browser-side duplicate check was also added.
- The test suite has no case for running the scheduler twice.
- Some work is uncommitted and must be preserved.
- No evidence yet shows whether both scheduler registrations send the message.

These are clues, not a diagnosis. The browser check may be unrelated because reminder delivery is server-side. The duplicate registrations are a lead, but need verification.

---

## 3. Rescue worksheet

| Question | Record |
|---|---|
| What is the expected behavior? | One reminder per learner for the weekly schedule |
| What is the observed behavior? | Two deliveries in the fictional test scenario |
| What is the known-good point? | `single-reminder` checkpoint |
| What changed afterward? | Two scheduler registrations and a browser-side check |
| What must be protected? | Uncommitted work; no destructive operation without review |
| What is still unknown? | Which registration runs and whether each sends a message |
| What is the smallest safe next check? | Inspect the test configuration or add an isolated observation in a test environment |

Before deciding to revert or repair, ask whether the check can distinguish the leading explanations. If not, gather a better observation.

---

## 4. Choose a repair only when evidence supports it

If a safe test confirms that two server registrations both deliver the same reminder, a focused repair might consolidate them into the intended single scheduled job. The repair should:

- preserve the expected schedule and message content,
- remove only the confirmed duplicate path,
- add a regression test for a repeated scheduler run,
- leave unrelated settings and notification types unchanged.

If the evidence is incomplete, investigate further instead of making that change. If a small recent commit clearly introduced the duplication and reverting it is safe, a revert may be simpler—but first preserve uncommitted work and confirm what else the commit changed.

---

## 5. Verify, clean up, and learn

After an approved fix:

- Re-run the focused test that reproduces the duplicate.
- Check the expected delivery count and a neighboring notification behavior.
- Review the complete diff and confirm the scope stayed narrow.
- Remove obsolete workarounds only when their purpose and replacement are clear.
- Update the architecture note or project rules if the incident exposed a missing convention.

The post-mortem should focus on the system and process, not blame:

```text
Impact:
Timeline:
Root cause (with evidence):
What helped:
What made diagnosis harder:
Fix and verification:
Prevention:
Open follow-up:
```

---

## Key terms (add to your notes)

| Term | Meaning |
|---|---|
| **Rescue mission** | A structured effort to restore understandable, verified behavior in a tangled project |
| **Checkpoint** | A saved state used to compare or recover project work |
| **Regression test** | A repeatable test that protects behavior after a repair |
| **Post-mortem** | A blameless record of impact, cause, response, and prevention |
| **Cleanup** | Removing obsolete code or workarounds after confirming they are no longer needed |
| **Blameless review** | A learning-focused review that examines conditions and process rather than assigning personal fault |

---

## Practice / Exercise (≈60 min): Complete the fictional rescue worksheet

**Goal:** Use the StudySprint brief to produce a safe rescue plan. This is a paper exercise; do not make real repository changes.

### Step 1: Establish the baseline (10 min)

Fill in the expected behavior, observed behavior, known-good point, relevant changes, and protected work from Section 3.

**Completion check:** You state what is known and identify the uncommitted work that must be preserved.

### Step 2: Reproduce and list hypotheses (12 min)

Write a minimal fictional test scenario and at least three hypotheses. For each, include supporting and missing evidence.

Possible categories include duplicate server registration, retry behavior, or a test/reporting error. Do not treat any as proven.

**Completion check:** Each hypothesis has an observation that could support or weaken it.

### Step 3: Choose the next check (10 min)

Choose one low-risk check in an isolated test environment. State what different results would mean. Identify any approval needed before making a change.

**Completion check:** The check does not send real reminders or touch production data.

### Step 4: Decide repair, revert, or investigate (10 min)

Choose a path based on the evidence available. If evidence is insufficient, “investigate further” is a valid result.

**Completion check:** Your decision protects uncommitted work and does not overstate certainty.

### Step 5: Define verification and cleanup (10 min)

Write one regression test and one neighboring behavior to check. List what you would remove only after confirming it is obsolete.

**Completion check:** The repair has an observable success condition and avoids unrelated cleanup.

### Step 6: Draft a post-mortem (8 min)

Fill in the template in Section 5 with the fictional facts and your decision.

**Completion check:** The note is blameless, evidence-based, and includes a prevention action.

### Final checklist

- [ ] I paused and protected work before planning changes
- [ ] I have a baseline and a reproducible scenario
- [ ] I separated facts from hypotheses
- [ ] My next check is small and safe
- [ ] My repair or revert has evidence and a verification plan
- [ ] My post-mortem names a system improvement, not a person to blame

---

## Quiz (answers at the bottom)

1. Why should uncommitted work be protected before a rescue action?
2. What is known in the StudySprint brief, and what is still only a hypothesis?
3. When is “investigate further” the best decision?
4. What should a regression test prove in this scenario?
5. Why check a neighboring behavior after the fix?
6. What makes a post-mortem blameless and useful?
7. Should obsolete workarounds be removed before their purpose is understood?

<details>
<summary>Answers</summary>

1. So valuable work is not lost while comparing, reverting, or repairing.
2. Two scheduler registrations and duplicate test deliveries are reported; whether both registrations send the same message is still unknown.
3. When the evidence does not distinguish the likely causes or a change could risk valuable work.
4. That repeated scheduler execution does not produce duplicate weekly reminders.
5. A fix can unintentionally break related behavior that shares the same path.
6. It records impact, evidence, response, contributing conditions, and prevention without assigning personal blame.
7. No. First understand its role and confirm it is obsolete and safely replaced.

</details>

---

## Your notes template

```text
Today I learned:
-
The evidence I would need before fixing:
-
The uncommitted work I would protect:
-
The regression test I would add:
-
One prevention action from the post-mortem:
-
```

**Tomorrow:** Finish this topic with your reusable anti-tangle checklist and a project handoff that makes the next change easier to reason about.
