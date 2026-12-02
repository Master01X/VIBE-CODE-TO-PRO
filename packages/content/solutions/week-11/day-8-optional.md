# Worked solution: Week 11 · Optional: Maintain, Back Up, and Retire a Shipped App

This practice plans maintenance, a recoverable backup, and retirement for a fictional note-saving app. This is one practical plan; actual cadence and retention must match the product’s needs and approved policy.

## Maintenance list (10 min)

Three signals justify maintenance. First, an important dependency approaches an end-of-support date or has a relevant security notice, so the owner schedules a reviewed update. Second, a recurring rise in note-save errors or user reports suggests a reliability issue that should be reproduced and prioritized. Third, backup or restore checks are overdue or reveal missing recovery steps, which requires an owner and a safe rehearsal.

Each signal is tied to evidence rather than a general desire to “clean things up.” The team records the observation, impact, next action, and owner. An old feature is not automatically removed because it looks unused; usage and data requirements need review first. A small project can use a light maintenance rhythm, but it should still respond to clear risks and significant changes.

## Backup plan (15 min)

The protected data is the fictional app’s saved notes and the minimum configuration needed to restore the service. Backups are made on a schedule suited to how often notes change and how much recent work the product can tolerate losing; the exact schedule and retention period must be confirmed by the service owner. Access is limited to authorized recovery roles, and copies are protected separately from the running system.

A restore is practiced using a safe copy in a non-production environment. The owner verifies that sample notes and required metadata are available and records the restoration time, missing steps, and result. A successful test means the app can use the restored sample data for its intended workflow, not merely that a backup file exists. No production data is touched in this plan.

## Retirement plan (10 min)

Before retiring the fictional export feature, the team checks who still uses it and whether existing exports must remain available. Users receive clear notice before access is removed, with a safe way to retrieve or preserve any data they are entitled to keep. The feature entry point can first be hidden or disabled in a staged way with a clear message explaining the change and where to go next.

The team records the retirement date, affected data, owner, and communication plan. Required files or records are retained or deleted according to the product’s documented policy, not removed casually as part of a code cleanup. The remaining app is checked for its normal note-saving behavior. A temporary notice and a safe recovery path remain available while the team monitors for unexpected reports.

## Recovery decision (10 min)

Pause or roll back the retirement if users cannot access data they were told would remain available, if the change blocks a critical workflow, or if support reports show an unexpected increase in affected users. The trigger should be observable, such as a confirmed failed access check or a documented rise in relevant support reports, with an owner responsible for reviewing it.

The recovery action might restore the feature entry point or provide the approved alternative while the team investigates. It should not restore or expose data without authorization. The owner verifies that the affected workflow is available again and records the result before resuming the retirement. This condition is checkable and keeps the retirement reversible during the monitoring period.

## What a strong answer shows

- Maintenance is driven by evidence, support needs, or operational risk.
- Backup scope, access, retention, ownership, and restore testing are explicit.
- Retirement accounts for user notice and existing data.
- A rollback condition is observable and has an owner.
- The plan avoids destructive changes to real systems or data.
