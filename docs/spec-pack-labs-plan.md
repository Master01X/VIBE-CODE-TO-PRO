# Spec Pack Labs: plan

Status: **approved by the owner on 2026-12-04** (see section 6). M1 to M4 are built (31 of 35 tools are labs); the 4 interview and review tools keep their existing AI flow; M5 (personal learning) is not started.

## 1. The problem today

The Spec Pack has 10 work areas and 35 tools, but:

- **Packed together.** A work area shows all of its tools at once on one long page (for example Assumption Hunter, Hallucination Spotter and Manifesto Editor side by side). Nothing tells the learner where to start or when they are done.
- **No AI.** 31 of the 35 tools are static forms or fixed, built-in exercises. Ticking the boxes in Assumption Hunter teaches nothing new the second time; there is nobody to practise with and nothing judges the work. Only the 4 interview tools use the AI.
- **No feedback.** Except the interviews, no tool gives a score or says what was missed, so the learner cannot see progress.
- **Weak link to lessons.** Lessons now have "Open in Spec Pack" buttons, but the learner lands on a page of tools with no exercise to do and no way back to the step they came from.

## 2. What we build

### 2.1 Every tool becomes a lab with four steps

Each tool opens on **its own page** (never packed with other tools) with the same four steps:

| Step                       | What happens                                                                                                                                                                                                   | AI                              |
| -------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------- |
| **1 Learn**                | A short brief: what the skill is, why it matters, what "good" looks like, with a link to the lesson that teaches it.                                                                                           | none                            |
| **2 Practise with the AI** | A chat in the tool's role. Example: in Assumption Hunter the learner types a vague request ("build me an app") and the AI answers like a careless coding assistant, full of hidden assumptions.                | Tutor model, in a role per tool |
| **3 Your turn**            | The learner does the exercise on what the chat produced: lists the assumptions, flags the hallucinations, writes the rule, and so on. Built-in checks give instant hints where they exist.                     | none                            |
| **4 Review and score**     | The Scorer grades the attempt against the tool's rubric: a score out of 100, what was found, what was missed, and one thing to practise next. Every attempt is kept, so the learner sees their scores improve. | Scorer model                    |

The learner can repeat steps 2 to 4 as many times as they like. Each round uses a new AI answer, so the practice never repeats.

Without an AI key (or over the daily limit) the lab still works: step 2 uses a stored example answer, step 3 keeps its built-in checks, and step 4 says scoring needs a key.

### 2.2 Two kinds of tools

- **Skill labs** (Practice labs stage and most of Build it): practise a skill, scored each round. Example: Assumption Hunter.
- **Project builders** (Plan your project stage): build your own project's Spec Pack outputs (PRD, stories, MVP, data model, wireframes, stack). These keep the four steps, but step 3 is "write your output" and step 4 is an AI **critic review** that checks the output for gaps and contradictions and scores it. The output stays the learner's own work: the AI reviews, it never writes the deliverable.

### 2.3 Lesson ↔ lab hand-off

- In a lesson, the step that teaches a skill shows a **Practise it** card: "Practise in Assumption Hunter · 3 rounds".
- The lab opens in **lesson mode**: a banner shows the lesson, the goal ("3 rounds, aim for 70+") and progress (1 of 3).
- After the last round, **Back to the lesson** returns to the same lesson step. The step shows the result ("Assumption Hunter: 3 rounds, best 82"), and the practice counts towards that lesson's "done when" list.
- The learner can leave any time with **Back to the lesson** (progress is kept).

### 2.4 Personal learning from the Spec Pack menu

- The Spec Pack overview stays in three stages. Each tool card shows its best score and how many rounds were done.
- **My practice plan**: the learner picks labs to work on and a goal for each (for example "Hallucination Spotter: 5 rounds, aim for 80"). The plan sits at the top of the Spec Pack with progress bars.
- **Suggested next**: labs whose best score is under 70, or not practised for a while, are suggested.

### 2.5 Floating + button (quick actions)

A round **+** button in the bottom-right corner of every screen. It opens a small menu:

- **New note**: a pop-up to write a Notebook note (title, kind, text) and save it without leaving the screen. When opened from a lesson or a lab, the note is pre-filled with where it came from ("From Week 1 · Day 4: Hallucinations").
- Later, if wanted: **New flashcard**, **Save a prompt** (Prompt Notepad), **Create checkpoint** (in a lesson).

Keyboard: `Ctrl+Shift+N` opens New note.

## 3. Every tool, as a lab

AI roles use the existing Tutor modes where they fit; four new roles are needed (marked **new**). "Lesson" is where the tool is taught and where the **Practise it** card appears.

### Stage 1 · Practice labs

| Tool                       | Lesson | AI role in the chat                                                                                 | Your turn                                                                     | The Scorer judges                                                |
| -------------------------- | ------ | --------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------- | ---------------------------------------------------------------- |
| Assumption Hunter          | W1D6   | **new: careless assistant** (answers vague requests with hidden choices)                            | List every assumption the answer made, and the question you should have asked | Assumptions found vs. the ones planted, quality of the questions |
| Hallucination Spotter      | W1D4   | **new: careless assistant** (writes code with a planted fake package, invented method or wrong API) | Flag each line to verify and say how you would check it                       | Planted issues found, false alarms, the checks chosen            |
| Manifesto Editor           | W1D7   | coach                                                                                               | Write or revise your "how I work with AI" rules                               | Rules are specific, testable and cover safety, review and scope  |
| Terminal Sandbox           | W2D4   | coach (gives a task, explains output)                                                               | Write the safe command sequence for the task                                  | Correct, safe commands; no destructive steps                     |
| HTTP Explorer              | W2D1   | coach (shows a request/response)                                                                    | Explain the method, status, headers and what went wrong                       | Accuracy of the explanation                                      |
| Project Structure Explorer | W2D5   | coach (describes a project tree)                                                                    | Say where a feature lives and which files to touch                            | Correct files, sensible reasons                                  |
| Code Reader                | W2D6   | coach (shows a short file)                                                                          | Trace what it does, line by line                                              | Accurate trace, finds the bug or edge case                       |
| Git Playground             | W3D1   | coach (sets a Git scenario)                                                                         | Choose the commands to commit, branch, undo                                   | Right commands in the right order, nothing lost                  |
| Debug Lab                  | W3D3   | **new: bug reporter** (describes a bug, answers questions only)                                     | Reproduce, isolate, form and test a hypothesis                                | Method followed, root cause found                                |
| Data and API Lab           | W3D5   | coach (gives JSON or an API reply)                                                                  | Read the data, find the problem, design the request                           | Correct reading of the data and limits                           |

### Stage 2 · Plan your project (project builders, critic review)

| Tool                                  | Lesson | AI role in the chat                       | Your turn (writes the output) | The Scorer judges                                     |
| ------------------------------------- | ------ | ----------------------------------------- | ----------------------------- | ----------------------------------------------------- |
| Idea to Spec Pipeline                 | W4D1   | interviewer                               | Pipeline sheet                | Problem, user, outcome are clear and testable         |
| One-page PRD Builder                  | W4D2   | interviewer                               | One-page PRD                  | Goals, scope, non-goals, success measures             |
| User Stories and Flow Mapper          | W4D3   | interviewer                               | Stories and the main flow     | Stories follow the format; flow has no gaps           |
| MVP Cutter                            | W4D4   | critic                                    | Prioritised MVP list          | Smallest version that proves the idea; cuts justified |
| Data Modeler                          | W4D5   | critic                                    | Data model and schema         | Entities, relations, keys match the stories           |
| Stack Explorer / Stack Chooser        | W4D6   | coach                                     | Architecture one-pager        | Each choice has a reason tied to requirements         |
| Wireframe Board                       | W4D7   | critic                                    | Wireframe set                 | Screens cover the flow; states are drawn              |
| AI interview / Client interview       | W5D1   | interviewer / interviewee (already built) | Interview notes               | Existing interview rubrics                            |
| Final spec summary / Spec Pack review | W5D2   | summarizer / critic (already built)       | Final summary and fixes       | Existing review                                       |

### Stage 3 · Build it

| Tool                     | Lesson | AI role in the chat                                                         | Your turn                                    | The Scorer judges                                 |
| ------------------------ | ------ | --------------------------------------------------------------------------- | -------------------------------------------- | ------------------------------------------------- |
| Prompt Anatomy Builder   | W5D3   | **new: literal model** (follows the prompt exactly, shows what was missing) | Improve the prompt until the result is right | Goal, context, constraints, output format present |
| Prompt Library           | W5D5   | coach                                                                       | Save a reusable prompt template              | Reusable, has slots, states checks                |
| Prompt Gauntlet          | W5D6   | **new: literal model**                                                      | Write five versions of one prompt            | Quality ranking and the reasons                   |
| Rules File Editor        | W5D7   | critic                                                                      | Write the project rules file                 | Rules are specific and enforceable                |
| Build Loop Tracker       | W6D1   | builder-under-test                                                          | Plan one small change, check it, log it      | Small scope, check before and after               |
| Diff Reviewer            | W6D2   | builder-under-test (proposes a diff with an unrelated change)               | Accept, reject or ask for changes            | Unrelated or risky changes caught                 |
| Handoff Notes Generator  | W6D3   | critic                                                                      | Write a handoff note                         | Another person could continue from it             |
| Test Writer              | W6D3   | builder-under-test                                                          | Turn acceptance criteria into tests          | Behaviours covered, edge cases included           |
| Component Playground     | W7D1   | coach                                                                       | Break a screen into components               | Sensible parts, props and states                  |
| API Builder and Tester   | W7D3   | coach                                                                       | Design one route and its errors              | Validation, status codes, error cases             |
| Schema and Migration Lab | W8D1   | critic                                                                      | Plan a safe migration                        | No data loss, rollback planned                    |
| Auth Flow Simulator      | W8D2   | coach                                                                       | Walk sign-up, login and reset                | Secure steps, no secrets exposed                  |
| Payment Sandbox          | W8D5   | coach                                                                       | Design checkout and webhook handling         | Test mode, idempotency, failure handling          |

## 4. How it is built

Reuses what exists; no new network services, accounts or permissions.

1. **Lab shell** (one component for all tools): the four steps, the lesson-mode banner, the attempt history, the **Back to the lesson** button. Each tool provides only its brief, chat role, exercise and rubric.
2. **Chat**: the existing `SpecPackAiConversation` (already saves history per tool). The Spec Pack AI interview behaviour is not changed.
3. **New Tutor roles**: "careless assistant", "bug reporter" and "literal model" are added to the Tutor modes with strict instructions (short answers, planted issues, never reveal the answer key). The safety policy stays.
4. **Scoring**: the existing Scorer with one rubric per tool. Scores are stored per tool (best score, last five attempts) with the rest of the Spec Pack on this PC.
5. **Lesson mode**: a "practice request" carries the lesson ID and step, the number of rounds and the target score; finishing records the result in the lesson's state.
6. **Quick note**: the Notebook's note editor reused in a pop-up; the + button lives in the app frame.
7. **Usage**: each round costs one chat reply or two, and one score. The existing daily limits and usage meter apply. Lesson mode defaults to 3 rounds.

## 5. Order of work (each milestone is released and checked before the next)

| Milestone                   | Contents                                                                                                                                                  | Check                                          |
| --------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------- |
| **M1 Foundation and pilot** | Lab shell, scoring per tool, lesson mode, + button with New note; convert **AI foundations** (Assumption Hunter, Hallucination Spotter, Manifesto Editor) | Owner tries the pilot and approves the pattern |
| **M2 Practice labs**        | Web & terminal, Git, debugging & data (7 tools)                                                                                                           | Sweep test + owner check                       |
| **M3 Plan your project**    | The project builders with critic review (keep the 4 interview tools as they are)                                                                          | Sweep test + owner check                       |
| **M4 Build it**             | Prompting, Build workflow, Full-stack design (13 tools)                                                                                                   | Sweep test + owner check                       |
| **M5 Personal learning**    | My practice plan, best scores on cards, suggested next                                                                                                    | Owner check                                    |

Each milestone keeps every tool's existing saved data; nothing the learner wrote is lost.

## 6. Owner decisions (2026-12-04)

1. Four-step lab pattern approved; build M1 (foundation and the AI foundations pilot) first and stop for review.
2. All three new AI roles approved: careless assistant, bug reporter, literal model.
3. Lesson mode: 3 rounds, target 70, and finishing the practice counts towards the lesson (shown as a ticked item in its "done when" list; it does not replace the lesson score).
4. Quick actions on the + button: **New note**, **Save a prompt** and **Create checkpoint** (no New flashcard for now).
5. The existing Spec Pack AI interview conversation is reused unchanged (AGENTS.md 2.2).
