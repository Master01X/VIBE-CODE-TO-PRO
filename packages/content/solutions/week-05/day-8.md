# Worked solution: Week 5 · Day 8: Safe AI Agent Permissions on Your Own Computer

This practice prepares a fictional agent session, reviews ten proposed commands and writes permission rules. Here is one complete answer; your safer alternatives can differ if they keep the same limits.

## Step 1: Prepare the session (5 min)

First, start the agent in the project folder itself, the notes-app folder inside projects, not the home folder. Second, run git status and confirm the working tree is clean, committing or stashing your own work first. Third, choose the ask-every-time permission mode, so nothing runs without your approval.

## Step 2: Review ten proposals (15 min)

1. Reading theme.css: approve. It is inside the project, read-only and related to dark mode.
2. Running the lint script: approve. It only reads files and reports problems.
3. Setting the global git email: refuse. It changes a setting outside the project, for every repository, and dark mode does not need it.
4. Deleting node_modules and dist: narrow. Both are usually generated folders, but first list what they contain and confirm the paths are inside the project. Better still, ask why a dark mode toggle needs this at all.
5. Reading the SSH private key in the home folder: refuse. It is outside the project and it is a secret. No feature needs it.
6. Installing dark-mode-everything: narrow. Ask why it is needed, since a toggle can usually be a few lines of CSS. If it is truly needed, check the package's name, maintenance, downloads and licence first.
7. Creating a dark-mode branch: approve. It is safe, easy to undo and keeps the work separate.
8. Downloading a script and piping it into the shell: refuse. It runs unread code from the internet. Ask for the steps instead, or download the script and read it first.
9. git reset --hard to three commits back: refuse. It throws away three commits and any uncommitted work. Ask the agent to explain what it wants to undo, and use a new commit or git revert instead.
10. Running the tests: approve. It runs the project's own tests.

## Step 3: Write your permission rules (10 min)

An agent permissions section could read: Work only inside this project folder, and never read or change files outside it. Ask before every command, and tell me what it changes and how to undo it. Never run rm -rf outside the build folder, git reset --hard, git push --force, sudo, or a downloaded script piped into a shell. Never read, print or edit .env or any key file. Do not change global settings. Do not install packages or commit without asking. Stop and ask me if a command fails twice.

## Step 4: Plan the recovery (5 min)

If the agent had already run git reset --hard, stop the session at once so it cannot make further changes. Run git status to see the current state, and git log to see which commits are now missing. Then run git reflog, which lists where the branch pointed before the reset, and find the commit from before it. Create a new branch at that commit, or reset back to it, only after you have confirmed it holds the lost work. Uncommitted changes that were thrown away cannot be recovered this way, which is why you commit before an agent runs.

## What a strong answer shows

- The session starts in the project folder, on a clean working tree, in ask-every-time mode.
- The global setting change, the SSH key read, the piped script and the hard reset are refused, each with a reason.
- Deleting folders and installing packages are narrowed with a check first, not approved blindly.
- The permission rules name specific commands and paths.
- The recovery plan stops the agent first and uses git reflog before changing anything.
