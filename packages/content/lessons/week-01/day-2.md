# Week 1 · Day 2: The Magic Wand Fallacy

**Study time:** ~1.5 hrs  |  **Reading:** ~35 min  |  **Practice:** ~45 min  |  **Quiz + notes:** ~10 min

## What you'll learn today
- Why huge vague requests produce demos that collapse
- What real software contains that a one-line prompt never mentions
- The questions a senior developer asks before writing code
- How to shrink a big idea into a first version the AI can actually build

---

## 1. The Magic Wand Fallacy

**The fallacy:** believing that if you describe the *outcome* in one sentence, the AI will wave a wand and produce the *product*.

> "Build me an Uber clone."

It feels reasonable. Uber is a known thing, and the AI has surely read about it. So it will deliver, right?

It will deliver **something**: a few screens, a map picture, a "Request ride" button, maybe a fake driver named "John" with a fake 4.9 rating. It looks like an app. It's a **demo**: a painted film set. From the front it looks like a street. Walk behind it and there's nothing.

---

## 2. What's actually behind "an Uber clone"

Here is a partial list of what the real thing needs. None of it was in your sentence.

| Area | What's required |
|---|---|
| **Accounts** | Separate rider and driver sign-up, identity checks, passwords/2FA, account recovery |
| **Location** | Real-time GPS from phones, maps, routing, ETA calculation |
| **Matching** | Finding the nearest available driver, handling declines and timeouts |
| **Pricing** | Distance/time fares, surge pricing, promotions, cancellation fees |
| **Payments** | Card processing, payouts to drivers, refunds, tax, fraud checks |
| **Real-time** | Live updates between two phones without refreshing |
| **Trust & safety** | Ratings, reporting, emergency features, background checks |
| **Legal** | Licensing rules by city/country, data protection, insurance |
| **Operations** | Support tools, monitoring, scaling when thousands use it at once |

A real company needed thousands of engineers for this. The AI is fast, but speed isn't the problem. **The problem is that nobody has decided the hundreds of details.** When you don't decide, the AI does, silently, using the most common pattern it has seen.

---

## 3. Why the demo falls apart

1. **Fake data everywhere.** The list of "nearby drivers" is hard-coded. It works in the screenshot and nowhere else.
2. **Happy path only.** It handles "everything goes right." What if the payment fails? The driver cancels? The user loses signal mid-trip?
3. **Hidden assumptions.** It picked a currency, a country, a database, a login method, without telling you.
4. **No security thinking.** Nothing stops one user viewing another's trip history.
5. **Un-extendable.** Because nobody planned the structure, adding the next feature means rewriting the last one. (We'll study this "tangle" in Week 10.)

> **Principle 1: AI doesn't read minds.** Output quality equals input quality. Vague in, generic out.

---

## 4. What a senior developer does first

A senior engineer, given "build me X," **does not start typing**. They ask questions. These fall into six groups. Memorize them. You'll use this checklist all course.

| Group | Questions |
|---|---|
| **Who** | Who uses this? What are they trying to get done? How tech-savvy are they? |
| **What** | What is the single most important thing it must do? What can wait? |
| **Data** | What information is stored? Who can see or change it? Does it need to persist? |
| **Rules** | What are the business rules? (Prices, limits, permissions, edge cases) |
| **Failure** | What happens when things go wrong? (Bad input, no internet, payment fails) |
| **Scope** | What is the smallest version that is genuinely useful? What's explicitly *not* included? |

---

## 5. Shrinking the idea: the "walking skeleton"

Instead of the whole product, build the **thinnest possible slice that works from end to end**.

For the Uber idea, a walking skeleton might be:

> A rider enters a pickup and destination, sees an estimated price, and taps "Request." A driver page lists pending requests, and the driver taps "Accept." The rider's page shows "Driver accepted." No real maps, no payments, no accounts: just the core loop, working with real (simple) data.

This is small enough to build, test and understand. It proves the idea works. **Then** you add one thing at a time: accounts, then real maps, then payments. Each step ends in a working state (Principle 3).

---

## 6. Worked example: from vague to buildable

Your learning project might be a **habit tracker**. Watch the transformation.

**Vague prompt:**
> Build a habit tracker app.

**Step 1: Ask the six groups of questions and answer them:**

- *Who?* Me and friends trying to build daily routines; non-technical.
- *What matters most?* Marking a habit done today and seeing my streak.
- *Data?* Habit name, and a list of dates completed. Needs to persist. Only the owner sees it.
- *Rules?* A streak breaks if a day is missed. A habit can only be checked once per day.
- *Failure?* If I forget yesterday, I should be able to fix it.
- *Scope?* Version 1: add habits, check today, show streak. **Not** included: accounts, reminders, charts, sharing.

**Step 2: Write the buildable prompt:**

> Build a habit tracker as a single-page web app using plain HTML, CSS and JavaScript. I can add a habit by name, and each habit shows a "Done today" button. A habit can only be marked done once per day. Show the current streak (consecutive days completed up to today) next to each habit. Save everything in localStorage. Allow me to un-mark today if I clicked by mistake. No accounts, no reminders, no charts. Mobile-friendly, minimal look.

The AI now has a **small, fully specified job.** The result will be dramatically better, and you'll understand every part of it.

---

## Key terms

| Term | Meaning |
|---|---|
| **Demo** | Something that looks like a product but doesn't hold up when used for real |
| **Requirements** | The things a product must do, stated clearly |
| **Happy path** | The scenario where everything goes right |
| **Edge case** | An unusual situation that breaks naive code (empty input, huge number, no internet) |
| **MVP** | Minimum viable product: the smallest version that delivers real value |
| **Walking skeleton** | A thin end-to-end slice that works, to be grown later |

---

## Practice (≈45 min)

**Task 1: Interrogate your project.** Using the six question groups (Who / What / Data / Rules / Failure / Scope), write **at least 10 questions** about your learning project, then answer each in one or two sentences. If you can't answer, write "**I don't know yet**": these are the gaps the AI would have guessed. (25 min)

**Task 2: Ask for gaps.** Paste your questions and answers into the AI and ask:
> "Act as a senior developer. What important questions am I missing about this project? Don't write code."

Add useful ones to your list. (10 min)

**Task 3: Draw your walking skeleton.** Write 3 to 5 sentences describing the thinnest end-to-end version of your project, including one line starting "Not included:". (10 min)

---

## Quiz (answers at the bottom)

1. What is the Magic Wand Fallacy?
2. Name three things hidden inside "build me an Uber clone" that the sentence never mentions.
3. Why is a demo dangerous if you don't realize it's a demo?
4. List the six groups of senior-developer questions.
5. What makes a good "walking skeleton"?

<details>
<summary>Answers</summary>

1. Believing a one-line description of an outcome will make the AI produce the full, working product.
2. Any three of: accounts/identity, real-time location, matching, pricing, payments, trust & safety, legal rules, scaling, error handling.
3. You'll think it works, build on it, and discover too late that data is fake, errors aren't handled, and the structure can't grow.
4. Who, What, Data, Rules, Failure, Scope.
5. It's thin, works end to end with real (simple) data, proves the core idea, and clearly lists what is not included yet.
</details>

---

**Tomorrow:** What AI is genuinely great at, what it's bad at, and *why*, so you can predict which one you're facing.
