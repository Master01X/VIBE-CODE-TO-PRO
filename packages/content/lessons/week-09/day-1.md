# Week 9 · Day 1: Safe AI Context — What Never to Share and How to Redact

**Study time:** ~1.5 hrs  |  **Reading:** ~45 min  |  **Practice:** ~35 min  |  **Quiz + notes:** ~10 min

## What you'll learn today

- What **never** to share with an AI or paste into chats (secrets, credentials, private/customer data, payment details, and confidential data)
- How to **redact** API keys, tokens, passwords, private/customer data, `.env` values, payment details, and confidential data
- Why to use **placeholders** and **fake sample data** instead of real values
- What to do if a secret was **exposed**: treat it as compromised and follow provider/team rotation and incident procedures
- What **useful safe context** can be shared (spec, relevant sanitized files/errors, expected vs actual, constraints, official docs)
- How to apply a **redaction checklist** and respect clear **safety boundaries**
- When to stop and escalate rather than guessing

---

## 1. Why this matters

AI assistants are helpful for reasoning, debugging, and drafting. But chats, logs, and shared context can be stored, logged, or reviewed depending on the tool and settings. Even in trusted environments, treating every prompt as potentially shareable is the safest habit.

**Golden rule:** *If you wouldn't paste it on a public forum, don't paste it into an AI chat.* When in doubt, **redact, substitute, or omit**.

> **Important:** This lesson uses **fictional examples only**. Do not use real secrets, run network calls, or test against third-party targets as part of this practice.

---

## 2. What never to share

The following categories must **never** be pasted into AI chats in their raw form:

| Category | Examples (never share raw) | Safe alternative |
|---|---|---|
| **API keys & tokens** | `sk-live-...`, `ghp_...`, `AKIA...` | `API_KEY_PLACEHOLDER` or `FAKE_EXAMPLE_KEY_12345` |
| **Passwords & auth secrets** | Login passwords, session tokens, refresh tokens, signing secrets | Describe the auth flow without values; use placeholders |
| **`.env` values** | Contents of `.env`, `.env.local`, service credentials | Share variable names only (e.g. "using `DATABASE_URL`") or redacted structure |
| **Private or customer data** | Emails, addresses, phone numbers, SSNs, customer records, PII/PHI | Use anonymized/fake data (e.g. `alex.lee@example.test`) |
| **Payment details** | Card numbers, CVVs, bank details, billing tokens | Omit entirely; describe the issue generically |
| **Confidential data** | Internal docs, unreleased specs with sensitive details, proprietary secrets | Share only the non-sensitive parts or a sanitized summary |
| **Certificates/keys** | Private keys, SSH keys, TLS certs, keystore files | Never paste; describe the error without the key material |

---

## 3. How to redact safely

Redaction means removing or replacing sensitive values while keeping enough context for the AI to help.

### Principles
1. **Substitute, don't truncate carelessly.** Replace with clear placeholders like `<YOUR_API_KEY>`.
2. **Keep structure.** Share error shapes and formats without values (e.g. show header names, not tokens).
3. **Sanitize files.** If sharing a config snippet, replace all secrets with placeholders and remove comments that reveal internal paths if sensitive.
4. **Use fictional examples.** For practice, invent fake data that looks realistic but is clearly fictional.
5. **Assume exposure.** If a secret was pasted/shared by mistake, treat it as **compromised**.

### Worked redaction example

**Before (unsafe):**
```env
STRIPE_SECRET_KEY=sk_live_abcd1234efgh5678
DATABASE_URL=postgres://admin:RealPassword123@db.internal.company.com:5432/prod
CUSTOMER_EMAIL=jane.doe@realcustomer.com
```

**After (safe):**
```env
STRIPE_SECRET_KEY=<STRIPE_SECRET_KEY_PLACEHOLDER>
DATABASE_URL=<DATABASE_URL_PLACEHOLDER>
CUSTOMER_EMAIL=alex.lee@example.test  # fictional
```

**Safe question to ask AI:**  
*"I'm getting a 401 when calling the payments API. The error is: `Invalid API key provided`. I'm using an env var named STRIPE_SECRET_KEY from my local config. What are common causes and safe debugging steps I should try?"*

Notice: variable name and error shape are shared, values are omitted.

---

## 4. If a secret was exposed

If you accidentally paste a real secret into a chat, **act as if it is compromised**:

1. **Stop sharing.** Don't paste more. Note what was shared and where.
2. **Rotate immediately.** Revoke/rotate the key/token/password through the provider/team process. Old credentials are no longer safe.
3. **Follow incident procedures.** Report through your team's official incident channel/process. Include when/where it was shared if required.
4. **Check for abuse.** Follow your team's guidance on checking logs/usage if applicable.
5. **Document lessons.** Update habits (use `.gitignore`, secret managers, local env files not committed) to prevent recurrence.

> **Note:** In this course we only practice with fictional examples—never actually expose real secrets.

---

## 5. What useful safe context *can* be shared

You can share plenty of context without exposing secrets:

| Safe to share | Example |
|---|---|
| **Spec/requirements** | "Build a form that validates email format and shows errors inline." |
| **Sanitized files/snippets** | Config structure with placeholders, code with secrets replaced |
| **Errors** | Error messages, stack traces with file paths redacted if they reveal sensitive info |
| **Expected vs actual** | "Expected 200, got 401 with body `{ \"error\": \"unauthorized\" }`" |
| **Constraints** | "Must run offline in Node, no external network calls" |
| **Repro steps** | Minimal steps using fictional data |
| **Official docs** | Links or quotes from public documentation |

---

## 6. Clear safety boundaries

- **No real secrets:** Use only fictional placeholders and fake sample data.
- **No network calls:** Practice is offline; don't ask the AI to hit real endpoints with real/test-live credentials.
- **No third-party targets:** Don't paste real internal URLs that reveal private infrastructure unless fully sanitized and necessary.
- **Least privilege:** Share the minimum context needed to solve the problem.
- **Verify before sharing:** Scan mentally for keys/tokens/emails/PII before hitting send.

---

## Key terms

| Term | Meaning |
|---|---|
| **Redaction** | Removing or replacing sensitive values while keeping useful context |
| **Placeholder** | A fake stand-in value (e.g. `<API_KEY>`) used in place of real secrets |
| **PII/PHI** | Personally Identifiable Information / Protected Health Information that must be protected |
| **Compromised secret** | A credential that may have been exposed and must be treated as no longer safe (rotate/revoke) |
| **Sanitization** | Cleaning data/snippets to remove or obfuscate sensitive details before sharing |
| **Least privilege (context)** | Sharing only the minimum information needed to get help |

---

## Practice / Exercise (≈35 min): Redact and sanitize

**Goal:** Practice spotting sensitive data, redacting it, and asking a safe question. Use **fictional examples only**.

### Safety rules
- Only invent fake data (use `example.test`, `example.com` for fictional domains, or clearly fake strings).
- Do not paste real API keys, passwords, tokens, `.env` files, or customer data.
- Keep everything offline.

### Step 1: Spot the secrets (10 min)
Look at this unsafe snippet and identify what must not be shared:

```env
OPENAI_API_KEY=sk-proj-FAKE-but-looks-real-do-not-copy
AUTH_TOKEN=eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.fake.fake
DB_PASS=SuperSecret!2026
SUPPORT_EMAIL=sarah.connor@umbrella-corp.example  # fictional-looking but treat as private style
CARD_LAST4=4242
```

**Task:** Make a list of each item and classify it (key/token/password/PII/payment/confidential). For each, write a safe placeholder.

**Completion check:** You have a classification list with placeholders for every sensitive item.

### Step 2: Redact a real scenario (10 min)
You need help debugging: "Getting 403 on upload. Endpoint uses Authorization header with a bearer token. The token was just issued for the staging environment."

**Task:** Write a **safe** question to an AI that gives enough context to help (error, header name, environment type) without exposing the token or internal details that aren't necessary.

**Completion check:** Your question contains no raw tokens/keys/passwords and uses placeholders if any values are mentioned.

### Step 3: Build your redaction checklist (8 min)
Create your personal checklist you’ll use before pasting to any AI chat. Include at least:
- [ ] Secrets (keys/tokens/passwords/.env)
- [ ] PII/customer data
- [ ] Payment details
- [ ] Internal/private URLs or paths (if sensitive)
- [ ] Files sanitized (placeholders used)
- [ ] Treated exposure as compromise plan if anything slipped

**Completion check:** You have a usable checklist in your notes.

### Step 4: Incident response drill (7 min)
Fictionally answer: *"I just realized I pasted a real API key into an AI chat 5 minutes ago. What do I do now?"*

**Task:** Write 4–5 concrete steps in order, referencing rotation, incident procedures, and treating it as compromised.

**Completion check:** Your plan includes stop, rotate/revoke, report via team process, and verify/monitor guidance.

### Final checklist
- [ ] I can name what never to share (keys, tokens, passwords, `.env`, PII, payment, confidential)
- [ ] I can redact a snippet using placeholders and fake data
- [ ] I know to treat exposed secrets as compromised and follow rotation/incident procedures
- [ ] I know what safe context I *can* share (spec, sanitized files/errors, expected vs actual, constraints, docs)
- [ ] I have a personal redaction checklist
- [ ] I only used fictional examples—no real secrets or third-party calls

---

## Quiz (answers at the bottom)

1. Name three categories of data you should never paste into an AI chat in raw form.
2. What's the difference between redaction and just deleting a line? Give an example.
3. If you accidentally share a real API key, what should you do first and why?
4. Give two examples of useful safe context you *can* share with an AI.
5. Why use placeholders and fictional sample data?
6. What does "treat it as compromised" mean in practice?
7. Before sharing a config file snippet, what are two redaction steps you'd take?

<details>
<summary>Answers</summary>

1. Examples: API keys/tokens, passwords/auth secrets, `.env` values, private/customer data (PII), payment details, or confidential/proprietary data.
2. **Redaction** replaces sensitive values with placeholders while preserving structure/context the AI needs. Deleting the line might remove necessary context. *Example:* Replace `STRIPE_SECRET_KEY=sk_live_...` with `STRIPE_SECRET_KEY=<PLACEHOLDER>` so you can still ask about auth errors.
3. **Stop sharing immediately** and treat it as compromised. Then rotate/revoke the key through the provider/team process and follow incident procedures—old credentials are no longer safe.
4. Examples: error messages/stack traces (sanitized), expected vs actual behavior, a sanitized code snippet, requirements/spec, constraints, or links to official public docs.
5. To get help without exposing real secrets or private data. Fictional data keeps practice safe and avoids creating unnecessary risk.
6. Assume the credential is no longer trustworthy: revoke/rotate it, report through official channels, check for potential abuse per team guidance, and don't reuse it.
7. Examples: replace all secret values with `<PLACEHOLDER>` names, remove or anonymize PII/customer data (use `example.test`), strip internal private URLs/paths if not needed, and share only variable names/structure if full values aren't necessary.

</details>

---

## Your notes template

```
Today I learned:
-
The one safety habit I want to remember:
-
One thing I redacted in practice:
-
My redaction checklist reminder (top 3):
-
Something I'm still unsure about:
-
```

**Tomorrow:** Secrets management and dependency safety — safe storage (secret managers/env hygiene), `.gitignore`, rotation basics, supply-chain awareness, and spotting risky dependencies without running untrusted code.
