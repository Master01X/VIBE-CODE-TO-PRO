# Week 2 · Day 7: Tracing a Web Project

**Study time:** ~50 min  |  **Reading:** ~10 min  |  **Tracing exercise:** ~35 min  |  **Notes:** ~5 min

## What you'll learn today
- How to sort a project's files into source, configuration and generated
- How to trace a page load from the address bar to the finished page
- How to trace one click from the event, through the state, to the screen

---

## 1. The project you will trace

**Goal:** Practice tracing from files through browser behavior and a URL/request, without introducing new tools or frameworks.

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

---

## Practice: trace the project (≈35 min)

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
- [ ] I completed the tracing exercise and can explain the full flow

---

## Notes template

```text
Tracing Notes

One thing I can trace end-to-end now (URL or click flow):
-

Tricky parts / what I need to trace again:
-

Questions to ask next:
-
```
