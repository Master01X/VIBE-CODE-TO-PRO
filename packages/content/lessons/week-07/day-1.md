# Week 7 · Day 1: Front-End Component Thinking — Breaking Screens into Parts

**Study time:** ~2 hrs  |  **Reading:** ~55 min  |  **Practice:** ~50 min  |  **Quiz + notes:** ~15 min

## What you'll learn today
- What **components**, **props**, **state**, **forms**, and **routing** mean in plain language
- How to break a small screen into **reusable components** without overengineering
- How to trace **data down** (what a part needs to show) and **events up** (what a part tells the app happened)
- How to tell **user-visible behavior** (what someone can see or do) from **implementation guesses** (framework-specific details you have not confirmed)
- How to read an existing project structure and match its established framework and patterns instead of inventing a new one
- How to handle user input safely: validate what you can, show helpful feedback, and never put secrets in the front end

---

## 1. Why component thinking matters

When a screen grows, one giant file becomes hard to read, hard to change, and easy to break. **Component thinking** means looking at a user interface (UI) as a set of smaller parts with clear jobs.

You have already practiced reading code, tracing inputs/outputs, and making small safe changes. Front-end work uses the same habits:

- identify the purpose of each part
- name what data it needs
- notice what actions it can trigger
- change one thing at a time and verify what the user sees

A **component** is a reusable UI part. It might be a button, a search box, a list of items, or a whole page section. The goal is not to create as many components as possible. The goal is to make the screen easier to understand.

> **Avoid overengineering:** beginners often split everything into tiny pieces too early. Start with the visible chunks of the screen. Extract a component when it has a clear job, appears more than once, or would make the parent screen easier to read.

---

## 2. The core ideas (plain language)

These terms come from the Week 12 front-end foundations outline. Learn the idea first; the exact syntax depends on the framework and patterns already used in your project.

| Term | Plain meaning | User-visible behavior (observable) | Implementation guess (confirm in project) |
|---|---|---|---|
| **Component** | A named UI part with a responsibility | A header, form, card, or list appears and behaves consistently | Whether it is a React function component, Vue SFC, template partial, etc. |
| **Props** (inputs/properties) | Data passed into a component so it can display or configure itself | The same card layout shows different book titles/details when given different data | Prop names, types, and passing syntax vary by framework |
| **State** | Data that can change while the user interacts with the page | Typing updates a field, a count changes, a message appears after submit | Where state lives (`useState`, store, class field, server state) depends on project |
| **Form** | Inputs that collect user information and submit an action | User can type, choose, submit, and see validation or success feedback | Controlled/uncontrolled inputs, validation library, submit handler style |
| **Routing** | Deciding which screen/view to show for a URL or navigation action | Clicking “Add a book” shows an add-book view; browser URL/path changes or view switches | Router library, file-based routing, or custom navigation pattern |

**User-visible behavior** is what a person can observe: text, layout, enabled/disabled controls, messages, navigation, and results. **Implementation guesses** are assumptions about files, hooks, stores, or libraries. When reading a real project, verify guesses by checking the existing structure: `package.json`, router setup, component folders, naming conventions, and similar screens.

---

## 3. A simple way to break a screen into components

Use this repeatable process:

1. **Name the screen's job.** Example: “Let people browse books and add a book to the swap list.”
2. **Find the visible regions.** Header, search/filter area, list/results, form, footer, empty state, error/success message.
3. **Identify repeated pieces.** If every book uses the same card layout, that is a good component candidate.
4. **List data each region needs.** A list needs items; a form needs current field values and validation messages.
5. **List events each region triggers.** Search text changes, form submits, “View details” is clicked, route/navigation changes.
6. **Trace data and events.** Data usually flows into parts; events usually flow out to code that updates state, submits a form, or navigates.
7. **Check the project before coding.** Match existing folder structure, component style, and routing pattern.

If a split makes the code harder to follow, keep it simpler. Reuse and clarity matter more than having many files.

---

## 4. Worked example: Neighborhood Book Swap screen

**Fictional example:** A small beginner full-stack project has a “Book Swap” screen. A visitor can browse available books, search by title, and submit a form to offer a book.

### User-visible behavior

- The page shows a title and short description.
- The user sees a search box. Typing filters the visible book cards.
- Each book card shows a title, author, and condition.
- The user can fill out an “Offer a Book” form (title, author, condition).
- If required fields are missing, the page shows a clear message near the form (for example, “Title is required”).
- If the form is valid, the UI shows a success message and/or the new book appears in the list (depending on the app's confirmed behavior).
- A navigation link goes to a details/help view (routing).

This list describes what we can observe. It does **not** prove which framework, state library, or API call is used.

### Possible component breakdown

```text
BookSwapPage (screen)
├── PageHeader
│   ├── title + description (display)
│   └── NavLink to "How swaps work" view (routing trigger)
├── SearchBar
│   └── text input (form-like control) + "Search" label
├── BookList
│   └── BookCard (repeated)
│       ├── book title
│       ├── author
│       └── condition
├── OfferBookForm
│   ├── title input
│   ├── author input
│   ├── condition select/input
│   ├── submit button
│   └── feedback message area (error/success)
└── EmptyState (shown when no books match search)
```

### Tracing data and events

| Part | Data in (props/inputs) | State or values involved | Event out / user action | Observable result |
|---|---|---|---|---|
| `PageHeader` | page title, description, nav label | none (display-only in this example) | user clicks nav link | app navigates to another view/route |
| `SearchBar` | current search text, label/help text | search text changes as user types | `onSearchChange(newText)` | list updates to matching books |
| `BookList` | array of books to display | none of its own (display) | none required | shows cards or hands off to empty state |
| `BookCard` | one book object (`title`, `author`, `condition`) | none (display) | optional “View” action | user sees details or navigates |
| `OfferBookForm` | initial values, submit handler/config from parent or app pattern | field values, validation messages, submit status | `onSubmit(formValues)` or form submit event | error message, success message, cleared/kept fields |

**Data flows in:** `BookSwapPage` (or the app's established container) can hold the book list and search text, then pass what each child needs. **Events flow out:** children report “search changed” or “form submitted”; the owning code decides how to update state, validate, request data, or navigate.

### Forms and safe input handling

For the “Offer a Book” form:

- **User-visible behavior:** required fields are labeled, invalid input gets clear feedback, and successful submission gives confirmation.
- **Safe handling:** treat all user input as untrusted data. Validate expected shape/length/choices where appropriate. Show plain-language messages (for example, “Please enter a book title”). Do **not** place secrets, API keys, passwords, or tokens in front-end code, URLs shown to users, or example data. Do not log sensitive input to the console.
- **Implementation guess to confirm:** client-side validation rules, server validation, and where submit requests go depend on the existing project. Read the current codebase before adding new patterns.

### Routing in this example

- **User-visible behavior:** selecting “How swaps work” changes the view to informational content; the user can navigate back to the list.
- **Implementation guess:** this might be a router path (such as `/swap` and `/swap/how-it-works`), file-based routes, or conditional rendering in a small app. **Match the project's established routing pattern** rather than introducing a different one.

### Before editing a real project

1. Read the existing folder structure (for example, `pages/`, `app/`, `components/`, `routes/`, or feature folders).
2. Find one similar screen and copy its patterns: naming, props/state style, form handling, and navigation.
3. Identify whether the behavior is already implemented before guessing. If unsure, describe the observable behavior and leave implementation details as “to confirm.”
4. Make the smallest change that supports the user-visible goal.

---

## 5. Common beginner mistakes

- **Overengineering:** creating many tiny components before the screen is understood.
- **Confusing behavior with implementation:** saying “this uses Redux” or “this is a controlled component” without checking the project.
- **Unclear data ownership:** not knowing which part is responsible for search text, form values, or fetched results.
- **Unsafe form handling:** trusting input, exposing secrets in client code, or showing vague errors that do not help the user recover.
- **Inventing new patterns:** adding a new router/state/form library when the project already has an established approach.

---

## Key terms

| Term | Definition |
|---|---|
| **Component** | A reusable UI building block with a clear responsibility (display, input, layout, or interaction). |
| **Props** | Inputs passed into a component to configure what it shows or how it behaves. |
| **State** | Data that can change over time as users interact with the interface. |
| **Event** | A signal that something happened (click, typing, submit, navigation) that code can respond to. |
| **Form** | A set of inputs used to collect and submit user-provided data. |
| **Validation** | Checks that input meets expected rules before accepting or processing it. |
| **Routing** | The rule/pattern that maps navigation or URLs to the view the user sees. |
| **User-visible behavior** | What a person can observe in the interface: content, feedback, navigation, and outcomes. |
| **Implementation guess** | An assumption about code structure, framework, or library choice that must be confirmed in the project. |

---

## Practice / Exercise (≈50 min): plan components for a small screen

**Goal:** practice component thinking on paper (or in a notes file) without writing production code or guessing framework details.

### Scenario
A fictional “Campus Club Events” screen shows:
- a page title and “Create event” navigation action
- a search box to filter events by name
- a list of event cards (name, date, location)
- a simple “Suggest an event” form (event name, date, contact note)

### Steps

1. **Identify visible regions (8 min).** List 4–6 regions on the screen and give each a plain-language job.
2. **Propose components (10 min).** Name components for the screen (include at least one repeated component, such as an event card). Keep it simple.
3. **Trace data and events (12 min).** For each component, note: what data comes in, what user actions happen, and what observable result should occur.
4. **Plan forms and routing (10 min).** Describe the “Suggest an event” form fields, one validation message, one success message, and one navigation/routing behavior. Include one note on safe input handling (no secrets, clear feedback, treat input as untrusted).
5. **Read-before-edit check (10 min).** Write 3 things you would inspect in an existing project before implementing this screen (for example: current component folder structure, existing form pattern, router configuration). For each, state one user-visible behavior you can confirm and one implementation detail you must verify.

### Use the Component Playground

1. Open **Component Playground** with the button at the top of this lesson, or from the Spec Pack, and work through three rounds of component plans.
2. Decide which components to keep, merge, split or reuse. Then trace what each one receives, remembers and reports.

### Completion criteria (observable)

- [ ] You listed **4–6 screen regions** with a clear job for each.
- [ ] You proposed a component breakdown with **at least one repeated component** (e.g., `EventCard`).
- [ ] You traced **data in and events out** for at least **3 components**, including at least one form-related interaction.
- [ ] You described **user-visible behavior** for search, form validation/success, and navigation/routing.
- [ ] You included **at least 2 implementation guesses labeled “to confirm”** (not stated as facts).
- [ ] You included **safe input handling** notes: no secrets in front-end/examples, user-facing feedback, and untrusted input.
- [ ] You wrote **3 project checks** you would perform before editing an existing codebase to match its established patterns.

---

## Quiz (answers at the bottom)

1. In plain language, what is a **component**?
2. What is the difference between **props** and **state**?
3. Why is it useful to trace **data down** and **events up** when planning a screen?
4. Give one example of **user-visible behavior** and one example of an **implementation guess** for a search box.
5. What are two safe practices when handling user input in a front-end form?
6. If a project already has a routing pattern, what should you do before adding navigation to a new screen?
7. Why can splitting every tiny element into its own component be a problem for beginners?

<details>
<summary>Answers</summary>

1. A **component** is a reusable UI part with a clear job, such as displaying information, collecting input, or handling a specific interaction.
2. **Props** are inputs passed into a component so it can show or configure itself. **State** is data that can change over time during interaction (such as typed text, selections, or feedback messages).
3. It clarifies responsibilities: components receive the data they need to display, and they emit/report events when users act, making behavior easier to understand and debug.
4. **User-visible behavior:** typing in the box filters or updates the visible results/message. **Implementation guess (to confirm):** the search text is stored with a specific hook/store, or filtering happens in a particular function/library.
5. Examples: validate expected input and show clear feedback; treat input as untrusted; never put secrets/passwords/API keys/tokens in front-end code or examples; avoid exposing sensitive data in logs or URLs.
6. Inspect the existing project structure and routing setup, find a similar screen, and match the established pattern rather than introducing a different routing approach.
7. Overengineering can make the code harder to read and maintain. It adds complexity before the responsibilities are clear; it is better to split by clear jobs and reuse.
</details>

---

## Notes / component-planning template

```text
Screen name:
Screen purpose (user-visible):

Visible regions:
1.
2.
3.
4.

Component plan:
- Component name:
  - Job/responsibility:
  - Data in (props/inputs):
  - State (if any, or "to confirm"):
  - Events out / user actions:
  - Observable result:

Repeated components:
-

Form plan (if any):
- Fields:
- Validation messages (user-visible):
- Success/error feedback (user-visible):
- Safe input notes (no secrets, untrusted input):

Routing/navigation plan:
- User action:
- Destination/view:
- Existing project pattern to match (to confirm):

Before editing existing project:
- Files/folders/patterns I will read first:
- User-visible behavior I can confirm now:
- Implementation details I must verify (to confirm):
```

---

**Tomorrow:** Responsive layout, accessibility, and a small design system — making interfaces adapt to different screens, remain usable for more people, and stay visually consistent. (Preview only.)