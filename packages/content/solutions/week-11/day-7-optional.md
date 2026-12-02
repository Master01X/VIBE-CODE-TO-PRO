# Worked solution: Week 11 · Optional: Diagnose an Incident with Logs and Alerts

This practice creates a fictional incident note for a note-saving app with increased save failures after a release. This is one actionable, privacy-conscious plan; your threshold should be based on the app’s actual baseline rather than copied as a universal number.

## Impact statement (10 min)

“Some learners are unable to save notes after the latest fictional release, and the report says failures began after that release; the available evidence is an increase in the safe `save_failed` event category, while the cause has not been confirmed.” This describes the user impact, timing, and current evidence without asserting that the database is broken. I would next verify how many sessions are affected and compare the failure trend with the prior baseline, using aggregate or redacted information.

If the exact start time or affected count is unknown, I would say so rather than inventing it. I would also identify which save path is affected and whether existing saved notes remain available, using an approved safe environment. The impact statement is the start of triage, not a diagnosis. It helps the responder choose a safe next check and communicate honestly while keeping user data out of the report.

## Safe event (10 min)

A safe log event could record action `note_save`, result `failed`, error category `storage_unavailable`, timestamp, and a generated correlation ID such as `req_demo_001`. The event should be small and structured so the responder can compare related failures without seeing the note itself. I would leave out the note body and any password, access token, or full user record. I would also avoid putting a real email address or session cookie in the log.

The correlation ID can connect application events if the system handles it safely, but it should not encode personal information. A safe error category is more useful than dumping a full request or response body. This event describes what happened and how to trace its sequence without turning logs into a store of private content. These fields are fictional examples, not actual operational telemetry.

## Alert rule (10 min)

I would alert when the rate of `save_failed` events rises above the app’s agreed baseline threshold for a short observation window, rather than alerting on every isolated failure. The exact threshold and time window should be selected from the service’s normal behavior and user impact; they are not specified by this exercise, so I would document them as values to confirm.

The alert goes to the named service owner or on-call role and states the affected save action, measured failure signal, window, and first response. The responder first checks whether the rise aligns with the release and reviews safe error categories, then confirms impact before choosing mitigation. If the signal does not correspond to user impact, the owner adjusts the alert after review. An alert is actionable only when someone knows what the signal means and what to do.

## Triage plan (15 min)

First, gather evidence: compare the safe failure category and time range with the release identifier and recent baseline, without copying private note content. Second, reproduce one save failure in a safe test environment using fictional notes and record the expected and actual result. Third, if the release is the likely cause and users remain blocked, pause rollout or have the authorized operator roll back to the known-good version; do not make a production change without approval.

Fourth, verify recovery by testing a save and reload in the safe environment and checking that the failure signal returns to its expected range. If a production rollback is approved, confirm the user-facing save journey and monitoring afterward. Preserve relevant evidence through the approved process, redact private values, and record what remains unknown. The steps move from observation to reproduction, mitigation, and recovery verification without assuming the root cause.

## What a strong answer shows

- Impact is described from evidence without presenting a suspected cause as fact.
- Logs include useful, bounded fields and exclude note content and credentials.
- Alert thresholds are measurable, contextual, and tied to a responder.
- Triage is ordered from evidence gathering to reproduction, mitigation, and verification.
- Recovery is confirmed with the user-facing action and monitoring signal.
