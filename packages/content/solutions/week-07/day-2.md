# Worked solution: Week 7 · Day 2: Responsive Layouts, Accessibility Basics, and a Small Design System

This practice asked you to plan the Sprout Tasks screen: a small design system, a layout described in words for narrow and wide screens, one directed prompt for an AI, and a checklist of observable checks. Here is one good way to do it, and your own plan can differ.

## Part A: Define a small design system

Four spacing values: 4 pixels for tight gaps inside a row, 8 pixels between a label and its input, 16 pixels between the form and the list, and 24 pixels around page edges and between major sections. Four values are enough for one screen, and keeping the set small is what makes it feel consistent.

Four type roles: page title at 24 pixels bold, section heading at 18 pixels semibold, body text and field labels at 16 pixels, and helper or error text at 14 pixels. Note that error text is never smaller than 14 pixels and never only coloured; it always carries words.

Six colour roles with one job each. Text is #1F2933 on the page background #F7F9FC. The primary action, the Add task button, is #1D6F42. Borders are #D5DDE5. Error text is #B42318. The focus ring is #0B5FFF. Each has a name, so a prompt can refer to "primary action" instead of "that green".

Four components, each with one rule. The primary button always carries a text label and shows the focus ring when reached by keyboard. The text input always has a visible label above it, never a placeholder standing in for the label. The task row shows the task name first, then the date, and never truncates the name without a way to read the rest. The status message sits directly below the section heading and states what happened in words, such as "Loading tasks" or "Couldn't load tasks. Try again."

That is the whole system: four spacings, four type sizes, six colours, four components. Another person could apply it to a new screen without asking you a question, which is the test the practice sets.

## Part B: Sketch the responsive layout in words

Content hierarchy from top to bottom: the page title "Today's Garden Tasks", then the Add task form, then the list of today's tasks, with status messages appearing just above the list. The title says where you are, the form is the main action, and the list is what most people came to read.

At about 360 pixels wide the page is a single column. The header holds the app name and title. The form follows: label, full-width input, then the Add task button on its own line at full width, because a button squeezed beside an input at this width loses both its label and its focus ring. The task list stacks one card per row with 8-pixel gaps. A loading or error message appears directly under the "Today's tasks" heading and above where the cards would be, so it describes the thing it is about.

At about 900 pixels the order does not change. The header stays at the top, the form moves to a single row with the input taking the remaining width and the button beside it, and the list sits in a column about 640 pixels wide, centred, so lines stay comfortable to read. Empty space on either side is left alone rather than filled with decoration.

The semantic structure is a header with the app name and page title, a main area holding the form and the list, form controls built from a label, an input and a button, a section for "Today's tasks", and a status area that announces changes as they happen. Where the real project uses different tags, that is to confirm; the plan states the roles.

## Part C: Write a directed AI prompt

Here is a prompt that fills the brief in eight sentences.

"Plan a one-screen layout for Sprout Tasks, a simple task list for a community garden club, and describe it in words rather than writing code. The screen has one purpose: let a member add a task and see today's tasks. Keep this content hierarchy: page title 'Today's Garden Tasks', then the Add task form, then the task list, with any loading or error message directly above the list. Use semantic regions: a header, a main area, a section for today's tasks, a labelled text input and a button for adding. At about 360 pixels wide, use a single column with a full-width input and a full-width Add task button below it, and no horizontal scrolling. At about 900 pixels wide, keep the same order in a centred column of about 640 pixels, with the input and button on one row. Use this design system: spacing 4, 8, 16 and 24 pixels; type 24 bold for the title, 18 semibold for section headings, 16 for body and labels, 14 for helper and error text; colours text #1F2933, background #F7F9FC, primary #1D6F42, border #D5DDE5, error #B42318, focus #0B5FFF. Every action must be reachable by Tab with a clearly visible focus ring, and the error example must be readable text, not colour alone. Do not add extra pages, gradients or decorative animation."

Read it back as the AI would. Hierarchy, both widths, semantics, keyboard and focus, contrast and the token values are all named in a form you can check afterwards.

## Part D: Verification checklist

Each line can be answered yes or no by looking at the screen or the plan.

- At about 360 pixels wide, the content is one column and the main content needs no horizontal scrolling.
- At about 360 pixels wide, the Add task button is at least as wide as the input and sits directly below it, with 8 pixels between them.
- At about 900 pixels wide, the title, form and list keep the same order and the list column stays around 640 pixels.
- The page title is the largest text on the screen and the section heading is larger than body text.
- The task input has a visible label reading "Task name", not only placeholder text.
- Pressing Tab reaches the input, then the Add task button, in that order, and each shows the #0B5FFF focus ring.
- Pressing Enter in the input, or Space on the focused button, adds a task.
- Body text is readable against the #F7F9FC background at default zoom and at 200 percent zoom.
- The error state reads "Couldn't load tasks. Check your connection and try again." as text, not as a red border alone.
- The loading message appears directly above the list area, not in a corner or across the whole screen.

Ten checks, all observable. A phrase like "looks clean" would not survive this list, which is the point.

## Part E: Fix a crammed screen

Six problems stand out. Grouping: the input sits in the same row as the first task, so the two look like one thing. Grouping: the error message stands beside a task instead of above the list. Grouping: Delete all tasks, Theme and Export sit under the list as if they were part of today's work. Alignment: the title is centered, while everything else starts at the left. Alignment: the date and the checkbox change places from row to row. Spacing: there is no gap between the title, the form and the list.

The screen needs three groups: the title, the Add task form and today's tasks. Theme and Export move to Settings. Delete all tasks also moves there, to the end and apart from the rest, because it cannot be undone.

In the new version the app name and the page title come first, at the left edge. After 24 pixels comes the form: the label, then 8 pixels, the input, then 8 pixels, the Add task button. After another 24 pixels comes the heading for today's tasks, with the error message directly below it. Every row then has the same order: checkbox, task name, and the date at the right, with 8 pixels between the rows.

The request to the AI could be: "Split the screen into three groups: title, Add task form, and today's tasks. Use 8 pixels inside a group and 24 pixels between groups. Align the title, the form and the rows on one left edge, and give every row the order checkbox, name, date. Move Theme, Export and Delete all tasks to Settings. Keep all text sizes as they are."

## What a strong answer shows

- A design system with a small, closed set of values that another person could apply without asking.
- A layout plan that keeps the same hierarchy at both widths and states a concrete behaviour at 360 and 900 pixels.
- A prompt whose parts can each be traced to hierarchy, breakpoints, semantics, accessibility or a design token.
- Checklist items a stranger could mark yes or no, with no reliance on taste or on colour alone.
- Plain, calm language about error and loading states, close to the content they describe.
