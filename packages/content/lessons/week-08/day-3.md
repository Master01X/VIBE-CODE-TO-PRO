# Week 8 · Day 3: Authorization — Who May Read or Change What

**Study time:** ~1.5 hrs  |  **Reading:** ~45 min  |  **Practice:** ~35 min  |  **Quiz + notes:** ~10 min

## What you'll learn today
- The difference between **identity** (who someone is) and **permissions** (what that identity is allowed to do)
- How **authorization** decides who may read or change which records in an app
- What **ownership** means and why users should only access their own data unless a clear rule allows more
- How **least privilege**, **role-based rules**, and **ownership rules** reduce risk
- Why authorization must be enforced with **server-side checks** on every relevant request
- What **safe denial behavior** looks like: deny by default, reveal as little as necessary, and avoid leaking private details
- How to test both **allowed** and **denied** cases with an offline permission matrix
- How privacy-minded thinking and safe error guidance protect people, not just systems

---

## 1. Identity and permissions are different questions

It is easy to mix these ideas up, but they answer different questions:

| Question | Concept | Example in a fictional app |
|---|---|---|
| "Who are you?" | **Identity** (authentication confirms identity) | "This request is from Sam." |
| "What are you allowed to do?" | **Permissions** (authorization decides access) | "Sam may read Sam's notes, but Sam may not read Alex's notes." |

**Authentication** is the process of confirming identity. **Authorization** is the process of deciding whether an authenticated (or anonymous) identity may perform a specific action on a specific resource.

Knowing who someone is does **not** automatically mean they may do everything. A signed-in user is still not allowed to edit another user's private record, view an admin-only report, or change settings outside their role. Good systems treat identity and permissions as separate checks.

> **Safety note:** This lesson is defensive and conceptual. The goal is to design and review safe access rules for apps you build or maintain. Do not attempt to bypass access controls, probe systems you do not own, or test third-party services without explicit permission.

---

## 2. Authorization answers: who may read or change which records?

Every meaningful action in an app can be described as a combination of:

1. **Subject:** who is making the request (for example, a guest, a signed-in user, a support agent, or an administrator)
2. **Action:** what they want to do (for example, read, create, update, delete, export)
3. **Resource/record:** what they want to act on (for example, "my profile", "my note", "someone else's note", "the billing settings")
4. **Condition:** any rule that must also be true (for example, "only if they own the record", "only if the account is active", "only during normal app use")

When you design authorization, be specific. "Users can access notes" is too vague. A clearer rule is: "A signed-in user may read and edit notes they own; they may not read, edit, or delete notes owned by someone else; an administrator may view a support summary when needed for account help, but not private note contents unless policy explicitly allows it."

This specificity matters because unclear rules create accidental overexposure: a page, button, or request might reveal or change more than it should.

---

## 3. Least privilege: give only the access needed

**Least privilege** means giving each person, role, or component the minimum permissions needed to do its job, and no more.

Why this helps:
- **Limits damage:** if an account is misused or a mistake happens, fewer records can be affected.
- **Reduces accidents:** people are less likely to change data they were never supposed to touch.
- **Protects privacy:** fewer people and features can see sensitive information.
- **Makes rules easier to reason about:** narrow permissions are clearer than broad "can do everything" access.

Examples of least privilege in plain language:
- A student using a notes app can manage their own notes, but cannot manage other students' accounts.
- A support role may view enough account status information to help, but does not need full access to all private content.
- A reporting feature may read only the fields needed for a summary, not every sensitive field in a record.

When in doubt, start with **deny by default** and grant access only when there is a clear, justified need.

---

## 4. Roles, ownership, and record-level rules

Many apps combine two kinds of authorization rules:

### Role-based rules
A **role** is a named set of permissions (for example, Reader, Member, Support, Admin). Role-based rules answer questions like "Can an admin manage workspace settings?" or "Can a guest create records?"

### Ownership rules
**Ownership** means a record belongs to a specific user or account. Ownership rules answer questions like "Is this note mine?" or "Is this profile record about me?"

Real decisions often need **both**. A role might allow an action in general, but ownership (or another condition) still limits which records are affected.

| Rule type | What it checks | Example |
|---|---|---|
| Role rule | The user's role/permission set | "Only admins can change workspace settings." |
| Ownership rule | Whether the user owns the record | "A member can edit only their own profile." |
| Combined rule | Role plus ownership/condition | "Support can view account status for a ticket, but cannot edit personal notes." |

**Users should only access their own data** unless there is an explicit, documented reason for broader access (for example, an authorized admin function with clear limits). Even then, access should be narrow, logged where appropriate in real systems, and reviewed carefully.

---

## 5. Worked example: a fictional app and access rules

Imagine a fictional app called **Lantern Notes**. It lets people keep private study notes.

### People and roles
- **Guest:** not signed in
- **Member:** signed-in user (Sam or Alex)
- **Admin:** trusted account manager for the app

### Records
- **Profile:** belongs to one member (name and study goal)
- **Note:** belongs to one member (title and note body)

### Access-rule decisions
The team writes explicit rules before building screens or request handlers:

| Subject | Action | Record | Allowed? | Rule / reason |
|---|---|---|---|---|
| Guest | Read | Sam's note | No | Not signed in; private user data is not public. |
| Guest | Create account/profile | Own new profile | Yes (specific flow) | Allowed only through the intended sign-up flow. |
| Member (Sam) | Read | Sam's note | Yes | Ownership rule: user may read their own data. |
| Member (Sam) | Update | Sam's note | Yes | Ownership rule: user may change their own data. |
| Member (Sam) | Read | Alex's note | No | Not owner; no permission to access another user's private data. |
| Member (Sam) | Delete | Alex's note | No | Not owner; deny by default. |
| Member (Sam) | Read | Sam's profile | Yes | Ownership rule. |
| Member (Sam) | Update | Workspace settings | No | Role rule: members do not manage app-wide settings. |
| Admin | Update | Workspace settings | Yes | Role rule with least privilege: admin may manage settings, not read private note bodies by default. |
| Admin | Read | Alex's private note body | No (by default) | No clear need; least privilege and privacy protection apply. |

Notice the careful wording: "by default", "specific flow", and "not read private note bodies by default." Good authorization rules are explicit about limits, not just permissions.

A useful test question for each row: **"If this request came from the server's point of view, with no trusted UI hiding buttons, should it still be allowed?"** The answer must come from the rule, not from the screen.

---

## 6. Server-side checks on every relevant request

A user interface can hide a button, disable a form, or show a different page, but UI changes are **not** security controls. A person can still send a request directly, reuse an old link, or modify a client-side interaction. That is why authorization must be enforced on the **server side** (or in the trusted backend/service layer that controls access to data).

**Every relevant request** must be checked, including:
- reading a record (not just changing it)
- listing/searching records (results must only include records the requester may see)
- creating, updating, and deleting records
- exports, downloads, and detail views
- actions triggered by background jobs or internal app features that act on behalf of a user

A defensive server-side check usually follows this logic:
1. Confirm identity (if required for the action).
2. Identify the requested action and the exact target record(s).
3. Load or evaluate ownership/role/conditions from trusted data.
4. **Deny by default** if the rule does not clearly allow the action.
5. Return only the data the requester is allowed to see.

Do not rely on hidden fields, browser-only checks, or "the user would never click that" assumptions. The server must make the final decision.

---

## 7. Safe denial behavior and privacy-minded errors

When access is denied, the app should protect people and information. **Safe denial behavior** means refusing the action without revealing unnecessary details.

### Principles for safe denial
- **Deny by default:** if a rule is missing, unclear, or fails, do not allow access.
- **Be consistent:** avoid responses that help someone infer private information (for example, revealing whether a hidden record exists when they should not know).
- **Keep messages clear but minimal:** the user needs to know the action was not allowed or could not be completed; they do not need internal rule logic, database details, record IDs, or stack traces.
- **Protect privacy:** do not include other people's data, private note contents, internal identifiers, or sensitive system details in errors, logs shown to users, or page content.
- **Offer a safe next step when appropriate:** for example, "Sign in to continue," "You do not have access to this page," or "Contact support if you believe you should have access" — without confirming private records.

### Safer vs riskier error messages (conceptual)

| Situation | Riskier message | Safer message |
|---|---|---|
| User asks for a note they do not own | "Note 482 belongs to Alex Rivera." | "You do not have access to this item." |
| Request is missing permission | "Authorization failed: role=member, owner_id=17, policy=notes.admin_only." | "You do not have permission to perform this action." |
| Record lookup during unauthorized access | "Record exists but access denied." (can leak existence) | Use a consistent, minimal denial response appropriate to the app's privacy needs. |
| Unexpected internal failure | Shows stack trace or database query | "Something went wrong. Please try again." (with internal details kept in protected, privacy-aware logs) |

The exact wording depends on the product, but the pattern is stable: **clear to the legitimate user, unhelpful to misuse, and respectful of privacy**.

---

## 8. Testing allowed and denied cases with a permission matrix

Authorization is easy to get wrong if you only test the "happy path." You must test both **allowed** cases and **denied** cases.

A **permission matrix** is a table that lists subjects, actions, records/conditions, expected results, and observed results. It helps you review rules systematically.

### Why test denied cases?
- A missing server-side check often shows up as "this should have been blocked."
- Ownership bugs can allow one user to read or change another user's data.
- Overly broad roles violate least privilege.
- Inconsistent denial behavior can leak private information.

### How to test offline (no network, no accounts)
You can evaluate authorization without running a live system:
1. Write the rules clearly (roles, ownership, conditions).
2. Create a permission matrix with realistic allowed and denied scenarios.
3. For each row, ask: "Given this identity and this exact record, should the action be allowed?"
4. Compare the **expected** decision to the rule/design (or to a local design/spec you are reviewing).
5. Mark mismatches as issues to fix in the design.

This is a reasoning and review exercise. It produces observable completion criteria: every row has an expected decision, a reason, and an observed/reviewed result.

---

## 9. Privacy and responsible design reminders

- **Collect and expose less:** show only the data needed for the task.
- **Separate identity from permission:** being known is not the same as being allowed.
- **Protect other people's data:** your own convenience never justifies broad access to someone else's records.
- **Use fictional/test data in exercises:** in this course, practice with made-up names and placeholder records (for example, Sam, Alex, "Study Plan Note").
- **Document assumptions:** if a rule depends on account state, ownership, or role, write it down so it can be checked.
- **Review before sharing:** do not include real personal data, secrets, or private system details in notes, screenshots, or AI chats.

---

## Key terms

| Term | Meaning |
|---|---|
| **Identity** | Who a person or system is claimed/confirmed to be (for example, "Sam"). |
| **Authentication** | The process of confirming identity. |
| **Authorization** | The process of deciding what an identity is allowed to do. |
| **Permission** | A specific allowed action on a resource (for example, "read own note"). |
| **Role** | A named set of permissions assigned to a type of user (for example, Member, Admin). |
| **Ownership** | A relationship showing that a record belongs to a specific user/account. |
| **Least privilege** | Giving only the minimum access needed to perform a task. |
| **Deny by default** | Refusing access unless a rule explicitly allows it. |
| **Server-side check** | An authorization decision enforced by trusted server/backend logic, not by the UI alone. |
| **Permission matrix** | A table used to review expected allowed/denied outcomes for subjects, actions, and records. |

---

## Practice / Exercise: Offline permission-matrix review (Lantern Notes)

**Goal:** build and evaluate a permission matrix for the fictional **Lantern Notes** app. You will decide who may read or change which records, apply least privilege and ownership rules, and plan safe denial behavior. Do this on paper or in a local text note. **No network, no accounts, no installs, and no dependencies.**

### Scenario
Lantern Notes stores private study notes. People and records:

- **Guest:** not signed in
- **Sam:** Member, owns Profile S and Note S1 ("Study Plan")
- **Alex:** Member, owns Profile A and Note A1 ("Lab Ideas")
- **Riley:** Admin, manages workspace settings but should not read private note bodies by default

Actions to consider: **read**, **create**, **update**, **delete** (and "manage settings" where relevant).

### Step 1: Write the rules in plain language (8 min)
Create a short "Rules" section with at least:
1. One sentence distinguishing **identity** from **permissions**.
2. One **ownership** rule (users access their own data).
3. One **role** rule (what an admin may or may not do).
4. One **least privilege / deny-by-default** statement.
5. One **server-side check** statement ("every relevant request must be checked...").

**Completion check:** you have 5 clear rule statements that another learner could apply consistently.

### Step 2: Build the permission matrix (12 min)
Copy this template and fill in every row. Add at least **two more rows** of your own (include at least one more denied case).

| # | Subject (identity/role) | Action | Target record/resource | Expected result (Allow/Deny) | Reason (ownership/role/least privilege) | Safe denial message (if denied) | Observed/reviewed result |
|---|---|---|---|---|---|---|---|
| 1 | Guest | Read | Note S1 (Sam) |  |  |  |  |
| 2 | Sam (Member, owner) | Read | Note S1 (Sam) |  |  |  |  |
| 3 | Sam (Member) | Update | Note S1 (Sam) |  |  |  |  |
| 4 | Sam (Member) | Read | Note A1 (Alex) |  |  |  |  |
| 5 | Sam (Member) | Delete | Note A1 (Alex) |  |  |  |  |
| 6 | Sam (Member) | Update | Workspace settings |  |  |  |  |
| 7 | Riley (Admin) | Update | Workspace settings |  |  |  |  |
| 8 | Riley (Admin) | Read | Note A1 body (Alex) |  |  |  |  |
| 9 | *(your case)* |  |  |  |  |  |  |
| 10 | *(your case)* |  |  |  |  |  |  |

Guidance:
- For each **Deny** row, write a **safe denial message** that does not leak who owns the record, whether it exists, or internal policy details.
- For each row, mark **Observed/reviewed result** as `Matches` if the expected result follows your rules, or `Needs fix` if your rules/design would produce the wrong outcome.

**Completion check:** at least 10 rows are complete, every row has an expected result and reason, every denied row has a safe denial message, and every row has an observed/reviewed result.

### Step 3: Verify server-side and privacy thinking (8 min)
Answer these prompts in your notes:
1. Pick two denied rows. Explain why hiding a button in the UI would **not** be enough and what must be checked on the **server side** for every relevant request.
2. Identify one row where **least privilege** prevents unnecessary access (even for an admin or signed-in user). Explain why.
3. Review your denial messages: do any of them reveal another person's name, record ownership, record existence, or internal IDs? Rewrite any risky message to be minimal and privacy-preserving.
4. List two kinds of **safe example data** you used (and confirm you used no real personal data or secrets).

**Completion check:** you explained server-side enforcement for two denied cases, identified one least-privilege decision, confirmed denial messages are safe, and listed two safe example data items.

### Step 4: Test your matrix against "allowed and denied" coverage (7 min)
Check that your matrix includes:
- at least **3 allowed** cases and **3 denied** cases
- at least one case where a user tries to access **someone else's data**
- at least one **role-based** denial or allowance
- at least one **ownership-based** denial or allowance
- at least one case showing that **read** access is controlled (not only updates/deletes)

Write a 2-3 sentence summary: "What I verified, what I would fix or clarify, and what still needs a clear rule."

**Completion check:** your coverage checklist is satisfied and you wrote the 2-3 sentence summary.

### Final checklist
- [ ] I explained the difference between **identity** and **permissions**
- [ ] I applied **least privilege**, **ownership**, and **role** rules in a fictional app
- [ ] I completed a permission matrix with at least 10 rows, including allowed and denied cases
- [ ] Every denied case has a **safe, privacy-preserving denial message**
- [ ] I explained why **server-side checks** are required on every relevant request
- [ ] I used only **fictional/offline** data with **no network, accounts, installs, or dependencies**

---

## Quiz (answers at the bottom)

1. What is the difference between **identity** and **permissions**?
2. Why should users only access their own data by default, and what concept describes giving no more access than needed?
3. A page hides the "Delete" button for Alex's note when Sam is viewing the app. Why is that not enough to protect the data?
4. What is **safe denial behavior**, and why can an error like "Record exists but access denied" be risky in some cases?
5. Give one example of an **allowed** case and one example of a **denied** case for the fictional Lantern Notes app, including the reason.
6. Why should you test both allowed and denied cases in a permission matrix?
7. An admin role exists in an app. Does that mean the admin should be able to read every private note by default? Explain using least privilege.

<details>
<summary>Answers</summary>

1. **Identity** is who someone is (confirmed through authentication). **Permissions** are what that identity is allowed to do (decided through authorization). Knowing who someone is does not automatically grant every action.
2. Users should only access their own data to protect privacy and prevent accidental or unauthorized changes. **Least privilege** means giving only the minimum access needed; broader access should require an explicit, justified rule.
3. Hiding a button is only a UI change. A request can still be made outside the UI, so the **server side** must check authorization on every relevant request and deny actions that are not allowed.
4. **Safe denial behavior** means denying access by default with clear but minimal messages that do not leak sensitive details. Saying "record exists but access denied" can be risky because it may reveal the existence of private data the requester should not be able to discover.
5. Example allowed case: Sam (owner) may **read** Note S1 because of the ownership rule. Example denied case: Sam may not **read** Note A1 because Sam does not own Alex's data and has no explicit permission. (Other correct examples are fine if the reason matches the rules.)
6. Testing only allowed cases can miss missing checks, ownership bugs, and overly broad permissions. Denied-case testing verifies that unauthorized reads/changes are actually blocked and that denial behavior is safe.
7. No. **Least privilege** means even an admin should have only the access needed for their responsibilities. Reading every private note by default is broader than necessary unless a clearly justified, carefully limited policy requires it.

</details>

---

## Notes / Permission-matrix template

```text
Today I learned:
- Difference between identity and permissions:
- What authorization decides:
- Least privilege means:
- Why server-side checks are required on every relevant request:

Fictional app (Lantern Notes) rules I wrote:
1.
2.
3.
4.
5.

Permission matrix (add rows as needed):
| # | Subject (identity/role) | Action | Target record/resource | Expected (Allow/Deny) | Reason | Safe denial message (if denied) | Observed/reviewed |
|---|---|---|---|---|---|---|---|
| 1 |  |  |  |  |  |  |  |
| 2 |  |  |  |  |  |  |  |
| 3 |  |  |  |  |  |  |  |

Allowed cases I verified:
- 
Denied cases I verified:
- 

One least-privilege decision I made:
- 

Safe error/privacy checks:
- No real personal data, secrets, or private system details included: (yes/no)
- Denial messages are minimal and non-leaking: (yes/no)

Something I'm still unsure about:
- 
```

**Tomorrow (Day 4):** File uploads and storage — how apps accept and store files, why validation and limits matter, and how to handle user-provided files carefully and safely.
