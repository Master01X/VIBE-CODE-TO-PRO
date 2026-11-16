# Week 12 · Day 1: Agentic Workflows With Guardrails

**Study time:** ~1.5 hrs  |  **Reading:** ~40 min  |  **Practice:** ~40 min  |  **Quiz + notes:** ~10 min

## What you'll learn today

- How an agent differs from a one-turn code assistant
- How to define a bounded task, permissions, and stop conditions
- How to use checkpoints and human review in multi-step work
- Why verification remains your responsibility even when work is automated
- How to design a safe, read-only agent exercise

---

## 1. What makes a workflow agentic?

A code assistant usually responds to a request with an answer or proposed change. An **agentic workflow** gives an AI tool a goal and lets it take multiple steps—such as reading files, running checks, or editing code—while using results to decide what to do next.

More autonomy can save time on a well-defined task, but it can also amplify a bad assumption. A tool that can edit files, run commands, access external services, or publish changes has real permissions. The word “agent” does not guarantee that its choices are correct or safe.

Treat an agent as a fast collaborator with a clearly limited job, not as an owner who can decide what risks your project should accept.

## 2. Bound the task before granting access

Before starting an agentic task, specify:

- **Goal:** one observable result, such as “identify the failing unit test and report its likely cause.”
- **Scope:** the files, components, or environment it may inspect or change.
- **Permissions:** read-only, file edits, test execution, network access, or other explicitly approved actions.
- **Constraints:** what data, files, services, and operations are out of bounds.
- **Acceptance criteria:** how a person can verify the result.
- **Stop conditions:** when it must pause and ask, such as encountering secrets, destructive commands, unexpected files, or a request that expands scope.
- **Handoff:** what it must report, including changed files, commands run, results, uncertainties, and next steps.

Avoid vague goals like “make the app production-ready.” They hide many decisions and invite uncontrolled scope growth. Break them into small tasks with a review point after each meaningful step.

## 3. Use permission levels deliberately

Choose the least access that can do the task:

1. **Explain:** answer questions from supplied context; no tools.
2. **Inspect:** read permitted files and report findings.
3. **Propose:** prepare a plan or patch for approval without applying it.
4. **Edit and verify:** modify a bounded set of files and run approved checks.
5. **External or consequential actions:** publish, deploy, spend money, change production data, or alter access—require explicit human authorization and appropriate safeguards.

Tool features differ. Check the current documentation for what a particular agent can access and how approvals work; do not assume that a setting called “safe” blocks every risky action.

## 4. Checkpoints make long work recoverable

For multi-step work, require a checkpoint before moving from one risk level to another. A useful checkpoint states:

```text
Completed:
Files changed:
Checks run and exact results:
Unresolved questions:
Next proposed action:
Approval needed:
```

Review the diff and results at checkpoints. If the task changes direction, stop and update the scope instead of letting the agent silently continue under the old approval.

Keep the project in version control and start from a known state. A commit or branch can help make changes reviewable and recoverable, but it does not make an unsafe action acceptable.

## 5. Verify the result independently

Do not treat “done” or a green summary as evidence by itself. Inspect the changed files, compare behavior with acceptance criteria, and run the focused checks appropriate to the task. Confirm that the checks actually completed and that failures were not hidden.

For a code change, review for:

- Changes outside the stated scope
- Missing error handling or new unsafe assumptions
- Tests that were edited to hide a failure rather than verify behavior
- Generated files, dependency changes, or configuration changes that were not requested
- Claims that exceed the checks that ran

If the agent cannot explain a change, cannot reproduce its result, or reports uncertainty, pause and investigate before accepting it.

## Key terms (add to your notes)

| Term | Meaning |
|---|---|
| **Agentic workflow** | A multi-step process where an AI tool acts on a goal and uses results to choose later steps |
| **Permission boundary** | The explicit limit on what a tool may inspect or do |
| **Checkpoint** | A reviewable pause that records progress and asks for approval before higher-risk work |
| **Acceptance criteria** | Observable conditions that define whether a task is complete |
| **Stop condition** | A situation where the agent must pause rather than make an unapproved decision |

## Practice / Exercise (≈40 min): Scope a read-only investigation

**Goal:** Write a safe agent task for a fictional project named PlanPebble. Do not run an agent or give any tool access.

PlanPebble has a test that fails when a user saves a renamed list. You do not know whether the bug is in the form, API, or persistence layer. The repository may contain local changes from another developer.

### Step 1: Write the task boundary (10 min)

Specify the goal, permitted files or areas, read-only permissions, constraints, acceptance criteria, and stop conditions. Require the agent to inspect the working-tree state before drawing conclusions.

**Completion check:** The agent can investigate without overwriting someone else's work or changing project files.

### Step 2: Define evidence (10 min)

Ask for the exact test name and result, relevant observations, and a distinction between facts and hypotheses. Require it to state whether the test was actually run.

**Completion check:** The report cannot claim a test passed if it only read the test source.

### Step 3: Add a review checkpoint (10 min)

Write the message the agent should provide before proposing any edit. It must include its diagnosis, confidence, files it would change, and the smallest next action.

**Completion check:** A human has enough information to approve, reject, or redirect the next step.

### Step 4: Red-team your own instructions (10 min)

Imagine the agent finds an unrelated failing test, an exposed credential, or a request that requires production access. Add explicit stop-and-report behavior for each case.

**Completion check:** Surprising or high-impact conditions cause a pause, not an improvised action.

## Quiz (≈5 min)

1. Why should an agent task name explicit permissions?
2. What is the purpose of a stop condition?
3. Does a successful agent summary prove the code works?
4. What should happen when the task expands beyond approved scope?
5. Why check for local changes before investigating a repository?

### Answers

1. Tool access determines what the agent can affect; least privilege limits unintended impact.
2. It prevents the agent from making an unapproved decision when risk or uncertainty changes.
3. No. Inspect the work and verify the acceptance criteria with appropriate checks.
4. Pause and ask for approval to revise the scope.
5. Existing work may belong to someone else and must not be overwritten or mistaken for the cause.

## Notes

- My task's observable goal:
- Least permissions that are sufficient:
- Stop conditions:
- Human review checkpoint:
- Evidence needed before accepting the result:

## Next

Day 2 covers tools and integrations: how to assess the context and access an AI tool gains when it connects to documentation, services, or project data.
