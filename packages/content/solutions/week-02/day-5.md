# Worked solution: Week 2 · Day 5: Files and Project Structure

This practice asked you to read a small project tree, sort its files by role, and write a safe `.env` example. This is one good way to do it, and your own answer can differ.

## Part A: Read a project tree

The tree shown is `study-buddy/`, and that is the root project folder: everything else sits inside it.

The folders are `src/`, `src/utils/` inside it, `node_modules/`, and inside that the package folder `dayjs/` along with the other packages the tree leaves out. The files are `README.md`, `package.json` and `.env` at the root, plus `index.js` and `quiz.js` inside `src/`, and `format.js` inside `src/utils/`.

The path to `format.js` from the root is `src/utils/format.js`, or in full `study-buddy/src/utils/format.js`.

The nesting says that `format.js` lives inside a folder called `utils`, and `utils` lives inside `src`. Read from the outside in, each step narrows the location: the project, then the source folder, then the helpers folder, then the file. Read from the file outward, it tells you that this code is a helper rather than a main entry point. That matters when you are deciding where a change belongs: a date-formatting change is likely to belong beside `format.js`, not in the root.

## Part B: Classify files and explain likely locations

The classifications are:

- `README.md` is source and documentation. You write it and keep it with the project.
- `package.json` is source and configuration. It is small, readable and meant to be tracked.
- `.env` is configuration, and it is private.
- `src/` is source. This is where the code you write lives.
- `node_modules/` is generated and contains dependencies. You do not edit it by hand.

For each change request:

- **a) Update the project description and setup steps:** `README.md`, because that is the file new people read first and where setup instructions belong.
- **b) Change how quiz questions are scored:** `src/quiz.js`, because scoring is project logic and that file is named for the quiz feature.
- **c) Add a local placeholder `API_BASE_URL=https://api.example.com`:** `.env`, because environment values live there, and this example holds no real secret.
- **d) Add a helper that formats dates in a new way:** `src/utils/format.js`, because it already holds formatting helpers, so the new function belongs beside them.
- **e) The project needs a new dependency listed for future use:** `package.json`, because it declares what the project needs. The downloaded code would appear later in `node_modules/`, which you would not edit.

## Part C: Privacy and safety check

A safe example entry uses placeholders only, for example `API_KEY=your_api_key_here` and `API_BASE_URL=https://api.example.com`. Both values are obviously fake, so nothing is lost if the line is seen by someone else.

`.env` values are private because they often hold keys, tokens or database addresses that grant access to real accounts and services. Pasting them into a chat or committing them to Git can expose those secrets to anyone who can read the chat history or the repository, and the safe habit is to share placeholders and describe the problem without the value.

The reply to a friend could be: "I won't paste the real file, because it has a live key in it. I can show you the names of the settings and a fake version with placeholder values, which is enough to debug the shape of the problem." If a real key ever does get exposed, replace it with a new one rather than hoping nobody noticed.

## What a strong answer shows

- You name the root folder and separate folders from files by their role, not only by whether they have an extension.
- You read the path from the root and explain the nesting as a location, not just as indentation.
- Each classification uses the lesson's categories and each change is matched to a file with a reason.
- You choose `.env` for the placeholder and `package.json` for the declaration, and you do not edit `node_modules/`.
- Your privacy answer refuses to share real values and offers placeholders or the structure instead.
