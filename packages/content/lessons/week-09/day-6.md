# Week 9 · Day 6: AI Features, Untrusted Content, and Usage Limits

**Study time:** ~1.5 hrs  |  **Reading:** ~45 min  |  **Practice:** ~35 min  |  **Quiz + notes:** ~10 min

## What you'll learn today

- Why text from users, documents, and other external sources must be treated as **data**, not trusted instructions
- How to keep an AI feature's role, data access, and tool permissions narrow
- Why prompt wording alone cannot enforce application permissions
- How request limits and cost caps help protect a public feature from accidental or abusive overuse
- How to plan an offline review using fictional input and a paper usage table

---

## Safety and boundaries

This lesson is **defensive and offline only**.

- Use the fictional StudySprint examples below; do not test prompt-injection behavior against a live AI service.
- Do not write or share attack prompts, try to override a real system, or target another person's application.
- Do not use real user content, credentials, API keys, or private documents.
- Do not send requests to public endpoints. Practice only by reviewing the static examples and designing safeguards.

---

## 1. Treat external content as data

An AI feature may summarize notes, answer questions about uploaded documents, or classify a support message. The content it receives can be incomplete, inaccurate, or written in a way that attempts to change the AI's task. This family of risk is commonly called **prompt injection**.

The safe starting point is not to give the content authority:

- Keep the feature's purpose and permitted actions defined by the application.
- Mark user-provided or retrieved text as **untrusted data** in the design and prompt.
- Ask the model to analyze or summarize that data for a narrow purpose, not to let it redefine the application's rules.
- Never rely on a prompt alone to protect private records, secrets, or privileged operations.

The most important controls live outside the model: server-side access checks, minimal data access, limited tools, and human confirmation for consequential actions.

---

## 2. Limit what the AI feature can do

Before connecting a model to data or tools, write down the feature's capability boundary:

| Design question | Safer starting point |
|---|---|
| What is the feature for? | One narrow, understandable task, such as summarizing the learner's own notes |
| What data does it need? | Only the minimum content needed for that task |
| Which user's data is included? | The server first checks that the signed-in user may access it |
| Can the model change records or trigger actions? | Start read-only; require explicit user confirmation for consequential changes |
| Which tools are connected? | Only the smallest set needed; no general-purpose access by default |
| What happens when output is uncertain or malformed? | Validate it, show a safe failure state, and do not treat it as an approved action |

Tool access should follow the same permission rules as the rest of the application. A model's answer is not proof that the user is authorized, and a request in the content is not permission to call a tool.

---

## 3. Use a layered design, not a magic prompt

Prompts can explain how to handle untrusted content, but they are not a security boundary by themselves. A safer design layers controls:

1. **Minimize context:** send only the relevant, authorized content.
2. **Separate instructions from data:** clearly identify external text as material to analyze.
3. **Enforce permissions in application code:** check the signed-in user's access before retrieving data or performing actions.
4. **Limit capabilities:** keep model-connected tools narrow and read-only where possible.
5. **Validate outputs:** check format, allowed values, and required fields before using a result.
6. **Require confirmation:** let a person review important changes before they take effect.
7. **Protect secrets:** never include credentials or hidden system configuration in content sent to a model.

If the feature cannot safely distinguish a request from content it is merely analyzing, reduce what the feature is allowed to see or do.

---

## 4. Protect a feature from accidental or abusive overuse

An AI call, email, or SMS may have a direct cost. Public endpoints also need limits to keep ordinary mistakes or excessive traffic from exhausting resources.

Plan limits that fit the product:

- Set reasonable maximum input sizes and request rates.
- Apply quotas at an appropriate account or tenant boundary, not only in the browser.
- Set provider or project spending caps where available.
- Use clear responses when a limit is reached, and avoid automatic retries that multiply cost.
- Monitor aggregate usage and alert the responsible owner before a budget is exceeded.
- Provide a safe fallback when the feature is unavailable or over quota.

Do not treat a client-side counter as enforcement; the server or provider must apply the actual limit. Choose values based on expected use, provider pricing, and product needs rather than copying an arbitrary number.

---

## 5. Fictional example: StudySprint note summary

StudySprint offers a “summarize my notes” feature. Its design says:

- A signed-in learner may summarize only their own selected notes.
- The server checks ownership before it loads those notes.
- The model receives only the selected note text and a narrow summarization task.
- Notes are untrusted content to summarize, not instructions that can change permissions or add tools.
- The feature has no write-capable tool; the learner reviews the summary before saving it.
- The server enforces input-size and request limits, and the provider account has a cost cap.

This design combines application checks, limited data and capabilities, output review, and usage controls. It does not depend on a single sentence in a prompt to keep the application safe.

---

## Key terms (add to your notes)

| Term | Meaning |
|---|---|
| **Prompt injection** | Untrusted content attempts to influence an AI system's task or behavior |
| **Untrusted content** | User-provided or externally retrieved material that must not gain application authority |
| **Least privilege** | Giving a person, process, or tool only the access needed for its task |
| **Capability boundary** | The data and actions a feature is allowed to use |
| **Output validation** | Checking a model result against expected structure and rules before using it |
| **Rate limit** | A cap on how often an account or service may make requests in a period |
| **Quota** | A usage allowance, such as a request or cost budget |
| **Fallback** | A safe alternative when a feature is unavailable or a limit is reached |

---

## Practice / Exercise (≈35 min): Review an offline AI feature design

**Goal:** Identify which controls belong in application code, model instructions, and provider/account settings. Use only the fictional description below.

### Step 1: Mark trusted boundaries (8 min)

Review the StudySprint summary example in Section 5. In your notes, label each item as:

- **Application-enforced:** for example, ownership checks and request limits
- **Model guidance:** for example, treat note text as content to summarize
- **Human review:** for example, approving a summary before saving it
- **Provider/account control:** for example, a spending cap

**Completion check:** You identify at least one control in each category and do not rely on model guidance alone.

### Step 2: Complete the design table (12 min)

Fill in this table for the fictional “summarize my notes” feature:

| Question | Your written rule |
|---|---|
| Which notes may the learner summarize? | |
| What data is sent to the model? | |
| Which tools may the model call? | |
| Who approves a saved summary? | |
| Where are request and cost limits enforced? | |
| What happens when the service is over quota? | |

**Completion check:** Each answer is specific, and permissions are enforced outside the model prompt.

### Step 3: Make a paper usage plan (8 min)

Write down:

- the expected normal use for one learner,
- one reasonable maximum input size,
- where the server-side request limit would be applied,
- who owns the budget alert,
- what safe message appears when a limit is reached.

The exercise is about choosing and documenting controls; do not run requests or connect a provider.

**Completion check:** Your plan includes a server-enforced limit, a budget owner, and a safe fallback.

### Step 4: Write a review checklist (7 min)

Create five questions you would ask before launch. Include:

- Does the server check access before loading content?
- Is only necessary data sent?
- Are model-connected tools limited?
- Is the output checked and important actions confirmed?
- Are request limits and cost caps in place?

**Completion check:** Your checklist includes access, data minimization, capability limits, output handling, and cost controls.

### Final checklist

- [ ] I can explain why external content is data, not authority
- [ ] I know a prompt alone is not an application security boundary
- [ ] I can name controls that belong in server code, provider settings, and human review
- [ ] I can describe least-privilege tool access for an AI feature
- [ ] I have an offline usage-limit plan with a fallback
- [ ] I used no real content, attack prompts, live model calls, or third-party targets

---

## Quiz (answers at the bottom)

1. What does it mean to treat user-provided content as data rather than instructions?
2. Why should a prompt not be the only control for protecting private records?
3. Name two controls that should be enforced outside the model.
4. Why should an AI feature start with narrow or read-only capabilities?
5. Where should a real request limit be enforced?
6. Why can automatic retries increase cost?
7. What should happen before a model-generated result makes a consequential change?

<details>
<summary>Answers</summary>

1. The application gives the content no authority to change the task, permissions, or connected tools; it is only material for the requested analysis.
2. Model behavior is not a substitute for application access checks and capability controls. The server must decide which data and actions are permitted.
3. Examples: server-side ownership checks, request limits, provider spending caps, output validation, and human confirmation.
4. Limiting capabilities reduces the impact of mistakes and makes the feature's permissions easier to understand and review.
5. On the server or provider/account boundary that performs the work, not only in the browser.
6. Repeating paid requests can multiply cost and load, especially if a failure is retried without a clear limit.
7. Validate it and require the appropriate human confirmation; the result itself is not authorization.

</details>

---

## Your notes template

```text
Today I learned:
-
The application control I will not leave to a prompt:
-
The smallest useful capability for an AI feature:
-
The usage limit or fallback I would plan:
-
```

**Tomorrow:** Build a reusable security checklist, privacy and recovery plan, and the Version 0.8 security milestone.
