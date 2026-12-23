# Week 3 · Day 3: The Scientific Debugging Method

**Study time:** ~1.5 hrs  |  **Reading:** ~40 min  |  **Practice:** ~40 min  |  **Quiz + notes:** ~10 min

## What you'll learn today
- Why debugging works best as a repeatable, evidence-based method instead of random guessing
- The six steps of the scientific debugging method: **reproduce**, **isolate**, **hypothesize**, **test**, **fix**, and **confirm**
- How to make a bug **reproducible** so you can compare "before" and "after"
- How to **reduce the problem to the smallest case** to remove distractions
- How to state a **testable hypothesis** and **change one thing at a time**
- How to verify the fix against the **expected result** and confirm there is **no regression**
- How to keep debugging safe, local, and beginner-friendly without touching production systems, running downloaded code, or sharing private data

---

## 1. Why a scientific method beats guessing

In Day 2 you practiced reading error messages and using browser developer tools to gather clues. Clues are useful, but clues alone do not solve a bug. Debugging becomes reliable when you treat it like a small experiment: observe what happens, change one thing on purpose, and compare the result to what you expected.

Random guessing feels fast, but it often creates new confusion. If you change three things at once and the bug disappears, you still do not know which change mattered. If the bug stays, you do not know which guess was wrong.

> **Core mindset:** Debugging is not "try stuff until it works." Debugging is **reproduce, isolate, hypothesize, test, fix, and confirm**.

This lesson builds on Day 2's error-message and DevTools fundamentals as prior knowledge. Today the focus is the **method** you can repeat on any bug.

### The six steps at a glance

| Step | What you do | What it gives you |
|---|---|---|
| **1. Reproduce** | Make the bug happen reliably with clear steps | A fair "before" test you can repeat |
| **2. Isolate** | Reduce the problem to the smallest case | Fewer distractions and a clearer cause |
| **3. Hypothesize** | State a testable guess about the cause | A specific idea you can prove or disprove |
| **4. Test** | Change one thing and compare to the expected result | Evidence about whether the hypothesis was right |
| **5. Fix** | Apply the smallest change that addresses the cause | A focused repair instead of a risky rewrite |
| **6. Confirm** | Repeat the reproduction and check for regressions | Confidence that the bug is gone and nothing nearby broke |

---

## 2. Step 1: Reproduce reliably

You cannot confidently fix what you cannot reliably see. **Reproducing** a bug means writing down the exact steps that make it happen and getting the same wrong result more than once.

### Make reproduction concrete

A good reproduction note includes:
- **Starting point:** what file, page, or state you began from
- **Steps:** the exact actions in order (1, 2, 3...)
- **Actual result:** what really happened
- **Expected result:** what should have happened
- **Reliability:** does it happen every time, or only sometimes?

Example reproduction note for a local practice file:

```text
Starting point: Open my local counter.html in the browser (file on my computer).
Steps:
1. Click "Add one" once.
2. Click "Add one" again.
Actual result: The count stays at 1 after the second click.
Expected result: The count should become 2 after the second click.
Reliability: Happens every time I follow these steps.
```

If you cannot reproduce the bug, slow down and gather more detail: the exact input, the exact starting state, and the exact expected behavior. Do not guess a fix yet.

---

## 3. Step 2: Isolate — reduce to the smallest case

Once you can reproduce the bug, **isolate** it. Isolation means removing or ignoring parts that are not needed until you have the **smallest case** that still shows the problem.

### Why the smallest case matters

- It reduces noise: fewer lines and fewer moving parts to think about.
- It makes the cause easier to see.
- It keeps your tests quick and safe.

### How to isolate safely

- Keep a copy of your original local file so you can compare later.
- Temporarily focus on one feature, one function, or one block.
- Use simple, safe inputs (for example, the numbers `1` and `2`, or the text `hello`).
- If a section is unrelated to the bug, set it aside mentally or comment on it in your notes as "not part of the smallest case."

The goal is not to delete your project. The goal is to find the **smallest version** where the bug still appears.

---

## 4. Step 3: Hypothesize — state a testable guess

A **hypothesis** is a clear, testable statement about what you think is causing the bug. It should connect a possible cause to the observed result.

### A useful hypothesis format

> "I think **[cause]** is making **[actual result]** happen, because **[clue/evidence]**. If I **[change]**, then I expect **[expected result]**."

Weak hypothesis: "Something is wrong with the counter."

Stronger hypothesis: "I think the counter never increases because `count = 1` resets the value on every click instead of adding 1. If I change it to add 1 to the current count, then the second click should show `2`."

A hypothesis is not a commitment to being right. It is a prediction you can test. If the test disproves it, that is progress — you learned what is **not** the cause.

---

## 5. Step 4: Test — change one thing at a time

Testing means running a small experiment to check your hypothesis. The most important rule: **change one thing at a time**.

### Why one change matters

| If you... | Then you learn... |
|---|---|
| Change one thing and retest | Whether that specific change affected the result |
| Change many things at once | Very little — you cannot tell which change mattered |

### How to test well

1. Write down the single change you plan to make.
2. Predict the **expected result** before you try it.
3. Make only that change in your local practice copy.
4. Run the exact same reproduction steps.
5. Record the actual result: did it match the expectation, partially match, or not match?

Treat each test as evidence. Even a failed hypothesis narrows the search.

---

## 6. Step 5: Fix — apply the smallest repair

When a test confirms the cause, apply the **smallest fix** that solves that specific problem. A small fix is easier to understand, easier to review, and less likely to create new bugs.

Ask yourself:
- Does this fix address the cause I identified, or am I changing unrelated code?
- Is there a simpler change that would solve the same problem?
- Can I explain why this fix should work?

Avoid "while I'm here" edits during a fix. Save improvements for a separate, intentional change after the bug is confirmed fixed.

---

## 7. Step 6: Confirm — repeat and check for regressions

A fix is not finished when the code "looks right." You must **confirm** it.

### Confirmation has two parts

1. **Repeat the reproduction:** Run the original steps again. The **actual result** should now match the **expected result** every time.
2. **Check for regression:** A **regression** is when something that used to work breaks because of a change. Try a few nearby cases that should still work.

If the bug still appears, return to the method: reproduce, isolate again if needed, form a new hypothesis, and test. If the bug is fixed but a nearby case breaks, your fix may be too broad or in the wrong place — treat the new problem as its own case and debug it with the same steps.

> **Definition:** You are done only when the original reproduction passes and the nearby checks you tried show no regression.

---

## 8. Worked example: debugging a tiny counter (local and safe)

This example uses a small, imaginary local file called `counter-practice.html` saved on your own computer. It is for reading and tracing only — you do not need to download anything, install packages, or run code from the internet.

```html
<!DOCTYPE html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <title>Counter Practice</title>
  </head>
  <body>
    <p id="count-text">Clicks: 0</p>
    <button id="add-button">Add one</button>

    <script>
      let count = 0;
      const countText = document.getElementById("count-text");
      const addButton = document.getElementById("add-button");

      function addOne() {
        count = 1; // intended to increase the count
        countText.textContent = "Clicks: " + count;
      }

      addButton.addEventListener("click", addOne);
    </script>
  </body>
</html>
```

### Applying the method

**1. Reproduce reliably**
- Starting point: open the local file in a browser.
- Steps: click "Add one", then click "Add one" again.
- Actual result: the text shows `Clicks: 1` after the first click and still shows `Clicks: 1` after the second.
- Expected result: first click shows `Clicks: 1`, second click shows `Clicks: 2`.
- Reliability: happens every time.

**2. Isolate to the smallest case**
- The page has only one paragraph, one button, and one function. The smallest case is already the `addOne` behavior when the button is clicked.
- Clue from prior knowledge (Day 2, and Week 3 Day 6): the visible output depends on `count` and the line that updates `countText`.

**3. Hypothesize**
- "I think `count = 1;` resets the count to 1 on every click instead of increasing it. If I change it to add 1 to the current value, then repeated clicks should produce 1, 2, 3..."

**4. Test (one change)**
- Single change: replace `count = 1;` with `count = count + 1;` in the local copy.
- Run the same steps: click twice.
- Actual result: `Clicks: 1`, then `Clicks: 2`. This matches the expectation.

**5. Fix**
- Apply that smallest change because it directly addresses the identified cause.

**6. Confirm and check for regression**
- Repeat reproduction: click three times → `1, 2, 3` as expected.
- Nearby checks (no regression): page still loads and shows `Clicks: 0` before clicking; the button label still reads "Add one"; one click still produces `1`.
- Result: original bug fixed, no obvious regression in the small case.

Notice how the method prevented guessing. We did not rewrite the whole script — we reproduced, isolated, made one testable prediction, changed one thing, and confirmed.

---

## 9. Safety and good habits while debugging

- **Stay local:** practice on files on your own computer in a disposable folder.
- **Do not touch production systems:** never "try a fix" on a live app, real customer environment, or shared production data.
- **Do not run downloaded code or install packages** as part of this exercise; read and reason through examples instead.
- **Do not share private logs or data:** if you take notes, replace real names, emails, tokens, IDs, or file contents with placeholders like `<user-email>` or `example-value`.
- **Keep changes small and reversible:** know what you changed so you can undo it.
- **Record evidence:** write down steps, actual results, expected results, and what each test showed.

These habits protect you and make your debugging easier to explain to others.

---

## Key terms

| Term | Meaning |
|---|---|
| **Reproduce** | To make a bug happen reliably using clear, repeatable steps |
| **Reproduction steps** | The exact starting point and actions that trigger a bug, plus the actual and expected results |
| **Isolate** | To narrow a problem by removing distractions until you reach the smallest case that still shows it |
| **Smallest case** | The simplest version of the situation where the bug still occurs |
| **Hypothesis** | A clear, testable guess about what is causing the bug and what change should affect it |
| **Test** | An experiment where you change one thing and compare the actual result to the expected result |
| **Expected result** | What should happen if the behavior is correct (or if your hypothesis is right) |
| **Actual result** | What really happened when you ran the steps |
| **Fix** | The smallest change that addresses the confirmed cause of the bug |
| **Confirm** | Repeating the reproduction after a fix to verify the expected result now happens |
| **Regression** | A case where something that used to work breaks after a change |
| **One variable at a time** | Changing only one thing per test so you know what caused the outcome |

---

## Practice / Exercise (≈40 min): run the method on a safe, local example

**Goal:** Practice the full scientific debugging method on paper using a tiny, local-only scenario. No production systems, no downloaded code, no package installs, and no private logs or data.

### Scenario

A friend shows you this small local snippet from a practice file on their computer and asks for help:

```html
<p id="greeting">Hello, guest</p>
<button id="name-button">Use name</button>

<script>
  const name = "Ari";
  const greeting = document.getElementById("greeting");
  const nameButton = document.getElementById("name-button");

  function showName() {
    greeting.textContent = "Hello, " + "name";
  }

  nameButton.addEventListener("click", showName);
</script>
```

They report: "When I click **Use name**, I expected it to say `Hello, Ari`, but it says `Hello, name` every time."

### Part A: Reproduce and isolate (10 min)

1. Write clear **reproduction steps** (starting point, action, actual result, expected result, reliability).
2. Identify the **smallest case**: which elements and which function are involved in this bug?
3. List the **inputs, state, and output** for this interaction in your own words.

**Completion checks:**
- [ ] I wrote reproduction steps with actual and expected results.
- [ ] I identified the smallest case that still shows the problem.
- [ ] I listed the input(s), relevant state/value(s), and output.

### Part B: Hypothesize and plan a one-change test (10 min)

1. Write one **testable hypothesis** using the format: "I think [cause]..., because [clue]. If I [change], then I expect [result]."
2. Name the **single change** you would test (only one).
3. State the **expected result** you will compare against after that one change.

**Completion checks:**
- [ ] I wrote a specific, testable hypothesis.
- [ ] I identified exactly one change to test.
- [ ] I stated the expected result before "running" the test.

### Part C: Test, fix, and confirm (12 min)

1. Mentally apply your single change to the snippet and predict the **actual result** of the same reproduction steps.
2. If the result matches, describe the **smallest fix** you would keep.
3. Write two **confirmation checks**: (a) repeat the original reproduction and (b) one nearby check to look for a **regression** (for example, what should still appear before any click?).

**Completion checks:**
- [ ] I compared actual vs expected for my one-change test.
- [ ] I described the smallest fix that addresses the cause.
- [ ] I included a repeat-reproduction check and at least one regression check.

### Part D: Reflect on the method (8 min)

Answer briefly in your notes:
1. What would have been risky about changing multiple lines at once in this example?
2. If your first hypothesis had been wrong, what would you do next according to the method?
3. Write one sentence explaining why "confirmed, no regression" matters.

**Completion checks:**
- [ ] I explained the risk of multiple simultaneous changes.
- [ ] I described the next step after a disproved hypothesis.
- [ ] I explained why confirmation/regression checks matter.

### Use the Debug Lab

1. Open **Debug Lab** with the button at the top of this lesson, or from the Spec Pack, and work through three rounds of bug reports.
2. Reproduce each bug first, then write one hypothesis with the result you expect. Change one thing at a time and log what happened.

### Final checklist
- [ ] I followed all six steps: reproduce, isolate, hypothesize, test, fix, confirm
- [ ] I changed only one thing in my proposed test
- [ ] I used safe, local, placeholder-style thinking (no production systems, no downloaded code, no installs, no private data)
- [ ] I can explain my reasoning in my own words

---

## Quiz (answers at the bottom)

1. Why is it important to **reproduce** a bug reliably before trying to fix it?
2. What does it mean to **isolate** a problem to the smallest case?
3. Write the key parts of a **testable hypothesis** for debugging.
4. Why should you **change one thing at a time** when testing a hypothesis?
5. What is the difference between applying a **fix** and **confirming** the fix?
6. What is a **regression**, and why do you check for one after a fix?
7. Name two safety rules from this lesson that keep debugging beginner-friendly and responsible.

<details>
<summary>Answers</summary>

1. Reproducing reliably gives you clear steps and a consistent "before" result, so you can tell whether a change actually fixes the bug and compare before and after fairly.
2. Isolating to the smallest case means narrowing the situation until you have the simplest version that still shows the bug, removing distractions so the cause is easier to find.
3. A testable hypothesis states a suspected cause, the evidence or clue behind it, the one change you will make, and the expected result if the hypothesis is correct.
4. Changing one thing at a time lets you know which specific change affected the outcome. If you change many things, you cannot tell what helped, what did nothing, or what caused a new problem.
5. A **fix** is the smallest change that addresses the confirmed cause. **Confirming** means repeating the original reproduction and checking nearby cases to verify the bug is gone and no regression was introduced.
6. A **regression** is when something that previously worked breaks after a change. Checking for regressions ensures your fix did not create a new problem.
7. Examples: practice only on local, disposable files; do not modify production systems; do not run downloaded code or install packages; do not share private logs or real personal/credential data (use placeholders). (Any two correct safety rules earn credit.)
</details>

---

## Your notes template

```text
Today I learned:
-
The six-step debugging method:
1. Reproduce:
2. Isolate:
3. Hypothesize:
4. Test (one change):
5. Fix:
6. Confirm (no regression):

A bug I traced today:
- Reproduction steps:
- Actual result:
- Expected result:
- Hypothesis:
- Single change I tested:
- Outcome:

Safety rules I will follow:
-
-

Something I'm still unsure about:
-
```

**Tomorrow:** Data basics — JSON, arrays, objects, databases, tables, rows, and relationships.
