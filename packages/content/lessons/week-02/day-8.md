# Week 2 · Day 8: Core Coding Building Blocks — Variables, Conditions, Loops, Functions, Async and Types

**Study time:** ~1.5 hrs  |  **Reading:** ~45 min  |  **Practice:** ~35 min  |  **Quiz + notes:** ~10 min

## What you'll learn today

- What a **variable** is, and why a clear name and a value that changes only when you mean it to make code readable
- How **conditions** (`if` / `else`) choose between paths, and how to predict which path runs
- How **loops** repeat work over a list, and how to spot one that never ends or misses an item
- What a **function** is: a named, reusable step with inputs (parameters) and an output (return value)
- What **async/await** means in plain words: starting slow work, waiting for it, and handling the case where it fails
- What **types** are (text, number, true/false, list, object) and why mixing them up causes many beginner bugs
- How to **trace** a short piece of AI-written code line by line and predict its result before you run it

---

## Safety and boundaries

This lesson is **reading and predicting only**.

- Every example is fictional and runs nowhere. You do not need to install anything or run code today.
- If you later try an example yourself, use a fresh practice folder, never a real project with real data.
- Do not paste code from an unknown source into a terminal or browser console to "see what happens". Read it first; Week 3 Day 4 showed why a command you do not understand can change more than you expect.
- Use made-up names and values in your notes, never real accounts, emails or keys.

---

## 1. Why the building blocks matter when an AI writes the code

You will rarely type a whole program yourself. You will read a lot of code an AI wrote and decide whether it does what you asked. Almost all code, in every language, is built from the same six blocks: **variables, conditions, loops, functions, async steps and types**. If you can name the block and predict what it does, you can review a change instead of trusting it.

You already traced files and requests in Week 3 Day 6 and Week 4 Day 1. Today you zoom in one level: from "which file does this" to "which line does this, and what value comes out".

> **Rule:** Before you accept a piece of code, say out loud what each block does and what value it produces. If you cannot, ask the AI to explain that line, then check the explanation against the code.

---

## 2. Variables: named boxes for values

A **variable** gives a value a name so the code can use it later.

```js
const jarName = 'Reading';     // text: never reassigned
let count = 0;                 // number: will change
count = count + 1;             // count is now 1
```

| Keyword | Meaning | When to expect it |
|---|---|---|
| `const` | The name always points at the same value | Most variables; settings; things that should not change |
| `let` | The value may be replaced later | Counters, running totals, values that update |
| `var` | An older form with surprising scope rules | Old code; ask before copying it into new code |

Good names say what the value **is**: `dailyGoal`, `completedToday`, `jarName`. Poor names hide meaning: `x`, `data2`, `temp`. When an AI renames many variables in a change you did not ask for, treat it as unrelated work and question it.

---

## 3. Conditions: choosing a path

A **condition** runs one block of code when something is true and another when it is false.

```js
if (count >= dailyGoal) {
  message = 'Goal reached!';
} else if (count === 0) {
  message = 'Start with one small habit.';
} else {
  message = 'Keep going.';
}
```

Read conditions top to bottom; the **first** true branch wins and the rest are skipped. Common comparison operators:

| Operator | Means | Watch out for |
|---|---|---|
| `===` | equal (same value and type) | `==` also exists and converts types; prefer `===` |
| `!==` | not equal | |
| `>` `>=` `<` `<=` | greater / less than | Off-by-one: `>` versus `>=` |
| `&&` | and: both must be true | |
| `\|\|` | or: at least one is true | |
| `!` | not: flips true and false | |

To predict the result, plug in real values: with `count = 3` and `dailyGoal = 3`, the first branch is true, so the message is "Goal reached!".

---

## 4. Loops: repeating work

A **loop** runs the same steps for each item in a list, or until a condition stops being true.

```js
const habits = ['Read', 'Walk', 'Stretch'];
for (const habit of habits) {
  console.log(habit);         // Read, then Walk, then Stretch
}

let total = 0;
for (let i = 0; i < habits.length; i++) {
  total = total + 1;          // runs 3 times: i is 0, 1, 2
}
```

Three loop mistakes to look for in AI-written code:

1. **Off by one:** `i <= habits.length` runs one time too many and reads an item that does not exist.
2. **Never ending:** a `while` loop whose condition never becomes false, for example because the counter is never increased.
3. **Changing the list while looping over it:** removing items as you go can skip some of them.

Many languages also offer list helpers such as `map` (make a new list from each item), `filter` (keep only matching items) and `reduce` (combine items into one value). They are loops with a name.

---

## 5. Functions: named, reusable steps

A **function** packages steps under a name. It takes inputs called **parameters** and may give back a **return value**.

```js
function progressText(done, goal) {
  if (goal <= 0) {
    return 'Set a goal first.';
  }
  const percent = Math.round((done / goal) * 100);
  return `${percent}% of today's goal`;
}

progressText(2, 4);   // "50% of today's goal"
progressText(1, 0);   // "Set a goal first."
```

To trace a call, write the parameter values next to their names (`done = 2`, `goal = 4`), then walk the body. A function that **returns early** stops at that `return`; nothing after it runs for that call. Good functions do one job, have a name that says what that job is, and guard against impossible inputs (here, a goal of zero would otherwise divide by zero).

---

## 6. Async and await: waiting for slow work

Some work takes time: fetching data from a server (Week 5 Day 5), reading a file, or saving to a database. **Async** code starts that work and continues when it finishes, so the app does not freeze.

```js
async function loadHabits() {
  try {
    const response = await fetch('/api/habits');
    if (!response.ok) {
      return { habits: [], error: 'Could not load habits.' };
    }
    const habits = await response.json();
    return { habits, error: null };
  } catch {
    return { habits: [], error: 'You seem to be offline.' };
  }
}
```

- `async` marks a function that waits for slow work.
- `await` pauses **this function** until the work is done, then hands back its result.
- `try` / `catch` handles the case where the work fails, for example when the network is down.

Two classic AI mistakes: a **missing `await`** (the code uses a "promise of a value" as if it were the value itself), and **no failure path** (nothing handles a failed request, so the screen shows a blank or crashes). The loading, empty and error states in Week 12 Day 5 start here.

---

## 7. Types: what kind of value it is

A **type** says what kind of value something is.

| Type | Example | Typical bug |
|---|---|---|
| Text (string) | `'4'`, `'Read'` | `'4' + 1` gives `'41'`, not `5` |
| Number | `4`, `2.5` | Dividing by zero gives `Infinity`, and `0 / 0` gives `NaN` (not a number) |
| True/false (boolean) | `true`, `false` | The text `'false'` counts as true in a condition |
| List (array) | `['Read', 'Walk']` | Reading item `[3]` of a 3-item list gives `undefined` |
| Object | `{ name: 'Read', done: 2 }` | Misspelling a key (`nmae`) gives `undefined` |
| Nothing | `null`, `undefined` | Calling a method on nothing crashes |

Values typed into a form or read from a URL arrive as **text**, even when they look like numbers. Convert them on purpose (`Number(input)`), and check the result is a real number. **TypeScript** adds written types to JavaScript so many of these mistakes are caught before the code runs; you will use a type checker as a guardrail in Week 10 Day 3.

---

## 8. Worked example: tracing an AI-written function for "Habit Jar"

**Habit Jar** is a fictional app where a learner taps a jar each time they complete a habit. You asked an AI for "a function that counts how many habits were completed today". It wrote:

```js
function completedToday(entries, today) {
  let count = 0;
  for (let i = 0; i <= entries.length; i++) {
    if (entries[i].date = today) {
      count + 1;
    }
  }
  return count;
}
```

Trace it with `entries = [{ date: '2026-03-02' }, { date: '2026-03-01' }]` and `today = '2026-03-02'`:

| Line | Block | What actually happens | Problem |
|---|---|---|---|
| `let count = 0` | Variable | `count` starts at 0 | Fine |
| `i <= entries.length` | Loop | Runs for `i` = 0, 1 **and 2** | Off by one: `entries[2]` does not exist, so `entries[2].date` crashes |
| `entries[i].date = today` | Condition | A single `=` **assigns** instead of comparing, so every entry's date is overwritten and the test is always true | Should be `===` |
| `count + 1` | Variable | Computes a value and throws it away | Should be `count = count + 1` |
| `return count` | Function | Would return 0 even if it reached this line | Follows from the line above |

A corrected version:

```js
function completedToday(entries, today) {
  let count = 0;
  for (const entry of entries) {
    if (entry.date === today) {
      count = count + 1;
    }
  }
  return count;
}
```

Trace it again with the same values: the first entry matches, the second does not, so it returns **1**. You found three bugs without running anything, by naming each block and plugging in values.

---

## Key terms (add to your notes)

| Term | Meaning |
|---|---|
| **Variable** | A name that holds a value so the code can use it later |
| **Condition** | An `if`/`else` choice that runs one path when something is true |
| **Loop** | Code that repeats for each item, or while a condition stays true |
| **Function** | A named, reusable set of steps with inputs and an output |
| **Parameter** | A named input a function receives |
| **Return value** | The result a function hands back to whoever called it |
| **Async / await** | Starting slow work and waiting for its result without freezing the app |
| **Type** | The kind of a value: text, number, true/false, list, object or nothing |
| **Trace** | Walking through code line by line with real values to predict its result |
| **Off-by-one error** | A loop or comparison that runs one time too many or too few |

---

## Practice / Exercise (≈35 min): Trace and fix a Habit Jar file

**Goal:** Predict what fictional code does before it runs, name each building block, and write a precise fix request. Keep this on paper or in your notes.

### Step 1: Label the blocks (8 min)

```js
const dailyGoal = 3;
let streak = 0;

function updateStreak(doneToday) {
  if (doneToday >= dailyGoal) {
    streak = streak + 1;
  } else {
    streak = 0;
  }
  return streak;
}
```

**Task:** Next to each line, write which building block it is (variable, condition, function, return value).

**Completion check:** Every line has a label, and you can say which line runs when `doneToday` is 2.

### Step 2: Predict the results (10 min)

Starting with `streak = 0`, the function is called three times in a row: `updateStreak(3)`, `updateStreak(4)`, `updateStreak(1)`.

**Task:** Write the value returned by each call and the value of `streak` after each one.

**Completion check:** You have three predictions, and you can explain the third using the `else` branch.

### Step 3: Find the type and async bugs (10 min)

```js
async function saveGoal(input) {
  const goal = input + 1;
  fetch('/api/goal', { method: 'POST', body: JSON.stringify({ goal }) });
  return 'Saved!';
}
```

The learner typed `4` into a form, so `input` is the text `'4'`.

**Task:** Write what `goal` becomes, what is missing before `fetch`, and why the message "Saved!" can be false.

**Completion check:** Your notes name the text-plus-number bug, the missing `await`, and the missing failure path.

### Step 4: Write a fix request (7 min)

**Task:** Write a short prompt asking an AI to fix only these bugs. Name each bug, the expected behaviour, and one check you will run afterwards (for example: "with input `'4'`, the saved goal is the number 5; when the request fails, the message says it was not saved").

**Completion check:** Your request is limited to the bugs you found and includes an observable check.

### Use the Building Blocks Bug Hunt

1. Open **Building Blocks Bug Hunt** from Spec Pack and work through three rounds of AI-written Habit Jar files.
2. For each file, trace the real values before you look for the bug, then check the AI's explanation against the line that proves it.

### Final checklist

- [ ] I can name the six building blocks in a short piece of code
- [ ] I can predict which branch of a condition runs for given values
- [ ] I can spot an off-by-one loop and a never-ending loop
- [ ] I can trace a function call from its parameters to its return value
- [ ] I can explain what a missing `await` or missing error path does
- [ ] I can spot a type mix-up such as text plus a number
- [ ] I wrote a fix request limited to the bugs I found, with a check
- [ ] I used only fictional code and data, and ran nothing I did not understand

---

## Quiz (answers at the bottom)

1. What is the difference between `const` and `let`?
2. In an `if` / `else if` / `else` chain, which branch runs when two conditions are true?
3. A loop uses `i <= items.length`. What goes wrong?
4. What does a function's return value give the code that called it?
5. What happens when code forgets `await` before slow work?
6. A form gives you `'4'`. What is `'4' + 1`, and how do you avoid it?
7. Why should you trace AI-written code before accepting it?

<details>
<summary>Answers</summary>

1. A `const` name always points at the same value; a `let` variable can be given a new value later.
2. The first true branch, reading top to bottom; the others are skipped.
3. It runs one time too many and reads an item that does not exist, which can return `undefined` or crash.
4. The result of the function's work, which the caller can store or use.
5. The code continues before the work is finished and treats a pending result as if it were the real value; failures can also go unnoticed.
6. It is the text `'41'`. Convert the input on purpose, for example with `Number(input)`, and check that the result is a real number.
7. Naming each block and predicting its result shows whether the code does what you asked, and catches bugs such as off-by-one loops or `=` instead of `===` before they reach users.

</details>

---

## Your notes template

```text
Today I learned:
-
The building block I find hardest to read:
-
One bug pattern I will look for in AI-written code:
-
A line I traced and the value it produced:
-
```

**Tomorrow:** Secure the accounts your code will live in: two-factor sign-in, narrow tokens, public versus private repositories, and why a secret stays in Git history.
