# Week 1 · Day 8: The Reality of Building Software

**Study time:** ~45 min  |  **Reading:** ~25 min  |  **Practice:** ~15 min  |  **Quiz + notes:** ~5 min

## What you'll learn today
- Why a working demo is not the same as a finished product
- Roughly how long people need to build different kinds of apps
- Where development time goes besides writing code
- What AI speeds up, what it doesn't, and why safety takes time

**Key idea:** AI makes drafting code faster. It does not make software small, safe or finished. Real software takes time, and patience is part of the skill.

**Done when:**
- [ ] I can explain the difference between a demo and a product.
- [ ] I can name where development time goes besides writing code.
- [ ] I listed my project's features with an honest time estimate for each.
- [ ] I can say what AI speeds up and what it doesn't.

**Micro-challenge:** In one minute, write the three things in your project most likely to take longer than you expect. Hint: think about testing, security and what happens when something fails.

## 1. A demo is not a product

A demo that works on your screen once is a small part of a real product. A product has to work for strangers, on other devices, with bad input, when things fail, and a year from now. Most of the gap between the two is invisible in a quick demo. Many people see the demo and think the rest is nearly done. It usually isn't.

## 2. How long would people take?

These are rough, order-of-magnitude ranges for production quality, including testing and security. Real numbers vary a lot.

| What you're building | Roughly, if people wrote it by hand |
|---|---|
| A simple static page or portfolio | A day to a few days |
| A small tool with accounts and a database (a habit tracker, a notes app) | A few weeks for one experienced developer |
| A booking site, marketplace or app with payments | Several months for a small team |
| A large product (a ride-hailing app, a social network) | Years, with large teams |

The exact numbers matter less than the habit of asking "how long would this really take?" before you start building.

## 3. Where the time really goes

Writing code is often only a minority of the work. The rest is understanding the problem, making design decisions, handling edge cases, testing, debugging, security, accessibility, performance, deployment, monitoring, fixing what users report, and maintenance after launch. When you build alone, you are also the designer, tester, security reviewer, operations person and support desk, all at once.

## 4. How big real software is

Even a small real app can grow to thousands of lines across many files, and larger products are far bigger. Every line is a place something can break, and every feature touches other features. This is why big projects tangle when changes are not small and checked, and why you will learn to build in small steps.

## 5. What AI speeds up and what it doesn't

**Faster:** drafting code, boilerplate, explaining unfamiliar code, writing tests, trying alternatives.

**Not faster:** deciding what to build, checking that it is correct, securing it, debugging a confusing failure, and maintaining it.

Time spent reviewing and fixing AI output can eat much of the saving, and it is easy to feel fast while moving in the wrong direction. The honest way to know is to measure. Note how long tasks really take.

## 6. Why safety takes time

Input validation, login and access control, protecting secrets, backups, privacy and abuse protection all need thought and testing. "It works on my screen" is not the same as "it is safe for strangers." Skipping this is how apps leak data.

## 7. Impatience traps

- **The last-stretch trap:** the final stretch (edge cases, polish, fixes) takes far longer than it looks.
- Rewriting everything from scratch whenever something goes wrong, instead of finding the cause.
- Huge prompts that ask for everything at once.
- Skipping review and testing to "save time".
- Comparing yourself with polished demo videos, which are edited, scoped down and often cherry-picked.
- Treating the first working version as the finished product.
- Expecting your first apps to go as fast as an expert's. Learning time is real time.

## 8. Plan like a pro

- Plan in small slices, each ending in something that works.
- Estimate each slice, then compare the estimate with what really happened. Add generous slack, and track how far off you were so your estimates improve.
- Define "done" as working, tested, secure and deployed, not "it ran once".
- Speed comes from small, checked steps, not shortcuts.
- Celebrate checkpoints. Quick wins are real: a small feature can take an hour. The point is not that building is slow, but that it is honest work with a real scale.

## Key terms

| Term | Meaning |
|---|---|
| Demo | A demonstration that may show an idea without handling real users, failures or ongoing support |
| Production quality | Ready for real users, including testing, security and maintenance |
| Estimate | A reasoned guess about how long work will take |
| Slack | Extra time added to an estimate for uncertainty and surprises |
| Maintenance | Fixing, updating and supporting software after it is released |

## Practice (≈15 min): Reality Estimate

1. Write down your learning project's features.
2. For each feature, estimate how long a human developer would need, including testing and security.
3. Ask the Tutor to challenge your estimates, and adjust where it makes a fair point.
4. Add the total, and write one sentence on what surprised you.
5. Save your estimate in your notes. At the end of Weeks 4 and 6, compare it with the real time and write what you learned.

## Quiz (answers at the bottom)

1. What is the difference between a demo and a product?
2. Besides writing code, where does development time go?
3. What does AI speed up, and what doesn't it speed up?
4. Why is a security check part of "done"?

<details>
<summary>Answers</summary>

1. A demo works once on your screen. A product works for strangers, on other devices, with bad input, when things fail, and over time, and it is tested, secure and maintained.
2. Understanding the problem, design decisions, edge cases, testing, debugging, security, accessibility, performance, deployment, monitoring, user fixes and maintenance.
3. It speeds up drafting code, boilerplate, explanations, tests and trying alternatives. It does not speed up deciding what to build, verifying correctness, securing the app, debugging confusing failures or maintaining it.
4. Because an app that works on your screen can still leak data or be abused by strangers. Validation, access control and secrets handling all take time and testing.
</details>

**Patience is a skill.** The people who build well are the ones who plan in small slices, check their work, and keep going when it takes longer than they hoped.

**Next:** [Week 2, Day 1: How the Internet Works](../../packages/content/lessons/week-02/day-1.md).
