# Week 12 · Day 3: Parallel Work Without Losing Control

**Study time:** ~1.5 hrs  |  **Reading:** ~40 min  |  **Practice:** ~40 min  |  **Quiz + notes:** ~10 min

## What you'll learn today

- When work can safely be split across people, agents, or branches
- How to define task boundaries and shared interfaces before parallel work
- How to avoid simultaneous edits to the same files
- How to integrate parallel changes through review and focused checks
- How to recover when branches conflict or assumptions diverge

---

## 1. Parallelism is useful only when work is independent

Doing tasks at the same time can shorten a project, but it does not make dependent work independent. If two contributors edit the same component, change the same data contract, or make conflicting architecture decisions, integration may take longer than the time saved.

A good parallel task has:

- A clear, bounded outcome
- A known owner
- A defined set of files or interface boundaries
- Acceptance criteria that can be checked independently
- A plan for how the result will be reviewed and integrated

Tasks that depend on an unresolved API, schema, design decision, or prerequisite should be sequenced or coordinated around an agreed interface.

## 2. Agree on contracts before splitting implementation

Before separate contributors begin, write down the shared assumptions they need:

- What inputs and outputs cross the boundary?
- Which module owns each responsibility?
- What error or empty states are expected?
- Which files or APIs must remain stable?
- What test or example demonstrates compatibility?

For example, one person can build a settings screen while another writes documentation if both agree on the setting names and behavior. Without that contract, parallel tasks may produce mismatched labels, values, or expectations.

Assign one owner to coordinate changes that affect shared interfaces. Keep the decision visible in the repository or task handoff so every contributor gets the same context.

## 3. Use branches and workspaces as isolation—not approval

Separate branches or worktrees help prevent contributors from overwriting one another. Each task should have its own small change set and a clear base revision. Before starting, check for existing uncommitted changes and do not assume they belong to you.

Isolation does not guarantee compatibility. Two individually correct changes can still conflict when combined. Keep commits focused, review the complete diff, and integrate through the repository's normal review process. Do not copy another contributor's files over yours to “resolve” a conflict without understanding both versions.

## 4. Integrate in deliberate steps

When work is ready:

1. Compare each change against its original task and shared contract.
2. Review file overlap and any changed interfaces.
3. Integrate one coherent change at a time.
4. Resolve conflicts by understanding intent, not by accepting all changes from one side.
5. Run checks that cover the combined behavior, not only each contributor's isolated work.
6. Confirm the final diff contains only intended changes.

If integration reveals a contract mismatch, pause and agree on the behavior before editing further. Do not ask multiple agents to independently “fix” the same conflict at once.

## 5. Keep coordination lightweight and factual

A useful parallel-work handoff includes:

```text
Task and owner:
Base revision:
Files or interfaces in scope:
Shared assumptions:
Acceptance criteria:
Checks run and exact results:
Open decisions or conflicts:
Next integration step:
```

Ask each contributor to report what they changed and what they actually verified. “Ready” is not enough if the checks, assumptions, or remaining uncertainties are unknown.

## Key terms (add to your notes)

| Term | Meaning |
|---|---|
| **Parallel work** | Independent tasks performed at the same time |
| **Contract** | An agreed interface or behavior shared by separate components or contributors |
| **Isolation** | A branch, workspace, or other boundary that keeps changes separate during development |
| **Integration conflict** | A difference in code or assumptions that must be reconciled before changes work together |
| **Coordinator** | The person responsible for shared decisions and integrating separate work |

## Practice / Exercise (≈40 min): Split a fictional feature safely

**Goal:** Plan parallel work for fictional PlanPebble reminders. Do not create branches or modify a real project.

The team wants a reminder settings screen, a notification scheduling service, and user documentation. The settings UI and service both need to agree on timezone handling and quiet hours; the documentation can be drafted independently once those behaviors are known.

### Step 1: Identify dependencies (10 min)

Draw which tasks depend on the timezone and quiet-hours decisions. Decide which work can start now and which needs a shared contract first.

**Completion check:** You do not label interface-dependent implementation fully independent.

### Step 2: Write the shared contract (10 min)

Define the fictional setting names, accepted values, and expected behavior for a user's timezone and quiet hours. State how invalid or missing values behave.

**Completion check:** Both UI and service owners could implement against the same behavior without inventing different rules.

### Step 3: Assign scope and ownership (10 min)

Give each task an owner, files or areas, acceptance criteria, and a review boundary. Mark the shared contract as coordinator-owned.

**Completion check:** No two tasks have uncoordinated ownership of the same files or decisions.

### Step 4: Plan integration (10 min)

Write the order for reviewing changes, handling a contract mismatch, and testing the combined reminder flow.

**Completion check:** The plan includes combined verification and a pause if assumptions diverge.

## Quiz (≈5 min)

1. What makes tasks suitable for parallel work?
2. What should happen before two tasks implement the same shared interface?
3. Does a separate branch prove two changes are compatible?
4. How should a code conflict be resolved?
5. Why test after combining individually checked changes?

### Answers

1. They are bounded and independent, with clear owners, interfaces, and acceptance criteria.
2. Agree on the interface contract and assign coordination ownership.
3. No. Branches isolate changes but do not guarantee compatible behavior.
4. Understand the intent on both sides, agree on the desired behavior, then resolve and review the result.
5. Interactions between changes can fail even when each passed checks in isolation.

## Notes

- Tasks safe to run in parallel:
- Dependencies that must be decided first:
- Shared contract and owner:
- File/interface boundaries:
- Integration checks:
- Stop condition if assumptions diverge:

## Next

Day 4 covers performance and code quality: choosing practical checks and optimizations based on user impact instead of premature complexity.
