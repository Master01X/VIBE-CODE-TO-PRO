# Worked solution: Week 3 — Day 7: Review, Milestone Exercise, and Multi-File Site Wrap-Up

This exercise asks you to plan a complete but local mini-site, explain its files, and record a meaningful Git history. The following is one good plan; it uses placeholder habits and does not deploy or connect to a live service.

## Part 2: Milestone exercise — plan a tiny, deploy-ready (local) multi-file site

Create or imagine a disposable folder named `week3-mini-site`. Initialize a repository only if you are building a local copy, and run `git status` before each change.

Start with `README.md`, explaining that the project shows example habits and is for learning. In `index.html`, add a heading, a list container and a button labelled `Add example habit`. In `styles.css`, give the page a readable layout. In `app.js`, wait for the button event and append one placeholder habit to the list. In `data/habits.example.json`, represent the initial items as an array of objects.

Before any commit, review `git status` and the relevant diff. A typical commit sequence might include the README, HTML, CSS, JSON data, rendering behavior, interaction, bug fix, debugging evidence, API and dependency notes, and final checklist. Commit only when that step is complete and understandable.

For one bug, use this evidence:

- Symptom: Clicking Add example habit does nothing.
- Expected: A new placeholder habit appears.
- Actual: The Console reports that a selector returned no element.
- Reproduction: Open the local page, click once, and read the Console.
- Cause: The script selects `#add-button`, while the HTML uses `id="add-habit"`.
- Fix: Change the script or HTML ID so both names match.
- Confirmation: Repeat the original click and verify that the placeholder habit appears; also confirm the page loads and the initial list remains visible.

For data, `habits.example.json` is a local array of objects. A typical item might have `id: 1`, `title: "Read"` and `done: false`. This data is structured and persistent within the example file, but it is not yet managed by a database.

For the API, label it illustrative. A future read request could use `GET /api/habits` and receive a JSON list shaped like the local file. A future write request might send `POST /api/habits` with `title: "Read"`. Neither request is sent in this exercise. No real endpoint or credential is used.

Evaluate dependencies deliberately. For this tiny static page, HTML, CSS and JavaScript provide the needed structure, appearance and behavior. A framework or utility package would add maintenance and installation risk without a clear benefit, so the decision is not to install or run any package.

Save the bug evidence and dependency decision in `README.md` or a notes file. The project is deploy-ready only in the local sense: its purpose, files, history and limitations are organized and explainable.

## Part 3: 10 meaningful commits

A genuine sequence of ten commits could be:

1. `chore: add project README with purpose and file map`
2. `feat: add base HTML page structure`
3. `feat: add stylesheet for readable layout`
4. `feat: add example habits data file`
5. `feat: render example habits from local data shape`
6. `feat: add button interaction handler`
7. `fix: correct element selector causing click error`
8. `docs: record bug symptom, fix, and confirmation`
9. `docs: describe illustrative API and dependency decision`
10. `docs: add structure explanation checklist and wrap-up notes`

This sequence is one possible result, not a requirement to manufacture empty commits. Each commit contains a complete, reviewable step. After every step, run `git status`, inspect the diff, and commit only the intended files.

For the bug-fix commit, do not combine it with unrelated style or data changes. Its diff should align the HTML ID and JavaScript selector. The documentation commit then records why the error occurred and how the same reproduction and a nearby check confirmed it.

The history should make the project easy to understand. A reviewer should be able to read each message, open that step and explain what it contributes. If the honest work produces fewer than ten genuine steps, keep the fewer steps rather than adding random whitespace or empty commits.

For a strong final check, list the files and roles in the README, confirm no real secrets or network calls exist, and describe each commit. Also confirm that no package was installed and that every API section is labelled illustrative.

## What a strong answer shows

- The plan names file roles and uses safe placeholder content.
- Git history consists of small, real, reviewable steps.
- The bug fix has symptom, expected behavior, actual behavior and confirmation evidence.
- Structured data and an illustrative API are clearly separated from live services.
- The dependency decision is based on need, and no package or network action is used.
