# Week 4 · Day 7: Wireframing — Sketch Screens Before You Build

**Study time:** ~1.5 hrs  |  **Reading:** ~40 min  |  **Practice:** ~45 min  |  **Quiz + notes:** ~10 min

## What you'll learn today
- What a **wireframe** is and how it differs from a **visual mockup**, **prototype**, and **implemented UI**
- A simple process for turning one user goal or flow into low-fidelity screen sketches
- How to sketch screens, label regions and controls, show transitions, and check alignment with existing PRD, user stories, and MVP scope
- Why **empty**, **error**, and **alternate states** matter in a wireframe
- How to annotate basic accessible labels and interaction expectations
- How to hand a wireframe to an AI as a reference so it can clarify your sketch and list ambiguities without inventing requirements or writing production code

---

## 1. What a wireframe is (and is not)

A **wireframe** is a low-fidelity sketch of a screen's structure and the actions a person can take. "Low-fidelity" means rough and simple: boxes, lines, placeholder text, and labels. The goal is to communicate *what belongs on the screen* and *how someone moves through it*, not how the final product will look.

Wireframes help you think before you build. They make structure, content, and interaction decisions visible early, when changes are cheap.

### Wireframe vs mockup vs prototype vs implemented UI

| Artifact | Fidelity | Main purpose | What it includes | What it does **not** do |
|---|---|---|---|---|
| **Wireframe** | Low | Show structure, content areas, and user actions | Boxes for layout regions, labels, buttons/fields, navigation, states, flow arrows | Final colors, typography, branding polish, working code |
| **Visual mockup** | Medium to high | Show visual design decisions | Colors, fonts, spacing, imagery, polished components | Real interaction logic or production behavior |
| **Prototype** | Low to high | Simulate interaction | Clickable/tappable paths, transitions, sometimes realistic content | Guaranteed final implementation or full production quality |
| **Implemented UI** | Production (or working build) | Deliver the real interface | Actual code/components, real behavior, real data handling (as built) | It is no longer just a plan or sketch |

**Key idea:** a wireframe is a planning tool. It answers "What is on this screen and what can the user do?" before anyone decides "What exact shade of green should this button be?" or writes code.

> **Scope reminder:** In this lesson you are sketching and communicating decisions. You are **not** selecting a tech stack, building a working interface, or producing polished visual designs.

---

## 2. Start with the app map
<!-- section: app-map -->

Before you sketch one screen, decide where everything lives. An **app map** is a short list of the app's **main sections** and the features inside each one. It takes five minutes, and it stops you from drawing a good screen that has no place in the app.

### How to draw it

1. **List every feature** from your PRD and user stories, one per line. Do not sort yet.
2. **Group features that help with the same job.** Ask: "When a user is doing this, what else do they need close by?"
3. **Name each group with a word your users say.** These groups are your main sections. Aim for three to five.
4. **Give every feature exactly one home.** If a feature fits in two sections, choose the one where users would look first.
5. **Collect what is left.** Things people change rarely, such as the theme or their account, go to Settings. If a feature fits nowhere, ask whether it belongs in this version.

### Example: Neighborhood Plant Swap

The finished app could have this map:

- **Listings:** browse plants, search, open one plant, request a cutting
- **My plants:** add a plant, edit a plant, mark it as given away
- **Requests:** requests I sent, requests I received
- **Settings:** nickname, notifications, export and delete my data

The first version covers only browsing and requesting, so only **Listings** gets wireframes now. The map still helps: you can see that "Request a cutting" belongs to Listings, and that the other sections have a place waiting for them.

### Check the map

- Can you say in a few words what each section is for?
- Does every feature have one home, and only one?
- Could a new user guess where to find a feature from the section names alone?

A map is a plan, not a promise to build everything on it. Mark the sections that are outside your MVP, and sketch only the screens your flow needs.

---

## 3. A simple wireframing process

Start small. A good wireframe focuses on one user goal and the smallest flow that supports it.

1. **Choose one user goal or flow.** Pick a single job the user wants to complete (for example, "request a plant cutting"). If you have user stories or a flow from earlier work, use one of them as the anchor.
2. **List the needed screens and states.** Write down which screens are required and which states matter (default, empty, loading, error, or alternate success states). Stay inside the existing PRD, user stories, and MVP scope.
3. **Sketch major regions and controls.** For each screen, draw large areas first (header, main content, actions), then add controls (buttons, fields, links, lists).
4. **Label actions and content.** Every important box should have a plain-language label. Buttons should say what they do. Fields should say what goes in them.
5. **Show transitions.** Use arrows or notes like `Tap "Request cutting" -> Request screen` so the flow is visible.
6. **Check alignment with scope.** Compare your sketch to the stated user goal, PRD/stories, and MVP boundaries. Remove extras that are not needed for this flow.

### Keep sketches low-fidelity on purpose

- Use rectangles for images, lists, and sections.
- Use short placeholder labels (for example, `[Plant photo]`, `Listing title`).
- Avoid visual styling decisions (colors, exact fonts, pixel-perfect spacing).
- If something is uncertain, mark it clearly (for example, `? show pickup window?`) instead of inventing it.

---

## 4. Worked example: two-screen wireframe for one user goal

### User goal (fictional)

**Goal:** A neighbor wants to request a plant cutting from a listing in the "Neighborhood Plant Swap" app.

**Scope note (aligned to a fictional MVP):** The learner's PRD and stories cover browsing available listings and sending one request with a short message. The MVP does **not** include payments, accounts, chat history, maps, or delivery tracking.

### Screens and states needed

- **Screen 1: Browse Listings (default state)** — shows available plant listings and a way to open a request.
- **Screen 1: Browse Listings (empty state)** — shows what the user sees when there are no listings.
- **Screen 2: Request Cutting (default state)** — shows listing summary and a form to send a request.
- **Screen 2: Request Cutting (error/alternate state)** — shows a validation problem when required information is missing.

### Flow connection

`Browse Listings` --(tap **"Request cutting"** on a listing)--> `Request Cutting`

`Request Cutting` --(tap **"Back to listings"**, or after the request is sent)--> back to `Browse Listings`

The PRD does not say yet how the app confirms a sent request, so no confirmation view is drawn. Write it down as an open question instead of inventing an answer.

### Screen 1: Browse Listings (default state)

```text
+------------------------------------------------------+
| Neighborhood Plant Swap                              |
| [Screen title / heading: "Available listings"]       |
+------------------------------------------------------+
| (info text) Choose a plant and request a cutting.    |
|                                                      |
| +--------------------------------------------------+ |
| | [Plant photo placeholder]                        | |
| | Listing: "Monstera cutting"                      | |
| | Neighbor: "Avery"                                | |
| | [Button: "Request cutting"]  (action)            | |
| +--------------------------------------------------+ |
|                                                      |
| +--------------------------------------------------+ |
| | [Plant photo placeholder]                        | |
| | Listing: "Basil starter"                         | |
| | Neighbor: "Sam"                                  | |
| | [Button: "Request cutting"]  (action)            | |
| +--------------------------------------------------+ |
|                                                      |
+------------------------------------------------------+

Interaction notes:
- Screen heading is readable as the main title ("Available listings").
- Each "Request cutting" button has a clear action label.
- Basic expectation: keyboard/screen-reader users can move to each listing and activate the button for that listing.
```

**Transition:** Tap **"Request cutting"** on "Monstera cutting" → opens **Screen 2: Request Cutting** for that listing.

### Screen 1: Browse Listings (empty state)

```text
+------------------------------------------------------+
| Neighborhood Plant Swap                              |
| [Screen title / heading: "Available listings"]       |
+------------------------------------------------------+
|                                                      |
|   [Icon/box placeholder]                             |
|   No listings available right now.                   |
|   Check back later or ask a neighbor to add one.     |
|                                                      |
|   (No "Request cutting" buttons shown)               |
|                                                      |
+------------------------------------------------------+

Why this state matters:
- The user understands the screen loaded correctly but has no items to act on.
- It prevents confusion ("Is it broken?" vs "Is it empty?").
- It sets expectations for what to do next without adding out-of-scope features.
```

### Screen 2: Request Cutting (default state)

```text
+------------------------------------------------------+
| [Link/Button: "< Back to listings"]                  |
| [Screen title / heading: "Request a cutting"]        |
+------------------------------------------------------+
| Listing summary                                      |
| +--------------------------------------------------+ |
| | [Plant photo placeholder]                        | |
| | "Monstera cutting" from Avery                    | |
| +--------------------------------------------------+ |
|                                                      |
| Form                                                 |
| Label: "Your name"                                   |
| [Text field: Your name___________________________]   |
|                                                      |
| Label: "Message to neighbor"                         |
| [Multiline text field: __________________________ ]  |
| [                    __________________________ ]   |
| (helper text) Mention pickup timing.                 |
|                                                      |
| [Primary button: "Send request"]                     |
+------------------------------------------------------+

Interaction notes:
- "Back to listings" clearly indicates navigation.
- Fields have visible labels ("Your name", "Message to neighbor").
- "Send request" is a specific action label (not just "Submit").
- Basic expectation: error messages (if any) should be shown near the relevant field and be understandable when read aloud.
```

**Transition:** Tap **"< Back to listings"** → returns to **Screen 1: Browse Listings**.

### Screen 2: Request Cutting (error/alternate state)

```text
+------------------------------------------------------+
| [Link/Button: "< Back to listings"]                  |
| [Screen title / heading: "Request a cutting"]        |
+------------------------------------------------------+
| Listing summary: "Monstera cutting" from Avery       |
|                                                      |
| [Error summary/message area]                          |
| "Please enter your name before sending."             |
|                                                      |
| Label: "Your name"                                   |
| [Text field: _________________________________]  (!)
| Error (field): "Your name is required."              |
|                                                      |
| Label: "Message to neighbor"                         |
| [Multiline text field: "Can I pick up Saturday?"]   |
|                                                      |
| [Primary button: "Send request"]                     |
+------------------------------------------------------+

Why this state matters:
- It shows how the screen behaves when input is incomplete or invalid.
- It helps you plan where errors appear and what they say before implementation.
- It supports accessible interaction planning: users need clear, specific feedback tied to the control that needs attention.
```

### Alignment check (example)

- **User goal supported?** Yes: browse a listing and send a request.
- **Within MVP scope?** Yes: only listing selection and a simple request form.
- **Out of scope avoided?** Yes: no login, payment, in-app chat, or tracking screens were added.
- **Flow visible?** Yes: each button/link that changes screens is labeled with a transition.

---

## 5. How to hand a wireframe to an AI as a reference

A wireframe is a record of *your* decisions. When you share it with an AI, ask the AI to **describe, clarify, and critique for ambiguity**—not to silently fill gaps with new product ideas or to jump straight into production code.

### What to provide

- The user goal and scope boundaries (what is in and out of MVP/PRD/stories)
- The screen sketches (text/ASCII is fine)
- Labels, actions, states, and transitions exactly as you intend them
- A note about uncertainties you already know (mark with `?`)

### Prompt template (copy and adapt)

```text
You are reviewing my low-fidelity wireframe as a planning reference.

Context:
- User goal: [describe one user goal/flow]
- Scope boundaries (from PRD/stories/MVP): [what is included]
- Out of scope: [what must not be added]

Wireframe:
[Paste screen sketches, labels, states, and transitions here]

Tasks:
1. Describe what you understand from the wireframe (screens, controls, states, and transitions).
2. List ambiguities, missing labels, or unclear interactions you can observe.
3. Ask clarifying questions that would help refine the wireframe.
4. Check alignment with the stated user goal and scope boundaries.

Constraints:
- Preserve my decisions as written.
- Do not invent features, screens, content, or requirements.
- Do not assume visual design details.
- Do not write production code. If examples are helpful, limit them to clarifying questions or a revised wireframe description that stays within the provided scope.
```

**Why this works:** the prompt makes your wireframe the source of truth, asks for uncertainties explicitly, and prevents the AI from quietly turning guesses into "requirements."

---

## 6. Key terms

| Term | Meaning |
|---|---|
| **Wireframe** | A low-fidelity sketch showing screen structure, content areas, and user actions |
| **Fidelity** | How rough or polished an artifact is; wireframes are intentionally low-fidelity |
| **Visual mockup** | A higher-fidelity design showing visual choices like color, typography, and spacing |
| **Prototype** | A simulation of interaction used to test or demonstrate flows (may be low or high fidelity) |
| **Implemented UI** | The actual, built user interface in code/product form |
| **User flow** | The path a user takes through screens or states to accomplish a goal |
| **Screen state** | A variation of a screen for a condition (default, empty, error, loading, success, etc.) |
| **Empty state** | What a screen shows when there is no data or no items to display |
| **Error state** | What a screen shows when something goes wrong or input is invalid, including feedback |
| **Alternate state** | Any non-default variation needed to represent a meaningful condition in the flow |
| **Transition** | The move from one screen/state to another, usually triggered by a labeled action |
| **Accessible label** | A clear name for a control or field so people (including screen-reader users) understand its purpose |
| **Interaction expectation** | A basic description of how a control behaves (tap/activate, focus, feedback, navigation) |

---

## 7. Practice / Exercise (≈45 min): Sketch a no-code wireframe

**Goal:** Create a low-fidelity wireframe for one fictional user goal, including at least two screens, a visible flow connection, and one empty or error/alternate state.

### Rules
- **No code, no implementation tools, no accounts, no private data, and no external services required.** Use paper, a whiteboard, or a plain text file.
- Use **fictional placeholders only** (for example, "Alex", "Sample Listing", "Neighborhood Notice Board").
- Stay within a small, stated MVP scope that you define at the start.

### Steps

1. **Draw the app map (5 min)**
   - List the features of your app, group them into **three to five main sections**, and name each section with a word your users would say.
   - Give every feature one home. Put rarely changed things in Settings.
   - Mark the section that your wireframe will show.
2. **Choose one user goal and scope (5 min)**
   - Write one sentence: "User goal: ..."
   - Write 2–3 bullets: "In scope" and 1–2 bullets: "Out of scope".
3. **List screens and states (5 min)**
   - Name at least **two screens**.
   - Name at least **one empty, error, or alternate state** (in addition to defaults).
4. **Sketch the screens (15 min)**
   - Draw each screen using boxes/text (ASCII on paper/text is fine).
   - Label headings, key content regions, fields, and actions.
   - Add at least one basic accessible/interaction note (for example, button label, field label, or where an error message appears).
5. **Show transitions and check alignment (10 min)**
   - Draw or write arrows/notes showing how the user moves between screens.
   - Check that every screen and control supports the stated goal and does not exceed scope.
6. **Prepare an AI handoff note (5 min)**
   - Copy the prompt template from this lesson and fill in your goal, scope, and sketches.
   - Add at least one uncertainty you want the AI to flag (if none, write "Uncertainties: none identified").

### Use the Wireframe Board

1. Open **Wireframe Board** with the button at the top of this lesson, or from the Spec Pack, and work through three rounds of sketches for small projects.
2. Keep only the screens the flow needs, then decide which blocks belong in a wireframe and which do not.

### Observable completion criteria

You are done when you can show:
- [ ] An **app map** with three to five main sections, where every feature has exactly one home
- [ ] A written user goal plus in-scope and out-of-scope bullets
- [ ] At least **two** labeled screen sketches for the same flow
- [ ] A visible transition between the screens (arrow or written action)
- [ ] At least **one** labeled empty, error, or alternate state with a short note on why it matters
- [ ] At least one basic accessible label or interaction expectation annotation
- [ ] A filled-in AI handoff prompt that asks the AI to list ambiguities and **not** invent features or write production code

---

## 8. Quiz (answers at the bottom)

1. What is a wireframe, and what is one thing it intentionally does **not** focus on?
2. How is a wireframe different from a visual mockup and from an implemented UI?
3. Why is it helpful to choose one user goal/flow before sketching?
4. Name two states you might include besides the default state, and explain why states matter.
5. What makes a screen transition clear in a wireframe?
6. When handing a wireframe to an AI, what should you ask the AI to do, and what must it avoid?

<details>
<summary>Answers</summary>

1. A wireframe is a low-fidelity sketch of screen structure and user actions. It intentionally does not focus on final visual design details like polished colors, typography, or branding (and it is not production code).
2. A visual mockup focuses on visual design (look and feel), while a wireframe focuses on structure and interaction. An implemented UI is the actual built interface in code/product form, not a planning sketch.
3. Choosing one user goal/flow keeps the sketches focused, helps you include only the screens and states needed for that task, and makes it easier to check alignment with PRD/stories and MVP scope.
4. Examples include empty, error, loading, or alternate success states. States matter because they show how the interface behaves in different conditions, prevent confusion, and surface missing feedback or interaction decisions early.
5. A clear transition identifies the trigger and destination (for example, `Tap "Request cutting" -> Request screen`) so the user path through the flow is visible.
6. Ask the AI to describe/clarify the sketch, list ambiguities, and ask questions while preserving your decisions and scope. It must avoid inventing features/screens/requirements and must not write production code.

</details>

---

## 9. Notes / wireframe template

```text
Date: 2026-11-12 (or your date)
Lesson: Week 8 Day 1 — Wireframing

App map (main sections and the features in each):
- [section]: [features]
- [section]: [features]
- Settings:

User goal / flow:
-

PRD / user stories / MVP scope alignment:
- In scope:
  -
- Out of scope:
  -

Screens and states:
- Screen 1: [name] — states: [default / empty / error / alternate]
- Screen 2: [name] — states: [default / empty / error / alternate]

Wireframe sketches (ASCII/text):

[Screen 1]
+----------------------------------+
|                                  |
|                                  |
+----------------------------------+

[Screen 2]
+----------------------------------+
|                                  |
|                                  |
+----------------------------------+

Labels and actions (key controls):
- [control] -> [label/action]
- [control] -> [label/action]

Transitions / flow:
- [Action on Screen 1] -> [Screen 2/state]
- [Action on Screen 2] -> [Screen/state]

States to remember:
- Empty state: [what user sees + why it matters]
- Error/alternate state: [what user sees + why it matters]

Accessibility / interaction notes:
- Labels:
- Expected behavior (focus, feedback, navigation):

AI handoff (review prompt inputs):
- Decisions to preserve:
- Uncertainties / questions:
- Constraint: do not invent features or write production code

Today I learned:
-
-

Something I'm still unsure about:
-
```

**Tomorrow:** Week 9 Day 1 — Interview the AI: have the AI ask focused questions to clarify your idea and surface gaps before proposing solutions.
