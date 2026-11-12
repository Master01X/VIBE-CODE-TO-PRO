# Week 9 · Day 3: Input Validation — Trust the Server, Not the Browser

**Study time:** ~1.5 hrs  |  **Reading:** ~45 min  |  **Practice:** ~35 min  |  **Quiz + notes:** ~10 min

## What you'll learn today

- Why every value from a browser or other client must be treated as **untrusted**
- Why client-side checks help people but do not replace **server-side validation**
- How to define clear rules for required fields, types, lengths, ranges, and allowed choices
- How to give useful validation feedback without exposing internal details or sensitive values
- How to distinguish validation from authentication, authorization, and safe output handling
- How to make a small, offline test table using fictional data

---

## Safety and boundaries

This lesson is **offline and fictional only**.

- Use the sample StudySprint form in this lesson; do not probe a live app or send requests to a real service.
- Do not use attack payloads, bypass techniques, real customer data, or real credentials.
- Keep practice to ordinary missing, mistyped, or out-of-range values in the examples below.
- If you find a real issue in an app, follow its approved review and reporting process. Do not test systems you do not own or have explicit permission to assess.

---

## 1. Why input validation matters

An application receives data from people, browsers, mobile apps, integrations, and sometimes older versions of its own client. A browser can make a form easier to use, but it cannot be trusted to enforce the rules: a request may come from another client, or the browser-side code may not run as expected.

**The server is the authority.** Before using submitted values, the server should check that they match the rules for the operation. Invalid data should be rejected before it is saved or used for an important action.

Validation is not about assuming users are malicious. It is about handling every input consistently, including mistakes, stale forms, incompatible clients, and unexpected data.

> **Rule:** Client-side validation is for quick feedback. Server-side validation is required for protection and correctness.

---

## 2. Write the rules before writing the form

For each field, state what the application accepts. A rule should be specific enough that two people would make the same decision about a value.

| Rule | Question to answer | Example |
|---|---|---|
| **Requiredness** | May this field be absent or blank? | A display name is required |
| **Type** | What kind of value is expected? | A weekly goal must be an integer |
| **Length** | What are the minimum and maximum lengths? | A display name is 1–40 characters |
| **Range** | What numeric values are allowed? | A weekly goal is from 1 through 7 |
| **Allowed choices** | Which exact options are valid? | Track is `web` or `data` |
| **Format** | Is there a well-defined structure? | Use a maintained email validation helper for basic syntax |
| **Relationships** | Do fields need to agree with one another? | A date range's end must not be before its start |

Prefer a clear set of accepted values over a growing list of guesses about every value someone might enter. If a business rule changes, update the written rule, the server validation, and the tests together.

Normalization is also a product decision. For example, a form may trim accidental spaces around a display name. Decide and document that behavior rather than silently changing values in surprising ways.

---

## 3. The browser and the server have different jobs

| Location | Useful for | Not enough for |
|---|---|---|
| **Browser/client** | Showing a required marker, checking obvious limits early, and explaining a correction without a round trip | Protecting stored data or enforcing a rule for every possible client |
| **Server** | Applying the authoritative rules before the operation continues | Replacing authentication, authorization, or safe handling when data is later displayed |

When it is practical, the browser can mirror simple server rules to make the form feel responsive. Keep the server as the source of truth; do not assume that a disabled button, hidden field, or browser check proves that a value is valid.

---

## 4. A fictional example: StudySprint signup

StudySprint lets a learner create a profile. Its server-side rules are written down before implementation:

| Field | Server rule | Example accepted value |
|---|---|---|
| `displayName` | Required text, 1–40 characters after the documented trimming rule | `Sam Lee` |
| `email` | Required text, at most 254 characters, basic syntax checked with the app's chosen maintained helper | `sam@example.test` |
| `weeklyGoal` | Required integer from 1 through 7 | `4` |
| `track` | Required choice; exactly `web` or `data` | `web` |

A basic validation routine can be described without relying on the browser:

```text
validateSignup(input):
  confirm input is an object with the expected fields
  validate displayName using its documented text and length rules
  validate email using its documented length and syntax rules
  validate weeklyGoal as an integer from 1 through 7
  validate track as exactly "web" or "data"

  if any rule fails:
    return field-specific validation feedback

  return the accepted, normalized values
```

The routine should not save or act on the submission until the server has applied the rules. A successful syntax check for an email address does **not** prove that the learner owns that inbox; that requires a separate verified flow.

### Example decisions

| Fictional submission | Decision | Reason |
|---|---|---|
| `Sam Lee`, `sam@example.test`, `4`, `web` | Accept | All values meet the written rules |
| Blank `displayName` | Reject | The name is required |
| `weeklyGoal` is `9` | Reject | The value is outside the documented range |
| `track` is `robotics` | Reject | It is not one of the allowed choices |
| `weeklyGoal` is the text `four` | Reject | The field requires an integer |

The answer follows the rule, not the visual state of the form.

---

## 5. Make feedback helpful and safe

Good validation feedback tells someone what they can correct:

- **Helpful:** “Choose a weekly goal from 1 to 7.”
- **Helpful:** “Select either Web or Data.”
- **Unhelpful:** “Invalid request.”
- **Unsafe:** a stack trace, database message, or internal configuration detail shown to the person submitting the form.

Return errors in the format your framework or API already uses. Keep messages specific enough to guide a correction, but do not reveal internal implementation details. Avoid logging sensitive submitted values just to diagnose a validation failure.

Validation and other safety controls answer different questions:

- **Validation:** Does this value match the input rules?
- **Authentication:** Who is making this request?
- **Authorization:** Is that person allowed to perform this action?
- **Output handling:** Is this value handled safely in the place it will later be displayed?

Passing validation does not answer the other questions. Keep each check in the part of the application responsible for it.

---

## 6. Test the rules with ordinary cases

A short test table helps make requirements observable. For each field, include a normal accepted value and representative rejected cases: missing, wrong type, too short/long, outside range, or not in the allowed choices. Use only harmless, fictional values.

Test the server rules directly through the project's normal, authorized test setup. Do not rely only on clicking through a browser form, and do not test a live service as part of this exercise.

When a rule changes:

1. Update the written field rule.
2. Update the server-side validation.
3. Update the client feedback if it mirrors that rule.
4. Update tests for both accepted and rejected examples.

---

## Key terms (add to your notes)

| Term | Meaning |
|---|---|
| **Input validation** | Checking submitted values against explicit requirements before using them |
| **Untrusted input** | Data received from outside the server's own trusted logic, including browser submissions |
| **Client-side validation** | Checks in the browser or app client, mainly for quick user feedback |
| **Server-side validation** | Authoritative checks performed by the server before continuing an operation |
| **Normalization** | A documented, consistent way of converting accepted input to a standard form |
| **Allowlist** | A specific set of values the application accepts |
| **Validation error** | Feedback that explains which input rule was not met |
| **Authentication** | Determining who is making a request |
| **Authorization** | Determining what an authenticated person is allowed to do |

---

## Practice / Exercise (≈35 min): Build an offline validation table

**Goal:** Turn a fictional form's requirements into clear server rules and observable test cases. Keep this exercise offline.

### Step 1: Copy the fictional requirements (8 min)

Use the StudySprint fields from Section 4:

- `displayName`: required text, 1–40 characters after the documented trimming rule
- `email`: required text, at most 254 characters, basic syntax checked with the app's chosen maintained helper
- `weeklyGoal`: required integer from 1 through 7
- `track`: required choice, exactly `web` or `data`

**Task:** Rewrite each rule in your own words. Mark which rules are about requiredness, type, length, range, and allowed choices.

**Completion check:** Every field has one or more rules that can be checked consistently.

### Step 2: Make a small test table (12 min)

Use only these fictional, ordinary cases:

| Case | Example value or condition | Expected result |
|---|---|---|
| Normal profile | `Sam Lee`, `sam@example.test`, `4`, `web` | Accept |
| Missing name | Blank `displayName` | Reject the name field |
| Goal too high | `weeklyGoal` is `9` | Reject the goal field |
| Wrong goal type | `weeklyGoal` is the text `four` | Reject the goal field |
| Unknown track | `track` is `robotics` | Reject the track field |

**Task:** Add a short, user-facing message and the server's next action for each case. The server must not save the invalid submission.

**Completion check:** Every case has a clear accept/reject result, a field to correct, and no internal details in the message.

### Step 3: Separate the responsibilities (8 min)

For each rule, note:

- What quick feedback could the browser show?
- What must the server check again?
- Which questions belong to a different control such as authentication or authorization?

**Completion check:** Your notes state that client checks improve usability, server checks are authoritative, and validation alone does not grant access.

### Step 4: Review your error messages (7 min)

Read each message as if you were the learner trying to fix the form.

**Task:** Remove vague wording, stack traces, internal paths, and unnecessary copies of submitted data. Keep the message tied to the field rule.

**Completion check:** Each message explains a safe next step without disclosing internal details.

### Final checklist

- [ ] I can explain why browser checks are not a security boundary
- [ ] I can write specific rules for requiredness, type, length, range, and allowed choices
- [ ] I can explain why the server must check values before using them
- [ ] I can distinguish validation from authentication, authorization, and output handling
- [ ] I have an offline test table with accepted and rejected fictional examples
- [ ] My validation messages are useful and do not expose internal details
- [ ] I used no real data, attack payloads, network calls, or third-party targets

---

## Quiz (answers at the bottom)

1. Why should a server validate a value even if the browser already checked it?
2. Name four kinds of rules you might write for a form field.
3. A `track` field accepts only `web` or `data`. Should the server accept `robotics` because it is non-empty? Why?
4. What is one difference between a helpful validation message and an unsafe one?
5. Does a valid email-shaped value prove the person owns that inbox?
6. How are validation, authentication, and authorization different?
7. Name two kinds of ordinary test cases to include besides a valid example.

<details>
<summary>Answers</summary>

1. Browser checks improve usability, but requests may come from other clients or arrive without those checks. The server must enforce the authoritative rules before using the value.
2. Examples: requiredness, type, length, numeric range, allowed choices, format, and relationships between fields.
3. No. The written rule allows only `web` or `data`, so `robotics` must be rejected with a field-specific correction.
4. A helpful message says what to correct in plain language. An unsafe message may reveal a stack trace, internal configuration, or unnecessary sensitive submitted data.
5. No. Syntax validation checks a shape; it does not prove access to the inbox. Ownership needs a separate verification flow.
6. Validation checks whether input meets rules; authentication determines who is making a request; authorization determines what that person may do.
7. Examples: missing value, wrong type, too short/long, outside a range, or an unlisted choice.

</details>

---

## Your notes template

```text
Today I learned:
-
The field rule I want to write more clearly:
-
One validation case I will remember to test:
-
The difference between client and server checks:
-
```

**Tomorrow:** Learn how authentication and authorization boundaries help ensure people can access only the data and actions intended for them.
