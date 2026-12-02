# Worked solution: Week 11 · Day 3: Deploy from Git — Releases, Previews, and CI

This practice lays out a fictional StudySprint release path with review, CI, preview, and production boundaries. This is one careful pipeline; actual triggers, permissions, and checks depend on the repository and hosting provider.

## Step 1: Draw the stages (8 min)

The developer makes a scoped change and opens a pull request. CI automatically runs the agreed checks and build. A preview is created for the pull request using synthetic data and non-production configuration. A human reviewer inspects the full diff and preview. After approval, an authorized person merges the change, and the protected release branch triggers production deployment according to the documented policy. The release owner checks health and key user journeys afterward.

The automated stages are CI and preview creation; review, approval, and production release are human-controlled in this example. Production is not triggered by an unreviewed change. If a team chooses automatic production after merge, it should document branch protections, required reviews, and rollback ownership first. The pipeline should name the branch or release event that can affect live users so a contributor can tell what their action will trigger.

## Step 2: Choose CI checks (8 min)

Linting can catch suspicious or disallowed code patterns, but it cannot prove the feature behaves correctly. A focused test can verify a study-plan journey under defined cases, but cannot cover every user or production condition. A build check can show the app can be prepared for delivery under CI’s environment, but does not prove secrets or production configuration are correct.

A type check is another useful choice: it can catch some mismatches between values and expected shapes, but not whether a business rule is the right one. I would choose lint, focused tests, and build for a starter pipeline, then report exactly which ran. CI gives reviewers evidence, not a guarantee of security or reliability. A failed check remains visible for diagnosis; it should not be hidden by weakening the test without a reason.

## Step 3: Mark environment boundaries (10 min)

Preview uses an isolated test database, test email mode, and synthetic learner data. Its required configuration is listed by name, with values represented only as `<provided-by-host>`. It must not receive production secrets or permission to write production data. Production uses its own managed database, approved mail configuration, and real user data under production access controls.

The hosting provider’s approved secret store is the planned source for secret values in each environment. Variable names can be shared in documentation, but values cannot. I would verify the preview’s actual resource scope before allowing it to run. The review should also confirm whether preview data is retained and who can access it. A preview URL is still a hosted environment, so synthetic data and scoped permissions matter.

## Step 4: Add ownership and recovery (9 min)

An authorized deployment or security reviewer owns review of workflow permission changes. The release owner approves production deployment after required checks and the pull request review are complete. The rollback procedure is documented in the team’s release or operations notes and names who can perform it, what known-good release to restore, and how to confirm service recovery.

Database migrations need a separate recovery consideration because rolling back application code may not undo data changes. The owner checks compatibility and backup/restore readiness before production. If a permission change or migration has no clear reviewer or recovery path, the pipeline pauses for clarification. This assigns responsibility for consequential steps instead of assuming that CI or a hosting platform makes the release decision.

## What a strong answer shows

- Automatic checks and human approval points are clearly distinguished.
- Preview is separate from production in credentials, data, and services.
- CI checks are described as limited evidence, not a guarantee.
- Production trigger, reviewers, and secret storage are documented.
- Rollback includes a named owner and separate data-change considerations.
