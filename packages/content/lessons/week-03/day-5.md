# Week 3 · Day 5: APIs — What They Are and How to Make a Safe, Simple Request

**Study time:** ~1.5 hrs  |  **Reading:** ~45 min  |  **Practice:** ~35 min  |  **Quiz + notes:** ~10 min

## What you'll learn today
- What an **API** is and why apps use them to request and share data
- Key terms: **endpoint**, **request**, **response**, **HTTP method**, **status code**, **headers**, **JSON body**, and **rate limit**
- How to read a simple, safe **request** and **response** example using only placeholders
- What **API keys** are, how **authorization headers** work, and the idea of **minimum necessary access**
- What **rate limits** are and how to handle common errors without retrying aggressively
- Safe practices for making read-only API requests (and when *not* to share secrets)
- Practical exercises with observable completion criteria, a quiz, key terms, and a notes template

---

## 1. What is an API?
An **API** (Application Programming Interface) is a defined way for one piece of software to ask another piece of software for something or to do something, following agreed rules. 

Think of an API like a restaurant menu and waiter:
- The **menu** lists what you can request (the available options).
- You place an **order** (a **request**) through the waiter.
- The kitchen prepares it and the waiter brings back your food (a **response**).
- You don't need to go into the kitchen yourself—you just follow the menu's rules.

When an app shows weather data, posts from a feed, or exchange rates, it's often asking another service's API for that data rather than storing everything itself.

---

## 2. Key API terms (learn these first)
Before making requests, get familiar with these terms you'll use throughout today.

| Term | Meaning |
|---|---|
| **API** | A set of rules that lets one program request data or actions from another program. |
| **Endpoint** | A specific URL (address) on an API where you can make a request for a particular resource (for example, a list of items). |
| **Request** | What your program sends to the API: usually includes the endpoint, an HTTP method, optional headers, and sometimes a JSON body. |
| **Response** | What the API sends back: usually includes a status code, headers, and often a JSON body with data or an error message. |
| **HTTP method** | The action you want to take. Common methods: `GET` (read data), `POST` (send/create data), `PUT/PATCH` (update data), `DELETE` (remove data). Today we focus on safe, read-only `GET` requests. |
| **Status code** | A number the API returns to tell you the result (for example, `200 OK`, `400 Bad Request`, `401 Unauthorized`, `404 Not Found`, `429 Too Many Requests`, `500 Server Error`). |
| **Headers** | Extra information sent with a request or returned with a response (metadata). Headers can include things like content type or authorization details. |
| **JSON body** | Data formatted as JSON (JavaScript Object Notation). Requests may send a JSON body; responses often return a JSON body with the data you asked for. |
| **Rate limit** | A restriction on how many requests you can make to an API in a certain time window (to keep it fair and reliable). If you go over it, the API may return `429 Too Many Requests`. |

---

## 3. A safe, simple request/response example (placeholders only)
For learning, we'll look at a **read-only `GET`** request. **Never use a real API key or real endpoint in practice exercises for this lesson.** Always use placeholders.

### Example request
Imagine asking a public catalog API for example items. A safe, placeholder request might look like this:

```http
GET https://api.example-placeholder.com/v1/items?limit=3 HTTP/1.1
Host: api.example-placeholder.com
Accept: application/json
Authorization: Bearer YOUR_API_KEY_PLACEHOLDER
```

Notes about this example:
- **Method:** `GET` — read-only, no data being created.
- **Endpoint:** `https://api.example-placeholder.com/v1/items` — a placeholder URL (not a real service to call in this lesson).
- **Query parameter:** `?limit=3` asks for up to 3 items (optional).
- **Headers:** `Accept: application/json` says "I'd like JSON back". `Authorization: Bearer ...` shows how a key *could* be sent (we'll cover this next).
- **No real secret:** `YOUR_API_KEY_PLACEHOLDER` is clearly labeled as a placeholder.

### Example response
A typical JSON response might look like this:

```json
{
  "items": [
    { "id": "item_placeholder_1", "name": "Example Item A" },
    { "id": "item_placeholder_2", "name": "Example Item B" },
    { "id": "item_placeholder_3", "name": "Example Item C" }
  ],
  "count": 3
}
```

And the status line/metadata would indicate success, for example `HTTP/1.1 200 OK`. The **status code** `200` means the request succeeded.

> **Important:** This is an illustration only. You do **not** need to make network calls to complete today's exercises. Focus on reading and understanding the structure.

---

## 4. API keys, authorization, minimum access, and rate limits
Some APIs are open and need no key for read-only example data; others require authentication. When keys are used, safety matters.

### API keys and authorization headers
- **API key:** A unique token that identifies your app/project to the API (like a library card number for that service). Treat it like a password.
- **Authorization header:** Often sent in the request headers to prove who you are. A common form is `Authorization: Bearer <your-token>`. Other APIs may use `x-api-key: <your-key>`.
- **Never share or commit keys:** Do not paste real keys into chat, source code, commits, screenshots, or logs. Use placeholders like `YOUR_API_KEY_PLACEHOLDER` in examples.

### Minimum necessary access
- **Principle of least privilege (minimum necessary access):** Only request the access you need. If you only need to read public data, don't ask for write/delete permissions. If a key has scopes/permissions, choose the narrowest safe scope.
- **Use read-only when learning:** For today's lesson and exercises, stick to safe, read-only `GET` requests against placeholder or explicitly public, safe examples.

### Rate limits
- **What they are:** APIs limit how many requests you can send in a time period (e.g., "60 requests per minute"). This prevents overload and abuse.
- **What happens if you exceed them:** You may get a `429 Too Many Requests` status code, sometimes with a `Retry-After` header telling you when to try again.
- **Plan for limits:** Cache results when appropriate, avoid tight loops, and don't hammer an API while testing.

### Handling common errors without retrying aggressively
When things go wrong, read the status code and respond calmly:

| Status code | Meaning | Safe beginner response |
|---|---|---|
| `200 OK` | Success | Read the JSON body and use the data. |
| `400 Bad Request` | Your request was malformed | Check the endpoint, query params, headers, or JSON body for typos. Don't blindly retry. |
| `401 Unauthorized` | Missing/invalid credentials | Check auth setup, but **never** paste real keys in public places. Use placeholders and follow the service's safe docs. |
| `403 Forbidden` | Not allowed even with credentials | Your key may lack permissions (scope). Request minimum necessary access or use a safe read-only alternative. |
| `404 Not Found` | Endpoint/resource doesn't exist | Double-check the URL/path. It may be a placeholder or the resource doesn't exist. |
| `429 Too Many Requests` | Rate limited | **Back off.** Wait for the time suggested (or a reasonable pause). Do **not** retry immediately in a loop. |
| `500/502/503/504` | Problem on the server's side | `502`, `503` and `504` are often temporary: pause, then retry with care. A `500` can be a bug on the server that no retry will fix. If it persists, stop and report it. Avoid aggressive retries. |

**Golden rule:** Understand the error first, fix the request if it's your mistake, and back off if it's rate-limiting or a server issue. Never spam requests to "force" a result.

---

## 5. Safe ways to make a read-only API request (today)
You don't need to run live requests in this lesson. Here are safe approaches for learning:

- **Read docs/examples:** Many services have "curl" or "fetch" examples—read them, but replace real values with placeholders.
- **Use a placeholder endpoint:** Stick to `api.example-placeholder.com` style URLs in notes and exercises.
- **Practice reading JSON:** Focus on parsing structure (`items[]`, keys, values) rather than sending real traffic.
- **Keep secrets out:** If you ever test with a real service later, use environment variables on your local machine and never commit them. For this course, **no secrets required**.
- **Stay read-only:** Only use `GET` with public/safe examples. Avoid `POST`/`PUT`/`DELETE` in beginner practice unless explicitly instructed with safe sandbox data.

If someone asks you to paste an API key into a chat, source code, or a commit—**don't do it**. Use a placeholder and explain the safe approach instead.

---

## Key terms (add to your notes)
| Term | Meaning |
|---|---|
| **API** | Rules that let programs request data or actions from each other |
| **Endpoint** | Specific URL where an API resource can be accessed |
| **Request** | What you send to an API (method, endpoint, headers, optional JSON body) |
| **Response** | What the API sends back (status code, headers, optional JSON body) |
| **HTTP method** | Action to take (`GET`, `POST`, `PUT/PATCH`, `DELETE`) |
| **Status code** | Number indicating result (e.g., `200`, `401`, `404`, `429`, `500`) |
| **Headers** | Metadata sent with request/response |
| **JSON body** | Structured data in JSON format sent/returned |
| **Rate limit** | Max requests allowed in a time window |
| **API key / Authorization header** | Credentials/tokens used to identify/authenticate (treat as secrets) |
| **Minimum necessary access** | Only request permissions you actually need |

---

## Practice / Exercise (≈35 min): Read, label, and plan safely
Do these exercises using placeholders only. No real keys, no unbounded retries, no network calls required.

### Exercise 1: Label the parts (10 min)
Look at this placeholder request and label each part. Write your answers in your notes.

```http
GET https://api.example-placeholder.com/v1/products?category=demo&limit=2 HTTP/1.1
Host: api.example-placeholder.com
Accept: application/json
Authorization: Bearer YOUR_API_KEY_PLACEHOLDER
```

**Tasks:**
1. Identify the **HTTP method**.
2. Identify the **endpoint** (base + path).
3. Identify any **query parameters** and what they might do.
4. Identify at least two **headers** and their purpose.
5. Is there a **JSON body** in this request? Why or why not?

**Observable completion criteria:** You can correctly label method/endpoint/params/headers and state whether a JSON body is present (and why).

### Exercise 2: Read a response (8 min)
Given this placeholder response, answer the questions:

```json
{
  "products": [
    { "id": "prod_p1", "name": "Demo Pen" },
    { "id": "prod_p2", "name": "Demo Notebook" }
  ],
  "count": 2
}
```
Assume the status code was `200 OK`.

**Tasks:**
1. What does status code `200 OK` mean?
2. What data is returned and in what format (**JSON body**)?
3. If this were a `GET` request for products, is this what you'd expect as a **response**?
4. Write one sentence describing what this API gave you.

**Observable completion criteria:** You can explain the status, format (JSON), and contents of the response in your own words.

### Exercise 3: Safety plan (10 min)
Answer these in your notes (use placeholders only).

**Tasks:**
1. **Keys:** If an API required a key, where would you put it in a request? Why must you never commit a real key?
2. **Minimum access:** You only need to read public product names. What permissions/scope should you prefer?
3. **Rate limits:** If you got `429 Too Many Requests`, what would you do (and what would you *not* do)?
4. **Errors:** Pick two status codes from the table in section 4 and say how you'd handle them safely.
5. **Red lines:** List two things you would never paste into chat/source/commits when working with APIs.

**Observable completion criteria:** Your answers show safe practices (placeholders, minimum access, back off on 429, no aggressive retries, no secrets shared).

### Exercise 4: Design a safe request (7 min)
Plan (on paper/in notes) a **read-only** API call using only placeholders.

**Tasks:**
1. Write a fake endpoint (use `api.example-placeholder.com/...`).
2. Choose `GET` and describe what resource you're requesting.
3. Add one safe query parameter and explain why.
4. List headers you'd include (use `Authorization: Bearer YOUR_API_KEY_PLACEHOLDER` if showing auth, or note "no auth needed").
5. Predict a possible safe response (write a small JSON snippet) and a likely status code.

**Observable completion criteria:** Your plan uses placeholders only, is read-only (`GET`), includes endpoint/method/headers/query or notes, and predicts a JSON response with a status code.

### Use the Data and API Lab

1. Open **Data and API Lab** with the button at the top of this lesson, or from the Spec Pack, and work through three rounds of JSON responses.
2. Read the path to each value from the outside in. When the API changes, compare the two responses and correct your saved paths.

### Final checklist
- [ ] I can define **API**, **endpoint**, **request**, **response**, **HTTP method**, **status code**, **headers**, **JSON body**, and **rate limit**
- [ ] I labeled a placeholder request/response and identified parts correctly
- [ ] I know how **API keys/authorization headers** work and why to treat them as secrets
- [ ] I understand **minimum necessary access** and **rate limits**
- [ ] I can handle common errors without retrying aggressively
- [ ] All examples in my notes use **placeholders only** (no real keys/endpoints)
- [ ] I know to never paste secrets into chat, source code, or commits

---

## Quiz (answers at the bottom)
1. What is an **API**, in your own words?
2. What's the difference between a **request** and a **response**?
3. Define **endpoint**, **HTTP method**, and **status code**.
4. When would you use an **Authorization** header, and why must API keys be kept secret?
5. What is a **rate limit**? If you receive `429 Too Many Requests`, what should you do?
6. What does "minimum necessary access" mean when working with an API key?
7. You get a `404 Not Found`. Is this usually a reason to retry aggressively? Why or why not?

<details>
<summary>Answers</summary>

1. An **API** is a defined set of rules that lets one program ask another program for data or to perform an action. (Like a menu/waiter: you request what’s offered and get a response.)
2. A **request** is what you send to the API (endpoint, method, headers, optional JSON body). A **response** is what the API sends back (status code, headers, optional JSON body with data or errors).
3. An **endpoint** is the specific URL where you access a resource. An **HTTP method** is the action you want (e.g., `GET` to read). A **status code** is a number telling you the result (e.g., `200 OK`, `404 Not Found`).
4. You use an **Authorization** header (often `Bearer <token>`) when the API requires authentication. API keys/tokens are like passwords—if exposed they can be abused—so never share them in chat, code, commits, or logs.
5. A **rate limit** is how many requests you're allowed in a time window. If you get `429 Too Many Requests`, **back off**—wait for the suggested time (or a reasonable pause). Do **not** retry immediately or in a tight loop.
6. **Minimum necessary access** means giving/requesting only the permissions needed for the task (e.g., read-only access if you only need to read data), following the principle of least privilege.
7. Usually no. A `404 Not Found` often means the endpoint or resource doesn't exist or the URL/path is wrong. Fix the request (check the endpoint/path/params) rather than retrying aggressively.

</details>

---

## Your notes template
```text
Today I learned:
-
API parts I can label (endpoint/method/headers/status/JSON):
-
One safe placeholder request I designed:
- Endpoint:
- Method:
- Headers (placeholders):
- Query/body:
- Expected response/status:
Keys/rate limits/safety notes:
- How I'll keep keys safe:
- What I'll do on 429:
- Minimum necessary access plan:
One thing I'm still unsure about:
-
```

**Tomorrow:** Week 5 Day 6 — Package managers and dependencies: what they are, why we use them, safe ways to add packages, and how they relate to the projects we're building.