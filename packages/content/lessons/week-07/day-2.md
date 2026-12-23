# Week 7 · Day 2: Responsive Layouts, Accessibility Basics, and a Small Design System

**Study time:** ~1.75 hrs  |  **Reading:** ~40 min  |  **Practice / Exercise:** ~50 min  |  **Quiz + notes:** ~10 min

## What you'll learn today
- How to plan **content hierarchy** so the most important information is easy to find on any screen
- How a layout can **adapt to narrow and wide screens** without changing the meaning of the content
- How to use **semantic elements** (elements whose names describe their purpose) to make structure clearer
- Accessibility basics: **keyboard use**, **visible focus**, **color contrast**, and clear **loading** or **error** states when they are relevant
- Why you should **test actual breakpoints and interaction** instead of trusting how a design "looks"
- How to direct an AI with a **small design system** (spacing, type scale, colors, and components) so a fictional app stays coherent

---

## 1. Start with content hierarchy, not decoration

A responsive, accessible screen begins with a simple question: **What should the user notice first, second, and third?** That order is called **content hierarchy**.

For a beginner-friendly example, imagine a fictional app called **Sprout Tasks**, a simple task list for a community garden club. On the main screen, the hierarchy might be:

1. **Page purpose:** "Today's Garden Tasks"
2. **Most important action:** add a task
3. **Current tasks:** the list people came to read or update
4. **Status feedback:** a loading message while tasks appear, or an error message if they cannot be shown

If the hierarchy is clear, users can understand the screen even when space is limited. On a narrow phone screen, the title can appear at the top, the "Add task" action can sit right below it, and the task list can follow in one column. On a wide screen, the same order can remain: title and action near the top, task list in a comfortable reading width, and status messages placed where users expect them.

> **Jargon check:** **Content hierarchy** is the order of importance in what you show. It helps people scan quickly and helps assistive tools understand what matters.

**A common mistake:** moving things around only because there is "empty space." A wide screen does not mean you must scatter related controls to opposite corners. Responsive design should preserve meaning and relationships.

---

## 2. Responsive layouts: one structure, different widths

A **responsive layout** changes its arrangement to fit different screen sizes while keeping the same content and purpose. "Responsive" does **not** mean "make a separate app for every device." It usually means one layout that adapts.

### Narrow vs. wide screens

| Situation | Narrow screen (phone-like) | Wide screen (laptop/desktop-like) |
|---|---|---|
| **Reading flow** | Single column is often easiest to scan | Content can use more width, but text should still be comfortable to read |
| **Navigation/actions** | Keep primary actions easy to reach and clearly labeled | Actions can sit beside headings or sections if the relationship stays obvious |
| **Groups of content** | Stack sections vertically | Place related sections side by side only when they belong together |
| **Feedback** | Loading/error messages should appear near the affected content | Same rule: keep feedback close to what it describes |

### Breakpoints: test the change, not the label

A **breakpoint** is a screen width where the layout changes (for example, stacking cards on a narrow screen and placing them in two columns on a wider screen).

It is easy to say, "This will work on mobile." But visual claims are guesses until you test. Good testing means:

- **Resize the viewport** (the visible area of the page/window) slowly and watch where content becomes cramped, too spread out, or hard to read.
- **Check real breakpoints:** does the layout adapt at the widths you intended?
- **Test interaction at each size:** can you reach and activate controls with a keyboard? Does focus stay visible? Do messages appear in a sensible place?
- **Zoom in:** larger text can reveal layout problems that look fine at default size.

> **Important:** "Looks okay on my screen" is not evidence. Observable checks are evidence: "At 360px wide, the task list is one column, the Add button is visible without horizontal scrolling, and the error message appears below the heading."

---

## 3. Spacing, alignment, and grouping
<!-- section: spacing-and-grouping -->

A screen can have the right content in the right order and still feel crammed. Three simple tools fix most of it: **spacing**, **alignment** and **grouping**. None of them needs a new color or a decoration.

### Grouping: what belongs together sits together

People see things that are close to each other as one group. So distance carries meaning: a label close to its input belongs to that input, and a button close to a list works on that list.

- Keep parts of one thing close: a task's name, its date and its checkbox.
- Leave clearly more room between two different things.
- Give a group a short heading when its purpose is not obvious.

> **Rule of thumb:** the space **between** groups should be at least twice the space **inside** a group. In the design system of this lesson that means 8px inside a group, and 16px or 24px between groups.

### Spacing: use a few fixed steps

Choose each gap from your spacing scale, never by eye. If every gap is a little different, the screen looks messy, although nobody can say why. If every gap is the same, nothing looks grouped.

Empty space is not wasted. It shows where one group ends and the next one starts. When a screen feels crammed, first remove or move what is not needed there, then add space. Smaller text is not a fix.

### Alignment: let edges line up

The eye follows straight edges. Give the content **one left edge**, and let titles, labels, inputs and list rows all start there.

- Align text to the left. Centered paragraphs and lists are harder to scan.
- In a list, put the same thing in the same place in every row, for example the date always at the right.
- Align numbers to the right, so that people can compare them.
- Put a form's main button on the same left edge as its inputs.

### Tell the AI exactly what is wrong

"Make it less crowded" gives the AI nothing to check. Name the group, the edge and the value:

> "Group the task name, date and checkbox in one row with 8px between them. Leave 24px between the Add task form and the list. Align the title, the form and the rows on one left edge. Do not make any text smaller."

---

## 4. Semantic elements: structure with meaning

**Semantic elements** are HTML elements (or clearly named UI regions, when you are planning) that describe what content *is*, not just how it looks.

Examples in plain terms:

- **`header`**: introductory content for a page or section (often title and key actions)
- **`main`**: the primary content of the page
- **`nav`**: a set of navigation links
- **`section`**: a grouped part of content with a related purpose
- **`button`**: an action the user activates
- **`label`**: text that names an input field

Why semantics matter:

- **Clarity for people:** headings and grouped sections make pages easier to scan.
- **Keyboard and assistive technology support:** browsers and screen readers can understand and expose meaningful controls better when you use the right elements.
- **Better instructions to AI:** "Use a `button` for Add task and a `label` for the task name input" is clearer than "make a clickable thing."

For **Sprout Tasks**, a simple semantic plan could be:

- `header` with the app name and page title
- `main` containing the task form and task list
- a form with a `label` ("Task name") and a text input
- an Add `button`
- a `section` for "Today's tasks"
- a status area for messages like "Loading tasks..." or "Couldn't load tasks. Try again."

You do not need complex markup to be semantic. Start with the simplest elements that match the purpose.

---

## 5. Accessibility basics: usable by more people, in more situations

**Accessibility** means designing so more people can use what you build, including people who use keyboards, screen readers, zoom, or high-contrast settings, and people in temporary situations like bright sunlight or a sore wrist.

### Keyboard use and visible focus

Many users navigate without a mouse. A basic keyboard check includes:

- Can you move to interactive controls using **Tab** (and **Shift+Tab** to go back)?
- Can you activate a button with **Enter** or **Space** where appropriate?
- Is there a **visible focus indicator** (a clear outline or highlight) showing which element is currently selected?

> **Jargon check:** **Focus** is the element currently ready to receive keyboard input. A **focus indicator** is the visual sign of focus. If focus disappears, keyboard users can get lost.

### Color contrast

**Contrast** is the difference between foreground and background colors (for example, text and its background). Low contrast can make text hard to read.

Practical guidance:

- Do not rely on color alone to communicate meaning. For an error, include text like "Couldn't save task" (and an icon or clear label if helpful), not just red styling.
- When choosing colors in a design system, pick combinations intended to be easy to read and then check them in the actual interface.

### Clear loading and error states (when relevant)

Loading and error states are part of accessibility and usability when the interface depends on content appearing or actions completing.

- **Loading state:** tell users what is happening, e.g. "Loading tasks..." Place it near the content area so users know what to wait for.
- **Error state:** explain what went wrong in plain language and what the user can do next, e.g. "Couldn't load tasks. Check your connection and try again." (In this lesson's practice, you can simulate this with static text; no network is required.)

Keep messages specific, calm, and visible. Avoid blaming the user.

---

## 6. Directing the AI with a small design system

When you ask an AI to design or build UI, vague prompts produce vague results. A **design system** (even a small one) gives shared rules so screens feel consistent.

A **small design system** for this lesson can fit in a few categories:

| Category | What it defines | Example: Sprout Tasks |
|---|---|---|
| **Spacing** | A limited set of gaps/padding values | 4, 8, 16, 24 (px) for small to section spacing |
| **Type scale** | A small set of text sizes/roles | Page title (24px, bold), section heading (18px, semibold), body/labels (16px), helper/error text (14px) |
| **Colors** | Named roles with intent | Text `#1F2933`, background `#F7F9FC`, primary action `#1D6F42`, border `#D5DDE5`, error text `#B42318`, focus ring `#0B5FFF` |
| **Components** | Reusable UI pieces and rules | **Primary button** (Add task), **Text input with label**, **Task card/row**, **Status message** (loading or error) |

### How to use it in a prompt

Instead of: "Make a nice responsive task app."

Try a directed prompt:

> "Design a one-screen 'Sprout Tasks' layout for a community garden club. Use semantic regions: header, main, form, and a task list section. Keep a clear content hierarchy: page title, Add task form, then Today's tasks. Make it responsive: single column at narrow widths (around 360px) and a comfortable centered layout at wider widths (around 900px). Use this design system: spacing 4/8/16/24px; type scale 24/18/16/14px; colors text #1F2933, background #F7F9FC, primary #1D6F42, border #D5DDE5, error #B42318, focus #0B5FFF. Include a labeled task input, a primary Add task button with visible keyboard focus, and an example error state message. Do not add extra pages or decorative animations."

This prompt is concrete: it names structure, hierarchy, breakpoints to test, and design tokens (the specific values in the system). You can then **verify** the result by checking those breakpoints and interactions yourself.

### What to avoid

- **Generic aesthetic advice:** "make it modern/clean/pop" is subjective and hard to test.
- **Unnecessary decorative complexity:** extra gradients, animations, or overlapping cards can harm readability, focus visibility, and layout stability.
- **Unverifiable claims:** require observable outcomes ("button reachable by Tab") instead of "fully accessible."

---

## 7. Worked example: reviewing a small responsive, accessible screen

**Scenario:** You asked an AI for a Sprout Tasks screen and received a mockup description.

**Design system used:** spacing 4/8/16/24px; type 24/18/16/14px; colors as defined above; components = labeled input, primary button, task list, status message.

**What to check (evidence, not vibes):**

1. **Hierarchy:** Is "Today's Garden Tasks" the clearest title? Is the Add task form easy to find before the list?
2. **Narrow layout (e.g. 360px):** Is content in one column? Can you read without horizontal scrolling?
3. **Wide layout (e.g. 900px):** Does the layout use space without breaking relationships? Is line length comfortable for reading?
4. **Semantics (in the plan/code):** Are actions `button`s and inputs paired with `label`s? Is there a clear `main` content area?
5. **Keyboard/focus:** Can you Tab to the input and Add button in a logical order? Is focus visible against the background?
6. **Contrast and states:** Is body text readable? If an error is shown ("Couldn't load tasks"), is it text-based and easy to notice?

**Example finding:** "At 360px the Add button wraps awkwardly and loses visible focus." That is a useful, observable issue. A good revision request would be: "Keep the Add button full-width below the input at 360px, preserve 16px spacing, and ensure the focus ring uses #0B5FFF with at least a clearly visible outline."

---

## Key terms

| Term | Meaning |
|---|---|
| **Responsive layout** | A layout that adapts to different screen sizes while keeping content and purpose clear |
| **Breakpoint** | A screen width where the layout changes to better fit the available space |
| **Viewport** | The visible area of a page or app window |
| **Content hierarchy** | The order of importance of information and actions on a screen |
| **Semantic element** | An element whose name/role describes its purpose (e.g. `button`, `label`, `main`) |
| **Accessibility** | Designing so more people can perceive, understand, and use an interface in more situations |
| **Focus** | The element currently ready to receive keyboard interaction |
| **Focus indicator** | The visible sign showing which element has focus |
| **Contrast** | The difference between foreground and background colors that affects readability |
| **Loading state** | UI feedback showing that content or an action is in progress |
| **Error state** | UI feedback explaining that something went wrong and what to do next |
| **Design system** | A small set of shared rules (such as spacing, type, colors, components) for consistent UI |
| **Design token** | A named design value (like a spacing size or color) used consistently |

---

## Practice / Exercise (≈50 min): plan and verify a Sprout Tasks screen

**Goal:** Create a compact, testable responsive + accessibility plan for the fictional **Sprout Tasks** app, including a small design system and a verification checklist. You will use plain text/markdown only. **No services, accounts, network access, dependencies, or code execution are required.**

### Part A: Define a small design system (10 min)

Create a section titled `## My Sprout Tasks design system` with:
1. **Spacing scale:** list 3–5 values (you may use 4, 8, 16, 24).
2. **Type scale:** list 3–4 text roles with sizes (page title, section heading, body/label, helper/error).
3. **Color roles:** list at least 5 named roles with hex values (text, background, primary action, border, error or focus).
4. **Components:** list 4 components and one rule for each (e.g. "Primary button: uses primary color, has a text label, must show visible focus").

**Completion check:** your design system is specific enough that another person could apply it consistently.

### Part B: Sketch the responsive layout in words (10 min)

Create a section titled `## Layout plan` and describe:
1. **Content hierarchy** (top to bottom): what appears first, second, third.
2. **Narrow screen (~360px):** how sections stack and where the loading/error message would appear.
3. **Wide screen (~900px):** what changes in layout while preserving the same hierarchy and relationships.
4. **Semantic structure:** name the regions/elements you would use (`header`, `main`, `label`, `button`, `section`, etc.).

**Completion check:** your plan states at least one concrete breakpoint behavior and uses at least 4 semantic element names.

### Part C: Write a directed AI prompt (10 min)

Create a section titled `## AI prompt` and write a prompt (6–10 lines) that asks an AI to produce a Sprout Tasks screen **plan or mockup description** (not running code). Your prompt must include:
- the fictional app and screen purpose
- content hierarchy
- narrow and wide layout expectations (include ~360px and ~900px)
- semantic element requirements
- keyboard/focus and contrast expectations
- your spacing/type/color/component rules
- a constraint to avoid unnecessary decorative complexity

**Completion check:** a reader can point to where your prompt specifies hierarchy, breakpoints, semantics, accessibility, and design tokens.

### Part D: Verification checklist (10 min)

Create a section titled `## Verification checklist` with at least 8 observable checks. Include checks for:
- content hierarchy/order
- narrow-width behavior (~360px)
- wide-width behavior (~900px)
- semantic elements/labels
- keyboard navigation and visible focus
- contrast/readability or non-color meaning
- a clear loading or error state placement/message (static example is fine)

Use checklist format, for example:
- [ ] At ~360px, the layout is a single column and no horizontal scrolling is required to read the main content.
- [ ] The Add task control is a labeled action and can be reached and activated by keyboard with visible focus.

**Completion check:** every item is observable/testable (someone could answer yes/no by inspecting the described screen or plan).

### Part E: Fix a crammed screen (10 min)

An AI made this first version of the Sprout Tasks screen. Everything is there, but it is hard to use:

```text
+--------------------------------------------+
|     Sprout Tasks  Today's Garden Tasks     |
|Task name[__________]Water beds  Fri  [ ]   |
|  [Add task]Weed path [ ]  Sat              |
|Couldn't load tasks.   Sun Paint gate [ ]   |
|[Delete all tasks][Theme][Export]           |
+--------------------------------------------+
```

Create a section titled `## Crammed screen, fixed`:
1. **Find the problems:** list at least 5, and name each one as spacing, alignment or grouping.
2. **Group:** write down the groups the screen should have, from top to bottom. Name anything that does not belong on this screen, and say where it should go.
3. **Redraw it** with boxes and text. Write the gap in px inside a group and between groups.
4. **Write the request** you would send to the AI, in 3–5 sentences with exact values.

**Completion check:** the groups are easy to see without lines or colors, all content shares one left edge, every row has the same order, and no text became smaller.

### Optional self-review
Read your prompt and checklist as if you were the AI receiving it. Replace any vague phrase (like "user-friendly" or "modern") with a specific rule or observable outcome.

---

## Quiz (answers at the bottom)

1. What is **content hierarchy**, and why should it stay clear when a layout becomes responsive?
2. Give one example of how a Sprout Tasks screen might adapt from ~360px to ~900px without changing meaning.
3. Why is it not enough to say "it looks good on mobile"? What should you test instead?
4. What is a **semantic element**? Give two examples and explain what each communicates.
5. What does a **visible focus indicator** help with, and how can you test for it?
6. Why should error messages not rely on color alone?
7. What are the four parts of the small design system used in this lesson (spacing, type scale, colors, components), and why do they help when directing AI?
8. Write one observable check for a loading or error state on the Sprout Tasks screen.

<details>
<summary>Answers</summary>

1. **Content hierarchy** is the order of importance of information and actions. It should stay clear when responsive so users can still find the purpose, primary action, and key content quickly at any width.
2. Example: at ~360px the title, Add task form, and task list stack in one column; at ~900px the same elements remain in that order but sit in a comfortable centered width (or the form and list align with clearer spacing) without hiding or reordering the primary action. (Other answers are correct if meaning and relationships are preserved.)
3. Visual claims are guesses. You should test actual breakpoints and interaction: resize the viewport, check behavior at target widths, verify keyboard/focus behavior, and confirm that content and messages remain readable and usable.
4. A **semantic element** describes purpose/role, not just appearance. Examples: `button` communicates an action users can activate; `label` names an input; `main` identifies primary content; `header`/`section` group related content. (Any two correct examples with clear purpose are acceptable.)
5. A visible focus indicator shows which element is currently ready for keyboard input, helping keyboard users navigate without getting lost. You can test by pressing Tab/Shift+Tab through controls and confirming the focused element is clearly visible at each step.
6. Some people cannot perceive color differences reliably, and color may be affected by settings or environment. A text message (and clear placement/labels) ensures the meaning is understandable without relying on red/green or color alone.
7. The four parts are **spacing**, **type scale**, **colors**, and **components**. They provide concrete, reusable rules (design tokens and component expectations) so AI output is more consistent, specific, and easier to verify against observable criteria.
8. Example: "When tasks cannot be shown, the message 'Couldn't load tasks. Try again.' appears near the task list area as readable text." (Any clear, observable placement/message check is acceptable.)

</details>

---

## Your notes template

```text
Today I learned:
-
Content hierarchy on my screen:
- Most important:
- Second:
- Third:
Responsive behavior I will test:
- Narrow (~360px):
- Wide (~900px):
Spacing, alignment and grouping:
- Gap inside a group / between groups:
- What shares one left edge:
Accessibility checks I will do:
- Keyboard/focus:
- Contrast/non-color meaning:
- Loading/error message:
My small design system (tokens/components):
- Spacing:
- Type:
- Colors:
- Components:
One way I can direct AI more clearly:
-
Something I'm still unsure about:
-
```

**Tomorrow:** Backend routes, request validation, error handling, and environment variables — how the server receives requests, checks input safely, responds when things go wrong, and keeps configuration separate from code.