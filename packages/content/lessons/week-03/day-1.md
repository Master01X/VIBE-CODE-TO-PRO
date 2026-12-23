# Week 3 · Day 1: Git and GitHub — Your Undo Button for AI Mistakes

**Study time:** ~1.5 hrs  |  **Reading:** ~45 min  |  **Practice:** ~35 min  |  **Quiz + notes:** ~10 min

## What you'll learn today
- Why version control matters when an AI can change many files quickly
- What **Git** tracks on your computer and what **GitHub** does as a place to host and share repositories
- The meaning of **repository**, **working tree**, **staging area**, **commit**, **branch**, **diff**, **remote**, **push**, **pull**, and **revert** before relying on them
- How to inspect `git status` and `git diff` before you commit
- How to make a small commit, create a branch, and use `git revert` as a safe undo
- Why Git commits are helpful history, but **not** a substitute for backups
- What to review before pushing so you never publish private source, secrets, or real credentials

---

## 1. Why this matters: Git is your undo button

In Week 1 you saw that AI tools can produce confident output, make hidden assumptions, and (as coding agents) change many files fast. When that happens, you need a way to see what changed and safely go back.

**Git** is a **version control system**: software that tracks changes to files over time on your computer. It gives you a history you can inspect, compare, and undo in a controlled way. When you work with an AI, Git is the safety net that lets you experiment without fear.

A useful mindset: **save a snapshot before a risky change, make one small change, review it, then snapshot again.** That is "small steps, always working" applied to your whole project.

> **Important:** Git commits are **not** a substitute for backups. A commit protects you from many mistakes inside this project, but it does not protect you if your whole computer is lost, stolen, damaged, or if the only copy of the repository disappears. Keep real backups of important work.

---

## 2. The key terms (learn these before the commands)

Each term is defined here before we rely on it later.

| Term | Meaning |
|---|---|
| **Repository** (repo) | A project folder whose history Git is tracking. It includes your files plus Git's history data (stored in a hidden `.git` folder). |
| **Working tree** | The files and folders you can see and edit right now in the project folder. |
| **Staging area** (index) | A preparation area where you choose exactly which changes will go into the next commit. It lets you review and group changes on purpose. |
| **Commit** | A saved snapshot in the repository's history with a message describing what changed and why. |
| **Branch** | A movable label that points to a line of commits. Branches let you work on a change separately without disturbing your main line of work. |
| **Diff** | A comparison that shows what is different between two states (for example, working tree vs staging area, or one commit vs another). |
| **Remote** | A copy of a repository stored somewhere else, usually on a hosting service. Your computer can send commits to it or get commits from it. |
| **Push** | Sending commits from your local repository to a remote repository. |
| **Pull** | Getting commits from a remote repository and bringing them into your local repository/branch. |
| **Revert** | Creating a **new** commit that undoes the changes introduced by an earlier commit. It keeps history intact instead of erasing it. |
| **GitHub** | A website/service that can **host** repositories and help you **share** them with others. GitHub is not Git; Git is the tool, GitHub is one place to store/share Git repositories. |

You may also hear **`HEAD`**: Git's name for "where you are now" (usually the latest commit on your current branch). You do not need to master it today, but knowing the word helps when you read messages.

---

## 3. Git vs GitHub: local history vs hosted sharing

**Git runs locally.** You can create a repository, make commits, create branches, view diffs, and revert mistakes entirely on your own machine with no internet account.

**GitHub hosts repositories remotely.** People use it to keep an online copy, collaborate, review changes, and share code. Pushing to GitHub means "copy these commits to that hosted remote."

Why the distinction matters:
- You can use Git safely in a private practice folder without publishing anything.
- Publishing is a separate step (`push`) to a remote you choose.
- Before you push, you are responsible for checking that the history and files are safe to share.

**Never publish private source, secrets, or real credentials.** That includes API keys, passwords, tokens, personal data, customer data, and private company code. In this course, use only safe placeholder examples (for example, `nvapi-TEST-000`) and disposable practice files.

---

## 4. The basic workflow: working tree → staging area → commit

When you edit files, the change starts in the **working tree**. Git does not automatically save it to history. You choose what to include:

1. **Edit** files in the working tree.
2. **Inspect** what changed with `git status` and `git diff`.
3. **Stage** the specific changes you want with `git add` (moves them into the **staging area**).
4. **Commit** with a clear message (saves a snapshot in the repository).

This two-step review (inspect, then stage/commit) is important. If an AI edited three files but only one change is correct, you can stage only the correct file.

### Inspect before you commit

- `git status` shows where things stand: which files changed, which are staged, and which are not tracked yet.
- `git diff` shows the **unstaged** differences in the working tree (what changed but is not staged).
- `git diff --staged` shows what is staged and about to be committed.

Make it a habit: **run `git status` and `git diff` before every commit.** Read the diff as a reviewer, not a passenger.

---

## 5. Branches: try changes without disturbing your main line

A **branch** is a separate line of work. Imagine your stable history is on a branch named `main`. You can create a branch like `experiment-note`, make commits there, and if the experiment is messy, your `main` branch is still clean.

Branches are useful when:
- you want to test an AI suggestion safely
- you want to work on one idea at a time
- you want a clear place to review or undo

You can switch branches with `git switch` (or older tutorials may show `git checkout`). Today's practice uses a simple branch to show the idea.

---

## 6. Safe undo with `git revert` (and why not to panic-delete history)

Mistakes happen. A safe, beginner-friendly way to undo a specific commit is:

- `git revert <commit>` creates a **new commit** that reverses that commit's changes.

Why this is good:
- history remains visible (you can see what happened and what fixed it)
- it avoids rewriting or deleting shared history
- it is easier to reason about than "erasing the past"

Other undo commands exist (like `reset`), but some can rewrite history or discard work. For this lesson, prefer **`git revert`** as the safe undo when you want to back out a committed change.

**Remember:** reverting gives you control over code history, but it does not replace backups of your files and projects.

---

## 7. Remotes, push, and pull (sharing carefully)

A **remote** is a named reference to another repository location. A common remote name is `origin`.

- `git push` sends your local commits to the remote.
- `git pull` brings commits from the remote into your local branch.

You might push to GitHub to share a learning repo or keep an online copy. Before you do:

1. Run `git status` to confirm your working tree is clean.
2. Review recent commits and diffs (`git log --oneline -n 5`, `git show`) so you know exactly what will be shared.
3. Check for secrets and private data (API keys, passwords, tokens, `.env` files, personal info, private source you must not publish).
4. Confirm the remote URL is the correct destination (your own practice repo, not someone else's).
5. Prefer a **disposable practice repository** for learning. Do not push real credentials or private projects "just to test."

If anything sensitive was ever committed, do **not** push it. Remove the sensitive data properly before sharing (and treat exposed credentials as compromised). When in doubt, keep the practice local.

---

## 8. Worked example: a tiny, safe history

Imagine a disposable folder with one file, `notes.txt`, containing:

```text
Project: Habit tracker idea
Status: planning
```

You run `git status` and see `notes.txt` is untracked. You run `git add notes.txt` and `git status` again to confirm it is staged. Then you commit:

```text
git commit -m "Add project notes"
```

Later you edit `notes.txt` to add a line:

```text
AI suggestion: store habits in the cloud
```

Before committing, you inspect:

- `git status` shows `notes.txt` modified
- `git diff` shows the exact added line

You decide you do **not** want that idea yet. You can discard the unstaged edit (or edit it back) before committing. If you had already committed it, you could use `git revert <that-commit>` to create a new commit that removes that line while preserving history.

The point: **inspect, decide, then record.** Git makes the decision visible.

---

## Key terms (add to your notes)

| Term | Meaning |
|---|---|
| **Git** | A local version control tool that tracks file history in a repository |
| **GitHub** | A service that hosts and helps share Git repositories remotely |
| **Repository** | A project folder tracked by Git, including its history |
| **Working tree** | Your current editable files in the project folder |
| **Staging area** | Where you place selected changes before committing |
| **Commit** | A saved snapshot in history with a message |
| **Branch** | A movable pointer/label for a line of commits |
| **Diff** | A view of what changed between two states |
| **Remote** | A repository copy stored elsewhere (often hosted) |
| **Push** | Send local commits to a remote |
| **Pull** | Bring remote commits into your local branch |
| **Revert** | Make a new commit that undoes an earlier commit |

---

## Practice / Exercise (≈35 min): a harmless disposable Git practice

**Goal:** create a safe local repository, make a commit, work on a branch, and undo with `git revert`. Do this in a disposable folder with safe example files only.

### Safety rules for this exercise
- Use a **new, throwaway folder** (not a real project, not private source).
- Put only safe placeholder content in files (no API keys, passwords, tokens, or personal data).
- You do **not** need to push to GitHub today. If you choose to experiment with a remote later, use a **private or disposable practice repo** you own and review everything before pushing.

### Step 1: Create a disposable practice folder and repository (8 min)
1. Create a new folder named something like `git-practice-demo` in a temporary location you can delete later.
2. Inside it, create a file `practice.txt` with this safe content:

```text
Title: Git practice
Note: This is a disposable example file.
```

3. Open a terminal in that folder and run:
   - `git init` to create a new **repository** in the folder.
   - `git status` to inspect the **working tree** (you should see `practice.txt` as untracked).

**Completion check:** `git status` shows you are in a Git repository and `practice.txt` is untracked.

### Step 2: Inspect, stage, and make your first commit (8 min)
1. Run `git add practice.txt` to move the change into the **staging area**.
2. Run `git status` again to confirm it is staged.
3. Run `git diff --staged` to review the exact **diff** that will be committed.
4. Run `git commit -m "Add practice notes"` to create a **commit**.
5. Run `git status` and `git log --oneline -n 1` to confirm a clean working tree and one commit in history.

**Completion check:** `git status` reports nothing to commit (working tree clean) and `git log --oneline` shows your "Add practice notes" commit.

### Step 3: Make a branch, change a file, and commit again (10 min)
1. Create and switch to a new **branch**: `git switch -c safe-experiment` (or `git checkout -b safe-experiment`).
2. Edit `practice.txt` to add a second line: `Experiment: try a small change.`
3. Run `git status` and `git diff` to inspect the unstaged change in the working tree.
4. Stage and review: `git add practice.txt`, then `git diff --staged`.
5. Commit: `git commit -m "Add experiment note"`.

**Completion check:** you are on `safe-experiment` (check with `git branch` or `git status`) and you have a second commit.

### Step 4: Safe undo with `git revert` (7 min)
1. Run `git log --oneline -n 2` and copy the commit hash of "Add experiment note" (the short code at the start of the line).
2. Run `git revert <that-hash>` to create a new commit that undoes that change. If an editor opens for the commit message, keep the default message and save/close it.
3. Open `practice.txt` and confirm the "Experiment" line is gone.
4. Run `git log --oneline -n 3` to see that history now includes the revert commit (history was not erased).

**Completion check:** the file content is back to the original single note, and `git log` shows a revert commit after the experiment commit.

### Step 5: (Optional, no push required) Understand remote/push/pull safely (2 min)
Answer these in your notes (do not run push commands with real data):
- If you added a **remote** pointing to GitHub, what would `git push` send?
- Name two things you must confirm are absent before pushing (examples: API keys, passwords, private source).
- Why are commits useful but not the same as a backup?

**Completion check:** you can explain push/pull and the pre-push safety review in your own words.

### Use the Git Playground

1. Open **Git Playground** with the button at the top of this lesson, or from the Spec Pack, and work through three rounds of missions in a practice repository.
2. Read the graph before and after each command, and say what moved: a commit, a branch or only your files.

### Final checklist
- [ ] I created a **disposable** repository with safe example files only
- [ ] I used `git status` and `git diff` (or `git diff --staged`) before committing
- [ ] I made at least one **commit**
- [ ] I created/switch to a **branch** and made a branch commit
- [ ] I used `git revert` to undo safely and saw history preserved
- [ ] I can explain why commits are not a substitute for backups
- [ ] I know what to review before any `git push` (no secrets/private source/real credentials)

---

## Quiz (answers at the bottom)

1. What is the difference between **Git** and **GitHub**?
2. Define **working tree**, **staging area**, and **commit** in one short phrase each.
3. Why should you run `git status` and `git diff` before committing?
4. What is a **branch**, and why is it useful when experimenting?
5. What does `git revert` do, and why is it considered a safe undo for a committed change?
6. Why are Git commits **not** a substitute for backups?
7. Before running `git push`, name two things you should check to avoid publishing something unsafe.

<details>
<summary>Answers</summary>

1. **Git** is a local version control tool that tracks history in a repository on your computer. **GitHub** is a service that hosts repositories remotely so you can store and share them.
2. **Working tree:** the files you are editing now. **Staging area:** the place you select changes for the next commit. **Commit:** a saved snapshot in the repository's history with a message.
3. `git status` shows what changed and what is staged; `git diff` shows the exact differences. Inspecting them helps you catch mistakes, unintended edits, or sensitive content before saving history.
4. A **branch** is a separate line of commits. It lets you try changes (like an AI suggestion) without disturbing your main/stable line of work.
5. `git revert <commit>` creates a **new commit** that undoes the changes from an earlier commit. It is safe because it preserves history instead of erasing or rewriting it.
6. Commits protect project history, but they do not protect against losing the whole device/repo copy, hardware failure, theft, or accidental deletion outside the repo. You still need separate backups.
7. Examples: confirm there are no secrets/real credentials (API keys, passwords, tokens), no private or sensitive data, the remote URL is correct, and you understand/reviewed the commits and diffs you are about to share.
</details>

---

## Your notes template

```
Today I learned:
-
The one idea I want to remember:
-
One thing I inspected with git status/diff:
-
What I must check before any git push:
-
Something I'm still unsure about:
-
```

**Tomorrow:** Debugging fundamentals — reading error messages and stack traces, using console logs and browser dev tools, the network tab, and reproducing a bug.