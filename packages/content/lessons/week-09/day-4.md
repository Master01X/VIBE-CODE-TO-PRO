# Week 9 · Day 4: Access Control — Who Can See and Change What?

**Study time:** ~1.5 hrs  |  **Reading:** ~45 min  |  **Practice:** ~35 min  |  **Quiz + notes:** ~10 min

## What you'll learn today

- The difference between **authentication** (who is signed in) and **authorization** (what they may do)
- Why every server-side read and change needs an access decision
- How to describe ownership and role rules before implementing them
- How to check user-to-user data boundaries with fictional test accounts
- Why browser visibility, hidden buttons, and record IDs are not permission checks
- How to record a clear, safe access-control test result

---

## Safety and boundaries

This lesson uses **fictional users and offline test cases only**.

- Use the static StudySprint examples below; do not test a live service or real user account.
- Do not try to access anyone else's data or guess identifiers in a real app.
- Do not use real credentials, customer records, attack payloads, or third-party targets.
- For a real system, only test within written authorization and the approved test environment.

---

## 1. Two separate questions

Authentication and authorization are related, but they are not the same:

| Question | Control | Example |
|---|---|---|
| **Who is making this request?** | Authentication | The session identifies learner Sam |
| **May this person do this action to this resource?** | Authorization | Sam may edit Sam's study plan, but not another learner's plan |

A successful sign-in answers only the first question. Every protected operation still needs to check the second.

> **Rule:** Treat identity as input to an access decision, not as permission by itself.

---

## 2. Write access rules in plain language

Before asking an AI to implement access control, define who owns each resource and which actions each role can take.

For the fictional StudySprint app:

- A learner may read and edit their own study plans.
- A learner may not read or edit another learner's plans.
- A support role may view only the records allowed by the product's documented support process.
- A signed-out visitor may not read private study plans.

Make the rule apply to the **server operation**, not just the screen. Hiding an Edit button is useful interface behavior, but it does not stop another request path from reaching the same operation.

---

## 3. Check access where the resource is used

For each read or change, the server should:

1. Establish the authenticated identity using the app's normal authentication mechanism.
2. Load or scope the requested resource using that identity and the written permission rule.
3. Perform the action only when the rule allows it.
4. Return a consistent response when the resource is absent or not available to that user.

Do not treat a record ID, form field, URL value, or client-supplied `userId` as proof of ownership. The server must use its trusted identity context and its own authorization rule.

### Fictional example

```text
Authenticated learner: Sam
Requested study plan: Sam's plan
Rule: learners can edit only their own plans
Decision: allow the edit
```

```text
Authenticated learner: Sam
Requested study plan: Lee's plan
Rule: learners can edit only their own plans
Decision: deny the edit; leave Lee's data unchanged
```

The check belongs in the server operation that loads or changes the plan. A page that hides Lee's plan from Sam is not enough on its own.

---

## 4. Test data boundaries with a small matrix

Use clearly separated fictional accounts and records in an approved test environment. Write down what should happen before running a test.

| Test identity | Resource owner | Action | Expected result |
|---|---|---|---|
| Signed-out visitor | Sam | Read Sam's private plan | Deny |
| Sam | Sam | Read Sam's plan | Allow |
| Sam | Sam | Edit Sam's plan | Allow |
| Sam | Lee | Read Lee's plan | Deny |
| Sam | Lee | Edit Lee's plan | Deny; Lee's plan remains unchanged |
| Support role | Sam | View a plan | Allow only if the documented support rule grants it |

This is a permission check, not an invitation to probe a production app. Run it with fictional fixtures and the project's normal tests, then record the expected and actual outcomes.

### What to verify

- The server makes the decision for each protected operation.
- Denied actions do not change the protected record.
- A client-provided identity value cannot replace the authenticated identity.
- The result does not reveal private data in an error message or log.
- Any database row-level policy follows the same documented ownership rule.

If the app uses database row-level security or another policy engine, learn the provider's current rules and verify them in a test environment. Application checks and database policies should agree; do not assume one automatically replaces the other.

---

## 5. Keep outcomes useful without leaking data

When access is denied, use the app's established response pattern. It should not disclose the protected record or internal implementation details.

- Show a plain, safe message such as “This study plan isn't available.”
- Avoid displaying database errors, stack traces, or another person's private data.
- Log only what the approved operational process needs; avoid copying sensitive record contents into logs.
- Keep authorization decisions auditable through the project's normal, privacy-aware process.

The same principle applies to file storage, payments, and other integrations: the UI can guide a user, but the server and relevant provider-side policy must enforce the allowed action.

---

## Key terms (add to your notes)

| Term | Meaning |
|---|---|
| **Authentication** | Establishing who is making a request |
| **Authorization** | Deciding whether that identity may perform an action on a resource |
| **Resource owner** | The user or organization a record belongs to under the product rules |
| **Role** | A named set of permissions, such as learner or support |
| **Data isolation** | Ensuring one user or organization cannot access another's protected records |
| **Row-level security** | Database policies that restrict which rows a database operation may access |
| **Trusted identity context** | Identity established by the server's authentication mechanism, not a client-supplied claim |

---

## Practice / Exercise (≈35 min): Verify fictional ownership rules

**Goal:** Turn a plain-language access rule into an offline test matrix. Do not use real accounts or a live application.

### Step 1: State the rule (7 min)

For the fictional StudySprint app, write this in your own words:

> Learners may read and edit their own study plans. They may not read or edit another learner's plan. Signed-out visitors may not read private plans.

Add one sentence describing the approved support role's access rule, or state that support access is not defined and must be clarified before implementation.

**Completion check:** Your rule names the actor, resource, action, and boundary.

### Step 2: Fill out the test matrix (12 min)

Use only fictional identities `Sam` and `Lee`, plus a signed-out visitor. Include at least:

- each user reading their own plan,
- each user attempting to read the other user's plan,
- one edit allowed for the owner,
- one edit denied for a non-owner,
- one signed-out read denied.

For every case, record the expected result and whether the record should change.

**Completion check:** Every case has a clear allow/deny outcome and a data-integrity expectation.

### Step 3: Locate the enforcement point (8 min)

On paper, draw the request flow:

```text
client request → authenticated identity → server permission check → read or change
```

Mark where the server gets the identity and where it applies the ownership rule. Note why a hidden button or client-provided user ID is not a substitute.

**Completion check:** Your diagram places the authorization decision on the server-side operation.

### Step 4: Write a safe result note (8 min)

For one denied fictional case, write:

- expected result,
- actual result (use “not run” if this is only a design exercise),
- whether data changed,
- a safe user-facing message,
- any follow-up for the product owner.

**Completion check:** Your note contains no real data, credentials, internal error details, or third-party target.

### Final checklist

- [ ] I can explain authentication versus authorization
- [ ] I have a plain-language ownership rule
- [ ] I know the server must check permissions for each protected operation
- [ ] I can describe a safe test matrix using fictional accounts
- [ ] I know a hidden button or record ID is not proof of permission
- [ ] I can report a denied action without exposing private data
- [ ] I used no real accounts, production data, or unauthorized targets

---

## Quiz (answers at the bottom)

1. What question does authentication answer? What question does authorization answer?
2. A learner is signed in. Does that automatically let them edit every study plan? Why?
3. Why is hiding an Edit button not a complete access-control check?
4. What is a useful pair of fictional test cases for checking ownership boundaries?
5. What should happen to a record when a non-owner's edit is denied?
6. Why should a server not trust a client-supplied `userId` as proof of ownership?
7. What should you do if a database row-level policy is part of the design?

<details>
<summary>Answers</summary>

1. Authentication establishes who is making the request. Authorization decides whether that identity may take a specific action on a resource.
2. No. The server must apply the product's permission rule to each protected resource and action.
3. A client interface is not the authority; the server operation must enforce the rule even when the action is reached by another route.
4. Example: Sam can read Sam's plan; Sam cannot read or edit Lee's plan. Use fictional fixtures in an approved test environment.
5. The operation must be denied and the protected record must remain unchanged.
6. The client controls its own submitted values. The server should use identity established by its authentication mechanism and apply the authorization rule itself.
7. Read the provider's current documentation and verify the policy in a test environment; make sure it agrees with the application's ownership rules.

</details>

---

## Your notes template

```text
Today I learned:
-
The difference between authentication and authorization:
-
The ownership rule I want to make explicit:
-
One safe access-control test I will remember:
-
```

**Tomorrow:** Learn the basic roles of HTTPS, cookies, and CORS in protecting web application communication.
