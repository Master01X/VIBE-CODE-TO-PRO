# Week 5 · Day 5: Building a Personal Reusable Prompt Library

**Study time:** ~1.5 hrs  |  **Reading:** ~45 min  |  **Practice:** ~35 min  |  **Quiz + notes:** ~10 min

## What you'll learn today
- What a **prompt library** is and why reusable templates save time while improving clarity
- The six core prompt types for this lesson: **feature request**, **bug report**, **refactor**, **code review**, **explain this to me like I'm new**, and **security review**
- When to use each prompt type, and what **context**, **constraints**, **requested output**, and **acceptance criteria** to include
- How to keep prompts **scoped and useful** instead of vague or overly broad
- How to fill in a reusable template from a fictional, non-sensitive project scenario
- How to write a **strictly defensive, authorized** security-review prompt focused on identifying issues, remediating them, and safe verification
- How to protect privacy by redacting secrets and sensitive data from snippets, logs, screenshots, and examples

---

## 1. Why build a personal prompt library?

A **prompt library** is a small collection of reusable prompt templates you can adapt to common tasks. Instead of writing every request from scratch, you start with a proven structure and fill in the details that matter for your project.

This helps you:
- **Communicate clearly:** you remember to include goal, context, scope, and success criteria.
- **Stay consistent:** similar tasks get similar quality requests.
- **Work in small slices:** templates make it easier to ask for one focused thing at a time.
- **Review results:** acceptance criteria and output format make responses easier to check.
- **Protect privacy:** a template can remind you to remove secrets and sensitive data before sharing.

A prompt library is not a collection of magic phrases. It is a set of clear work-request patterns. You still decide what to ask, what to approve, and whether the result meets your criteria.

> **Safety and privacy reminder:** Never share secrets or sensitive data in prompts, code snippets, logs, screenshots, or examples. Redact API keys, passwords, tokens, cookies, session IDs, private URLs with credentials, personal/customer data, and private material you are not allowed to share. Use placeholders or fictional data instead.

---

## 2. What every reusable prompt should include

No matter the prompt type, these elements keep a request useful:

| Element | What to include | Why it matters |
|---|---|---|
| **Context** | Project name/description, stack, relevant files, existing patterns, and background needed for this task | Reduces guessing and helps the response fit your actual work |
| **Scoped task** | One clear request with boundaries (what is included now) | Keeps work reviewable and prevents unrelated changes |
| **Constraints** | What to use, what not to touch, what to avoid, and any safety/scope limits | Protects important files, privacy, and project decisions |
| **Requested output** | The format you want back (plan, checklist, revised text, diff for one section, explanation, etc.) | Makes the response easier to read and use |
| **Acceptance criteria** | Observable checks that define "done" | Lets you verify the result instead of trusting confident wording |

**How to keep prompts scoped and useful**
- Ask for **one task or one slice** at a time.
- Name the **specific files, section, function, or behavior** involved.
- State what is **out of scope** and what must **not** change.
- Prefer **observable details** (exact text, file names, steps, expected behavior) over vague adjectives.
- Include only **relevant, safe context**; remove anything sensitive.
- Request an output you can **review** (for example, "list the files you would change before editing").

---

## 3. Prompt type 1: Feature request

**When to use it**
- You want to add or improve a specific behavior, UI element, or documented capability.
- The work can be described as a clear, bounded change.

**What to include**
- **Context:** project purpose, stack, relevant files, existing patterns/components, and any spec/requirement notes.
- **Constraints:** what to use, what not to touch, libraries/tools to avoid, accessibility/style rules to follow, and scope limits.
- **Requested output:** plan first, updated snippet/section, checklist, or step-by-step implementation notes for one slice.
- **Acceptance criteria:** observable outcomes (what appears, where it appears, what stays unchanged, how it can be checked).

**Reusable template**
```text
Feature request

Context:
- Project: [fictional/learner project description]
- Stack/patterns: [plain HTML/CSS/JS, notes, existing conventions]
- Relevant files/sections: [file paths or section names]
- Existing behavior/pattern: [what already exists]

Scoped task:
- Add or change [one specific feature/slice] in [specific location].

Constraints:
- Use: [allowed patterns/tools]
- Do not touch: [files/areas out of scope]
- Avoid: [new libraries, unrelated refactors, network calls, accounts, etc.]
- Keep: [IDs, naming, style, behavior that must remain]

Requested output:
- [Plan + files to change / updated snippet for one section / checklist]

Acceptance criteria:
- [Observable outcome 1]
- [Observable outcome 2]
- [Observable outcome 3: no out-of-scope changes]
```

---

## 4. Prompt type 2: Bug report

**When to use it**
- Something does not behave as expected and you need help understanding, reproducing, or fixing one issue.

**What to include**
- **Context:** where the issue happens (file, page, function, environment), relevant code pattern, and safe test data used.
- **Required bug details:** **symptom**, **expected behavior**, **actual behavior**, **what was tried**, and **relevant code/logs** (redacted).
- **Constraints:** fix only the reported issue, do not change unrelated behavior, avoid new dependencies, and state verification limits.
- **Requested output:** likely cause, smallest safe fix, files to change, and how to verify.
- **Acceptance criteria:** the symptom is resolved, expected behavior is observed, and unrelated behavior remains unchanged.

**Reusable template**
```text
Bug report

Context:
- Project: [fictional/learner project description]
- Location: [file/page/function]
- Relevant pattern: [related code behavior or component]

Bug details:
- Symptom: [what you notice going wrong]
- Expected behavior: [what should happen]
- Actual behavior: [what happens instead]
- What was tried: [steps/checks already attempted]
- Relevant code/logs (redacted): [small safe excerpt or placeholder]

Scoped task:
- Investigate and propose/fix only [this specific issue].

Constraints:
- Do not touch: [unrelated files/behavior]
- Avoid: [broad rewrites, new libraries, assumptions not supported by evidence]
- Safety/privacy: do not include secrets or sensitive data

Requested output:
- [Likely cause, proposed fix for one slice, verification steps]

Acceptance criteria:
- [Expected behavior is observed]
- [Symptom no longer occurs under the reported steps]
- [No unrelated changes]
```

---

## 5. Prompt type 3: Refactor

**When to use it**
- You want to improve readability, structure, naming, or maintainability **without changing behavior**.

**What to include**
- **Context:** the code/section to refactor, why it is hard to read, and patterns the project already uses.
- **Constraints:** preserve behavior, keep public names/interfaces if needed, edit only named files, and avoid stylistic churn outside scope.
- **Requested output:** refactoring plan, small diff/snippet, and explanation of what stayed the same.
- **Acceptance criteria:** behavior unchanged, readability goal met, tests/checks or manual verification steps identified, and scope respected.

**Reusable template**
```text
Refactor request

Context:
- Project: [fictional/learner project description]
- Target: [file/function/section]
- Current issue: [what makes it hard to read/maintain]
- Existing patterns to follow: [naming/style conventions]

Scoped task:
- Refactor [specific target] for [specific readability/structure goal] without changing behavior.

Constraints:
- Preserve behavior and outputs
- Do not touch: [other files/areas]
- Avoid: [renaming public interfaces, new libraries, unrelated cleanup]
- Keep: [function signatures/IDs/data formats as required]

Requested output:
- [Plan first / revised snippet for the target only / summary of changes]

Acceptance criteria:
- [Behavior remains the same]
- [Specific readability goal is met]
- [Only the named target/scope is changed]
```

---

## 6. Prompt type 4: Code review

**When to use it**
- You want feedback on correctness, clarity, maintainability, edge cases, or alignment with requirements for a specific change.

**What to include**
- **Context:** purpose of the code, relevant spec/requirements, files or diff to review, and what kind of feedback you want.
- **Constraints:** review only the provided scope, prioritize concrete issues, distinguish facts from suggestions, and do not rewrite unless asked.
- **Requested output:** findings ordered by importance, questions/risks, and suggested fixes or verification steps.
- **Acceptance criteria:** review covers the requested concerns, references specific locations/behaviors, and stays within scope.

**Reusable template**
```text
Code review request

Context:
- Project: [fictional/learner project description]
- Purpose of change: [what this code should do]
- Scope to review: [file(s), function(s), or diff/section]
- Requirements/spec notes: [relevant acceptance criteria]

Scoped task:
- Review [specific scope] for [correctness, clarity, edge cases, maintainability, etc.].

Constraints:
- Focus on: [priority concerns]
- Do not touch: [no implementation unless requested]
- Avoid: [style-only nitpicks unless requested, assumptions about unseen code]
- Base feedback on the provided context only

Requested output:
- [Ordered findings with location, issue, impact, and suggested fix/check]

Acceptance criteria:
- [Findings reference specific lines/sections/behaviors]
- [Requested concerns are addressed]
- [Suggestions are actionable and scoped]
```

---

## 7. Prompt type 5: Explain this to me like I'm new

**When to use it**
- You want to understand code, an error, a concept, or a change in plain language without assuming prior knowledge.

**What to include**
- **Context:** what you are looking at, what you already know, and the exact snippet/error/topic to explain.
- **Constraints:** use beginner-friendly language, define terms, avoid unnecessary jargon, and stay grounded in the provided material.
- **Requested output:** step-by-step explanation, analogy only if helpful, glossary of terms, or line-by-line walkthrough.
- **Acceptance criteria:** explanation matches the provided material, defines key terms, and answers your specific question.

**Reusable template**
```text
Explain this to me like I'm new

Context:
- Topic/code/error: [small safe excerpt or description]
- Where it comes from: [file, lesson, or fictional scenario]
- What I already know: [beginner level / related concepts]
- What confuses me: [specific question]

Scoped task:
- Explain [specific part] in plain language.

Constraints:
- Define unfamiliar terms briefly
- Avoid unnecessary jargon
- Do not guess beyond the provided context
- If something is unclear, say what information is missing

Requested output:
- [Simple explanation + key terms + optional step-by-step walkthrough]

Acceptance criteria:
- [My specific question is answered]
- [Explanation stays within the provided material]
- [Key terms are defined clearly]
```

---

## 8. Prompt type 6: Security review (strictly defensive and authorized)

**When to use it**
- You want to review **your own code** or an **explicitly authorized project** to identify security issues, understand risk, and plan safe remediation and verification.

**Strict boundaries (required)**
- **Authorized scope only:** review only code, configuration, or systems you own or have explicit permission to assess.
- **Defensive purpose only:** focus on identifying issues, reducing risk, remediating problems, and verifying fixes safely.
- **No exploit instructions:** do not request or provide step-by-step exploitation, payloads, bypass techniques, malware, or instructions to compromise systems.
- **No third-party targets:** do not scan, probe, test, or target systems, accounts, or data you do not own or explicitly have permission to review.
- **Privacy:** redact secrets, credentials, tokens, private keys, personal data, and sensitive identifiers from all shared material.

**What to include**
- **Context:** ownership/authorization statement, project purpose, stack, relevant files/components, and data sensitivity at a high level (without exposing real sensitive data).
- **Constraints:** defensive-only, authorized-only, no exploit steps, no third-party targets, and focus on safe fixes/verification.
- **Requested output:** potential issues with location and risk, safer alternatives/remediation guidance, and safe verification steps.
- **Acceptance criteria:** findings are scoped to provided/authorized material, include practical remediation guidance, and exclude exploit instructions.

**Reusable template (defensive and authorized)**
```text
Security review request (defensive, authorized)

Authorization and context:
- Authorization: I am reviewing my own code / I have explicit permission to review this project.
- Project: [fictional/learner or explicitly authorized project description]
- Stack/components: [languages, frameworks, relevant files or config areas]
- Scope provided: [specific files/snippets/sections; redacted]
- Data sensitivity (high level): [e.g., may handle login data; no real secrets shared]

Scoped task:
- Perform a defensive security review of [specific authorized scope] to identify potential issues and recommend safe remediations.

Constraints:
- Review only the authorized material provided
- Focus on identifying issues, remediation, and safe verification
- Do not provide exploit instructions, payloads, bypass steps, or attack procedures
- Do not target or assess third-party systems/accounts/data
- Redact secrets and sensitive data; use placeholders only

Requested output:
- [List of potential issues with location, why it matters, recommended fix, and safe verification]
- [Note any assumptions or missing context]

Acceptance criteria:
- [Findings are limited to the provided authorized scope]
- [Each issue includes a practical remediation and safe verification idea]
- [No exploit instructions or third-party targeting guidance]
```

---

## 9. Privacy guidance: redact before you share

Good context helps, but sensitive data must never be included. Before sharing snippets or logs in any prompt type:

1. **Remove secrets:** API keys, passwords, tokens, cookies, session IDs, private keys, certificates, and credentialed URLs.
2. **Remove personal/sensitive data:** names, emails, phone numbers, addresses, account IDs, customer records, private messages, and proprietary details.
3. **Minimize:** share only the smallest excerpt needed for the task.
4. **Replace with placeholders:** `YOUR_API_KEY`, `user@example.com`, `PROJECT_ID`, `<redacted-token>`, or fictional values.
5. **Check logs carefully:** errors and debug logs often include paths, query strings, headers, or environment values; redact them.
6. **When unsure, redact:** if information might be sensitive, do not include it.

**Example redaction**
```text
Unsafe: Authorization: Bearer sk_live_abc123... for maria.garcia@example.com
Safe:   Authorization: Bearer <REDACTED_TOKEN> for user@example.com
```

---

## 10. Worked example: filling a template from a fictional, non-sensitive project

**Scenario (fictional):** You are building *Trail Notes*, a personal practice app for recording hiking notes in local text files. It has a page where you add a note with a title and description. No real users, accounts, services, credentials, or personal data are involved.

**Goal:** Use the **feature request** template to ask for one small, clear improvement.

### Filled-in prompt

```text
Feature request

Context:
- Project: Trail Notes, a fictional personal practice app for saving hiking notes locally.
- Stack/patterns: plain HTML, CSS, and JavaScript files (no framework).
- Relevant files/sections: index.html and styles.css, "Add note" form section.
- Existing behavior/pattern: labels are sentence case, buttons use class "primary-btn", and helper text uses <p class="help-text">.

Scoped task:
- Add a short helper text under the "Description" field in the "Add note" form to explain that the note can be 1-2 sentences.

Constraints:
- Use existing HTML/CSS patterns only.
- Edit only index.html and styles.css.
- Do not touch app.js.
- Avoid new libraries, frameworks, accounts, network calls, or new form fields.
- Keep existing IDs and field names unchanged.

Requested output:
1. Brief plan (2-3 bullets)
2. Updated HTML for the "Add note" form section only
3. Any small CSS addition needed for .help-text (only if necessary)

Acceptance criteria:
- A helper text appears under the Description field: "Write 1-2 sentences about your hike."
- The helper text uses the existing .help-text pattern.
- No files other than index.html and styles.css are changed.
- Existing input IDs, labels, and button behavior are unchanged.
```

### Why this filled-in prompt is useful
- **Scoped:** one form section, one small content/UI change.
- **Contextual:** names a fictional project, stack, files, and existing patterns.
- **Constrained:** clearly states what to edit, what not to touch, and what to avoid.
- **Checkable:** acceptance criteria are observable.
- **Safe:** no real data, secrets, accounts, network calls, or dependencies.

You can reuse the same filling process for other prompt types: choose the right template, provide safe relevant context, narrow the task, set boundaries, and define observable success.

---

## Key terms

| Term | Plain-language meaning |
|---|---|
| **Prompt library** | A personal collection of reusable prompt templates for common tasks |
| **Template** | A fill-in structure that reminds you what context and instructions to include |
| **Context** | Relevant background (project, files, patterns, specs) needed for the task |
| **Constraint** | A rule or limit, such as what to use, avoid, or not change |
| **Requested output** | The format or deliverable you ask the AI to produce |
| **Acceptance criteria** | Observable conditions used to judge whether the result is complete |
| **Scoped prompt** | A request limited to one clear task, area, or slice of work |
| **Redaction** | Removing or replacing sensitive information with placeholders before sharing |
| **Defensive security review** | An authorized review focused on finding issues, reducing risk, and guiding safe fixes/verification |

---

## Practice (≈35 min): build your starter prompt library

Complete this exercise in a local text file or on paper. **Do not use AI services, create accounts, make network calls, or install dependencies.** Use only fictional scenarios or your own non-sensitive, learner-owned project notes.

### Part 1 — Create your library structure (8 min)
Create a document named `my-prompt-library.md` (or paper equivalent) with one section for each prompt type:
1. Feature request
2. Bug report (symptom, expected, actual, what was tried, relevant code/logs)
3. Refactor
4. Code review
5. Explain this to me like I'm new
6. Security review (defensive, authorized)

For each section, copy the reusable template from this lesson or write your own version with the same core elements: **context, scoped task, constraints, requested output, acceptance criteria**.

**Observable completion criteria**
- [ ] Your library has 6 labeled prompt-type sections.
- [ ] Each section includes placeholders/fields for context, scoped task, constraints, requested output, and acceptance criteria.
- [ ] The bug report section includes fields for symptom, expected, actual, what was tried, and relevant code/logs (redacted).
- [ ] The security review section states authorized/own-code scope, defensive purpose, no exploit instructions, and no third-party targets.

### Part 2 — Fill in one template with a fictional scenario (12 min)
Choose **one** template and fill it in completely using a fictional, non-sensitive scenario (you may use *Trail Notes*, *Garden Log*, or invent your own). Your filled-in prompt must:
- name a fictional/learner-owned project and relevant files/section
- request **one** scoped slice only
- include at least **two** constraints (including what not to touch or avoid)
- include at least **two** observable acceptance criteria
- specify a clear requested output format
- contain no secrets or sensitive data

**Observable completion criteria**
- [ ] One template is fully filled in (no placeholder brackets left for required fields).
- [ ] The task is limited to one specific, reviewable slice.
- [ ] At least 2 constraints and at least 2 acceptance criteria are present.
- [ ] All example data is fictional or safely redacted.

### Part 3 — Privacy and safety check (10 min)
Review your filled-in prompt as if you were about to share it. Write a short checklist note answering:
1. Did you include any secrets, tokens, passwords, private URLs, or personal/customer data? (If yes, redact them.)
2. If this were a bug report or security review, are logs/snippets minimized and redacted?
3. If you used the security review template, does it stay limited to own/authorized code, identification/remediation/safe verification, and exclude exploit instructions or third-party targets?
4. Is the request scoped to one task with clear boundaries?

**Observable completion criteria**
- [ ] You answered all 4 privacy/safety questions in writing.
- [ ] Your final prompt contains placeholders/redactions where sensitive values would appear (or a note confirming none were needed).
- [ ] Your final prompt includes at least one explicit out-of-scope boundary.

### Part 4 — Make it reusable for yourself (5 min)
Add a short "When I use this" note under two prompt types in your library. Each note should say when to choose that template and one reminder specific to that type (for example, "Bug report: always include expected vs actual and redact logs").

**Observable completion criteria**
- [ ] Two prompt types include a "When I use this" note.
- [ ] Each note includes a type-specific reminder.

### Use the Prompt Library

1. Open **Prompt Library** with the button at the top of this lesson, or from the Spec Pack, and work through three rounds of incoming requests.
2. Match each request to the right template, then find the filled-in details that are vague, unsafe or in the wrong place.

---

## Quiz

1. What is a personal prompt library, and why is it useful?
2. Which elements should every reusable prompt include to stay clear and reviewable?
3. When should you use a **bug report** prompt instead of a **feature request** prompt?
4. What required details make a bug report prompt effective?
5. How is a **refactor** prompt different from a feature request?
6. What makes a **security review** prompt acceptable in this lesson?
7. Why must security review prompts exclude exploit instructions and third-party targets?
8. Give three things you should redact or avoid sharing in snippets and logs.
9. What makes a prompt "scoped and useful"?

<details>
<summary>Answers</summary>

1. A personal prompt library is a collection of reusable prompt templates for common tasks. It is useful because it helps you communicate clearly, stay consistent, include important details, and review results more easily.
2. Relevant **context**, a **scoped task**, **constraints**, **requested output**, and **acceptance criteria**.
3. Use a **bug report** when something behaves incorrectly and you need to describe/investigate a specific issue. Use a **feature request** when you want to add or change a specific capability or behavior.
4. A clear symptom, expected behavior, actual behavior, what was tried, and relevant code/logs (redacted), plus enough context and scope to investigate.
5. A **refactor** aims to improve readability/structure/maintainability without changing behavior, while a **feature request** intentionally changes or adds behavior/capability.
6. It is strictly defensive and authorized: limited to your own code or an explicitly authorized project, focused on identifying issues, remediation, and safe verification, with no secrets/sensitive data included.
7. Because this lesson permits only defensive, authorized review. Exploit instructions and third-party targeting are unsafe/out of scope and can enable unauthorized or harmful activity.
8. Examples include API keys, passwords, tokens/cookies/session IDs, private URLs/credentials, personal or customer data, and any other sensitive or proprietary information (any three).
9. It asks for one clear task with named boundaries, relevant safe context, explicit constraints, a reviewable output format, and observable acceptance criteria.
</details>

---

## Notes / prompt library starter

Use this as your personal template file:

```text
# My Prompt Library

## 1) Feature request
When I use this:
-
Reminder:
-
Template:
[context / scoped task / constraints / requested output / acceptance criteria]

## 2) Bug report
When I use this:
-
Reminder:
- Symptom / Expected / Actual / What was tried / Relevant code/logs (redacted)
Template:
[context / bug details / scoped task / constraints / requested output / acceptance criteria]

## 3) Refactor
When I use this:
-
Reminder:
-
Template:
[context / scoped task / constraints / requested output / acceptance criteria]

## 4) Code review
When I use this:
-
Reminder:
-
Template:
[context / scoped task / constraints / requested output / acceptance criteria]

## 5) Explain this to me like I'm new
When I use this:
-
Reminder:
-
Template:
[context / scoped task / constraints / requested output / acceptance criteria]

## 6) Security review (defensive, authorized)
When I use this:
-
Reminder:
- Own/authorized code only; identify/remediate/safe verification; no exploit instructions; no third-party targets; redact secrets/sensitive data
Template:
[authorization & context / scoped task / constraints / requested output / acceptance criteria]

Privacy check before sharing:
- [ ] Secrets/tokens/passwords removed or replaced with placeholders
- [ ] Personal/sensitive data removed or redacted
- [ ] Only the smallest relevant snippet/log excerpt included
```

---

## Tomorrow

**Tomorrow:** Week 9 Day 6 — The Prompt Gauntlet: test the same feature with prompts of increasing quality, compare likely outputs, and practice evidence-based review.
