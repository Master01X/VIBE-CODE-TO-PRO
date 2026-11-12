# Week 3 · Day 2: Debugging Fundamentals — Reading Errors, Traces, and Browser DevTools

**Study time:** ~1.5 hrs  |  **Reading:** ~45 min  |  **Practice:** ~35 min  |  **Quiz + notes:** ~10 min

## What you'll learn today
- What a **bug** is and why starting with a clear **symptom** matters
- How to compare **expected behavior** and **actual behavior** before changing anything
- How to read an **error message** and use a **stack trace** to find a relevant location to inspect
- How to use **console logging** safely to gather evidence (and when to remove it)
- How to use browser **DevTools**, especially the **Console** and **Network** tabs, to investigate problems
- How to create a minimal, repeatable **reproduction** so a bug can be confirmed and later fixed
- How to share debugging information safely without exposing secrets, private URLs, tokens, or personal data

---

## 1. Start with evidence, not guesses

A **bug** is a problem where software does not behave the way it should. The visible sign of the bug is the **symptom**: what you notice going wrong (for example, a blank page, the wrong total, a button that does nothing, or an error shown on screen).

When something breaks, it is tempting to change random lines or ask an AI to "fix it." A better path is to gather useful evidence first. Evidence helps you understand what is actually happening, which makes the fix smaller, safer, and easier to verify.

A beginner-safe path from symptom to useful evidence:

1. **Describe the symptom.** What went wrong?
2. **State expected vs actual behavior.** What should have happened, and what happened instead?
3. **Capture the exact error message.** Copy the text as shown.
4. **Check the stack trace.** Identify the most relevant file and line to inspect.
5. **Add safe console logging (if needed).** Record values or steps to confirm what the code is doing.
6. **Inspect browser DevTools.** Use **Console** for runtime messages and **Network** for request/response clues.
7. **Create a minimal repeatable reproduction.** Write the smallest steps that reliably trigger the bug.

This lesson focuses on gathering and understanding evidence. **Tomorrow** you will learn the scientific debugging method (reproduce, isolate, hypothesize, test, fix, confirm). Notice that today's work prepares the first and most important part: a reliable reproduction and clear evidence.

---

## 2. Expected vs actual behavior: make the problem specific

**Expected behavior** is what the program should do in a situation. **Actual behavior** is what the program really does.

Writing both down turns a vague complaint ("it's broken") into a testable problem.

| Situation | Vague report | Expected behavior | Actual behavior |
|---|---|---|---|
| A habit counter page | "The counter is broken" | Clicking **Add one click** increases the count from 0 to 1 | Clicking **Add one click** leaves the count at 0 |
| A local demo page | "The data doesn't load" | The page shows a list of example habits after loading | The page stays blank and the Console shows an error |
| A form | "Saving fails" | Submitting the form shows "Saved" | Submitting the form shows "Something went wrong" |

A clear expected-vs-actual pair helps you and anyone helping you (including an AI assistant) focus on the same problem.

---

## 3. Reading an error message without panic

An **error message** is text produced by a program, browser, or tool that reports something went wrong. It is evidence, not a personal failure.

When you see an error message, read it in this order:

1. **Error type/name** (if shown): a label for the kind of problem.
2. **Message text**: what the program thinks went wrong.
3. **Location**: a file name, line number, or column number (if provided).
4. **Context**: what you were doing when it happened.

Example (from running a local JavaScript file with Node):

```text
ReferenceError: countText is not defined
    at updateCount (C:\Users\learner\debug-demo\counter.js:6:3)
    at Object.<anonymous> (C:\Users\learner\debug-demo\counter.js:9:1)
```

How to read it:
- **Type/name:** `ReferenceError` — the code tried to use something that is not defined.
- **Message:** `countText is not defined` — the name `countText` is unknown at that moment.
- **Location:** `counter.js:6:3` means file `counter.js`, line 6, column 3. This is the first place to inspect.
- **What to do next:** open that file and line, then check whether the variable was created, spelled correctly, and available in that scope.

> **Safety note:** Copy the exact error text when you need help, but remove or replace secrets, private URLs, tokens, and personal data before sharing it in a chat, screenshot, or issue.

### Common beginner reading mistakes
- **Reading only the last line you noticed** instead of the full message.
- **Ignoring the file and line number** that points to where the problem surfaced.
- **Assuming the first fix idea is correct** without checking whether it matches the evidence.

---

## 4. Using a stack trace to find a relevant place to inspect

A **stack trace** (also called a traceback) is a list of function calls that were active when an error happened. It shows the path the program took to reach the point of failure.

In the example above:

```text
ReferenceError: countText is not defined
    at updateCount (C:\Users\learner\debug-demo\counter.js:6:3)
    at Object.<anonymous> (C:\Users\learner\debug-demo\counter.js:9:1)
```

- `updateCount ... counter.js:6:3` tells you the error happened inside `updateCount` at line 6.
- `Object.<anonymous> ... counter.js:9:1` tells you `updateCount` was called from line 9.

A **stack trace is a clue, not always the exact cause.** The line where the program crashed is where it *noticed* the problem. The cause may be earlier (for example, a value never set, a missing element, or a wrong argument passed in). Start at the most relevant location in **your** code, then trace backward if needed.

### A practical way to use a stack trace
1. Find the **topmost frame** that refers to code you wrote (not library internals you don't control).
2. Open that file and line.
3. Ask: "What value, name, or assumption here could be wrong?"
4. If needed, look one frame lower to see what called it and with what context.

---

## 5. Safe console logging: add evidence, not noise

A **log** is a recorded message about what a program is doing. **Console logging** means writing messages to the **console** (a text area where developers can see runtime messages) using code such as `console.log(...)` in JavaScript.

Console logs are useful for answering questions like:
- Did this function run?
- What value does this variable have right now?
- Which branch of an `if` statement ran?

Example of safe, temporary logging in a local practice file:

```js
let clickCount = 0;

function updateCount() {
  console.log("updateCount ran. clickCount before:", clickCount);
  clickCount = clickCount + 1;
  console.log("clickCount after:", clickCount);
}
```

This helps you see whether the function runs and whether the state changes as expected.

### Safe logging rules
- **Log only what you need.** Prefer small, specific messages over dumping everything.
- **Never log secrets or private data.** Do not print API keys, passwords, tokens, private URLs, cookies, session IDs, personal data, or customer data.
- **Use safe example data in practice.** For example, log `userId: "demo-user"` or `status: 404`, not real account details.
- **Remove or disable temporary logs** after you learn what you needed. Leftover noisy logs make future debugging harder.
- **Do not paste sensitive logs into AI chats.** Redact first, or recreate the issue with safe placeholder data.

If you are unsure whether a value is sensitive, treat it as sensitive and do not log or share it.

---

## 6. Browser DevTools: Console and Network tabs

**DevTools** (Developer Tools) are built-in browser tools for inspecting and debugging web pages. You can usually open them with `F12`, `Ctrl+Shift+I` (Windows), or by right-clicking a page and choosing **Inspect**.

DevTools have many panels; today we focus on two:

### Console tab

The **Console** tab shows messages from the browser and from your code, including errors, warnings, and `console.log(...)` output.

Use the Console to:
- read the exact runtime error message and stack trace
- see when and how often your logs appear
- confirm whether code ran after a click or page load

**How to use it (beginner-safe):**
1. Open the local page you are testing.
2. Open DevTools and select **Console**.
3. Reproduce the problem once.
4. Read the newest error/message carefully (type, message, file/line if shown).
5. Expand the stack trace if available and note the relevant location in your code.

### Network tab

The **Network** tab shows network **requests** (messages a page sends to ask for something) and **responses** (what comes back). This is useful when a page tries to load data, a file, or an API result.

Use the Network tab to:
- see whether a request was sent
- check the request URL, method, and status code
- inspect response details when something fails to load

**How to use it safely for this lesson:**
1. Open DevTools and select **Network**.
2. Reload the local page or repeat the action that triggers the request.
3. Click the relevant request in the list.
4. Check the **status code** (for example, 200, 404, 500) and basic timing/details.
5. Practice on a **local file** or **safe example data** only.

> **Privacy and security warning:** The Network tab can display URLs, query parameters, headers, and response bodies. These may contain tokens, API keys, private URLs, or personal data in real applications. **Do not paste secrets, private URLs, tokens, or personal data into logs or AI chats.** For this course, keep browser/network practice local or on safe example data.

---

## 7. Reproducing a bug reliably

To **reproduce** a bug means to make it happen again on purpose. A **reproduction** (or repro) is the set of conditions and steps that trigger the bug.

A bug that only happens "sometimes" is hard to understand. A minimal, repeatable reproduction turns it into something you can observe, share, and later confirm as fixed.

### What makes a good reproduction

A good reproduction includes:
- **Starting point:** where you began (for example, "opened `counter.html` locally in the browser")
- **Exact steps:** numbered actions in order
- **Test data used:** safe example inputs (for example, "typed `Read` in the habit field")
- **Expected behavior:** what should happen
- **Actual behavior:** what happens instead
- **Evidence:** exact error message, stack trace location, console log observations, or Network status code

### Make it minimal

**Minimal** means removing steps and details that do not affect the bug. If the bug happens with one button click, you do not need ten unrelated clicks in the repro. A smaller reproduction is easier to read, easier to test, and less likely to include sensitive information.

### Reproduction template (use this)

```text
Bug title:
Starting point:
Steps to reproduce:
  1.
  2.
  3.
Test data (safe example data only):
Expected behavior:
Actual behavior:
Evidence:
  - Exact error message (redacted if needed):
  - Relevant stack trace location:
  - Console/Network observations:
How often it happens: (always / sometimes / once)
```

If a bug is not repeatable yet, your next job is to gather more evidence (exact steps, inputs, environment, timing) until it becomes repeatable or you can clearly describe when it appears.

---

## 8. Putting it together: a concrete debugging example

Imagine a local practice page, `counter.html`, opened from your computer (not deployed online). It shows "Clicks: 0" and an **Add one click** button.

### Symptom
You click the button, but the number stays at `0`.

### Expected vs actual
- **Expected:** clicking **Add one click** changes the text from `Clicks: 0` to `Clicks: 1`.
- **Actual:** the text remains `Clicks: 0`.

### Evidence from Console
You open DevTools → **Console**, reload the page, and click once. You see:

```text
Uncaught ReferenceError: countLabel is not defined
    at updateCount (counter.js:6:3)
    at HTMLButtonElement.<anonymous> (counter.js:9:32)
```

### Using the evidence
- **Exact error message:** `ReferenceError: countLabel is not defined` tells you the code used a name that does not exist at that point.
- **Relevant stack trace location:** `counter.js:6:3` (inside `updateCount`) is the first place to inspect.
- You open `counter.js` and notice the variable was named `countText`, but line 6 tries to use `countLabel`.

### Minimal repeatable reproduction
```text
Bug title: Counter does not increase on click
Starting point: Open local file counter.html in browser
Steps to reproduce:
  1. Load the page
  2. Click "Add one click" once
Test data (safe example data only): none
Expected behavior: Text changes from "Clicks: 0" to "Clicks: 1"
Actual behavior: Text stays "Clicks: 0"
Evidence:
  - Exact error message: Uncaught ReferenceError: countLabel is not defined
  - Relevant stack trace location: counter.js:6:3 (updateCount)
  - Console/Network observations: Console shows error on click; no network requests involved
How often it happens: always
```

This is strong debugging evidence. You have not guessed wildly; you have connected symptom, expected vs actual behavior, exact error message, stack trace location, and a repeatable repro. **Tomorrow (Day 3)**, you will build on this with the scientific debugging method: reproduce, isolate, hypothesize, test, fix, and confirm.

---

## Key terms (add to your notes)

| Term | Meaning |
|---|---|
| **Bug** | A problem where software behaves differently than it should |
| **Symptom** | The visible sign that something is wrong (what you notice) |
| **Expected behavior** | What the program should do in a situation |
| **Actual behavior** | What the program really does |
| **Error message** | Text from a program, browser, or tool reporting that something went wrong |
| **Stack trace** | A list of function calls showing the path the program took when an error happened |
| **Console** | A text area (in code and in DevTools) where runtime messages, logs, warnings, and errors appear |
| **Console logging** | Writing messages to the console (for example with `console.log`) to observe what code is doing |
| **DevTools** | Browser Developer Tools used to inspect and debug web pages |
| **Network tab** | A DevTools panel that shows network requests and responses |
| **Request** | A message asking for something (such as a file or data) |
| **Response** | What comes back from a request, including a status code and content/details |
| **Reproduce** | To make a bug happen again on purpose |
| **Reproduction (repro)** | The conditions and exact steps that reliably trigger a bug |
| **Minimal reproduction** | The smallest set of steps and data needed to trigger the bug |

---

## Practice / Exercise (≈35 min): build a safe debugging evidence report

**Goal:** Practice the beginner-safe path from symptom to useful evidence using local practice or safe example data. You will **not** install packages or run downloaded scripts.

### Safety rules for this exercise
- Use a **local file** you create yourself, or a text-only scenario based on the examples in this lesson.
- Use **safe example data only** (for example, `demo-user`, `habit: "Read"`, placeholder values).
- **Do not paste secrets, private URLs, tokens, or personal data** into console logs, screenshots, notes, or AI chats.
- If you inspect the **Network** tab, use a local page or safe example context; do not enter real credentials.

### Step 1: Describe the symptom and expected vs actual behavior (8 min)
Choose one of these options:

- **Option A (local mini-demo, recommended):** Create a folder named `debug-practice` and a file `counter.html` with a small counter example. Intentionally create one simple bug (for example, misspell an element ID in JavaScript so the Console shows an error, or forget to update the text).
- **Option B (paper/notes scenario):** Use the example from Section 8 as your case study and work through it as if you observed it.

Write down:
1. **Symptom** (one sentence)
2. **Expected behavior**
3. **Actual behavior**
4. **Starting point** (what file/page/scenario you used)

**Completion check:** you have a clear expected-vs-actual pair and a starting point.

### Step 2: Capture the exact error and stack trace location (10 min)
If using Option A:
1. Open the local HTML file in your browser.
2. Open **DevTools → Console**.
3. Reproduce the issue once (reload and/or click).
4. Copy the **exact error message** and identify the **relevant stack trace location** (file and line) if shown.

If using Option B:
1. Copy the exact error message from Section 8.
2. Identify the topmost relevant stack trace location in the example code.

Record:
- Exact error message (redacted if ever needed):
- Relevant stack trace location to inspect first:
- One-sentence explanation of what the message seems to say:

**Completion check:** you recorded the exact error text and named a file/line (or explained what location you would inspect).

### Step 3: Add or plan safe console logging (7 min)
If using Option A, add 1–2 temporary `console.log(...)` lines that answer a specific question, such as:
- "Did this function run?"
- "What is the value before/after the change?"

Example (safe):
```js
console.log("updateCount ran. clickCount:", clickCount);
```

If using Option B, write the 1–2 log lines you *would* add and what question each log answers.

Also write one thing you must **not** log (for example, a token, password, or private URL).

**Completion check:** you have 1–2 specific, safe log ideas and one "do not log" example.

### Step 4: Inspect Console and Network observations (5 min)
Write brief observations:
- **Console:** What message(s) appeared when you reproduced the issue? Did your logs run (or would they run)?
- **Network:** If your local demo made no network requests, write "No network requests involved." If you viewed Network on a local/safe example, note whether a request appeared and its status code (if any).

**Completion check:** you recorded Console observations and a Network note.

### Step 5: Write a minimal repeatable reproduction (5 min)
Fill in this template:

```text
Bug title:
Starting point:
Steps to reproduce:
  1.
  2.
  3.
Test data (safe example data only):
Expected behavior:
Actual behavior:
Evidence:
  - Exact error message (redacted if needed):
  - Relevant stack trace location:
  - Console/Network observations:
How often it happens:
```

Review your repro and remove any step that is not necessary.

### Final checklist
- [ ] I described the **symptom** and wrote **expected vs actual behavior**
- [ ] I captured the **exact error message** and identified a **relevant stack trace location**
- [ ] I used or planned **safe console logging** (no secrets, private URLs, tokens, or personal data)
- [ ] I recorded **Console** and **Network** observations using local or safe example data
- [ ] I wrote a **minimal, repeatable reproduction** with clear steps and evidence
- [ ] I did **not** install packages or run downloaded scripts

---

## Quiz (answers at the bottom)

1. What is the difference between **expected behavior** and **actual behavior**?
2. Why is it useful to copy the **exact error message** instead of summarizing it vaguely?
3. What is a **stack trace**, and why is the top line not always the true root cause?
4. Give two examples of things you should **not** put in console logs or share in AI chats while debugging.
5. When would you use the browser **Console** tab, and when would you use the **Network** tab?
6. What makes a **reproduction** "minimal" and "repeatable"?
7. You see a bug once but cannot make it happen again yet. What should you focus on next?

<details>
<summary>Answers</summary>

1. **Expected behavior** is what the program should do; **actual behavior** is what it really does. Comparing them makes the problem specific and testable.
2. The exact error message includes precise wording, error type, and often a file/line location. Vague summaries can hide the clue you need to investigate the right place.
3. A **stack trace** is the list of function calls active when an error occurred. The top/error location shows where the program noticed the problem, but the underlying cause may have happened earlier (wrong value, missing setup, or bad input passed in).
4. Examples include API keys, passwords, tokens, private URLs, cookies/session IDs, and personal or customer data. Use safe example data and redact sensitive details before sharing.
5. Use the **Console** tab for runtime errors, warnings, and `console.log` output. Use the **Network** tab to inspect requests and responses (such as URLs, status codes, and loading failures) for network-related issues.
6. **Minimal** means it includes only the steps and data needed to trigger the bug. **Repeatable** means following those steps reliably causes the same symptom/evidence again.
7. Focus on gathering evidence and tightening the reproduction: record exact steps, starting point, inputs/test data, timing, and observed messages until you can trigger it consistently or clearly describe the conditions.

</details>

---

## Your notes template

```text
Today I learned:
-
The symptom I investigated:
-
Expected vs actual behavior:
- Expected:
- Actual:
Exact error message (redacted if needed):
-
Relevant stack trace location:
-
Safe Console/Network evidence I observed:
-
Minimal reproduction steps:
  1.
  2.
  3.
What I must never put in logs or AI chats:
-
Something I'm still unsure about:
-
```

**Tomorrow:** The scientific debugging method — reproduce, isolate, hypothesize, test, fix, and confirm.
