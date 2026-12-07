# Spec Pack plan (v2): every tool its own experience

Status: **draft for owner approval** (2026-12-07). Replaces `docs/spec-pack-labs-plan.md`. Short on purpose: worker agents expand each tool into a build brief after approval. `reference/course-plan.md` stays the course and app vision; where its tool catalog (sections 26 and 27) differs, this plan wins.

## 1. The problem

All 35 tools sit in the same Learn → Workspace → Review and score shell, most workspaces are a form or a checklist, and every repeat shows the same exercise. A learner meets one pattern 35 times, and a second round teaches nothing new.

## 2. Rules for every tool

1. **A real-world feel.** Each tool imitates the real thing it teaches (a terminal, a Git graph, a code review, a Figma-like canvas, a client call), not a form about it.
2. **Its own session format.** The shell adapts to the tool. Formats (section 3) replace the single 3-step template; the brief and score stay but are not the main event.
3. **Replay is new every time.** Every tool has a **case bank** (different apps, clients, codebases, bugs) plus **twists**, so round 2 and round 3 are different problems:
   - _Case draw_: each round draws an unseen case from 8 to 12 per tool (seeded, never the last one).
   - _Twist_: a mid-round change (the client changes their mind, a new bug lands, a requirement is cut).
   - _Tiers_: Level 1 → 3. Passing a level unlocks a harder one (less scaffolding, more noise, a timer, or a constraint).
   - _Mode_: **Practice case** (fictional project) → **Your project** (the learner's own Spec Pack) → **Challenge** (timed or constrained).
4. **The learner does the work.** Local checks act as margin notes. The Guide coaches in a persona that fits the tool (stubborn stakeholder, skeptical reviewer, confused user, attacker) and never writes the answer.
5. **Visible progress inside the tool.** Missions, streaks, a case log ("6 cases solved, best 92"), and the output saved to the portfolio.
6. **Score what the tool saves.** Every rubric grades the saved work only, case-aware.

## 3. Session formats

| Format        | Feel                                                 | Used by                                                        |
| ------------- | ---------------------------------------------------- | -------------------------------------------------------------- |
| **Mission**   | Guided objectives inside a live simulated tool       | Terminal, Git, HTTP, Data/API, Deploy                          |
| **Case file** | Investigate a dossier, mark findings, file a verdict | Assumption, Hallucination, Debug, Diff, Secrets, Spot the Hole |
| **Studio**    | Build an artifact on a canvas or document            | PRD, Flow, Data Modeler, Wireframe, Rules, Manifesto           |
| **Role-play** | Live conversation with a persona with hidden goals   | Interviews, MVP Cutter stakeholder, Red Team                   |
| **Drill**     | Fast rounds, instant feedback, streaks               | Code Reader, Prompt Anatomy, Stack quiz                        |
| **Arena**     | Head-to-head comparison or attack/defend             | Prompt Gauntlet, Stack Chooser, Access Control                 |

## 4. Per tool (one paragraph each; workers expand)

### AI foundations

- **Assumption Hunter** (Case file). Each case is a vague request plus an AI build log (a to-do app, a booking site, a game). The learner highlights silent choices straight in the AI's answer text, then rewrites the prompt so a second, simulated answer has fewer assumptions. Twist: a "confident" answer that hides its choices in code. Replay: new request and answer each round; tiers hide more assumptions in less obvious places.
- **Hallucination Spotter** (Case file). Realistic AI chat transcripts and code with seeded fakes (packages, methods, APIs, citations). The learner flags a suspect, then "verifies" it in a simulated registry, docs and REPL panel before ruling real or fake. Score: right verdicts and the right verification method. Replay: case bank across JS, Python and docs answers; tiers mix in real-but-obscure items.
- **Manifesto Editor** (Studio). A living document that grows: each week adds a prompt from that week's lessons ("what did you change your mind about?"). A lint panel flags vague rules ("be careful"). Replay: versioned, so the learner sees how the manifesto evolves over time.

### Web and terminal

- **Terminal Sandbox** (Mission). Built. Add case bank (different practice folders and tasks per round), tiers (no hints; timed), and a "fix the broken setup" twist.
- **HTTP Explorer** (Mission). A Postman-like client against a simulated API: method, URL, headers, body, and a response pane with status codes. Missions: fetch, create, a 401, a 404, a 500. Replay: different fake APIs (weather, shop, notes) and a twist where the API changes version.
- **Project Structure Explorer** (Case file). A VS Code-like file tree of a sample repo. The learner labels each file's job and answers "where would you change X?" by clicking the file. Replay: different repos (Next.js, Express, Python); tiers add misleading names.
- **Code Reader** (Drill). A line-by-line trace: predict the output or the next value before stepping. Short rounds with a streak. Replay: snippet bank by difficulty; a "spot the line that fails" variant.

### Git, debugging and data

- **Git Playground** (Mission). Built. Add case bank (merge conflicts, a lost commit, a bad revert), tiers and a "teammate pushed first" twist.
- **Debug Lab** (Case file). A small running app (simulated) with a seeded bug, a console, logs and a test runner. The learner walks the six-step method: reproduce, isolate, hypothesise, change, verify, write the bug report. Replay: bug bank (off-by-one, async, state, null); tiers add red herrings.
- **Data and API Lab** (Mission). A JSON viewer, a table builder and a mock API console: parse, shape, filter and call. Replay: different datasets; a twist where the API returns a malformed or paginated response.

### Idea and requirements

- **Idea to Spec Pipeline** (Studio). Built. Add Practice case mode: a fictional client brief to spec before doing the learner's own. Twist: the Guide as a sceptical investor challenges one stage.
- **PRD Builder** (Studio). Built. Add case mode (a messy client email turned into a PRD) and a twist "the CEO adds a feature": the learner must decide where it goes.
- **User Stories and Flow Mapper** (Studio). A story editor plus a node canvas: screens are nodes, actions are arrows, and live checks find dead ends and unreachable screens. Replay: case briefs; tier 3 adds error and empty states.
- **MVP Cutter** (Role-play + Studio). A card board: score value and effort, drag half the cards to "Later". The Guide plays a stubborn stakeholder who pushes back on every cut. Replay: different feature lists and stakeholder personas.

### Data and wireframes

- **Data Modeler** (Studio). An ER canvas: tables, fields, types and relation lines; checks for missing keys, orphans and many-to-many; export to SQL. Twist: "what happens when a user is deleted?". Replay: case domains (shop, clinic, school).
- **Wireframe Board** (Studio). A drag-and-drop block canvas per screen, linked to the flow map, with a "click-through" preview mode. Replay: case flows; a twist "make it mobile".

### Technology choices

- **Stack Explorer** (Drill). Layer cards, a compare mode, and "which stack fits?" scenario cards answered in rounds. Replay: scenario bank.
- **Stack Chooser** (Arena). Pick a stack per layer, then defend it against the Guide as an over-engineering critic. Replay: different project briefs and budgets.

### Interviews and review

- **AI interview** (Role-play). The Guide interviews the learner about their spec; gaps are tracked live. Replay: different interviewer personas (CTO, designer, tester).
- **Client interview** (Role-play). A client with hidden needs; found needs light up a tracker. Replay: client bank with different hidden needs and moods.
- **Final spec summary** (Studio). Write the summary, then compare it side by side with the AI's.
- **Spec Pack review** (Case file). The Guide acts as a critic hunting contradictions across the learner's whole Spec Pack; the learner resolves each one.

### Prompting

- **Prompt Anatomy Builder** (Drill + Studio). Seven-part prompt blocks with a live preview; drill rounds give a broken prompt to repair. Replay: task bank.
- **Prompt Gauntlet** (Arena). One task, five prompt levels, outputs side by side; the learner ranks them and explains why. Replay: task bank across code, UI and data.
- **Rules File Editor** (Studio). A rules file with lint suggestions, tested against simulated AI mistakes it should prevent. Replay: different project types.
- **Prompt Library** (Studio). Save, tag and reuse templates; challenge rounds ask the learner to find and adapt the right template fast.

### Build workflow

- **Build Loop Tracker** (Mission). Walk the eight-step loop on a simulated task board; each step needs evidence. Replay: task bank; a twist where a test fails mid-loop.
- **Diff Reviewer** (Case file). A GitHub-like pull request view: comment on lines, flag risks, approve or request changes. Replay: diff bank with seeded issues; tiers make them subtler.
- **Handoff Notes Generator** (Studio). Given a messy session log, write the PROGRESS file; a "fresh agent" simulation tries to resume from it and reports what was unclear. Replay: log bank.
- **Test Writer** (Studio). Write behaviour tests before the feature; a simulated implementation runs them, including a buggy variant the tests should catch. Replay: feature bank.

### Full-stack design

- **Component Playground** (Studio). Build a component and preview its states (loading, empty, error) in a live frame. Replay: component briefs.
- **API Builder and Tester** (Studio + Mission). Define endpoints, then test them in the HTTP Explorer view. Replay: API briefs.
- **Schema and Migration Lab** (Mission). Change a live schema with migrations without losing data; a twist where production data is already there. Replay: migration bank.
- **Auth Flow Simulator** (Case file). Walk signup, login and reset in a simulated app and spot the broken step (a token leak, no rate limit). Replay: flow bank.
- **Payment Sandbox** (Mission). A test-mode checkout plus a webhook log; handle success, decline and a duplicate webhook. Replay: scenario bank.

## 5. Order of work (proposal)

1. **Shared engine first:** case bank, twists, tiers, modes and session formats in the lab shell (one worker).
2. **Upgrade the thin tools:** Hallucination Spotter, Assumption Hunter, HTTP Explorer, Project Structure Explorer, Code Reader, Debug Lab.
3. **Then by week order**, one tool per worker task. Report and launch the dev app after each, for the owner to test.

## 6. Owner decisions needed

- Approve the session formats and the replay engine (section 2.3).
- Case bank size per tool (proposed 8 to 12, 3 tiers).
- Whether Challenge mode uses timers.
