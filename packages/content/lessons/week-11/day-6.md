# Week 11 · Day 6: Pre-Launch Checks, Monitoring, and Rollback

**Study time:** ~1.5 hrs  |  **Reading:** ~40 min  |  **Practice:** ~40 min  |  **Quiz + notes:** ~10 min

## What you'll learn today

- How to turn launch readiness into a short, evidence-based checklist
- What to monitor after a deployment and how to keep logs useful
- How to set cost limits and notice unexpected usage early
- How to plan a rollback without assuming it reverses database changes
- How to distinguish a successful deployment from a healthy application

---

## 1. A deployment is not proof that the app works

A hosting platform can report that a build completed and a release was deployed while the app still has broken routes, missing configuration, or an unavailable dependency. Define the important user journeys before release and check them against the deployed environment.

For a fictional StudySprint app, the critical journeys might be:

- A visitor can open the landing page on a phone-sized viewport.
- A test account can sign in and see only its own study plan.
- A learner can save a plan and see the saved result after reloading.
- An invalid form shows a clear message without losing unrelated data.
- A deliberate sign-out ends access to the private page.

Use authorized test accounts and non-production data for checks. Do not use real customer records to test a launch.

## 2. Build a launch checklist with evidence

Keep the checklist proportionate to the app. A small project does not need an enterprise release ceremony, but it does need clear ownership of important risks.

### Before release

- [ ] Confirm the release is from the intended branch and reviewed change.
- [ ] Confirm automated checks pass and record which checks ran.
- [ ] Confirm required production settings exist without copying secret values into notes.
- [ ] Confirm staging and production use the intended, separate services and data.
- [ ] Check the primary user journeys on desktop and mobile.
- [ ] Check loading, empty, validation, and error states.
- [ ] Confirm the privacy and contact information shown to users is accurate.
- [ ] Confirm there is a known-good deployment and an approved rollback action.
- [ ] Confirm who will watch the release and where operational alerts appear.

### After release

- [ ] Open the public pages and exercise the critical journeys.
- [ ] Check the deployment and application logs for new errors.
- [ ] Confirm monitoring is receiving data and alerts route to someone.
- [ ] Check usage and billing dashboards for unexpected changes.
- [ ] Record the release identifier, time, checks, and any follow-up issue.

A checked box should mean you observed evidence, not that you intended to do the check. If a check cannot be done, write down why and decide whether the risk is acceptable before proceeding.

## 3. Monitor signals that lead to useful action

Monitoring helps answer: **Is the app available, are important operations failing, and is anything approaching a limit?**

- **Uptime checks** request a public health endpoint or page at intervals. They can detect reachability problems but cannot prove every feature works.
- **Error tracking** groups application exceptions and helps identify when they began. Avoid collecting passwords, tokens, private form content, or unnecessary personal data.
- **Application logs** provide event details for diagnosis. Include useful context such as a request or release identifier, but redact secrets and sensitive values.
- **Usage metrics** show trends such as database connections, storage, bandwidth, and service quotas.
- **Alerts** should name the signal, threshold, impact, and first response. Test alert delivery; an alert no one receives is not useful.

Start with a small set of signals tied to user impact. Avoid collecting every possible event “just in case”; unnecessary telemetry adds cost and privacy risk.

## 4. Set cost guardrails before traffic arrives

Usage-based services may charge for compute time, requests, storage, database capacity, email, or third-party API calls. Free tiers can have limits, and a spending alert is not always a hard cap.

Before launch:

1. Identify each paid service and the billing account owner.
2. Read current pricing and free-tier limits from the provider's official source.
3. Configure budgets, usage alerts, and quotas where available.
4. Decide what to disable or limit if usage rises unexpectedly.
5. Check dashboards after launch and on a regular schedule.

Do not assume a budget notification stops service or prevents charges. Verify what each provider's control actually does.

## 5. Rollback needs a plan—and may not undo data changes

A rollback usually means restoring the previous known-good application release. Before relying on it, confirm how the hosting provider performs the action and what happens to configuration, background jobs, and in-flight requests.

Database changes need separate thought. Rolling back application code does not necessarily restore changed or deleted data. A migration may not be safely reversible, and restoring a database backup can discard newer valid changes. For risky changes, plan compatible rollout steps, a verified backup, a recovery decision-maker, and a way to communicate impact.

Write a short fictional rollback note before a real release:

```text
Release:
Known-good release:
User-visible symptom that triggers rollback:
Rollback action and authorized operator:
Database or queued-job considerations:
How success will be confirmed:
Who needs an update:
```

Only people authorized to operate the service should make production changes. For this lesson's exercise, keep all actions on paper—do not change a real deployment.

## Key terms (add to your notes)

| Term | Meaning |
|---|---|
| **Launch checklist** | A short set of release checks with observable evidence |
| **Uptime check** | A periodic request used to detect reachability problems |
| **Alert threshold** | A limit that triggers a notification when a signal crosses it |
| **Known-good release** | A prior version verified to work for important user journeys |
| **Rollback** | Returning application behavior to a prior release; it may not reverse data changes |

## Practice / Exercise (≈40 min): Review a fictional release

**Goal:** Decide whether a fictional release is ready, and create a rollback note. Do not access any real hosting account or service.

StudySprint's candidate release passes its build check. The login page loads, but the password-reset email has not been tested; no one knows whether error alerts reach the owner; the provider's database-connection usage is close to its stated limit; and the previous app release is available. The release includes a database migration that changes how reminder times are stored.

### Step 1: Identify blockers and evidence (10 min)

List what is known, what is unknown, and which unknowns need to be resolved before release. Name an observable check for each item; do not invent results.

**Completion check:** You distinguish a passing build from verified user journeys and operational readiness.

### Step 2: Choose a safe release decision (10 min)

Choose **go**, **no-go**, or **go with an explicitly approved limitation**. Explain the decision using user impact, the connection limit, and migration compatibility. Name who must approve any accepted risk.

**Completion check:** Your decision accounts for the database change and does not treat an app rollback as a data rollback.

### Step 3: Write the monitoring and rollback note (15 min)

Use the template above. Add one useful alert, its first response, and how you would verify the migration using non-production data before release.

**Completion check:** Someone else could understand the trigger, action, data risk, and confirmation step without guessing.

### Step 4: Redact operational notes (5 min)

Review your note for credentials, connection strings, personal data, or sensitive provider details. Replace them with safe descriptions.

**Completion check:** The note contains enough operational context to be useful and no secrets.

## Quiz (≈5 min)

1. Why does a successful hosting deployment not prove that the app is healthy?
2. What is one thing an uptime check cannot confirm?
3. Why should you verify whether a spending alert is a hard cap?
4. Does rolling back application code necessarily reverse a database migration?
5. What should a launch checklist record if a check could not be completed?

### Answers

1. The build and deployment can succeed while routes, configuration, integrations, or user journeys are broken.
2. It cannot confirm every feature or user flow works; it only checks the specific endpoint or page requested.
3. Alerts may only notify someone and may not stop usage or charges.
4. No. Data and schema changes can persist and may require a separate recovery plan.
5. The reason, remaining risk, and the decision about whether release can proceed.

## Notes

- Signals and alerts I would monitor:
- Cost limits I need to verify:
- What would trigger a rollback:
- Data changes that need a separate recovery plan:
- Checks I completed and evidence:
- Checks still unknown:

## Next

Week 20 Day 1 puts the hosting, safety, and launch decisions together in a maintenance plan and the shipping milestone.
