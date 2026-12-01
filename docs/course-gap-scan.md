# Vibely Curriculum Gap Scan and Lesson-to-Tool Map

## Summary

- **Areas thin:** 7; **areas missing:** 2.
- **Tool problems:** 54 map entries checked: 47 `unmentioned`, 2 `unlock timing`, 4 `never reused`, 1 `none`, and 0 `no intro`. Several exact concepts are taught by another name, but the report below separates conceptual coverage from named tool bridges.
- **Top 3 recommendations:**
  1. Add a shipped-app verification and observability lesson: teach logs, basic metrics, rollback, and a real user smoke test after Week 11.
  2. Add an AI-assisted testing and debugging practice: require reproduction, a focused test, the smallest fix, and a diff review after Week 6.
  3. Add named bridges for the highest-use tools—**Git Playground**, **Debug Lab**, **Test Writer**, **Checkpoint history**, **Prompt Notepad**, and **Secrets Scanner**—at lessons where they are already unlocked.

This branch contains 80 lesson files. The task's 84-lesson target is therefore represented as 80 inventoried lessons plus four absent files: `week-06/day-6.md`, `week-06/day-7.md`, `week-07/day-6.md`, and `week-07/day-7.md`.

# Part 1

## Lesson inventory

| Week | Day | Title                                                                                  | One-line summary                                                                 |
| ---- | --- | -------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------- |
| 1    | 1   | How AI Coding Tools Actually Work                                                      | Explains what AI coding tools can and cannot do and how to direct them.          |
| 1    | 2   | The Magic Wand Fallacy                                                                 | Rejects asking for finished software and introduces controlled collaboration.    |
| 1    | 3   | What AI Is Great At, and What It's Bad At                                              | Compares useful AI strengths with unreliable or weak outputs.                    |
| 1    | 4   | Hallucinations                                                                         | Shows how unsupported claims appear and how to verify them.                      |
| 1    | 5   | The Director Mindset and the Learning Mindset                                          | Establishes the learner as director and the importance of understanding changes. |
| 1    | 6   | Exercise: The Assumption Hunter                                                        | Practices finding unstated assumptions in a feature request.                     |
| 1    | 7   | Review, Quiz and Your Manifesto                                                        | Consolidates foundations and records a personal working manifesto.               |
| 2    | 1   | How the Internet Works                                                                 | Introduces requests, responses, servers, clients, and URLs.                      |
| 2    | 2   | Frontend, Backend, and Database                                                        | Separates the three main parts of a web application.                             |
| 2    | 3   | HTML, CSS, and JavaScript as Structure, Style, and Behavior                            | Introduces the three web languages and their roles.                              |
| 2    | 4   | The Terminal (Safe, Beginner-Friendly)                                                 | Builds safe command-line awareness and basic navigation.                         |
| 2    | 5   | Files and Project Structure                                                            | Teaches project layout and finding relevant files.                               |
| 2    | 6   | Reading Code: Tracing What a File Does                                                 | Practices following code behavior from entry point to result.                    |
| 2    | 7   | Review, Quiz and Tracing a Web Project                                                 | Reviews web concepts through a project trace.                                    |
| 3    | 1   | Git and GitHub — Your Undo Button for AI Mistakes                                      | Explains commits and how version history makes experiments reversible.           |
| 3    | 2   | Debugging Fundamentals — Reading Errors, Traces, and Browser DevTools                  | Introduces errors, traces, and browser diagnostics.                              |
| 3    | 3   | The Scientific Debugging Method                                                        | Uses reproduce, isolate, hypothesize, test, fix, and confirm.                    |
| 3    | 4   | Data Basics — JSON, Arrays, Objects, and Databases                                     | Introduces structured data and database concepts.                                |
| 3    | 5   | APIs — What They Are and How to Make a Safe, Simple Request                            | Explains API requests and safe local practice.                                   |
| 3    | 6   | Package Managers and Dependencies — Reuse Code Carefully                               | Covers dependency installation, trust, and package changes.                      |
| 3    | 7   | Review, Milestone Exercise, and Multi-File Site Wrap-Up                                | Reviews Git, debugging, data, APIs, and dependencies.                            |
| 4    | 1   | From Idea to a Testable First Spec                                                     | Converts an idea into explicit acceptance criteria.                              |
| 4    | 2   | The One-Page PRD                                                                       | Builds a concise requirements document.                                          |
| 4    | 3   | User Stories and Flows — From Needs to a Clear Path                                    | Maps users, needs, stories, and interaction flows.                               |
| 4    | 4   | MVP Thinking — The Smallest Version That Proves the Idea                               | Reduces scope to a smallest useful slice.                                        |
| 4    | 5   | Data Modeling for Beginners                                                            | Designs entities, fields, relationships, and schema choices.                     |
| 4    | 6   | Architecture + Stack Choice — Plan the System and Pick Provisional Tools               | Connects requirements to architecture and technology choices.                    |
| 4    | 7   | Wireframing — Sketch Screens Before You Build                                          | Practices rough screen and interface planning.                                   |
| 5    | 1   | Interview the AI                                                                       | Uses guided questions to expose missing requirements.                            |
| 5    | 2   | Assembling and Reviewing Your Spec Pack                                                | Reviews and combines requirements artifacts.                                     |
| 5    | 3   | The Anatomy of an Excellent Prompt — Clear Communication, Not Clever Tricks            | Builds prompts with context, constraints, and a done state.                      |
| 5    | 4   | Core Prompt Techniques — Plan, Scope, and Show the Work Clearly                        | Practices planning prompts and explicit scope.                                   |
| 5    | 5   | Building a Personal Reusable Prompt Library                                            | Creates reusable prompt templates and refines them.                              |
| 5    | 6   | The Prompt Gauntlet — Same Feature, Five Prompt Qualities                              | Compares prompt quality through a repeated feature task.                         |
| 5    | 7   | Prompting Mastery Milestone — Personal Prompt Library and Project Rules                | Consolidates prompt and rules-file practice.                                     |
| 6    | 1   | The Vibe Coding Build Loop                                                             | Teaches small, inspectable build iterations.                                     |
| 6    | 2   | Commits and Branches for Safe Experiments                                              | Practices commits, branches, and reversible changes.                             |
| 6    | 3   | Fresh Sessions, Handoff Notes, and Test-First Safety Nets                              | Connects checkpoints, handoff summaries, and tests.                              |
| 6    | 4   | Multiple AIs, Taking the Wheel, and Time-Boxing Stuck Loops                            | Compares tools and warns against endless AI loops.                               |
| 6    | 5   | Integration Milestone — Ship Version 0.1 with the Full Vibe Coding Workflow            | Integrates planning, building, checking, and a first release.                    |
| 7    | 1   | Front-End Component Thinking — Breaking Screens into Parts                             | Decomposes interfaces into components.                                           |
| 7    | 2   | Responsive Layouts, Accessibility Basics, and a Small Design System                    | Covers responsive layout, basic accessibility, and reuse.                        |
| 7    | 3   | Routes, Request Handling, Validation, Errors, and Environment Variables                | Covers web routes and server-safe configuration.                                 |
| 7    | 4   | REST Fundamentals and Safe Third-Party API Integration                                 | Explains REST and cautious API use.                                              |
| 7    | 5   | Async UI States — Loading, Empty, Error, and Recovery                                  | Designs predictable loading and failure states.                                  |
| 8    | 1   | Databases for Beginners — Tables, Queries, Relationships, Migrations, and Seed Data    | Introduces data storage and schema changes.                                      |
| 8    | 2   | Authentication — Sign-Up, Login, Sessions, and Password Resets                         | Explains account and session flows.                                              |
| 8    | 3   | Authorization — Who May Read or Change What                                            | Separates authentication from permissions.                                       |
| 8    | 4   | File Uploads and Storage (Limits, Validation, and Safe Storage)                        | Teaches upload limits and safe file handling.                                    |
| 8    | 5   | Payments Basics — Hosted Checkout, Webhooks, and Test Mode                             | Introduces hosted payments and webhook verification.                             |
| 8    | 6   | Email and Notifications — Transactional Messages, Templates, and Deliverability Basics | Covers generated messages and delivery safety.                                   |
| 8    | 7   | Third-Party Integrations and the Full-Stack Milestone                                  | Combines integrations in a full-stack milestone.                                 |
| 9    | 1   | Safe AI Context — What Never to Share and How to Redact                                | Defines safe context and redaction practices.                                    |
| 9    | 2   | Secrets Management and Dependency Safety                                               | Separates secrets from code and reviews dependency risk.                         |
| 9    | 3   | Input Validation — Trust the Server, Not the Browser                                   | Establishes server-side validation.                                              |
| 9    | 4   | Access Control — Who Can See and Change What?                                          | Applies permissions and boundary checks.                                         |
| 9    | 5   | HTTPS, Cookies, and CORS in Plain Language                                             | Covers transport and browser boundaries.                                         |
| 9    | 6   | AI Features, Untrusted Content, and Usage Limits                                       | Addresses AI abuse, usage limits, and untrusted output.                          |
| 9    | 7   | Privacy, Recovery, and Your Security Checklist                                         | Reviews privacy, recovery, and security practices.                               |
| 10   | 1   | Why AI Projects Tangle                                                                 | Identifies scope drift and accumulated complexity.                               |
| 10   | 2   | Prevent Tangles with Project Rules and a Map                                           | Uses rules and a project map for focused context.                                |
| 10   | 3   | Keep Changes Small, Consistent, and Testable                                           | Requires small, cohesive changes with tests.                                     |
| 10   | 4   | The Untangling Playbook — Stop, Compare, Decide                                        | Provides a stop-compare-decide recovery workflow.                                |
| 10   | 5   | Find the Root Cause Before Fixing the Symptom                                          | Practices evidence-led diagnosis.                                                |
| 10   | 6   | The Rescue Mission — Untangle a Project Safely                                         | Applies rescue steps to an existing tangled project.                             |
| 10   | 7   | Your Anti-Tangle Playbook and Project Handoff                                          | Consolidates rescue and handoff practices.                                       |
| 11   | 1   | Environments — Local, Staging, and Production                                          | Explains environment stages and configuration separation.                        |
| 11   | 2   | Choose Hosting That Fits Your App                                                      | Compares hosting choices for a shipped app.                                      |
| 11   | 3   | Deploy from Git — Releases, Previews, and CI                                           | Covers deployment and repeatable release automation.                             |
| 11   | 4   | Production Environment Variables and Secrets                                           | Applies secure configuration in production.                                      |
| 11   | 5   | Domains, HTTPS, and Production Data                                                    | Covers domain setup, HTTPS, and real-data safeguards.                            |
| 11   | 6   | Pre-Launch Checks, Monitoring, and Rollback                                            | Introduces launch checks and recovery controls.                                  |
| 11   | 7   | Launch, Learn, and Keep It Healthy                                                     | Reviews launch, learning, and ongoing maintenance.                               |
| 12   | 1   | Agentic Workflows With Guardrails                                                      | Introduces multi-step agents with boundaries.                                    |
| 12   | 2   | Tools, Integrations, and Context Boundaries                                            | Reviews tool choice and controlled integration context.                          |
| 12   | 3   | Parallel Work Without Losing Control                                                   | Uses parallel work with branches and checkpoints.                                |
| 12   | 4   | Performance and Code Quality That Matter                                               | Prioritizes measurable performance and maintainability.                          |
| 12   | 5   | Documentation, Estimates, and Human Collaboration                                      | Covers estimates and collaboration artifacts.                                    |
| 12   | 6   | Know Your Limits and Tell Your Project Story                                           | Reviews escalation, ownership, and project communication.                        |
| 12   | 7   | Capstone — Build, Verify, and Reflect                                                  | Performs an end-to-end shipped-project verification.                             |

## Coverage by area

| Area                                       | Rating  | Evidence from lessons                                                                                                      |
| ------------------------------------------ | ------- | -------------------------------------------------------------------------------------------------------------------------- |
| Prompting and context management           | Covered | W1D1–D7, W5D3–D7, W10D2, W12D2.                                                                                            |
| Reviewing AI output                        | Thin    | W1D3–D4, W3D7, W6D2–D3, W12D7; no recurring structured diff-review loop.                                                   |
| Testing AI-written code                    | Thin    | W6D3 and W10D3 mention test-first safety and testable changes, but no general AI-code test strategy or repeatable rubric.  |
| Debugging with AI                          | Covered | W3D2–D3, W10D4–D6, W11D6.                                                                                                  |
| Version control and checkpoints            | Covered | W3D1, W6D2–D3, W10D6, W12D3.                                                                                               |
| Security and secrets                       | Covered | W8D2–D5, W9D1–D7, W11D4–D5.                                                                                                |
| Deploying and environments                 | Covered | W11D1–D7, W12D7.                                                                                                           |
| Costs, rate limits and token budgets       | Missing | W9D6 mentions usage limits only; no cost estimates, rate-limit handling, or token-budget practice.                         |
| Working in an existing codebase            | Thin    | W10D1–D7, W12D5–D7; mainly untangling and handoff, not locating ownership and architecture first.                          |
| Accessibility                              | Thin    | W7D2 gives basics only; no keyboard, screen-reader, contrast, or repeated verification practice.                           |
| Observability                              | Missing | W11D6 says monitoring and rollback; no logs, metrics, tracing, alerts, or incident diagnosis practice.                     |
| Maintaining a shipped app                  | Thin    | W11D6–D7 and W12D4–D7 cover health and quality, but not on-call runbooks, backups, retrospectives, or maintenance cadence. |
| Choosing and switching AI tools and models | Thin    | W6D4 compares multiple AIs and W12D2 reviews tools, with little model selection or migration evidence.                     |
| Collaboration and handoff                  | Thin    | W6D3, W10D7, W12D5; handoff exists, but ownership, PR review, and asynchronous handoff are underdeveloped.                 |

## Candidate topics

| ID      | Title                                              | Why it matters                                                                                                | Evidence                                                                                     | Suggested placement  | Related tool                                      |
| ------- | -------------------------------------------------- | ------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------- | -------------------- | ------------------------------------------------- |
| TOPIC-1 | **Logs, alerts, and incident diagnosis**           | A shipped app needs evidence before changes; this prevents guessing and supports rollback.                    | Observability: missing; W11D6 and W11D7 mention monitoring and health without an exercise.   | Week 11, after day 7 | Spec Pack: none                                   |
| TOPIC-2 | **Test an AI-written change**                      | Learners need a repeatable before/after test for generated code.                                              | Testing: thin; W6D3, W10D3, W12D7 provide test ideas but no dedicated workflow.              | Week 6, after day 5  | **Test Writer**                                   |
| TOPIC-3 | **Read and repair an existing codebase**           | Safe changes in existing projects require mapping ownership, data, tests, and boundaries before editing.      | Existing codebase: thin; W10D1–D7 teach untangling without a first-read checklist.           | Week 10, after day 7 | **Diff Reviewer**, **Project Structure Explorer** |
| TOPIC-4 | **AI costs, rate limits, and token budgets**       | Operational spend and provider limits are easy to overlook until a feature fails or becomes expensive.        | Costs: missing; W9D6 mentions usage limits only.                                             | Week 9, after day 7  | No dedicated tool                                 |
| TOPIC-5 | **Accessibility verification for AI-generated UI** | Catching only basic semantics is insufficient for real screens; keyboard and screen-reader checks are needed. | Accessibility: thin; W7D2 is the only dedicated basic coverage.                              | Week 7, after day 5  | No dedicated tool                                 |
| TOPIC-6 | **Maintain, back up, and retire a shipped app**    | Maintenance includes operational data, backups, recovery drills, and removal of stale features.               | Maintenance: thin; W11D6–D7 and W10D6 cover only part of the lifecycle.                      | Week 11, after day 7 | **Build Graveyard**                               |
| TOPIC-7 | **Choose and switch AI tools by task**             | Learners need evidence-based model and tool selection instead of treating every provider as interchangeable.  | Model switching: thin; W6D4 and W12D2 cover using and choosing tools, not a decision matrix. | Week 12, after day 2 | No dedicated tool                                 |
| TOPIC-8 | **Human collaboration and handoff**                | Async handoff needs exact decisions, open risks, test evidence, and a clear owner.                            | Collaboration: thin; W6D3 and W12D5 provide partial coverage.                                | Week 12, after day 5 | **Handoff Notes Generator**                       |

# Part 2

## COURSE_TOOL_TABS

| Entry              | Unlock point    | Introducing lesson                                                        | Reuse lessons                        | Problem class | Suggested bridge                                                                                          |
| ------------------ | --------------- | ------------------------------------------------------------------------- | ------------------------------------ | ------------- | --------------------------------------------------------------------------------------------------------- |
| Checkpoint history | W6D3            | W6D2–W6D3 (concept is introduced, exact tab label is not)                 | W10D6, W12D3                         | unmentioned   | Add a plain-text direction in W6D3 to open **Checkpoint history** and save or compare a known-good state. |
| Prompt Notepad     | W5D3            | W5D3–W5D5 (prompt practice, exact tab label is not)                       | W5D5, W6D3                           | unmentioned   | Add to W5D3 practice: open **Prompt Notepad** and save the prompt plus a done checklist.                  |
| Build Graveyard    | W10D6           | W10D6 (concept; exact tab label is not)                                   | W10D7                                | unmentioned   | Add to W10D6 practice: open **Build Graveyard** to plan removal of a retired build or feature.            |
| Spec Pack          | Always unlocked | W4D1–W5D2 / W5D7 (conceptual Spec Pack work)                              | W5D2, W8D7, W12D7                    | unmentioned   | Add exact **Spec Pack** directions in W5D2 and reuse in W8D7 before the final spec review.                |
| Secrets Scanner    | W9D2            | W9D1–W9D2                                                                 | W9D7, W11D4                          | unmentioned   | Add to W9D2 practice: open **Secrets Scanner** after redacting a context sample.                          |
| Notes              | Always unlocked | W1D7 / W5D7 (notes and personal rules)                                    | W1D1–W12D7 where learners take notes | unmentioned   | Add a short W1D7 direction: open **Notes** to save the personal manifesto.                                |
| Flashcards         | W1D7            | W1D7 (review)                                                             | W5D7, W12D7                          | unmentioned   | Add to W1D7: open **Flashcards** and add one fact or term to review.                                      |
| Progress           | Always unlocked | W1D7 / W6D5 / W12D7 (milestones)                                          | W6D5, W12D7                          | unmentioned   | Add plain-text progress checks after W6D5 and W12D7; direct learners to **Progress**.                     |
| Field tips         | Always unlocked | W4D1 / W6D2 / W10D2 (individual field tips are unlocked at those lessons) | W10D3–W10D5                          | unmentioned   | In W10D2 and W10D5, name **Field tips** and link the relevant principle to the task.                      |

## Spec Pack phases

| Phase                 | Unlock point | Introducing lesson | Reuse lessons          | Problem class | Suggested bridge                                                                                    |
| --------------------- | ------------ | ------------------ | ---------------------- | ------------- | --------------------------------------------------------------------------------------------------- |
| AI foundations        | W1D7         | W1D1–W1D7          | W5D7, W12D1            | unmentioned   | After W1D7, name the **AI foundations** phase and direct learners to reopen it before new requests. |
| Web & terminal        | W3D7         | W2D1–W2D7          | W7D1–W7D5              | unmentioned   | In W3D7, name **Web & terminal** and reuse it when checking project structure.                      |
| Git, debugging & data | W3D7         | W3D1–W3D6          | W6D2–W6D3, W10D3–W10D5 | unmentioned   | In W3D7, direct learners to **Git, debugging & data** as the combined practice area.                |
| Idea & requirements   | W4D7         | W4D1–W4D6          | W5D1–W5D2              | unmentioned   | In W4D7, direct learners to **Idea & requirements** before writing the final spec.                  |
| Data & wireframes     | W4D7         | W4D5–W4D7          | W7D1, W8D1             | unmentioned   | In W4D7, reuse **Data & wireframes** for the screen and data design.                                |
| Technology choices    | W4D7         | W4D6–W4D7          | W7D3, W8D7, W11D2      | unmentioned   | In W4D7, point learners to **Technology choices** for a provisional stack.                          |
| Interviews & review   | W5D2         | W5D1–W5D2          | W5D7, W12D7            | unmentioned   | In W5D2, name **Interviews & review** for the final Spec Pack review.                               |
| Prompting             | W5D7         | W5D3–W5D6          | W6D1, W9D1, W12D1      | unmentioned   | In W5D7, direct learners to **Prompting** for reusable templates and rules.                         |
| Build workflow        | W6D5         | W6D1–W6D4          | W10D3, W11D3, W12D3    | unmentioned   | In W6D5, use **Build workflow** to check the complete build loop.                                   |
| Full-stack design     | W8D7         | W7D1–W8D6          | W11D1, W12D7           | unmentioned   | In W8D7, open **Full-stack design** to assemble the implementation map.                             |

## Spec Pack tools

| Tool                         | Unlock point (phase)         | Introducing lesson | Reuse lessons      | Problem class                | Suggested bridge                                                                                            |
| ---------------------------- | ---------------------------- | ------------------ | ------------------ | ---------------------------- | ----------------------------------------------------------------------------------------------------------- |
| Assumption Hunter            | W1D7 (AI foundations)        | W1D6–W1D7          | W4D1, W5D1         | unlock timing / never reused | W1D6 is too early for this W1D7-unlocked tool; after unlocking, add one W1D7 reuse practice and exact name. |
| Hallucination Spotter        | W1D7 (AI foundations)        | W1D4–W1D7          | W10D5              | unlock timing                | W1D4 is too early for this W1D7-unlocked tool; add practice only at W1D7 or later.                          |
| Manifesto Editor             | W1D7 (AI foundations)        | W1D5–W1D7          | W6D3, W12D7        | unmentioned                  | In W1D7, open **Manifesto Editor** to save the personal directive.                                          |
| Terminal Sandbox             | W3D7 (Web & terminal)        | W2D4–W2D7          | W3D1, W11D3        | unmentioned                  | In W3D7, use **Terminal Sandbox** only for a safe command sequence.                                         |
| HTTP Explorer                | W3D7 (Web & terminal)        | W2D1, W7D3–W7D4    | W8D7               | unmentioned                  | In W3D7, open **HTTP Explorer** and inspect one request and response.                                       |
| Project Structure Explorer   | W3D7 (Web & terminal)        | W2D5–W2D6          | W10D2, W10D6       | unmentioned                  | In W3D7, map one project with **Project Structure Explorer**.                                               |
| Code Reader                  | W3D7 (Web & terminal)        | W2D6–W2D7          | W10D4, W10D5       | unmentioned                  | Reuse **Code Reader** in W10D5 to locate the smallest failing path.                                         |
| Git Playground               | W3D7 (Git, debugging & data) | W3D1, W6D2         | W6D3, W10D6, W12D3 | unmentioned                  | At W3D7, bridge **Git Playground** to branch, commit, revert, and merge practice.                           |
| Debug Lab                    | W3D7 (Git, debugging & data) | W3D2–W3D3          | W10D4–W10D5        | unmentioned                  | At W3D7, use **Debug Lab** for reproduce-isolate-hypothesis-test practice.                                  |
| Data and API Lab             | W3D7 (Git, debugging & data) | W3D4–W3D5          | W7D4, W8D1         | unmentioned                  | At W3D7, open **Data and API Lab** to inspect JSON and a mock API limit.                                    |
| Idea to Spec Pipeline        | W4D7 (Idea & requirements)   | W4D1–W4D4          | W5D1–W5D2          | unmentioned                  | In W4D7, open **Idea to Spec Pipeline** to turn the idea into a spec.                                       |
| One-page PRD Builder         | W4D7 (Idea & requirements)   | W4D2               | W5D2               | unmentioned                  | In W4D7, direct learners to **One-page PRD Builder** for the PRD output.                                    |
| User Stories and Flow Mapper | W4D7 (Idea & requirements)   | W4D3               | W5D1–W5D2          | unmentioned                  | In W4D7, reuse **User Stories and Flow Mapper** for the key flow.                                           |
| MVP Cutter                   | W4D7 (Idea & requirements)   | W4D4               | W6D5, W12D7        | unmentioned                  | In W4D7, open **MVP Cutter** and remove one nonessential scope item.                                        |
| Data Modeler                 | W4D7 (Data & wireframes)     | W4D5               | W8D1               | unmentioned                  | In W4D7, open **Data Modeler** for entities and relationships.                                              |
| Wireframe Board              | W4D7 (Data & wireframes)     | W4D7               | W7D1, W8D7         | unmentioned                  | In W4D7, use **Wireframe Board** for the main screen sketch.                                                |
| Stack Explorer               | W4D7 (Technology choices)    | W4D6               | W7D3, W11D2        | unmentioned                  | In W4D7, open **Stack Explorer** before choosing technologies.                                              |
| Stack Chooser                | W4D7 (Technology choices)    | W4D6               | W11D2              | unmentioned                  | In W4D7, use **Stack Chooser** to state one reason for each choice.                                         |
| AI interview                 | W5D2 (Interviews & review)   | W5D1               | W5D2               | never reused                 | It is named around W5D1–W5D2 but should be reused in W12D7 for a final requirements review.                 |
| Client interview             | W5D2 (Interviews & review)   | W5D1               | W5D2               | unmentioned                  | In W5D2, use **Client interview** to turn one answer into an acceptance criterion.                          |
| Final spec summary           | W5D2 (Interviews & review)   | W5D2               | W12D7              | unmentioned                  | In W5D2, open **Final spec summary** for the assembled spec.                                                |
| Spec Pack review             | W5D2 (Interviews & review)   | W5D2               | W8D7, W12D7        | unmentioned                  | In W5D2, use **Spec Pack review** to check gaps before building.                                            |
| Prompt Anatomy Builder       | W5D7 (Prompting)             | W5D3               | W5D4, W6D1         | unmentioned                  | In W5D7, open **Prompt Anatomy Builder** and refine one prompt.                                             |
| Prompt Gauntlet              | W5D7 (Prompting)             | W5D6               | W6D1               | never reused                 | The exact title appears in W5D6; add a reuse line in W6D1 or W12D1.                                         |
| Rules File Editor            | W5D7 (Prompting)             | W5D7               | W10D2, W12D1       | unmentioned                  | In W5D7, open **Rules File Editor** to save the project rules.                                              |
| Prompt Library               | W5D7 (Prompting)             | W5D5               | W6D1, W9D1, W12D1  | never reused                 | The exact title appears in W5D5–W5D7, but later conceptual reuse should name **Prompt Library** again.      |
| Build Loop Tracker           | W6D5 (Build workflow)        | W6D1, W6D5         | W11D3, W12D7       | unmentioned                  | In W6D5, open **Build Loop Tracker** for plan-check-fix-cycle evidence.                                     |
| Diff Reviewer                | W6D5 (Build workflow)        | W6D2, W6D5         | W10D3, W12D7       | unmentioned                  | In W6D5, open **Diff Reviewer** and reject one unrelated change.                                            |
| Handoff Notes Generator      | W6D5 (Build workflow)        | W6D3               | W10D7, W12D5       | unmentioned                  | In W6D5, open **Handoff Notes Generator** for a concise handoff.                                            |
| Test Writer                  | W6D5 (Build workflow)        | W6D3, W6D5         | W10D3, W12D7       | unmentioned                  | In W6D5, open **Test Writer** and turn acceptance criteria into tests.                                      |
| Component Playground         | W8D7 (Full-stack design)     | W7D1–W7D2          | W8D7               | unmentioned                  | In W8D7, open **Component Playground** to record the screen parts.                                          |
| API Builder and Tester       | W8D7 (Full-stack design)     | W7D3–W7D4          | W8D7               | unmentioned                  | In W8D7, open **API Builder and Tester** for one route and mock response.                                   |
| Schema and Migration Lab     | W8D7 (Full-stack design)     | W8D1               | W11D5              | unmentioned                  | In W8D7, open **Schema and Migration Lab** to plan a safe migration.                                        |
| Auth Flow Simulator          | W8D7 (Full-stack design)     | W8D2–W8D3          | W9D4               | unmentioned                  | In W8D7, open **Auth Flow Simulator** and map sign-in and authorization.                                    |
| Payment Sandbox              | W8D7 (Full-stack design)     | W8D5               | W12D7              | unmentioned                  | In W8D7, open **Payment Sandbox** for a test-only payment flow.                                             |

## Bridge approval checklist

- [x] BRIDGE-1 — Add **Prompt Notepad** directions in W5D3; target tool unlocks at W5D3.
- [x] BRIDGE-2 — Add **Assumption Hunter** reuse practice in **W1D7** (owner note: retargeted from W1D6 to W1D7, where the tool unlocks; no unlock change).
- [x] BRIDGE-3 — Add **Hallucination Spotter** practice in **W1D7** (owner note: retargeted from W1D4 to W1D7, where the tool unlocks; no unlock change).
- [x] BRIDGE-4 — Add **Manifesto Editor** practice in W1D7; target tool unlocks at W1D7.
- [x] BRIDGE-5 — Add **Git Playground** practice in W3D7; target tool unlocks at W3D7.
- [x] BRIDGE-6 — Add **Debug Lab** practice in W3D7; target tool unlocks at W3D7.
- [x] BRIDGE-7 — Add **Data and API Lab** practice in W3D7; target tool unlocks at W3D7.
- [x] BRIDGE-8 — Add **Checkpoint history** directions in W6D3; target tool unlocks at W6D3.
- [x] BRIDGE-9 — Add **Build Loop Tracker** practice in W6D5; target tool unlocks at W6D5.
- [x] BRIDGE-10 — Add **Diff Reviewer** practice in W6D5; target tool unlocks at W6D5.
- [x] BRIDGE-11 — Add **Handoff Notes Generator** practice in W6D5; target tool unlocks at W6D5.
- [x] BRIDGE-12 — Add **Test Writer** practice in W6D5; target tool unlocks at W6D5.
- [x] BRIDGE-13 — Add **Secrets Scanner** practice in W9D2; target tool unlocks at W9D2.
- [x] BRIDGE-14 — Add **Spec Pack** directions in W5D2; tool is always unlocked.
- [x] BRIDGE-15 — Add **Full-stack design** bridge to W8D7; the phase unlock point is W8D7.

## Topic approval checklist

- [x] TOPIC-1 — Logs, alerts, and incident diagnosis
- [x] TOPIC-2 — Test an AI-written change
- [x] TOPIC-3 — Read and repair an existing codebase
- [x] TOPIC-4 — AI costs, rate limits, and token budgets
- [x] TOPIC-5 — Accessibility verification for AI-generated UI
- [x] TOPIC-6 — Maintain, back up, and retire a shipped app
- [x] TOPIC-7 — Choose and switch AI tools by task
- [x] TOPIC-8 — Human collaboration and handoff

## Owner approval

Approved on 2026-12-01.

- Topics approved: TOPIC-1 to TOPIC-8 (all). Placement mechanism: option A, optional lessons inside the suggested week that never gate later lessons (see docs/decision-log.md).
- Bridges approved: BRIDGE-1 to BRIDGE-15 (all). BRIDGE-2 and BRIDGE-3 retargeted to W1D7 by owner choice. No "open tool" link was approved: bridges use plain-text directions only.
- Not approved: none.
- Lesson count correction: `main` has 80 lesson files (weeks 6 and 7 have days 1-5 only), not the 84 the plan assumed.
