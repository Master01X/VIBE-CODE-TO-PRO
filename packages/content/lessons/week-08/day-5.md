# Week 8 · Day 5: Payments Basics — Hosted Checkout, Webhooks, and Test Mode

**Study time:** ~1.5 hrs  |  **Reading:** ~45 min  |  **Practice:** ~35 min  |  **Quiz + notes:** ~10 min

## What you'll learn today
- What a **payment provider's hosted checkout** is and why it helps you avoid handling sensitive card data
- What **webhooks** are at a high level and why payment confirmations often arrive as **server-side events**
- Why you should use **test mode** before any real launch and keep **test** and **live** environments clearly separated
- The core safety rules: **never collect or handle raw card numbers/security codes**, and **never log payment secrets**
- How to **verify payment status from trusted server-side provider events** instead of trusting the browser alone
- How to handle **duplicate or delayed events** safely so one payment does not create two fulfillments (or none)
- How to map a fictional payment flow offline and define **observable completion criteria**

---

## 1. The big idea: take payments without touching card data

Accepting money in a web app is different from storing a note or a profile photo. Payment data is highly sensitive, and mistakes can cause financial loss, fraud, or privacy harm. As a beginner builder, your safest default is to **not** collect or process raw card details yourself.

A common beginner-safe approach is to use a **payment provider's hosted checkout**:

- **Hosted checkout** means the payment form (where someone enters card details) is served by the payment provider in a secure, provider-controlled page or embedded experience.
- Your app sends the customer to that checkout (or opens it) with safe, non-sensitive information such as an order reference, amount, and currency.
- The provider handles the sensitive card entry. Your app receives confirmation signals later.

This lesson is **conceptual and fictional**. We will not name real accounts, use credentials, or make network calls. The goal is to understand the flow, the responsibilities, and the safety checks.

> **Safety rule:** **Never collect or handle raw card numbers or security codes** (such as CVV/CVC) in your own forms, databases, logs, or support messages. Let a provider's hosted checkout handle that sensitive input.

---

## 2. Hosted checkout in plain language

Think of hosted checkout like paying at a secure cashier counter run by a specialist:

1. **Your app (the shop):** knows what the customer is buying (for example, "Starter Plan") and how much it costs in your fictional example.
2. **Hosted checkout (the specialist cashier):** collects payment details securely.
3. **Provider system:** processes the payment attempt and records the result.
4. **Your app:** updates your own records (for example, marks an order as paid) only after you confirm the result through a trusted path.

### What your app typically *does* know
- A fictional order or invoice ID you created (for example, `order_demo_1042`)
- The intended amount and currency (for example, `19.00 USD` in a fictional scenario)
- A customer-facing description (for example, "Fictional Pro Plan — monthly")

### What your app must *not* collect
- Raw card numbers (PAN)
- Security codes (CVV/CVC)
- Full magnetic stripe or equivalent sensitive authentication data

Even if a user offers this information in a message, you should not store it. Ask them to use the hosted checkout flow instead.

---

## 3. Webhooks at a high level: events from the provider to your server

After a checkout attempt, your app needs to know what happened: did the payment succeed, fail, or is it still pending? The browser can show a "success" page, but the browser is not the final source of truth.

A **webhook** is a way for one system to notify another system when something happens. At a high level:

- You register a **webhook endpoint** (a URL on your server) with the payment provider in your fictional setup.
- When a relevant event occurs (for example, "payment succeeded"), the provider sends an HTTP request to your endpoint with event details.
- Your server receives the event, checks that it is **trusted**, and updates your records accordingly.

### Why webhooks matter
- **Server-to-server signal:** the message comes to your backend, not just the user's browser.
- **Asynchronous timing:** the event may arrive seconds later, or be delayed.
- **Reliability patterns needed:** the provider may send the same event more than once (duplicates), or events may arrive out of the order you expect.

> **Key idea:** Treat the provider's **server-side event** (delivered to your backend and verified as trusted) as the basis for confirming payment status. Do not fulfill an order just because the browser returned to a "thank you" page.

---

## 4. Verify payment status from trusted server-side provider events

"Trusted" means your server has reason to believe the event really came from the payment provider and was not forged or tampered with. In real systems, providers offer verification mechanisms (such as signatures). In this lesson, we stay **conceptual** and focus on the rule:

- **Do:** confirm payment outcomes using **trusted server-side provider events** (and/or trusted server-side status checks you would perform in a real implementation).
- **Do not:** trust only client-side signals (URL parameters, page redirects, or frontend messages) as proof that money was collected.

### Conceptual checklist for handling an incoming event
1. **Receive** the event at your server endpoint (conceptually).
2. **Verify trust** (conceptually): confirm it is an authentic provider event.
3. **Identify** what it refers to (for example, your fictional `order_demo_1042`).
4. **Interpret** the event type/status (succeeded, failed, pending, refunded — as concepts).
5. **Update state safely** (record payment status, fulfill only when appropriate).
6. **Respond** to the provider appropriately so it knows the event was received (conceptually; no real calls here).

If you cannot verify trust, treat the event as untrusted and do not change payment state based on it.

---

## 5. Handle duplicate and delayed events safely

Real-world event delivery is not perfect. Your design must be safe when things are repeated or late.

### Duplicate events
A provider might send the same "payment succeeded" event twice (for example, because it did not receive an acknowledgment in time). If your system fulfills the order twice, you might deliver two subscriptions, ship two items, or grant access twice.

**Safe approach (conceptually):** make processing **idempotent** for the same event/order outcome.
- Record a unique **event ID** (fictional example: `evt_demo_9001`) and ignore it if you have already processed it.
- Or track fulfillment by **order state** (for example, only move from `pending` to `paid/fulfilled` once).

### Delayed events
A "success" event might arrive minutes after the user saw a checkout screen, or after they closed the browser. Your app should not assume immediate arrival.

**Safe approach (conceptually):**
- Show clear, honest UI states like "Payment processing" when appropriate (conceptual).
- Rely on the trusted server-side event to finalize state, even if it arrives late.
- Avoid marking an order as failed too early if a final event may still arrive (design for pending states).

### Out-of-order possibilities (high level)
Sometimes related events may not arrive in the order you expect. Keep logic simple: base decisions on the **current known trusted state** and defined rules, not assumptions about timing.

---

## 6. Test mode vs live mode: separate them clearly

Payment providers typically offer a **test mode** (sandbox-like environment) and a **live mode** (real money). Before any real launch:

- **Use test mode** to practice flows, verify your event handling logic conceptually, and confirm your UI states.
- **Never** treat test results as proof that live money works until you have completed appropriate real-world launch checks (outside this lesson's scope).
- **Separate test and live clearly** in configuration, dashboards, and team habits so no one confuses environments.

### Separation habits (conceptual)
- Use different configuration values/placeholders for test vs live (never real secrets in notes or chats).
- Label environments clearly in internal docs (for example, "TEST" vs "LIVE").
- Ensure logs, alerts, and support notes never mix test and live identifiers in confusing ways.
- **Never log payment secrets** (API secret keys, signing secrets, full tokens). In examples, use placeholders like `PAYMENT_WEBHOOK_SECRET=your_webhook_secret_here`.

> **Reminder:** If you ever need help, describe structure with placeholders only. **Never paste real credentials into an AI chat or commit them.**

---

## 7. Privacy and scope safeguards

This lesson stays within a safe, beginner-friendly boundary:

- **Fictional only:** all names, IDs, amounts, and events are examples (for example, `order_demo_1042`, `evt_demo_9001`).
- **No real providers/accounts/credentials:** do not sign up, configure, or connect to real payment services as part of this exercise.
- **No network calls:** do not send requests, receive real webhooks, or test against live endpoints.
- **No raw card data:** never type, store, or share card numbers or security codes, even as "tests."
- **No secrets in logs or messages:** do not include API keys, webhook signing secrets, tokens, or private URLs.

If a future project involves real payments, treat it as a high-responsibility task: follow the provider's official documentation, comply with applicable rules, and get appropriate review. Today, focus on understanding the concepts and safety boundaries.

---

## 8. Worked example: mapping a fictional hosted-checkout flow

**Scenario:** A fictional app, "Focus Garden," sells a one-time "Garden Pass" for `12.00 USD` (fictional). The team wants to understand the flow without touching real payment systems.

### Step 1: Identify the actors and boundaries
- **Customer browser:** chooses the pass and clicks "Pay."
- **Focus Garden server (conceptual):** creates `order_demo_1042` with status `pending`.
- **Hosted checkout (provider-controlled):** collects payment details securely.
- **Provider event system:** later sends trusted server-side events to Focus Garden's webhook endpoint.

### Step 2: Map the flow (fictional)
1. Customer clicks **Pay for Garden Pass** in the app.
2. App creates/records `order_demo_1042` (`pending`, `12.00 USD`, test mode).
3. Customer is sent to **hosted checkout** (provider page). **No card data touches Focus Garden.**
4. Customer completes or cancels at checkout.
5. Browser may return to a page like `/payment/return?order=order_demo_1042` — this is **not** proof of payment.
6. Provider sends a **trusted server-side event** `evt_demo_9001` indicating payment succeeded for `order_demo_1042` (conceptually verified).
7. Server checks: have we already processed `evt_demo_9001` or already fulfilled `order_demo_1042`? If no, mark paid and fulfill once. If yes, ignore duplicate safely.
8. If the event is delayed, order remains `pending` until a trusted final event is processed.

### Step 3: Define observable completion criteria (what "done" looks like offline)
Because this is an offline mapping exercise, "observable" means you can point to artifacts in your notes/diagram:

- [ ] The flow names **hosted checkout** as the place where card details are entered (not the app).
- [ ] The flow includes at least one **trusted server-side provider event** (webhook) as the confirmation path.
- [ ] The flow shows what happens on **browser return** and explicitly states it is not sufficient proof.
- [ ] The flow includes a **duplicate-event** case and a safe handling rule (ignore/reuse state/idempotency concept).
- [ ] The flow includes a **delayed-event** case and a safe state (for example, remains `pending`).
- [ ] The flow labels **test mode** vs **live mode** separation (conceptually) and includes "no real credentials/network calls."
- [ ] No raw card numbers, security codes, or secrets appear anywhere in the artifact.

---

## Practice / Exercise (≈35 min)

Complete these tasks in a notes file or on paper. This is an **offline, conceptual** exercise: **no real providers, accounts, credentials, or network calls**.

### Part A: Map a fictional payment flow (15 min)

Choose one fictional scenario:
- **Option 1:** "Sticker Shop" sells a digital sticker pack for `5.00 USD`.
- **Option 2:** "Study Sprint" sells a one-month pass for `9.00 USD`.

Create a simple flow map (numbered steps or a text diagram) that includes:
1. Your app creating a fictional order ID and starting in `pending` (test mode).
2. Redirect/open to **hosted checkout** (provider collects payment details).
3. Browser return to your app (mark it as informational only).
4. A **trusted server-side webhook event** confirming success (include a fictional event ID).
5. Your server updating order state and fulfilling once.

Use only fictional IDs/amounts and placeholders if you mention configuration (for example, `PAYMENT_WEBHOOK_SECRET=your_webhook_secret_here`).

**Observable completion criteria (Part A):**
- [ ] I named a fictional product, amount, and order ID.
- [ ] I showed **hosted checkout** as the only place card details are entered.
- [ ] I included a **webhook/server-side event** step as the trusted confirmation path.
- [ ] I stated that browser return alone is **not** proof of payment.

### Part B: Handle duplicates and delays (10 min)

Extend your map with two "what if" branches:
1. **Duplicate:** the same success event (`evt_demo_...`) arrives again. What does your system do?
2. **Delayed:** no trusted final event arrives for a while. What state does the order remain in, and what should the user understand?

**Observable completion criteria (Part B):**
- [ ] I described a safe **duplicate-event** handling rule (for example, ignore already-processed event ID or already-fulfilled order).
- [ ] I described a safe **delayed-event** handling rule (for example, keep `pending` until trusted confirmation; avoid premature failure).
- [ ] My rules prevent double fulfillment and do not rely on untrusted browser-only signals.

### Part C: Payment-safety and privacy checklist (10 min)

Write a short checklist you would give a teammate before launch. It must include:
- Never collect or handle raw card numbers/security codes
- Never log payment secrets
- Verify payment status from trusted server-side provider events
- Use test mode before any real launch and separate test from live
- No real credentials, no real providers, no network calls in this exercise

**Observable completion criteria (Part C):**
- [ ] My checklist includes all five required safety points above.
- [ ] Any example values are placeholders or fictional (no real keys, tokens, or card data).
- [ ] I included one sentence on how I would respond if asked to paste secrets or card details into chat.

### Use the Payment Sandbox

1. Open **Payment Sandbox** with the button at the top of this lesson, or from the Spec Pack, and work through three rounds of pretend checkouts.
2. Find the unsafe steps in each plan, then predict what a careful server does with each event, including repeats and unsigned ones.

---

## Quiz (answers at the bottom)

1. What is a **hosted checkout**, and why does it help with payment safety?
2. What is a **webhook** at a high level, and why is it useful for learning about payment outcomes?
3. Why is a browser "thank you" page or redirect **not** enough to confirm a payment succeeded?
4. What does it mean to **verify payment status from trusted server-side provider events**?
5. Give one safe way to handle a **duplicate** payment event and one safe way to handle a **delayed** payment event.
6. Why should you use **test mode** before any real launch, and why must test and live be clearly separated?
7. Name two things you must **never** log or collect in a payment flow.

<details>
<summary>Answers</summary>

1. A hosted checkout is a provider-controlled payment page/experience where customers enter payment details. It helps safety because your app does not collect or handle raw card numbers or security codes directly.
2. A webhook is a server-to-server notification: when an event happens, the provider sends an HTTP request to your endpoint with event details. It is useful because it provides a backend signal you can verify and process, even if the user closes the browser.
3. Browser redirects/pages can be manipulated, interrupted, or misunderstood; they are client-side signals. They do not prove the provider finalized the payment, so you need trusted server-side confirmation before fulfilling.
4. It means your backend confirms the outcome using provider events delivered to your server that you have verified as authentic/trusted (conceptually), and updates order state based on that trusted information rather than frontend-only signals.
5. **Duplicate:** record/process event IDs or order state transitions so the same event does not fulfill twice (idempotent handling). **Delayed:** keep the order in a pending/processing state until a trusted final event arrives and avoid marking it failed prematurely.
6. Test mode lets you practice and validate flows without real money. Test and live must be separated to prevent accidental real charges, configuration mistakes, or confusion between simulated and real transactions.
7. Examples: raw card numbers, security codes (CVV/CVC), payment API secrets, webhook signing secrets, tokens, or other payment credentials/private sensitive data. (Any two correct items earn credit.)

</details>

---

## Key terms

| Term | Meaning |
|------|---------|
| **Payment provider** | A service that processes payments on your behalf (conceptually, in this lesson) |
| **Hosted checkout** | A provider-controlled checkout experience where sensitive payment details are entered, so your app does not handle raw card data |
| **Webhook** | A server-to-server notification sent to your endpoint when an event occurs |
| **Webhook endpoint** | The URL on your server that receives webhook events (conceptual in this lesson) |
| **Event** | A record/notification that something happened (for example, a payment attempt succeeded) |
| **Trusted server-side event** | A provider event your backend has verified as authentic and uses to confirm payment status |
| **Idempotent handling** | Processing the same event/outcome safely more than once without causing duplicate effects |
| **Duplicate event** | The same event delivered again; must be handled without double fulfillment |
| **Delayed event** | An event that arrives later than expected; requires safe pending states and patience for trusted confirmation |
| **Test mode** | A non-live environment for practicing payment flows without real money |
| **Live mode** | The real environment where actual payments occur; must be kept clearly separate from test mode |
| **Payment secret** | Sensitive credentials or signing material used with a payment system; must never be logged or shared |

---

## Notes / payment-safety checklist

```
Today I learned:
-
-
-

Fictional flow I mapped (product, amount, order ID):
-

Where card details are entered (and where they are NOT):
-

How I confirm payment status (trusted path):
-

Duplicate-event rule I would use:
-

Delayed-event rule I would use:
-

Payment-safety checklist:
- [ ] Never collect or handle raw card numbers or security codes
- [ ] Never log payment secrets (API keys, webhook/signing secrets, tokens)
- [ ] Verify payment status from trusted server-side provider events (not browser-only signals)
- [ ] Handle duplicate and delayed events safely (idempotent/state-based)
- [ ] Use test mode before any real launch and clearly separate test from live
- [ ] No real providers, accounts, credentials, or network calls in practice

Privacy/scope safeguards I followed:
-

Something I'm still unsure about:
-
```

**Tomorrow (Day 6):** Transactional email and notifications — sending the right message at the right time (concepts, safety, and clear user communication).