# Week 8 · Day 6: Email and Notifications — Transactional Messages, Templates, and Deliverability Basics

**Study time:** ~1.5 hrs  |  **Reading:** ~45 min  |  **Practice:** ~35 min  |  **Quiz + notes:** ~10 min

## What you'll learn today
- What **transactional email/notifications** are and how they differ from **marketing notifications**
- Why necessary messages (receipts, password resets, security alerts) have different expectations than promotional messages
- How to design clear **sender**, **subject/context**, and **message purpose** so recipients understand what happened and what to do
- How to use **templates** to keep messages consistent while keeping **sensitive content** minimal
- **Deliverability basics**: plain-language ideas that help legitimate messages reach people (clear identity, relevance, low complaint/spam signals)
- When **consent/preferences**, **unsubscribe**, and **quiet-hour** expectations matter
- How to avoid putting **secrets** or private data in logs, and how **retry/failure handling** can prevent duplicate spam

---

## 1. Why notifications need careful design

A notification is useful when it gives the right person the right information at the right time. A poorly designed notification can confuse people, create anxiety, leak private details, or become spam.

In a real product, email and notifications often involve providers, domains, and networks. **In this lesson and exercise, everything is fictional and local-only (paper or notes).** You will **not** create an email account, sign up for a provider, make a network call, install a dependency, or send a real message. The goal is to learn the decisions and safety habits behind good notifications.

> **Core idea:** A notification is part of the user experience and part of your trust and safety surface. Treat it like product design plus privacy design.

---

## 2. Transactional vs marketing notifications

Not every message has the same purpose or the same expectations.

| Type | Purpose | Examples (fictional) | Typical expectations |
|---|---|---|---|
| **Transactional** | Delivers information the person needs because of an action, account, or safety event | Password reset link request, receipt for a purchase, shipping update, security alert, appointment reminder the user scheduled | Timely, specific, clearly related to the user's action/account; minimal promotion; includes relevant context and safe next steps |
| **Marketing / promotional** | Encourages engagement, upgrades, or new actions the person did not strictly request right now | Weekly tips newsletter, sale announcement, "try this new feature" campaign | Requires appropriate **consent/preferences** in many contexts; should be easy to opt out/unsubscribe; timing/frequency should respect user expectations |

A message can become confusing if it mixes purposes. For example, a receipt email that also pushes unrelated promotions may bury important information. A practical rule: **make the primary purpose obvious**. If a transactional message includes anything promotional, keep it secondary and never hide required transaction details.

**Necessary transactional messages** should be limited to what the person needs to know. If someone requests a password reset for "Avery" at "Pinecone Notes" (fictional app), that message is necessary. Sending five extra "did you know?" emails the same hour is not.

---

## 3. Clear sender, context, and content

When a person receives a message, they quickly ask: *Who is this from? Why did I get it? What should I do?*

### Sender and context
- **Sender name:** recognizable and consistent (for example, `Pinecone Notes` instead of a vague name).
- **From context:** make the app/service identity clear in the message body too, not only in metadata.
- **Subject/purpose:** state the event plainly ("Your Pinecone Notes receipt", "Password reset requested").
- **Context:** include enough non-sensitive detail to confirm relevance (time window, account label like "the account ending in …" only if safe/fictional in planning, or simply "your account") without exposing secrets.
- **Action:** if action is needed, give a clear next step and what to do if the person did not request it.

### Minimal sensitive content
Include only what is necessary. Avoid putting secrets or highly sensitive data in message bodies.

**Do include (when relevant and safe):** what happened, when (approximate is often enough), what product/account context is needed, and safe support/help instructions.

**Do not include:** passwords, full payment card numbers, API keys, access tokens, or unnecessary personal details. A one-time code or reset link belongs only in the one message that needs it, and never in your logs. For security events, prefer guidance like "If this wasn't you, reset your password from the app's sign-in page" rather than exposing sensitive account internals.

---

## 4. Templates: consistency without copy-paste risk

A **template** is a reusable message structure with placeholders filled in for a specific event (for example, `{app_name}`, `{event_time}`, `{support_path}`). Templates help keep tone, required information, and safety checks consistent.

Benefits of templates:
- **Clarity:** every receipt/reset/alert follows a predictable structure.
- **Safety review:** you can review one template for sensitive-data leaks instead of many ad-hoc drafts.
- **Localization/readability:** easier to improve wording in one place.
- **Reduced mistakes:** placeholders make it explicit what data is needed.

Template design tips:
- Keep placeholders minimal and well-defined.
- Mark which fields are required vs optional.
- Avoid placeholders that would inject secrets into user-visible content or logs.
- Use plain language and a clear call to action (or clearly state "no action needed").

---

## 5. Deliverability basics (concepts, not provider setup)

**Deliverability** is whether legitimate messages reach the recipient's inbox/place they expect, instead of being rejected or filtered as spam. Real deliverability involves domain authentication, reputation, and provider configuration, but the beginner-friendly basics are mostly about trust and behavior:

- **Identify yourself clearly:** recipients and systems should recognize who sent the message and why.
- **Send expected, relevant messages:** transactional messages tied to real user actions are less confusing than unexpected blasts.
- **Keep content honest and specific:** misleading subjects, hidden context, or "bait" wording increases complaints.
- **Avoid spammy patterns:** excessive frequency, duplicate sends, ALL CAPS pressure, and irrelevant promotions raise risk.
- **Make preferences/opt-out work for marketing:** honoring choices reduces complaints and protects trust.
- **Handle bounces/failures thoughtfully:** repeated blind retries can look abusive and annoy recipients; controlled retry logic matters (see Section 7).

> **Note:** This lesson teaches concepts only. We are not configuring domains, DNS, or any email service.

---

## 6. Consent, preferences, unsubscribe, and quiet hours

Respecting people's attention and choices is both good product practice and, in many situations, a legal/expectation requirement.

- **Consent/preferences:** Marketing notifications generally need appropriate permission and easy ways to choose topics/frequency. Transactional messages are usually tied to service/account needs, but you should still keep them necessary and relevant.
- **Unsubscribe/opt-out:** Promotional messages should provide a clear, working way to stop or reduce them. (Do not hide unsubscribe options in a real product.) Transactional messages may not offer a marketing unsubscribe, but they should still be limited and useful.
- **Quiet hours / frequency:** Even useful notifications can be harmful if sent at bad times or too often. Consider batching non-urgent updates, respecting local quiet-hour preferences where appropriate, and avoiding notification storms.
- **User control:** A good **notification plan** documents which messages are required, which are optional, and what controls/preferences exist.

When in doubt, choose the more respectful option: send less, be clearer, and make it easy to stop non-essential messages.

---

## 7. Avoiding secrets in logs and handling retries without duplicate spam

### Secrets and sensitive data in logs
Operational logs help you debug delivery issues, but logs are often widely accessible inside teams or tools. **Never log secrets or unnecessary private data.**

**Do not log:** passwords, auth tokens, API keys, full reset links containing secret tokens, full message bodies with sensitive content, or complete personal records.  
**Safer to log (fictional planning examples):** event type (`password_reset_requested`), template ID, timestamp, message category (transactional/marketing), a redacted recipient label (`user_demo_42`), and outcome (`queued`, `sent`, `failed_retryable`, `failed_final`) without secret payloads.

### Retry and failure handling
Messages can fail for temporary reasons (service busy) or permanent reasons (invalid address). A naive retry loop can send duplicates.

Concepts for a safe notification plan:
- **Classify failures:** retryable (temporary) vs non-retryable/permanent.
- **Use idempotency/deduplication ideas:** give each notification event a unique **notification/event ID** so a retry attempts the same logical message instead of creating a new one.
- **Limit retries:** set a maximum number of attempts and/or a time window.
- **Backoff/waiting:** wait longer between retries instead of hammering immediately.
- **Stop on success:** record state transitions so a successful send is not repeated.
- **Avoid duplicate spam:** before sending, check whether this event ID was already delivered or is already in progress.
- **Surface final failure safely:** mark for review/support follow-up without exposing secrets in alerts or logs.

These are planning concepts; you do not need to implement code or contact any service.

---

## 8. Worked example: a fictional notification plan (local-only)

**Scenario:** "Pinecone Notes" (fictional app) wants to notify users about account and product events. The team drafts a small notification plan before building anything.

### Draft messages

| Event | Type | Necessary? | Template (plain text) | Notes |
|---|---|---|---|---|
| Password reset requested | Transactional | Yes | **Sender:** Pinecone Notes  \ **Subject:** Password reset requested  \ **Body:** "We received a request to reset your Pinecone Notes password at {time_window}. If this was you, use the reset option in the app. If this wasn't you, you can ignore this message and review your account security." | No password/token in body text of this plan; no secrets in logs |
| Monthly receipt available | Transactional | Yes | **Sender:** Pinecone Notes Billing  \ **Subject:** Your monthly receipt is available  \ **Body:** "Your receipt for {billing_period} is available in your account billing page. No action needed unless you have questions." | Minimal financial detail; no full card data |
| Weekly writing tips | Marketing | No | **Sender:** Pinecone Notes  \ **Subject:** Weekly writing tips from Pinecone Notes  \ **Body:** "Here are 3 tips to organize your notes this week..." | Requires consent/preferences; must include unsubscribe option; avoid quiet hours |

### Plan decisions (evidence)
- **Clear sender/context:** every template names Pinecone Notes and states why the message was sent.
- **Minimal sensitive content:** no passwords, tokens, codes, or full payment details in templates.
- **Consent/preferences:** weekly tips are opt-in/opt-out; receipts and requested resets are necessary transactional messages.
- **Quiet hours/frequency:** weekly tips sent at most once per week during preferred daytime window (conceptual).
- **Retry/failure (no duplicate spam):** each send attempt is tied to a fictional `notification_event_id`. If a temporary failure occurs, retry up to 2 times with increasing waits; check event status before each attempt to avoid duplicates. Log only event type, event ID, status, and timestamp (no secrets).
- **Safety:** logs and templates reviewed to ensure no secrets, private URLs with tokens, or personal data beyond what is necessary.

This worked example shows how a notification plan can be reviewed on paper before any real system exists.

---

## Key terms (add to your notes)

| Term | Meaning |
|---|---|
| **Transactional notification/email** | A necessary message triggered by a user action, account event, or service/safety need (e.g., receipt, reset, alert) |
| **Marketing notification** | A promotional or engagement message not strictly required for the immediate transaction; usually needs consent/preferences and opt-out |
| **Template** | A reusable message structure with placeholders filled for a specific event |
| **Sender** | The identity shown as the source of the message; should be clear and recognizable |
| **Deliverability** | The likelihood that a legitimate message reaches the intended inbox/place rather than being rejected or filtered as spam |
| **Consent** | Permission to receive certain messages (especially marketing), where applicable |
| **Preference** | A user's chosen settings for message types, frequency, channels, or timing |
| **Unsubscribe / opt-out** | A way for a person to stop receiving marketing/promotional messages |
| **Quiet hours** | Times when non-urgent notifications should be avoided or delayed to respect attention and rest |
| **Sensitive content** | Private or security-critical information (e.g., passwords, tokens, personal/financial details) that must be minimized or excluded |
| **Secret** | A credential or confidential value (API key, token, password) that must not appear in messages or logs |
| **Retry** | Attempting to send/process a failed notification again |
| **Duplicate spam** | Repeated copies of the same notification caused by poor retry/state handling |
| **Idempotency / deduplication** | Designing retries so the same logical event does not produce multiple unintended sends |
| **Notification plan** | A documented plan of message types, purpose, templates, timing/preferences, safety rules, and failure handling |

---

## Practice / Exercise (≈35 min): Paper/local-only notification plan

**Goal:** Create a fictional notification plan that distinguishes transactional and marketing messages, uses clear templates, protects privacy, and handles retries without duplicate spam.

### Rules
- **Local-only:** use paper or a local text note you create for yourself.
- **Fictional only:** invent app names, users, and events. No real people, accounts, providers, domains, or data.
- **No external actions:** do **not** create an email account, sign up for a provider, make a network call, or install any dependency.
- **Safety:** include no secrets, tokens, passwords, private URLs, or unnecessary personal data in templates or logs.

### Step 1: Define 3 fictional message scenarios (8 min)
Create a table with three events for a fictional app:
1. One **necessary transactional** message (e.g., receipt or password reset request)
2. One **necessary transactional** safety/account message (e.g., sign-in alert or scheduled reminder)
3. One **marketing** message (e.g., tips or feature announcement)

For each, record: event name, type (transactional/marketing), purpose, and whether consent/preferences apply.

**Completion check:** you have 3 fictional scenarios with correct type and purpose.

### Step 2: Draft clear, minimal templates (10 min)
For each scenario, write a short template including:
- **Sender**
- **Subject/purpose line**
- **Body** with clear context and next step (or "no action needed")
- At least one placeholder (e.g., `{time_window}`, `{billing_period}`)

Ensure marketing includes an **unsubscribe/preference** note (conceptual). Ensure no secrets or unnecessary sensitive content appear.

**Completion check:** all 3 templates have clear sender/context and minimal sensitive content.

### Step 3: Add privacy/safety and logging rules (7 min)
Write 5 rules for your plan covering:
- what must **never** appear in templates or logs (secrets/sensitive data)
- how you will label recipients/events safely in logs (redacted/fictional IDs)
- consent/preferences expectations for marketing
- quiet-hour/frequency expectations for non-urgent messages

**Completion check:** you documented explicit privacy/safety guidance.

### Step 4: Plan retry/failure handling without duplicate spam (10 min)
For one transactional scenario, define a local-only failure-handling plan:
- Assign a fictional `notification_event_id`
- List 2 possible outcomes: one retryable, one non-retryable (fictional)
- Set retry limit and waiting approach (conceptual backoff)
- State how you prevent duplicates (check status/event ID before retry)
- State what safe log fields you would record (no secrets)

**Completion check:** your plan shows how retries avoid duplicate spam and avoid secrets in logs.

### Final checklist (observable completion criteria)
- [ ] I created a **local-only, fictional** notification plan with **no** email account, provider, network call, or dependency
- [ ] I included **3 scenarios** and correctly labeled each as **transactional** or **marketing**
- [ ] Each scenario has a template with **clear sender, subject/context, purpose, and minimal sensitive content**
- [ ] I documented **consent/preferences**, **unsubscribe/opt-out** (for marketing), and **quiet-hour/frequency** expectations
- [ ] I documented **privacy/safety guidance**, including **no secrets or unnecessary sensitive data in logs/messages**
- [ ] I included **retry/failure handling** with an event/notification ID and a method to **avoid duplicate spam**
- [ ] I can point to specific evidence in my plan for each item above

---

## Quiz (answers at the bottom)

1. What is the main difference between a **transactional** notification and a **marketing** notification?
2. Why should the **sender** and message **context** be clear to the recipient?
3. Give two examples of information that should **not** be included in notification content or logs.
4. Why do **templates** help with safety and consistency?
5. Name two beginner-level **deliverability** basics.
6. When are **consent/preferences** and **unsubscribe** especially important, and why might you still limit transactional messages?
7. How can retry handling cause **duplicate spam**, and what is one way to prevent it?

<details>
<summary>Answers</summary>

1. **Transactional** notifications provide information needed because of a user action, account event, or safety/service need (like receipts or reset requests). **Marketing** notifications promote engagement or offers and are not strictly necessary right now; they generally require stronger respect for consent/preferences and opt-out.
2. Clear sender and context help the recipient understand who the message is from, why they received it, and what (if anything) they need to do, which reduces confusion and builds trust.
3. Examples include passwords, API keys/tokens, full reset links with secret tokens, full payment card numbers, and unnecessary personal data. (Any secrets or unnecessary sensitive/private data should be excluded.)
4. Templates provide a consistent structure, make required information explicit, and allow safety/privacy review in one place so ad-hoc messages are less likely to leak sensitive content or confuse recipients.
5. Examples: identify the sender clearly, send expected/relevant messages, keep subjects/content honest and specific, avoid excessive frequency/duplicates, and honor preferences/unsubscribe choices for marketing.
6. They are especially important for **marketing** messages because recipients should control promotional contact. Transactional messages may be necessary, but they should still be limited to relevant, needed information and sent with appropriate timing/frequency.
7. If a system retries failures without tracking message state, it may send the same notification multiple times. Prevention methods include using a unique notification/event ID, checking delivery/in-progress status before retrying (idempotency/deduplication), limiting retries, and using backoff.

</details>

---

## Notes / Notification checklist

Use this checklist when planning or reviewing a notification:

- [ ] **Type:** transactional or marketing clearly identified
- [ ] **Purpose:** recipient can tell why they received it
- [ ] **Sender/context:** recognizable sender, clear subject, relevant non-sensitive context
- [ ] **Content:** minimal necessary information; no secrets or unnecessary sensitive data
- [ ] **Template:** placeholders defined; structure reviewed for clarity and safety
- [ ] **Consent/preferences:** documented where relevant
- [ ] **Unsubscribe/opt-out:** included for marketing; expectations documented
- [ ] **Quiet hours/frequency:** non-urgent timing and volume considered
- [ ] **Logging:** no secrets/private data; use safe/redacted identifiers and statuses
- [ ] **Retries/failures:** retryable vs non-retryable considered; event ID/deduplication prevents duplicate spam

## Privacy/safety guidance

- Plan with **fictional data** in local notes; do not use real accounts or personal information.
- **Never** put passwords, tokens, API keys, or secret-bearing URLs in message templates, screenshots, logs, or AI chats.
- Share only the **minimum** context needed to explain an event.
- Treat marketing contact as a choice: respect **consent/preferences** and provide **unsubscribe/opt-out** paths in real designs.
- Prefer fewer, clearer notifications over frequent or noisy ones; consider **quiet hours** and batching for non-urgent updates.
- Design retries to be safe and observable without duplication: unique event IDs, limited attempts, and no secret logging.

## Your notes template

```text
Today I learned:
-
-
-

Fictional notification scenarios I planned:
1. Transactional:
2. Transactional (safety/account):
3. Marketing:

Template checks (sender/context/minimal sensitive content):
-

Consent/preferences and quiet-hour expectations:
-

Logging and secrets safety rules:
-

Retry/failure and duplicate-spam prevention (event ID / dedup / limits):
-

Something I'm still unsure about:
-
```

**Tomorrow:** Third-party integrations and verifying behavior against current official docs.
