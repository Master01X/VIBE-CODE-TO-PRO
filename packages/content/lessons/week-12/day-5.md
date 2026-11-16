# Week 12 · Day 5: Documentation, Estimates, and Human Collaboration

**Study time:** ~1.5 hrs  |  **Reading:** ~40 min  |  **Practice:** ~40 min  |  **Quiz + notes:** ~10 min

## What you'll learn today

- How to use official documentation to resolve a specific implementation question
- How to estimate work as a range with explicit uncertainty
- How to turn user feedback into a testable next task
- How to prepare a pull request that helps another person review your work
- How to collaborate with humans without asking AI to replace their judgment

---

## 1. Read documentation with a question in mind

Documentation is most useful when you know what you need to verify. Start with a concrete question—such as “which callback confirms this operation?”—then locate the official, current documentation for the exact library or service version.

As you read:

- Confirm the product, version, and environment match your project.
- Search for the relevant concept, then read the surrounding explanation and caveats.
- Check examples against the API reference and any migration notes.
- Record the source and what it establishes; distinguish it from your own inference.
- Test uncertain behavior in a safe, minimal example when possible.

An AI assistant can summarize or navigate documentation, but it can misread examples or invent details. Ask it to cite the specific section and verify important claims yourself. Do not copy commands that alter production or use credentials without understanding the effect.

## 2. Estimate in ranges, not promises

An estimate is a planning aid, not a guarantee. Break work into small observable steps, identify unknowns, and provide a range or confidence level. If a task depends on an unresolved integration or unfamiliar code, say so and propose a discovery step before estimating the full implementation.

For example:

```text
Task: Add a saved-filter control
Known work: inspect existing filter state, add UI, verify reload behavior
Unknown: whether the current API persists filter preferences
Next discovery step: inspect the documented API contract and test endpoint
Estimate after discovery: provide a range with assumptions
```

Avoid false precision such as “2 hours and 17 minutes” when the evidence supports only a broad range. Update the estimate when new information changes the scope; do not hide an unexpected delay by silently cutting acceptance criteria.

## 3. Let feedback inform—not dictate—the next change

User feedback reveals goals and pain points, but the first proposed solution may not match the underlying need. Ask what the user tried, what they expected, what happened, and how important the outcome is. Look for patterns across reports while still respecting individual needs.

Before implementation:

1. Restate the user problem in plain language.
2. Confirm the affected workflow and expected outcome.
3. Check whether the request conflicts with privacy, security, accessibility, or existing product rules.
4. Define observable acceptance criteria.
5. Prioritize against other work and explain what will not be included.

Do not include personal or sensitive details in an issue unless they are essential and approved for that channel. Redact examples and preserve only evidence needed to reproduce the behavior.

## 4. Make review easy for another human

A useful pull request explains why the change exists, what changed, how it was checked, and what remains uncertain. Keep the diff focused. Link relevant issue or design context when appropriate, and identify areas that need a domain expert's attention.

Before asking for review:

- Read the full diff as if you did not write it.
- Run the focused checks and report exact outcomes.
- Include screenshots or examples only when they help explain behavior, and redact private information.
- State any deliberate limitation or follow-up work.
- Respond to review comments with evidence; ask for clarification when intent is unclear.

AI can help draft a summary or identify questions, but the author remains responsible for accuracy. Do not claim a reviewer approved something they did not inspect.

## 5. Collaborate respectfully and clearly

Share context in a way that helps teammates make decisions: goal, constraints, evidence, and open questions. Invite disagreement about trade-offs. Keep feedback about the change rather than the person. If a decision has significant user or operational impact, identify who owns the decision and record the result where future contributors can find it.

When AI participates in a team workflow, follow the team's rules for attribution, data handling, review, and permitted tools. Never use an AI-generated explanation as a substitute for obtaining required human approval.

## Key terms (add to your notes)

| Term | Meaning |
|---|---|
| **Estimate range** | A bounded time or effort prediction that includes uncertainty |
| **Assumption** | A condition treated as true for planning but not yet verified |
| **Acceptance criteria** | Observable conditions that define the expected result |
| **Pull request** | A reviewable proposal to integrate a focused change |
| **Scope trade-off** | A deliberate choice about what is included or deferred |

## Practice / Exercise (≈40 min): Respond to a user request

**Goal:** Turn fictional feedback into a small, reviewable proposal for PlanPebble. Do not change a real project.

A user says: “The weekly plan is confusing. Can you add AI to organize everything automatically?” You have one afternoon available, but you do not know which part is confusing or whether users want automatic changes to their schedules.

### Step 1: Clarify the user goal (10 min)

Write three neutral questions that identify the confusing step, the user's expected outcome, and any risk from automatic schedule changes.

**Completion check:** Your questions investigate the problem without promising an AI feature.

### Step 2: Define a small task (10 min)

Propose one bounded improvement that could be tested after gathering the answers. State acceptance criteria and what is out of scope.

**Completion check:** The proposal solves a specific user problem and does not bundle unrelated automation.

### Step 3: Estimate honestly (10 min)

Break the work into discovery, implementation, review, and verification. Identify the biggest unknown and give a range only after naming its assumptions.

**Completion check:** The estimate acknowledges uncertainty and includes a discovery step.

### Step 4: Draft a review handoff (10 min)

Write a concise pull request template with motivation, changes, exact checks, risks, and a question for the reviewer.

**Completion check:** Another person can see what to review without relying on an AI-generated claim.

## Quiz (≈5 min)

1. Why confirm a documentation version?
2. What is a useful response when a task has major unknowns?
3. Why should feedback be separated from a proposed solution?
4. What evidence belongs in a pull request description?
5. Who remains responsible for an AI-assisted change?

### Answers

1. APIs and behavior can differ between versions.
2. State the unknown and perform a small discovery step before making a confident estimate.
3. The user's proposed solution may not address the underlying need or may add risk.
4. Motivation, scope, exact checks and results, remaining risks, and review questions.
5. The author and the people responsible under the team's review process.

## Notes

- User problem and evidence:
- Assumptions and unknowns:
- Smallest useful task:
- Acceptance criteria:
- Estimate range and confidence:
- Reviewer or expert needed:

## Next

Day 6 focuses on knowing when to bring in an expert and turning your work into a clear, honest portfolio story.
