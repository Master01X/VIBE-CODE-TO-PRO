# Worked solution: Week 3 · Day 1: Git and GitHub — Your Undo Button for AI Mistakes

This practice asks you to create a disposable Git repository, make a few small commits, try a branch, and undo a change safely. The following is one good way to record and verify it; keep the repository local and use only placeholder text.

## Step 1: Create a disposable practice folder and repository

Create a temporary folder named `git-practice-demo`. Inside it, make `practice.txt` containing:

- Title: Git practice
- Note: This is a disposable example file.

Open a terminal in that folder. Run `git init`. A typical result creates a hidden `.git` folder and tells you that this folder is now a repository. Run `git status`. It should show `practice.txt` as untracked, meaning Git sees the file but has not saved it in history.

Before moving on, confirm that the folder contains no private source, API key, password, token or personal data. The only change should be the small practice file.

## Step 2: Inspect, stage, and make your first commit

Run `git add practice.txt`. Run `git status` again. The file should now appear under staged changes. Run `git diff --staged` and verify that the diff contains exactly the title and note you wrote. This review is how you confirm the staging area contains the intended change.

Create the snapshot with `git commit -m "Add practice notes"`. The commit output may show the new commit hash. Then run `git status` and `git log --oneline -n 1`. A clean status confirms there are no unstaged or staged file changes, and the log confirms the commit appears at the top of local history.

## Step 3: Make a branch, change a file, and commit again

Run `git switch -c safe-experiment`. A typical terminal response confirms that you switched to the new branch. Run `git status` or `git branch` to verify the branch name.

Add this line to `practice.txt`: `Experiment: try a small change.` Run `git status` and `git diff`. The status should show the file modified, and the diff should show only the new experiment line.

Stage the file with `git add practice.txt`, review `git diff --staged`, and commit with `git commit -m "Add experiment note"`. The new commit belongs to the `safe-experiment` branch. Your main branch history remains separate.

## Step 4: Safe undo with git revert

Run `git log --oneline -n 2` and copy the hash beside "Add experiment note." Run `git revert` with that hash. Git should open a commit-message editor only if you keep the default revert message. Save and close it if needed.

Open `practice.txt`. The experiment line should be gone, while the original title and note remain. Run `git log --oneline -n 3`. A typical result shows the new revert commit after the experiment commit. The experiment commit is still visible in history; it was undone by a new commit rather than erased.

This is safer than removing history because it gives other people and future you a clear record of what was attempted and reversed.

## Step 5: Understand remote, push, and pull safely

If this repository had a remote named `origin`, `git push` would send the local commits on the chosen branch to that hosted copy. `git pull` would bring hosted commits into the local repository.

Before pushing any real repository, confirm at least these points:

- No API keys, passwords, tokens or real credentials are present.
- No private source, personal data or customer information is included.
- The remote URL belongs to the practice repository you intend to publish.
- The status is clean and the recent commits and diffs have been reviewed.

Git commits are useful snapshots, but they are not backups. A commit on one computer does not protect your work if that computer is lost, stolen or damaged, and it cannot replace a separate backup copy.

## What a strong answer shows

- The learner uses a disposable folder and safe placeholder content.
- Status and diffs are inspected before staging and before committing.
- The branch experiment is clearly separate from the starting history.
- `git revert` removes the experiment while preserving history.
- Push and pull are explained as remote-sharing actions, not required in the exercise.
