# Week 7 · Day 4: REST Fundamentals and Safe Third-Party API Integration

**Study time:** ~1.5 hrs  |  **Reading:** ~45 min  |  **Practice:** ~35 min  |  **Quiz + notes:** ~10 min

## What you'll learn today
- What a **REST API** is and how **clients**, **servers**, **resources**, and **requests/responses** relate
- How common HTTP **methods** map to actions (read, create, update, delete)
- How to read **URLs/endpoints**, request/response bodies, and **status codes** at a beginner level
- Core safety concepts: **authentication** ideas, **rate limits**, and **error handling**
- How to read **current official API docs**, verify requirements against the docs (not model memory), and plan calls carefully
- Why API keys belong in **environment variables on the server side**, never in frontend code, chat, screenshots, or committed files
- How to plan a safe integration for a fictional feature using **sample placeholders only** (paper/local exercise, no network, accounts, installs, or live API calls)

---

## 1. APIs and REST in plain language

An **API** (Application Programming Interface) is a defined way for one piece of software to ask another piece of software to do something or return information. A **web API** does this over the web using HTTP requests and responses.

**REST** (Representational State Transfer) is a common style for designing web APIs around **resources**. A resource is a thing the API represents, such as a user, a task, a message, or a weather forecast for a city. In a REST-style API, you usually:

1. Identify a resource with a URL (also called an **endpoint** when it is a specific API path).
2. Choose an HTTP **method** that describes the action.
3. Send a **request** (possibly with headers and a body).
4. Receive a **response** (with a status code, headers, and often a body).

> **Beginner mental model:** A REST API is like a clearly labeled service counter. The URL says *which thing* you mean, the method says *what kind of action* you want, and the response tells you *what happened*.

### The APIs learners build and consume

As you learn web development, you will encounter APIs in two common roles:

| Role | What it means | Example idea (fictional) |
|---|---|---|
| **Consuming (calling) an API** | Your app sends requests to another service's API to get or change data | A "TripSpark" travel planner page asks a fictional weather service for a forecast summary |
| **Building/providing an API** | Your backend exposes endpoints so other clients (your frontend, a mobile app, or another service) can interact with your data | Your own app provides `/api/trips` so the frontend can list or create trips |

In both cases, the same fundamentals apply: clear resources, correct methods, predictable status codes, safe authentication handling, respect for rate limits, and careful error handling.

---

## 2. Resources, methods, requests, and responses

### Resources and endpoints

A **resource** is the noun. An **endpoint** is the URL/path where you access that resource.

Fictional examples:

- `https://api.example-weather.test/v1/cities`
- `https://api.example-weather.test/v1/cities/sunvale/forecast`
- `https://api.example-notes.test/v1/notes`
- `https://api.example-notes.test/v1/notes/note_12345`

Notice these use placeholder domains like `example-weather.test` and sample IDs like `note_12345`. **Do not treat these as real services.** They are teaching examples only.

### Common HTTP methods

| Method | Typical purpose | Example (fictional) | Notes |
|---|---|---|---|
| `GET` | Read/fetch data | `GET /v1/cities/sunvale/forecast` | Should not change server data |
| `POST` | Create a new resource or submit data | `POST /v1/notes` | Often sends a request body |
| `PUT` | Replace/update a resource (full replacement in many APIs) | `PUT /v1/notes/note_12345` | Exact behavior depends on the API docs |
| `PATCH` | Partially update a resource | `PATCH /v1/notes/note_12345` | Exact behavior depends on the API docs |
| `DELETE` | Remove a resource | `DELETE /v1/notes/note_12345` | May return empty body or confirmation |

> **Important:** Real APIs vary. Always verify allowed methods, required fields, and behavior in the **current official API docs** for that specific API.

### What is in a request?

A request usually includes:

- **Method** — e.g., `GET`, `POST`
- **URL/endpoint** — where the request goes
- **Headers** — metadata (for example, content type or authentication information, depending on the API)
- **Body** (sometimes) — data sent to the server, commonly JSON for `POST`, `PUT`, or `PATCH`

### What is in a response?

A response usually includes:

- **Status code** — a number indicating the result (success, client error, server error, etc.)
- **Headers** — metadata (for example, content type, rate-limit info if provided)
- **Body** (often) — returned data or an error message, commonly JSON

### Example request/response shapes (sample placeholders only)

**Request (fictional):**
```http
GET /v1/cities/sunvale/forecast?days=3 HTTP/1.1
Host: api.example-weather.test
Accept: application/json
Authorization: Bearer <API_TOKEN_PLACEHOLDER>
```

**Response (fictional success):**
```http
HTTP/1.1 200 OK
Content-Type: application/json

{
  "city": "Sunvale",
  "days": 3,
  "forecast": [
    { "date": "2026-11-13", "summary": "Clear", "high_c": 24 },
    { "date": "2026-11-14", "summary": "Cloudy", "high_c": 22 },
    { "date": "2026-11-15", "summary": "Light rain", "high_c": 20 }
  ]
}
```

These are **illustrative placeholders**. Field names, auth schemes, paths, and formats differ by API. Never assume; check the docs.

---

## 3. Status codes: quick signals about what happened

A **status code** is the server's short numeric answer about the request result.

| Range / code | Meaning | Common examples | What a beginner should think |
|---|---|---|---|
| `2xx` | Success | `200 OK`, `201 Created`, `204 No Content` | The request worked (or was accepted as specified) |
| `3xx` | Redirection | `301`, `302`, `304` | Resource moved or cached behavior; follow docs/client rules |
| `4xx` | Client-side problem | `400 Bad Request`, `401 Unauthorized`, `403 Forbidden`, `404 Not Found`, `429 Too Many Requests` | Check your request, permissions, endpoint, or rate limit |
| `5xx` | Server-side problem | `500 Internal Server Error`, `502 Bad Gateway`, `503 Service Unavailable` | The service had a problem; retry strategies depend on docs/context |

**Beginner tip:** A `200` does not always mean the body contains what you expected, and an error response may include useful details in a safe, documented format. Your code and your debugging should consider both status code and body.

---

## 4. Authentication concepts, rate limits, and error handling

### Authentication concepts (high level)

**Authentication** is how an API verifies *who* is calling. **Authorization** is about *what* that caller is allowed to do. APIs may use different mechanisms; common concepts include:

- **API keys/tokens:** a secret value presented with requests (exact header/query/body placement depends on the API)
- **OAuth-based flows:** delegated access where a user grants permission without sharing their password with your app
- **Session/cookie-based auth:** common in browser-to-your-backend scenarios (details vary)

**Safety rules for learners:**
- **Never use or request real credentials in this lesson or exercise.** Use placeholders like `<API_KEY_PLACEHOLDER>`.
- **Never paste keys, tokens, private URLs, or personal data** into code you commit, screenshots, notes, or AI chats.
- **Keep keys in environment variables on the server side.** The browser/frontend should not hold secret API keys for third-party services that require confidentiality.
- If you are unsure whether a value is sensitive, treat it as sensitive.

### Rate limits

A **rate limit** restricts how many requests a client can make in a time window (for example, per minute or per day). APIs enforce rate limits to protect reliability and prevent abuse.

Beginner implications:
- Read the docs for limits, quotas, and burst rules.
- Expect possible `429 Too Many Requests` responses and documented retry guidance (such as waiting before retrying, if allowed).
- Design features to avoid unnecessary repeated calls (for example, don't refetch the same data constantly without reason).

### Error handling (beginner level)

Good API integration plans for failure, not just success. At a minimum, think about:

- **Network/availability issues:** the service may be unreachable or slow
- **Client errors (4xx):** wrong endpoint, missing/invalid fields, auth problems, not found, rate limited
- **Server errors (5xx):** temporary service problems
- **Unexpected data:** missing fields or changed formats (another reason to verify against current docs)

Safe handling principles:
- Check status codes and handle common cases explicitly.
- Show user-friendly messages without exposing secrets or internal system details.
- Log safely (no keys/tokens/private URLs/personal data).
- Follow official retry/backoff guidance when provided; do not hammer an API.

---

## 5. Read current official API docs and verify (do not trust memory)

API behavior can change: endpoints, parameters, auth methods, limits, error formats, and deprecations. **Model memory can be outdated or wrong.** Your source of truth must be the **current official API documentation** for the specific API and version you plan to use.

### A safe doc-reading checklist

When you review official docs (even conceptually in this paper exercise), look for:

1. **Base URL and versioning:** which server/version is current?
2. **Authentication:** what method is required, where credentials go, and what permissions/scopes mean (conceptually)?
3. **Endpoints and methods:** exact paths, allowed methods, required/optional parameters.
4. **Request/response formats:** headers, body schema, field names, examples.
5. **Status codes and errors:** how errors are reported and what they mean.
6. **Rate limits and quotas:** limits, headers, and retry guidance.
7. **Terms, privacy, and data use:** what data you may send/store and what restrictions apply.
8. **Changelog/deprecation notes:** recent or upcoming changes.

### Verify requirements against the docs

Before implementing, verify:
- "Does this endpoint exist in the current docs?"
- "Is this parameter name/type required?"
- "Is this auth method still supported?"
- "What does the API return on success and on failure?"

If you cannot verify from current official docs, mark the requirement as **unverified** in your plan rather than guessing.

---

## 6. Keeping keys in environment variables on the server side

Many third-party APIs require secrets (API keys/tokens). A safe default architecture is:

1. **Frontend (browser)** asks **your backend** for the data/action it needs.
2. **Backend (server)** reads the secret from an **environment variable** (configured outside source code).
3. **Backend** calls the third-party API and returns only the necessary, safe data to the frontend.

Why this matters:
- Code shipped to browsers can be viewed by users; secrets in frontend code are exposed.
- Secrets committed to repositories can leak through history, forks, screenshots, or logs.
- Environment variables allow configuration per environment (local/dev/prod) without hardcoding.

**Placeholder-only examples (do not use real values):**

```text
# .env (local example file, not committed with real secrets)
WEATHER_API_KEY=<WEATHER_API_KEY_PLACEHOLDER>
WEATHER_API_BASE_URL=https://api.example-weather.test
```

```text
// Server-side pseudocode (illustrative)
apiKey = readEnvironmentVariable("WEATHER_API_KEY")
callThirdPartyApi(headers={ "Authorization": "Bearer " + apiKey })
```

**Do not:** hardcode keys in HTML/JS/CSS, commit `.env` files with real secrets, or share keys in messages. This lesson requires **no real credentials** and **no live API calls**.

---

## 7. Worked request-flow example (fictional feature, paper only)

**Fictional feature:** *TripSpark* wants to show a 3-day weather summary for a city on a trip-planning page.

**Fictional third-party service:** "Example Weather API" at `https://api.example-weather.test` (placeholder). **No real service, no network calls.**

### Planned flow

1. **User action (frontend):** User selects city "Sunvale" in the TripSpark UI.
2. **Frontend → your backend:** Browser requests your own endpoint, e.g. `GET /api/trip-weather?city=sunvale&days=3` (your app's API).
3. **Backend reads config:** Server reads `WEATHER_API_KEY` from an environment variable (placeholder value in planning).
4. **Backend → third-party API (planned):** Server would send:
   - `GET https://api.example-weather.test/v1/cities/sunvale/forecast?days=3`
   - Header: `Authorization: Bearer <API_TOKEN_PLACEHOLDER>`
   - Header: `Accept: application/json`
5. **Third-party API → backend (possible outcomes):**
   - `200 OK` with JSON forecast body (success)
   - `401 Unauthorized` if token missing/invalid (auth issue)
   - `404 Not Found` if city/resource unknown
   - `429 Too Many Requests` if rate limit exceeded
   - `503 Service Unavailable` if service temporarily down
6. **Backend → frontend:** Backend returns a safe, app-specific response (e.g., normalized summary or a friendly error code/message) without exposing secrets.
7. **UI behavior:** Show forecast on success; show helpful, non-sensitive messages on failure; allow retry later when appropriate.

### What to verify in current official docs before any real implementation

- Exact endpoint path and supported query parameters (`days`? `units`? city ID vs name?)
- Required authentication scheme and header name/format
- Response schema and field types
- Error object format and status codes
- Rate limits, caching rules, and terms of use
- Whether city names must be encoded or mapped to IDs

Because this is a paper exercise, you will record these as **"to verify in official docs"** items rather than assuming.

---

## Key terms (add to your notes)

| Term | Meaning |
|---|---|
| **API** | A defined way for software components to communicate |
| **Web API** | An API accessed over the web, typically via HTTP |
| **REST** | A common API style organized around resources and standard HTTP methods |
| **Client** | The caller that sends a request (browser, app, or server) |
| **Server** | The system that receives requests and returns responses |
| **Resource** | A thing an API represents (e.g., a trip, note, or forecast) |
| **Endpoint** | A specific URL/path used to access an API resource or action |
| **HTTP method** | The action type for a request (e.g., `GET`, `POST`, `PUT`, `PATCH`, `DELETE`) |
| **Request** | The message sent to an API (method, URL, headers, optional body) |
| **Response** | The message returned by an API (status code, headers, optional body) |
| **Status code** | Numeric result indicator (e.g., `200`, `404`, `429`, `500`) |
| **Header** | Metadata sent with a request or response (e.g., content type, auth info) |
| **Body** | Data payload in a request or response (often JSON) |
| **JSON** | A common text format for structured data in APIs |
| **Authentication** | Verifying who/what is making the request |
| **Authorization** | Determining what an authenticated caller is allowed to do |
| **API key/token** | A secret credential used by some APIs (must be protected) |
| **Rate limit** | A restriction on how many requests can be made in a time period |
| **Environment variable** | A configuration value stored outside source code, often used for secrets on the server |
| **Official API docs** | The provider's current documentation; the source of truth for API behavior |

---

## Practice / Exercise (≈35 min): paper API planning (no network, no accounts)

**Goal:** Plan a safe third-party API integration for a fictional feature using placeholders and official-doc verification habits. This is a **paper/local planning exercise only**.

### Safety and scope rules
- **No network, no accounts, no installs, no live API calls.**
- Use a **fictional feature/service** and **sample placeholders only** (e.g., `https://api.example-weather.test`, `<API_KEY_PLACEHOLDER>`, `note_12345`).
- **No real credentials.** Do not create, request, paste, or store real API keys/tokens.
- **Do not paste secrets, private URLs, tokens, or personal data** into notes, files, screenshots, or AI chats.
- Plan to keep any future keys in **environment variables on the server side**.

### Step 1: Choose a fictional feature and resource (5 min)
Pick one fictional scenario (or invent your own):
- **TripSpark:** show a 3-day weather summary for a selected city
- **StudyShelf:** fetch a list of public book categories from a fictional catalog API
- **HabitHero:** retrieve a motivational quote of the day from a fictional quotes API

Write down:
1. Feature name and user goal
2. The main **resource(s)** involved
3. What data you need (minimal fields only)

**Completion check:** you named a fictional feature, at least one resource, and the minimal data needed.

### Step 2: Draft the request/response plan (10 min)
Using placeholders, fill in:
- **Client → your backend request:** method + your app endpoint (example: `GET /api/...`)
- **Backend → third-party request (planned):** method + placeholder endpoint URL + placeholder headers/body if needed
- **Expected success response:** status code and a small sample JSON body with placeholder values
- **At least three non-success cases:** e.g., `400`, `401`/`403`, `404`, `429`, or `503` and what each means for the user/plan

**Completion check:** you documented one success flow and at least three error/status cases with placeholder request/response details.

### Step 3: Official-doc verification checklist (8 min)
Create a "Verify in current official docs" list for your fictional API. Include at least:
- Base URL/version and endpoint path
- Authentication method and where credentials are sent (conceptually)
- Required/optional parameters and body fields
- Response schema/field meanings
- Status/error format
- Rate limits and retry guidance
- Privacy/terms constraints relevant to data sent

Mark each item as **Verified (from docs)** or **Unverified (must check docs)**. In this paper exercise, most/all will be **Unverified** because you are not using a real provider.

**Completion check:** you have a doc-verification list with unverified assumptions clearly labeled.

### Step 4: Safety and server-side key plan (7 min)
Write a short plan covering:
- Where the secret would live: **environment variable on the server side** (placeholder name like `EXAMPLE_API_KEY=<API_KEY_PLACEHOLDER>`)
- Why the frontend must not receive the secret
- How you would avoid leaking secrets in logs, commits, screenshots, or AI chats
- A basic rate-limit/error-handling note (e.g., handle `429`/`5xx` gracefully; do not retry endlessly)

**Completion check:** your plan explicitly keeps keys server-side via env vars and includes safe logging/error/rate-limit notes.

### Step 5: Fill the notes/API-planning template (5 min)
Complete the template in the **Your notes / API-planning template** section below with your fictional example.

### Final checklist
- [ ] I described a **fictional** feature and resource(s) with **sample placeholders only**
- [ ] I drafted a request/response flow including method, endpoint, headers/body placeholders, and status codes
- [ ] I listed what must be verified in **current official API docs** and did not rely on model memory
- [ ] I planned to keep keys in **environment variables on the server side** (no real credentials)
- [ ] I included basic **rate limit** and **error handling** considerations
- [ ] I completed the exercise with **no network, no accounts, no installs, and no live API calls**
- [ ] I did **not** include secrets, private URLs, tokens, or personal data

---

## Quiz (answers at the bottom)

1. In a REST-style API, what is the difference between a **resource** and an **endpoint**?
2. When would you typically use `GET` vs `POST`?
3. What does a `429` status code usually indicate, and what should you consult before retrying?
4. Why must you verify API requirements against **current official documentation** instead of relying on model memory?
5. Where should third-party API keys be stored in a typical web app architecture, and why not in frontend code?
6. Name two things you should **never** paste into commits, logs, screenshots, or AI chats when working with APIs.
7. If an API returns `503 Service Unavailable`, is that a client error or a server-side problem? What is a safe beginner response?

<details>
<summary>Answers</summary>

1. A **resource** is the thing the API represents (such as a note or forecast). An **endpoint** is the specific URL/path used to access or act on that resource.
2. `GET` is typically used to read/fetch data without changing server state. `POST` is typically used to create a resource or submit data to be processed (exact behavior depends on the API docs).
3. `429` usually indicates **too many requests** (rate limiting). Before retrying, consult the **current official API docs** and any response guidance (such as wait/retry-after instructions) and avoid repeated rapid retries.
4. APIs change over time (endpoints, auth, fields, limits, errors). Model memory can be outdated or incorrect, so the **current official docs** are the source of truth for accurate, safe integration.
5. Keys should be stored in **environment variables on the server side** (read by backend code). Frontend/browser code is exposed to users and cannot keep secrets confidential; hardcoding or exposing keys risks leakage.
6. Examples: real API keys/tokens, passwords, private URLs, cookies/session IDs, and personal or customer data. Use placeholders and redact sensitive values.
7. `503` is a **server-side** (5xx) problem indicating the service is unavailable or having trouble. A safe beginner response is to handle it gracefully (inform the user, avoid exposing internals), log safely without secrets, and follow documented retry/wait guidance if appropriate rather than hammering the API.

</details>

---

## Your notes / API-planning template

```text
Today I learned:
-

Fictional feature (name + user goal):
- Feature:
- User goal:

Resources and endpoints (placeholders only):
- Resource:
- My app endpoint (client -> backend):
- Third-party endpoint (backend -> third-party, planned):

Request plan (sample placeholders only):
- Method:
- URL:
- Headers:
  - Authorization: Bearer <API_KEY_PLACEHOLDER>
  - Accept: application/json
- Body (if any):

Expected success response:
- Status code:
- Sample body fields:

Expected error/status cases to handle:
- 4xx:
- 429 (rate limit):
- 5xx:

Verify in current official API docs (not model memory):
- [ ] Base URL/version and endpoint path
- [ ] Authentication method and credential placement
- [ ] Required/optional parameters and request body schema
- [ ] Response schema and field meanings
- [ ] Error format and status codes
- [ ] Rate limits, quotas, and retry guidance
- [ ] Terms/privacy/data-use constraints

Security and privacy plan:
- Secret storage: <EXAMPLE_API_KEY> in environment variable on server side (placeholder only)
- Frontend must not receive:
- I will not log/share:
- Safe example/placeholder data used:

Rate limit and error-handling notes:
-

Open questions / unverified assumptions:
-

Tomorrow preview connection (async/loading/failure states):
-
```

---

## Privacy and security boundaries

- **No real credentials:** do not use, request, create, or share real API keys, tokens, passwords, or accounts for this lesson.
- **Server-side secrets only:** keep any future third-party keys in **environment variables on the server side**; never embed secrets in frontend/browser code or commit them to source control.
- **No sensitive sharing:** do not paste secrets, private URLs, tokens, cookies/session IDs, or personal/customer data into logs, screenshots, notes, commits, or AI chats.
- **Official docs first:** verify endpoints, auth, parameters, limits, and error behavior against **current official API documentation**; treat unverified details as assumptions.
- **Respect access and limits:** only access APIs you are authorized to use and follow their terms, privacy requirements, and rate limits. This lesson's exercise is **paper/local only** with **no network, no accounts, no installs, and no live API calls**.
- **Fail safely:** plan for errors and rate limits with user-friendly messages and safe logging that excludes sensitive information.

**Tomorrow:** Asynchronous behavior, loading, waiting, and failure states — how apps handle work that takes time (like API requests) without freezing, and how to design clear loading, success, and error experiences.