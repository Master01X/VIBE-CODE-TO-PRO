# Worked solution: Week 4 · Day 6: Architecture + Stack Choice — Plan the System and Pick Provisional Tools

This combined practice asks you to sketch a high-level architecture and then make a separate provisional stack decision. The first example follows Neighborhood Book Swap; the second remains a planning note, not an implementation.

## Create an architecture one-pager for a fictional product

**Purpose and users:** Neighborhood Book Swap helps a small local group list books to lend and request a swap. Members browse offers; a coordinator checks pending requests. Constraint: this is a beginner planning exercise, not a live service.

**Components:** Member interface lets people browse and request. Request handling checks and records a request. Book and request storage keeps the offer and its status. Coordinator view shows pending requests.

**Proposed stack:** Front end: provisional browser interface, because members need a simple shared view. Back end: Not decided, because the group's hosting and security needs are not known. Data storage: provisional structured records, because offers and requests are related; tradeoff is that more scale may require a different design.

**High-level folders:** `/docs` holds plans; `/app` contains member and coordinator areas; `/services` represents request rules; `/data` represents stored records. These are planning areas, not file-level instructions.

**Data flow:** A member chooses a listed book and submits a request. The Member interface sends the book and request details to Request handling. Request handling records a pending request in Book and request storage. Coordinator view reads the pending list and shows it to the coordinator.

**Diagram in words:** Member interface → Request handling → Book and request storage; Coordinator view → Book and request storage. The names match the components and the flow.

**Third parties:** No third-party services connected in this proposal.

**Decisions and tradeoffs:** Keep browsing and requesting as the core flow to fit the beginner scope; tradeoff is that richer communication waits. Separate request handling from storage so responsibilities are clear; tradeoff is a little more planning.

**Assumptions:** One small group and one coordinator are enough. **Risk:** request details may be visible to the wrong person. **Open question:** does the coordinator need sign-in?

## Write a provisional stack decision (no code)

For the second exercise, use the same Neighborhood Book Swap. Version one lets members browse offers and submit a request, while a coordinator checks pending requests.

Constraints include a browser-based experience, a beginner team, a short project timeline, limited budget, minimal personal data, and low maintenance. Option A is a static site with example listings and a manual request process. Its strengths are simplicity and low setup; its tradeoff is that it cannot manage shared requests automatically. Option B is a browser interface with an application service and managed shared storage. Its strength is that members and the coordinator can see the same request state; its tradeoffs are more components and additional privacy responsibilities.

**Provisional decision:** choose Option B only as a planning direction because a shared request list is central to the stated need. No vendor, account, endpoint or service is selected or connected. The alternative is Option A, which may be better for a paper prototype but does not support shared status.

**Assumption:** the coordinator can access pending requests without exposing them publicly. **Open question:** what access controls are needed? **Revisit trigger:** revisit the choice if privacy review shows that the proposed access model is unsuitable, or if the group decides a manual prototype is sufficient.

## What a strong answer shows

- The architecture names components consistently across responsibilities, flow and diagram.
- Stack items are marked chosen, provisional or not decided with reasons.
- Decisions connect to user needs and constraints and include tradeoffs.
- Facts, assumptions, risks and open questions are labelled.
- The stack record remains provisional and includes a clear revisit trigger.
