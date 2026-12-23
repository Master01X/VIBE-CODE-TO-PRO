# Week 4 · Day 3: User Stories and Flows — From Needs to a Clear Path

**Study time:** ~1.5 hrs  |  **Reading:** ~45 min  |  **Practice:** ~35 min  |  **Quiz + notes:** ~10 min

## What you'll learn today
- How to write a **user story** with a specific user/persona, a capability, and a clear benefit
- How to tell a **user goal** apart from an **implementation task**
- What **acceptance criteria** are and how to write them as observable checks (without code or a formal engineering spec)
- How to map a simple **user flow**: start state, user action, system response, next state/screen, and completion
- How to include a **happy path** and at least one relevant **alternate, empty, or error state**
- How to turn a short PRD into a small set of coherent user stories and a text-based flow map

---

## 1. Why stories and flows matter

In Week 7 so far, you have been shaping ideas: the problem, audience, goal, must-haves, out-of-scope items, and success criteria. A PRD helps you decide **what** to build and **why**. User stories and flows help you describe **who needs what** and **how they move through the product** to get it.

Without this step, teams often jump straight to screens or implementation details. That can create a product that "works" technically but does not actually help the user finish their goal.

> **Working assumption for this lesson:** we are practicing with safe fictional examples (like a made-up "Study Buddy" app). Any names, data, or situations are placeholders, not real user research findings.

---

## 2. User story structure: user, capability, benefit

A **user story** is a short statement of need written from the user's perspective. A common beginner-friendly format is:

> **As a [specific user or persona], I want [capability] so that [benefit/value].**

Each part has a job:

| Part | What it means | Question it answers |
|---|---|---|
| **User / persona** | The specific kind of person in this situation | Who needs this? |
| **Capability** | What the user wants to be able to do | What action or ability do they need? |
| **Benefit / value** | Why it matters to them | What outcome or relief do they get? |

### Example

> As a **busy student** (*persona*), I want to **save a study task with a due date** (*capability*) so that **I can remember what to do before class** (*benefit*).

Notice what this does **not** say: no database table, no button color, no framework, no algorithm. It describes a need and value.

### User goals vs implementation tasks

Beginners often accidentally write implementation tasks as stories. The difference matters:

| User goal (good story focus) | Implementation task (not a user story) | Why the difference matters |
|---|---|---|
| "I want to see today's tasks so I can decide what to do first." | "Create a dashboard component." | The goal explains value; the task is one possible way to build it. |
| "I want to reset my password so I can get back into my account." | "Add a POST endpoint for password resets." | The user cares about access, not the endpoint. |
| "I want to save a note so I don't forget an idea." | "Store notes in local storage." | Storage is a technical choice; remembering the idea is the need. |

**Quick test:** if the sentence sounds like a to-do for a developer or tool, it is probably an implementation task. If it sounds like something a user is trying to accomplish and why, it is closer to a user goal.

A story can be informed by technical constraints later, but the story itself should stay focused on user value.

---

## 3. Acceptance criteria: observable checks

A story says what is needed; **acceptance criteria** describe how you can tell the story is satisfied. For beginners, think of them as **observable checks**: things you could see, read, or verify by trying the product.

Good acceptance criteria are:
- **Specific and observable:** you can check them without guessing intent
- **Tied to the story:** they confirm the capability and value, not unrelated features
- **Beginner-friendly:** clear statements, not formal test code or engineering specifications

A simple format is a checklist of conditions:

- **Given** [a starting situation], **when** [the user does something], **then** [an observable result happens].
- Or plain checks: "The user can...", "The screen shows...", "If X is missing, the user sees..."

### Example (for the save-a-task story)

**Story:** As a busy student, I want to save a study task with a due date so that I can remember what to do before class.

**Acceptance criteria (observable checks):**
- When the user enters a task name and a due date and chooses Save, the task appears in their task list.
- The saved task shows the task name and due date the user entered.
- If the task name is left empty, the task is not saved and the user sees a clear message explaining that a task name is needed.
- After saving, the user can see confirmation that the task was added (for example, the new item visible in the list).

These are checks you can observe by using the product. They do not require code, database details, or a particular UI framework.

**Avoid vague criteria** like "works well," "is fast," or "feels easy." If you cannot observe or reasonably check it, rewrite it.

---

## 4. Simple user flows: mapping the path

A **user flow** shows the steps a user takes to complete a goal. It connects **user actions** to **system responses** so you can see the path through the product.

A simple flow can be written as a sequence of steps. For each important step, capture:

1. **Start state** – where the user is and what is true before they act
2. **User action** – what the user does
3. **System response** – what the product does or shows in response
4. **Next state/screen** – where the user ends up after that response
5. **Completion** – the point where the goal is achieved (or clearly not achieved)

### Happy path and alternate states

- **Happy path:** the expected, successful path when things go as planned.
- **Alternate / empty / error state:** a relevant variation, such as missing input, no existing data, a failed action, or a different user choice.

You do **not** need to map every possible edge case as a beginner. But you should include at least one non-happy-path state so the flow reflects real use, not just the perfect case.

### Text-based flow example (pattern)

```text
Goal: Save a study task

Start state: User is on "Today's Tasks" screen. The list may be empty.

Happy path
1. User action: Selects "Add task".
   System response: Shows the Add Task form.
   Next state: Add Task screen.
2. User action: Enters "Read chapter 2" and due date "Nov 20", then selects "Save".
   System response: Validates input, saves the task, shows confirmation.
   Next state: Today's Tasks screen with "Read chapter 2 (Nov 20)" visible.
   Completion: Task is saved and visible to the user.

Alternate state (empty required field)
1. User action: Selects "Add task".
   System response: Shows the Add Task form.
   Next state: Add Task screen.
2. User action: Leaves task name empty and selects "Save".
   System response: Does not save; shows message "Please enter a task name."
   Next state: Add Task screen with entered due date still visible (if provided) and error message shown.
   Completion: Goal not completed yet; user can correct input and try again.
```

This flow makes the conversation between user and system visible. Each action leads to a response and a next state.

---

## 5. Worked example: short PRD → stories → flow

### Short PRD (fictional example)

> **Product idea:** Study Buddy (a simple practice app concept)
>
> **Problem:** Busy students forget small study tasks because reminders are scattered.
> **Audience:** Busy students managing their own weekly study tasks (fictional placeholder audience).
> **Goal:** Help a student capture and review study tasks in one place.
> **Must-haves:** Add a task with a due date; view a list of tasks; mark a task as done.
> **Out of scope (for now):** Sharing tasks, calendar sync, notifications, accounts, AI suggestions.
> **Success criteria:** A student can add a task, see it in the list, and mark it done without confusion.

**Assumptions (labeled):** This is a fictional scenario for learning. We are assuming one student uses the app on their own device and tasks are personal. We are **not** claiming real user research; these are plausible practice assumptions.

### User stories (coherent small set)

**Story 1 — Capture a task**
> As a busy student, I want to add a study task with a due date so that I can remember what to do before class.

**Acceptance criteria:**
- When the user enters a task name and due date and saves, the task appears in the task list with that name and date.
- If the task name is empty, the task is not saved and the user sees a clear message that a task name is required.

**Story 2 — Review tasks**
> As a busy student, I want to view my saved study tasks in one list so that I can decide what to work on next.

**Acceptance criteria:**
- When the user opens the task list screen, all saved tasks are shown with their names and due dates.
- If there are no saved tasks, the screen shows an empty state message (for example, "No tasks yet") and a clear way to add one.

**Story 3 — Complete a task**
> As a busy student, I want to mark a study task as done so that I can see my progress and focus on what remains.

**Acceptance criteria:**
- When the user marks a task as done, the task's status changes to completed in the list.
- The completed status remains visible when the user views the list again during the same session (as a placeholder assumption for this example).

**Coherence check:** Story 1 creates tasks, Story 2 lets the user review them (including an empty state before any exist), and Story 3 updates task status. Together they support the PRD goal without adding out-of-scope features like sharing or reminders.

### Text-based screen/action flow

**Flow goal:** Add and complete a first study task

```text
Screen A: Today's Tasks (start state)
- State: No tasks saved yet (empty state).
- System shows: "No tasks yet" message and an "Add task" action.

Step 1 (Happy path begins)
- User action: Selects "Add task".
- System response: Opens the Add Task form with fields for task name and due date.
- Next state/screen: Screen B — Add Task.

Screen B: Add Task
Step 2 (Alternate/empty required field state)
- User action: Leaves task name blank, selects "Save".
- System response: Does not save a task; shows message "Please enter a task name."
- Next state/screen: Screen B — Add Task (error message visible; user can edit).

Step 3 (Happy path continues)
- User action: Enters task name "Review biology notes" and due date "Nov 21" (placeholder data), selects "Save".
- System response: Saves the task and returns to the list.
- Next state/screen: Screen A — Today's Tasks.

Screen A: Today's Tasks (updated)
- State: List contains "Review biology notes — Nov 21" (not done).
- System shows: Task item with a way to mark it done.

Step 4 (Happy path completion)
- User action: Marks "Review biology notes" as done.
- System response: Updates the task status to completed (for example, shows a completed indicator/label).
- Next state/screen: Screen A — Today's Tasks with the task shown as completed.
- Completion: User can see that the task was added and completed.
```

**Why this flow works:** every step names a user action and a system response, screens/states are explicit, and the flow includes both a **happy path** (add and complete) and a **non-happy-path state** (empty task name). All data is fictional/placeholder.

---

## 6. Common mistakes to avoid

- **Writing tasks, not stories:** "Build a form" is implementation work; "save a task so I can remember it" is user value.
- **Vague personas:** "As a user..." is often too broad. Be specific when you can (e.g., "busy student," "new volunteer"), but do not invent research you do not have.
- **Unobservable acceptance criteria:** "The app should be intuitive" cannot be checked clearly. Prefer "The user can find the Add task action from the empty state."
- **Flows with no system response:** A flow is not just what the user clicks; it must show what the system does and where the user ends up.
- **Only the happy path:** Real products must handle empty input, empty lists, or errors. Include at least one relevant alternate state.
- **Scope creep:** Stories and flows should reflect the PRD's must-haves, not sneak in out-of-scope features.

---

## Key terms (add to your notes)

| Term | Meaning |
|---|---|
| **User story** | A short statement of need from a user's perspective: who needs something, what capability they need, and why it matters |
| **Persona** | A specific type of user or role used to make a story concrete (kept fictional/assumed unless based on real research) |
| **Capability** | What the user wants to be able to do in the product |
| **Benefit / value** | The outcome or reason the capability matters to the user |
| **Implementation task** | A development/build activity; different from a user goal and not a user story by itself |
| **Acceptance criteria** | Observable checks that show whether a story is satisfied |
| **User flow** | A mapped path showing user actions, system responses, and states/screens toward a goal |
| **Start state** | The situation/screen the user begins from before taking an action |
| **System response** | What the product does or shows after a user action |
| **Next state/screen** | Where the user ends up after the system responds |
| **Completion** | The point where the user's goal is achieved (or clearly not achieved) |
| **Happy path** | The expected successful path through a flow |
| **Alternate / empty / error state** | A relevant non-happy-path variation (e.g., missing input, no data, failure) |

---

## Practice (≈35 min): Turn a short PRD into stories and a flow

**Goal:** practice expressing user needs as stories and mapping a clear path through the product. No coding, no external services, and no real user data.

### Short PRD (use this fictional example)

> **Product idea:** Neighborhood Book Swap Board (placeholder concept)
>
> **Problem:** Neighbors who want to swap books do not have one simple place to list a book they can offer.
> **Audience:** Local neighbors who want to offer or browse books for swapping (fictional placeholder audience).
> **Goal:** Make it easy to post a book offer and see available offers.
> **Must-haves:** Post a book offer (title and owner nickname); view a list of available book offers.
> **Out of scope (for now):** Messaging, accounts/login, payments, delivery, recommendations.
> **Success criteria:** A neighbor can post an offer and later see it in the available offers list.

**Assumptions (labeled):** This is a fictional practice scenario. "Owner nickname" is placeholder text chosen by the user (not a verified identity). Do not invent user research; treat all details as assumptions for the exercise.

### Your tasks

**Task 1: Write 2–3 user stories (12 min)**
1. Write 2 or 3 user stories that support the PRD's must-haves and goal.
2. Use the format: **As a [specific user/persona], I want [capability] so that [benefit].**
3. Keep each story focused on a user goal, not an implementation task.
4. For each story, add 2–4 **acceptance criteria** as observable checks (what can be seen or verified).

**Task 2: Map a text-based flow (12 min)**
1. Choose one goal (for example, "Post a book offer" or "Browse and confirm an offer appears").
2. Write a flow that includes: **start state**, **user actions**, **system responses**, **next state/screen**, and **completion**.
3. Include a **happy path** and **at least one relevant alternate/empty/error state** (examples: missing book title, empty offers list).
4. Use text labels for screens/states (e.g., "Screen: Available Offers") and placeholder data only.

**Task 3: Self-check (11 min)**
Review your work against these questions:
- Does every story name a specific user/persona, capability, and benefit?
- Can each acceptance criterion be observed without reading code?
- Does every flow step show both what the user does and how the system responds?
- Did you include a non-happy-path state?
- Did you stay within the PRD scope and avoid implementation tasks?

### Use the User Stories and Flow Mapper

1. Open **User Stories and Flow Mapper** with the button at the top of this lesson, or from the Spec Pack, and work through three rounds of stories and screen maps.
2. Follow each story through the map. Where it stops, name the gap, such as a missing screen or a dead end, and choose the repair.

### Observable completion criteria
- [ ] I wrote **2–3 user stories** in "As a [user], I want [capability] so that [benefit]" form
- [ ] Each story includes **observable acceptance criteria** (clear checks, not vague goals)
- [ ] I can point to at least one place where I distinguished a **user goal** from an **implementation task** (in my notes or by how I wrote stories)
- [ ] I created a **text-based flow** that includes start state, user action(s), system response(s), next state/screen(s), and completion
- [ ] My flow includes a **happy path** and **at least one alternate, empty, or error state**
- [ ] I used **safe fictional/placeholder data** and labeled assumptions where needed
- [ ] I did **not** use coding or external services to complete the exercise

---

## Quiz (answers at the bottom)

1. What are the three parts of a user story in the format taught in this lesson?
2. Which is a user goal and which is an implementation task: (a) "As a student, I want to save a task so I can remember it" or (b) "Create a database table for tasks"? Why?
3. What makes acceptance criteria useful for beginners?
4. In a user flow, why is it important to include the system response, not just the user action?
5. What is the difference between a happy path and an alternate/empty/error state?
6. If a story's acceptance criterion says "the feature should be intuitive," what is the problem and how could you improve it?
7. Why should you label assumptions when using a fictional example instead of claiming user research?

<details>
<summary>Answers</summary>

1. A specific **user/persona**, a **capability** (what they want to do), and a **benefit/value** (why it matters) — often written as "As a [user], I want [capability] so that [benefit]."
2. (a) is a **user goal/story** because it states who needs something, the capability, and the benefit. (b) is an **implementation task** because it describes how developers might build it, not the user's need or value.
3. They are **observable checks**: specific things you can see or verify, tied to the story, so you can tell whether the need is satisfied without guessing or writing formal code/specs.
4. The system response shows what the product does after each action and what **next state/screen** the user reaches; without it, the flow does not explain how actions lead to progress or completion.
5. The **happy path** is the expected successful route to the goal. An **alternate/empty/error state** is a relevant variation such as missing input, no data yet, or a problem, showing how the flow behaves outside the perfect case.
6. "Intuitive" is vague and not observable. Improve it by stating something you can check, e.g., "From the empty offers screen, the user can see an 'Add book offer' action and open the form in one step."
7. Because fictional examples are practice placeholders, not evidence from real users. Labeling assumptions keeps the work honest and avoids presenting invented details as research facts.

</details>

---

## Your notes / story & flow template

```text
Today I learned:
-

Short PRD (fictional/assumed):
- Problem:
- Audience/persona (assumed if not researched):
- Goal:
- Must-haves:
- Out of scope:
- Success criteria:

User stories
1. As a [specific user/persona], I want [capability] so that [benefit].
   Acceptance criteria (observable checks):
   - [ ]
   - [ ]
2. As a [specific user/persona], I want [capability] so that [benefit].
   Acceptance criteria (observable checks):
   - [ ]
   - [ ]
3. (Optional) As a [specific user/persona], I want [capability] so that [benefit].
   Acceptance criteria (observable checks):
   - [ ]
   - [ ]

Flow map (text)
- Goal:
- Start state/screen:
- Happy path steps:
  1. User action:
     System response:
     Next state/screen:
  2. ...
  Completion:
- Alternate/empty/error state:
  - Trigger/action:
    System response:
    Next state/screen:
    Outcome:

One thing I'm still unsure about:
-
```

**Tomorrow:** MVP cutting and prioritization — deciding what to build first, what to postpone, and how to keep the first version focused on the core user goal.
