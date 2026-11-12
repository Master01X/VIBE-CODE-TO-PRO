# Week 12 · Day 7: Capstone — Build, Verify, and Reflect

**Study time:** ~2 hrs  |  **Planning:** ~30 min  |  **Build/review:** ~60 min  |  **Reflection:** ~20 min

## What you'll learn today

- How to turn the course skills into a small, finishable capstone
- How to keep an AI-assisted build scoped, reviewable, and recoverable
- How to verify important behavior without overstating what was tested
- How to make a responsible launch decision based on evidence
- How to compare your baseline attempt with your current approach

---

## 1. Choose a capstone you can finish

The capstone is not a contest to build the largest app. Choose one useful problem and a small set of user journeys you can explain and verify. Prefer a project that builds on your learning work, but reduce scope if the original idea has too many features.

Write a one-page brief:

```text
Problem and audience:
Primary user journey:
Must-have behavior:
Explicitly out of scope:
Data the product needs:
External services and why:
Known risks and constraints:
What evidence will show the result works:
```

Set a time budget and define a smaller fallback version. A working, understandable slice is more valuable than a half-built list of features.

## 2. Plan before asking AI to build

Prepare the project context: existing rules, architecture map, relevant examples, and a progress note. Ask the assistant to inspect the codebase and propose a plan before changing files. Agree on the files, interfaces, checks, and stop conditions for the first small task.

Use the course loop:

1. State one goal, constraints, and acceptance criteria.
2. Review a proposed plan and resolve important assumptions.
3. Implement a small change.
4. Read the full diff and ask for an explanation.
5. Run focused checks and inspect their exact outcomes.
6. Save a known-good state and update the handoff.

For parallel work, split only independent tasks and agree on shared interfaces first. Give agents only the access they need; review all generated changes yourself.

## 3. Build the minimum complete journey

Deliver one complete path a user can take, including ordinary failure states. For a planning app, that might mean creating a plan, saving it, reopening it, and seeing a useful message when a save fails.

Before adding another feature, ask:

- Does the core journey work from start to finish?
- Are validation, loading, empty, and error states understandable?
- Does each user see only the data they are authorized to see?
- Are external services and secrets handled through approved configuration?
- Can a new contributor find the important decisions and run the relevant checks?

Use a proven service for sensitive or complex capabilities such as authentication and payments. If an integration or compliance question exceeds your expertise, document the boundary and seek qualified review.

## 4. Review quality and security as part of the feature

Do not treat security as a last-minute scan. For the capstone's main journey, consider input validation, access control, data exposure, secrets, dependency risk, rate or usage limits, and error logging. Use safe test accounts and synthetic data.

Run the relevant checks your project provides—such as formatting, linting, type checking, tests, and build—and report exactly what ran. Review whether tests assert useful behavior. A passing check is evidence for its scope, not proof that the whole application is secure or production-ready.

If you find a serious issue, stop expansion and decide whether to fix it, restrict access, or ask for help. Do not publish private data or claim a red-team review happened if it did not.

## 5. Decide whether—and how—to launch

Use the Week 11 readiness packet. Confirm the deployment environment, settings, domain, database, migrations, monitoring, costs, backup and recovery plan, and rollback responsibilities that apply to your project.

Choose one truthful status:

- **Ready for a limited preview:** only if the preview boundary and user expectations are clear.
- **Ready for public launch:** only if the required checks and responsibilities have evidence and owners.
- **Not ready to launch:** if important controls remain unknown; name the next smallest action.

A local or staging prototype can still be a successful capstone. State its status accurately; do not invent a URL, user feedback, test result, or operational control.

## 6. Compare your baseline and document learning

Repeat the baseline challenge from the start of the course using the same general prompt and a comparable evaluation. Save both outputs and compare:

- How much useful context and scope did you provide?
- What assumptions did you notice and resolve?
- How did you handle project structure, data, and security?
- What did you verify rather than trust?
- How did the final result differ in correctness, maintainability, and fit?

The comparison is about your process and judgment, not just how much code was generated. Preserve the baseline honestly, including any parts that did not work.

## Capstone deliverable

Assemble a reviewable project packet:

1. Product brief and user flow
2. Data model and architecture note
3. Rules and progress/handoff notes
4. Focused implementation with meaningful Git history
5. Relevant checks and exact results
6. Security checklist and clearly labeled review evidence
7. Deployment, monitoring, backup, cost, and rollback plan—or an explicit statement of what is not configured
8. Portfolio case study describing decisions, contributions, limitations, and next steps
9. Baseline comparison and reflection

## Key terms (add to your notes)

| Term | Meaning |
|---|---|
| **Capstone** | A scoped project that demonstrates the skills learned across the course |
| **Fallback scope** | A smaller deliverable that remains achievable if time or assumptions change |
| **Known-good state** | A saved version whose important behavior has been checked |
| **Evidence-based status** | A description of readiness supported by checks, observations, and explicit unknowns |
| **Reflection** | A factual review of decisions, outcomes, mistakes, and improvements |

## Practice / Exercise (≈60 min): Create your capstone packet

**Goal:** Complete a capstone plan and review packet. Use your actual project only within the tools and permissions you are authorized to use; otherwise complete the fictional version on paper.

### Step 1: Reduce the scope (10 min)

Write the problem, audience, one core user journey, must-haves, out-of-scope items, and fallback scope.

**Completion check:** The core journey can be explained in a few steps and fits your available time.

### Step 2: Plan one implementation slice (10 min)

Choose one small task. Write its context, file boundaries, acceptance criteria, checks, and stop conditions. Identify any external tool or service access that is not necessary.

**Completion check:** The task is independently reviewable and does not grant unnecessary permissions.

### Step 3: Verify a core behavior (20 min)

For a real project, implement or review one slice, inspect its diff, and run the narrow checks. Record exact outcomes and remaining questions. For the fictional option, write the same verification plan without claiming it was run.

**Completion check:** You distinguish performed checks from planned checks and record failures honestly.

### Step 4: Make the launch decision (10 min)

Use the three statuses above. Identify evidence, open risks, and the next step or owner. Do not launch merely to complete the exercise.

**Completion check:** The status matches what has actually been configured and checked.

### Step 5: Compare and reflect (10 min)

Compare your baseline and capstone attempt. Name one practice you improved, one mistake you would avoid next time, and one skill you still need to learn.

**Completion check:** Your reflection uses concrete examples rather than unsupported claims.

## Final self-assessment

For each statement, mark **evidence**, **in progress**, or **not yet**:

- I can describe the product's user, scope, and architecture.
- I can ask an AI tool for a bounded change and review the result.
- I can use Git and checks to keep changes recoverable and testable.
- I can identify security and privacy questions that need attention.
- I can distinguish staging evidence from production readiness.
- I can explain what I built, what I verified, and what remains unknown.
- I know when to pause and ask a qualified person for help.

“Not yet” is a useful next-learning signal, not a reason to overstate readiness.

## Reflection notes

- Capstone and core user journey:
- Most important decision and why:
- Evidence collected:
- What did not work and how I responded:
- Security, privacy, or operational limits:
- Baseline comparison:
- What I would improve next:

## Congratulations

You have practiced directing AI as a tool while keeping responsibility for scope, evidence, and decisions. Keep building in small steps, ask for help when risks exceed your expertise, and let your work speak through what you can explain and verify.
