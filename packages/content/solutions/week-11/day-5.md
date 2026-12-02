# Worked solution: Week 11 · Day 5: Domains, HTTPS, and Production Data

This practice plans a fictional StudySprint domain and production database connection while reviewing a migration’s compatibility and recovery risks. This is one paper release gate; no real DNS, provider, or production database is accessed.

## Step 1: Plan the domain (8 min)

The domain owner or authorized administrator is responsible for any DNS change. They should consult the hosting provider’s current custom-domain instructions and confirm the exact DNS record type and intended target from the provider, rather than copying values from an old tutorial. The fictional domain is `learn.example.test`; I do not invent record values.

Before considering release, confirm that the hosting service recognizes the domain and that its certificate covers the intended name. Check that the app consistently uses HTTPS and that any HTTP-to-HTTPS redirect reaches the right destination without a loop. A reviewer should use the provider’s approved test or verification view and record the result. No real account or DNS zone is modified in this exercise.

## Step 2: Plan the database (9 min)

The database owner is the service owner role. The application credential should be limited to the required application operations and should not have broad administrative access. The connection value is configured in the production hosting secret store under a name such as `DATABASE_URL`; the actual connection string is not written in this plan.

Before launch, the owner verifies the provider’s simultaneous connection limit and the application’s connection-management approach. The team confirms the backup schedule, retention, access boundary, and the person responsible for a restore. A restore should be rehearsed on a safe non-production copy, not by experimenting on live data. These are checklist items to verify, not claims that a database has already been provisioned.

The team also records how it will detect connection pressure and who reviews the alert, so the limit is tied to an operational response.

## Step 3: Review a fictional migration (10 min)

Adding optional `weekly_goal` with a safe default may allow version A, which ignores the column, to continue operating while version B reads it. I would still ask whether the migration can be applied while both versions run, whether the default is valid for existing rows, and whether version B handles missing or unexpected values. The team should confirm rollout order and how failure is detected.

The missing recovery evidence is a verified production backup and a restore rehearsal; none is documented. Before release, the owner should confirm the backup includes the affected data and that recovery can meet the product’s needs. The migration should be tested on representative non-production data, and its effects and recovery approach reviewed. An application rollback would not necessarily undo the database change, so the two plans must be considered separately.

## Step 4: Write a release gate (8 min)

Do not proceed until the authorized domain administrator has checked the provider’s current DNS and HTTPS instructions; the exact domain and redirect behavior are verified in a safe test; and the production database owner confirms access scope and connection limits. Do not proceed with the migration until it has been reviewed and tested on representative non-production data, compatibility across application versions is understood, and backup and restore evidence is available.

The gate also names the restore owner and the person authorized to approve the release. If any item is unknown, record it as incomplete and delay or reduce scope rather than experimenting against production. The evidence should be a reviewable checklist or test record, not a pasted secret, private DNS screenshot, or live connection string. This is a paper gate only.

## What a strong answer shows

- DNS changes belong to an authorized domain owner using current provider instructions.
- Database credentials are least-privilege and remain out of notes.
- Migration compatibility is checked across mixed application versions.
- Backup and restore readiness require evidence, not an enabled checkbox.
- Release proceeds only when clear owners and checks exist.
