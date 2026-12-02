# Worked solution: Week 2 · Day 4: The Terminal (Safe, Beginner-Friendly)

This practice asked you to create your own practice folder, run a harmless script, and recover from a typo in a path. This is one good way to do it, and your own answer can differ.

## Part A: Create your safe practice space

Open PowerShell from the Start menu, not as administrator, so you cannot change anything outside your own folders.

First move to a place you own. Type `cd ~` and press Enter. The tilde means your user folder, for example `C:\Users\YourName`, and the prompt should now show that path. Then type `cd Documents`. If there is no Documents folder there, the command reports that it cannot find the path; that is fine, stay in your user folder and carry on.

Confirm where you are by reading the prompt, or by typing `cd` on its own, which prints the current location without moving you.

Create the folder with `mkdir vibe-terminal-practice`, then enter it with `cd vibe-terminal-practice`. The prompt should now end with that folder name. Finally type `ls` to list the contents. Because the folder is new, the list is probably empty, and an empty result here is a correct result, not an error. The folder now exists in the same place where you made it, and everything else you do in this practice happens inside it.

## Part B: Create and run a harmless script

Inside the practice folder, open Notepad and type one line: `Write-Output "Hello from my practice script!"`. When you save, choose your practice folder, set the file name to `hello-terminal.ps1`, and set the file type to all files so Notepad does not quietly add `.txt`. Back in PowerShell, run `ls` and check that the name really ends in `.ps1`. A file called `hello-terminal.ps1.txt` will not run as a script, which is a common first surprise.

Now run it with `.\hello-terminal.ps1`. The dot and backslash mean "start from the folder I am in", and the terminal prints `Hello from my practice script!`. The script only writes text. It does not touch files, install anything or use the network.

Some computers block scripts with an execution policy message. If you see one, do not change any settings and do not open an administrator window. Instead type `Write-Output "Hello from my practice script!"` directly and press Enter. You see the same message and learn the same point: a command produces output.

## Part C: Practice a safe error and recovery

While you are inside the practice folder, type the misspelled command `cd vibe-termnal-practice` and press Enter. The reply is an error beginning "Cannot find path" and ending "because it does not exist". Read the first sentence first, and ignore the long identifiers below it for now. The message is telling you it looked for a folder with that spelling and found nothing. Because you are already inside the practice folder, it was looking for a child folder with that name.

Recover in safe steps. Run `ls` to see what is actually here; the misspelled folder is not in the list. Run `cd ..` to go up one level, which takes you to your Documents or user folder. Run `ls` again and you should see the correctly spelled `vibe-terminal-practice` in the list. Enter it with `cd vibe-terminal-practice` and confirm with `ls`, which now shows your script file.

Nothing was deleted or changed. The whole recovery was looking, moving and retyping.

## Part D: Reflection

"Current directory" means the folder the terminal is standing in right now. It matters because a name like `vibe-terminal-practice` is understood relative to that spot, so the same command can succeed in one folder and fail in another.

The error told me first that the path did not exist, which pointed straight at the spelling. Next I listed what was there, went up one level, and typed the name I could now see. Reading the first sentence calmly was the part that made the fix obvious.

What I want to keep from this practice is the order of the questions: where am I, where do I want to act, what exactly did I type, and what did the reply say? Asking them in that order turns a scary block of text into a small, fixable problem. The second thing I want to keep is that looking is always safe, so `ls` is a good first move whenever I am unsure.

## What a strong answer shows

- You stayed inside a folder you created and never used administrator mode.
- You can say where you were, how you knew, and what `ls` showed at each step.
- You created the script yourself and saw the message, either from the file or from the command.
- You can quote the plain-language part of the error and explain what it meant.
- Your recovery used looking and moving only, with no deletion and no settings changes.
