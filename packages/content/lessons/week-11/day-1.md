# Week 11 · Day 1: Environments — Local, Staging, and Production

**Study time:** ~1.5 hrs  |  **Reading:** ~45 min  |  **Practice:** ~35 min  |  **Quiz + notes:** ~10 min

## What you'll learn today

- Why local, staging, and production environments exist
- Which settings and data should differ between environments
- Why production secrets must not be copied into development or staging
- How to plan a safe promotion from a local change to a live release
- How to document environment ownership and configuration without exposing values

---

## 1. What is an environment?

An **environment** is a configured place where an application runs. The same application may run locally during development, in a staging environment for release checks, and in production for real users.

| Environment | Main purpose | Typical data |
|---|---|---|
| **Local/development** | Build and test changes on a developer's machine | Fake or specifically approved development data |
| **Staging/preview** | Check a release candidate in a production-like setup | Synthetic or carefully controlled test data |
| **Production** | Serve real users | Real user data, protected under production controls |

These environments may run the same code, but they must not automatically share the same credentials, database, or permissions.

---

## 2. Keep boundaries clear

Environment separation reduces the chance that a test changes real data or that a development credential can reach a production service.

- Use separate databases or clearly isolated resources.
- Give each environment credentials scoped to only its own resources.
- Keep production credentials in the hosting provider's approved secret store.
- Use synthetic data for previews unless there is a documented, approved reason to do otherwise.
- Make the current environment visible to the people operating it without displaying secret values.
- Document which settings vary and who owns them.

Do not solve a configuration problem by copying a production `.env` file to a laptop or chat. Share variable names and safe placeholders when asking for help.

---

## 3. Promote changes deliberately

A release path can be described as:

```text
local change → review and tests → staging/preview check → production release
```

The path is not a guarantee of safety. Each step should have an owner and a clear check:

- Does the change match the reviewed diff?
- Did the relevant tests pass?
- Is the staging build using the intended non-production services?
- Are migrations or other one-time changes understood?
- Is there a way to monitor the release and return to a known-good version?

Small teams may not have a separate staging system. In that case, use an equivalent safe preview or test process and explicitly record what is missing. Do not treat “no staging” as “no need to check.”

---

## 4. Fictional example: StudySprint environments

| Setting | Local | Staging | Production |
|---|---|---|---|
| App URL | `http://localhost:3000` | Preview URL | Public domain with HTTPS |
| Database | Local demo database | Isolated test database | Managed production database |
| Email | Captured by local test tool | Test/sandbox mode | Approved transactional provider |
| Payment mode | No real charges | Provider test mode | Live mode, enabled only after review |
| Credentials | Local development values | Separate restricted values | Provider-managed production secrets |

This table documents **where** configuration belongs. It deliberately contains no actual credentials or secret values.

---

## 5. Keep an environment inventory

For each environment, record:

- purpose and owner,
- application version or release source,
- database and external services used,
- required variable **names** (not secret values),
- data type used (synthetic, test, or real),
- access and deployment permissions,
- backup, monitoring, and recovery notes.

Review the inventory when a new integration or environment is added. Remove obsolete entries so old instructions do not send a future change to the wrong service.

---

## Key terms (add to your notes)

| Term | Meaning |
|---|---|
| **Environment** | A configured place where an application runs |
| **Local/development** | An environment used to build and test changes |
| **Staging/preview** | A non-production environment for release checks |
| **Production** | The environment serving real users |
| **Promotion** | Moving a reviewed release candidate to the next environment |
| **Synthetic data** | Artificial data created for testing rather than copied from real people |
| **Configuration** | Settings that determine how an application behaves in an environment |

---

## Practice / Exercise (≈35 min): Draw an environment map

**Goal:** Plan fictional environment boundaries without using actual credentials or production data.

### Step 1: Fill in the environment table (10 min)

For StudySprint, list the local, staging, and production app location, database type, email mode, payment mode, and data type.

**Completion check:** Production services and credentials are separate; staging uses test/synthetic data.

### Step 2: List configuration names (8 min)

Write variable names the fictional app might need, such as `DATABASE_URL`, `MAIL_MODE`, and `PAYMENT_MODE`. Put `<provided-by-host>` in place of every value.

**Completion check:** You have names and purpose only—no secret values.

### Step 3: Define promotion checks (10 min)

Write one check for local, one for staging/preview, and one before production. Include a person or role responsible for each.

**Completion check:** Every step has an observable check and an owner.

### Step 4: Identify a boundary risk (7 min)

Choose a fictional risk, such as a staging build pointing to the production database. Describe one prevention and one detection step.

**Completion check:** Your response prevents or catches cross-environment access without copying real data.

### Final checklist

- [ ] I can explain local, staging, and production
- [ ] I know environments need separate resources and credentials
- [ ] I can describe a deliberate promotion path
- [ ] My inventory lists variable names, not values
- [ ] My preview plan uses synthetic or approved test data

---

## Quiz (answers at the bottom)

1. Why use separate local, staging, and production environments?
2. Should staging normally use a copy of the production `.env` file?
3. What kinds of data are appropriate for a staging exercise?
4. What is one check that belongs before promoting a release?
5. What should an environment inventory record about configuration?
6. If a team has no dedicated staging system, should it skip release checks?
7. Why document an owner for each promotion step?

<details>
<summary>Answers</summary>

1. To separate testing from real users and data, limit credential access, and catch configuration issues safely.
2. No. Each environment should have separate credentials stored through its approved mechanism.
3. Synthetic or specifically approved, controlled test data.
4. Examples: review the diff, run relevant tests, check the preview uses test services, or verify migration and rollback plans.
5. Required variable names and their purpose, not secret values.
6. No. Use an equivalent safe preview/test process and record what is missing.
7. Clear ownership makes it more likely that required checks happen and issues are handled.

</details>

---

## Your notes template

```text
Today I learned:
-
One setting that must differ between environments:
-
The owner of a release check:
-
One secret value I will never copy between environments:
-
```

**Tomorrow:** Compare static hosting, serverless platforms, and managed servers to choose an appropriate beginner deployment path.
