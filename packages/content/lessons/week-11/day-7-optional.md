# Week 11 · Optional: Diagnose an Incident with Logs and Alerts

**Study time:** ~1.25 hours | **Reading:** ~25 min | **Practice:** ~45 min | **Quiz + review:** ~15 min

## What you'll learn today
- Choose log details that help explain what happened without exposing private data.
- Set an alert around a clear user impact instead of noisy activity.
- Follow a repeatable path from first report to a verified fix or safe rollback.

## 1. Start with the impact

An incident is a problem that affects people using a shipped app. Start by writing down what users cannot do, when it began, and how many people may be affected. Separate what you observed from what you suspect.

For a fictional note-saving app, "some saves are failing after the latest update" is an observation. "The database is broken" is a guess until evidence supports it.

## 2. Make logs useful and safe

A useful event records the action, result, time, and a safe correlation ID that helps connect related events. Keep fields small and predictable. Do not log passwords, access tokens, private messages, or full user records.

Prefer `save_failed`, a short error category, and a request ID over dumping the entire request or response. Logs are evidence, not a place to copy private data.

## 3. Alert on a signal people can act on

An alert should name the user-facing symptom, a threshold, and the person or team who responds. A single failure may be normal; a rising failure rate over a short window may need attention.

Before enabling an alert, check that it is tied to a real impact and that someone knows what the first response should be. If every harmless warning pages someone, the useful alerts become easier to ignore.

## Worked example

Suppose a fictional app usually saves notes successfully, but failures rise after a release. First check whether failures share a time range and a safe error category. Compare the rate with the recent baseline, then test one save in a safe environment. If the release is the likely cause and users are blocked, pause rollout or roll back; after recovery, confirm the save rate returns to its normal range.

## Key terms (add to your notes)
- **Event:** a record that one action happened.
- **Signal:** a measurement that helps distinguish normal operation from a problem.
- **Threshold:** a chosen boundary that can trigger an alert.
- **Rollback:** returning to a known earlier version to reduce harm.

## Practice (≈45 min)

1. **Impact statement (10 min):** Write one sentence describing the fictional user problem, when it started, and what evidence you have.
2. **Safe event (10 min):** Draft a log event with an action, result, error category, and correlation ID. List two kinds of private data you will leave out.
3. **Alert rule (10 min):** Choose a measurable failure signal, a time window, and a threshold. Explain what a responder should do first.
4. **Triage plan (15 min):** Write four ordered checks that separate evidence gathering, reproduction, mitigation, and verification.

## You are done when
- [ ] The impact statement separates observed facts from guesses.
- [ ] The example log includes useful fields and excludes private content.
- [ ] The alert has an actionable signal, threshold, and response.
- [ ] The triage plan ends with a check that confirms recovery.

## Quiz (answers at the bottom)
1. Why should a log use a safe error category instead of a full request body?
2. What makes an alert actionable?
3. What should you verify after a rollback?

### Answers
1. It gives useful evidence without exposing private data.
2. It connects a user-impacting signal and threshold to a clear responder action.
3. Check that the affected user action works again and the signal returns to its expected range.

## Your notes template
- User impact:
- Evidence versus guess:
- Safe log fields:
- Alert signal and response:
- Recovery check:

**Tomorrow:** Continue with Week 12 Day 1 and prepare the next project milestone.
