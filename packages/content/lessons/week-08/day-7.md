# Week 8 · Day 7: Third-Party Integrations and the Full-Stack Milestone

**Study time:** ~2.1 hrs  |  **Reading:** ~50 min  |  **Practice:** ~60 min  |  **Quiz + notes:** ~15 min

## What you'll learn today
- What a **third-party integration** is and how to decide whether it belongs in your app's current scope
- How to inspect **current official documentation** for a service you are authorized to use and locate supported versions, authentication, limits, and error behavior
- How to **verify model-generated claims** against the source instead of trusting summaries blindly
- Why credentials must stay **server-side**, out of client code, source control, screenshots, and logs
- How to assemble a **Version 0.5 full-stack milestone checklist** that integrates Week 13 work: schema/migrations, proven authentication, per-user authorization, and optional integrations handled safely
- How to distinguish a **required core feature** from optional integrations (uploads/storage, hosted/test-mode payments, transactional email/notifications) without expanding scope blindly
- How to prepare for Week 15 by recognizing security and privacy questions that appear at integration boundaries

---

## 1. Why integrations are different from your own code

So far in Week 13 you have worked on parts you control directly: data models, schema changes and migrations, authentication, authorization, uploads/storage concerns, payments concepts, and notifications. A **third-party integration** is when your application relies on an external service or platform operated by another company or team (for example, an email provider, payment platform, file storage service, or identity provider).

Integrations are powerful because they let you use specialized infrastructure instead of building everything yourself. They are also risky because:

- **You do not control the service.** APIs, SDKs, dashboards, pricing, and limits can change.
- **Contracts matter.** Your code must match the service's supported versions, authentication method, request shapes, and error behavior.
- **Mistakes can expose data.** Leaked credentials, unsafe logging, or incorrect authorization checks can affect real users.
- **Scope can creep.** "We could also add…" can delay a working milestone.

A good integration habit is: **read the official source, verify assumptions, choose the smallest safe scope, and keep secrets and trust boundaries clear.**

> **Safety boundary for this course:** Do **not** connect live accounts, make network calls, paste real credentials, or run commands that contact third-party services. Use only fictional examples, redacted placeholders (for example, `sk_test_EXAMPLE_000`), and documentation excerpts you are authorized to view.

---

## 2. Fictional example: StudySprint reaches Version 0.5

**StudySprint** is a fictional web app that helps a learner plan weekly study sessions and track completion.

By the end of Week 13, the team wants a **Version 0.5 full-stack app**: a working milestone that proves the core loop and the essential backend foundations, not a feature-complete product.

### Core user story (required)
A signed-in learner can create a study session plan, see only their own plans, and mark sessions complete.

### Candidate integrations (optional, only if in scope)
- **File uploads/storage:** attach a PDF worksheet to a session (optional).
- **Hosted/test-mode payments:** sell a premium "coach review" add-on later (optional, not required for core planning).
- **Transactional email/notifications:** send a receipt or reminder when an event happens (optional, must not replace in-app confirmation).

The team must avoid blind expansion. A polished payment flow is not useful if users cannot safely own and manage their own plans. The milestone checklist later in this lesson helps make that decision explicit.

---

## 3. How to inspect current official documentation (offline, evidence-first)

When you need to integrate a service you are authorized to use, start with the **current official documentation**: the documentation published and maintained by the service provider (or the official SDK/library maintainers). Do not rely only on memory, blog posts, forums, or AI-generated summaries.

### What to locate in the docs

| What to check | Why it matters | Questions to ask |
|---|---|---|
| **Supported versions** | APIs, SDKs, and language runtimes change; old examples may not match current behavior | Which API version is current? Which SDK versions support it? Are there deprecation dates? |
| **Authentication** | Determines how your server proves identity to the service and what must stay secret | Is auth via API key, OAuth, signed webhook, or another method? Where must secrets be stored? Which calls are server-only? |
| **Limits and quotas** | Prevents surprise failures and helps design retries/backoff and user messaging | What are rate limits, payload/file size limits, timeout expectations, or plan-based quotas? |
| **Error behavior** | Helps you handle failures safely and observably | What status/error codes are returned? Which errors are retryable? What fields identify the failure? Are there idempotency requirements? |
| **Data and privacy notes** | Clarifies what data leaves your system and how to minimize exposure | What data is required? Can you send less? How are logs and retention handled by the service? |

### A practical docs-review workflow

1. **Identify the exact capability.** "Send a transactional email after a plan is created" is clearer than "add email."
2. **Confirm you are authorized to use the service and its docs.** Use accounts/docs you have permission to access; in this course, work from fictional or safely provided materials.
3. **Find the canonical page.** Prefer the provider's official reference/guide for the specific feature and version.
4. **Record the source and date checked.** Documentation is time-sensitive; note what you reviewed.
5. **Extract only what you need.** Version, auth method, required parameters, limits, and error cases relevant to your scope.
6. **Translate into implementation constraints.** "Server-side only," "store secret in environment variable," "handle 429/rate limit," "treat webhook signature as required."
7. **Leave unknowns explicit.** If the docs do not answer something, mark it as unverified rather than guessing.

### Verifying model-generated claims against the source

AI tools can be helpful for summarizing docs, but they can also be wrong, outdated, or confidently incomplete. Treat every claim as a **hypothesis** until you verify it.

Use this verification checklist:

- **Source check:** Can I point to the exact official page/section that states this?
- **Version check:** Does the claim match the API/SDK version we intend to use?
- **Scope check:** Is the claim about the specific feature we need, or a different product/endpoint?
- **Auth check:** Does the claim correctly identify what is public vs secret and client vs server?
- **Limit/error check:** Are numbers and error codes copied accurately, not approximated?
- **Freshness check:** Could this have changed? If I cannot confirm, I label it "needs verification."

**Rule of thumb:** if a claim would affect security, billing, data loss, or user-visible behavior, do not implement from memory or model output alone—verify against the current official source.

---

## 4. Worked example: an offline docs review for a transactional email integration

The StudySprint team considers this optional feature: "When a learner creates a study plan, send a transactional confirmation email." They perform a **docs review** without connecting any account or making network calls.

### Scenario (fictional, for learning only)

A learner-authorized teammate reviews the official documentation for **ExampleMail**, a fictional email service. They capture the following notes from the provider's official API reference and authentication guide (imaginary excerpts, used only for practice):

> **ExampleMail API Reference (fictional excerpt, reviewed 2026-11-12)**
> - Base URL: `https://api.examplemail.test/v2`
> - Send Email endpoint: `POST /messages/send` (API v2)
> - Authentication: `Authorization: Bearer <API_KEY>` header. API keys are secret and must be used only from trusted server environments.
> - Request size limit: 2 MB total message payload.
> - Rate limit: 60 requests/minute per project; exceeding returns `429` with error code `rate_limited` and a `retry_after_seconds` field.
> - Common errors: `401 invalid_api_key`, `400 validation_error`, `429 rate_limited`, `500 temporary_failure`.

> **ExampleMail Docs: Client vs Server (fictional excerpt)**
> - Do not embed API keys in browser, mobile, or public repositories.
> - Rotate keys if exposed. Use separate keys for test and production environments.

### Model claim to verify

An AI assistant suggests:

> "Use ExampleMail v1 from the frontend with your API key in a fetch call. It allows unlimited emails and returns 403 if you send too many."

### Verification against the fictional official excerpts

| Claim | Evidence from source | Verdict |
|---|---|---|
| "Use ExampleMail v1" | Docs show API v2 (`/v2`, `POST /messages/send`) | **Incorrect / outdated** — version must match current docs |
| "from the frontend with your API key" | Docs state keys are secret, server-only; do not embed in browser/public repos | **Unsafe and incorrect** — credential handling is wrong |
| "allows unlimited emails" | Docs state 60 requests/minute per project | **Incorrect** — limit exists and must be handled |
| "returns 403 if you send too many" | Docs state `429` with `rate_limited` and `retry_after_seconds` | **Incorrect** — error handling would be wrong |

### Resulting integration constraints (design notes)

- **Scope decision:** Transactional email remains **optional** for Version 0.5. Core plan create/view/complete must work without it.
- **Server-side only:** The API call and key belong in a trusted server environment; the browser never receives the key.
- **Credential storage:** Use environment/secret management appropriate to the deployment; never hardcode keys or log them.
- **Failure handling:** A failed email must not corrupt the core plan record. Design for visible in-app success of the core action and safe handling/retry strategy for notification delivery as appropriate.
- **Observability without leakage:** Log event IDs or redacted metadata for debugging; do not log API keys, full recipient data, or raw sensitive payloads.
- **Unverified items:** Pricing, deliverability details, webhook behavior, and production sender verification are not established by this excerpt and must be reviewed in official docs before implementation.

This worked example shows the goal: **turn documentation into constraints and verified facts**, not copy untrusted code into your app.

---

## 5. Credentials, secrets, and safe boundaries

Integration work often involves **credentials** (secrets that prove identity), such as API keys, OAuth client secrets, signing secrets, database URLs, or webhook secrets.

### Non-negotiable rules

- **Keep credentials server-side.** Never place secrets in browser JavaScript, mobile binaries treated as public, public repos, or client-exposed configuration.
- **Keep credentials out of logs.** Do not print secrets, authorization headers, full tokens, or sensitive request/response bodies in application logs, debug traces, or analytics.
- **Use placeholders in learning materials.** Write `EXAMPLE_API_KEY`, `sk_test_EXAMPLE`, or `<REDACTED>`—never real values.
- **Separate environments when applicable.** Test/sandbox credentials and production credentials should be different; never reuse production secrets for experiments.
- **Assume exposed secrets are compromised.** If a secret appears in code, logs, screenshots, or chat, rotation/revocation and incident steps may be required (follow your organization's policy and provider guidance).

### Privacy and data-minimization boundaries

- Send the **minimum data** needed for the integration to work.
- Know whether data crosses organizational or geographic boundaries.
- Avoid placing personal data in prompts, logs, or issue trackers unless necessary and authorized.
- Treat uploaded files, payment metadata, and contact information as sensitive by default.

These boundaries connect directly to Week 15's focus on security awareness: every integration adds a trust boundary you must understand.

---

## 6. Version 0.5 full-stack milestone checklist

Use this checklist to confirm that Week 13's work forms a coherent, safe milestone. Mark each item as **Done**, **Not in scope (documented)**, or **Blocked with reason**. "Not in scope" is acceptable for optional integrations when the core app is solid and the decision is explicit.

### A. Required core foundation

| Area | Milestone question | Evidence to look for |
|---|---|---|
| **Schema and migrations** | Does the data model support the core user story, and can changes be applied through migrations? | Documented schema/entities, migration files/history or equivalent plan, and a repeatable way to evolve the schema |
| **Proven authentication** | Can a user sign in through the intended mechanism, and is identity established reliably? | Tested sign-in flow (in your environment), session/token handling understood, and no secrets exposed client-side |
| **Per-user authorization** | Can users access and modify only the data they are allowed to? | Ownership/permission checks on relevant reads and writes, with at least one negative/forbidden case considered |
| **Core feature completeness** | Does the main user story work end to end without optional integrations? | A learner can complete the primary flow (for StudySprint: create, view own plans, mark complete) |

### B. Optional integrations (include only if in scope)

| Area | Include when… | Minimum safety/integration checks |
|---|---|---|
| **Safe uploads/storage** | The core feature truly needs user files | Authz on upload/download, file type/size limits, safe storage location, metadata handling, and no public exposure of private files |
| **Hosted/test-mode payments** | The milestone requires payment validation in test mode | Server-side verification of payment state, test-mode configuration only in learning contexts, no real charges, clear handling of success/failure states |
| **Transactional email/notifications** | Users need out-of-band confirmation or reminders | Server-side provider calls, credential protection, delivery failure does not break core action, minimal personal data, clear user expectations |

### C. Integration readiness and review

- [ ] Required core is complete or explicitly blocked with a reason
- [ ] Each optional integration is either implemented in-scope with evidence or marked **not in scope** (no silent assumptions)
- [ ] Official docs reviewed for each in-scope service: version, auth, limits, errors recorded
- [ ] Model-generated suggestions verified or flagged as unverified
- [ ] Credentials remain server-side and absent from logs, client code, and commits
- [ ] No live accounts connected and no network calls made as part of this course exercise
- [ ] Scope has not expanded blindly beyond what Version 0.5 needs

**Milestone judgment:** A smaller, proven Version 0.5 is better than a larger, fragile one. Prefer a reliable core with documented optional deferrals.

---

## 7. Week 15 preview: security awareness at integration boundaries

Week 15 deepens **security awareness**. As you move from planning to broader implementation and review, expect to focus on:

- **Trust boundaries:** what data enters/leaves your system and which component must enforce checks
- **Threat-aware thinking:** how leaked secrets, injection, broken access control, or unsafe dependencies can appear in real apps
- **Verification habits:** treating external inputs, webhooks, redirects, and third-party responses as untrusted until validated
- **Least privilege and data minimization:** giving services and users only the access and data they need

Today's docs-review and milestone checklist are the bridge: they train you to ask "what does the source guarantee, what must stay secret, and what can fail?" before you trust an integration.

---

## Key terms (add to your notes)

| Term | Meaning |
|---|---|
| **Third-party integration** | A dependency on an external service/platform your app uses to provide capability (email, payments, storage, etc.) |
| **Official documentation** | Provider-maintained docs/reference for a service or SDK; the primary source for current behavior and constraints |
| **Supported version** | The API/SDK/runtime version the provider currently supports or recommends for a feature |
| **Authentication (for integrations)** | How your system proves identity to a service (for example, API key, OAuth, signed request); often involves secrets |
| **Rate limit / quota** | Restrictions on how many requests or how much data you can send in a time window or plan |
| **Idempotency** | A property where repeating the same operation safely has the intended effect once (important for retries and payment/notification flows) |
| **Credential / secret** | A sensitive value (API key, token, signing secret) that must be protected and kept out of client code and logs |
| **Server-side** | Code and configuration running in a trusted environment you control, where secrets may be used safely |
| **Model-generated claim** | A statement produced by an AI model that must be verified against authoritative sources before use |
| **Milestone** | A defined, evidence-backed checkpoint of working capability (here, Version 0.5 full-stack app) |
| **Scope creep** | Unplanned expansion of work beyond the agreed goal, often delaying a reliable milestone |
| **Transactional email/notification** | A message triggered by a specific user or system event (receipt, confirmation, reminder), distinct from marketing |

---

## Practice / Exercise (≈55 min): offline integration review and Version 0.5 milestone checklist

**Goal:** Produce an evidence-based integration note and milestone checklist for StudySprint without connecting accounts or making network calls.

### Safety rules for this exercise
- **No live accounts, no network calls.** Do all work offline using the fictional excerpts in this lesson and your own notes.
- **No real credentials.** Use placeholders only (for example, `EXAMPLEMAIL_API_KEY`, `<REDACTED>`).
- **No secrets in logs.** When writing example log/debug fields, include only safe metadata (event name, status code category, request ID placeholder).
- **Authorized docs only.** If you reference real documentation outside this lesson, use only sources you are authorized to access and record them as references; otherwise rely on the fictional materials provided.

### Step 1: Choose scope for StudySprint (10 min)
Create a short scope table with three rows: **Core planning flow**, **Transactional email**, **Payments or uploads** (pick one optional area to evaluate).

For each row, mark **Required for Version 0.5** or **Optional / defer** and write one sentence explaining why. Your explanation must prioritize a working core over blind expansion.

**Completion check:** you have a written scope decision that clearly names the required core feature and at least one optional integration as deferred or conditionally in scope.

### Step 2: Perform a docs-review on the fictional ExampleMail excerpt (15 min)
Using Section 4's fictional excerpts as your "official documentation," extract:

1. Supported API/version and endpoint relevant to "send confirmation email"
2. Authentication method and where the key may/may not be used
3. At least one limit/quota and one error case you must handle
4. Two claims from the sample AI suggestion that are incorrect, with the source-based correction

**Completion check:** your notes contain version, auth placement, one limit, one error behavior, and two corrected claims tied to the excerpt.

### Step 3: Write a server-side safety and privacy note (10 min)
Write 5–8 bullet points describing how StudySprint would handle the email integration safely **in design**:

- where the credential lives (conceptually) and where it must never appear
- what you would log (safe metadata) and what you would never log
- how a notification failure should relate to the core plan-creation action
- one data-minimization choice (send/store only what is needed)

**Completion check:** your bullets explicitly state "server-side," exclude secrets from logs/client, and protect the core user action from notification failure.

### Step 4: Complete the Version 0.5 milestone checklist (15 min)
Copy the checklist below into your notes and fill every item with **Done**, **Not in scope (documented)**, or **Blocked with reason**, plus one line of evidence or rationale.

```text
Version 0.5 Full-Stack Milestone Checklist (StudySprint)
Core foundation
- [ ] Schema and migrations support the core user story:
- [ ] Proven authentication establishes user identity:
- [ ] Per-user authorization restricts access to owned data:
- [ ] Core feature works without optional integrations:

Optional integrations (only if in scope)
- [ ] Safe uploads/storage (or Not in scope):
- [ ] Hosted/test-mode payments (or Not in scope):
- [ ] Transactional email/notifications (or Not in scope):

Integration readiness
- [ ] Official docs reviewed for each in-scope service (version/auth/limits/errors):
- [ ] Model-generated claims verified against sources:
- [ ] Credentials server-side and out of logs/client/commits:
- [ ] No live accounts connected; no network calls made:
- [ ] Scope reviewed to prevent blind expansion:
```

**Completion check:** every checklist line has a status and a brief evidence/rationale; optional items are explicitly marked in or out of scope.

### Step 5: Self-review against the lesson (5 min)
Answer these three prompts in two sentences each:

1. What is one model-generated claim you would refuse to implement without source verification?
2. What is the single most important reason credentials must stay out of logs?
3. What evidence would convince you StudySprint is ready to claim Version 0.5?

### Use the Full-stack design

1. Open **Spec Pack** from the app's Tools tab and select **Full-stack design**.
2. Map one screen, its route and data needs, and the checks that keep the milestone within scope.

### Final checklist
- [ ] I produced a scope decision that protects the required core feature
- [ ] I extracted version, auth, limits, and errors from the provided "official" excerpt
- [ ] I verified and corrected at least two model-generated claims against the source
- [ ] I wrote server-side credential, logging, and privacy boundaries
- [ ] I completed the full Version 0.5 milestone checklist with statuses and evidence
- [ ] I made no network calls, connected no live accounts, and used no real credentials

---

## Quiz (answers at the bottom)

1. Why should you prefer current official documentation over an AI summary when planning a third-party integration?
2. Name four things you should check in service documentation before integrating (as covered in this lesson).
3. A model claims: "Put the provider API key in frontend code to call the API directly." What is wrong with this, and what is the safer design?
4. What does it mean to verify a model-generated claim, and when is verification especially important?
5. Why can a transactional email or payment integration be marked "not in scope" in a Version 0.5 milestone without failing the milestone?
6. Give two examples of information that must **not** appear in logs when working with integrations.
7. How does today's integration review connect to Week 15's security-awareness focus?

<details>
<summary>Answers</summary>

1. Official documentation is the provider's authoritative, current source for behavior and constraints. AI summaries can be outdated, incomplete, or wrong; they must be treated as hypotheses and verified against the source, especially for security, billing, data handling, and correctness.
2. Examples from this lesson: supported versions (API/SDK), authentication method and secret handling, limits/quotas/rate limits, and error behavior/status codes (also data/privacy notes and retry/idempotency considerations where relevant).
3. Provider API keys are secrets and must not be exposed in client/browser code. The safer design is to keep the credential server-side in a trusted environment (for example, secret/env management) and have the server make the provider call on behalf of authorized users.
4. Verifying a claim means checking it against the current official source (correct page/section, version, feature, and details). It is especially important when the claim affects security, authentication, billing, data loss/privacy, limits, or user-visible behavior.
5. Version 0.5 is a milestone focused on a proven core: schema/migrations, proven authentication, per-user authorization, and the required core feature. Optional integrations (uploads/storage, hosted/test-mode payments, transactional email/notifications) may be deferred if they are not required, as long as the decision is explicit and documented (no blind scope expansion).
6. Examples: API keys/tokens/secrets, authorization headers or signing secrets, passwords, full session tokens, raw sensitive request/response bodies, and unnecessary personal data. Safe alternatives include redacted metadata, event IDs, and status categories.
7. Integrations create trust boundaries and security/privacy risks (secret handling, untrusted inputs/responses, access control, data minimization). Today's habits—verify docs, keep secrets server-side/out of logs, and define scope and evidence—prepare for Week 15's deeper focus on security awareness and safe system boundaries.
</details>

---

## Your notes and integration checklist template

```text
Today I learned:
-
The one idea I want to remember:
-

Integration I evaluated (service/capability, fictional or authorized only):
-
Official source reviewed (name/page/version/date) or "fictional excerpt":
-
Verified facts (version/auth/limits/errors):
-
Model-generated claims I verified or rejected:
-

Credential and logging boundaries:
- Server-side only:
- Must never appear in logs/client/commits:
- Safe metadata I may log:

Version 0.5 milestone snapshot:
- Required core status (schema/migrations, authn, authz, core feature):
- Optional integrations (uploads/storage, payments, email/notifications): in scope or deferred, with reason:
- Scope decision to avoid blind expansion:

Week 15 security-awareness questions I want to investigate:
-
Something I'm still unsure about:
-
```

**Tomorrow (Week 15 preview):** Security awareness — trust boundaries, common risks at integration points, protecting secrets and user data, and building a habit of verifying assumptions before they become vulnerabilities.
