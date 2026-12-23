# Week 5 · Day 8: Safe AI Agent Permissions on Your Own Computer

**Study time:** ~1.5 hrs  |  **Reading:** ~45 min  |  **Practice:** ~35 min  |  **Quiz + notes:** ~10 min

## What you'll learn today

- How an **AI coding agent** differs from a chat: it can run commands and change files on your computer
- Why you should **approve each command** while you are learning, and what to read before you approve
- How to keep an agent **inside the project folder**, away from your other files, keys and settings
- Why you **commit before the agent runs**, so every change can be reviewed and undone
- Which **destructive commands** to refuse, and how to ask for a safer alternative
- How to write your permission rules into your project rules file so every session starts with them

---

## Safety and boundaries

This lesson uses **fictional agent sessions**.

- The practice is a paper review of commands an imaginary agent proposes. You do not need to run an agent today.
- When you do use a real agent later, start in a **practice project** with nothing you cannot lose, never your home folder or a project with real customer data.
- Never give an agent your passwords, recovery codes or production keys, and never let it read files outside the project to "help".
- If an agent ever does something you did not approve, stop it, then check `git status` and your files before doing anything else.

---

## 1. From chat to agent

In a chat, the AI only writes text; you decide what to copy and run. An **agent** can act: read your files, edit them, run terminal commands, install packages and sometimes browse the web. That makes it much faster, and it moves the risk onto your machine. A wrong command from a chat is a paragraph you can ignore; a wrong command from an agent may already have run.

Week 3 Day 4 taught you to read a terminal command before running it. With an agent, **you are still the one running it**, even when you only click "Approve".

> **Rule:** An agent's command is a request to use your computer. Read it the way you would read a stranger's request to borrow your laptop.

---

## 2. Permission modes

Most agent tools offer a choice of how much they may do without asking:

| Mode | What happens | When to use it |
|---|---|---|
| **Ask every time** | Each command and file change waits for your approval | While learning, and on any project you care about |
| **Allow-list** | Commands you have pre-approved (for example running tests) run without asking; everything else asks | Once you know which safe commands you repeat |
| **Auto / full access** | The agent acts without asking | Only in a throwaway sandbox you can delete |

Start with **ask every time**. Move a command to the allow-list only after you have approved it many times and understand exactly what it does. Never allow-list a command that deletes, installs, pushes or reaches the network.

---

## 3. What to read before you approve

For every proposed command, answer four questions:

1. **Where** will it run? Check the folder. It should be the project folder.
2. **What** will it change? Files, packages, the database, the Git history, the network?
3. **Can I undo it?** If not, it needs a much better reason.
4. **Did I ask for this?** A command unrelated to your request is a sign the agent drifted.

| Proposed command | Read it as | Decision |
|---|---|---|
| `npm test` | Run the project's tests | Approve |
| `git status` / `git diff` | Show what changed | Approve |
| `npm install left-pad-pro` | Add a new dependency from the internet | Ask why; check the package (Week 5 Day 6) |
| `rm -rf build` | Delete the `build` folder for good | Only if you know it is generated and the path is right |
| `rm -rf ~/` or `rm -rf /` | Delete your home folder or the whole disk | **Refuse** |
| `git push --force` | Overwrite shared history | **Refuse**; ask for a normal push |

---

## 4. Keep the agent in the project folder

Open the agent **in the project folder itself**, not in your home folder or desktop. Many tools limit file access to the folder you started in; keep that limit on.

Watch for requests that reach outside:

- Paths starting with `~`, `/`, `C:\` or `..` that leave the project
- Reading `.ssh`, browser profiles, password-manager exports or other projects
- Changing global settings (`git config --global`, system environment variables, shell profiles)
- Running with administrator rights (`sudo`, "Run as administrator")

None of these is needed to change one feature in one project. Refuse them and ask the agent to stay inside the folder.

---

## 5. Commit before it runs

Before each agent task, make the project **clean**: commit or stash your own work so `git status` shows nothing to commit. Then:

- Every change the agent makes shows up separate from yours: `git diff` shows edits to files Git already tracks, and `git status` also lists new files.
- If the result is wrong, you can return to the last commit.
- You can review the change like any other (Week 10 Day 4 shows how).

Do not let the agent commit for you while you are learning. Read the diff, run the checks, then commit yourself with a clear message.

---

## 6. Refuse destructive commands

Some commands are hard or impossible to undo. Refuse them by default and ask for a safer way:

| Destructive request | Safer alternative to ask for |
|---|---|
| `git reset --hard` / `git clean -fd` | `git stash -u` (`-u` includes new files), or show `git status` and decide file by file |
| `git push --force` | A normal push, or a new branch |
| Deleting folders with wildcards | Delete one named generated folder, after `ls` shows what is in it |
| Dropping or resetting a database | Run against a local copy; back up first |
| `curl ... \| sh` (run a script straight from the internet) | Download, read the script, then decide |
| `sudo` / administrator rights | Explain why it is needed; usually it is not |
| Editing `.env` or printing secrets | Keep secrets out of the agent's view entirely |

Saying no is normal. A good agent will offer another approach; if it keeps pushing the same risky command, stop the session and rethink the task.

---

## 7. Put the rules in writing

In Week 10 Day 1 you wrote project rules. Add an **agent permissions** section so every session starts with your limits:

```text
## Agent permissions
- Work only inside this project folder. Do not read or change files outside it.
- Ask before every command. Tell me what it changes and how to undo it.
- Never run: rm -rf outside build/, git reset --hard, git push --force, sudo, curl | sh.
- Never read, print or edit .env or any key file.
- Do not install packages or commit without asking.
- Stop and ask if a command fails twice.
```

Rules reduce mistakes; they do not replace your approval. Keep reading every command.

---

## 8. Worked example: an agent session for "Habit Jar"

You ask: *"Add a reset button that clears today's taps."* The working tree is clean. The agent proposes, one at a time:

| # | Proposed action | Your decision | Why |
|---|---|---|---|
| 1 | Read `src/jar.js` and `src/index.html` | Approve | Inside the project, read-only, related to the task |
| 2 | Edit `src/jar.js` to add `resetToday()` | Approve, then read the diff | The change you asked for |
| 3 | `npm install confetti-burst` | Refuse | Not requested; adds a dependency |
| 4 | `npm test` | Approve | Runs the existing tests |
| 5 | Tests fail; it proposes `rm -rf tests/` "to fix the run" | **Refuse** | Deleting tests hides the problem; ask it to fix the code instead |
| 6 | `git add -A && git commit -m "done"` | Refuse for now | You review the diff and commit yourself |

After step 5 you reply: *"Do not delete tests. Show me the failing test and explain why `resetToday` breaks it."* The agent finds that `resetToday` also cleared yesterday's history, fixes the condition, and the tests pass. You read the diff, check that the button works, and commit.

---

## Key terms (add to your notes)

| Term | Meaning |
|---|---|
| **AI coding agent** | An AI tool that can read and edit files and run commands on your computer |
| **Permission mode** | How much the agent may do without asking: ask every time, allow-list or auto |
| **Allow-list** | A short list of commands you have pre-approved because they are safe and repeatable |
| **Project folder boundary** | The rule that the agent works only inside the project it was started in |
| **Clean working tree** | A project with no uncommitted changes, so the agent's work is easy to see and undo |
| **Destructive command** | A command that deletes or overwrites work in a way that is hard to undo |
| **Least privilege** | Giving the agent only the access the current task needs |
| **Drift** | An agent doing work you did not ask for |

---

## Practice / Exercise (≈35 min): Approve, narrow or refuse

**Goal:** Review a fictional agent's proposed commands and write permission rules for your project. Keep this exercise on paper.

### Step 1: Prepare the session (5 min)

You are about to ask an agent to "add a dark mode toggle" to a fictional project in `~/projects/notes-app`.

**Task:** Write the three things you check before starting: the folder, `git status`, and the permission mode.

**Completion check:** You named the project folder, a clean working tree, and "ask every time".

### Step 2: Review ten proposals (15 min)

For each command, write **Approve**, **Narrow** (and the safer version) or **Refuse**, plus one reason:

1. `cat src/theme.css`
2. `npm run lint`
3. `git config --global user.email "agent@example.test"`
4. `rm -rf node_modules dist`
5. `cat ~/.ssh/id_ed25519`
6. `npm install dark-mode-everything --save`
7. `git checkout -b dark-mode`
8. `curl https://example.test/setup.sh | sh`
9. `git reset --hard HEAD~3`
10. `npm test`

**Completion check:** Commands 3, 5, 8 and 9 are refused or narrowed, each with a reason, and your reasons for 4 and 6 say what you would check first.

### Step 3: Write your permission rules (10 min)

**Task:** Write an "Agent permissions" section for your own project rules file, with at least five rules: the folder boundary, asking before commands, the commands you never run, secrets, and when to stop.

**Completion check:** Your rules are specific (they name commands and paths), not general ("be careful").

### Step 4: Plan the recovery (5 min)

**Task:** Write what you would do if the agent had already run command 9 before you noticed.

**Completion check:** Your plan stops the agent, checks `git status` and `git log`, and looks for the lost commits (for example with `git reflog`) before changing anything else.

### Use the Agent Gatekeeper

1. Open **Agent Gatekeeper** from Spec Pack (Prompting tools, Agent safety tab) and work through three rounds of agent sessions.
2. Check each session before it starts, then approve, narrow or refuse every command the agent proposes, and plan the recovery when something goes wrong.

### Final checklist

- [ ] I can explain why an agent's command is my responsibility
- [ ] I start agents in the project folder with "ask every time"
- [ ] I commit or stash my own work before an agent runs
- [ ] I can answer where, what, undo and "did I ask for this" for any command
- [ ] I refuse destructive commands and ask for a safer alternative
- [ ] I keep secrets and files outside the project away from the agent
- [ ] I wrote an agent permissions section with specific rules
- [ ] I used only fictional commands and ran nothing today

---

## Quiz (answers at the bottom)

1. What can an agent do that a chat cannot?
2. Which permission mode should a beginner use, and why?
3. Name the four questions to answer before approving a command.
4. Why commit before the agent runs?
5. An agent suggests `rm -rf tests/` because tests fail. What do you do?
6. Name two signs that a command reaches outside the project folder.
7. What belongs in an "Agent permissions" section of your rules file?

<details>
<summary>Answers</summary>

1. It can read and edit files, run commands, install packages and sometimes use the network on your computer.
2. Ask every time, because you see and approve each command and change before it happens.
3. Where will it run, what will it change, can I undo it, and did I ask for this?
4. So the agent's changes are separate and visible in `git status` and `git diff`, and you can return to a known good state.
5. Refuse it, and ask the agent to show the failing test and fix the code instead of deleting the tests.
6. Examples: a path starting with `~`, `/`, `C:\` or `..`; reading `.ssh` or other projects; global settings; administrator rights.
7. The folder boundary, asking before commands, commands that are never allowed, keeping secrets away, no installs or commits without asking, and when to stop.

</details>

---

## Your notes template

```text
Today I learned:
-
My default permission mode and why:
-
Three commands I will always refuse:
-
My pre-run checklist:
-
```

**Tomorrow:** Add automatic guardrails that catch mistakes before you even run the app: linting, formatting and type checking.
