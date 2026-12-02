# Worked solution: Week 4 · Day 3: User Stories and Flows — From Needs to a Clear Path

This practice asks you to turn the fictional Neighborhood Book Swap PRD into user stories, observable checks and a text flow. This is one coherent version; other wording can work if it remains within the same scope.

## Task 1: Write 2–3 user stories

**Story 1:** As a neighbor with a book to lend, I want to post its title and my owner nickname so that other neighbors can see the offer.

Acceptance criteria:

- The offer form has a title field and an owner nickname field.
- When both fields contain text and the offer is submitted, the new title and nickname appear in the available offers list.
- If the title is missing, the offer is not added and a clear message identifies the missing title.

**Story 2:** As a neighbor looking for a book, I want to browse available offers so that I can decide which offer to request.

Acceptance criteria:

- The Available Offers screen shows each available book title and owner nickname.
- Each offer has a clearly labelled Request button.
- If there are no offers, the screen explains that the list is empty instead of appearing broken.

**Story 3:** As a coordinator, I want to see pending requests so that I can review which offers need attention.

Acceptance criteria:

- The coordinator view lists pending requests and the associated book title.
- A request changes from pending only after the coordinator takes a visible action.

The stories describe user goals and benefits, not implementation work such as "create a database table."

## Task 2: Map a text-based flow

Choose the goal "post an offer and confirm it appears."

**Start state:** Screen: Available Offers. A neighbor sees existing placeholder offers or the empty-state message.

**Happy path:** The neighbor taps "Post a book." The system opens Screen: New Offer. The neighbor enters "Sample Mystery Novel" and nickname "Avery", then taps "Publish offer." The system checks that the title is present, adds the offer, and returns to Screen: Available Offers. The new title and nickname appear in the list. Completion is visible because the offer can be seen.

**Alternate state:** The neighbor leaves the title blank and taps "Publish offer." The system stays on New Offer and displays "Enter a book title." The nickname remains visible so the user can correct the missing value. The offer is not added until the title is supplied.

This flow uses only placeholder details. It does not add messaging, accounts, payment or delivery steps, which the PRD explicitly excludes.

## Task 3: Self-check

Each story identifies a user, an action and a benefit. The acceptance criteria are observable: a reviewer can see fields, labels, list content, and validation behavior without inspecting code.

The flow includes a start state, user actions, system responses, destination state and completion. Both paths remain within the requirement to post and browse offers. "Create a database table" would be an implementation task, not a user story, because it describes internal work rather than a user goal.

The coordinator story is included because pending requests are named in the scenario. It does not add a new public feature such as chat or payment. All names are fictional examples, not claims about a real neighborhood.

If one criterion is difficult to observe, rewrite it as a clear screen result or action. For example, "requests are easy to manage" is vague, while "the coordinator can see the book title beside each pending request" can be checked directly.

## What a strong answer shows

- Two or three stories follow the user, capability and benefit pattern.
- Acceptance criteria describe visible, testable behavior.
- User goals are not confused with implementation tasks.
- The flow includes a happy path and a relevant alternate state.
- The work stays within the stated PRD and placeholder context.
