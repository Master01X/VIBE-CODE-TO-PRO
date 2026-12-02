# Worked solution: Week 11 · Day 6: Pre-Launch Checks, Monitoring, and Rollback

This practice reviews a fictional StudySprint release with a passing build but several unknown operational and migration risks. This is one safe decision; you can choose a different status only if the evidence supports it and the risk owner explicitly approves.

## Step 1: Identify blockers and evidence (10 min)

Known: the candidate passes its build check, the login page loads, the previous app release is available, and a migration changes how reminder times are stored. Unknown: whether password-reset email works; whether error alerts reach the owner; how close the database-connection usage is to its stated limit in actual operating conditions; and whether the reminder-time migration is compatible and recoverable.

The observable checks are to test password recovery with a non-production account and test mail mode; send a test alert and confirm the owner receives it; review current connection usage against the provider’s documented limit and expected demand; and test the migration on representative non-production data across old and new application versions. Confirm a suitable backup and safe restore plan separately. A passing build and page load do not answer these questions. No results are invented.

## Step 2: Choose a safe release decision (10 min)

Decision: no-go for production. The password-reset path is an important user journey and remains untested. Alert delivery is unknown, so the owner may not learn about failures. Database connections are close to a limit, which could affect availability, and the migration changes reminder-time data without stated compatibility or recovery evidence. These combined uncertainties are too significant to accept silently.

The previous app release is useful for application rollback, but it does not prove the database migration can be reversed. If the team later proposes a limited release with an explicit limitation, the service owner and responsible data/operations owner must approve the risk and response plan. First resolve the connection and migration risks and gather evidence for the recovery path. The current build result alone is insufficient to change the decision.

## Step 3: Write the monitoring and rollback note (15 min)

Release: fictional StudySprint candidate. Known-good app release: the previous available app release, whose identifier must be recorded by the release owner. Trigger for rollback: a sustained rise in failed reminder operations or inability to complete a critical user journey, as defined by the team before launch. Authorized operator: the named release owner. First response: confirm the signal, pause further rollout, inspect safe error categories, and use the approved application rollback if the release is responsible.

Alert: notify the responsible operator if database connection use approaches the provider’s documented limit or reminder failures exceed the agreed threshold. The first action is to check deployment and connection trends without exposing user data. Before release, verify the reminder-time migration with representative non-production data, compatibility during mixed app versions, backup scope, and a practiced restore plan. After rollback, confirm the critical journey and alert signal recover. Database recovery remains a separate decision and must not be assumed from app rollback.

## Step 4: Redact operational notes (5 min)

The note should contain no `DATABASE_URL`, credentials, full connection strings, user names, reset links, or private support details. Instead, refer to the production database by a non-sensitive service label and say that the connection limit is “near the documented threshold.” Use a release identifier and safe error category if the team needs correlation, and restrict access to operational records.

If a provider-specific detail is sensitive, retain it only in the approved operations system rather than copying it into a general handoff. The note still remains useful because it names the alert, owner, action, data risk, and confirmation step. Redaction should remove values, not the information needed to understand what decision is pending. This exercise uses fictional data only.

Before sharing, the note owner checks the intended audience and removes any accidental identifiers from copied diagnostic excerpts.

## What a strong answer shows

- The build result is not mistaken for full launch readiness.
- Missing checks are tied to observable evidence and owners.
- The release decision accounts for user impact, connection limits, and migration risk.
- Rollback describes application recovery separately from database recovery.
- Operational notes are useful without exposing credentials or personal data.
