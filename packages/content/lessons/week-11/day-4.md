# Week 11 · Day 4: Production Environment Variables and Secrets

**Study time:** ~1.5 hrs  |  **Reading:** ~45 min  |  **Practice:** ~35 min  |  **Quiz + notes:** ~10 min

## What you'll learn today

- How production configuration differs from local development configuration
- Where production secret values belong and who should have access
- How to document required variable names without exposing values
- How to avoid leaking secrets through source control, build logs, screenshots, and AI chats
- What to do if a production secret is accidentally exposed

---

## 1. Configuration has names and values

Applications often read configuration such as database connection details, mail-provider credentials, or payment mode at runtime.

- A **variable name** describes what the app expects, such as `DATABASE_URL`.
- A **secret value** grants access and must be protected.
- A **placeholder** documents the expected shape without being a working credential.

It is safe to document names and purpose when needed. Never include a real production value in a committed file, pull request, screenshot, support ticket, or AI prompt.

Example documentation:

```text
DATABASE_URL — production database connection; configured in the hosting secret store
MAIL_API_KEY — transactional mail credential; configured by the service owner
```

This explains the configuration without disclosing any values.

---

## 2. Use the hosting provider's secret store

Production secrets belong in the hosting platform's approved environment-variable or secret-management feature, following its current documentation.

- Add only the values required by the deployed application.
- Limit who can view or change them.
- Scope secrets to the right environment and service.
- Avoid printing values in build or runtime logs.
- Do not expose server-only secrets in browser-delivered code.
- Use separate staging and production credentials.
- Rotate credentials through the provider/team process when ownership changes or exposure is suspected.

Provider interfaces differ; do not assume an AI's remembered dashboard steps are current. Verify the selected provider's official guide before making a real change.

---

## 3. Use least privilege and clear ownership

Give each credential only the permissions the service needs. A website that only sends transactional email should not receive administrative access to every account in the provider.

For each production secret, document:

| Inventory field | Example (no secret value) |
|---|---|
| Name | `MAIL_API_KEY` |
| Purpose | Send approved account notifications |
| Environment | Production |
| Owner | Service owner role |
| Permission scope | Send-only, if the provider supports it |
| Rotation/recovery | Provider/team procedure reference |

Do not store the actual value in this inventory.

---

## 4. Prevent accidental exposure

- Keep local secret files ignored by version control and use placeholder-only templates.
- Review staged changes and workflow files before committing.
- Do not place values in source code, examples, issue comments, screenshots, or chat messages.
- Configure logs to avoid recording authorization headers, passwords, tokens, or full connection strings.
- Keep secrets server-side; frontend code and browser storage are visible to users.
- If a secret is pasted or committed, treat it as compromised and follow provider/team incident procedures to revoke or rotate it.

Removing a value from the current file does not make an exposed credential safe again. If it entered repository history or logs, follow the approved response process.

---

## 5. Fictional release checklist

For a fictional StudySprint production release:

```text
Required names: DATABASE_URL, MAIL_API_KEY, APP_ENV
Values: configured through the approved hosting secret store
Staging: separate database and mail test credentials
Production access: limited to named operational roles
Logs: must not include secret values
Owner: service owner reviews access and rotation procedure
```

The checklist records the release requirements without revealing the credentials themselves.

---

## Key terms (add to your notes)

| Term | Meaning |
|---|---|
| **Environment variable** | A named runtime configuration value |
| **Secret store** | A protected service for storing and providing sensitive configuration |
| **Least privilege** | Giving a person or service only the access needed for its work |
| **Server-only secret** | A credential that must remain in trusted server-side runtime, never browser code |
| **Rotation** | Replacing a credential and updating legitimate services to use the replacement |
| **Exposure** | A situation where an unauthorized person or system may have accessed a secret |

---

## Practice / Exercise (≈35 min): Plan production configuration safely

**Goal:** Build a fictional configuration inventory using names and placeholders only.

### Step 1: List required settings (8 min)

For StudySprint, list names for its database, mail service, environment label, and public application URL. Mark which values are secrets and which are not.

**Completion check:** You include no working credentials or private real URLs.

### Step 2: Assign owners and scope (10 min)

For each secret name, record purpose, environment, owner role, and minimum permission needed. Leave the value blank or write `<configured-in-secret-store>`.

**Completion check:** Every secret has an owner and belongs to a specific environment.

### Step 3: Review a fictional release note (9 min)

```text
Release note says:
- Copy the local .env file into the repository so the host can read it.
- Print DATABASE_URL when the app starts to make debugging easier.
- Use the same mail credential in preview and production.
```

**Task:** Identify each unsafe instruction and rewrite it as a safe alternative.

**Completion check:** Your revision uses a secret store, separate credentials, and logs that do not reveal values.

### Step 4: Write an exposure response (8 min)

Fictional situation: a production key was accidentally pasted into a draft support ticket. Write the first actions using the provider/team process.

**Completion check:** You stop further sharing, treat it as compromised, revoke/rotate via approved procedures, and notify the responsible owner. Do not copy or reuse any actual key.

### Final checklist

- [ ] Production secret values are not in Git, logs, frontend code, or AI chats
- [ ] Each secret has an owner, purpose, environment, and minimum scope
- [ ] Staging and production credentials are separate
- [ ] Provider instructions are checked before changing real settings
- [ ] Exposure is handled by revocation/rotation and incident procedure

---

## Quiz (answers at the bottom)

1. What is the difference between a configuration variable name and its secret value?
2. Where should production secret values be configured?
3. Why should a frontend never receive a server-only secret?
4. Name two fields to include in a secret inventory without recording the value.
5. Why should preview and production use separate credentials?
6. If a key is removed from a file after being committed, is the incident automatically resolved?
7. What is the first principle when an exposure is suspected?

<details>
<summary>Answers</summary>

1. The name describes what the app expects; the value grants access and must be protected.
2. In the hosting provider's approved secret store/environment configuration, following current provider guidance.
3. Browser-delivered code is visible to users and cannot safely hold privileged credentials.
4. Examples: purpose, environment, owner, permission scope, and rotation procedure.
5. It reduces blast radius and prevents preview/testing activity from reaching production resources.
6. No. Treat the credential as compromised and follow the provider/team revoke or rotate and incident procedures.
7. Stop further exposure and treat the secret as compromised; do not paste it again.

</details>

---

## Your notes template

```text
Today I learned:
-
A production variable name I need to document:
-
Where its value should be configured:
-
The role that owns it:
-
```

**Tomorrow:** Connect a domain safely and understand DNS, HTTPS, production databases, migrations, and backups.
