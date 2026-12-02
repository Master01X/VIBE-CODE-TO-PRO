# Worked solution: Week 10 · Day 6: The Rescue Mission — Untangle a Project Safely

This paper exercise completes a fictional rescue plan for StudySprint’s duplicate weekly reminder. This is one safe path through the worksheet; the evidence supports investigation first, not an unverified repair.

## Step 1: Establish the baseline (10 min)

Expected behavior is one reminder for each learner in the weekly schedule. The observed behavior is two deliveries for some learners in a fictional test. The known-good point is the `single-reminder` checkpoint, whose focused reminder test passed. Since then, two scheduler registrations and a browser-side duplicate check were introduced. Uncommitted work must be preserved before anyone considers changing project state.

What remains unknown is whether both scheduler registrations send the message. The browser-side check may not affect server-side delivery, but that too should be confirmed rather than assumed. I would record the incomplete current test report and avoid claiming that the current state passed. This baseline describes the expected and observed behavior, the comparison point, and the work that must be protected. It is not a diagnosis yet.

## Step 2: Reproduce and list hypotheses (12 min)

The minimal fictional scenario is to run the reminder scheduler once for one test learner and count delivery events for that weekly schedule. Hypothesis one is that both server registrations send the same reminder; the evidence is that two registrations were introduced, while missing evidence is whether both execute. Hypothesis two is that one handler retries or processes the same event twice; the evidence is duplicate delivery, while missing evidence is the attempt history.

Hypothesis three is that the test report counts one delivery twice; the evidence is that the report is incomplete, while missing evidence is the underlying event record. I would compare each explanation with isolated observations and keep confidence provisional. No hypothesis is proven by the brief. The scenario uses a fictional learner and must not send a real reminder or touch production data.

## Step 3: Choose the next check (10 min)

The next check is to inspect the scheduler registration and event count in an isolated test setup. Observe which registration runs and whether it produces one or two fictional delivery events. Two invoked handlers each producing an event supports the duplicate-registration theory. One handler producing repeated attempts points toward retry or repeated processing. One event with a report count of two points toward a test or reporting problem.

The check should not change production data or contact an email provider. If an isolated environment or instrumentation is not already available, ask the project owner before setting it up. Preserve uncommitted work before any later change. This check is small because it answers the most important unresolved question without modifying the scheduler or deleting local work.

## Step 4: Decide repair, revert, or investigate (10 min)

I choose “investigate further.” The two registrations are a strong lead, but no evidence yet shows that both send the same message. A repair now could remove a needed registration, and a revert could discard unrelated work. I would compare the current state with `single-reminder` and perform the isolated observation first, while keeping uncommitted work protected.

If evidence confirms duplicate sending by both registrations, a focused repair could consolidate the intended weekly job and add a repeated-run regression case. If the evidence points to retry handling or reporting, I would follow that path instead. The decision is explicit about what would change it and does not imply a fix has been implemented or verified. I would record who approved the next test and preserve its results for review.

## Step 5: Define verification and cleanup (10 min)

The regression test should run the scheduler twice for the same fictional schedule and verify that the learner receives only one logical reminder. A neighboring behavior to check is that another notification type, or a different weekly schedule, still runs as intended. This guards against removing too much while correcting duplication. The exact test must match the product’s decided per-user or per-team rule.

After an evidence-backed fix, I would review the full diff and remove the browser-side workaround only if its purpose is understood and confirmed obsolete. I would not clean up unrelated code during the rescue. Verification should include the focused test and its exact result; if it is not run, record “not run.” The current paper exercise has no real test result.

## Step 6: Draft a post-mortem (8 min)

Impact: some fictional learners received two weekly reminders. Timeline: the single-reminder checkpoint passed; two scheduler registrations and a browser-side check were later introduced; duplicates were then reported. Root cause: not confirmed yet, so the current note records duplicate scheduler execution as a hypothesis rather than a finding.

What helped: a known-good checkpoint and the observed registration changes. What made diagnosis harder: no repeated-run test and incomplete current test results. Decision: investigate the registrations in an isolated test before repair. Verification: not run, because this is a simulation. Prevention: add a focused repeated-run regression test and keep one documented owner for scheduling. Open follow-up: confirm the intended per-user or per-team reminder rule. This is blameless and separates evidence from uncertainty. The team can update the post-mortem after an authorized check adds evidence.

## What a strong answer shows

- Work is preserved and the baseline is clear before any change.
- Multiple hypotheses include supporting and missing evidence.
- The next check is isolated and can distinguish different causes.
- Repair or revert is delayed until evidence justifies it.
- Verification and post-mortem label simulated or unrun work honestly.
