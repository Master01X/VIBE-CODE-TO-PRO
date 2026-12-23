# Week 2 · Day 6: Reading Code: Tracing What a File Does

**Study time:** ~1.5 hrs  |  **Reading:** ~40 min  |  **Practice:** ~40 min  |  **Quiz + notes:** ~10 min

## What you'll learn today
- A repeatable, beginner-friendly method for orienting yourself in an unfamiliar file
- How to identify a file's purpose before worrying about details
- How to read from top to bottom while tracking **inputs, state, and outputs**
- How to follow function calls so you can see the path the code takes
- How to verify your understanding by asking, "What would change if this line were removed?"
- How to use AI to generate a short snippet, explain every line in your own words, and mark uncertain claims for verification

---

## 1. Why reading code comes before judging it

When you open a file you did not write, it is normal to feel lost for a moment. The goal is not to memorize every symbol. The goal is to build a clear mental story: **What is this file trying to do, what information goes in, what it keeps track of, and what comes out?**

Reading code is a skill you practice. It gets easier when you follow the same steps each time instead of jumping around randomly.

> **Important mindset:** Understanding comes before acceptance. If AI writes code for you, your job is to trace it and explain it back in plain language, not to trust it because it looks confident.

### A repeatable method you can use on almost any file

1. **Identify the file's purpose.** Read the file name, headings, comments, and the overall structure. Ask: "What job is this file trying to do?"
2. **Read from top to bottom once.** Do a calm first pass. Notice the main sections before zooming into details.
3. **Track inputs, state, and outputs.** Inputs are what comes in, state is what the program remembers or changes, and outputs are what the user or system gets back.
4. **Follow function calls.** When one function calls another, trace the path: where does control go, what values move, and what comes back?
5. **Verify your explanation.** For important lines, ask: "What would change if this line were removed?" If you cannot answer, your understanding is still fuzzy.

You can use this method on HTML, CSS, JavaScript, or any other code you meet later.

---

## 2. Step 1: Identify the file's purpose

Start with clues that give you the big picture:

- **File name:** `index.html`, `styles.css`, or `counter.js` often hint at the job.
- **Top-level structure:** HTML often shows page structure, CSS shows appearance, and JavaScript shows behavior.
- **Names:** function and variable names often describe intent, such as `updateMessage` or `clickCount`.
- **Comments and text:** headings, button labels, and messages reveal what the user is supposed to see or do.

Ask simple questions:

- Is this file building a page, styling a page, or making something interactive?
- What would a user notice if this file were missing?
- Is this one small feature or a whole app?

If you can say the purpose in one plain sentence, you have a strong starting point. Example: "This file shows a button and updates a message when the button is clicked."

---

## 3. Step 2: Read from top to bottom, then track inputs, state, and outputs

After you know the purpose, read the file in order once. Do not stop at the first confusing line. A second or third line often explains the first.

As you read, keep three buckets in mind:

| Bucket | Question to ask | Examples |
|---|---|---|
| **Inputs** | What comes into this code? | A button click, text typed by a user, a number written in the code, data from another part of the file |
| **State** | What does the code remember or change over time? | A counter value, whether a message is visible, the current text shown on screen |
| **Outputs** | What does the code produce? | Text on the page, a color change, a message in the console, an updated number |

This is a powerful habit because many confusing files become clearer when you label what is entering, what is being stored, and what is leaving.

### A note on "state"

**State** is just information the program keeps track of right now. A light switch has state: on or off. A score counter has state: 0, 1, 2, and so on. When state changes, the output often changes too.

---

## 4. Step 3: Follow function calls and verify with a "remove this line" test

Code does not always run straight down the page. A **function** is a named block of instructions. Sometimes the file defines a function first and runs it later when something happens (like a click).

When you see a function call, trace it like this:

1. **Find where the function is defined.** What is its name? What steps are inside it?
2. **Find where it is called.** What event or line causes it to run?
3. **Track the data.** What values does it read or change?
4. **Track the result.** What does the user see afterward?

### The verification question

To check whether you really understand a line, ask:

> **"What would change if this line were removed?"**

This question is useful because it forces you to connect a line to a visible effect or a needed step.

- If removing a line would break the page structure, that line probably creates or organizes content.
- If removing a line would stop styling, that line probably controls appearance.
- If removing a line would stop updates after a click, that line probably connects an event or changes state/output.

You do not need to guess perfectly. The point is to make your explanation testable. If you are unsure, mark that uncertainty and verify it.

---

## 5. Worked example: a fully traced HTML, CSS, and JavaScript snippet

Below is a small, plain example: a page with a button that counts clicks. No frameworks.

### The snippet

```html
<!DOCTYPE html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>Click Counter</title>
    <style>
      body {
        font-family: Arial, sans-serif;
        padding: 24px;
      }

      .counter-box {
        border: 2px solid #333;
        padding: 16px;
        max-width: 320px;
      }

      #count-text {
        font-size: 20px;
        margin-bottom: 12px;
      }

      button {
        padding: 8px 12px;
        cursor: pointer;
      }
    </style>
  </head>
  <body>
    <div class="counter-box">
      <p id="count-text">Clicks: 0</p>
      <button id="count-button">Add one click</button>
    </div>

    <script>
      let clickCount = 0;
      const countText = document.getElementById("count-text");
      const countButton = document.getElementById("count-button");

      function updateCount() {
        clickCount = clickCount + 1;
        countText.textContent = "Clicks: " + clickCount;
      }

      countButton.addEventListener("click", updateCount);
    </script>
  </body>
</html>
```

### Pass 1: Purpose (big picture)

Before reading every detail, we can say:

- **Purpose:** This file creates a simple click counter page.
- **HTML:** builds the structure (a box, text, and a button).
- **CSS:** controls how it looks.
- **JavaScript:** remembers the number of clicks and updates the text when the button is pressed.

A one-sentence summary: *"This file shows a button and increases the click count on screen each time the button is clicked."*

### Pass 2: Inputs, state, and outputs

| Category | What it is in this snippet | Where you see it |
|---|---|---|
| **Input** | The user's click on the button | `countButton.addEventListener("click", updateCount);` |
| **State** | The current number of clicks stored in memory | `let clickCount = 0;` and `clickCount = clickCount + 1;` |
| **Output** | The updated text shown to the user | `<p id="count-text">Clicks: 0</p>` becomes `"Clicks: 1"`, `"Clicks: 2"`, etc. via `countText.textContent = ...` |

Notice that the initial `0` in the paragraph is also an output the user sees before any clicks happen.

### Pass 3: Follow the flow, line by line (worked trace)

#### HTML structure

- `<!DOCTYPE html>` tells the browser this is an HTML document.
- `<html lang="en">` starts the page and says the language is English.
- `<meta charset="UTF-8" />` helps the browser display characters correctly.
- `<meta name="viewport" ...>` helps the page fit different screen sizes.
- `<title>Click Counter</title>` sets the browser tab title.
- `<style> ... </style>` contains CSS rules for appearance.
- `<div class="counter-box">` groups the counter content in one container.
- `<p id="count-text">Clicks: 0</p>` shows the starting count text.
- `<button id="count-button">Add one click</button>` creates the clickable button.

**If removed?** Remove the button line and there is nothing for the user to click. Remove the paragraph line and the script has nowhere obvious to show updated text.

#### CSS styling

- `body { font-family ... padding ... }` sets a readable font and spacing around the page.
- `.counter-box { border ... padding ... max-width ... }` makes the counter area look like a box.
- `#count-text { font-size ... margin-bottom ... }` makes the count text larger and adds space below it.
- `button { padding ... cursor: pointer; }` makes the button easier to click and shows a pointer cursor.

**If removed?** The counter would still work, but it would look plainer. This shows an important idea: some lines affect behavior, others affect appearance.

#### JavaScript behavior

- `let clickCount = 0;` creates the **state** variable and starts it at 0.
- `const countText = document.getElementById("count-text");` finds the paragraph element so the script can change its text.
- `const countButton = document.getElementById("count-button");` finds the button element so the script can listen for clicks.
- `function updateCount() { ... }` defines the steps to run later; defining it does not run it yet.
- Inside `updateCount`, `clickCount = clickCount + 1;` increases the stored count by 1.
- `countText.textContent = "Clicks: " + clickCount;` updates the visible output on the page.
- `countButton.addEventListener("click", updateCount);` connects the input event (a click) to the function.

**Follow the call path:**

1. The page loads. `clickCount` is set to `0`. The script finds the paragraph and button.
2. The browser sees the function definition and the event listener setup.
3. Nothing changes yet because no one has clicked.
4. The user clicks "Add one click".
5. The event listener runs `updateCount`.
6. `updateCount` changes state (`clickCount` becomes `1`) and updates output (`Clicks: 1`).
7. Each new click repeats steps 4–6 with the new state.

### Verifying understanding with "remove this line"

| Line | What would change if removed? | Why that matters |
|---|---|---|
| `let clickCount = 0;` | The code would have no stored number to increase; counting would break. | It holds the state. |
| `const countButton = document.getElementById("count-button");` | The script could not attach a click listener to the button. | It connects JavaScript to the input element. |
| `clickCount = clickCount + 1;` | The displayed number would stop increasing (or stay wrong). | It updates state. |
| `countText.textContent = "Clicks: " + clickCount;` | The internal count might change, but the user would not see it update. | It produces visible output. |
| `countButton.addEventListener("click", updateCount);` | Clicking the button would do nothing because no function is triggered. | It links the event to the behavior. |

If a line's effect is unclear, that is a signal to slow down, test a hypothesis, or mark it for verification.

---

## 6. Using AI without handing over your understanding

AI can generate code quickly, which is useful for practice. But generated code is only helpful if you can explain it. A good workflow is:

1. **Ask for a small, specific snippet** (one file or one feature).
2. **Read it yourself first** using the five-step method.
3. **Explain every line in your own words.**
4. **Mark uncertain claims** (anything you are guessing or cannot verify).
5. **Verify uncertainties** by checking behavior, reading carefully, or asking a focused follow-up question.

Examples of uncertain claims you should mark:
- "I think this line saves data permanently" (does it really?)
- "I think this function runs immediately" (or does it run on click?)
- "I think this variable is required" (what would change if removed?)

Marking uncertainty is a strength, not a failure. It shows you are thinking carefully instead of memorizing or blindly accepting.

---

## Key terms

| Term | Meaning |
|---|---|
| **Purpose** | The main job a file or piece of code is trying to do |
| **Trace** | To follow code step by step to understand what happens and in what order |
| **Input** | Information or events that come into the code (such as a click, typed text, or provided data) |
| **State** | Information the program remembers or changes over time (such as a counter value) |
| **Output** | What the code produces (such as text on screen, a style change, or a returned value) |
| **Function** | A named block of instructions that can be defined once and run later |
| **Function call** | The moment code tells a function to run |
| **Event** | Something that happens in the app or browser, such as a button click or page load |
| **Event listener** | Code that waits for an event and runs a function when it happens |
| **Verification** | Checking your explanation against evidence, such as tracing behavior or asking what would change if a line were removed |

---

## Practice / Exercise (≈40 min)

**Goal:** Build the habit of tracing unfamiliar code and explaining it in your own words.

### Part A: Ask AI for a short snippet (10 min)

Ask an AI tool to generate a **short plain HTML, CSS, and JavaScript snippet** (single file is fine) with one simple interaction. Keep it small and avoid frameworks.

Use a prompt like:

> "Create a short single-file example using plain HTML, CSS, and JavaScript (no frameworks). Include one button and one visible change on the page when the button is clicked. Keep the code under 80 lines and use clear names."

Copy the generated snippet into your notes or a local file for study.

**Completion check:**
- [ ] I have a short snippet that uses only plain HTML, CSS, and JavaScript.
- [ ] The snippet has one clear interaction (for example, a click changes text, color, or a number).

### Part B: Trace and explain every line (20 min)

Using the five-step method from this lesson, write your own explanation.

1. **Purpose (1–2 sentences):** What is this file trying to do?
2. **Inputs, state, outputs:** List each one you can find.
3. **Line-by-line explanation:** Explain every line (or every small block) in your own words. You can group closely related lines (like a short CSS block), but do not skip anything.
4. **Function/event path:** If there is a function or event listener, describe when it runs and what happens step by step.
5. **Remove-this-line checks:** Pick at least **3 lines** and answer, "What would change if this line were removed?"

**Completion checks:**
- [ ] I wrote the file's purpose in my own words.
- [ ] I identified inputs, state, and outputs (or clearly noted if one is not present).
- [ ] I explained every line or small block in my own words.
- [ ] I traced at least one function call or event-driven path (if present).
- [ ] I answered "What would change if this line were removed?" for at least 3 lines.

### Part C: Mark uncertain claims and verify (10 min)

Review your explanation and look for anything you guessed.

- Put **[UNCERTAIN]** next to any claim you cannot fully support yet.
- For each uncertain claim, write one **verification step** you could take (for example: "remove the line and see what changes", "check which element this ID refers to", "ask AI to explain this specific line and compare with the code").
- If possible, verify at least one uncertainty now and update your note to **[VERIFIED]** with what you learned.

**Completion checks:**
- [ ] I marked uncertain claims clearly (or explicitly wrote "No uncertain claims" after careful review).
- [ ] Each uncertain claim has a concrete verification step.
- [ ] I verified at least one claim, or I clearly listed what I still need to check.

### Use the Code Reader

1. Open **Code Reader** with the button at the top of this lesson, or from the Spec Pack, and work through three rounds of short programs.
2. Commit to each prediction before you check it. When you are wrong, find the line where your value and the real value part ways.

---

## Quiz (answers at the bottom)

1. What is a good first step when you open an unfamiliar code file, and why?
2. What is the difference between an **input**, **state**, and an **output**?
3. Why is it useful to ask, "What would change if this line were removed?"
4. If a JavaScript function is defined in a file, does that always mean it runs immediately? Explain.
5. After asking AI to generate code, what should you do before accepting it as correct?

<details>
<summary>Answers</summary>

1. A good first step is to identify the file's purpose (using the file name, structure, and visible clues). This gives you the big picture so the details are easier to understand.
2. An **input** is what comes into the code (like a click or provided value), **state** is what the code remembers or changes over time (like a counter), and an **output** is what the code produces (like updated text on the screen).
3. It helps you test your understanding by connecting a line to a real effect. If you can explain what would change, you likely understand that line's role.
4. No. Defining a function describes what it should do, but it runs only when something calls it (for example, another line of code or an event like a button click).
5. You should trace and explain the code yourself, line by line, mark any uncertain claims, and verify them. The goal is understanding, not memorization or blind acceptance.

</details>

---

## Your notes template

```
Today I learned:
- 
- 
- 

File tracing method (my version):
1. Purpose:
2. Top-to-bottom read:
3. Inputs / State / Outputs:
4. Follow function calls:
5. Verify with "What would change if this line were removed?":

Snippet I traced today:
- Purpose:
- Inputs:
- State:
- Outputs:

Line-by-line notes (or block-by-block):
- 
- 
- 

"Remove this line" checks I tried:
- Line:
  - What would change:
- Line:
  - What would change:
- Line:
  - What would change:

Uncertain claims and verification:
- [UNCERTAIN]:
  - How I will verify:
- [VERIFIED]:
  - What I checked and learned:

One sentence I can now explain in my own words:
- 
```
