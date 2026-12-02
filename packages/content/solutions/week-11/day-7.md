# Worked solution: Week 11 · Day 7: Launch, Learn, and Keep It Healthy

This practice prepares a truthful shipping packet for fictional StudySprint’s preview and identifies the next readiness action. This is one responsible plan; your status should reflect the evidence actually available, not an assumed deployment.

## Step 1: Choose a launch size and status (10 min)

StudySprint is ready for a limited preview, not a public launch. The evidence is that the reviewed release passes its main checks in staging and invited testers can use a preview deployment with fictional data. A custom production domain is not configured, database restore has never been rehearsed, and alert delivery is unconfirmed. These unknowns prevent a responsible public-launch claim.

Before expanding the audience, confirm the domain and HTTPS configuration, practice a database restore in a safe environment, and verify that alerts reach the responsible owner. The team should also confirm monitoring and rollback responsibilities. A limited preview remains bounded to invited testers using synthetic data, with a clear way to report problems. If the preview cannot maintain its data boundary or user expectations, pause it rather than widening access.

## Step 2: Complete the shipping packet (15 min)

Environment map: local and staging use non-production resources; preview uses fictional data; production details remain unverified. Hosting note: the reviewed release reaches staging and preview, but production trigger and configuration need evidence. Domain/data plan: custom domain is not configured; production database owner and restore responsibility must be recorded. Readiness checklist: staging checks are supported; domain, alert delivery, and restore are incomplete.

Monitoring and cost plan: name the alert and billing owners, but mark actual alert delivery and usage thresholds as needing confirmation. Recovery note: the prior known-good application release exists; database recovery is not verified. Feedback and maintenance plan: invite testers to use a safe reporting channel, remove private content, and assign an issue owner. Launch status: limited preview only; not publicly deployed. No URL or successful restore is invented. Each item must be marked complete only when evidence exists.

## Step 3: Write a safe feedback request (10 min)

“Please try creating a weekly plan and reopening it in the preview. If something does not work, tell us what you were trying to do, what you expected, what happened instead, and the steps to reproduce it. Include your device and browser if relevant. Please do not send passwords, sign-in codes, payment information, private study records, or screenshots that show personal details. This is an invited preview using fictional data; the feature may change.”

This message asks for reproducible behavior and environment details without requesting sensitive content. It sets expectations about preview status and warns testers against sharing secrets or private records. The team should collect only the evidence needed to fix a problem and explain how reports are handled. If a report contains sensitive information, follow the approved process rather than forwarding it broadly.

## Step 4: Name the next smallest action (5 min)

The highest-impact next action is for the operations owner to schedule and document a database restore rehearsal using a safe non-production copy. Evidence of completion is a recorded restore result showing the expected sample data is available, plus any missing steps and a named recovery owner. No production data is changed during the rehearsal.

After that, the team can verify alert delivery and configure the domain with the authorized administrator. The immediate action is deliberately one step with one owner, not a broad request to “finish launch readiness.” If the restore fails, the owner documents the failure and the next safe recovery step before expanding the audience. A dated result gives reviewers a clear basis for deciding whether the preview can move forward.

## What a strong answer shows

- Preview readiness is distinguished from public launch readiness.
- The shipping packet marks unknown domain, restore, and alert items honestly.
- Feedback requests reproducible details while excluding sensitive data.
- The next action has an owner and observable evidence.
- No URL, deployment, restore, or alert success is invented.
