# Week 11 · Day 7: Launch, Learn, and Keep It Healthy

**Study time:** ~1.5 hrs  |  **Reading:** ~40 min  |  **Practice:** ~40 min  |  **Quiz + notes:** ~10 min

## What you'll learn today

- How to make a launch decision using evidence, ownership, and known risks
- How to collect useful feedback without over-collecting personal data
- How to turn reports into reproducible, prioritized work
- How to schedule lightweight maintenance for a shipped app
- How to assemble a Week 11 shipping packet without claiming work you have not done

---

## 1. Launch is a decision, not a button

A release is ready when the people responsible understand what is changing, what has been checked, what is still uncertain, and how they will respond if something goes wrong. A launch can be intentionally small: a private preview, a few invited users, or a public release.

Before deciding, review the evidence:

- The release and its source commit are identifiable.
- The main user journeys have been checked in the intended environment.
- Required settings and services are configured without exposing secret values.
- Monitoring and alert delivery have been checked.
- Data changes, backups, and recovery responsibilities are understood.
- Cost limits and usage thresholds have an owner.
- The known-good release and rollback process are documented.
- Any remaining risk has an explicit owner and an agreed response.

If a critical check is unknown, do not mark it complete. Decide whether to delay, reduce the audience, or proceed only with an explicitly accepted risk and a plan to limit impact. A public announcement is not a substitute for readiness.

## 2. Make the first release easy to learn from

Choose a launch size that matches your confidence and the potential impact. A preview group can reveal confusing flows before a wide release. Explain what is ready, what is experimental, how to report a problem, and what information not to send.

Ask questions that lead to useful evidence:

- What were you trying to do?
- What did you expect to happen?
- What happened instead?
- What steps reproduce it?
- What device or browser were you using?

Ask for screenshots only when helpful, and remind people to remove private information. Do not request passwords, authentication codes, payment details, or full database records. Collect only feedback needed to improve the product, and explain how it will be used.

## 3. Turn feedback into work

Record each report as a concise issue:

```text
Title:
User goal:
Observed behavior:
Expected behavior:
Reproduction steps:
Impact and how many users may be affected:
Evidence (redacted):
First next step:
```

Separate a report from its suspected cause. “The save button did nothing” is an observation; “the database is broken” is a hypothesis. Reproduce the issue where possible, check the relevant logs without exposing sensitive data, then choose the smallest safe fix.

Prioritize by user impact, security or data risk, frequency, and available evidence—not by which report is loudest. A security or data-loss concern may require pausing a feature or limiting access while it is investigated. Communicate clearly when a fix is available and what users need to do.

## 4. Maintenance is part of shipping

A production app needs a small, realistic maintenance rhythm. For each task, name an owner, cadence, and evidence of completion.

| Area | Example review |
|---|---|
| Dependencies | Review updates and security notices; test changes before release |
| Backups | Check recent backup status and periodically verify restore procedures in a safe environment |
| Monitoring | Review errors, uptime, and alert delivery |
| Costs | Compare usage and billing against expected traffic and configured limits |
| Access | Remove access no longer needed and rotate credentials through the approved process |
| Data and privacy | Remove data no longer needed and revisit what telemetry is collected |
| User reports | Triage open issues and communicate significant incidents or fixes |

Set the cadence according to the product's risk and usage. A small project can start with a monthly review and an additional check after a risky release. Do not promise that backups are usable solely because a provider says they exist; restore readiness requires a verified process.

## 5. Week 11 shipping milestone

Assemble a short shipping packet for your learning project. Use actual evidence where available and label simulations clearly.

1. **Environment map:** identify local, staging, and production services; do not include secret values.
2. **Hosting note:** explain the hosting model and how a reviewed change reaches the deployed app.
3. **Domain and data plan:** identify who administers the domain, where production data lives, and who owns backup and migration decisions.
4. **Readiness checklist:** mark each item complete only when you have evidence; label unknowns and accepted risks.
5. **Monitoring and cost plan:** list the signals, alert destinations, usage limits, and responsible owner.
6. **Recovery note:** identify the known-good release, rollback trigger, and separate database-recovery considerations.
7. **Feedback and maintenance plan:** describe how users can report a problem safely and when maintenance reviews happen.
8. **Launch status:** record a real URL only if you actually deployed the app. Otherwise write “not deployed” and list the next safe step.

The point is not to pretend every project is production-ready. A clear “not yet” with a specific next action is better than an unsupported claim that the app is live, monitored, backed up, or recoverable.

## Key terms (add to your notes)

| Term | Meaning |
|---|---|
| **Launch decision** | A decision based on checks, remaining risks, owners, and response plans |
| **Feedback report** | A description of a user's goal, expected result, observed result, and reproduction evidence |
| **Triage** | Sorting reports by impact, risk, and evidence to decide what to do next |
| **Maintenance cadence** | A recurring schedule for reviewing the health and upkeep of a product |
| **Shipping packet** | A compact set of facts and plans that support a responsible release |

## Practice / Exercise (≈40 min): Complete your fictional shipping packet

**Goal:** Prepare a truthful launch decision for fictional StudySprint. Keep the exercise offline; do not edit a real DNS zone, hosting account, or production database.

StudySprint has a reviewed release and passes its main checks in staging. Its custom domain has not been configured, production database restore has never been rehearsed, and the owner has not confirmed alert delivery. A small group of invited testers can use a preview deployment with fictional data.

### Step 1: Choose a launch size and status (10 min)

Choose whether StudySprint is ready for public launch, a limited preview, or neither. List the evidence supporting your choice and the specific conditions required before expanding the audience.

**Completion check:** Your decision distinguishes what staging proved from what production readiness still requires.

### Step 2: Complete the shipping packet (15 min)

Use the eight sections in the milestone list. Mark the domain, restore, and alert items as unknown or incomplete unless the scenario gives evidence. Do not invent a public URL or a successful restore.

**Completion check:** Every claim is supported, simulated, or explicitly marked incomplete.

### Step 3: Write a safe feedback request (10 min)

Draft a short message for invited testers. Ask for reproducible behavior and device/browser details, and tell testers not to share passwords, codes, payment information, or private records.

**Completion check:** The message helps diagnose issues while minimizing sensitive data.

### Step 4: Name the next smallest action (5 min)

Choose one owner and one next step to resolve the highest-impact readiness gap. State what evidence will show that step is complete.

**Completion check:** The next step is specific and verifiable.

## Quiz (≈5 min)

1. What information should support a launch decision?
2. Why should a feedback report separate observations from suspected causes?
3. What makes a backup restore-ready?
4. Should a shipping packet say “deployed” if only staging was tested?
5. What should a user be told not to include in a feedback report?

### Answers

1. Checks and their evidence, remaining risks, owners, and response plans.
2. It prevents an unverified guess from steering diagnosis and repair.
3. A recovery process that has been verified in a safe environment, not merely a backup's existence.
4. No. State that the app is not deployed and name the next step.
5. Passwords, authentication codes, payment details, and unnecessary personal or private data.

## Notes

- Launch status and evidence:
- Known incomplete checks and risks:
- Feedback channel and privacy boundaries:
- Maintenance owner and cadence:
- Recovery plan and open questions:
- Next smallest action:

## Next

Week 12 shifts to advanced workflows and the capstone: applying the course practices to a complete product while staying honest about scope, evidence, and limits.
