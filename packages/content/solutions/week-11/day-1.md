# Worked solution: Week 11 · Day 1: Environments — Local, Staging, and Production

This practice maps fictional StudySprint environments, their configuration names, release checks, and one boundary risk. This is one safe plan; your environment design can differ as long as non-production resources and credentials stay separate.

## Step 1: Fill in the environment table (10 min)

Local development runs on a developer’s machine with a local demo database, captured email rather than live delivery, and no real payment processing. It uses fictional or approved development data. Staging is a hosted preview with an isolated test database, email sandbox, and payment test mode, using synthetic data. Production uses the public HTTPS application, managed production database, approved transactional email service, and live payment mode only after explicit release review; it contains real user data under production controls.

These are illustrative service roles, not specific provider choices. The important distinction is that a staging build must not point at the production database or use production credentials. Each environment has a defined owner and access boundary. If the team has no separate staging platform, it still needs an equivalent safe preview process and must document what is missing rather than treating local testing as proof of production readiness.

## Step 2: List configuration names (8 min)

For each environment, the inventory can list `DATABASE_URL`, `MAIL_MODE`, `MAIL_API_KEY`, `PAYMENT_MODE`, and `APP_URL`. `DATABASE_URL` and `MAIL_API_KEY` are secret-bearing configuration names; their values stay in the appropriate environment’s approved configuration store. `MAIL_MODE` and `PAYMENT_MODE` identify behavior such as captured, sandbox, or live, and `APP_URL` is a public application address if it is not private.

For every value I write `<provided-by-host>`, not a working credential or private URL. The inventory says what each setting is for and which environment owns it, but never copies local `.env` contents into staging or production. The same variable name can have different environment-specific values; the value itself is not shared. This gives another operator enough structure to configure the app safely without seeing a secret.

## Step 3: Define promotion checks (10 min)

For local development, the developer checks the focused tests and confirms the change behaves with fake data. For staging, the reviewer checks that the preview uses the isolated database and test email/payment modes, then exercises the critical journey with synthetic data. Before production, the release owner reviews the exact diff, confirms required checks and migration/recovery plans, and verifies that production settings exist without exposing their values.

Each check has an owner and an observable result. A test passing locally does not prove that the hosted preview uses the right services, and a successful deployment does not by itself prove a user journey works. If any check is not run, it remains explicitly incomplete. Promotion is deliberate: local change, review and tests, staging check, then an approved production release.

## Step 4: Identify a boundary risk (7 min)

A fictional risk is that a staging build accidentally points to the production database. Prevention: assign staging its own restricted connection configuration and make the environment identifier visible to operators without displaying secret values. Review the staging configuration names and access scope before promotion.

Detection: use a synthetic staging record and confirm it appears only in the isolated test database, while a safe deployment check confirms the configured environment is staging. Do not query or change real production data to test this. If there is uncertainty about which database a preview reaches, stop the test and ask the service owner before continuing. This approach both reduces the chance of cross-environment access and helps detect it without copying production data to a laptop.

## What a strong answer shows

- Local, staging, and production have distinct purposes, resources, and data.
- Configuration names are documented without secret values.
- Promotion checks have owners and observable outcomes.
- Staging and production credential boundaries are explicit.
- A cross-environment risk has both prevention and detection steps.
