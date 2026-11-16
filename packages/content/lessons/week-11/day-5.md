# Week 11 · Day 5: Domains, HTTPS, and Production Data

**Study time:** ~1.5 hrs  |  **Reading:** ~45 min  |  **Practice:** ~35 min  |  **Quiz + notes:** ~10 min

## What you'll learn today

- How a domain name and DNS help route visitors to a hosted app
- Why HTTPS and certificate setup should follow provider instructions
- What to plan before connecting a production database
- Why schema migrations need review, backups, and a recovery plan
- How connection limits and environment separation affect a production database

---

## 1. Domain names and DNS

A **domain name** is a human-readable address. **DNS** records help direct that name to the relevant hosting service. In practice, connecting a domain usually involves:

1. Adding the domain in the hosting provider's control panel.
2. Following the provider's current instructions for the required DNS records.
3. Waiting for the change to take effect; timing can vary.
4. Confirming the provider has issued and attached an HTTPS certificate.
5. Checking the intended domain and redirect behavior in an authorized test.

DNS changes can affect traffic, email, and other services. Do not copy record values from an old tutorial or make changes to a domain you do not own or administer. Verify the exact records and expected effect with the provider and domain owner.

---

## 2. HTTPS is part of the production setup

Use the hosting provider's supported certificate and HTTPS process. Confirm:

- the certificate covers the intended domain,
- the app consistently uses HTTPS,
- redirects do not create loops,
- preview and staging domains are handled separately,
- any required domain-ownership verification is complete.

Do not share private DNS control-panel screenshots or credentials in an AI chat. When asking for help, redact account details and share only the relevant non-sensitive record type and error.

---

## 3. Treat the production database as a critical service

A production database stores live application data. Before connecting it:

- provision it separately from local and staging databases,
- restrict network and account access according to provider guidance,
- use a dedicated application credential with limited permissions,
- know how the provider handles backups, retention, and recovery,
- keep connection strings in the approved secret store,
- monitor connection counts and usage limits.

Managed databases reduce some operational work but do not remove the need to understand permissions, backups, migrations, costs, and recovery responsibilities.

---

## 4. Migrations change the data structure

A **migration** is a recorded change to a database schema. Letting an assistant “just change the schema” without a reviewed migration can leave environments inconsistent or make data difficult to recover.

Before a migration reaches production:

1. Review what schema changes and data transformations it performs.
2. Confirm it has been tested against representative non-production data.
3. Determine whether it is backward-compatible with the currently running app.
4. Plan the deployment order and how failure will be detected.
5. Verify an appropriate backup and restore plan exists.
6. Know whether rollback is safe; some data transformations cannot simply be undone.

Never experiment on production data to see what a migration does. Follow the database provider and project team's current procedure.

---

## 5. Connections, limits, and backups

Application instances use database connections. Too many simultaneous connections can make an app or database unavailable. Learn the provider's limits and the framework's connection-management recommendations. Do not copy a production connection string into local testing.

A backup is useful only if it includes the data needed and can be restored. For a production database, document:

- backup scope and schedule,
- retention and access,
- who owns recovery,
- how restoration is practiced in a safe environment,
- what loss window the product can tolerate.

---

## Key terms (add to your notes)

| Term | Meaning |
|---|---|
| **Domain** | A human-readable name used to reach a service |
| **DNS** | The system that maps domain names to service records |
| **DNS record** | A setting that helps route or verify a domain |
| **TLS certificate** | A credential that supports a protected HTTPS connection to a domain |
| **Production database** | The database used by the live application |
| **Migration** | A versioned change to database structure or data |
| **Connection limit** | A cap on simultaneous database connections |
| **Restore** | Returning backed-up data to a usable state |

---

## Practice / Exercise (≈35 min): Plan a fictional production connection

**Goal:** Build a checklist for connecting a fictional StudySprint domain and database. Do not change DNS or access any real provider.

### Step 1: Plan the domain (8 min)

Write the owner role, provider documentation to consult, DNS record type to confirm, HTTPS certificate check, and expected redirect behavior. Use `learn.example.test` as a fictional domain.

**Completion check:** You identify who is authorized to change DNS and do not invent record values.

### Step 2: Plan the database (9 min)

List the production database owner, application credential scope, secret-store location by name only, connection limit to verify, backup schedule to confirm, and restore owner.

**Completion check:** No connection string or credential value is written down.

### Step 3: Review a fictional migration (10 min)

```text
Migration plan (fictional)
- Add an optional `weekly_goal` column with a safe default.
- Application version A does not read the new column.
- Application version B reads it when present.
- No production backup or restore rehearsal is documented.
```

**Task:** List the compatibility questions and missing recovery evidence to resolve before release.

**Completion check:** You identify the backup/restore gap and ask how the migration behaves during mixed application versions.

### Step 4: Write a release gate (8 min)

Write a short “do not proceed until” list for the domain and migration. Include authorization, current provider instructions, test evidence, and recovery ownership.

**Completion check:** Your gate has clear evidence requirements and avoids production experimentation.

### Final checklist

- [ ] I can explain the role of domains and DNS
- [ ] I know to follow current provider instructions and confirm domain ownership
- [ ] I can describe production database boundaries and least-privilege access
- [ ] I know migrations require compatibility and recovery planning
- [ ] I can explain why a backup must have a tested restore plan
- [ ] I used only fictional names and did not access a provider or live domain

---

## Quiz (answers at the bottom)

1. What does DNS help do for a domain?
2. Who should approve a change to a real domain's DNS?
3. Why is a managed production database still an operational responsibility?
4. What is a migration?
5. Name two checks before a migration reaches production.
6. Why might a migration not be safely reversible?
7. Why is connection-limit awareness important?
8. What makes a backup plan credible?

<details>
<summary>Answers</summary>

1. It maps a domain name to service records used to route or verify the service.
2. The domain owner or authorized administrator, following the hosting/domain provider's current instructions.
3. Access, migrations, backups, connection limits, cost, monitoring, and recovery still require planning.
4. A recorded change to database schema or data.
5. Examples: review schema/data effects, test with representative non-production data, check compatibility, confirm backup and restore, and plan failure handling.
6. A data transformation may discard or rewrite information in a way that cannot be reconstructed by reversing the schema change.
7. Too many simultaneous connections can prevent the application or database from serving requests.
8. It identifies scope, schedule, retention, access, recovery owner, and a practiced restore in a safe environment.

</details>

---

## Your notes template

```text
Today I learned:
-
The authorized owner of a domain change:
-
The migration compatibility question I will ask:
-
The person responsible for restore readiness:
-
```

**Tomorrow:** Prepare a launch checklist covering quality, monitoring, logs, privacy, and performance basics.
