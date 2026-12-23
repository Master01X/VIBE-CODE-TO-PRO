# Week 2 · Day 5: Files and Project Structure

**Study time:** ~1.5 hrs  |  **Reading:** ~40 min  |  **Practice:** ~40 min  |  **Quiz + notes:** ~10 min

## What you'll learn today
- What a project folder is and why keeping related files together matters
- How to read a simple project tree (folders, files, and nesting)
- The role of `package.json`, `.env`, `README`, `src/`, and `node_modules/`
- Which of these are **source/configuration** and which are **generated/dependencies**
- Why `.env` values are private, how to use placeholder secrets safely, and why you must never paste real credentials into an AI chat or commit them
- How `package.json` differs from `node_modules/` without installing any packages

---

## 1. The big idea: a project folder is a home for one project

A **project folder** (also called a project directory) is one folder that holds everything that belongs to a single project: its instructions, its source code, its configuration, and sometimes its generated files.

Think of it like a labeled box for a school assignment. You keep the worksheet, your notes, and your final draft in the same box so you can find them later and share the whole thing if needed. Software projects work the same way: related files live together so tools, teammates, and you (next week) can understand what belongs to the project.

A good habit is to give each project its own folder and avoid mixing unrelated files inside it.

## 2. How to read a simple project tree

A **project tree** is a text view of the folders and files inside a project, showing what contains what. You can draw one with plain text:

```text
my-habit-app/
├── README.md
├── package.json
├── .env
├── src/
│   └── index.js
└── node_modules/
    └── (many folders)
```

How to read it:
- **Root folder:** `my-habit-app/` is the top-level project folder.
- **Indentation and lines:** items indented under a folder belong inside that folder.
- **Folders vs files:** names ending with `/` in diagrams usually mean folders (directories). Files usually have an extension like `.md`, `.json`, or `.js`.
- **Nesting:** `src/index.js` means there is a folder named `src`, and inside it there is a file named `index.js`.
- **Order:** trees may be shown in different orders; the structure (what is inside what) matters more than the visual order.

Reading a tree is like reading a map: you are learning where things live so you know where to look or where a change is likely to go.

## 3. The five items you must recognize

This lesson focuses on five common names you will see in many projects. Each has a different job.

### 3.1 `README.md` — the project's front door (source/configuration-ish documentation)

`README.md` is a text file (written in Markdown) that explains what the project is, how to use it, and other important notes. New people (including future you) often read it first.

- **Typical contents:** project name, what it does, how to run it, setup notes, links to docs.
- **Category:** **source/documentation** you write and maintain. It is part of the project's human-facing instructions.
- **When it changes:** when the project's purpose, setup steps, or usage instructions change.

### 3.2 `package.json` — the project's manifest and settings (source/configuration)

`package.json` is a JSON file that describes a JavaScript/Node project. Think of it as a **manifest**: a summary card that lists key facts and settings.

- **Typical contents:** project name and version, scripts (named commands), and a list of dependencies the project *declares* it needs.
- **Category:** **source/configuration**. You (or a tool, with your awareness) edit it intentionally, and it should be saved in version control.
- **Important idea:** `package.json` can *list* dependencies, but it is not the downloaded dependency code itself.

### 3.3 `.env` — private environment values (configuration, kept private)

`.env` is a file used to store **environment variables**: values the app reads from its environment, such as configuration for different machines or secrets like API keys.

- **Typical contents:** key-value pairs like `APP_NAME=Habit Tracker` or placeholders for secrets.
- **Category:** **configuration**. It often contains values that should not be shared publicly.
- **Privacy rule:** `.env` values are private because they may include secrets (API keys, tokens, passwords, database URLs). Sharing them can let others access your accounts or services.

**Safe placeholder examples (use these patterns, not real secrets):**
```text
API_KEY=your_api_key_here
DATABASE_URL=postgres://username:password@localhost:5432/mydb
OPENAI_API_KEY=sk-TEST-EXAMPLE-DO-NOT-USE
```

**Critical safety rules:**
- **Never paste real credentials into an AI chat.** Treat chat as a place where text can be stored or exposed; use placeholders like `API_KEY=your_api_key_here` when asking for help.
- **Never commit real credentials to Git or share them in screenshots.** If a real secret is exposed, rotate (replace) it immediately.
- If you need help debugging, describe the *shape* of the value (for example, "my API key starts with..." is still risky — better to say "I set `API_KEY` in `.env`") without revealing the actual secret.

### 3.4 `src/` — your source code (source)

`src/` is a folder that commonly holds the project's **source code**: the files you and your team write and edit to build the app.

- **Typical contents:** program files like `.js`, `.ts`, `.jsx`, components, utilities, and other code organized into subfolders.
- **Category:** **source**. This is where most feature work happens.
- **When it changes:** when you add or modify how the app behaves.

### 3.5 `node_modules/` — installed dependencies (generated/dependencies)

`node_modules/` is a folder where installed third-party packages (dependencies) are stored for a Node/JavaScript project.

- **Typical contents:** many folders and files downloaded by a package manager based on the project's dependency declarations.
- **Category:** **generated/dependencies**. It is created and managed by tools, can be very large, and is usually **not** edited by hand and **not** committed to Git.
- **Why it exists:** so your project can use code written by others without copying it into your own source files.

## 4. Source/configuration vs generated/dependencies

A key skill is knowing what you should edit and what tools produce for you.

| Item | Role | Category | Do you usually edit it by hand? | Usually committed to Git? |
|------|------|----------|----------------------------------|---------------------------|
| `README.md` | Project explanation and instructions | Source/documentation | Yes | Yes |
| `package.json` | Project manifest, scripts, declared dependencies | Source/configuration | Yes (carefully) | Yes |
| `.env` | Environment-specific/private values | Configuration (private) | Yes, locally | **No** (use placeholders in examples) |
| `src/` | Application source code | Source | Yes | Yes |
| `node_modules/` | Installed dependency code | Generated/dependencies | No | No |

**Why this matters:** if something is generated (like `node_modules/`), you usually fix it by changing the source/configuration that produced it (like `package.json` or your install process) rather than editing the generated output. In this lesson you are **not** asked to install packages; the goal is to recognize the difference.

## 5. `package.json` vs `node_modules/` (without installing anything)

These two are related but not the same:

- **`package.json` is the shopping list and settings sheet.** It declares what the project is and which dependencies it needs (among other things). It is small, readable, and meant to be tracked.
- **`node_modules/` is the pantry after shopping.** It contains the actual downloaded packages. It can contain thousands of files, is created by tools, and can be recreated from the declarations and lock information when needed.

A useful way to think about changes:
- If you want to **change a script name, project metadata, or which dependency is required**, that is a `package.json` kind of change.
- If you are **looking at third-party library code that was downloaded**, that lives in `node_modules/` (but you should not edit it directly).

You do not need to run any install commands today to understand this distinction.

## 6. Worked example: reading a project tree and predicting where changes go

Imagine you open a project and see this tree:

```text
habit-tracker/
├── README.md
├── package.json
├── .env
├── .gitignore
├── src/
│   ├── index.js
│   ├── habits.js
│   └── ui/
│       └── layout.js
└── node_modules/
    ├── chalk/
    └── (many more packages)
```

**Step 1: Identify each part**
- `README.md`: explains the project (source/documentation).
- `package.json`: lists project info and dependencies (source/configuration).
- `.env`: holds private/local values like `API_KEY=your_api_key_here` (configuration, private).
- `.gitignore`: tells Git which files/folders to skip (configuration) — note `node_modules/` and `.env` are commonly ignored.
- `src/`: your app code (source). It has files and a subfolder `ui/`.
- `node_modules/`: downloaded dependencies like `chalk/` (generated/dependencies).

**Step 2: Classify and reason**
- **Edit directly:** `README.md`, `package.json`, files inside `src/`, and your local `.env` values (using placeholders in shared examples).
- **Do not edit directly:** anything inside `node_modules/`.

**Step 3: Predict likely locations for changes**

| Requested change | Likely location | Why |
|------------------|-----------------|-----|
| Fix a typo in the setup instructions | `README.md` | That's where usage/setup instructions live |
| Add a new function to calculate streaks | `src/habits.js` (or another file in `src/`) | Feature logic belongs in source code |
| Change the app title shown on screen | `src/ui/layout.js` (or related UI file in `src/`) | UI behavior is source code |
| Store a placeholder API key for local testing | `.env` | Environment/config values go there; keep real secrets private |
| Add a new dependency the project needs | `package.json` (declaration) | The manifest lists required dependencies; `node_modules/` would be generated later by tools (not today) |
| "Fix" a bug inside a downloaded library folder | **Not** `node_modules/` directly | Generated dependency code shouldn't be hand-edited; address it via project configuration or source |

This kind of reasoning helps you navigate unfamiliar projects quickly and ask better questions when working with AI tools.

---

## Practice / Exercise (≈40 min)

Complete these tasks on paper or in a notes file. You do **not** need to install packages or run any commands.

### Part A: Read a project tree (10 min)

Study this tree:

```text
study-buddy/
├── README.md
├── package.json
├── .env
├── src/
│   ├── index.js
│   ├── quiz.js
│   └── utils/
│       └── format.js
└── node_modules/
    ├── dayjs/
    └── (other packages)
```

1. Name the **root project folder**.
2. List which items are **folders** and which are **files**.
3. Write the path to `format.js` starting from the root.
4. In one sentence, explain what the nesting of `src/utils/format.js` tells you.

**Completion checks (Part A):**
- [ ] I identified `study-buddy/` as the root project folder.
- [ ] I correctly separated folders (`src/`, `src/utils/`, `node_modules/`, `dayjs/`) from files (`README.md`, `package.json`, `.env`, `src/index.js`, `src/quiz.js`, `src/utils/format.js`).
- [ ] I wrote the path to `format.js` as `src/utils/format.js` (or `study-buddy/src/utils/format.js`).
- [ ] I explained that nesting shows `format.js` lives inside `utils/`, which lives inside `src/`.

### Part B: Classify files and explain likely locations (20 min)

Using the same tree, classify each item and predict where a change would go.

1. For each item (`README.md`, `package.json`, `.env`, `src/`, `node_modules/`), label it as **source**, **configuration**, **source/documentation**, or **generated/dependencies**.
2. For each change request below, name the **most likely file or folder** and give a **one-sentence reason**:
   - a) Update the project description and setup steps for new users.
   - b) Change how quiz questions are scored.
   - c) Add a local placeholder value `API_BASE_URL=https://api.example.com` for development.
   - d) Add a helper that formats dates in a new way.
   - e) The project needs a new dependency listed for future use.

**Completion checks (Part B):**
- [ ] I classified `README.md` as source/documentation, `package.json` as source/configuration, `.env` as configuration (private), `src/` as source, and `node_modules/` as generated/dependencies.
- [ ] I mapped (a) to `README.md`, (b) to `src/quiz.js` (or a relevant file in `src/`), (c) to `.env` with a placeholder value, (d) to `src/utils/format.js` (or a relevant file in `src/`), and (e) to `package.json` as the declaration (not `node_modules/`).
- [ ] Each answer includes a short reason tied to the file/folder's role.

### Part C: Privacy and safety check (10 min)

1. Write a safe example `.env` entry using **only placeholder values** (no real secrets).
2. Write two sentences explaining: (1) why `.env` values are private, and (2) why you must never paste real credentials into an AI chat or commit them.
3. A friend asks you to "paste your `.env` so the AI can fix it." Write the response you would give.

**Completion checks (Part C):**
- [ ] My `.env` example uses placeholders like `your_api_key_here`, `example.com`, or `TEST-EXAMPLE` values only.
- [ ] I explained that `.env` may contain secrets that grant access to accounts/services and that sharing or committing them can expose those secrets.
- [ ] My response refuses to share real credentials and offers to share placeholder names/structure instead.

### Use the Project Structure Explorer

1. Open **Project Structure Explorer** with the button at the top of this lesson, or from the Spec Pack, and work through three rounds of tickets in a simulated project.
2. For each ticket, open the file that proves your answer. If the change belongs in no file you should edit, such as downloaded code or a secret, say so.

---

## Quiz (answers at the bottom)

1. What is a project folder, and why is it useful to keep related files together?
2. In a project tree, what does it mean when `index.js` is indented under `src/`?
3. Name one item from this lesson that is **source/configuration** and one that is **generated/dependencies**.
4. What is the main difference between `package.json` and `node_modules/`?
5. Why are `.env` values private, and what should you do instead of pasting a real API key into an AI chat?
6. If you need to update the project's setup instructions, which file are you most likely to change, and why?

<details>
<summary>Answers</summary>

1. A project folder is the top-level folder that holds everything for one project. Keeping related files together makes the project easier to find, understand, share, and work on with tools.
2. It means `index.js` is inside the `src/` folder (its path is `src/index.js`).
3. Source/configuration examples: `package.json` or `README.md` (and `.env` is configuration/private). Generated/dependencies example: `node_modules/`.
4. `package.json` is the manifest/configuration file that declares project information and dependencies; `node_modules/` is the generated folder containing the installed dependency code.
5. `.env` values can include secrets that grant access to accounts or services, so they must stay private. Instead of pasting a real key, use placeholders (like `API_KEY=your_api_key_here`) and describe the issue without revealing the secret; never commit real credentials.
6. `README.md`, because it is the documentation file that typically contains setup and usage instructions.

</details>

---

## Key terms

| Term | Meaning |
|------|---------|
| **Project folder (project directory)** | The top-level folder that contains all files and folders for one project |
| **Project tree** | A text view showing how folders and files are nested inside a project |
| **Root** | The top-level folder of the project tree |
| **Path** | The location of a file or folder, written by its folder levels (e.g., `src/index.js`) |
| **`README.md`** | A Markdown file that explains the project and how to use it |
| **`package.json`** | A manifest/configuration file for a Node/JavaScript project (metadata, scripts, declared dependencies) |
| **`.env`** | A file for environment variables and configuration values, often containing private secrets |
| **Environment variable** | A named value provided to a program from its environment/configuration |
| **Placeholder secret** | A fake example value (like `your_api_key_here`) used instead of a real credential |
| **`src/`** | A folder commonly used for a project's source code |
| **`node_modules/`** | A generated folder containing installed third-party dependency packages |
| **Source** | Files you write and maintain as the project's code or documentation |
| **Configuration** | Files/settings that control how a project behaves or is set up |
| **Generated/dependencies** | Files or folders created by tools or installed from third parties, not usually edited by hand |
| **Dependency** | External code a project relies on, declared in configuration and installed into folders like `node_modules/` |

---

## Your notes template

```
Today I learned:
- 
- 
- 

Key terms I want to remember:
- 
- 

Project structure snapshot (from the worked example or my own notes):
- Root folder:
- Source/configuration items:
- Generated/dependencies items:

How I can read a project tree:
- 

Private vs shareable:
- What belongs in `.env` (with placeholders only):
- What I must never paste into an AI chat or commit:

One change-location rule I learned (example: "UI text change -> src/..."):
- 

Something I'm still unsure about:
- 
```

**Tomorrow:** Reading code: how to trace, step by step, what a file does.
