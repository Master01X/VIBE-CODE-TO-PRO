# Week 8 · Day 2: Authentication — Sign-Up, Login, Sessions, and Password Resets

**Study time:** ~1.5 hrs  |  **Reading:** ~45 min  |  **Practice / Exercise:** ~35 min  |  **Quiz + notes:** ~10 min

## What you'll learn today
- What **authentication** means (proving who someone is) and how it differs from **authorization** (what they may access)
- The beginner-safe building blocks of account access: **sign-up**, **login**, **sessions**, and **password resets**
- Why beginners should use a **proven, maintained authentication provider** and **never roll their own password or session system**
- How to keep **secrets out of client code** and avoid collecting **unnecessary personal information**
- How to think about **safe, high-level account-recovery flows** without using real credentials or live integrations
- How to map a fictional app's sign-up, login, and recovery flow on paper with clear, observable completion criteria

---

## 1. The big picture: proving identity safely

Imagine a fictional app called **StoryShelf**, where people save private reading lists and notes. Before StoryShelf shows someone's private list, it needs to answer a basic question: **"Who is using this app right now?"**

Answering that question is **authentication**.

**Jargon check:** **Authentication** is the process of confirming a person's identity (for example, confirming that the person trying to access an account is the account owner).

Authentication is different from a related idea:

- **Authentication** asks: *"Who are you?"*
- **Authorization** asks: *"What are you allowed to do?"*

**Jargon check:** **Authorization** is the process of deciding what an authenticated person may access or do (for example, whether they can view their own reading list or an admin-only page).

You need both in real apps, but they are not the same job. A sign-in screen that correctly recognizes someone is solving an authentication problem. Deciding which notes that person may read or edit is an authorization problem. **Day 3** will go deeper into authorization and per-user access boundaries.

> **Safety rule for this lesson:** We will use a fictional app and paper/local-only examples. Do **not** create real accounts, enter real passwords, connect to a live sign-in service, install packages, or test with real personal data.

---

## 2. The four pieces you will see in most account systems

Most beginner projects need the same core account flows. Here is what each one means in plain language.

| Flow | What it is for | Simple StoryShelf example | What should happen after success |
|---|---|---|---|
| **Sign-up** | Create a new account | A new reader creates a StoryShelf account | The app creates the account record and establishes that the person is signed in (or asks them to verify/sign in, depending on the provider's flow) |
| **Login** (sign-in) | Prove identity for an existing account | A returning reader signs in | The app confirms identity and starts a session |
| **Session** | Remember that someone is signed in for a period of time | The reader refreshes the page and stays signed in | The app recognizes the signed-in user without asking for the password on every click |
| **Password reset** | Help someone regain access when they cannot sign in with their password | A reader forgot their password | The app offers a safe, provider-managed recovery flow that helps the real owner regain access |

These flows feel simple on the surface, but each one has security-sensitive details: password handling, account recovery, session expiration, abuse prevention, and protection against common attacks. That is why the implementation choice matters so much.

---

## 3. Use a proven, maintained authentication provider (never roll your own)

A **proven, maintained authentication provider** is a trusted service or library built and actively maintained by people who focus on authentication security (for example, established identity platforms or well-maintained auth frameworks). The exact product is not the lesson today; the principle is:

**Do not build your own password storage, login, session, or password-reset system as a beginner.**

**Jargon check:** To **roll your own** security system means to design and implement it yourself instead of using a well-tested, maintained solution.

### Why this matters

Password and session systems must handle many things correctly at once:

- **Password storage:** passwords must never be stored as plain text; secure systems use strong, purpose-built password-hashing methods and protections
- **Login protection:** systems must reduce risks like guessing, brute-force attempts, and account abuse
- **Session safety:** sessions must be created, stored, expired, rotated, and invalidated carefully
- **Recovery safety:** password-reset flows must help the real owner without making it easy for someone else to take over the account
- **Ongoing maintenance:** security threats and best practices change over time, so auth code must be updated and reviewed

A custom "quick" login system can look fine in a demo but fail in dangerous ways. Using a proven provider does not remove your responsibility, but it gives you safer defaults and reduces the chance of serious mistakes.

> **Beginner rule:** For real projects, choose a proven, maintained authentication provider and follow its official documentation. In this course, we focus on understanding the flows and safety decisions, not building a custom auth backend.

---

## 4. Authentication vs authorization: a clear boundary

Beginners often mix these up because they happen close together: a person signs in, then sees their data. But they are separate checks.

| Question | Category | StoryShelf example |
|---|---|---|
| "Is this person signed in as Maya?" | Authentication | The app confirms Maya's identity after login |
| "May this person view Maya's private reading list?" | Authorization | The app allows access because the list belongs to Maya |
| "May this person view Sam's private reading list?" | Authorization | The app denies access, even if the person is signed in (because they are not Sam) |
| "May this person open an admin-only settings page?" | Authorization | The app checks permissions/role after confirming identity |

A useful way to remember it:

- **Authentication** happens when the app establishes identity (sign-up, login, valid session).
- **Authorization** happens when the app decides what that identity may access.

Being signed in is not the same as being allowed to do everything. **Tomorrow (Day 3)**, we will focus on authorization and per-user access boundaries.

---

## 5. Secrets, client code, and personal data: what must stay protected

### Keep secrets out of client code

**Client code** is code that runs on the user's device (for example, in a web browser or mobile app). Users and attackers can often inspect client-side code and network behavior.

**Jargon check:** A **secret** is sensitive information that must be kept private, such as an API key, private token, signing key, database credential, or provider secret.

**Rule:** Never put secrets in client code. Do not hard-code them in frontend files, commit them to source control, or paste them into screenshots, chat messages, or logs.

In a safe design:

- public configuration that is truly safe to expose may be used on the client (only if the provider's documentation says it is public)
- secrets and sensitive verification decisions stay on trusted server-side systems managed by you or your auth provider
- the client may start a sign-in flow, but it must not be trusted to decide sensitive permissions or hold private keys

### Avoid collecting unnecessary personal information

**Personal information** is information that identifies or can be linked to a person (such as name, email address, phone number, or other identifying details).

Collect only what you actually need. For example, if StoryShelf only needs an email-based account for sign-in and recovery, do not ask for a phone number, birthday, home address, or other extra details "just in case."

Why this matters:

- **Privacy:** people share less risk when you store less data
- **Security:** fewer sensitive details means less to protect if something goes wrong
- **Trust:** clear, minimal data collection is easier to explain and justify

**Good practice:** be intentional about every field you collect, explain why it is needed, and prefer provider-supported options that reduce the amount of sensitive data your app handles directly.

---

## 6. Safe, high-level account-recovery flows (without real credentials)

People sometimes forget passwords or lose access to sign-in methods. A **password reset** (or account-recovery flow) helps the legitimate account owner regain access. Because this is a common target for abuse, recovery must be designed carefully.

Below is a **high-level** view of what a safe recovery flow usually looks like when handled by a proven, maintained provider. This is conceptual only — no real emails, codes, links, credentials, or live integrations.

### A safe high-level recovery flow

1. **Request:** A person says "I can't sign in" and asks to reset the password for an account identifier (such as the email address on the account).
2. **Neutral response:** The app shows a generic message (for example, "If an account matches, we'll send instructions"). It does not confirm whether the account exists, to avoid leaking account information.
3. **Provider-managed verification step:** The auth provider handles a recovery method (for example, sending a time-limited recovery message to a trusted contact method already associated with the account). The exact mechanism and security checks belong to the provider.
4. **Safe reset action:** If the person successfully completes the provider's verification, they set a new password through the provider's secure flow.
5. **Session and security follow-up:** The system may require sign-in again and/or invalidate old sessions according to provider settings and security policy.

### Safety guidance for recovery

- **Do not reveal too much:** avoid messages like "No account found for that email" or "Wrong recovery code" in ways that help attackers probe accounts.
- **Do not improvise recovery:** do not create your own "security questions," email-the-password, or manual reset shortcuts.
- **Do not expose secrets or recovery details in client code:** recovery tokens, secrets, and verification logic must be handled by trusted systems/provider flows.
- **Use minimal data:** collect only the information needed to start recovery.
- **Plan for change:** after recovery, old sessions may need to be invalidated so a stolen session cannot keep working.

> **Important:** Real recovery flows include additional protections (rate limiting, abuse detection, expiration, auditing, and more). Beginners should rely on a proven provider's built-in protections rather than trying to recreate them.

---

## 7. Worked user-flow example: StoryShelf on paper

Let's trace a fictional, paper-only example for **StoryShelf** (a private reading-list app). This example shows the *flow and decisions*, not implementation code or real credentials.

### Scenario

Maya wants to save book notes in StoryShelf. Later, she forgets her password and needs account recovery.

### Flow A: Sign-up

1. **User action (client):** Maya opens the StoryShelf sign-up screen and enters only the information StoryShelf needs (for this example, an email address and a password) in a fictional form.
2. **App hands off to provider:** StoryShelf uses its chosen proven auth provider's sign-up flow (conceptually). StoryShelf does not implement its own password-storage logic.
3. **Provider handles sensitive work:** The provider validates input according to its rules and securely handles credential setup.
4. **Result:** Maya's account is created (or placed in a provider-defined verification state). A sign-in/session state is established according to the provider's flow.
5. **What StoryShelf can now do:** treat Maya as an authenticated user — but it still must make authorization decisions before showing private data.

**Observable completion criteria (paper/local-only):**
- You can name the actor (Maya), the goal (create account), and the handoff to a proven auth provider.
- You can state that StoryShelf does **not** store the password itself in custom code.
- You can identify the point where authentication becomes relevant (identity established).

### Flow B: Login and session

1. **User action:** Maya returns later and signs in through the provider-supported login flow.
2. **Authentication check:** The provider verifies the credentials using its secure process.
3. **Session starts:** The provider/app establishes a session so Maya stays signed in for a period of time.
4. **Later request:** Maya refreshes the page or returns to her reading list.
5. **Session check:** The app recognizes the existing valid session and treats Maya as authenticated without asking for the password again.
6. **Authorization check (separate):** When Maya opens "My Reading List," the app checks that this authenticated user may access that specific list.

**Observable completion criteria:**
- You can explain why a session avoids repeated password prompts.
- You can point to at least one authentication check and one authorization check in the flow.
- You can state that a valid session identifies the user but does not grant access to other users' private data.

### Flow C: Password reset (safe, high-level)

1. **User action:** Maya clicks "Forgot password?" on the sign-in screen.
2. **Request:** She submits the account identifier StoryShelf uses for recovery (kept minimal).
3. **Neutral response:** StoryShelf shows a generic message: "If an account matches, we'll send instructions."
4. **Provider-managed recovery:** The auth provider handles verification and recovery steps using its built-in protections.
5. **New password set:** After successful verification in the provider flow, Maya sets a new password.
6. **Follow-up:** Maya signs in again; old sessions may be invalidated based on provider/security settings.

**Observable completion criteria:**
- Your flow uses a neutral response that does not confirm account existence.
- You explicitly mark recovery as **provider-managed** (not custom-built).
- You do not include real credentials, real links/codes, or live integrations.

---

## 8. Privacy and safety guidance (read before the exercise)

Use these rules whenever you design or discuss authentication:

- **Use a proven, maintained auth provider.** Never roll your own password, login, session, or reset system.
- **Separate concerns:** authentication = who is signed in; authorization = what they may access.
- **Keep secrets out of client code.** No API secrets, private tokens, signing keys, or credentials in frontend files, commits, or chats.
- **Minimize personal information.** Collect only the fields you truly need and avoid storing extra identifying data.
- **Use safe recovery language and flows.** Prefer neutral responses and provider-managed recovery; never expose whether an account exists through detailed error messages.
- **No real credentials or live testing for this lesson.** Use fictional people, fictional apps, and paper/local-only notes.
- **If unsure, choose the safer option:** less data collected, less logic in the client, and more reliance on proven provider defaults.

---

## Key terms

| Term | Meaning |
|---|---|
| **Authentication** | Confirming who a person is (identity) |
| **Authorization** | Deciding what an authenticated person may access or do (permissions/access) |
| **Sign-up** | The process of creating a new account |
| **Login (sign-in)** | The process of proving identity for an existing account |
| **Session** | A period/state in which the app remembers that a user is signed in |
| **Password reset** | A recovery flow that helps the legitimate account owner regain access when they cannot sign in with their password |
| **Authentication provider** | A proven, maintained service or library that handles authentication flows and security-sensitive details |
| **Client code** | Code that runs on the user's device (such as in a browser), where secrets must not be stored |
| **Secret** | Sensitive information that must remain private (for example, private keys, API secrets, or tokens) |
| **Personal information** | Information that identifies or can be linked to a person (such as an email address or phone number) |
| **Account recovery** | The process of helping a legitimate user regain account access through safe, provider-managed steps |

---

## Practice / Exercise (≈35 min): Paper/local-only auth-flow checklist

**Goal:** Design a fictional app's sign-up, login, session, and password-reset flows on paper (or in a local note) with safe, observable completion criteria. Do **not** create accounts, use real credentials, connect to services, install packages, or run networked tools.

### Fictional scenario

You are planning **StoryShelf**, a fictional app where people save private reading lists. The team wants a beginner-safe plan that uses a proven, maintained authentication provider.

### Step 1: Define the app and data-minimization choices (5 min)

Write down:
1. **Fictional app name and purpose:** (use StoryShelf or choose your own fictional app)
2. **What users need accounts for:** (one sentence)
3. **Minimum information to collect for sign-up/login:** (choose only what is needed; prefer minimal fields)
4. **Information you will not collect:** list at least two unnecessary personal details you will avoid

**Observable completion criteria:**
- You named a fictional app and purpose.
- You listed minimal sign-up information and at least two personal data fields you will not collect.

### Step 2: Map sign-up and login flows (10 min)

Create a two-column note for **Sign-up** and **Login**. For each flow, include:
- **User goal**
- **What the user sees/does** (fictional UI steps)
- **What the proven auth provider handles** (high level)
- **What success means** (authentication outcome)
- **One safety note** (for example, no custom password storage, no secrets in client code)

**Observable completion criteria:**
- Both flows are written with at least 3 steps each.
- Each flow explicitly mentions a **proven, maintained authentication provider**.
- Each flow includes a clear success outcome.

### Step 3: Map session behavior and an authorization boundary (10 min)

Write a short **Session** section that answers:
1. After login, what does it mean for the user to have an active session?
2. What should happen when the user returns later or refreshes while the session is still valid?
3. What should happen when the session expires or is no longer valid?
4. Give one example of an **authorization** check that happens *after* authentication in your fictional app.

**Observable completion criteria:**
- You described valid-session behavior and expired/invalid-session behavior.
- You included at least one example that correctly distinguishes authentication from authorization.

### Step 4: Map a safe password-reset flow (10 min)

Create a **Password reset** flow with 4-6 high-level steps. Your flow must include:
- a "forgot password" starting point
- a **neutral response** that does not confirm whether an account exists
- a statement that verification/recovery is **provider-managed**
- what happens after successful recovery (for example, set new password and sign in again)
- no real credentials, links, codes, or live integrations

**Observable completion criteria:**
- Your reset flow contains 4-6 steps in order.
- Your flow includes a neutral response and provider-managed recovery.
- Your flow contains no real personal data, secrets, or live-service details.

### Use the Auth Flow Simulator

1. Open **Auth Flow Simulator** with the button at the top of this lesson, or from the Spec Pack, and work through three rounds of sign-in plans.
2. Decide which fields the app needs and which flow steps are unsafe. Then predict each request: allowed, sign in first or denied.

### Notes/auth-flow checklist (mark when complete)

- [ ] I described sign-up, login, session, and password-reset flows for a fictional app
- [ ] I distinguished **authentication** (who is signed in) from **authorization** (what they may access)
- [ ] I stated that a **proven, maintained authentication provider** handles sensitive auth work (no custom password/session system)
- [ ] I kept **secrets out of client code** in my design notes
- [ ] I minimized **personal information** and listed data I will not collect
- [ ] I wrote a **safe, high-level password-reset flow** with a neutral response and no real credentials/live integrations
- [ ] All examples are paper/local-only and use fictional data

### Worked paper example (use this to check your thinking)

**Fictional app:** StoryShelf — save private reading lists.

- **Minimal sign-up data:** email address (or another provider-supported identifier), password handled by provider. **Not collected:** phone number, home address.
- **Sign-up:** Maya opens sign-up → submits minimal info in a fictional form → proven auth provider creates/handles account credentials securely → Maya is signed in or prompted by provider flow → success = authenticated account exists.
- **Login:** Maya returns → signs in via provider flow → provider verifies identity → session starts → success = Maya is authenticated.
- **Session:** while session is valid, StoryShelf recognizes Maya after refresh; if session expires, StoryShelf asks her to sign in again. **Authorization example:** Maya may open her own reading list, but not Sam's.
- **Password reset:** Maya chooses "Forgot password?" → enters account identifier → app shows "If an account matches, we'll send instructions" → provider manages verification and recovery → Maya sets a new password in provider flow → Maya signs in again.

---

## Quiz (answers at the bottom)

Answer in your own words first, then check.

1. What is **authentication**, and what question does it answer?
2. What is **authorization**, and how is it different from authentication?
3. Why should beginners use a proven, maintained authentication provider instead of rolling their own password/session system?
4. Name the purpose of each flow: sign-up, login, session, and password reset.
5. Why must secrets be kept out of client code?
6. Give two examples of personal information you should avoid collecting unless truly necessary.
7. What is a safe, high-level response to a password-reset request, and why is it safer than confirming whether an account exists?
8. In StoryShelf, Maya is signed in and tries to open Sam's private reading list. Is this mainly an authentication problem or an authorization problem? Why?

<details>
<summary>Answers</summary>

1. **Authentication** confirms who a person is. It answers: "Who is signed in?" (or "Can this person prove their identity?")
2. **Authorization** decides what an authenticated person may access or do. Authentication is about identity; authorization is about permissions/access boundaries.
3. Password storage, login, sessions, and recovery are security-sensitive and easy to get wrong. Proven, maintained providers offer safer defaults, tested flows, and ongoing updates that beginners are unlikely to match with a custom system.
4. **Sign-up** creates a new account. **Login** proves identity for an existing account. **Session** keeps the app aware that the user is signed in for a period of time. **Password reset** helps the legitimate owner regain access when they cannot sign in with their password.
5. Client code runs on the user's device and can be inspected or manipulated. Putting secrets there can expose private keys/tokens and allow attackers to abuse systems.
6. Examples include phone number, home address, birthday, government ID numbers, or any other identifying details not required for the app's purpose. (Any two reasonable unnecessary examples are acceptable.)
7. A safe response is neutral, such as "If an account matches, we'll send instructions." It avoids revealing whether an account exists, which reduces account-enumeration risk while still supporting legitimate recovery.
8. It is mainly an **authorization** problem. Maya may be authenticated (signed in), but authorization determines whether she may access Sam's private data (she should not).

</details>

---

## Your notes / auth-flow checklist template

```text
Fictional app and purpose:
-
Minimum personal information I will collect (and why):
-
Personal information I will NOT collect:
-

Authentication (who is signed in):
-
Authorization (what they may access):
-

Sign-up flow (high level):
1.
2.
3.

Login flow (high level):
1.
2.
3.

Session behavior:
- When valid:
- When expired/invalid:

Password reset flow (safe, high level, provider-managed):
1.
2.
3.
4.

Safety reminders:
- Use a proven, maintained auth provider (never roll my own):
- Keep secrets out of client code:
- Use neutral recovery responses / no real credentials:
- Something I'm still unsure about:
```

**Tomorrow:** Authorization and per-user access boundaries — deciding what a signed-in user may see or change, and how to protect private data by checking permissions (not just login status).