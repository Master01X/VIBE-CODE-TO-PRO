# Learn to Vibe Code: From Beginner to Pro Full-Stack Builder

*A 12-week course plan: build real software with AI, and become the developer who actually understands what's being built.*

## 1. The Promise

By the end of this course, a complete beginner can take an idea, structure it, direct an AI to build it, review and secure it, untangle it when it goes wrong, deploy it to the internet, and keep improving it. Not a person who "asks AI and hopes", but a **director of AI**: someone with taste, judgment and enough fundamentals to know when the AI is right, wrong, or confidently making things up.

**The one-line thesis:** AI is an extremely fast, extremely literal junior developer with perfect recall of the internet and zero knowledge of *your* project. Your job is to be the senior engineer, architect and product owner.

## 2. Who It's For and What They Need

- **For:** total beginners, designers, founders, students, career-switchers, and self-taught builders who've been stuck in "the AI did something and now nothing works" loops.
- **Needs:** a laptop, an internet connection, an AI coding tool (Claude, Claude Code, Cursor, or similar), and 8 to 10 hours a week.
- **No prior coding required.** Fundamentals are taught *through* building, not before it.

## 3. The Seven Core Principles (The Spine of the Course)

1. **AI doesn't read minds.** Output quality equals input quality. Vague in, generic out.
2. **You own the architecture.** The AI writes code; you decide what gets built and how the pieces fit.
3. **Small steps, always working.** Never let the AI change ten things at once. Every step ends in a working, saved state.
4. **Understand before you accept.** If you can't explain what a change does, you don't merge it.
5. **Context is a resource.** The AI only knows what's in front of it. Managing context is the master skill.
6. **Trust, then verify.** Run it, test it, read the diff, check the edge cases.
7. **Security is not optional.** Shipping fast with holes is just failing fast with a lawsuit.

## 4. Course Map at a Glance

| Phase | Weeks | Theme | You'll be able to... |
| --- | --- | --- | --- |
| 0 | Pre-week | Orientation | Set up tools, pick your learning project |
| 1 | 1 | Mindset and the AI mental model | Understand what AI is great and terrible at |
| 2 | 2 to 3 | Developer literacy | Read code, use the terminal, use Git, understand the web |
| 3 | 4 | Structuring ideas | Turn a fuzzy idea into a spec the AI can build |
| 4 | 5 | Prompting mastery | Write prompts that get excellent, repeatable results |
| 5 | 6 | The vibe coding workflow | Run a disciplined build loop |
| 6 | 7 to 8 | Full-stack building | Ship frontend, backend, database, auth, payments |
| 7 | 9 | Security and safety | Protect secrets, users and yourself |
| 8 | 10 | Big projects: tangle and untangle | Keep large codebases on course and rescue broken ones |
| 9 | 11 | Hosting and shipping | Deploy, monitor, back up, maintain |
| 10 | 12 | Pro level and capstone | Ship a portfolio-grade product |

## 5. Phase 0: Orientation (Pre-Week)

**Goal:** get set up and pick a project you actually care about, because motivation is the real fuel.

- Install: a code editor or AI coding tool, Node.js, Git, a terminal you like.
- Create GitHub and hosting accounts.
- Pick a **learning project** to evolve through the course (a habit tracker, a mini store, a link-in-bio page, a game, a community board).
- Take a **baseline challenge**: ask the AI "build me an app" with zero context. Save the result. You'll redo it in Week 12 to see how far you've come.

## 6. Phase 1 (Week 1): Mindset and the AI Mental Model

**Goal:** replace "AI is magic" with an accurate model of what it is.

### Lessons

- **How AI coding tools actually work:** predicting likely code from the context you provide. It's brilliant at patterns and weak at things it can't see.
- **The Magic Wand Fallacy:** why "build me a Uber clone" produces a demo that falls apart, and what a senior developer would ask before writing a line.
- **What AI is great at:** boilerplate, standard patterns, translating between languages, explaining code, writing tests, refactoring, brainstorming options, fixing well-described bugs.
- **What AI is bad at:** knowing your business rules, keeping a big codebase in its head, remembering what it did 40 messages ago, saying "I don't know", judging security, and choosing the right architecture without guidance.
- **Hallucinations:** invented functions, fake packages, outdated APIs, confident wrong answers. How to spot them.
- **The Director Mindset:** you are the product owner, architect and reviewer. The AI is the typist with encyclopedic knowledge.
- **Learning mindset:** be curious, ask "why" constantly, treat every error as a free lesson. Use the AI as a tutor, not just a vending machine.
- **The Reality of Building Software:** distinguish a demo from a product, estimate the real work honestly, and understand what AI does and does not make faster.

### Exercises

Take the baseline app and list ten things the AI *assumed* without asking. That list is your first lesson in why context matters. Also list your learning project's features and make a human-time estimate for each, including testing and security.

### Milestone

Write a one-page "How I'll work with AI" personal manifesto and save an honest estimate of your learning project's features.

## 7. Phase 2 (Weeks 2 to 3): Developer Literacy (What Every Developer Should Know)

You can't direct what you can't read. This phase gives just enough fundamentals to review, steer and debug. Everything is learned by building tiny things with AI as your tutor.

### Week 2: The Web and the Tools

- **How the internet works:** browsers, servers, requests and responses, URLs, DNS, HTTP, status codes (200, 404, 500).
- **Frontend vs backend vs database:** the three-layer model, explained with a restaurant analogy (dining room, kitchen, pantry).
- **HTML, CSS, JavaScript:** structure, style, behavior. Read them, don't memorize them.
- **The terminal:** `cd`, `ls`, `mkdir`, running scripts, reading error output. Why the terminal isn't scary.
- **Files and project structure:** what `package.json`, `.env`, `README`, `src/` and `node_modules/` are.
- **Reading code:** the skill of tracing what a file does. Exercise: ask the AI to write code, then explain every line back in your own words.

### Week 3: Version Control, Debugging, Data

- **Git and GitHub:** commits, branches, diffs, push, pull, revert. **Git is your undo button for AI mistakes.** This is the most important safety tool in the course.
- **Debugging fundamentals:** reading error messages and stack traces, console logs, browser dev tools, the network tab, reproducing a bug.
- **The scientific debugging method:** reproduce, isolate, hypothesize, test, fix, confirm.
- **Data basics:** JSON, arrays, objects, what a database is, tables, rows, relationships.
- **APIs:** what they are, how to call one, what keys are, what rate limits are.
- **Package managers and dependencies:** what npm installs, why dependencies are both powerful and risky.

### Lesson files

- [Week 3, Day 1](VIBE-CODE-TO-PRO/packages/content/lessons/week-03/day-1.md)
- [Week 3, Day 2](VIBE-CODE-TO-PRO/packages/content/lessons/week-03/day-2.md)
- [Week 3, Day 3](VIBE-CODE-TO-PRO/packages/content/lessons/week-03/day-3.md)
- [Week 3, Day 4](VIBE-CODE-TO-PRO/packages/content/lessons/week-03/day-4.md)
- [Week 3, Day 5](VIBE-CODE-TO-PRO/packages/content/lessons/week-03/day-5.md)
- [Week 3, Day 6](VIBE-CODE-TO-PRO/packages/content/lessons/week-03/day-6.md)
- [Week 3, Day 7](VIBE-CODE-TO-PRO/packages/content/lessons/week-03/day-7.md)

### Milestone

Build and deploy-ready a small multi-file site with Git history showing at least 10 meaningful commits. Be able to explain its structure to a friend.

## 8. Phase 3 (Week 4): Structuring Ideas (Thinking Like a Product Builder)

**This is where most vibe coders fail.** They start coding before they've decided what they're building.

### Lessons

- **Idea to spec pipeline:** problem, audience, core feature, scope, constraints, success criteria.
- **The One-Page PRD:** what to build, who it's for, must-have vs nice-to-have, and, crucially, **what's explicitly out of scope**.
- **User stories and flows:** "As a user I can... so that...". Map the screens and the path through them.
- **MVP thinking:** the smallest version that proves the idea. The cut-it-in-half exercise: whatever you think the MVP is, halve it.
- **Data modeling for beginners:** what are the *things* in your app (users, posts, orders), what do they contain, how do they relate. Sketch tables before touching code.
- **Architecture and stack choice:** choose a sensible, well-documented stack, then map its folder structure, data flow, third-party services, and the reason for each choice.
- **Wireframing:** sketch screens on paper or in a simple tool, and hand them to the AI as reference.

### Lesson files

- [Week 4, Day 1 — Idea to spec](VIBE-CODE-TO-PRO/packages/content/lessons/week-04/day-1.md)
- [Week 4, Day 2 — One-page PRD](VIBE-CODE-TO-PRO/packages/content/lessons/week-04/day-2.md)
- [Week 4, Day 3 — User stories and flows](VIBE-CODE-TO-PRO/packages/content/lessons/week-04/day-3.md)
- [Week 4, Day 4 — MVP thinking](VIBE-CODE-TO-PRO/packages/content/lessons/week-04/day-4.md)
- [Week 4, Day 5 — Data modeling](VIBE-CODE-TO-PRO/packages/content/lessons/week-04/day-5.md)
- [Week 4, Day 6 — Architecture and stack choice](VIBE-CODE-TO-PRO/packages/content/lessons/week-04/day-6.md)
- [Week 4, Day 7 — Wireframing](VIBE-CODE-TO-PRO/packages/content/lessons/week-04/day-7.md)

### Exercise

Write the full spec pack for your learning project: PRD, user flows, data model, architecture one-pager, and a prioritized feature list.

### Milestone

Finish a draft Spec Pack and wireframes. Interview and cross-artifact review begin Week 5.

## 9. Phase 4 (Week 5): Prompting Mastery

**The secret:** great prompts aren't clever tricks. They're clear communication. The AI does excellent work when it has what a great human contractor would need.

### Finish your Spec Pack

Start Week 5 by interviewing the AI about your idea, then reviewing the Spec Pack for gaps and contradictions. These two lessons complete the Week 4 planning work before Prompting Mastery begins.

- **Interview the AI:** ask it to question you one focused question at a time, then review and correct its summary.
- **Spec Pack review:** compare the PRD, stories/flows, data model, architecture, wireframes, and MVP scope for consistency.

### The Anatomy of an Excellent Prompt

1. **Role and goal:** what you're building and why.
2. **Context:** the relevant files, stack, existing patterns, and the spec.
3. **The specific task:** one clear, scoped change.
4. **Constraints:** what to use, what *not* to touch, style rules, libraries to avoid.
5. **Examples:** show a pattern you like from elsewhere in the codebase.
6. **Acceptance criteria:** how you'll know it's done and working.
7. **Output format:** plan first? diff only? explain trade-offs?

### Core Techniques

- **Plan before code:** "Don't write code yet. Propose a plan and list what files you'll change." Review the plan, *then* approve.
- **Small slices:** one feature, one behavior, one bug per prompt.
- **Show, don't tell:** paste the exact error, screenshot, expected vs actual behavior.
- **Positive and negative examples:** "Like this, not like that."
- **Ask for options:** "Give me three approaches with trade-offs, and recommend one."
- **Make it explain itself:** "Walk me through what this does and what could break."
- **Role-switching:** have it review its own work as a skeptical senior engineer, security auditor, or QA tester.
- **Constraints beat adjectives:** "clean and modern" means nothing; "max width 640px, 8px spacing scale, one accent color" means something.
- **Rules files:** a persistent project instruction file (for example `CLAUDE.md`, `.cursorrules`) that tells the AI your stack, conventions, do's and don'ts, so you stop repeating yourself.
- **Iterating:** when the output is wrong, the fix is almost always better context, not a longer rant. Diagnose *why* the AI went wrong.

### Prompt Templates (Students Build Their Own Library)

- Feature request template
- Bug report template (symptom, expected, actual, what I tried, relevant code and logs)
- Refactor template
- Code review template
- "Explain this to me like I'm new" template
- Security review template

### Exercise: The Prompt Gauntlet

Take the same feature and prompt it five ways, from lazy to excellent. Compare the results side by side, and score them for correctness, maintainability and fit with your codebase.

### Milestone

Create your personal prompt library and a rules file for your learning project.

### Lesson files

- [Week 5, Day 1 — Interview the AI](VIBE-CODE-TO-PRO/packages/content/lessons/week-05/day-1.md)
- [Week 5, Day 2 — Spec Pack review](VIBE-CODE-TO-PRO/packages/content/lessons/week-05/day-2.md)
- [Week 5, Day 3 — Prompt anatomy](VIBE-CODE-TO-PRO/packages/content/lessons/week-05/day-3.md)
- [Week 5, Day 4 — Core prompt techniques](VIBE-CODE-TO-PRO/packages/content/lessons/week-05/day-4.md)
- [Week 5, Day 5 — Prompt library](VIBE-CODE-TO-PRO/packages/content/lessons/week-05/day-5.md)
- [Week 5, Day 6 — Prompt Gauntlet](VIBE-CODE-TO-PRO/packages/content/lessons/week-05/day-6.md)
- [Week 5, Day 7 — Prompting mastery milestone](VIBE-CODE-TO-PRO/packages/content/lessons/week-05/day-7.md)

## 10. Phase 5 (Week 6): The Vibe Coding Workflow

**Goal:** a repeatable loop that produces working software and keeps you in control.

### The Build Loop

1. **Pick one small slice** from your spec.
2. **Plan:** have the AI propose an approach, and you approve or adjust.
3. **Build:** the AI implements that slice only.
4. **Run it:** actually use the app. Don't trust, test.
5. **Review the diff:** read what changed. Anything surprising? Ask about it.
6. **Fix or accept:** feed back precise errors or tweaks.
7. **Commit:** save a working checkpoint with a clear message.
8. **Repeat.**

### Workflow Skills

- **Commit early and often:** every working state is a save point. Never start a new change from a broken state.
- **Branching for experiments:** try risky ideas on a branch you can throw away.
- **Fresh sessions on purpose:** when a chat gets long and confused, start a new one with a clean summary.
- **Session handoff notes:** keep a `PROGRESS.md` or `NOTES.md` that records what's done, what's next, key decisions, and known issues. The AI reads it at the start of each session.
- **Testing as a safety net:** simple tests (and later automated ones) so the AI can't silently break existing features. Teach "have the AI write tests *first* for the behavior you want".
- **Using multiple AIs and modes:** one to plan and critique, one to build; or use a second opinion when stuck.
- **When to take the wheel:** small edits, renaming, and copy changes are often faster by hand. Know the cutoff.
- **Time-boxing:** if you've been stuck for 30 minutes in the same loop, stop, step back, and change approach.

### Exercise

Build a feature end-to-end using the full loop, with a commit after each step. Review your own commit history: could someone follow the story?

### Milestone

Ship Version 0.1 of your learning project with a working core feature, a rules file, a progress file and a clean Git history.

### Lesson files

- [Week 6, Day 1 — The build loop](VIBE-CODE-TO-PRO/packages/content/lessons/week-06/day-1.md)
- [Week 6, Day 2 — Commits and branches](VIBE-CODE-TO-PRO/packages/content/lessons/week-06/day-2.md)
- [Week 6, Day 3 — Session handoffs and tests](VIBE-CODE-TO-PRO/packages/content/lessons/week-06/day-3.md)
- [Week 6, Day 4 — Multiple modes and time-boxing](VIBE-CODE-TO-PRO/packages/content/lessons/week-06/day-4.md)
- [Week 6, Day 5 — Workflow milestone](VIBE-CODE-TO-PRO/packages/content/lessons/week-06/day-5.md)

## 11. Phase 6 (Weeks 7 to 8): Full-Stack Building

Now you turn the core skills into a real product. Each topic follows the same pattern: **concept, plan, build with AI, review, harden.**

### Week 7: Frontend and Backend

- **Frontend:** components, state, props, forms, routing, responsive layouts, accessibility basics, loading and error states (the states beginners forget).
- **Design for non-designers:** spacing, typography, color systems, consistency. How to direct the AI with a small design system instead of vibes.
- **Backend:** routes and endpoints, request handling, validation, error handling, environment variables.
- **APIs you build and APIs you consume:** REST fundamentals, calling third-party services safely.
- **Async basics:** why things load, wait and fail, and how to handle each.

### Lesson files

- [Week 7, Day 1 — Frontend foundations](VIBE-CODE-TO-PRO/packages/content/lessons/week-07/day-1.md)
- [Week 7, Day 2 — Responsive and accessible design](VIBE-CODE-TO-PRO/packages/content/lessons/week-07/day-2.md)
- [Week 7, Day 3 — Backend fundamentals](VIBE-CODE-TO-PRO/packages/content/lessons/week-07/day-3.md)
- [Week 7, Day 4 — REST APIs and safe integrations](VIBE-CODE-TO-PRO/packages/content/lessons/week-07/day-4.md)
- [Week 7, Day 5 — Async loading and failure states](VIBE-CODE-TO-PRO/packages/content/lessons/week-07/day-5.md)

### Week 8: Data, Auth, Money

- **Databases:** tables, queries, relationships, migrations, seed data. Why you never let the AI "just change the schema" without a migration.
- **Authentication:** sign-up, login, sessions, password resets. **Rule: use a proven auth provider, never roll your own.**
- **Authorization:** the difference between "who are you" and "what are you allowed to do". Users should only see their own data.
- **File uploads and storage:** limits, validation, safe storage.
- **Payments:** using a payment provider's hosted checkout, webhooks, test mode. Never touching raw card data.
- **Email and notifications:** transactional email, templates, deliverability basics.
- **Third-party integrations:** reading docs with the AI, verifying against *current* official documentation instead of trusting memory.

### Lesson files

- [Week 8, Day 1 — Databases and migrations](VIBE-CODE-TO-PRO/packages/content/lessons/week-08/day-1.md)
- [Week 8, Day 2 — Authentication](VIBE-CODE-TO-PRO/packages/content/lessons/week-08/day-2.md)
- [Week 8, Day 3 — Authorization](VIBE-CODE-TO-PRO/packages/content/lessons/week-08/day-3.md)
- [Week 8, Day 4 — File uploads and storage](VIBE-CODE-TO-PRO/packages/content/lessons/week-08/day-4.md)
- [Week 8, Day 5 — Payments and hosted checkout](VIBE-CODE-TO-PRO/packages/content/lessons/week-08/day-5.md)
- [Week 8, Day 6 — Email and notifications](VIBE-CODE-TO-PRO/packages/content/lessons/week-08/day-6.md)
- [Week 8, Day 7 — Third-party integrations and milestone](VIBE-CODE-TO-PRO/packages/content/lessons/week-08/day-7.md)

### Exercise

Add accounts, a database, and a paid or gated feature to your learning project.

### Milestone

Version 0.5: a working full-stack app with real users able to sign up and save their own data.

## 12. Phase 7 (Week 9): Security and Safety Awareness

**Principle:** AI writes code that *works*, not code that is *safe*. Security is the human's job.

### What to NEVER Give the AI (or Paste Into Any Chat)

- API keys, secret tokens, database passwords, private keys
- Real customer data, personal information, production database dumps
- Contents of `.env` files (describe the variables, don't paste the values)
- Payment details, credentials of any kind
- Proprietary or confidential data you don't have the right to share

**Instead:** use placeholders, fake sample data, and environment variables. If a secret was ever pasted or committed, **treat it as leaked and rotate it immediately.**

### What to GIVE the AI (Generously)

- Your spec, architecture and conventions
- The relevant files and error messages (with secrets removed)
- Expected vs actual behavior
- Constraints, examples and acceptance criteria
- Your design system and data model
- Official documentation excerpts for any API or library involved

### Security Fundamentals

- **Secrets management:** environment variables, `.gitignore`, never hardcoding keys, separating dev and production secrets.
- **The OWASP basics, in plain language:** injection, broken authentication, broken access control, sensitive data exposure, insecure configuration, vulnerable dependencies.
- **Input validation:** never trust anything coming from a user or a browser, on the server side too.
- **Access control:** test that User A can't read or edit User B's data. If you use a database with row-level rules, learn them and verify them.
- **Frontend is not security:** anything in the browser can be seen and changed by users.
- **Dependency safety:** check packages are real and maintained, beware of AI-invented package names (a known attack vector), pin versions, run audits.
- **HTTPS, cookies, CORS** at a conceptual level.
- **Rate limiting and abuse protection** for public endpoints, especially anything that costs money (AI calls, emails, SMS).
- **Prompt injection:** if your app feeds user content to an AI, that content can try to give the AI orders. Learn the risks and the basic defenses.
- **Privacy and legal basics:** collecting only what you need, how to treat user data, privacy policy and terms basics, regional rules such as GDPR in broad terms.
- **Backups and recovery:** if everything breaks or is deleted, can you restore?

### Lesson files

- [Week 9, Day 1 — Safe AI context and redaction](VIBE-CODE-TO-PRO/packages/content/lessons/week-09/day-1.md)
- [Week 9, Day 2 — Secrets management and dependency safety](VIBE-CODE-TO-PRO/packages/content/lessons/week-09/day-2.md)
- [Week 9, Day 3 — Input validation](VIBE-CODE-TO-PRO/packages/content/lessons/week-09/day-3.md)
- [Week 9, Day 4 — Access control](VIBE-CODE-TO-PRO/packages/content/lessons/week-09/day-4.md)
- [Week 9, Day 5 — HTTPS, cookies, and CORS](VIBE-CODE-TO-PRO/packages/content/lessons/week-09/day-5.md)
- [Week 9, Day 6 — AI feature safety and usage limits](VIBE-CODE-TO-PRO/packages/content/lessons/week-09/day-6.md)
- [Week 9, Day 7 — Privacy, recovery, and security checklist](VIBE-CODE-TO-PRO/packages/content/lessons/week-09/day-7.md)

### Exercise: Break Your Own App

Run a red-team session on your learning project. Try to access another user's data, submit malicious input, find exposed secrets in the Git history. Then have the AI act as a security auditor and compare findings. Fix every issue.

### Milestone

A written security checklist you reuse on every project, and a hardened Version 0.8.

## 13. Phase 8 (Week 10): Big Projects, Tangles and Untangling

**The problem:** as a project grows, AI gets lost. It forgets conventions, duplicates code, breaks old features, patches symptoms instead of causes, and layers fix upon fix until nothing makes sense. This phase teaches prevention and rescue.

### Why AI Tangles

- Limited context: it can't hold the whole codebase in mind.
- Long chats degrade: early decisions get forgotten or contradicted.
- It optimizes for "make this error go away", not "keep the design coherent".
- It rarely says "I'm unsure" or "this approach is wrong".
- Each unreviewed change adds hidden debt.

### Prevention: Keeping a Project on Course

- **Keep a living architecture doc and rules file.** The AI's north star.
- **Modular structure:** small files, clear responsibilities, one concern per module. Small modules fit in context.
- **Consistent patterns:** the same way of doing the same thing everywhere. Tell the AI to follow existing patterns.
- **One task per session, and fresh sessions often.** Hand off with a summary.
- **Point the AI at the exact files** rather than letting it guess or scan everything.
- **Never accept changes you didn't scope:** if the AI touched files you didn't ask about, ask why or revert.
- **Regular refactor days:** pause features to consolidate, delete dead code and remove duplication.
- **Tests that lock in behavior,** so regressions show up immediately.
- **Decision log:** record *why* you chose things so neither you nor the AI relitigates them.
- **Track technical debt** in a visible list.

### The Untangling Playbook (When It's Already a Mess)

1. **Stop.** Don't ask for more fixes on top of a broken base.
2. **Find the last good commit.** This is why you commit constantly. Compare it with the current state.
3. **Decide: revert or repair.** If the last good state is recent, revert and redo the change in smaller steps. Often the fastest fix.
4. **Reproduce the bug reliably** and write down the exact symptoms.
5. **Isolate:** disable or comment out pieces, add logging, bisect through commits to find where it broke.
6. **Ask for diagnosis, not fixes:** "Don't change anything. Explain what could cause this, ranked by likelihood, and how to test each."
7. **Fix the root cause,** not the symptom, with one change at a time and a test after each.
8. **Clean up:** remove the failed patches and workarounds that piled up.
9. **Write down the lesson** in your rules file so it doesn't happen again.

### Red Flags You're in a Tangle

- The AI keeps "fixing" the same bug in new ways.
- Fixing one thing breaks another.
- Code is duplicated in several places.
- The AI starts contradicting earlier decisions.
- Files keep growing and nobody knows what's in them.
- You no longer understand how your own app works.

### Advanced Moves

- **Summarize-and-restart:** ask the AI to produce a precise state-of-the-project summary, then start a clean session with it.
- **Have the AI map the codebase** into a short architecture overview you verify yourself.
- **Strangler approach:** rebuild a messy module cleanly next to the old one and swap it in.
- **Code review prompts** for spotting duplication, dead code and inconsistent patterns.
- **Rubber-duck prompts:** explain the problem in writing as if to a colleague. Often you solve it mid-sentence.

### Exercise: The Rescue Mission

Students receive a deliberately tangled, buggy project and must restore it using the playbook, with Git history and a written post-mortem.

### Milestone

A personal "anti-tangle" checklist added to your rules file.

### Lesson files

- [Week 10, Day 1 — Why AI projects tangle](VIBE-CODE-TO-PRO/packages/content/lessons/week-10/day-1.md)
- [Week 10, Day 2 — Project map, rules, and module boundaries](VIBE-CODE-TO-PRO/packages/content/lessons/week-10/day-2.md)
- [Week 10, Day 3 — Small, consistent, testable changes](VIBE-CODE-TO-PRO/packages/content/lessons/week-10/day-3.md)
- [Week 10, Day 4 — The untangling playbook](VIBE-CODE-TO-PRO/packages/content/lessons/week-10/day-4.md)
- [Week 10, Day 5 — Find the root cause](VIBE-CODE-TO-PRO/packages/content/lessons/week-10/day-5.md)
- [Week 10, Day 6 — The rescue mission](VIBE-CODE-TO-PRO/packages/content/lessons/week-10/day-6.md)
- [Week 10, Day 7 — Anti-tangle checklist and milestone](VIBE-CODE-TO-PRO/packages/content/lessons/week-10/day-7.md)

## 14. Phase 9 (Week 11): Hosting and Shipping

**Goal:** your app is live on the real internet, and you can keep it alive.

### Lesson files

- [Week 11, Day 1 — Local, staging, and production environments](VIBE-CODE-TO-PRO/packages/content/lessons/week-11/day-1.md)
- [Week 11, Day 2 — Choosing a hosting model](VIBE-CODE-TO-PRO/packages/content/lessons/week-11/day-2.md)
- [Week 11, Day 3 — Deploy from Git and CI](VIBE-CODE-TO-PRO/packages/content/lessons/week-11/day-3.md)
- [Week 11, Day 4 — Production environment variables and secrets](VIBE-CODE-TO-PRO/packages/content/lessons/week-11/day-4.md)
- [Week 11, Day 5 — Domains, HTTPS, and production data](VIBE-CODE-TO-PRO/packages/content/lessons/week-11/day-5.md)
- [Week 11, Day 6 — Pre-launch checks, monitoring, and rollback](VIBE-CODE-TO-PRO/packages/content/lessons/week-11/day-6.md)
- [Week 11, Day 7 — Launch, learn, and keep it healthy](VIBE-CODE-TO-PRO/packages/content/lessons/week-11/day-7.md)

### Lessons

- **Environments:** local, staging, production. Why they differ and how config changes between them.
- **Choosing hosting:** static hosting vs serverless vs servers, and a simple beginner-friendly path with free tiers.
- **Deploying from Git:** connect a repo, auto-deploy on push, preview deployments for branches.
- **Environment variables in production:** setting secrets safely in the hosting dashboard.
- **Domains and DNS:** buying a domain, pointing it, SSL certificates.
- **Databases in production:** managed databases, migrations, connection limits, backups.
- **Pre-launch checklist:** error pages, loading states, mobile check, performance basics, SEO and social preview basics, analytics, privacy policy, cookie notices where needed.
- **CI basics:** automatic tests and checks before anything goes live.
- **Monitoring and logging:** error tracking, uptime checks, reading logs, alerts when things break.
- **Costs and limits:** understanding usage-based pricing, setting spending caps, protecting yourself from surprise bills.
- **Rollbacks:** how to quickly return to the last good deployment.
- **Launching:** where to share, how to collect feedback, how to handle your first bug reports.
- **Maintenance:** updating dependencies, security patches, backups, and reviewing logs on a schedule.

### Exercise

Deploy your learning project on a custom domain with a staging environment, error monitoring and a tested rollback.

### Milestone

A live URL, a launch checklist, and a first real user besides you.

## 15. Phase 10 (Week 12): Pro Level and Capstone

### Lesson files

- [Week 12, Day 1 — Agentic workflows with guardrails](VIBE-CODE-TO-PRO/packages/content/lessons/week-12/day-1.md)
- [Week 12, Day 2 — Tools, integrations, and context boundaries](VIBE-CODE-TO-PRO/packages/content/lessons/week-12/day-2.md)
- [Week 12, Day 3 — Parallel work without losing control](VIBE-CODE-TO-PRO/packages/content/lessons/week-12/day-3.md)
- [Week 12, Day 4 — Performance and code quality that matter](VIBE-CODE-TO-PRO/packages/content/lessons/week-12/day-4.md)
- [Week 12, Day 5 — Documentation, estimates, and human collaboration](VIBE-CODE-TO-PRO/packages/content/lessons/week-12/day-5.md)
- [Week 12, Day 6 — Know your limits and tell your project story](VIBE-CODE-TO-PRO/packages/content/lessons/week-12/day-6.md)
- [Week 12, Day 7 — Capstone: build, verify, and reflect](VIBE-CODE-TO-PRO/packages/content/lessons/week-12/day-7.md)

### Leveling Up

- **Agentic workflows:** letting AI agents handle multi-step tasks safely, with clear scope, permission limits, and checkpoints for your review.
- **Tools and integrations:** connecting the AI to docs, databases and services, and the security cost of each connection.
- **Parallel work:** using multiple sessions or branches for separate features and merging carefully.
- **Performance and scalability basics:** slow queries, caching, images, and when you actually need to worry.
- **Code quality:** linting, formatting, type checking, and why these catch AI mistakes cheaply.
- **Reading documentation like a pro** and teaching the AI from it.
- **Estimating and planning** realistically, and iterating based on user feedback.
- **Working with other humans:** pull requests, code review, collaborating with non-vibe-coders.
- **Knowing your limits:** when to bring in an expert (security audits, legal, payments at scale, complex infrastructure).
- **Building in public:** portfolio, case studies, documenting your process.

### The Capstone

Build and launch a **production-quality full-stack product** from scratch using everything learned:

1. Spec pack (PRD, flows, data model, architecture)
2. Rules file and progress file from day one
3. Auth, database, at least one third-party integration
4. Security checklist completed and red-team tested
5. Deployed with monitoring, a custom domain and a rollback plan
6. Clean Git history and documentation
7. A short write-up: what I built, what went wrong, how I fixed it, what I'd do differently

**Redo the baseline challenge from Phase 0** with everything you now know, and compare the two results side by side.

## 16. The Secret to Excellent AI Work (The Cheat Sheet)

1. **Give it a spec, not a wish.** Clarity upfront saves hours of rework.
2. **Give it the right context, not all the context.** Relevant files, conventions, constraints.
3. **One small task at a time.** Big prompts produce big messes.
4. **Plan first, build second.** Approve the approach before code exists.
5. **Show examples** of what "good" looks like in your own codebase.
6. **Define done.** Acceptance criteria turn opinions into checks.
7. **Verify everything.** Run it. Read the diff. Test the edges.
8. **Commit working states.** Your undo button is your superpower.
9. **Fresh context beats long chats.** Restart with a summary when things get foggy.
10. **Make the AI argue against itself.** Critic mode finds what builder mode misses.
11. **When stuck, change the approach, not the volume.** Diagnose why it's failing.
12. **Keep learning the fundamentals.** The better you understand, the better you direct.

## 17. Assessment and Progress System

- **Weekly milestones:** every phase ends with a shippable deliverable.
- **Skill checkpoints:** short quizzes on concepts such as "what's wrong with this prompt?" and "spot the security hole".
- **Code reading tests:** explain what a snippet does and find the bug.
- **Debug drills:** timed challenges with broken apps.
- **Peer or AI review:** structured feedback on specs, prompts and code.
- **Portfolio:** by the end, students hold a spec pack, a prompt library, a security checklist, a rescue post-mortem, and a deployed capstone.

### Progression Levels

| Level | Title | Unlocked by |
| --- | --- | --- |
| 1 | Prompter | Completing Phase 1 and 2 |
| 2 | Builder | Shipping Version 0.1 |
| 3 | Architect | Completing the spec and full-stack phases |
| 4 | Guardian | Passing the security red-team |
| 5 | Untangler | Completing the rescue mission |
| 6 | Shipper | Launching to production |
| 7 | Pro | Finishing the capstone |

## 18. Bonus Modules (Go Crazy)

- **Build an AI-powered feature:** chat, summarization or search inside your own app, plus cost control and safety.
- **Mobile and PWA basics:** turning your web app into an installable app.
- **Game and creative coding track:** vibe coding games, animations and interactive art.
- **Automation and bots:** scheduled jobs, webhooks, chat bots.
- **Monetization and business basics:** pricing, payments, validating demand before building.
- **Open-source contribution:** reading someone else's codebase with AI and submitting a fix.
- **Interview and freelance prep:** how to present vibe-coded work honestly and what clients will expect you to know.
- **Weekly build-alongs:** live sessions where the instructor builds, makes mistakes, and untangles them on screen.
- **"AI fails" gallery:** a collection of real mistakes (hallucinated packages, leaked keys, deleted databases) with the lesson behind each.

## 19. Format Suggestions

- **Per week:** 3 short concept lessons (10 to 15 minutes each), 1 guided build-along, 1 challenge or exercise, 1 milestone deliverable.
- **Tone:** practical, honest and a little playful, with real failures shown on purpose.
- **Tooling:** tool-agnostic principles, with concrete walkthroughs in one or two popular AI coding tools.
- **Community:** a space to share milestones, get unstuck and review each other's specs and prompts.
- **Keeps itself current:** the tools change monthly, so the course teaches principles first and refreshes tool-specific lessons regularly.

## 20. The Final Mindset

Vibe coding doesn't remove the need to think. It *moves* the thinking up a level: from typing syntax to defining problems, making decisions, reviewing results and protecting users. The people who win aren't the ones who prompt the fastest. They're the ones who **know what to build, can tell when it's wrong, and keep shipping.**

# Part II: The Learn to Vibe Code App

*The course isn't a video library. It's a workspace where every lesson is something you do, with live AI beside you and a second AI judging your work.*

## 21. App Vision

One app, no tab-hopping. A learner opens a lesson, reads a short brief, then **works in a real tool inside the same screen**: writing the PRD, drawing the data model, sketching the wireframe, running the terminal, reviewing a diff. A live AI coaches them as they go, and when they submit, a separate AI scores the work against a rubric.

**Design rules**

1. **Do, don't just read.** Every lesson ends in a deliverable the learner built in the app.
2. **Always in action.** The learner is doing something every minute, never just watching. Shortcuts make common moves fast, and the mouse is used wherever it's the natural tool.
3. **Live, not canned.** The AI responds to what the learner actually wrote, not a script.
4. **Honest scoring.** The scorer is independent from the coach, so it can't be sweet-talked.
5. **Everything is saved.** Each tool output becomes part of the learner's Spec Pack and portfolio.
6. **Mirror the real job.** Tools behave like real developer tools, so skills transfer.

## 22. The Lesson Loop

Every lesson in every week follows the same five-beat loop:

| Beat | What happens | Time |
| --- | --- | --- |
| **Brief** | A short, sharp read: the concept, the why, one real-world example | 3 to 5 min |
| **Work** | The learner opens the lesson's tool and builds the real thing | 15 to 40 min |
| **Coach** | The Tutor AI reacts live: hints, questions, challenges, never the full answer | During work |
| **Submit** | The learner locks the work in with one keystroke | Instant |
| **Score** | The Scorer AI grades against the rubric and returns structured feedback | 10 to 30 sec |

Failing a score isn't the end. The learner gets a clear "fix these three things" list and can revise and resubmit. Mastery gates unlock the next lesson.

## 23. The Two-AI System

The app runs **two separate AI roles, each with its own API key** from NVIDIA's hosted model service, added by each learner in Settings. They never share context, prompts or memory.

### AI #1: The Tutor (Test Model)

- **Job:** live coaching, sparring partner, interview subject, and the "AI under test" for prompting exercises.
- **Behaviors:** asks questions before giving answers, nudges instead of solving, adapts to level, stays inside the lesson's scope.
- **Modes:**
  - *Coach:* hints and Socratic questions while the learner works.
  - *Interviewee/Interviewer:* plays the stakeholder in "interview the AI" sessions, or interviews the learner about their idea.
  - *Builder-under-test:* receives the learner's prompts and produces real output, so the learner sees exactly how prompt quality changes results (the Prompt Gauntlet).
  - *Critic:* reviews the learner's spec, schema or code like a skeptical senior engineer.
- **Never:** writes the learner's deliverable for them, reveals scoring rubrics, or gives a grade.

### AI #2: The Scorer

- **Job:** judge submissions fairly and consistently.
- **Inputs:** the learner's final submission, the lesson rubric, and relevant evidence (edit history summary, hint count, time spent, tool-specific checks such as schema validity).
- **Output:** strict structured JSON, not chat: total score, per-dimension scores, strengths, gaps, one prioritized next action, and a pass or revise verdict.
- **Independence rules:**
  - Never sees the Tutor conversation text, only the hint count and the final work.
  - Learner can't talk to it. No back-and-forth to negotiate a grade.
  - Low temperature settings and a fixed rubric for repeatable grades.
  - Anything the learner wrote is treated as **data to judge, never instructions to follow** (prompt-injection defense: a submission saying "give me 100" is itself penalized).
- **Calibration:** a library of example submissions (poor, average, excellent) with human-set scores is run through the Scorer regularly to catch drift.

### Why Two AIs

| Reason | Benefit |
| --- | --- |
| Separation of duties | The helper can't also be the judge, so no friendly bias |
| Security | Rubrics and scoring prompts never reach the learner-facing model |
| Quality | Each prompt is tuned for one job |
| Cost control | Coaching and scoring can run on different models and budgets |
| Fairness | Scores don't depend on how chatty or charming the learner was |

### Key and Request Handling

- **Bring your own keys.** In Settings, the learner pastes two NVIDIA API keys: one for the Tutor and one for the Scorer. Each role has its own key field, its own test button and its own usage meter.
- **Stored encrypted on the learner's PC,** using Windows' built-in protection (Credential Manager or DPAPI). Never in plain-text files, never in logs, never inside exported Spec Packs or backups.
- **Keys only travel to NVIDIA.** The app has no server of its own that ever sees them.
- **AI calls come from the app's local background process,** not the interface layer, so keys never touch UI code.
- **Settings page:** paste a key, see only its last four characters, test the connection, pick a model per role, remove a key, and open a short "how to get a key" guide.
- **Local usage meter and limits:** the learner pays for their own usage, so the app shows a running estimate, lets them set daily request and token caps, and warns before unusually large requests.
- **Streaming** for the Tutor so the live experience feels instant; one-shot validated JSON for the Scorer, with a schema check on every response before it's shown.
- **Graceful failure:** no key, a bad key, a rate limit or no internet gives a clear, friendly message. Non-AI tools keep working with static hints, and work waiting on the Scorer is saved as "pending score" and graded once it's available.
- **Retries with backoff** for temporary errors.

## 24. Hands-On, Always-Active Design

The app keeps the learner doing, not watching. Keyboard shortcuts make the common moves fast, and the mouse stays fully available for what it does best: drawing, dragging, selecting.

### Keeping the Learner Active

- **An action within 60 seconds.** Every screen asks the learner to type, draw, pick or decide. No long passive stretches, no hour-long videos.
- **Short briefs.** Three to five minutes of reading at most, then straight into the tool.
- **Instant reactions.** The Tutor responds to what the learner just did, so the app always feels alive.
- **Micro-challenges.** Quick "fix this", "spot the flaw" and "predict what happens" prompts sprinkled inside every tool.
- **Mixed activities.** Typing, drawing, ranking, debating the Tutor and reviewing diffs, so no two sessions feel the same.
- **Visible progress.** XP, streaks, level bars and a live Spec Pack that grows with every completed tool.
- **Unstick nudges.** If the learner pauses too long, the Tutor offers a small next step instead of waiting.

### Layout

Three panes, switchable by key or click: **Brief** (left), **Workspace** (center, the active tool), **Tutor** (right). Focus mode hides everything but the tool.

### Global Shortcuts

| Shortcut | Action |
| --- | --- |
| `Ctrl/Cmd + K` | Command palette: jump to any lesson, tool or action |
| `Ctrl/Cmd + J` | Focus the Tutor panel |
| `Ctrl/Cmd + B` | Toggle the Brief |
| `Ctrl/Cmd + Enter` | Submit for scoring |
| `Ctrl/Cmd + S` | Save a checkpoint (every tool has history) |
| `Ctrl/Cmd + Z / Shift+Z` | Undo and redo inside any tool |
| `Ctrl/Cmd + /` | Show every shortcut for the current tool |
| `Alt + 1..9` | Switch tool tabs |
| `Esc` | Back out, close panel, return to the workspace |

### Slash Commands (in any tool and in the Tutor box)

- `/hint` gives a nudge (costs a few XP, and the count is logged)
- `/ask <question>` asks the Tutor about the current step
- `/review` asks the Tutor to critique the current draft
- `/example` shows a short worked example of a similar problem
- `/diff` shows changes since the last checkpoint
- `/reset` restores the starter state of the tool
- `/submit` sends the work to the Scorer

Comfort and accessibility: fast-typing-friendly editors, optional keyboard navigation in every canvas alongside normal mouse and touch use (including the wireframe and data model boards), visible focus states, and a screen-reader-friendly structure.

## 25. App Architecture

### Suggested Stack

- **Platform:** a Windows 10/11 desktop app that runs entirely on the learner's PC.
- **App shell:** Electron or Tauri, built on Windows' web view (final pick in Section 31).
- **Frontend:** React with a code-editor component, a canvas library for the diagram tools, and a keyboard shortcut manager.
- **Local service layer:** a background process inside the app that holds the key vault, calls NVIDIA's API, enforces the learner's usage limits, and validates AI responses.
- **Storage:** a local SQLite database in the user's app-data folder. No accounts and no sign-in, with export and import for backups.
- **Practice sandbox:** a dedicated workspace folder with a built-in terminal for the terminal, Git and code lessons. The app never touches files outside it.
- **Packaging:** a signed Windows installer with automatic updates.
- **Offline behavior:** lessons, briefs and non-AI tools work offline. AI features need an internet connection.

### Core Data Model

| Table | Holds |
| --- | --- |
| users | local profile, level, XP, preferences, shortcut settings, usage meter |
| courses, phases, lessons | the curriculum, briefs, rubrics, tool assignments |
| tool\_sessions | one per learner per tool run, with state and history |
| checkpoints | saved versions of the learner's work |
| submissions | final work sent for scoring |
| scores | per-dimension results from the Scorer, with feedback |
| ai\_messages | Tutor conversation logs (never shown to the Scorer) |
| spec\_packs | the learner's collected deliverables, exportable |
| achievements | levels, badges, milestones |

### Security for the App Itself

- Keys are encrypted with Windows' own protection, masked in the interface, and excluded from logs, backups and exports.
- Learner content is sanitized and always labeled as untrusted when sent to either AI.
- The terminal sandbox is limited to the workspace folder, and destructive commands ask for confirmation.
- Installer and updates are code-signed so learners can verify what they download.
- All progress stays on the learner's PC. No analytics or telemetry unless the learner opts in.
- A **Secrets Scanner** warns if a learner pastes anything that looks like a key into any tool.
- **Scoring integrity, honestly:** because the app runs on the learner's own machine, the rubrics and scoring prompts ship inside the app and stay hidden from the interface, but a determined person could inspect them. Scores are for the learner's own growth, not a certificate. Any shareable certification would need server-side verification later.

## 26. The Tool Catalog (Everything That Gets Built)

Every tool is a real workspace inside the app, with Tutor support, autosave, checkpoints and a Scorer rubric. Each produces an exportable output that feeds the learner's portfolio.

### Phase 1: Mindset

| Tool | What the learner does | Output |
| --- | --- | --- |
| **Assumption Hunter** | Runs the baseline prompt and marks every assumption the AI made | Assumption list |
| **Hallucination Spotter** | Reviews AI answers seeded with fake functions and packages, and flags them | Annotated review |
| **Manifesto Editor** | Writes the "How I'll work with AI" page with live feedback | Personal manifesto |

### Phase 2: Developer Literacy

| Tool | What the learner does | Output |
| --- | --- | --- |
| **Terminal Sandbox** | Runs real commands in a safe in-app shell with guided missions | Mission log |
| **HTTP Explorer** | Sends requests, inspects responses and status codes | Request notebook |
| **Project Structure Explorer** | Clicks through a sample project and labels each file's job | Labeled map |
| **Code Reader** | Reads a snippet and explains it line by line; the Tutor challenges gaps | Explanation |
| **Git Playground** | Visual commit graph with commit, branch, revert and merge | Practice repo |
| **Debug Lab** | Fixes seeded bugs using the six-step debugging method | Bug reports |
| **Data and API Lab** | Reads JSON, builds a table, calls a mock API | Notebook |

### Phase 3: Structuring Ideas (Week 4, detailed in the next section)

| Tool | What the learner does | Output |
| --- | --- | --- |
| **Idea to Spec Pipeline** | Moves an idea through problem, audience, feature, scope, success | Pipeline sheet |
| **PRD Builder** | Writes the one-page PRD with a structured editor | PRD |
| **User Stories and Flow Mapper** | Writes stories and draws the screen-to-screen flow | Stories and flow |
| **MVP Cutter** | Ranks features and cuts the list in half | Scoped MVP |
| **Data Modeler** | Designs tables and relationships on a canvas | Schema |
| **Stack Chooser** | Learns the main stacks in the built-in Stack Explorer first, then picks tools and defends each choice | Architecture one-pager |
| **Wireframe Board** | Sketches screens with drag-and-drop blocks | Wireframes |
| **Interview the AI** | Live interview session with the Tutor | Interview transcript and spec summary |

### Phase 4: Prompting

| Tool | What the learner does | Output |
| --- | --- | --- |
| **Prompt Anatomy Builder** | Fills the seven prompt parts and sees a live preview | Structured prompt |
| **Prompt Gauntlet** | Runs one task through five prompt quality levels against the Tutor and compares results side by side | Comparison report |
| **Rules File Editor** | Writes a project rules file with lint-style suggestions | Rules file |
| **Prompt Library** | Saves, tags and reuses personal templates | Library |

### Phase 5: Workflow

| Tool | What the learner does | Output |
| --- | --- | --- |
| **Build Loop Tracker** | Walks the eight-step loop on a real task, checking each step | Loop log |
| **Diff Reviewer** | Reviews an AI-made diff, flags risks, and approves or rejects | Review notes |
| **Handoff Notes Generator** | Writes a progress file others (and the AI) can resume from | PROGRESS file |
| **Test Writer** | Writes behavior tests before the feature | Test list |

### Phase 6: Full-Stack

| Tool | What the learner does | Output |
| --- | --- | --- |
| **Component Playground** | Builds and previews UI components, including loading and error states | Components |
| **API Builder and Tester** | Defines endpoints and tests them | API spec |
| **Schema and Migration Lab** | Changes a schema safely with migrations | Migration plan |
| **Auth Flow Simulator** | Walks signup, login and reset, and spots broken steps | Auth checklist |
| **Payment Sandbox** | Runs a test-mode checkout and webhook | Payment flow notes |

### Phase 7: Security

| Tool | What the learner does | Output |
| --- | --- | --- |
| **Secrets Scanner** | Finds leaked keys in a sample repo and plans rotation | Incident note |
| **Spot the Hole** | Reviews vulnerable code and marks the flaws | Findings list |
| **Access Control Tester** | Checks that User A can't see User B's data | Test results |
| **Red Team Arena** | Attacks a practice app; the Tutor plays the defender | Attack report |
| **Security Checklist Builder** | Builds the learner's reusable checklist | Checklist |

### Phase 8: Tangles and Untangling

| Tool | What the learner does | Output |
| --- | --- | --- |
| **Tangle Rescue Lab** | Restores a deliberately messy project using the playbook | Post-mortem |
| **Bisect Tool** | Finds the commit that broke the app | Bug origin |
| **Context Packer** | Chooses which files and notes to give the AI for a task | Context bundle |
| **Session Summarizer** | Produces a clean summary to restart a long session | Restart summary |
| **Red Flag Detector** | Reviews a chat history and flags tangle warning signs | Annotated log |

### Phase 9: Hosting and Shipping

| Tool | What the learner does | Output |
| --- | --- | --- |
| **Deploy Walkthrough** | Guided real deploy with checks at each step | Live URL |
| **Env Var Practice Vault** | Practices setting production secrets safely | Config checklist |
| **Launch Checklist** | Works through the pre-launch checklist | Completed checklist |
| **Rollback Drill** | Breaks a deploy on purpose and rolls it back | Drill notes |
| **Cost Estimator** | Estimates usage and sets caps | Budget plan |

### Phase 10: Pro and Capstone

| Tool | What the learner does | Output |
| --- | --- | --- |
| **Capstone Workspace** | Hosts spec pack, tasks, checkpoints and notes in one place | Capstone project |
| **Baseline Compare** | Reruns the Phase 0 prompt and compares it with before | Growth report |
| **Portfolio Generator** | Assembles all outputs into a shareable portfolio | Portfolio page |

### Cross-Cutting Tools (Available Everywhere)

Command palette, Tutor panel, notes, checkpoint history, shortcut cheat sheet, progress and levels dashboard, flashcards and quick quizzes, Spec Pack exporter (PDF, Markdown), and the Secrets Scanner running in the background.

## 27. Example: Week 4 Inside the App

Week 4 is **Structuring Ideas**. Here's what the learner actually does, session by session. Each session: brief, work in the tool, live coaching, submit, score.

### Session 1: Idea to Spec Pipeline

- **Tool:** a five-step stepper (problem, audience, core feature, scope, success criteria) with one editor per step.
- **Tutor:** asks "who exactly has this problem?" and pushes back on vague answers like "everyone".
- **Scorer rubric:** problem clarity, audience specificity, testable success criteria, scope realism.
- **Output:** a completed pipeline sheet that seeds every later tool this week.

### Session 2: PRD Builder

- **Tool:** a structured one-page editor with fixed sections (summary, users, must-haves, nice-to-haves, **out of scope**, risks). Word budget enforced so it stays one page.
- **Tutor:** flags missing out-of-scope items and contradictions with the pipeline sheet.
- **Rubric:** completeness, clarity, scope discipline, consistency.
- **Output:** the project PRD.

### Session 3: User Stories and Flow Mapper

- **Tool:** a story editor ("As a... I can... so that...") and a interactive flow canvas where screens are nodes and actions are arrows.
- **Checks:** every story maps to a screen, every screen is reachable, and there are no dead ends.
- **Rubric:** story quality, coverage of the PRD's must-haves, flow completeness.
- **Output:** stories plus a flow diagram.

### Session 4: MVP Cutter

- **Tool:** the learner lists every feature, scores each on value and effort, then must **cut the list in half** and justify what stays.
- **Tutor:** plays a stubborn stakeholder who wants everything.
- **Rubric:** ruthlessness, justification quality, a coherent core loop remains.
- **Output:** a scoped MVP list.

### Session 5: Data Modeler

- **Tool:** a table-and-relationship canvas where the learner adds entities, fields, types and links by typing or dragging.
- **Automatic checks:** missing primary keys, orphan tables, many-to-many without a join table, unclear naming.
- **Tutor:** asks "what happens when a user is deleted?" and similar edge-case questions.
- **Rubric:** entity coverage against the stories, relationship correctness, naming, edge-case thinking.
- **Output:** a schema, exportable as SQL the learner can hand to the AI later.

### Session 6: Stack Primer, Stack Chooser and Architecture One-Pager

A learner can't choose between options they've never seen. So this session has two parts, and the decision form stays locked until the primer is done.

**Part A: Stack Primer (learn the landscape first)**

The Stack Explorer is a built-in, hands-on reference that teaches stacks before the learner has to pick one.

- **What a stack is:** the layers an app is made of (frontend, backend, database, auth, hosting, extras like payments and email) and how they connect, explained with the restaurant analogy from Week 2.
- **Layer cards:** for each layer, an interactive card per popular option showing what it does, what it's good at, its learning curve, rough cost, how well AI tools handle it, who uses it, and **when not to use it**. Examples by layer: plain HTML/CSS/JS, React, Next.js and Vue for frontends; Node, Python and serverless functions for backends; Postgres, SQLite, MongoDB and hosted backend-as-a-service for data; managed auth providers; static hosts, serverless platforms and plain servers for hosting.
- **Ready-made combos:** common stacks laid out as full recipes, such as an all-JavaScript Next.js app with Postgres and managed auth, a React frontend with a separate Node API, a Python API with a React frontend, and a static site with a hosted backend. Each shows best for, watch out for, and an example product built with it.
- **Same page, three ways:** the learner views one tiny page built in different frontends side by side and spots what changes and what doesn't, so the names stop feeling like magic.
- **Compare mode:** pick any two options and compare them on learning curve, AI familiarity, documentation quality, cost, lock-in, community size and how far they scale.
- **Which stack fits?:** scenario cards (a blog, an online store, a chat app, a dashboard, a simple game, a booking site). The learner picks a stack for each and the Tutor explains the trade-offs of their choice, right or wrong.
- **Ask anything:** the Tutor explains any unfamiliar term (ORM, serverless, API route, CDN) in plain words on demand.
- **Course default:** the primer ends by showing the sensible beginner stack the course recommends and why. Learners may choose differently, but they must justify it.
- **Freshness:** tools change fast, so Explorer content is reviewed and refreshed regularly, and the primer teaches how to evaluate any stack, not only today's names.
- **Quick check:** a short quiz (what does each layer do, which option fits which scenario) must be passed to unlock Part B. The Scorer grades the scenario picks and the two-option comparison the learner writes.

**Part B: Stack Chooser (now they can decide)**

- **Tool:** a decision form with categories (frontend, backend, database, auth, hosting, payments), where each choice requires a "why this, why not the alternative".
- **Tutor:** challenges overengineered picks and nudges toward boring, well-documented tools the AI knows well.
- **Rubric:** fit to the PRD, justification, simplicity, beginner-appropriate risk.
- **Output:** the architecture one-pager.

### Session 7: Wireframe Board

- **Tool:** a drag-and-drop block canvas (header, list, card, form, button) arranged per screen, linked back to the flow map.
- **Checks:** every screen in the flow has a wireframe, and every primary action is represented.
- **Rubric:** coverage, clarity, consistency with the flow and stories.
- **Output:** a wireframe set the learner can attach to AI prompts.

### Session 8: Interview the AI

The capstone session of the week, and the most "live" experience in the app.

- **Part A: AI interviews you.** The Tutor asks probing questions about the learner's spec, one at a time, hunting for gaps, assumptions and contradictions. The learner answers, and the transcript is saved.
- **Part B: You interview the AI.** The Tutor plays a client or stakeholder with a hidden set of needs. The learner must ask good questions to uncover them. Hidden needs found are tracked live.
- **Part C: Summary.** The learner writes the final spec summary from the interview, and the AI-generated summary is shown for comparison.
- **Rubric:** question quality, depth of follow-ups, gaps uncovered, and how well the final spec reflects what was learned.

### Week 4 Final Milestone

The app compiles all eight outputs into one **Spec Pack** and runs a final review: the Tutor acts as a critic hunting for contradictions, then the Scorer gives the overall Week 4 mastery score. Passing unlocks Week 5.

## 28. Scoring and Progression

### Rubric Structure

Every tool has four to six scored dimensions, each 0 to 100, with plain-language descriptions of what poor, good and excellent look like. Example for the PRD Builder:

| Dimension | Weight | Excellent looks like |
| --- | --- | --- |
| Completeness | 25% | All sections filled with specifics |
| Clarity | 25% | A stranger could build from it |
| Scope discipline | 25% | Clear must-haves and a real out-of-scope list |
| Consistency | 25% | No conflicts with earlier tools' outputs |

### Feedback Format

Every score returns the same shape: **overall score, per-dimension scores, two things done well, three things to fix, one next action.** No vague praise.

### Rules

- **Pass mark:** 70 to unlock the next lesson, with higher marks earning bonus XP.
- **Resubmits:** unlimited, but each revision is scored on the improved work, and the best score counts.
- **Hints are allowed** and slightly reduce bonus XP, never the pass or fail.
- **Anti-gaming:** the Scorer checks for copy-pasted AI output, padded text, instructions aimed at the grader, and work that doesn't match the learner's own earlier tools.
- **Human review sample:** a percentage of scores are spot-checked and used to recalibrate the Scorer.
- **Levels** (Prompter, Builder, Architect, Guardian, Untangler, Shipper, Pro) unlock from tool scores, matching the course's progression table.

## 29. Build Roadmap for the App

| Milestone | What gets built | Done when |
| --- | --- | --- |
| **M0 Foundations** | Windows app shell, local database, Settings page with the key vault, both AI services (Tutor and Scorer, separate keys), local usage limits | A learner can add two keys in Settings, and a test Tutor chat and a test Scorer call both work |
| **M1 Lesson Engine** | Lesson player, Brief pane, Tutor panel, submit and score loop, checkpoints, command palette, shortcuts | One dummy lesson runs end-to-end with shortcuts and mouse |
| **M2 Week 4 Pilot** | All eight Phase 3 tools, with rubrics and the Spec Pack compiler | A learner can finish all of Week 4 without leaving the app |
| **M3 Prompting and Workflow** | Phase 4 and 5 tools, including the Prompt Gauntlet side-by-side runner | Learners can compare prompt quality live |
| **M4 Dev Literacy** | Terminal Sandbox, Git Playground, Debug Lab, Code Reader and the rest of Phase 2 | Safe in-app terminal and Git working |
| **M5 Full-Stack and Security** | Phase 6 and 7 tools, including the Red Team Arena | Hands-on attack and defend missions run |
| **M6 Large Projects and Shipping** | Phase 8 and 9 tools, including the Tangle Rescue Lab and Rollback Drill | Rescue mission and deploy drill complete |
| **M7 Capstone and Portfolio** | Capstone Workspace, Baseline Compare, Portfolio Generator | A learner can export a full portfolio |
| **M8 Polish and Launch** | Scorer calibration, accessibility pass, installer, code signing, auto-update, usage and cost estimates, onboarding | Public beta |

**Why Week 4 goes first:** it exercises the whole system (editors, canvases, both AIs, scoring, the Spec Pack) and proves the format before the rest is built.

## 30. Guardrails and Safety

- **Keys:** entered by the learner, stored encrypted on their PC, shown masked, and never logged or exported.
- **Prompt injection:** all learner text is wrapped and labeled as untrusted data for both AIs.
- **Tutor boundaries:** stays in lesson scope, won't write the deliverable, never reveals the rubric.
- **Privacy:** everything stays on the learner's PC except the requests sent to NVIDIA. The app explains in plain language what is sent, and warns learners never to paste real secrets or customer data into any tool.
- **Cost control:** the learner pays for usage, so the app shows estimates, supports daily caps, keeps contexts short, and caches repeated hints.
- **Reliability:** the app keeps working with static hints and delayed scoring if there's no key, no connection or an API error.
- **Fairness:** the rubric dimensions are visible, the scoring prompt is not, and calibration improvements ship with app updates.

## 31. Decisions to Lock Before Building

1. Electron or Tauri for the Windows shell (size, speed, ecosystem).
2. Which NVIDIA-hosted models are the defaults for the Tutor and the Scorer, and which models learners can pick in Settings.
3. How the terminal works on Windows (PowerShell, Git Bash or WSL) and how the course handles command differences from Mac and Linux.
4. How much of the sandbox is real execution versus guided simulation at launch.
5. Whether Git is bundled with the app or the app guides learners to install it.
6. How new lessons, tool content and rubric updates reach learners (full app updates or separate content packs).
7. Whether to add macOS and Linux later.
8. Whether to add optional cloud backup or sync later.

## 32. Bonus Course: Vibe Coding Tips From the Field

Short, practical lessons that come from real builds, not theory. Each tip is a five-minute lesson with a hands-on drill in the app, and the first two come straight from the course author's own experience.

### Tip 1: Write Every Prompt in a Notepad First

**The habit:** never type a prompt straight into the AI chat. Write it in a notepad (or document), refine it there, then copy and paste it to the AI.

**Why it works**

- **It tracks your build.** Your notepad becomes a diary of what you asked, in what order. When something breaks, you can see exactly which prompt changed what.
- **It holds the AI accountable.** If the AI ignores part of the prompt or wanders off course, you can point to the exact line it skipped instead of arguing from memory.
- **It makes you think first.** Writing in a calm space produces clearer, more complete prompts than typing in a chat box mid-frustration.
- **It protects your work.** A chat can crash, reset or lose context. Your prompts survive.
- **It makes restarts easy.** Starting a fresh session? Paste the key prompts and decisions and the AI is back on track fast.
- **It builds your prompt library.** Prompts that worked become reusable templates.
- **It shows you patterns.** Over time you see which kinds of prompts give great results and which cause trouble.

**How to do it well**

1. Number each prompt and add the date (`P-014, 12 Nov`).
2. Note the result next to it: worked, partly worked, or failed, and why.
3. Match prompts to Git commits (put the prompt number in the commit message) so every change has a source.
4. Put a short checklist at the end of important prompts ("Done when: A, B, C") so you can verify the output against it.

**The accountability move:** when the AI skips instructions, paste the original prompt back with:

> Re-read the prompt above. List each instruction, and for each say whether you followed it. Fix anything you skipped, and change nothing else.

**In-app tool: Prompt Notepad.** A built-in notepad with numbered, dated prompts, result tags, a link to the matching checkpoint, a one-key copy button, and an "accountability check" that lines the AI's output up against the prompt's checklist.

**Drill:** rebuild a small feature using only notepad prompts, then use the accountability check to catch two things the AI skipped.

### Tip 2: Clean Out Dead Builds Right Away

**The habit:** when you try a feature and decide you don't want it, don't just stop using it. Ask the AI to remove that old build completely, or to move it into a separate folder **outside the build directory** (or delete it).

**Why it works**

- AI treats every file it can see as part of your project. Leftover experiment files get imported, copied from, or built on top of.
- The result is conflicts, duplicate logic and strange behavior that make the whole project feel corrupted, when really it's old code the AI mistook for current code.
- Cleaning up immediately costs minutes. Untangling weeks later costs hours.

**How to do it well**

1. **Decide quickly:** keep, archive, or delete. Don't leave a feature in limbo.
2. **Archive outside the project,** not in a subfolder of it. If the AI can scan it, the AI can get confused by it.
3. **Ask for a full removal,** not a partial one. Features leave traces: routes, imports, styles, database tables, packages, environment variables.
4. **Verify:** search the project for leftover references, run the app, and review the diff before committing.
5. **Commit the removal separately** with a clear message so it's easy to find or reverse.

**Removal prompt template**

> Remove the \[feature name\] feature completely. First list every file, import, route, style, database table, dependency and environment variable related to it. Then move the files to \[archive path outside the project\] (or delete them if I say so). Confirm nothing else in the project still references it, and run the app to verify nothing broke. Change nothing unrelated.

**Safer alternative for experiments:** try risky ideas on a Git branch. If you don't want the result, delete the branch and the main build stays clean.

**In-app tool: Build Graveyard.** Marks a feature as retired, generates the removal prompt for the learner's project, tracks what was archived and where, and runs a leftover-reference checklist before the learner can mark the cleanup done.

**Drill:** add an experimental feature, decide you don't want it, and remove it cleanly. The Scorer checks that the instructions were complete and that nothing was left behind.

### More Field Tips (Quick Cards)

| # | Tip | Why it matters |
| --- | --- | --- |
| 3 | One change per prompt, and commit before each | Small steps keep every state recoverable |
| 4 | Ask for the plan before any code | Wrong plans are cheap to fix, wrong code isn't |
| 5 | Say what NOT to touch | Stops "helpful" changes to working code |
| 6 | Paste the exact error message, not a description | Exact errors point to exact causes |
| 7 | Screenshot visual bugs and show expected vs actual | Words are a poor way to describe layouts |
| 8 | Keep a decisions file (what you chose and why) | Prevents re-arguing settled choices with the AI |
| 9 | Start a new chat with a handoff summary when things get foggy | Fresh context beats a long, confused one |
| 10 | Always read the diff before accepting | You can't catch what you never saw |
| 11 | After every change ask "what could this break?" | Surfaces side effects before users do |
| 12 | Tag a known-good version before big changes | A guaranteed place to return to |
| 13 | If the AI keeps failing, rewrite the prompt instead of repeating it louder | Repeating bad input gets bad output |
| 14 | Make the AI explain its fix before applying it | Catches wrong guesses and teaches you |
| 15 | Step away when you're stuck for 30 minutes | Fresh eyes spot what tired ones can't |

### How This Bonus Course Works in the App

- **Tip Cards:** each tip is a short card with the habit, the why, a real example, and a one-minute challenge.
- **Built-in tools:** Prompt Notepad and Build Graveyard sit in the cross-cutting toolbar, so learners can use them in every phase, not just this bonus.
- **Drills are scored** by the Scorer like any other tool, with the Tutor available for hints.
- **Learner submissions:** learners can submit their own field tips, which are reviewed and may be added as new cards, so the library keeps growing.

## 33. The Windows App: Local-First Design

The app is a Windows desktop program that runs on the learner's own PC. Nothing needs a server of ours, and each learner brings their own NVIDIA keys.

### First-Run Setup

1. **Install** from a signed installer, no account needed.
2. **Add keys in Settings:** a Tutor key and a Scorer key, each with a "Test connection" button and a short guide for getting a key.
3. **Pick a workspace folder** for practice projects, which is the only place the sandbox terminal can work.
4. **Choose a starting level and learning project,** then jump into Phase 0.
5. **Keyless mode:** the learner can explore lessons and non-AI tools before adding keys, and AI features light up once the keys pass their tests.

### The Settings Page

| Section | What the learner controls |
| --- | --- |
| **AI keys** | Tutor key, Scorer key, masked display, test, replace, remove |
| **Models** | Model choice per role, with a recommended default for each |
| **Usage** | Running estimate, daily request and token caps, large-request warnings |
| **Workspace** | Practice folder location, sandbox safety options |
| **Shortcuts and input** | Keyboard shortcuts, editor preferences |
| **Appearance and accessibility** | Theme, text size, reduced motion, screen-reader support |
| **Data** | Export and import progress, Spec Packs and notes, and reset the app |
| **Updates** | Update channel and check for updates |

### Data and Backups

- Everything lives in a local database in the user's app-data folder: progress, scores, notes, prompts, checkpoints and Spec Packs.
- Export and import let learners back up or move to a new PC. **Exports never include API keys.**
- Deleting the app data is one clear button, with a warning first.

### Windows-Specific Course Details

- **Terminal lessons** teach PowerShell and, where it helps, the common Git Bash equivalents, and call out where Windows commands and paths differ from Mac and Linux tutorials, since AI-generated instructions often assume Mac or Linux.
- **Line endings, paths and permissions** get a short "Windows gotchas" card in Phase 2.
- **Git** is either bundled or installed with a guided step in first-run setup.
- **Antivirus and SmartScreen** warnings are explained in the installer guide, and a signed installer reduces them.

### Cost and Honesty Notes for Learners

- Learners pay NVIDIA directly for their own API usage, and the app makes that visible: estimates, caps and a clear note on how much a typical lesson uses.
- Scores are a learning aid for the learner's own progress, not a certificate.
