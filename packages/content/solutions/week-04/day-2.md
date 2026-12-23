# Worked solution: Week 4 - Day 2: The One-Page PRD

This practice asks you to turn yesterday's first spec into a short decision document. This example continues the library hold tracker; your own priorities and open questions can differ.

## Step 1: Gather your Day 1 inputs

Carry forward six points from the first spec:

- Problem: a reader can lose track of borrowed books and due dates.
- Target user: one adult reader managing a few books.
- Core feature: keep titles and due dates together and show what is due next.
- Scope: add a book, list it by due date, and mark it returned; no catalogue search or reminders.
- Constraints: planning only, sample data only, and no library account information.
- Early success check: a tester can add three sample books and identify the earliest due date in under two minutes.

These are decisions from the example's Day 1 spec, not claims about research. If you did not collect evidence in Day 1, record "None provided" rather than inventing user feedback.

## Step 2: Draft the core PRD sections

**Problem / context:** Fact: this is a planning example for a reader who wants borrowed-book details in one place. The reader needs to see each sample title's due date.

**Target user:** One adult reader who borrows a few books at a time.

**Goal:** Help the reader identify active borrowed books and the next due date.

**Must-haves:** Add a title and due date. Show active books in due-date order. Mark a book returned.

**Nice-to-haves:** Keep a returned-book history. Allow the reader to edit a due date.

**Out of scope:** Library sign-in, catalogue search, barcode scanning, reminders, multiple accounts, and recommendations.

The must-haves support the goal directly. The history and edit options improve convenience but can wait without preventing the main list from working.

## Step 3: Add constraints, assumptions, risks, and success criteria

**Constraints:** This is a paper PRD exercise with fictional data; no code or external library service is used.

**Assumptions:** A single list is useful to the target reader. The reader can enter a title and due date manually.

**Risks:** If the list does not make the next due date easy to spot, it may not solve the stated problem. A reader might also expect reminders, even though they are excluded.

**Measurable success criteria:** In a walkthrough, a tester adds three sample books and points to the earliest due date in under two minutes. In a second check, the tester marks one book returned and can tell which books remain active.

These are proposed checks, not results. No number of real readers or success rate is claimed.

## Step 4: Label facts, assumptions, and open questions

Label two known context items as facts: "Fact: the exercise is planning-only" and "Fact: the example's first version uses sample titles and dates." Label two unverified beliefs as assumptions: "Assumption: one list is enough for one reader" and "Assumption: manual due-date entry is acceptable."

Add an open question: "Open question: should returned books remain in a history, or disappear from the main list?" This question matters because it changes how a returned record is shown, but it does not need to be answered to describe the core scope.

Do not label the open question as an assumption or present either as user research.

The PRD can also state that the proposed success checks are criteria for a future walkthrough, not measured outcomes. That small distinction keeps a reader from mistaking a plan for evidence that the tracker has already helped someone.

## Step 5: Scope-creep check

If only the must-haves are delivered, the goal is still met: the reader can enter a book, view its due date, and mark it returned. Each must-have supports a visible part of that outcome.

Returned-book history and due-date editing move to nice-to-haves because the first version can be evaluated without them. Catalogue search, barcode scanning, reminders and accounts stay out of scope because each adds a separate service or workflow that is not needed to test the list. If new ideas arise, record them for later rather than silently adding them to the PRD.

This check is not a permanent ban on those features. It says only that they are not necessary for this version's goal; new evidence or a changed goal could justify revisiting them.

## Step 6: Decide what users can change

**Users can change:** the order of the list, because some readers think in due dates and others look for a title. Default: due date first, since the goal is to see what is due next. Theme, because some people read in the dark. Default: the same as the device.

**Not a setting:** the color of the due-date label. Nobody's task gets easier with another color, so the product picks one readable color.

**Expected, but not needed here:** account settings and sign out, because this version has no accounts.

**Always possible:** export the list as a file, and delete all books after a clear warning. The titles somebody borrows are personal, so both belong in the first version.

## What a strong answer shows

- The PRD carries forward the same problem, audience and first-version scope.
- Must-haves, nice-to-haves and exclusions are distinct.
- At least two success checks can be observed without relying on opinions.
- Facts, assumptions and open questions are labelled honestly.
- Each must-have is necessary for the stated goal.
