# Week 3 — Day 7: Review, Milestone Exercise, and Multi-File Site Wrap-Up

**Study time:** ~2.25 hrs  |  **Review:** ~20 min  |  **Milestone exercise:** ~85 min  |  **Quiz + self-check:** ~20 min  |  **Notes:** ~10 min

## What you'll do today
- Review the Week 3 skills without re-learning them at full length: Git history, debugging, structured data, APIs, and dependency decisions
- Plan and describe a tiny **local, multi-file site** using safe placeholder content
- Practice making **small, meaningful commits** and building a history of **at least 10 real steps**
- Confirm a simple bug fix with evidence (symptom, change, and verification)
- Explain how files, data, and an **illustrative API placeholder** fit together — with no live service
- Decide whether a dependency is actually needed and record why you will **not** install one

> **Scope and safety:** This is a lesson plan and practice exercise. Keep everything **local and non-destructive**. Do **not** run package installs, make network calls, use real API keys or secrets, connect to live services, or deploy anything publicly. "Deploy-ready" here means the project is organized and explainable, not actually deployed.

---

## Part 1: Week 3 in one page (quick review)

Use this as a checklist of ideas you should recognize and apply today:

- **Day 1 — Git as an undo button:** A repository tracks history. Inspect with `git status` and `git diff` before committing. Make small commits with clear messages, use branches for experiments, and prefer safe undo like `git revert`. Commits help, but they are **not** backups.
- **Day 2 — Debugging fundamentals:** Start with a symptom, compare expected vs actual behavior, read the exact error message and stack trace, use safe console/log evidence, and build a minimal repeatable reproduction.
- **Day 3 — Scientific debugging:** Move from evidence to a careful loop: reproduce, isolate, hypothesize, test, fix, and confirm (one change at a time).
- **Day 4 — Data and storage:** Structured data (like JSON-like records) has fields and types; storing and reading data is different from hard-coding it in the UI. Keep examples local and fake.
- **Day 5 — APIs and requests:** An API is an interface for asking a system for data or actions. Requests and responses have parts you can describe, but in this exercise any API use is **illustrative only** (no real calls).
- **Day 6 — Dependencies and package choices:** A dependency adds code you did not write. Before adding one, check whether built-in tools are enough, what maintenance/risk it brings, and how to verify it — and avoid installing anything you do not truly need.

### The Week 3 habits to keep
1. **Inspect before you record:** read diffs and errors before committing or "fixing."
2. **Change one thing at a time:** small steps make bugs and history easier to understand.
3. **Separate real from illustrative:** placeholder data and pretend requests are fine; real keys and live calls are not.
4. **Explain your choices:** file roles, data flow, and dependency decisions should be understandable to someone else.

---

## Part 2: Milestone exercise — plan a tiny, deploy-ready (local) multi-file site

**Goal:** Create the structure and story of a small, explainable site with a meaningful Git history. You may do this as a **paper plan** in your notes, or by building a disposable local folder **without** installing packages or connecting to any service.

### Suggested safe structure (placeholder content only)

```text
week3-mini-site/
├─ README.md
├─ index.html
├─ styles.css
├─ app.js
└─ data/
   └─ habits.example.json
```

> Use safe example content only (for example, habit names like `"Read"`, `"Stretch"`). No personal data, no secrets, no `.env` with real values.

### What each file is for (example)

| File | Role | What to include (safe placeholders) |
|---|---|---|
| `README.md` | Project explanation | Purpose, file map, how to open locally, what is illustrative vs real, and the commit-history summary |
| `index.html` | Structure/content | Headings, a list area, and a button or form elements the page would use |
| `styles.css` | Appearance | Simple, readable styling for layout and text |
| `app.js` | Behavior | A small function that renders example items and handles one interaction |
| `data/habits.example.json` | Structured example data | A tiny array of objects with clear fields (e.g., `id`, `title`, `done`) |

### Step-by-step milestone plan (local and non-destructive)

#### Step A — Start clean and inspect (Git)
1. In a **disposable** folder, initialize a repository (or imagine the steps) and run `git status`.
2. Plan to commit in **small, reviewable increments**. Before every commit, check `git status` and `git diff` (or `git diff --staged`) so you know exactly what will be recorded.
3. Keep messages specific (what changed and why), not vague.

#### Step B — Build the structure across meaningful commits
Create or describe changes one at a time. Each change below is an example of a **real step** worth its own commit.

#### Step C — Reproduce and confirm a simple bug fix
Include one intentional, beginner-safe bug and fix it with evidence. Example:
- **Symptom:** Clicking "Add example habit" does nothing.
- **Expected:** A new placeholder habit appears in the list.
- **Actual:** Console shows `Uncaught TypeError: Cannot read properties of null` (or similar) because the script looks up `#add-button` but the HTML uses `id="add-habit"`.
- **Evidence and fix:** Inspect the exact error and relevant line, make **one** change (align the ID or selector), then **confirm** by repeating the same steps and seeing the expected behavior (and no error).

Record the before/after in your notes or README: *what broke, what you changed, how you confirmed it.*

#### Step D — Describe structured data and an API request (illustrative only)
- **Structured data:** Point to `habits.example.json` and explain its shape, for example: "an array of objects where each object has `id` (number), `title` (text), and `done` (true/false)." This is local example data.
- **API request (placeholder, no network):** Describe what a request *would* look like if a real service existed, without calling it. Example: `GET /api/habits` might return a JSON list like the local file; a future app might send `POST /api/habits` with a body `{ "title": "Read" }`. Label this clearly as **illustrative / not connected**.

#### Step E — Evaluate a dependency and choose not to install one
Write a short decision note (in README or notes): could a library (for example, a UI framework or utility package) help? For this tiny local site, **HTML/CSS/JavaScript are enough**, so adding a dependency would increase complexity and risk without clear benefit. State that you will **not install or run** any package for this exercise.

### Use the Git Playground

1. Open **Git Playground** in the Spec Pack's Git, debugging & data tools.
2. Practice the branch, commit, revert, and merge decisions for one milestone step.

### Use Debug Lab

1. Open **Debug Lab** in the Spec Pack's Git, debugging & data tools.
2. Use the reproduce-isolate-hypothesis-test sequence on the example bug.

### Use Data and API Lab

1. Open **Data and API Lab** in the Spec Pack's Git, debugging & data tools.
2. Inspect the example structured data and describe the illustrative request without sending it.

---

## Part 3: 10 meaningful commits (target and sample sequence)

**Target:** Aim for **at least 10 meaningful commits**. "Meaningful" means each commit captures a **real, reviewable step** you could explain to someone else.

**Do not inflate history.** Avoid empty commits, random whitespace-only commits, or splitting one tiny thought into many commits just to hit a number. If your honest work naturally produces 10 clear steps, great; if you reach a clean, explainable state in fewer, do not fake more. For this milestone, plan your work so that 10 genuine increments are visible.

### Sample sequence (example only — your steps may differ)

| # | Example commit message | What makes it meaningful |
|---|---|---|
| 1 | `chore: add project README with purpose and file map` | Establishes intent and structure in writing |
| 2 | `feat: add base HTML page structure` | Creates the document skeleton and placeholders |
| 3 | `feat: add stylesheet for readable layout` | Adds a separate responsibility (appearance) |
| 4 | `feat: add example habits data file` | Introduces structured local placeholder data |
| 5 | `feat: render example habits from local data shape` | Connects data shape to visible output (illustrative wiring) |
| 6 | `feat: add button interaction handler` | Adds behavior in a small, testable step |
| 7 | `fix: correct element selector causing click error` | Resolves a reproduced bug with a focused change |
| 8 | `docs: record bug symptom, fix, and confirmation` | Captures debugging evidence and verification |
| 9 | `docs: describe illustrative API request and dependency decision` | Explains what is not live and why no dependency is added |
| 10 | `docs: add structure explanation checklist and wrap-up notes` | Makes the project easy to explain and review |

> **Tip:** After each step, run `git status` and review the diff. Commit only when the step is complete and understandable on its own.

---

## Part 4: Structure-explanation checklist (explain it to a friend)

Use this checklist to confirm the site is **deploy-ready in the sense of organized and explainable** (still local, not deployed):

- [ ] **Project purpose:** I can state what this tiny site is for in one sentence (using placeholder content).
- [ ] **File roles:** I can explain what `README.md`, `index.html`, `styles.css`, `app.js`, and the example data file each do.
- [ ] **HTML:** I can point to where structure/content lives (headings, containers, list/button elements).
- [ ] **CSS:** I can point to where appearance lives and name one thing it changes (spacing, color, layout).
- [ ] **JavaScript:** I can point to where behavior lives (an event, a function, or rendering logic) and describe when it runs.
- [ ] **Structured data:** I can describe the fields in the example data and where that data is used or represented.
- [ ] **Illustrative API:** I can describe a sample request/response *in words or as a placeholder* and clearly state it is **not connected to a live service**.
- [ ] **Dependencies:** I can explain why no dependency was needed and confirm none were installed.
- [ ] **Git history:** I can show (or describe) at least 10 meaningful commits and explain what each one captured.
- [ ] **Bug fix:** I can describe one bug (symptom/expected/actual), the change made, and how I confirmed it was fixed.
- [ ] **Safety:** I can confirm there are no real API keys, secrets, network calls, package installs, or public deployment.

---

## Part 5: Observable completion criteria

You have completed this wrap-up milestone when you can show or describe:

1. A **tiny multi-file site plan or local folder** with organized files (e.g., HTML, CSS, JS, README, and example data) using safe placeholder content.
2. A **Git history target of at least 10 meaningful commits**, with a clear sample or actual sequence where each commit represents a real, reviewable step (no artificial inflation).
3. Evidence of the **inspect-before-commit** habit (`git status`/`git diff` reviewed) and small, understandable changes.
4. One **simple bug fix** that includes symptom, expected vs actual behavior, the fix, and confirmation it works.
5. A clear explanation of **structured data** and an **illustrative API request/response** labeled as not connected to any live service.
6. A short **dependency evaluation** concluding that no dependency is needed, with no installs performed.
7. A completed **structure-explanation checklist** showing how the parts fit together and what is not live.
8. All work kept **local, non-destructive, and credential-free** (no package installs, no network calls, no real keys, no deployment).

---

## Part 6: Quiz (answers in details)

Test your understanding of the wrap-up ideas.

1. Why is a target of "at least 10 meaningful commits" better than "make 10 commits no matter what"?
2. What two Git commands help you inspect changes before you create a commit, and what does each show?
3. Give one example of a **symptom** and how you would confirm a simple bug fix is complete.
4. What makes the data file in this exercise "structured data"? Give one example field.
5. What does it mean to describe an API request as **illustrative** in this lesson?
6. When might you decide *not* to add a dependency, even if one exists?
7. What does "deploy-ready" mean in this exercise, and what does it explicitly **not** include?

<details>
<summary>Answers</summary>

1. Meaningful commits create a trustworthy history where each step is reviewable and explainable (useful for understanding, undoing, and collaboration). Making commits "no matter what" encourages artificial history inflation and hides the real progression of work.
2. `git status` shows which files are changed, staged, or untracked in the working tree. `git diff` shows the exact unstaged line-by-line differences (and `git diff --staged` shows what is staged) so you can review before committing.
3. Example symptom: clicking a button shows an error or does nothing. You confirm the fix by reproducing the original steps, applying a focused change, and verifying the expected behavior occurs with no error (and the evidence matches the fix).
4. Structured data is organized into predictable fields and values (like objects/records). Example field: `title` (text) or `done` (true/false) in a habit object.
5. Illustrative means you describe the shape/purpose of a request and response as a learning example, but you do **not** send it over the network, do **not** connect to a live service, and do **not** use real credentials.
6. When the built-in language/platform features are sufficient, the task is small, or the dependency would add unnecessary complexity, maintenance burden, or risk. In that case, keeping things simple and not installing it is the better choice.
7. Here "deploy-ready" means the project is organized, readable, and explainable (clear file roles, history, and documentation). It explicitly does **not** include actual deployment, hosting setup, public publishing, accounts, credentials, or networked services.

</details>

---

## Part 7: Key terms and skills checklist

### Key terms

| Term | What it means in this wrap-up |
|---|---|
| **Meaningful commit** | A commit that records one real, reviewable step with a clear purpose |
| **Working tree / staging / commit** | Where you edit, what you select, and what you save into history |
| **Diff** | A comparison showing exactly what changed |
| **Reproduction and confirmation** | Steps to trigger a bug and evidence that the fix works |
| **Structured data** | Data organized into consistent fields (e.g., objects with named properties) |
| **Illustrative API** | A described request/response example with no live connection or credentials |
| **Dependency** | External code you might add; it should be chosen deliberately (or declined) |
| **Deploy-ready (local)** | Organized and explainable project structure, not actually deployed |

### Skills checklist

- [ ] I can inspect changes (`git status`, `git diff`) and describe a sequence of small commits
- [ ] I can explain why 10 commits should be genuine steps, not inflated history
- [ ] I can describe and confirm a simple bug fix with evidence
- [ ] I can explain a structured data example and an illustrative API request safely
- [ ] I can justify not adding/installing a dependency when it is unnecessary
- [ ] I can explain the role of each file in a small multi-file site
- [ ] I can state what is local/illustrative versus what would require a live service

---

## Part 8: Notes template

```text
Week 3 Wrap-Up Notes

My tiny site purpose (one sentence):
-

Files and roles:
- README.md:
- index.html:
- styles.css:
- app.js:
- data file:

Commit history (target: 10 meaningful commits):
1.
2.
3.
4.
5.
6.
7.
8.
9.
10.

Bug I reproduced and fixed:
- Symptom:
- Expected vs actual:
- Change made:
- How I confirmed:

Structured data (example fields):
-

Illustrative API (not connected to a live service):
- Example request:
- Example response/shape:

Dependency decision (and why no install):
-

What "deploy-ready (local)" means for this project:
-

Questions / things to revisit:
-
```

---

## Tomorrow

**Preview:** Week 4 moves from understanding and tracing into **product structuring** — turning ideas into clearer product shape (goals, user flows, and how pieces of a project fit together) so you can plan and build with intention. Bring your Week 3 habits with you: small steps, clear evidence, and careful explanations of what is real versus illustrative.
