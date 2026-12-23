# Week 7 · Day 3: Routes, Request Handling, Validation, Errors, and Environment Variables

**Study time:** ~1.5 hrs  |  **Reading:** ~45 min  |  **Practice:** ~35 min  |  **Quiz + notes:** ~10 min

## What you'll learn today
- How a backend **route** (endpoint) receives a request and returns a response
- How to trace a beginner-friendly **request/response flow** for a coherent fictional feature connected to earlier Week 12 lessons
- Why **input validation** must happen at the **boundary** (when data first enters your backend), not only in the browser
- How to return **clear, useful, non-sensitive error responses** that help the caller fix the request without leaking secrets or internal details
- What **environment variables** are, why secrets must stay out of source control, and how to use **placeholders only** in examples
- Why **client-side validation is not a security boundary** and why every backend example must be **adapted to your project's actual stack**

---

## 1. Where this fits in Week 12

In earlier Week 12 lessons, you explored what a backend does and how server-side data and state fit into an application. Today we zoom in on the everyday mechanics: when a client asks the backend to do something, *where* does that request go, *how* is it handled, *what* must be checked, *what* should happen when input is bad, and *where* configuration like secrets belongs.

To keep the ideas concrete, we will continue with a fictional feature: the **Community Habit Board**. Imagine users can post a short daily check-in such as "I practiced reading for 20 minutes." In previous Week 12 discussions, this feature helped us think about backend responsibilities and stored data. Today, we will design and trace one endpoint for that feature: **creating a check-in**. The same concepts apply to any backend feature you build, but you must adapt names, files, frameworks, and code to **your project's actual stack**.

---

## 2. Routes and endpoints: where requests arrive

A **route** is a rule that maps an incoming request to handler code. An **endpoint** is the specific combination of an HTTP method and path that clients can call.

For our fictional feature, a beginner-friendly endpoint might be:

- **Method:** `POST` (create something new)
- **Path:** `/api/check-ins`
- **Purpose:** accept a new check-in and return the created result or a clear error

Different stacks express routes differently (for example, framework routers, controller annotations, serverless handlers, or function-based routing). That is normal. The transferable idea is the same: **a client sends a request to a known method + path, and the backend runs code responsible for that endpoint**.

---

## 3. Request/response flow for beginners

A **request** is the message sent to the backend (method, path, headers, and often a body). A **response** is the message sent back (status code, headers, and often a body).

### Worked example: creating a Community Habit Board check-in

**Scenario:** A user submits a check-in from a form in the app.

#### Step-by-step flow

1. **Client prepares the request**
   - Method: `POST`
   - Path: `/api/check-ins`
   - Headers include: `Content-Type: application/json`
   - Body (example data only):
     ```json
     {
       "habitName": "Reading",
       "minutes": 20,
       "note": "Read one chapter before dinner"
     }
     ```

2. **Route matches the request**
   - The backend finds the handler for `POST /api/check-ins`.

3. **Request handling begins**
   - The handler reads/parses the request body and gathers any needed context (for example, configuration from environment variables).
   - This is the **boundary** where untrusted data enters your server logic.

4. **Input validation runs at the boundary**
   - Check that required fields exist and have acceptable types/formats/ranges.
   - Example checks: `habitName` is a non-empty string, `minutes` is a number within an allowed range, `note` is optional but not excessively long.

5. **Handler performs the intended action (conceptually)**
   - If valid, the backend would create/store the check-in according to the project's actual storage approach.
   - Today we focus on the flow and safety rules, not on a specific database or deployment.

6. **Backend returns a response**
   - **Success example:** status `201 Created` with a non-sensitive JSON body such as:
     ```json
     {
       "id": "checkin_demo_001",
       "habitName": "Reading",
       "minutes": 20,
       "note": "Read one chapter before dinner",
       "status": "created"
     }
     ```
   - **Validation failure example:** status `400 Bad Request` with clear, useful, non-sensitive errors (shown in Section 5).

7. **Client uses the response**
   - The UI can show success, display field-level guidance, or ask the user to correct input.

This flow is the core mental model: **receive → validate at boundary → handle → respond clearly**. The exact libraries, middleware, and file structure depend on your stack.

---

## 4. Input validation at the boundary

**Input validation** means checking that incoming data is present, correctly shaped, and within acceptable limits before your backend relies on it.

### Why validate at the boundary?

- **Untrusted input:** anything from a client, form, query string, URL parameter, header, or uploaded content can be missing, malformed, unexpected, or malicious.
- **Early failure is safer:** reject bad data before it reaches deeper logic or storage-related code.
- **Clear contracts:** validation defines what your endpoint accepts.

### Client-side validation is not a security boundary

A browser form can improve user experience by catching obvious mistakes quickly (for example, "minutes must be a number"). But **client-side validation is not a security boundary** because:

- A user can bypass the UI and send requests directly.
- Client code runs in an environment the backend does not control.
- Attackers or buggy clients can submit missing, altered, or unexpected data.

**Always validate on the backend at the boundary**, even if the frontend also validates. Frontend checks are helpful; backend checks are required for trustworthy handling.

### What to validate (beginner checklist)

- **Presence:** required fields are included
- **Type/shape:** string vs number vs object/array, expected structure
- **Format:** basic patterns when relevant (using safe, appropriate rules for your context)
- **Range/limits:** minimum/maximum values, length limits
- **Allowed values:** enums/options when applicable

Use placeholders and safe example rules in learning materials. Real validation rules must match **your project's actual stack, data model, and threat model**.

---

## 5. Clear, useful, non-sensitive error handling

When validation fails or a request cannot be completed, the backend should return an error response that is **useful to the caller** but **safe to expose**.

### Goals for error responses

- **Clear:** say what went wrong in understandable terms
- **Actionable:** indicate what the caller can change (especially for validation errors)
- **Consistent:** use a predictable structure where possible
- **Non-sensitive:** do not reveal secrets, stack traces, internal file paths, database details, private configuration, or other implementation secrets

### Example: validation error (safe and helpful)

Request body (example): minutes is negative.

```json
{
  "habitName": "Reading",
  "minutes": -5,
  "note": "Read before dinner"
}
```

Response: `400 Bad Request`

```json
{
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "The request could not be processed because some fields are invalid.",
    "details": [
      {
        "field": "minutes",
        "issue": "must be a number between 1 and 1440"
      }
    ]
  }
}
```

This helps the caller fix the input without exposing how the server is implemented internally.

### What not to return

Avoid responses that include:

- stack traces or raw exception dumps
- database/table/column names or query text
- secret values, tokens, API keys, or environment variable contents
- private infrastructure details (internal hostnames, private URLs, filesystem paths)
- personal or sensitive user data beyond what is necessary and appropriate

### Adapting to your stack

Different frameworks have different error-handling middleware and response helpers. **Every backend example in this lesson must be adapted to your project's actual stack**—including status code conventions, error objects, logging approach, and where validation runs—while preserving these safety principles.

---

## 6. Environment variables and keeping secrets out of source control

An **environment variable** is a named value provided to an application by its runtime environment (your local shell, a hosting platform's configuration, or a container/orchestrator). Environment variables are commonly used for configuration that can change between environments (development, testing, production).

### Why they matter

- **Configuration separation:** keep environment-specific settings out of hard-coded source files
- **Secret handling:** secrets (such as API keys, tokens, passwords, or private connection strings) must **not** be committed to source control
- **Safer collaboration:** teammates and tools can run with their own local configuration without sharing private credentials

### Placeholders only (never real credentials)

In documentation and examples, use **placeholders only**. Never request, paste, or commit real credentials.

**Example `.env.example` (placeholders only, safe to commit if your project uses this pattern):**

```text
# Copy to a local, untracked .env file in your own environment if your stack uses dotenv-style loading.
# Replace placeholders with your own values locally. Never commit real secrets.

APP_PORT=3000
HABIT_BOARD_API_BASE_URL=https://api.example.com
HABIT_BOARD_API_KEY=YOUR_HABIT_BOARD_API_KEY_HERE
```

**Example of reading configuration in backend code (conceptual, adapt to your stack):**

```text
# Pseudocode / conceptual example — adapt to your project's actual stack
port = read_environment_variable("APP_PORT")
api_key = read_environment_variable("HABIT_BOARD_API_KEY")

if api_key is missing:
  fail startup or handle safely according to your stack's practices
  log a non-sensitive message (do not log the secret value)
```

### Source control hygiene

- Add local secret files (commonly `.env`) to `.gitignore` when your workflow uses them
- Commit an example file with placeholders (such as `.env.example`) instead of real values
- Rotate/revoke credentials if they are ever exposed (outside this lesson's scope, but important to know)
- **Never** hard-code secrets in routes, handlers, frontend code, or lesson/practice submissions

> **Privacy & security reminder:** Do not paste secrets, private URLs, tokens, or personal data into code, logs, screenshots, commits, pull requests, or AI chats. Use safe placeholder values like `YOUR_API_KEY_HERE` or `https://api.example.com`.

---

## 7. Scope, privacy, and safety notes

- **No real credentials:** this lesson uses placeholders only and never asks you to create accounts, obtain keys, or connect to external services.
- **Local and conceptual practice:** you can complete today's practice by planning, tracing, and writing examples on paper or in local notes/files—no network calls, installs, or running services required.
- **Adapt to your stack:** route syntax, validation libraries, error middleware, and configuration loading vary. Treat the patterns here as transferable concepts, not copy-paste production code.
- **Defense in depth:** validate on the server, handle errors safely, and keep secrets in environment/configuration mechanisms appropriate to your environment.

---

## Key terms

| Term | Meaning |
|---|---|
| **Route** | A rule that maps an incoming request (often method + path) to backend handler code |
| **Endpoint** | A specific callable API location, typically identified by an HTTP method and path (e.g., `POST /api/check-ins`) |
| **Request** | The message a client sends to a backend, including method, path, headers, and optionally a body |
| **Response** | The message a backend sends back, including a status code, headers, and optionally a body |
| **Request handler** | The code that runs to process a matched request and produce a response |
| **Boundary** | The point where external/untrusted data enters your backend logic; where validation must occur |
| **Input validation** | Checking that incoming data is present, correctly typed/shaped, and within allowed limits before using it |
| **Client-side validation** | Validation run in the browser/UI for usability; helpful but **not a security boundary** |
| **Error handling** | How the backend detects problems and returns appropriate, safe responses (and logs safely) |
| **Non-sensitive error** | An error message/response that helps the caller without exposing secrets or internal implementation details |
| **Environment variable** | A named configuration value provided by the runtime environment rather than hard-coded in source |
| **Secret** | Sensitive information (e.g., API key, token, password) that must not be committed or exposed; use placeholders in examples |
| **Source control** | A versioned history of code/files (e.g., Git); secrets must be kept out of it |

---

## Practice / Exercise: Plan and trace a safe check-in endpoint (≈35 min)

**Goal:** Apply today's concepts by planning an endpoint, tracing request/response flow, designing boundary validation, drafting non-sensitive errors, and documenting environment-variable placeholders. This is **doable without service/account/network/dependency use**.

### Rules
- Use **fictional feature data** and **placeholders only** (e.g., `YOUR_HABIT_BOARD_API_KEY_HERE`, `https://api.example.com`).
- Do **not** create accounts, request real credentials, install packages, run servers, or call external APIs.
- Remember: examples must be adapted to your project's actual stack; focus on transferable planning.

### Step 1: Define the endpoint (5 min)
Write down:
- Feature: `Community Habit Board — create check-in`
- Method and path: `POST /api/check-ins`
- One-sentence purpose
- Expected request body fields (names, types, required/optional)

**Completion criterion:** You have a clearly named endpoint with method/path, purpose, and a request field list.

### Step 2: Trace the request/response flow (8 min)
Create a numbered trace from client submit to final response including: route match, boundary entry, validation, success path, and failure path.

**Completion criterion:** Your trace includes at least 6 ordered steps and explicitly names where validation happens (at the boundary).

### Step 3: Design boundary validation rules (8 min)
For each request field, specify at least:
- one required/presence or type rule
- one limit/range/format/length rule where relevant

Also write one sentence explaining why client-side validation alone is not enough.

**Completion criterion:** You have validation rules for all listed fields and a written statement that client-side validation is not a security boundary.

### Step 4: Draft safe responses (8 min)
Draft:
1. A **success** response (`201`) with non-sensitive example data
2. A **validation error** response (`400`) with a clear, non-sensitive structure (code/message/details)
3. A short "never include" list (at least 3 items, e.g., stack traces, secrets, internal paths)

**Completion criterion:** Both example responses are present, use safe placeholder/demo data only, and your "never include" list has 3+ items.

### Step 5: Environment variables and endpoint-planning template (6 min)
Fill in the template below (copy into your notes). Use placeholders only.

```text
Endpoint planning template
- Feature/context (fictional):
- Related previous Week 12 context:
- Method + path:
- Purpose:
- Request headers/body (safe example):
- Boundary validation rules:
  - field:
    - rule:
    - rule:
- Success response (status + safe example body):
- Error response (status + safe non-sensitive structure):
- Environment variables needed (names only) and placeholder examples:
  - VAR_NAME=PLACEHOLDER_VALUE
- Secrets handling notes (no source control, placeholders only):
- Stack adaptation notes (how this changes in my project's actual stack):
- Observable completion check (how I know this plan is done):
```

**Completion criterion:** The template is fully filled with placeholder-only values, includes validation + error + env var sections, and states at least one stack-adaptation note.

### Use the API Builder and Tester

1. Open **API Builder and Tester** with the button at the top of this lesson, or from the Spec Pack, and work through three rounds of endpoint plans.
2. Pick the endpoint, test its validation rules and predict the status of each request. Then find the responses that leak details or say too little.

### Final checklist
- [ ] I traced a request/response flow for `POST /api/check-ins` (or an equivalent fictional endpoint)
- [ ] I identified boundary validation rules and explained why client-side validation is not a security boundary
- [ ] I drafted clear, useful, non-sensitive success and error responses
- [ ] I documented environment variables using placeholders only and noted secrets must stay out of source control
- [ ] I noted how examples must be adapted to my project's actual stack
- [ ] I completed the exercise without accounts, real credentials, network calls, installs, or running services

---

## Quiz (answers at the bottom)

1. What is the difference between a **route** and an **endpoint** in beginner-friendly terms?
2. Why must **input validation** happen at the backend **boundary** even if the UI already validates?
3. Give two characteristics of a **useful, non-sensitive** error response.
4. Name two things that should **never** be included in an error response or committed example.
5. What is an **environment variable**, and why are placeholders like `YOUR_HABIT_BOARD_API_KEY_HERE` used in lessons?
6. A teammate says, "The form prevents bad input, so the backend can trust it." What is the correct response?
7. Why must backend examples be adapted to a project's actual stack?

<details>
<summary>Answers</summary>

1. A **route** is the rule/mapping that directs an incoming request to handler code; an **endpoint** is the specific callable method + path (such as `POST /api/check-ins`) that clients use.
2. Because client-side/UI checks can be bypassed and run outside backend control. The backend boundary is where untrusted data enters server logic, so it must validate inputs to protect correctness and safety.
3. Examples: it clearly explains what is wrong, identifies which field/action to fix, uses a consistent structure/status code, and avoids exposing secrets or internal implementation details.
4. Examples: real API keys/tokens/passwords, private URLs, stack traces, internal file paths, database internals, and personal/sensitive data. Use placeholders and safe example data instead.
5. An **environment variable** is a configuration value provided by the runtime environment. Placeholders are used so examples show structure without exposing or requesting real credentials, and to reinforce keeping secrets out of source control.
6. The form improves usability but **client-side validation is not a security boundary**. The backend must still validate all incoming data at the boundary.
7. Frameworks, routing, validation tools, error middleware, configuration loading, and deployment practices differ. Concepts transfer, but implementation details must match the project's actual stack to be correct and safe.

</details>

---

## Your notes / endpoint-planning template

```text
Today I learned:
-

Fictional feature and endpoint I traced:
- Feature:
- Method + path:

Request/response flow (short trace):
1.
2.
3.
4.
5.
6.

Boundary validation rules I would enforce:
-

Why client-side validation is not a security boundary:
-

Clear, non-sensitive error response elements:
-

Environment variable placeholders (no real secrets):
-

What I must adapt to my project's actual stack:
-

Something I'm still unsure about:
-
```

**Tomorrow:** REST basics and safe third-party API consumption — including understanding resources and common HTTP methods, reading API docs carefully, handling external responses and failures safely, and protecting credentials when your backend talks to other services.
