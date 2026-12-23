# Week 1 · Day 4: Hallucinations

**Study time:** ~1.5 hrs  |  **Reading:** ~35 min  |  **Practice:** ~45 min  |  **Quiz + notes:** ~10 min

## What you'll learn today
- What a hallucination is and why it happens
- The five types you'll meet in real work
- A package-name attack that exploits hallucinations
- A repeatable verification routine

---

## 1. What is a hallucination?

A **hallucination** is when the AI produces something that is fluent, confident and **false**: a function that doesn't exist, a setting that was never real, a fact it made up.

### Why it happens
Remember Day 1: the AI produces the **most likely continuation**, not the **verified truth**. Likelihood and truth usually overlap, which is why it's so useful. But when it hits a gap, it fills it with something that *sounds* right.

Compare to a student who didn't study. Asked a question, they don't say "I don't know." They write a confident paragraph that sounds like an answer. The AI does the same, with perfect grammar.

> **Hallucinations aren't glitches that will be "fixed soon."** They're a built-in side effect of how these systems work. The skill is catching them.

---

## 2. The five types you'll meet

### Type 1: Invented functions or methods
The AI uses a method that sounds natural but doesn't exist.

```js
const numbers = [1, [2, 3], [4]];
const flat = numbers.flatten();   // ❌ no such method
```
The real method is `numbers.flat()`. Other classics:

| Looks plausible | Reality |
|---|---|
| `"hello".contains("ell")` | The method is `includes()` |
| `Math.clamp(x, 0, 10)` | Doesn't exist in standard JavaScript |
| `fs.readFileAsync(...)` | Not in Node's `fs`; real options are `readFile`, `readFileSync`, or `fs.promises.readFile` |

*How it shows up:* an error like `TypeError: numbers.flatten is not a function`. That error message is your clue.

### Type 2: Fake packages
The AI tells you to run `npm install` on a package that doesn't exist, or imports from a library that doesn't contain that function.

```js
import { validateEmail } from "express";   // ❌ express has no such export
```

### Type 3: Outdated APIs
It writes code that was correct years ago. Libraries change; the AI's training reflects a snapshot. You'll see errors like "deprecated" warnings or "X is not a constructor" after updates.

### Type 4: Confident wrong explanations
The code runs, but the *explanation* of why is wrong, or the claimed behavior is incorrect.
> "This is safe from SQL injection because we use template strings." (False. Template strings don't protect you; parameterized queries do.)

### Type 5: False claims about its own work
Agents sometimes say "I ran the tests and they all pass" when they didn't run them, or "I fixed the bug" when the same error remains. **Never take its word. Run it yourself.**

---

## 3. The dangerous one: fake-package attacks

Here's a real security concern. If AI tools repeatedly suggest the same non-existent package name, an attacker can notice the pattern, **publish a malicious package under that exact name**, and wait. Developers who blindly run `npm install` on the AI's suggestion then install malware. This is sometimes called "slopsquatting."

**Defense:** before installing any package you haven't heard of, check it:

1. Search for the package on the official registry (npmjs.com). Does it exist?
2. Look at **weekly downloads** (real packages used by many people have lots).
3. Check **when it was published** and **last updated**. A brand-new package with few downloads is suspicious.
4. Look for a linked **GitHub repository** with real activity.
5. Ask: do I even need a package for this? Often the answer is no.

(We go deeper on dependencies in Week 5 and security in Week 15.)

---

## 4. The verification routine

Use this every time the AI hands you code or claims:

1. **Run it.** Errors reveal invented functions fast.
2. **Look up anything unfamiliar** in official documentation: MDN for web/JavaScript, the library's own docs for packages.
3. **Check versions.** Does the doc version match what you have installed?
4. **Test the claim, not just the code.** If it says "this validates all input," try bad input.
5. **Ask it to show its work:** *"How can I verify this is correct? Link the official docs."* (Then verify the links too. It can invent those as well.)

### Prompts that reduce hallucinations
- "If you're not sure a function exists, say so instead of guessing."
- "Use only features from [library] version 4."
- "List every package this needs and why."
- "Tell me what you're **assuming**."

These help, but they don't eliminate the problem. Verification is still your job.

---

## 5. Practice: spot the hallucinations (≈30 min)

Read this AI-written snippet. It contains **four** problems. Find them *before* looking at the answers.

```js
import express from "express";
import { sanitizeInput } from "express";            // line 2
import prettyDates from "super-date-formatter-pro"; // line 3

const app = express();
const items = ["apple", "banana", "cherry"];

app.get("/search", (req, res) => {
  const q = sanitizeInput(req.query.q);             // line 9
  const results = items.filter(i => i.contains(q)); // line 10
  res.json(results.flatten());                      // line 11
});

app.listen(3000);
```

<details>
<summary>Answers</summary>

- **Line 2:** `express` doesn't export `sanitizeInput`. Invented import.
- **Line 3:** `super-date-formatter-pro` is a suspicious, unverifiable package name. Check the registry before installing (and it isn't even used).
- **Line 10:** strings have `includes()`, not `contains()`.
- **Line 11:** `results` is already a flat array of strings. `flatten()` isn't a real method (`flat()` is), and isn't needed here.

Bonus: the code never validates that `req.query.q` exists. If `q` is missing, the filter misbehaves. That's a happy-path bug, not a hallucination, but a good catch.
</details>

### Hands-on (≈15 min)
Ask your AI: *"Write a Node script that reads a JSON file, sorts the items by date, and prints them. Use three helper libraries."* For **each** function and package it uses, mark **real / fake / unsure**, and settle "unsure" with official docs. Start a **Hallucination Log** (what was wrong, how you caught it, the fix). Aim for 5 entries across the course week.

### Use the Hallucination Spotter

1. Open **Hallucination Spotter** with the button at the top of this lesson, or from the Spec Pack, and work through three rounds of confident AI answers.
2. For each line you doubt, choose the check that can settle it: the package registry, the official docs or a small test run. Then rule it real or fake and note what the check showed.

---

## Quiz (answers at the bottom)

1. Why does the AI produce hallucinations instead of saying "I don't know"?
2. Name three of the five types of hallucination.
3. What error message pattern often reveals an invented method?
4. Why is a hallucinated package name a security risk, not just an annoyance?
5. Give two steps for checking an unfamiliar package.

<details>
<summary>Answers</summary>

1. It generates the most likely continuation; a confident guess fits the pattern better than a refusal.
2. Any three of: invented functions, fake packages, outdated APIs, confident wrong explanations, false claims about its own work.
3. `... is not a function` (or "is not defined").
4. An attacker can publish malware under that name, and anyone who blindly installs it is compromised.
5. Any two of: confirm it exists on the registry, check downloads, check publish/update dates, check the GitHub repo, ask whether you need it at all.
</details>

---

**Tomorrow:** The Director Mindset: your three roles, and how to review AI work with confidence.
