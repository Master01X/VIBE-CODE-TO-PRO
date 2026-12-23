# Week 4 · Day 4: MVP Thinking — The Smallest Version That Proves the Idea

**Study time:** ~1.5 hrs  |  **Reading:** ~45 min  |  **Practice:** ~35 min  |  **Quiz + notes:** ~10 min

## What you'll learn today
- What an **MVP** (Minimum Viable Product) is: the smallest useful version that tests a specific assumption or demonstrates the core value
- What an MVP is **not** (the fewest features, a low-quality product, or the final product)
- How to identify the **core user**, **core problem**, **key assumption**, and **observable learning or success criterion** before choosing features
- A simple prioritization method to separate **essential evidence-producing capabilities**, **nice-to-haves**, and **explicitly out-of-scope** ideas
- How to perform a "cut it in half" pass on an overlarge first scope and explain why each remaining item is necessary
- Why an MVP should still be clear and reliable enough to learn from, while labeling assumptions

---

## 1. Why MVP thinking matters

After you have a PRD (a **Product Requirements Document**, a written plan that states a goal, must-haves, nice-to-haves, and out-of-scope items), it can be tempting to build everything on the list. That is risky: you spend time and effort before learning whether the core idea actually helps anyone.

**MVP thinking** is the discipline of choosing the smallest useful version that can teach you something important. Instead of asking, "How much can we build?", you ask, "What is the smallest thing we can put in front of the right user to test our key assumption or demonstrate the core value?"

A good MVP helps you learn early. A bad "MVP" is often just a rushed pile of features, or a fragile experience that produces confusing feedback. Today you will practice cutting scope deliberately so the first version is small, focused, and testable.

> **Not today's topic:** We are not doing data modeling, system architecture, stack choice, wireframing, or AI interviewing. This lesson focuses on **scope decisions**: what must be in the first learning version, what can wait, and what is out.

---

## 2. What an MVP is — and is not

An **MVP** is the **smallest useful version** of a product that tests a **specific assumption** or demonstrates the **core value** for a real user.

Break that down:
- **Smallest:** it includes only what is necessary for the learning goal.
- **Useful:** a person can actually try it and experience the core value (or attempt the core task).
- **Tests a specific assumption / demonstrates core value:** it produces evidence about whether your idea is on the right track.

### What an MVP is not

| Common misconception | Why it misses the point |
|---|---|
| "The version with the fewest features" | Few features is not enough if they do not test the key assumption or show core value. |
| "A low-quality or broken product" | An MVP should be clear and reliable enough that feedback reflects the idea, not confusion caused by avoidable sloppiness. "Small" does not mean careless. |
| "The final product" | An MVP is a learning step. If it succeeds, you will likely improve and expand it later. |
| "A demo of every idea we have" | Extra ideas add noise and delay learning. |

**Quality note:** MVP does **not** mean "ship something careless." It means limit scope, not integrity. The user should be able to understand what the MVP does, try the core flow, and give meaningful feedback.

---

## 3. Start with learning, not features

Before selecting features, define four things. These keep the MVP tied to evidence instead of wishful thinking.

### 3.1 Core user
Who is the specific person this first version is for? "Everyone" is too broad. A clear core user helps you decide what matters now.

### 3.2 Core problem
What painful, frequent, or important problem does that user have? State it in plain language.

### 3.3 Key assumption
An **assumption** is something you believe but have not yet proven. The **key assumption** is the belief that must be true for the idea to be worth pursuing.

Examples of assumption shapes (yours will be specific to your idea):
- "If [core user] can [do X], they will [get value Y]."
- "The main reason [problem] happens is [Z], and [core action] will reduce it."

Label assumptions as assumptions. Do not present them as facts.

### 3.4 Observable learning or success criterion
How will you know what you learned? Define an **observable criterion**: something you can see, count, or record without guessing.

Good criteria are concrete, for example:
- "In a short test, at least 4 of 5 target users can complete the core task using a paper walkthrough or written scenario and correctly state the result."
- "Within one week, 6 out of 10 invited participants record the core action at least once and answer a follow-up question about whether it helped."

Avoid vague criteria like "people like it" or "it feels useful." Those are hard to observe and easy to misread.

---

## 4. A simple prioritization method

Many prioritization frameworks exist. No single framework is universally correct for every situation. For beginner MVP thinking, use this simple, goal-tied method:

1. **Write the learning goal:** "This MVP must test [key assumption] for [core user]."
2. **List candidate capabilities/ideas** from your PRD thinking (must-haves, nice-to-haves, and new ideas).
3. **Sort each item into one of three buckets:**

| Bucket | Question to ask | What to do |
|---|---|---|
| **Essential evidence-producing** | "Without this, can we still test the key assumption or demonstrate the core value?" If **no**, it may be essential. | Keep it in the MVP (and make it as small/clear as possible). |
| **Nice-to-have** | "Would this improve the experience, but the MVP can still produce the needed evidence without it?" | Move it to later. |
| **Explicitly out-of-scope** | "Does this distract from the learning goal, add major complexity, or belong to a future stage?" | Write it down as out-of-scope so it does not creep back in. |

4. **Check the result:** every remaining MVP item should have a clear reason: *it is necessary to test the stated assumption or demonstrate the core value.*

This is a practical sorting tool, not a universal law. If your learning goal changes, your buckets may change too.

---

## 5. Worked example: overlarge scope, then cut it in half

### Starting point (from a PRD idea)
**Product idea:** "Study Buddy Check-in" — a simple way for busy adult learners to plan one study session and reflect on whether it happened.

**Core user:** A busy adult learner who wants to study consistently but often loses track of intentions.

**Core problem:** They intend to study, but the day slips by without a clear plan or a moment of reflection.

**Key assumption (labeled):** *Assumption:* if the learner commits to one small study plan for today and does a quick end-of-day check-in, they will feel more aware of follow-through and be more likely to repeat the habit tomorrow.

**Observable learning/success criterion:** In a 3-day paper or written-log trial with 5 target learners, at least 4 learners complete both a daily plan and a daily check-in on at least 2 of the 3 days, and each can answer "What did you learn about your study follow-through?" with a specific observation.

### Overlarge first scope (8 items)
Imagine the first draft scope looks like this:

1. Create an account with email and password
2. Set a study goal for today (what, when, how long)
3. Receive reminder notifications at the planned time
4. Mark the session as done or not done at day's end
5. Write a short reflection note ("what helped / what got in the way")
6. View a weekly progress dashboard with charts
7. Earn streak badges and points
8. Share progress with friends

This is too large for a first learning version. It mixes evidence-producing essentials with convenience, motivation extras, and future features.

### "Cut it in half" pass
Apply the learning goal: **test whether a daily plan plus end-of-day check-in creates useful awareness of follow-through for this core user.**

| # | Item | Bucket | Why |
|---|---|---|---|
| 1 | Create an account with email and password | Out-of-scope (for this MVP) | Identity/accounts are not needed to observe the 3-day learning trial; they add complexity without testing the key assumption. |
| 2 | Set a study goal for today (what, when, how long) | **Essential evidence-producing** | This is the "commit to one small study plan" part of the assumption. Without it, there is nothing specific to check in against. |
| 3 | Receive reminder notifications at the planned time | Nice-to-have | Reminders may help later, but the assumption can be tested with a manual prompt/schedule in a short trial. |
| 4 | Mark the session as done or not done at day's end | **Essential evidence-producing** | This is the core follow-through signal needed to observe whether the plan led to completion or not. |
| 5 | Write a short reflection note | **Essential evidence-producing** | The criterion requires learners to report what they learned about follow-through; a brief reflection captures that evidence. |
| 6 | View a weekly progress dashboard with charts | Nice-to-have | Visualization is useful later, but a 3-day trial can be reviewed directly from daily entries. |
| 7 | Earn streak badges and points | Out-of-scope | Gamification tests a different motivation idea, not the stated awareness/follow-through assumption. |
| 8 | Share progress with friends | Out-of-scope | Social features add privacy and complexity concerns unrelated to this learning goal. |

### Halved MVP scope (4 items, framed tightly)
To "cut it in half," we go from 8 items to 4. The three essential items stay, and one small item replaces the dashboard (item 6):

1. **Daily plan entry:** learner records today's study intention (what/when/how long).
2. **End-of-day status:** learner marks done or not done.
3. **Short reflection:** learner notes what helped or what got in the way and one learning observation.
4. **Simple review of the 3-day trial entries:** a way to look back at the three days (even as a simple list) so the learner can answer the learning question. *(This is included only because the observable criterion requires answering what they learned from the trial; it is the minimum review needed, not a dashboard.)*

**Why this still tests the core idea:** the learner can make a plan, record follow-through, and reflect — the exact behaviors named in the key assumption and measured by the success criterion. Items like accounts, notifications, charts, badges, and sharing may be valuable later, but they are not necessary to learn whether plan + check-in creates useful awareness in this first trial.

**Assumption check:** this MVP does **not** prove the product will succeed long-term. It tests one labeled assumption in a small, observable way.

---

## 6. MVP quality: small scope, not careless work

Cutting scope is not an excuse for confusion. Even a tiny MVP should:
- make the core task clear to the user
- behave reliably enough that results are interpretable
- collect or reveal the evidence needed for the success criterion
- state assumptions and limits honestly (what this MVP can and cannot tell you)

If users struggle because the MVP is unclear or unreliable in the core flow, you may learn about the poor test setup rather than the idea. Keep scope small, but keep the learning path understandable.

---

## Key terms (add to your notes)

| Term | Meaning |
|---|---|
| **MVP (Minimum Viable Product)** | The smallest useful version that tests a specific assumption or demonstrates the core value |
| **Core user** | The specific person the first version is designed to learn from |
| **Core problem** | The main problem the core user experiences, stated clearly |
| **Key assumption** | The most important belief that must be true for the idea to be worth pursuing (and should be labeled/tested) |
| **Observable learning/success criterion** | A concrete way to see, count, or record what the MVP taught you |
| **Essential evidence-producing capability** | A capability the MVP needs to test the key assumption or demonstrate core value |
| **Nice-to-have** | Something valuable later, but not required for the MVP's learning goal |
| **Out-of-scope** | Something intentionally excluded from the current MVP to protect focus and learning |
| **Cut it in half** | A deliberate scope-reduction pass to remove non-essential items until the MVP is small but still testable |

---

## Practice / Exercise (≈35 min): draft and halve an MVP scope

**Goal:** Practice defining the smallest useful version that tests one key assumption. No coding, no external services, no private data, and no implementation-stack decisions.

### Safety and scope rules
- Use a **fictional** or **personal learning** idea with safe, non-sensitive details only.
- Do **not** include private data, real credentials, or real user personal information.
- Do **not** choose tools, frameworks, databases, hosting, or architecture. Focus only on user/problem/assumption/scope.
- If an idea involves health, finance, legal, or safety-critical decisions, treat it as a learning exercise only and keep assumptions clearly labeled.

### Step 1: Define the learning target (8 min)
Fill in:
1. **Core user:** (who specifically?)
2. **Core problem:** (what problem do they have?)
3. **Key assumption (labeled):** "Assumption: if [core user] can [core action], then [expected value/learning signal]."
4. **Observable learning/success criterion:** what you can count or observe, in what time frame or trial, to judge what you learned.

**Completion check:** each field is specific enough that someone else can tell what you are testing.

### Step 2: Draft an overlarge first scope (8 min)
List **6-10** candidate capabilities or ideas for a first version. Include a mix of essentials, nice-to-haves, and tempting extras. Keep items as plain-language capabilities (not technical implementation choices).

**Completion check:** you have at least 6 items and they clearly relate to the idea.

### Step 3: Sort with the simple prioritization method (7 min)
For each item, mark it as:
- **Essential evidence-producing**
- **Nice-to-have**
- **Explicitly out-of-scope**

Write one short reason for each decision tied to the **key assumption** and **success criterion**.

**Completion check:** every item has a bucket and a reason; reasons mention the learning goal/evidence, not just preference.

### Step 4: Cut it in half (10 min)
Reduce your list by at least half (for example, 8 items down to 4 or fewer). Keep only the smallest set that still tests the stated assumption.

Then answer:
- Which items remain in the MVP?
- Why is each remaining item necessary to test the core idea?
- What specific evidence will each remaining item help produce?
- Does the halved MVP still meet the observable success criterion? If not, adjust the scope or criterion so they match (and label any changed assumption).

**Completion check:** the final MVP is at least 50% smaller than the draft, every remaining item is justified by the learning goal, and the success criterion is still observable.

### Step 5: Write your MVP scope statement (2 min)
Write 3-5 sentences summarizing:
- core user + problem
- labeled key assumption
- what the MVP includes (halved scope)
- what is out-of-scope
- how you will observe learning/success

### Use the MVP Cutter

1. Open **MVP Cutter** with the button at the top of this lesson, or from the Spec Pack, and work through three rounds of overlarge wish lists.
2. Name the belief the first version must test, then sort every feature into essential, later or out of scope with that belief in mind.

### Final checklist
- [ ] I defined a **core user**, **core problem**, **key assumption** (labeled), and **observable criterion** before selecting features
- [ ] I drafted an overlarge scope and sorted items into **essential evidence-producing**, **nice-to-have**, and **out-of-scope**
- [ ] I performed a **cut-it-in-half** pass and explained why each remaining item is necessary
- [ ] My MVP is the **smallest useful version** to test the assumption — not a low-quality or final product
- [ ] I used no coding, external services, private data, or implementation-stack decisions

---

## Quiz (answers at the bottom)

1. In one sentence, what is an MVP in this lesson's terms?
2. Why is "the version with the fewest features" not the same as a good MVP?
3. Why does "MVP" not mean "low-quality or careless"?
4. Name the four things you should identify before selecting MVP features.
5. What makes a learning or success criterion **observable**? Give one example characteristic.
6. In the simple prioritization method, what question helps you identify an **essential evidence-producing** capability?
7. During a "cut it in half" pass, you remove a feature you like but the MVP can still test the key assumption without it. Which bucket does it belong in, and why?
8. After cutting scope, what must still be true about the remaining items?

<details>
<summary>Answers</summary>

1. An MVP is the smallest useful version that tests a specific assumption or demonstrates the core value.
2. A small number of features is not enough if those features do not produce the evidence needed to test the key assumption or show the core value; MVP is defined by learning/value, not count alone.
3. Because the MVP must be clear and reliable enough for users to try the core flow and for you to interpret feedback; cutting scope limits what you build, not the care taken to make the learning test understandable.
4. Core user, core problem, key assumption, and an observable learning or success criterion.
5. It is observable when it can be seen, counted, or recorded without guessing (for example, a specific number of users completing a defined action within a stated trial period).
6. "Without this, can we still test the key assumption or demonstrate the core value?" If not, it may be essential.
7. It is a **nice-to-have** (or possibly out-of-scope for now) because it may improve the experience but is not necessary to produce the evidence required by the current learning goal.
8. Every remaining item must be necessary to test the stated assumption or demonstrate the core value, and together they must still support an observable learning/success criterion.

</details>

---

## Your notes / MVP scope template

```text
Today I learned:
-

MVP idea (one sentence):
-

Core user:
-
Core problem:
-
Key assumption (labeled):
- Assumption:
Observable learning/success criterion:
-

Overlarge first scope (6-10 items):
1.
2.
3.
4.
5.
6.

Prioritization (item -> bucket -> reason tied to learning goal):
1.
2.
3.
4.
5.
6.

Halved MVP scope (remaining items and why each is necessary):
-
-

Nice-to-haves (later):
-

Explicitly out-of-scope (for this MVP):
-

What this MVP can teach / cannot teach (assumptions labeled):
-
-

Something I'm still unsure about:
-
```

**Tomorrow:** Beginner data modeling — entities, fields, and relationships, and how to think about the information your product needs to store.
