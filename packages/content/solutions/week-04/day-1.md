# Worked solution: Week 4 · Day 1: From Idea to a Testable First Spec

This practice asks you to turn a rough idea into a first spec that someone else can understand and check. Here is one good way to do it using the lesson's library hold tracker idea; your audience, scope, and measures can differ.

## Step 1: Choose a rough idea

The original idea is: "A tool to help someone track library books they borrowed." Keep that sentence unchanged at the top of your notes. It is intentionally broad: it does not yet say who is borrowing the books, what details matter, or how the tool helps.

For this example, I will focus on one reader keeping track of books borrowed from a local library. I will not quietly expand the idea to include a library's full catalogue, reading recommendations, group accounts, or automatic due-date messages. Those may be future ideas, but they are not part of this first pass.

This sentence is not yet a promise about what readers need. It simply gives the idea a clear starting shape so that the next step can name the difficulty and decide what evidence would help.

## Step 2: Fill the compact idea-to-spec template

**User problem:** A reader can forget which books they borrowed and when each is due because the details are written in different places.

**Target audience:** One adult reader borrowing a few library books at a time and using a browser on a phone or computer.

**Core feature:** Record each borrowed book's title and due date in one list, then show which due date comes next.

**Scope, in:** Add a book with a title and due date. View the saved books in due-date order. Mark a book as returned.

**Scope, out:** Library catalogue search, barcode scanning, reminders, multiple users, and library account sign-in.

**Constraints:** Planning only; use fictional examples and no personal library account details. The first version should be simple enough to explain in one study session.

**Success criteria:** A tester can add three sample books and identify which is due first in under two minutes. A tester can mark one sample book returned and see it clearly separated from active books.

**Evidence:** None provided.

**Assumptions:** A reader wants one list rather than separate notes. Sample titles and dates are enough to test the flow.

**Open questions:** Should returned books remain visible in a history? Should the due date be editable after saving?

## Step 3: Make it testable

Replace the vague phrase "track books easily" with observable checks. For example, "A tester adds three sample titles and due dates in under two minutes" names the action, amount and time. "A tester can correctly identify the earliest due date from the list" says exactly what to observe.

Check that the feature addresses the problem: keeping a due date beside each borrowed title gives the reader one place to look. Keep the scope boundary explicit. Adding barcode scanning would not be required to test the main list, so it remains out for now.

The problem and audience are still assumptions because no real reader interviews were supplied. Do not write that readers have been surveyed or that the idea is proven. The success checks are proposed test conditions, not results already observed.

## Step 4: Self-check

A reviewer can identify the first version's purpose: help one reader see borrowed books and due dates together. The included actions are adding a title and due date, viewing the list, and marking a book returned. The excluded items prevent the plan from turning into a full library service.

The criterion can be checked using fictional sample books and dates without code or a real account. If the reviewer asks whether the app sends reminders, the answer is clear: reminders are out of scope. An open question about keeping returned-book history is visible rather than silently decided.

If a reviewer cannot explain how the success checks relate to the problem, revise the feature or the checks before moving on. The aim is a first testable pass, not a complete product plan.

## What a strong answer shows

- The original idea is preserved before it is refined.
- User problem and target audience are specific and clearly labelled.
- One core capability connects directly to the stated problem.
- Scope includes at least two items in and two items out.
- Success criteria are observable, while evidence, assumptions and questions remain distinct.
