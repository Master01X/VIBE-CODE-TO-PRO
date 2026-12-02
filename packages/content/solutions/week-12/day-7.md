# Worked solution: Week 12 · Day 7: Capstone — Build, Verify, and Reflect

This practice assembles a small capstone packet for a fictional PlanPebble study planner. This is one evidence-aware plan; your own project can differ, but its launch status must match what has actually been configured and checked.

## Step 1: Reduce the scope (10 min)

Problem: learners need a simple way to plan study sessions for a week and see what they have completed. Audience: an individual learner using a local or controlled prototype. Core journey: create one weekly plan, save it, reopen it, and mark one session complete. Must-haves are a clear empty state, a visible saved plan, and a useful save-failure message.

Out of scope are payments, external email reminders, AI-generated schedule changes, and public multi-user sharing. Fallback scope is a single local plan with no external integrations. This slice is small enough to explain and test without needing a complex account system or production deployment. Data needed is limited to a plan title, session labels, dates, and completion state. The packet would name risks and constraints rather than silently treating optional services as prerequisites.

## Step 2: Plan one implementation slice (10 min)

The first task is to make the saved completion state persist when a learner reopens the plan. Context includes the existing plan data shape and the nearest save/load example. File boundaries are the plan state handler and its focused test; the screen should not be redesigned. Acceptance criteria: marking a session complete updates the saved state; reopening shows that state; an active session remains active; and save failure produces a clear message without pretending success.

Verification is a focused test for saved and reopened state plus a neighboring active-session case. Stop conditions include discovering that the data model needs a wider change, an unexpected security boundary, or a requirement for an external service. No AI or third-party access is necessary for this slice. A reviewer should inspect the plan before implementation and confirm the test setup is safe.

## Step 3: Verify a core behavior (20 min)

For this fictional option, I would first inspect the full diff and confirm only the plan state handler and its focused test changed. Then I would run the focused persistence test and record its exact result, followed by the active-session check and the project’s relevant lint, type, and build checks if authorized. In this exercise these checks are planned, not run; I must not report them as passing.

Remaining questions include whether save failures are represented accurately and whether a wider access-control review is needed if the prototype later supports multiple learners. The verification plan covers the core behavior from marking completion through reopening. If a check fails, I would record the failure, stop release expansion, and investigate instead of changing the test to make it green. The evidence is scoped to these behaviors and does not establish that the whole application is secure.

## Step 4: Make the launch decision (10 min)

Status: not ready for public launch. Evidence in this paper plan is not enough to claim that deployment settings, database migrations, monitoring, costs, backups, restore, rollback, security, or accessibility have been configured and reviewed. The next step is to assign owners to the required deployment and recovery checks and run them in an authorized environment.

A limited preview could be considered only after the team defines the preview boundary, user expectations, data handling, and minimum required checks. No URL or user feedback is invented. Because this is a fictional paper packet, the current status is a planning judgment, not a real release decision. If the project remains local or in staging, describe it that way.
The owner should record who is responsible for closing each open item.

## Step 5: Compare and reflect (10 min)

One practice improved is writing acceptance criteria that include both the requested behavior and what must remain unchanged. A mistake to avoid next time is treating a planned test as if it had run or accepting an AI summary without reading the full diff. A skill still to learn is how to validate backup restoration in an approved non-production environment.

The reflection compares process rather than counting generated code. I would use the same general baseline prompt and a comparable evaluation, preserve both outputs, and note what context and security boundaries improved. Any difference in correctness must be tied to a check, not a general impression. The packet should retain the baseline’s limitations as well as improvements so the comparison remains honest.
If the baseline was not saved, I would mark that comparison unavailable.

## What a strong answer shows

- Scope centers on one complete, finishable user journey with explicit exclusions.
- The implementation slice has boundaries, criteria, and stop conditions.
- Planned checks are not misreported as executed results.
- Launch readiness is based on evidence, open risks, and assigned next steps.
- Reflection names concrete learning without inventing performance or user outcomes.
