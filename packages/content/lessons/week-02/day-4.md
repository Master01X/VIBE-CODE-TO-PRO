# Week 2 · Day 4: The Terminal (Safe, Beginner-Friendly)

**Study time:** ~1.5 hrs  |  **Reading:** ~35 min  |  **Practice:** ~45 min  |  **Quiz + notes:** ~10 min

## What you'll learn today
- What the terminal is, and why developers use it (without it being "hacker magic")
- The core ideas you must understand first: **current directory (where you are)**, **paths (where things are)**, **commands (what you ask for)**, **output (what comes back)**, and **errors (messages that tell you what went wrong)**
- Safe, beginner-friendly Windows terminal use in **PowerShell**: `cd`, `ls` (and `Get-ChildItem`), `mkdir`, and running a small harmless script
- How to read a realistic error message and recover safely

---

## 1. What the terminal is (and why it is not scary)

The **terminal** (sometimes called a command line or shell) is a place where you type instructions as text and the computer replies with text. It is not a secret mode and not more "powerful" by default than clicking with a mouse. It is simply **more direct**.

- **A menu** is a list of actions someone designed for you.
- **The terminal** is you asking for a specific action in words.

Developers use it because it is fast, repeatable, and easy to describe: "run this command" can be shared in a message or a lesson. But you are always in control: the computer only does what you ask, in the place you asked it to do it.

> **Safety note for this lesson:** You will practice only inside a clearly named folder that **you create** for this exercise. Do **not** run destructive commands, do **not** delete files, do **not** use administrator privileges, and do **not** run scripts you downloaded from the internet.

### The tool we will use: PowerShell on Windows

On Windows, a common beginner-friendly terminal is **PowerShell**. You can open it by pressing the Windows key, typing **PowerShell**, and choosing **Windows PowerShell** (or **PowerShell**). You do **not** need "Run as administrator" for anything in this lesson.

When PowerShell opens, you will see a **prompt** (a line waiting for your typing) and a blinking cursor. It often shows a path, like `PS C:\Users\YourName>`. That path is a clue about **where you are**.

---

## 2. The five ideas to understand before running commands

Before memorizing commands, learn what the words around them mean. This prevents most beginner confusion.

### 2.1 Current directory (where you are right now)

The **current directory** (also called the *working directory*) is the folder the terminal is "standing in" right now. Commands that list or create things usually act **relative to this location** unless you give a full path.

Think of it like being inside a folder in File Explorer: if you create a new folder there, it appears in that location.

### 2.2 Paths (addresses for folders and files)

A **path** is the address of a file or folder.

- An **absolute path** starts from a drive and spells out the whole location, for example: `C:\Users\YourName\Documents`.
- A **relative path** is described from your current directory, for example: `my-folder` or `.\my-folder`.

Special path shortcuts you will see:
- `.` means "this current folder."
- `..` means "the parent folder" (one level up).

Windows traditionally uses backslashes (`\`) in paths. PowerShell understands them well.

### 2.3 Commands (requests you type)

A **command** is the instruction you give. Some commands take extra information called **arguments** (for example, *which* folder to go to). In PowerShell you type the command and press **Enter** to run it.

Example idea: "change directory to Documents" is a request; `cd` is the command name and `Documents` is the place.

### 2.4 Output (what the computer tells you)

**Output** is the text the terminal prints back after a command. It might be a list of files, a confirmation, or nothing at all. "Nothing printed" is not always an error; some commands are quiet when they succeed.

### 2.5 Errors (messages that help you fix things)

An **error** is a message telling you the command did not work as expected. Good news: errors are usually **information**, not damage. They often include:
- **What** failed (a path or name)
- **Why** it failed (not found, not allowed, wrong name)
- **Where** it happened (sometimes a line number in a script)

The habit to build: **read the message slowly**, find the key words, fix one thing, and try again.

---

## 3. Core commands in PowerShell: `cd`, `ls` / `Get-ChildItem`, and `mkdir`

You will learn each command by what it does, how to say it, and what to expect.

### 3.1 `cd` — change directory (move where you are)

**Purpose:** change your current directory.

- Show or move using: `cd <path>`
- Go "up" one level: `cd ..`
- Go to your user profile folder (a common safe home base): `cd ~`

**What to expect:** the prompt usually updates to show the new location. If the folder does not exist, you will get an error (we will practice reading one in Section 5).

**Example (conceptual):**
```powershell
cd ~
cd Documents
```
This means: go to your home folder, then go into `Documents` inside it.

### 3.2 `ls` or `Get-ChildItem` — list what is here

**Purpose:** see the files and folders in the current directory.

In PowerShell, `ls` works as a convenient **alias** (a nickname) for the full command **`Get-ChildItem`**. They do the same basic job: list items.

- Short form: `ls`
- Full PowerShell name: `Get-ChildItem`

**What to expect:** a table or list of names. You might see columns like `Mode`, `LastWriteTime`, `Length`, and `Name`. Folders and files can look different depending on your view, but the **Name** column is the key thing to read first.

**Tip:** if the list is long, you can scroll up in the terminal window to read it.

### 3.3 `mkdir` — make a new directory (folder)

**Purpose:** create a new folder.

- `mkdir <folder-name>`

**What to expect:** PowerShell often prints details about the folder it created. If it already exists, you may see a different message depending on the situation; the safe response is to read the output and avoid guessing.

**Example (conceptual):**
```powershell
mkdir my-practice-folder
```

---

## 4. Running a small, harmless script (that you create yourself)

A **script** is a file containing commands that can run in order. On Windows PowerShell, script files commonly end with `.ps1`.

**Important safety rule:** in this lesson you will **create your own tiny script** with a harmless message. Do **not** download scripts and do **not** run scripts from other people or websites for this practice.

### 4.1 What "running a script" means

Running a script means telling PowerShell: "read this file and execute the instructions inside it." Because scripts can do many things, you should only run scripts you understand and trust. Today's script will only **print text**.

### 4.2 A harmless script example

You will create a file named `hello-terminal.ps1` inside your practice folder with this single line:

```powershell
Write-Output "Hello from my practice script!"
```

`Write-Output` prints text. It does not change files, install anything, or connect to the internet.

### 4.3 Running it safely

From inside the folder that contains the script, you can run it by typing a relative path, for example:

```powershell
.\hello-terminal.ps1
```

The `.\` means "from the current folder."

> **If PowerShell blocks the script:** Some computers have a safety setting that prevents running scripts. If you see a message about scripts being disabled, **do not** change system-wide security settings and **do not** use administrator mode. For this lesson, you can still complete the learning goal by running the same command directly in the terminal: type `Write-Output "Hello from my practice script!"` and press Enter. That produces the same harmless output and teaches the same idea (a command produces output).

---

## 5. Reading error output: a realistic walkthrough (and safe recovery)

Errors are normal. Let's practice reading one calmly.

### 5.1 The situation

Imagine you *think* you created your practice folder, but you try to enter it with a small typo.

You type:
```powershell
cd vibe-termnal-practice
```
(Notice: `terminal` is misspelled as `termnal`.)

### 5.2 What you might see

PowerShell may show an error similar to:

```text
cd : Cannot find path 'C:\Users\YourName\Documents\vibe-termnal-practice' because it does not exist.
At line:1 char:1
+ cd vibe-termnal-practice
+ ~~~~~~~~~~~~~~~~~~~~~~~~
    + CategoryInfo          : ObjectNotFound: (C:\Users\YourN...mnal-practice:String) [Set-Location], ItemNotFoundException
    + FullyQualifiedErrorId : PathNotFound,Microsoft.PowerShell.Commands.SetLocationCommand
```

(Your exact path and wording may vary slightly; the key parts are the same.)

### 5.3 How to read it (step by step)

1. **Find the plain-language reason:** "Cannot find path ... because it does not exist." This tells you the folder name or location is wrong.
2. **Check the path shown:** compare the spelled name in the message with the name you intended.
3. **Notice the command that failed:** it was `cd` to a folder that is not there.
4. **Ignore scary-looking IDs at first:** `CategoryInfo` and `FullyQualifiedErrorId` are technical details. Beginners can focus on the first sentence.

### 5.4 Safe recovery

Do these safe checks in order:
1. **Confirm where you are:** run `pwd` or look at the prompt to see your current directory.
2. **List what exists:** run `ls` to see the actual folder names.
3. **Fix the command:** type the correct name, for example `cd vibe-terminal-practice`, and press Enter.
4. **Verify:** run `ls` again to confirm you are in the right place (or check the prompt path).

None of these steps delete or damage anything. You are only looking, then correcting a typo.

---

## 6. Putting it together: a safe mental checklist

When you use the terminal, pause and ask:
- **Where am I?** (current directory / prompt)
- **Where do I want to act?** (path)
- **What exact command am I running?** (and did I type the name correctly?)
- **What did the output or error say?** (read before retrying)

This checklist is how the terminal becomes calm and predictable.

---

## Practice / Exercise (≈45 min)

You will create a clearly named practice folder, explore it with safe commands, run a harmless script you create, and recover from a realistic typo error.

### Part A: Create your safe practice space (10 min)

1. Open **PowerShell** (not as administrator).
2. Move to a safe location you own, such as your Documents folder:
   - Run: `cd ~`
   - Run: `cd Documents` (if you do not have a Documents folder in this location, stay in `~` and continue there)
3. Confirm where you are by checking the prompt path.
4. Create a clearly named practice folder and enter it:
   - Run: `mkdir vibe-terminal-practice`
   - Run: `cd vibe-terminal-practice`
5. List the contents: run `ls`

**Completion checks (Part A):**
- [ ] I am inside a folder named `vibe-terminal-practice` that I created.
- [ ] I can see my current location in the prompt or by using `pwd`.
- [ ] I ran `ls` and saw the (likely empty) contents of my practice folder.

### Part B: Create and run a harmless script (15 min)

1. Inside `vibe-terminal-practice`, create a file named `hello-terminal.ps1` that contains exactly this line:
   ```powershell
   Write-Output "Hello from my practice script!"
   ```
   (You can create it using a text editor like Notepad: save the file inside your `vibe-terminal-practice` folder with the name `hello-terminal.ps1`.)
2. In PowerShell, make sure you are still in `vibe-terminal-practice` (run `ls` and confirm you see `hello-terminal.ps1`).
3. Try to run the script: `.\hello-terminal.ps1`
4. If it runs, read the output. If scripts are blocked on your system, **do not change settings**; instead run `Write-Output "Hello from my practice script!"` directly in the terminal to observe the same harmless output.

**Completion checks (Part B):**
- [ ] I created `hello-terminal.ps1` myself inside `vibe-terminal-practice`.
- [ ] I saw the message `Hello from my practice script!` either from the script or by running the `Write-Output` command directly.
- [ ] I did not download any script and did not use administrator privileges.

### Part C: Practice a safe error and recovery (15 min)

1. While inside `vibe-terminal-practice`, intentionally run a `cd` command with a typo to a folder that does not exist, for example:
   - `cd vibe-termnal-practice`
2. Read the error message. Identify the phrase that explains what is wrong.
3. Recover safely:
   - Run `ls` to see what folders actually exist here.
   - Run `cd ..` to go up one level (to the folder that contains `vibe-terminal-practice`).
   - Run `ls` and find the correctly spelled `vibe-terminal-practice`.
   - Run `cd vibe-terminal-practice` to enter it correctly.
4. Run `ls` to confirm you are back in your practice folder.

**Completion checks (Part C):**
- [ ] I triggered a "path not found" style error using a typo on purpose.
- [ ] I can point to the part of the message that says the path does not exist.
- [ ] I recovered by listing contents, moving with `cd ..`, and entering the correctly named folder.
- [ ] I did not delete anything or run any destructive command.

### Part D: Reflection (5 min)

In your notes, answer briefly:
- What does "current directory" mean in your own words?
- What did the error message tell you first, and what did you do next?

### Use the Terminal Sandbox

1. Open **Terminal Sandbox** with the button at the top of this lesson, or from the Spec Pack, and work through three rounds of missions in a practice shell that only changes pretend files.
2. Before each command, check which folder you are in. After an error, read the message and look around before you try again.

---

## Quiz (answers at the bottom)

1. What is the **current directory**, and why does it matter when you run commands?
2. What is the difference between an **absolute path** and a **relative path**?
3. In PowerShell, what is the relationship between `ls` and `Get-ChildItem`?
4. What does `mkdir` do, and what did you name the practice folder you created in this lesson?
5. When you see an error like "Cannot find path ... because it does not exist," what are two safe steps to recover?

<details>
<summary>Answers</summary>

1. The current directory is the folder the terminal is "in" right now. It matters because many commands act relative to that location unless you give a different path.
2. An absolute path gives the full address from a drive (for example `C:\Users\YourName\Documents`). A relative path is described from the current directory (for example `.\vibe-terminal-practice` or `..`).
3. In PowerShell, `ls` is an alias (nickname) for `Get-ChildItem`; they both list items in a location.
4. `mkdir` creates a new directory (folder). In this lesson you created a clearly named folder called `vibe-terminal-practice` for safe practice.
5. Safe recovery steps include: read the message to understand the cause, check where you are, run `ls` to see actual names, correct the typo or path, and try again. (Any two correct safe steps earn credit.)

</details>

---

## Key terms

| Term | Meaning |
|---|---|
| **Terminal** | A text-based interface where you type commands and receive text output |
| **Shell** | The program that interprets your commands (PowerShell is a shell on Windows) |
| **PowerShell** | A Windows shell and command environment commonly used for terminal tasks |
| **Prompt** | The line where the terminal waits for your command (often shows the current path) |
| **Current directory (working directory)** | The folder the terminal is currently "in" |
| **Path** | The address of a file or folder |
| **Absolute path** | A full path from a drive root (e.g., `C:\Users\Name\Documents`) |
| **Relative path** | A path described from the current directory (e.g., `.\folder` or `..`) |
| **Command** | An instruction you type for the computer to run |
| **Argument** | Extra information passed to a command (such as which folder to open) |
| **Output** | The text a command prints back |
| **Error message** | Information explaining why a command did not work as expected |
| **Alias** | A short nickname for a command (e.g., `ls` for `Get-ChildItem` in PowerShell) |
| **Script** | A file containing commands to run; in PowerShell often a `.ps1` file |

---

## Your notes template

```
Today I learned:
- 

Key terms I want to remember:
- 

Commands I practiced (and what each one does):
- cd:
- ls / Get-ChildItem:
- mkdir:
- running a script:

One error message I read and how I recovered:
- 

Something I'm still unsure about:
- 
```

**Tomorrow:** Files and project structure: what `package.json`, `.env`, `README`, `src/` and `node_modules/` are.