# Worked solution: Week 11 · Day 4: Production Environment Variables and Secrets

This practice creates a fictional StudySprint secret inventory and rewrites unsafe release instructions. This is one safe plan; real provider steps must be checked in current official documentation by an authorized owner.

## Step 1: List required settings (8 min)

The fictional app needs `DATABASE_URL` for the database connection, `MAIL_API_KEY` for the mail service, `APP_ENV` for the environment label, and `PUBLIC_APP_URL` for the public application address. `DATABASE_URL` and `MAIL_API_KEY` are secret values and must stay in the approved production secret store. `APP_ENV` is a non-secret setting such as “production.” `PUBLIC_APP_URL` is not a credential, though it must still be correct and should not reveal a private internal address.

I document names and purpose, not actual values. A placeholder such as `<configured-in-secret-store>` is safe because it cannot authenticate to a service. Production and preview must each have separate values for secret-bearing settings, with preview using an isolated database and test mail credentials. The example uses no real domain, database endpoint, or credential.

## Step 2: Assign owners and scope (10 min)

`DATABASE_URL` is owned by the database/service owner, scoped to the production database and the minimum application operations needed. `MAIL_API_KEY` is owned by the mail service owner and should have send-only permissions if supported. Each belongs to the production environment and is configured in the hosting provider’s approved secret store. I leave the value blank or write `<configured-in-secret-store>`.

The preview environment has its own restricted database connection and mail test credential, managed by the deployment owner. No production secret is copied into preview or local development. The inventory records owner role, purpose, environment, permission scope, and rotation process without storing values. If an owner or permission boundary is unclear, the release is not ready for that setting until the responsible person confirms it.

## Step 3: Review a fictional release note (9 min)

The instruction to copy the local `.env` file into the repository is unsafe because it may contain working credentials. Replace it with: configure each required value through the hosting provider’s approved secret store, and commit only a placeholder-only template. The instruction to print `DATABASE_URL` at startup is unsafe because logs could expose the full connection string. Replace it with: log whether the setting is present and a safe error category, never its value.

Using one mail credential for preview and production is also unsafe because test activity could reach production resources and a leak would affect both environments. Use separate restricted credentials and label the environments clearly. Before changing actual settings, verify the provider’s current setup instructions and review access. The rewritten note avoids secret values and does not rely on obscurity or log cleanup.

## Step 4: Write an exposure response (8 min)

First, stop further sharing and do not copy the key into another message or report. Treat it as compromised even if the draft ticket was not sent, because the possibility of exposure must be assessed through the approved process. The credential owner revokes or rotates it using the provider/team procedure, then updates legitimate systems with the replacement through the secret store.

Notify the responsible service owner or incident contact with the location and time of exposure, without repeating the value. Follow the team’s process to review scope and relevant audit records. If the ticket or logs may contain the value, ask the owner to handle cleanup and communication according to policy. Finally, add a prevention step such as ticket redaction review. This is a fictional drill; no key is copied, reused, or rotated.

## What a strong answer shows

- Configuration names and secret values are treated differently.
- Each secret has an owner, purpose, environment, and minimum permission scope.
- Unsafe file copying, secret logging, and credential reuse are corrected.
- Exposure response prioritizes stopping, revoking/rotating, and reporting.
- No real credentials or private URLs are included.
