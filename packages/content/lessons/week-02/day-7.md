# Week 2 · Day 7: Review, Quiz and Tracing a Web Project

**Study time:** ~1.5 hrs  |  **Review:** ~25 min  |  **Quiz:** ~25 min  |  **Tracing exercise:** ~35 min  |  **Self-check:** ~10 min

---

## Part 1: The week in one page

**Day 1: How the internet works.** A browser sends an **HTTP request** to a server; DNS turns a domain name into an IP address; the server replies with an **HTTP response** (status codes like `200 OK`, `404 Not Found`, `500 Internal Server Error`). URLs have parts (scheme, host, path, query, fragment). HTTPS encrypts the exchange.

**Day 2: Frontend, backend, and database.** The **frontend** (browser/UI) is what users see and interact with; the **backend** (server) applies rules and coordinates work; the **database** stores data so it persists. Trace actions across all three layers, and know where the restaurant analogy helps and where it breaks down.

**Day 3: HTML, CSS, and JavaScript.** **HTML** gives structure/content, **CSS** gives style/appearance, **JavaScript** gives behavior/interaction. Events trigger behavior; removing one part shows its responsibility. Trace by asking: structure, style, or behavior?

**Day 4: The terminal (safe and beginner-friendly).** The terminal is a direct text interface. Know **current directory**, **paths** (absolute/relative), **commands/arguments**, **output**, and **errors**. Practice `cd`, `ls`/`Get-ChildItem`, `mkdir`, run a harmless script, and read/recover from errors calmly.

**Day 5: Files and project structure.** Projects live in a folder with a readable tree. Know `README.md` (docs), `package.json` (manifest/config), `.env` (private config), `src/` (source), `node_modules/` (generated dependencies). Keep secrets out of chats/commits — use placeholders. Don't edit generated folders directly.

**Day 6: Reading code: tracing what a file does.** Use a repeatable method: identify purpose → read top-to-bottom → track **inputs, state, outputs** → follow function calls/events → verify with *"What would change if this line were removed?"* Mark uncertainty and verify; don't blindly trust AI explanations.

### The five ideas to never forget
1. **Trace the journey.** From URL/request to response, and from click to all three layers.
2. **Separate responsibilities.** Know what belongs in frontend/backend/database and in HTML/CSS/JavaScript.
3. **Know your location.** In the terminal and in a project tree, *where you are* determines what happens.
4. **Protect what matters.** Treat `.env`/secrets as private; verify unfamiliar packages and AI output.
5. **Read before you accept.** Trace code, ask "what would change if removed?", and only accept what you can explain.

---

## Part 2: Full-week quiz (≈25 min)

Answer in writing first, then check below.

### Knowledge
1. You type `https://example.org/habits/today` and press Enter. Name the scheme, host, and path, and trace the request from DNS through to rendering in one or two sentences.
2. What is the difference between a request and a response? Who sends which?
3. What do status codes `200`, `404`, and `500` mean, and whose problem is each (roughly)?
4. For each layer, give its main responsibility: frontend, backend, database.
5. If a saved to-do disappears after refreshing the page, which layer would you investigate first and why?
6. For each language, say its job: HTML, CSS, JavaScript.
7. In JavaScript, what's the difference between defining a function and calling/listening for it (e.g. with an event listener)?

### Tools and files
8. What's the difference between an absolute path and a relative path in the terminal? Give a short example of each idea.
9. You see `README.md`, `package.json`, `.env`, `src/`, and `node_modules/`. Which generated directory should you not edit by hand, and which file in this list must stay private (not committed)?
10. Why is `package.json` different from `node_modules/`?

### Reading and safety
11. When tracing an unfamiliar file, what three things do you track (the buckets), and why?
12. What's the "remove this line" test, and when would it tell you a line affects behavior vs appearance?
13. Give two reasons to never paste a real API key into an AI chat, and one safe alternative.

<details>
<summary>Answer guide</summary>

1. Scheme `https`, host `example.org`, path `/habits/today`. DNS resolves the domain to an IP; the browser opens a connection and sends an HTTP `GET` request for that path; the server returns a response (headers/body) and the browser renders the HTML.
2. A **request** is sent by the client (browser) asking for a resource/action; a **response** is sent by the server back with a status code, headers, and usually a body.
3. `200 OK` = success (server found/sent it). `404 Not Found` = server is up but that path doesn't exist (usually client/address issue). `500 Internal Server Error` = server failed while handling the request (server-side issue).
4. **Frontend:** what the user sees and interacts with. **Backend:** rules/decisions/coordination and talking to the database. **Database:** persistent storage/retrieval of remembered data.
5. The **database** (and the backend logic saving to it). If it's not persisted, a refresh won't bring it back.
6. **HTML:** structure/content. **CSS:** style/appearance. **JavaScript:** behavior/interaction (responds to events).
7. **Defining** a function writes the instructions; it doesn't run until it's **called** or triggered (e.g., an `addEventListener` fires on a click).
8. **Absolute path** starts from a drive/root (e.g. `C:\Users\Name\Documents`). **Relative path** is from the current directory (e.g. `.\vibe-terminal-practice` or `..`). 
9. `node_modules/` is the generated directory you should not edit by hand, and `.env` is the file that must stay private (not committed).
10. `package.json` **declares** dependencies/scripts/metadata (source/config). `node_modules/` contains the **installed/downloaded** dependency code (generated).
11. Track **inputs** (what comes in/events/data), **state** (what's remembered/changed), and **outputs** (what's produced/shown). This builds a mental story of the file.
12. Ask "What would change if this line were removed?" If structure/content disappears → HTML/structure; if styling changes/disappears → CSS; if behavior stops on events/state updates → JavaScript/behavior.
13. Secrets in `.env` can grant access to accounts/services and chats may be stored/exposed; **never commit real secrets**. Use **placeholders** (e.g. `API_KEY=your_api_key_here`) and describe issues without revealing real values.

</details>

**Score yourself:** 12–13 solid. 9–11 review weak areas. Under 9 — revisit the matching days before moving on.

---

## Part 3: Practical end-to-end exercise — trace a small web project

**Goal:** Practice tracing from files through browser behavior and a URL/request, without introducing new tools or frameworks.

### Setup
Imagine (or sketch) this tiny project structure:

```text
habit-tracker/
├── README.md
├── .env        (placeholder only)
├── src/
│   ├── index.html
│   ├── styles.css
│   └── app.js
└── node_modules/  (ignore for tracing)
```

Look at these simplified file contents:

**`src/index.html`**
```html
<!DOCTYPE html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <title>Habit Tracker</title>
    <link rel="stylesheet" href="styles.css" />
  </head>
  <body>
    <h1>Habit Tracker</h1>
    <input id="habit-input" type="text" placeholder="Add a habit" />
    <button id="add-btn">Add</button>
    <ul id="habit-list"></ul>
    <script src="app.js"></script>
  </body>
</html>
```

**`src/styles.css`**
```css
body { font-family: Arial, sans-serif; padding: 16px; }
#habit-list { list-style: none; padding: 0; }
.habit-item { display: flex; gap: 8px; padding: 4px 0; }
.done { text-decoration: line-through; color: gray; }
```

**`src/app.js`**
```js
const input = document.getElementById("habit-input");
const addBtn = document.getElementById("add-btn");
const list = document.getElementById("habit-list");
let habits = [];

function render() {
  list.innerHTML = "";
  habits.forEach((h, i) => {
    const li = document.createElement("li");
    li.className = "habit-item" + (h.done ? " done" : "");

    const text = document.createElement("span");
    text.textContent = h.text;

    const button = document.createElement("button");
    button.dataset.i = String(i);
    button.textContent = "Done";

    li.appendChild(text);
    li.appendChild(button);
    list.appendChild(li);
  });
}

addBtn.addEventListener("click", () => {
  if (input.value.trim() === "") return;
  habits.push({ text: input.value.trim(), done: false });
  input.value = "";
  render();
});

list.addEventListener("click", (e) => {
  if (e.target.tagName === "BUTTON") {
    const i = e.target.dataset.i;
    habits[i].done = !habits[i].done;
    render();
  }
});

render();
```

### Tasks (≈35 min)

**Task 1: Files and structure (10 min)**
1. Which files are **source** vs **configuration** vs **generated** in this tree?
2. If you wanted to change the page title text shown to users, which file would you edit and why?
3. Why should you not put a real API key in this project structure as shown? What would you do instead?

**Task 2: Trace from URL/request to browser (10 min)**
Imagine opening `http://localhost:3000/src/index.html` in a browser (local development). Trace step by step:
1. What parts of a URL are present? (scheme/host/port/path as applicable)
2. What does the browser request, and what files does it load as a result of reading `index.html`?
3. In what order does the browser process HTML, CSS, and JavaScript, and what does each do for this page?

**Task 3: Trace a user action end-to-end (15 min)**
Trace clicking **Add** with input `"Read"`, then clicking **Done** on that habit:
1. **Frontend/HTML/CSS/JS:** What elements are involved? What event fires first?
2. **State:** What changes in `habits` array? When does it change?
3. **Output/render:** What changes on screen? Which function causes the DOM update?
4. **Layers:** Which parts are frontend-only here (no backend/database shown)? If we wanted these habits to persist after refresh, which layer(s) would need to change and why?

**Check yourself:**
- [ ] You can say which file loads which
- [ ] You traced events → state change → re-render
- [ ] You distinguished what’s in the browser vs what would need a server/database to persist

---

## Part 4: Self-check / Milestone checklist

### Can I do these?
| Skill | Yes / Not yet |
|---|---|
| Trace a URL from DNS through request/response and rendering | |
| Explain frontend/backend/database and trace a user action across them | |
| Tell HTML/CSS/JavaScript apart and say what each does | |
| Use `cd`/`ls`/`mkdir`, read a simple error, and recover safely | |
| Read a project tree and say what belongs where (including private vs generated) | |
| Read an unfamiliar file: identify purpose, track inputs/state/outputs, follow events/calls, use "remove this line" test | |

### Week 2 Milestone Checklist
- [ ] I can explain how the internet delivers a web page (URL, DNS, HTTP, status codes)
- [ ] I can trace actions across frontend/backend/database
- [ ] I can identify HTML/CSS/JS responsibilities in a snippet
- [ ] I’ve practiced safe terminal navigation and error recovery
- [ ] I can map files to roles in a project structure and spot secrets
- [ ] I can trace a small file’s behavior and explain it in my own words
- [ ] I completed the tracing exercise and can explain the full flow

If anything is "Not yet", reopen the matching day and practice it before moving to Week 3.

---

## Notes template

```text
Week 2 Review Notes

Key takeaways:
- 
- 
- 

Tricky parts / what I need to revisit:
- 
- 

One thing I can trace end-to-end now (URL or click flow):
- 
- 

Questions to ask next:
- 
- 

One habit I'll keep:
- 
```
