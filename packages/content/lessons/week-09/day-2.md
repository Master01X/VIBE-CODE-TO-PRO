# Week 9 · Day 2: Secrets Management and Dependency Safety

**Study time:** ~1.6 hrs  |  **Reading:** ~45 min  |  **Practice:** ~40 min  |  **Quiz + notes:** ~10 min

## What you'll learn today
- What a **secret** is and why hardcoded keys, passwords, and tokens are risky
- How to use **environment variables** and a local `.env` workflow with fictional example files only
- Why `.gitignore` matters for keeping secret-bearing files out of version control
- How to separate **development** and **production** secrets safely
- The proper response if a secret is exposed: **revoke/rotate** it and follow provider or team incident procedures
- How to assess whether a dependency is **real**, **maintained**, **pinned appropriately**, and checked with standard package-manager audit tools
- Why AI-invented or lookalike package names are a warning sign, without reproducing attack techniques

---

## Safety and boundaries

This lesson is **offline and fictional only**.

- Do **not** read real environment files, `.env` files from real projects, cloud dashboards, password managers, or credential stores.
- Do **not** use, paste, share, or test real API keys, passwords, tokens, certificates, or customer data.
- Do **not** run network scans, probe third-party systems, install packages from untrusted sources, or reproduce supply-chain attack techniques.
- Practice only with **fictional files** and **fictional package metadata** shown in this lesson or created locally as examples.
- If you discover a real exposed secret in your own work, stop using it, **revoke/rotate** it, and follow the provider or team incident procedure immediately. Do not post the secret to get help.

---

## 1. Secrets: what they are and why they must stay out of code

A **secret** is any value that grants access, proves identity, or unlocks sensitive capability. Common examples include API keys, database passwords, access tokens, signing keys, and webhook secrets.

**Never hardcode keys** (or any other secret) in source code, configuration committed to git, screenshots, issue comments, chat messages, or AI prompts. Hardcoded secrets are easy to copy, easy to forget, and hard to revoke once they spread into commit history, forks, logs, build artifacts, or backups.

Bad practice (fictional example — do not use):

```js
// BAD: secret hardcoded in source code
const PAYMENT_API_KEY = "example_live_key_ABC123_DO_NOT_USE";
```

Safer practice: load the value from the runtime environment and keep the real value outside the repository.

```js
// Better: read from an environment variable (fictional name)
const paymentApiKey = process.env.PAYMENT_API_KEY;

if (!paymentApiKey) {
  throw new Error("Missing PAYMENT_API_KEY environment variable");
}
```

This code does not contain the secret itself. It expects the environment to provide it.

---

## 2. Environment variables and `.env` files (fictional workflow)

An **environment variable** is a named value provided to a program by the environment it runs in (your shell, a local process manager, or a deployment platform). Programs read environment variables at runtime instead of storing secrets in source files.

A **`.env` file** is a local text file that stores environment-variable assignments for development tooling. It can be convenient, but it must be treated carefully:

- Keep `.env` files **local** and out of version control.
- Store only values appropriate for the environment (development values in development; production values in production systems).
- Share a **template** (often called `.env.example`) with placeholder names and fake example values, never real secrets.

Fictional example files:

```text
# .env.example (safe to commit: placeholders only)
PAYMENT_API_KEY=replace_with_payment_key
DATABASE_URL=replace_with_database_url
APP_ENV=development
```

```text
# .env (local only, fictional values for this lesson)
PAYMENT_API_KEY=fictional_dev_payment_key_000
DATABASE_URL=fictional_dev_database_url
APP_ENV=development
```

Even fictional-looking local files that represent secret storage should be ignored by git in real projects, because the next value someone adds might be real.

### Separate development and production secrets

**Development and production secrets must be separate.** A development key should only work in development systems; a production key should only work in production systems.

Why this matters:
- Limits blast radius: a leaked development value should not unlock production data or money movement.
- Supports safer testing: development systems can use sandbox/test modes and restricted permissions.
- Improves incident response: you can revoke or rotate one environment without breaking the other unnecessarily.
- Encourages least privilege: each environment gets only the access it needs.

| Environment | Purpose | Secret handling |
|---|---|---|
| Development | Local coding and testing | Use sandbox/test credentials, fictional data, and minimal permissions. Never reuse production secrets. |
| Staging/test (if used) | Pre-production verification | Separate credentials, restricted access, and clear ownership. |
| Production | Real users and real systems | Strongest controls, least privilege, monitored access, and provider/team-managed rotation procedures. |

---

## 3. `.gitignore`: keep secret-bearing files out of commits

**`.gitignore`** tells git which files or patterns it should not track. It is a key safety control, but not a complete one.

Common entries (illustrative):

```gitignore
# Environment and local secret files
.env
.env.*
!.env.example

# Local credentials or key material (examples)
*.pem
*.key
*.p12
```

Important limits:
- `.gitignore` only prevents **untracked** files from being added accidentally in normal workflows. If a secret was already committed, adding it to `.gitignore` later does **not** remove it from history.
- You still need careful review before committing (`git status`, `git diff --staged`, and pull request review).
- `.env.example` is the opposite case: it should contain names and placeholders only, so it may be intentionally committed.

**Rule of thumb:** treat version control as publishable unless you have a strong reason otherwise. If a value would be dangerous to post publicly, do not commit it.

---

## 4. If a secret is exposed: revoke/rotate and follow incident procedures

A secret is **exposed** when someone who should not have it may have seen or copied it — for example, committed to a repository, pasted into chat, included in a screenshot, sent in logs, or uploaded to an untrusted location.

The proper response is **not** "hide it and hope." Assume it may be compromised and act quickly:

1. **Stop further exposure.** Remove the secret from the immediate place if safe to do so (for example, delete it from a draft message or stop sharing a screen). Do not create extra copies.
2. **Revoke and/or rotate the secret.** **Revoke** means invalidate the old credential so it no longer works. **Rotate** means replace it with a new credential and update legitimate systems to use the new one. Follow the provider's recommended method.
3. **Follow provider or team incident procedures.** This may include using a provider dashboard or API to revoke keys, notifying the team/security owner, creating an incident record, and checking audit logs for misuse.
4. **Assess impact and clean up.** Determine what the secret could access, whether misuse occurred, and what systems must be updated. If it entered git history, follow your team's approved history-remediation and communication process.
5. **Prevent recurrence.** Add or fix `.gitignore`, use placeholders/templates, reduce permissions, and improve review checks.

> **Important:** Exact steps vary by provider and organization. Always follow the **provider/team incident procedures** that apply to your environment. In this course, discuss and document the response; do not use or rotate real credentials.

### Recap: the accounts that hold your secrets (from Week 4 Day 3)

Secrets are only as safe as the accounts that create and store them. Before you add production keys, repeat the account check-up from Week 4 Day 3:

- **Email first:** it resets every other account, so it needs a unique password and two-factor sign-in.
- **Two-factor sign-in everywhere:** code hosting, hosting, AI tools and service dashboards. Prefer passkeys or an authenticator app, and keep recovery codes offline, never in the project.
- **Narrow, expiring tokens:** one project, the fewest permissions, an expiry date and a purpose name. Delete tokens you no longer use.
- **Private by default:** a public repository exposes every commit. Check the history before making one public.
- **Committed means exposed:** a secret that reached Git history is revoked or rotated first, as in the steps above, even if the file was later deleted.

---

## 5. Dependency safety: assess before you trust

A **dependency** is third-party code your project uses (a library, package, framework, or tool). Dependencies save time, but they also become part of your application's behavior and risk surface.

Before adding or updating a dependency, assess whether it is real, maintained, pinned appropriately, and checked with standard package-manager audit tools.

### Is it real?

- Confirm the **exact package name** and publisher/owner from official package-manager metadata.
- Read the description, repository link, homepage, and README to verify it matches the intended purpose.
- Be cautious with vague descriptions, missing source links, or packages that closely resemble a well-known name.

### Is it maintained?

- Check recent release activity, issue/maintenance signals, and whether documentation matches current usage.
- A package with no clear ownership or long-abandoned maintenance may be risky, especially for security-sensitive features.
- "Maintained" does not mean "perfect," but it does mean there is evidence someone is responsible for it.

### Is it pinned appropriately?

**Pinning** means specifying dependency versions in a controlled way so builds are predictable.

- Use lockfiles and version constraints intentionally so the team can reproduce installs.
- Understand the difference between broad ranges and exact versions in your ecosystem, and choose based on project policy.
- Review updates before adopting them, especially major or security-sensitive changes.

### Is it checked with standard package-manager audit tools?

Standard package managers provide audit/verification commands (for example, dependency audit or vulnerability reporting features). Use the tools appropriate to your ecosystem and organization to:

- identify known vulnerabilities in installed dependency trees,
- review severity and applicability,
- update or replace affected packages according to project policy.

In this lesson's exercise, you will **inspect fictional package metadata and fictional audit output only**. Do not run scans against third-party services.

### AI-invented or lookalike package names: warning sign

AI tools can sometimes suggest package names that do not exist, are outdated, or look similar to legitimate packages. A **lookalike** name may differ by one character, prefix/suffix, or spelling. Treat these as a **warning sign**:

- Stop and verify the package's identity in official metadata.
- Compare the exact name to the one used in trusted documentation.
- Check publisher, repository, and purpose before trusting it.
- Do not install a package just because an AI response or autocomplete suggested it.

This is a caution about verification, not an instruction to create, test, or reproduce malicious packages.

---

## 6. Worked examples (fictional)

### Example A: Review a fictional project snippet

```text
project-demo/
  app.js
  .env
  .env.example
  .gitignore
```

```js
// app.js (fictional)
const dbUrl = "fictional_database_url_with_password"; // BAD: written in the code
```

```gitignore
# .gitignore (fictional)
node_modules/
```

**Findings:**
- `app.js` hardcodes a database URL with credentials — this must be removed and replaced with an environment-variable lookup.
- `.env` is not listed in `.gitignore` — risky, because secret-bearing local files could be committed.
- If a real credential was ever committed, removing it from current files is not enough; it must be revoked/rotated and team/provider incident procedures followed.

**Safer fix (fictional):** read `process.env.DATABASE_URL`, add `.env` patterns to `.gitignore`, keep `.env.example` with placeholders only, and use separate development/production secrets.

### Example B: Review fictional package metadata

```json
{
  "name": "requset-logger",
  "version": "0.1.0",
  "description": "Fast logging helper",
  "publisher": "unknown-user-771",
  "repository": "",
  "lastPublish": "2021-03-04",
  "weeklyDownloadsNote": "not provided"
}
```

**Assessment:**
- **Real/identity:** suspicious. The name looks like a misspelling of a common package name (`request-logger`) — a lookalike warning sign.
- **Maintained:** weak signal. Last publish date is old and no repository is provided.
- **Pinned appropriately:** cannot judge from this alone; project lockfile/policy would matter.
- **Audit/tools:** before trusting any dependency, check with standard package-manager audit tools and verify official metadata.

**Decision:** do not trust based on this metadata. Verify the intended package name and source through official documentation and package-manager records.

### Example C: Fictional audit output

```text
$ package-manager audit (fictional output)

found 2 vulnerabilities (1 moderate, 1 high)
- moderate: example-parser < 2.3.1 (prototype pollution advisory, fictional)
- high: demo-auth-helper < 1.4.0 (token validation issue, fictional)

recommendation: review advisories, update to patched versions per project policy
```

**How to read this:** the tool reports known issues in a dependency tree. The next step is to assess whether the vulnerable packages are actually used, identify patched versions, update/pin according to policy, and re-check. This is fictional output for learning; use your project's real, approved tools and process in real work.

---

## Key terms (add to your notes)

| Term | Meaning |
|---|---|
| **Secret** | A value that grants access or proves identity (e.g., API key, password, token) and must be protected |
| **Environment variable** | A named value provided to a program by its runtime environment |
| **`.env` file** | A local file that stores environment-variable assignments, typically for development; should not be committed when it contains secrets |
| **`.env.example`** | A safe template showing required variable names with placeholder values |
| **`.gitignore`** | A git configuration file that tells git which untracked files/patterns to ignore |
| **Hardcoded secret** | A secret written directly into source code or committed configuration |
| **Revoke** | Invalidate a credential so it can no longer be used |
| **Rotate** | Replace a credential with a new one and update legitimate systems to use it |
| **Incident procedure** | The provider/team-defined steps for responding to security events such as secret exposure |
| **Dependency** | Third-party code a project relies on (library/package/tool) |
| **Package metadata** | Information about a package such as name, version, publisher, repository, and release history |
| **Pinning** | Specifying dependency versions/constraints (often with lockfiles) for predictable, reviewable installs |
| **Package-manager audit tool** | A standard tool provided by a package ecosystem to check dependencies for known vulnerabilities or issues |
| **Lookalike package** | A package whose name closely resembles a legitimate one; a warning sign that requires verification |

---

## Practice / Exercise (≈35 min): offline secrets and dependency review

**Goal:** Practice spotting secret-handling mistakes and evaluating dependency safety using only fictional files and package metadata. Do **not** read real environment files, use credentials, run network scans, or target third parties.

### Step 1: Create a fictional project snapshot (8 min)

In your notes (or a temporary local scratch area you will not commit), write these fictional files:

```text
app.js
  const apiKey = "fictional_live_key_123";
  const mode = process.env.APP_MODE;

.env
  APP_MODE=development
  MAIL_TOKEN=fictional_mail_token_abc

.env.example
  APP_MODE=development
  MAIL_TOKEN=replace_with_mail_token

.gitignore
  node_modules/
```

**Task:** List every secret-management problem you can find.

**Completion check:** you identified at least: hardcoded key in `app.js`, `.env` not ignored, and the need to keep `.env.example` placeholder-only.

### Step 2: Write a safe fix plan (8 min)

For each problem from Step 1, write the fix:
- How should the code obtain the secret?
- Which files should be committed, and which must stay local?
- What `.gitignore` entries would help?
- How would you separate development and production secrets?

**Completion check:** your plan removes hardcoded secrets, uses environment variables, protects `.env`, and states that dev/prod secrets are separate.

### Step 3: Exposure response drill (7 min)

Imagine this fictional incident: "A teammate accidentally pasted the contents of `.env` into a public chat."

Write a short response checklist including:
1. Immediate containment step
2. Why you must **revoke/rotate** the exposed secret
3. Who/procedure to follow (provider or team incident procedures)
4. What to verify after rotation (impact, audit/log review as applicable)
5. One prevention improvement

**Completion check:** your response prioritizes revocation/rotation and provider/team procedures, not secrecy-by-hope.

### Step 4: Assess fictional package metadata (12 min)

Review these fictional candidates for a "date formatting" need:

```text
Package A: date-format-lite
  version: 3.2.1
  publisher: clear-source-tools
  repository: https://example.invalid/clear-source-tools/date-format-lite
  lastPublish: 2026-10-01
  description: Format and parse dates
  notes: lockfile update reviewed in PR; audit: no known issues (fictional)

Package B: date-formatt-lite
  version: 0.0.4
  publisher: new-user-quick
  repository: (none)
  lastPublish: 2020-01-12
  description: fast date lib
  notes: suggested by an AI snippet; name similar to Package A

Package C: timekit-pro
  version: 1.9.0
  publisher: timekit-team
  repository: https://example.invalid/timekit-team/timekit-pro
  lastPublish: 2025-11-20
  description: Date/time utilities
  notes: audit (fictional): 1 high severity issue in 1.9.0, patched in 1.9.2
```

For each package, record:
- Real/identity confidence and any lookalike warning signs
- Maintenance signals
- Pinning/audit considerations
- Your recommendation (adopt, investigate further, or avoid) with reason

**Completion check:** you flagged Package B as a lookalike/warning sign, recognized Package C needs a patched version and policy review, and treated audit/metadata as evidence.

### Use the Secrets Scanner

1. Open **Secrets Scanner** from the app's Tools tab and scan only the fictional example files from this exercise.
2. Review each finding and explain why real secrets must stay out of source, logs, and commits.

### Final checklist
- [ ] I can explain why secrets must never be hardcoded
- [ ] I can describe how environment variables, `.env`, `.env.example`, and `.gitignore` work together
- [ ] I can state that development and production secrets must be separate
- [ ] I can describe the exposure response: revoke/rotate and follow provider/team incident procedures
- [ ] I can assess fictional dependency metadata for identity, maintenance, pinning, and audit checks
- [ ] I treated AI-invented or lookalike package names as warning signs
- [ ] I used only fictional files/package metadata and no real credentials, network scans, or third-party targeting

---

## Quiz (answers at the bottom)

1. Why is hardcoding an API key in source code risky, even in a private repository?
2. What is the difference between `.env` and `.env.example`?
3. Why is `.gitignore` necessary but not sufficient for secret protection?
4. Why should development and production secrets be separate?
5. If a secret is exposed, what are the two core actions you must take immediately as part of response?
6. Name three signals you would check to assess whether a dependency is trustworthy.
7. An AI suggests installing `date-formatt-lite`, which looks very similar to `date-format-lite`. What should you do?

<details>
<summary>Answers</summary>

1. Because the secret can spread into commit history, forks, logs, screenshots, build artifacts, or shared copies. Anyone with present or future access may be able to use it, and removing it from current code does not undo past exposure.
2. `.env` is a local file that may contain environment-specific values and must be kept out of version control when it holds secrets. `.env.example` is a safe template with variable names and placeholders that can be committed to show required configuration.
3. `.gitignore` helps prevent untracked secret files from being added, but it does not remove secrets already committed, does not protect against manual sharing/logging, and does not replace review, rotation, or incident procedures.
4. Separate secrets limit blast radius, enforce least privilege, prevent test activity from affecting real systems, and allow one environment's credentials to be revoked/rotated without unnecessarily disrupting another.
5. Revoke and/or rotate the exposed secret so the old value no longer works, and follow the provider or team incident procedures for containment, investigation, and cleanup.
6. Examples: exact package identity/name and publisher, repository/source and maintenance/release activity, version pinning/lockfile practices, and results from standard package-manager audit tools (plus documentation/purpose fit).
7. Treat it as a lookalike warning sign: do not install blindly. Verify the exact intended package name, publisher, repository, and purpose using official package-manager metadata and trusted documentation before taking any action.

</details>

---

## Your notes template

```text
Today I learned:
-
Why hardcoded secrets are dangerous:
-
How I will keep local secrets out of git:
-
If a secret is exposed, I will:
  1.
  2.
  3.
Development vs production secrets (difference):
-
Dependency safety checks I will use:
- real/identity:
- maintained:
- pinned appropriately:
- audit tool check:
Lookalike/AI-invented package warning signs:
-
Something I'm still unsure about:
-
```

**Tomorrow:** Input validation and safe handling — checking untrusted input at the boundary, rejecting or sanitizing unsafe data, and preventing common mistakes before they reach sensitive logic.
