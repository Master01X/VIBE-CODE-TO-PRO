# Week 2 · Day 2: Frontend, Backend, and Database

**Study time:** ~1.5 hrs  |  **Reading:** ~35 min  |  **Practice / Exercise:** ~45 min  |  **Quiz + notes:** ~10 min

## What you'll learn today
- What the **frontend**, **backend**, and **database** are, and what each one is responsible for
- How a single user action (like saving a task) travels through all three layers
- How to decide what belongs in each layer, using plain language and practical examples
- The **restaurant analogy** (dining room, kitchen, pantry) and, just as important, where that analogy breaks down
- A repeatable way to trace a request so you can understand real apps without guessing

---

## 1. The big picture: one app, three jobs

Most apps you use every day are split into three main parts that work together:

| Layer | Plain-language job | Restaurant analogy |
|---|---|---|
| **Frontend** | What the user sees and interacts with | Dining room |
| **Backend** | The behind-the-scenes logic that decides what should happen | Kitchen |
| **Database** | The place where information is stored and retrieved later | Pantry/storage |

When these three parts cooperate, the app feels simple: you tap a button and something useful happens. But each layer has a different responsibility.

A helpful way to think about it:

- The **frontend** is about **experience and interaction**.
- The **backend** is about **rules, decisions, and coordination**.
- The **database** is about **remembering information reliably**.

You do not need to memorize code to understand this. The goal today is to build a clear mental model so that, when you look at an app, you can ask: "Is this a screen problem, a rules/problem-solving problem, or a stored-data problem?"

> **Jargon check:** A **layer** is just a part of a system with a specific job. "Three-layer model" means we are grouping responsibilities into three buckets to make them easier to understand.

---

## 2. The restaurant analogy (a useful starting point)

Imagine you walk into a restaurant.

- The **dining room** is where you sit, read the menu, talk to the server, and receive your food. This is the **frontend**.
- The **kitchen** is where orders are interpreted, prepared, checked, and coordinated. This is the **backend**.
- The **pantry** (and fridge/storage) is where ingredients and supplies are kept until needed. This is the **database**.

Now imagine you say, "I'd like a veggie burger with no onions."

1. You place the order in the **dining room** (frontend).
2. The order goes to the **kitchen** (backend), which follows recipes and rules to prepare it correctly.
3. The kitchen gets ingredients from the **pantry** (database/storage) and may update inventory.
4. The finished meal comes back to the **dining room** for you.

This analogy is helpful because it separates *presentation*, *processing*, and *storage*. But software is not literally a restaurant, so we will keep checking where the analogy helps and where it can mislead you.

---

## 3. The frontend: the dining room (what users see and do)

The **frontend** is the part of an app that runs in front of the user. In a website, this usually runs in the **browser** (like Chrome, Edge, or Safari). In a mobile app, it runs on the phone.

**Jargon check:** A **browser** is a program for viewing and interacting with websites.

### What the frontend is responsible for

The frontend typically handles:

- **Showing information:** text, buttons, forms, images, menus, error messages
- **Collecting input:** what the user types, clicks, taps, or selects
- **Basic interaction:** opening a menu, highlighting a selected item, disabling a button while saving
- **Sending requests:** asking the backend to do something ("save this task", "log me in")
- **Displaying results:** showing success, showing data that came back, or showing an error

### A concrete example

In a to-do app, the frontend might include:
- an input box where you type "Buy milk"
- an "Add" button
- a visible list of tasks
- a message like "Task saved" or "Could not save, try again"

When you click "Add", the frontend does **not** usually decide everything by itself. It gathers your input and sends it to the backend.

### What belongs in the frontend?

Good frontend responsibilities:
- layout and visual presentation
- form fields and labels
- immediate feedback (like "this field is required")
- showing data clearly and accessibly

### What does *not* belong only in the frontend?

Some things may appear in the frontend but must **not** be trusted there alone:
- deciding whether a user is allowed to see private data
- final validation of important rules (money, permissions, account ownership)
- permanent storage of shared data

> **Important:** Frontend checks are helpful for user experience, but they are not enough for security or correctness. A user (or attacker) can modify what happens in their browser.

---

## 4. The backend: the kitchen (rules, decisions, and coordination)

The **backend** is the behind-the-scenes part of an app, usually running on a **server** (a computer connected to the internet that responds to requests).

**Jargon check:** A **server** is a computer/program that receives requests and sends back responses.

### What the backend is responsible for

The backend typically handles:

- **Receiving requests:** "create a task", "fetch my tasks", "delete task #12"
- **Applying rules:** Is the user logged in? Is this task theirs? Is the input valid?
- **Processing work:** calculating totals, formatting data, deciding what to do next
- **Talking to the database:** saving, reading, updating, or deleting stored information
- **Sending responses:** returning success, returning data, or returning an error

### The kitchen analogy, in software terms

In a restaurant, the kitchen does not just "cook randomly." It follows recipes, checks the order, handles special requests, and coordinates timing. Similarly, the backend follows the app's **business rules**.

**Jargon check:** A **business rule** is a rule specific to how the app should behave (for example, "a task belongs to one user" or "a user can only edit their own tasks").

### A concrete example

For "Add task: Buy milk", the backend might:
1. Check that the request includes a task name
2. Check that the user is allowed to create tasks (if accounts exist)
3. Create a new task record
4. Ask the database to store it
5. Send back a response like "Task created" with the saved task details

### What belongs in the backend?

- permission checks (who can do what)
- important validation and business rules
- coordinating multiple steps (save data, send email, update totals)
- protecting secrets (like private API keys), which must never live in the frontend

---

## 5. The database: the pantry (long-term memory)

The **database** is where an app stores information so it is still there later, after a page refresh, app restart, or tomorrow morning.

**Jargon check:** To **persist** data means to save it so it lasts beyond the current moment or session.

### What the database is responsible for

A database typically handles:

- **Storing data:** users, tasks, posts, orders, messages, etc.
- **Organizing data:** keeping it in a structured form so it can be found again
- **Retrieving data:** "get all tasks for this user"
- **Updating data:** "mark task #12 as done"
- **Deleting data:** when removal is allowed and requested

### A concrete example

For a to-do app, the database might store a table (like a spreadsheet) of tasks:

| id | user_id | title     | completed | created_at |
|----|---------|-----------|-----------|------------|
| 12 | 7       | Buy milk  | false     | 2026-11-12 |

This makes it possible for the app to show the same tasks again later.

### What belongs in the database?

- information that must be remembered over time
- records that need to be searched, listed, or related to other records
- the "source of truth" for stored facts (what tasks exist, who owns them, their status)

### What usually does *not* belong in the database as a first choice?

- temporary screen state (like "this dropdown is currently open")
- visual styling decisions (colors, spacing)
- one-off calculations that can be derived when needed (unless storing them is a deliberate design choice)

> **Note:** Real systems can get nuanced (for example, caching data for speed). But as a beginner model, think: **database = remembered facts**.

---

## 6. How one user action travels through all three layers

Let's trace one concrete request from start to finish.

**Scenario:** You are using a to-do app. You type `Buy milk` and click **Add**.

### Step-by-step journey

1. **Frontend (dining room):** You type `Buy milk` and click **Add**. The page collects the input and shows a temporary state like a disabled button or "Saving...".
2. **Request sent:** The frontend sends a request to the backend saying, in effect, "Please create a task with title 'Buy milk' for this user."
3. **Backend (kitchen):** The backend receives the request, checks the rules (for example: title is not empty, user is allowed to add tasks), and decides what to do.
4. **Database (pantry):** The backend asks the database to store a new task record.
5. **Database responds:** The database confirms the task was saved (and may return its ID and other details).
6. **Backend responds:** The backend sends a response to the frontend: success with the saved task, or an error with a reason.
7. **Frontend updates:** The frontend shows the result: the new task appears in the list, or an error message is shown.

### A simple message view (not code you must memorize)

- Frontend → Backend: "Create task: title = 'Buy milk'"
- Backend → Database: "Insert a new task for user 7 with title 'Buy milk'"
- Database → Backend: "Saved as task #12"
- Backend → Frontend: "Success: task #12 ('Buy milk', not completed)"
- Frontend: displays "Buy milk" in the task list

**Why this matters:** When something breaks, tracing the journey helps you locate the problem.
- If the button doesn't respond, it may be a **frontend** issue.
- If the request is rejected because of permissions or bad data, it may be a **backend/rules** issue.
- If the task disappears after refresh, it may be a **database/storage** issue.

---

## 7. What belongs where, and where the analogy breaks down

### What belongs in each layer (quick guide)

| Question | Usually belongs in |
|---|---|
| "How should this look on screen?" | Frontend |
| "What happens when the user clicks this?" (UI behavior) | Frontend |
| "Is this user allowed to do this?" | Backend |
| "Does this input follow the app's rules?" (final/important checks) | Backend |
| "Should this information still exist tomorrow?" | Database |
| "Can we find all tasks for this user later?" | Database (with backend querying it) |

### Where the restaurant analogy breaks down

Analogies are training wheels: useful, but not perfect. Real software differs from a restaurant in important ways:

1. **The frontend can contain logic too.** Modern frontends often do more than "show the menu." They can sort lists, validate forms, cache data, and manage complex screen state. The dining room in our analogy is simpler than many real frontends.
2. **There can be more than three layers.** Real systems may include caches, background workers, message queues, third-party services (payments, email), file storage, and more. "Frontend, backend, database" is a simplified model, not the whole map.
3. **Requests are not always one waiter and one trip.** One click may trigger multiple backend calls, background jobs, or retries. A restaurant order is usually more linear.
4. **The "pantry" is active, not passive.** Databases do more than store ingredients on shelves. They can enforce structure, search efficiently, connect related records, and handle many requests at once.
5. **The same "dish" can be prepared differently.** Apps can render pages on the server, in the browser, or both. That blurs the simple "dining room vs kitchen" split, even though the responsibilities still exist.

### The accurate takeaway

Use the analogy to get oriented:
- **Frontend = user-facing interaction**
- **Backend = rules and processing**
- **Database = persistent storage**

But when you analyze a real app, ask about **responsibilities** and **data flow**, not just the metaphor.

---

## 8. Worked example: tracing a "mark task as done" request

Let's trace a second action to make the pattern stick.

**Scenario:** Your task list already shows "Buy milk" (task #12). You click a checkbox to mark it **done**.

### Trace

1. **Frontend:** You click the checkbox. The UI may immediately show it as checked (or show a loading state).
2. **Frontend → Backend:** Sends a request: "Update task #12 to completed = true for this user."
3. **Backend:** Checks that task #12 exists, belongs to this user, and that the update is allowed.
4. **Backend → Database:** "Set completed = true for task #12."
5. **Database → Backend:** Confirms the update.
6. **Backend → Frontend:** "Success: task #12 is now completed."
7. **Frontend:** Keeps the checkbox checked and may update styling (for example, striking through the text).

### If something goes wrong

- **No internet / server unreachable:** frontend cannot get a response → show "Could not save changes."
- **User not allowed:** backend rejects the request → frontend shows an error and may revert the checkbox.
- **Database failure:** backend cannot store the change → frontend should not pretend it was saved permanently.

This is why all three layers matter: a smooth click in the UI is only "real" when the backend and database confirm it.

---

## Key terms

| Term | Meaning |
|---|---|
| **Frontend** | The user-facing part of an app (screens, buttons, forms, client-side interaction) |
| **Backend** | The behind-the-scenes part that handles requests, rules, and coordination |
| **Database** | A system for storing and retrieving information so it persists over time |
| **Layer** | A part of a system grouped by responsibility |
| **Browser** | A program used to view and interact with websites |
| **Server** | A computer/program that receives requests and returns responses |
| **Request** | A message asking a system to do something or return data |
| **Response** | The answer sent back after a request |
| **Persist** | To save data so it remains available later |
| **Business rule** | A rule specific to how the app should behave |
| **API** | A defined way for software parts to communicate (often how frontend and backend talk); you'll go deeper later |
| **Validation** | Checking that input or data meets required rules |

---

## Practice / Exercise (≈45 min)

### Part A: Classify real app responsibilities (15 min)

For each item, write **Frontend**, **Backend**, **Database**, or **More than one**. If you choose "More than one," name which layers and what each does.

| # | App responsibility | Your classification | Why? (1 sentence) |
|---|---|---|---|
| 1 | Show a "Sign in" form with email and password fields |  |  |
| 2 | Check that a password meets the app's rules before creating an account (final check) |  |  |
| 3 | Store a user's saved posts so they appear next week |  |  |
| 4 | Display "Loading..." after the user clicks "Save" |  |  |
| 5 | Reject a request where User A tries to delete User B's comment |  |  |
| 6 | Keep a list of all orders and which user each order belongs to |  |  |
| 7 | Show an error message: "That username is already taken" |  |  |
| 8 | Decide the total price of an order using pricing rules and discounts |  |  |

### Part B: Trace one request through all three layers (20 min)

Choose **one** of these actions (or use a similar action from your own learning project):

- **Option 1:** A user posts a comment on a photo
- **Option 2:** A user saves a new note titled "Ideas for Week 2"
- **Option 3:** A user marks a habit as completed today

Write a trace with these headings:

1. **Action chosen:** (one sentence)
2. **Frontend:** what the user sees/does and what request is sent
3. **Backend:** what checks/rules/processing happen
4. **Database:** what is stored, read, updated, or deleted
5. **Response back to frontend:** what the user sees if it succeeds
6. **One failure case:** what could go wrong, and which layer is most involved

**Check yourself (quick):**
- Did you name a specific piece of information that gets stored or changed?
- Did you include at least one rule/decision in the backend?
- Did you describe what the user sees at the end?
- Did you identify a realistic failure (not just "it breaks")?

### Part C: Reflection (10 min)

Write 3 to 5 sentences:
- Where did the restaurant analogy help you most?
- Where did it feel too simple for the action you traced?
- Name one responsibility you used to think was "frontend" or "backend" that you now see differently.

### Worked example (use this to check your thinking)

**Action chosen:** A user adds a task called "Buy milk" in a to-do app.

1. **Frontend:** The user types "Buy milk" into an input field and clicks **Add**. The app shows "Saving..." and sends a request to create a task with title "Buy milk" for the current user.
2. **Backend:** The backend receives the request, checks that the title is not empty, confirms the user is allowed to add tasks, and prepares a new task record.
3. **Database:** The database stores the new task (for example: id 12, user 7, title "Buy milk", completed false) so it persists after refresh.
4. **Response back to frontend:** The backend returns "success" with the saved task details. The frontend adds "Buy milk" to the visible list and clears the input.
5. **One failure case:** If the internet connection drops before the response returns, the frontend cannot confirm the save. The app should show an error like "Couldn't save task, try again" instead of pretending it was stored. The task may or may not be in the database, because only the answer got lost, so the app should check the list again before it saves a second copy.

---

## Quiz (answers at the bottom)

Answer in your own words first, then check.

1. What is the main responsibility of the frontend?
2. What is the main responsibility of the backend?
3. What is the main responsibility of the database?
4. In the restaurant analogy, what do the dining room, kitchen, and pantry represent?
5. Trace in one sentence each: what happens in the frontend, backend, and database when a user saves a new note?
6. Why is it unsafe to rely on frontend checks alone for permissions or important rules?
7. Give two ways the restaurant analogy breaks down for real software.
8. If a saved item disappears every time you refresh the page, which layer/problem area would you investigate first, and why?

<details>
<summary>Answers</summary>

1. The frontend handles what users see and interact with: displaying information, collecting input, sending requests, and showing results.
2. The backend handles behind-the-scenes logic: receiving requests, applying rules/permissions, processing work, coordinating with the database, and returning responses.
3. The database stores and retrieves information so it persists over time (the app's remembered data).
4. Dining room = frontend, kitchen = backend, pantry/storage = database.
5. Example: Frontend collects the note and sends a save request; backend validates the request and applies rules; database stores the note so it can be retrieved later. (Wording may vary if the responsibilities are correct.)
6. Because frontend code runs in the user's environment and can be changed or bypassed; the backend must enforce permissions and important rules.
7. Any two of: frontends can contain significant logic; real systems often have more than three layers/services; one action can trigger multiple requests/background work; databases do active work (structure/querying/relationships), not just passive storage; rendering and architecture can blur the simple split.
8. The database/storage layer (and the backend logic that saves to it), because persistence means data should still exist after refresh. If it vanishes, it may not have been saved correctly.

</details>

---

## Your notes template

```
Today I learned:
- 
The frontend is responsible for:
- 
The backend is responsible for:
- 
The database is responsible for:
- 
Where the restaurant analogy breaks down:
- 
One request I can trace (action → frontend → backend → database → response):
- 
Something I'm still unsure about:
- 
```

**Tomorrow:** HTML, CSS, and JavaScript: structure, style, and behavior (and how to read them without memorizing everything).
