# Week 4 ┬╖ Day 6: The Architecture One-Pager

**Study time:** ~1.5 hrs  |  **Reading:** ~45 min  |  **Practice:** ~35 min  |  **Quiz + notes:** ~10 min

## What you'll learn today
- What an **architecture one-pager** is: a concise communication artifact, not production code and not a guarantee
- How to record a system's purpose, main parts, responsibilities, data flow, third-party services, constraints, and reasons for choices
- How to describe a proposed stack and a high-level folder structure while clearly marking what is provisional or not decided
- How to draw a simple text-based component/data-flow diagram and write a numbered data-flow description that agree
- How to justify choices against product needs and constraints, label assumptions and tradeoffs, and avoid implementation-level detail
- How to note when third-party services are involved and what data would leave the system (or explicitly state that none are connected)

---

## 1. Why teams write an architecture one-pager

After you have a PRD and a beginner-friendly data model, you still need a way to explain **how the system might fit together at a high level**. That is the job of an architecture one-pager.

An **architecture one-pager** is a short document that helps people share the same mental model. It records:

- what the product is trying to do
- who the main users or actors are
- the major components and what each one is responsible for
- how data moves through the system
- which third-party services may be involved and what data would leave the system
- key decisions, reasons, assumptions, risks, and open questions

It is a **communication artifact**. It helps a team discuss, review, and refine a proposal before building. It is **not** production code, not a full technical specification, and not a guarantee that the system will work exactly as written.

Think of it like a map sketch for a trip: useful for planning and alignment, but not the same thing as the road itself.

---

## 2. What belongs on the page (and what does not)

A good one-pager stays high-level and readable. It should make the system understandable in a few minutes.

### Include

- **Purpose and users:** what problem the system addresses and who uses it
- **Components and responsibilities:** the main parts and what each part owns
- **Proposed stack:** front end, back end, data storage, and other major choices ΓÇö including **"Not decided"** where appropriate
- **High-level folder structure:** a rough organization of the project, not every file
- **Data flow:** a numbered sequence showing how information moves for an important user action
- **Third-party services:** external services the system may rely on, and what data would be sent to them (or an explicit statement that none are connected)
- **Decisions and rationale:** why a choice fits the product needs and constraints
- **Assumptions, risks, and open questions:** what is still uncertain

### Avoid

- implementation-level detail such as function names, class names, database column types, API endpoint signatures, or deployment scripts
- pretending every choice is final
- claiming a stack, vendor, or pattern is universally best
- hiding uncertainty

A useful rule: if a detail is mainly about *how to code it*, it probably does not belong on the one-pager. If a detail helps people understand *what the parts are, how they connect, and why the proposal makes sense*, it probably does.

---

## 3. Facts, assumptions, and provisional choices

Architecture discussions often mix things we know with things we are guessing. A strong one-pager separates them clearly.

| Label | Meaning | Example wording |
|---|---|---|
| **Fact** | Something known from the product need, constraint, or stated context | "Fact: the product must work for a small group of classmates." |
| **Assumption** | Something believed to be true but not yet confirmed | "Assumption: most users will check in once per day." |
| **Provisional choice** | A proposed decision that could change when constraints or evidence change | "Provisional: use a hosted database service to reduce setup effort." |
| **Not decided** | A choice intentionally left open | "Authentication provider: Not decided." |

Labeling uncertainty is not weakness. It prevents misunderstandings and makes later decisions easier to review.

---

## 4. A template you can reuse

Use this structure for a one-page architecture proposal:

```text
# Architecture One-Pager: [Product name]

## 1. Purpose and users
- Problem:
- Primary users/actors:
- Key constraint(s):

## 2. Components and responsibilities
- [Component]: [responsibility]
- [Component]: [responsibility]

## 3. Proposed stack (provisional / not decided allowed)
- Front end: [choice or Not decided] ΓÇö [reason]
- Back end: [choice or Not decided] ΓÇö [reason]
- Data storage: [choice or Not decided] ΓÇö [reason]
- Other: [choice or Not decided] ΓÇö [reason]

## 4. High-level folder structure
- /[area] ΓÇö [what lives here]
- /[area] ΓÇö [what lives here]

## 5. Data flow (numbered)
1. [Actor] does [action] in [component]
2. [Component] sends/requests [data]
3. [Component] stores/returns [data]

## 6. Third-party services and data leaving the system
- Service: [name or None]
  - Purpose:
  - Data that would leave the system:
  - Status: Fact / Assumption / Provisional
(If none: "No third-party services connected in this proposal.")

## 7. Key decisions and reasons
- Decision: [choice]
  - Why it fits product needs/constraints:
  - Tradeoff:

## 8. Assumptions, risks, and open questions
- Assumptions:
- Risks:
- Open questions:
```

Notice that the template asks for **reasons and tradeoffs**, not just tool names. "We chose X because it is popular" is weak. "We provisionally chose X because the team needs a simple prototype and low setup effort, with the tradeoff of less flexibility later" is much more useful.

---

## 5. Worked example: "Study Buddy Check-In" (fictional, beginner product)

This example is intentionally small and provisional. It shows how the parts fit together without going into implementation detail.

### Architecture One-Pager: Study Buddy Check-In

#### 1. Purpose and users
- **Problem (fact):** a small study group wants a simple way to record daily check-ins so members can see who plans to study today.
- **Primary users/actors (fact):** study group members; a group organizer who reviews participation.
- **Key constraints (fact/provisional):** beginner team, small audience, short timeline, no need for real-time collaboration in the first version (provisional scope).

#### 2. Components and responsibilities
- **Web interface:** lets a member submit a check-in and view today's group list.
- **Application logic:** applies basic rules (for example, one check-in per member per day) and prepares data for display.
- **Data storage:** keeps member names/identifiers used in this example and daily check-in records.
- **Email notification service (provisional, optional):** would send a daily reminder if reminders are included later.

#### 3. Proposed stack (provisional / not decided allowed)
- **Front end:** Not decided ΓÇö reason: the team first needs to confirm whether a single-page view is enough for the prototype.
- **Back end:** Not decided ΓÇö reason: choice depends on team familiarity and hosting constraints still under review.
- **Data storage:** Provisional: simple structured store for members and check-ins ΓÇö reason: the data model is small and relationship-based; tradeoff: may need revisiting if features grow.
- **Hosting/deployment:** Not decided ΓÇö out of scope for this one-pager.

#### 4. High-level folder structure
- `/docs` ΓÇö planning artifacts such as PRD, data model notes, and this architecture one-pager
- `/app` ΓÇö user-facing screens and interaction flow (high-level area, not specific files)
- `/services` ΓÇö application rules and coordination between interface and data storage
- `/data` ΓÇö data-shape definitions or storage-related organization at a high level
- `/tests` ΓÇö future checks for important behaviors (placeholder area)

#### 5. Data flow (numbered)
1. A study group member opens the **Web interface** and submits today's check-in.
2. The **Web interface** sends the check-in details (member identity used in the app and selected date/status) to the **Application logic**.
3. The **Application logic** checks the basic rule for that day and asks **Data storage** to save or update the check-in record.
4. **Data storage** confirms the saved record to the **Application logic**.
5. The **Application logic** returns the updated result to the **Web interface**.
6. The **Web interface** shows the updated daily check-in list to the member.

#### 6. Third-party services and data leaving the system
- **Service:** None connected in the current proposal (fact for this version).
  - **Purpose:** not applicable.
  - **Data that would leave the system:** none.
  - **Status:** Fact.
- **Possible future service (provisional):** Email notification service.
  - **Purpose:** send optional reminder messages.
  - **Data that would leave the system:** member email address and reminder content, only if reminders are added and approved.
  - **Status:** Provisional / assumption-dependent.

#### 7. Key decisions and reasons
- **Decision:** keep one core flow (submit and view daily check-ins).
  - **Why it fits:** matches the small-group need and beginner timeline.
  - **Tradeoff:** fewer features now; advanced tracking is postponed.
- **Decision:** separate interface, application logic, and data storage at a high level.
  - **Why it fits:** makes responsibilities easier to explain and change.
  - **Tradeoff:** slightly more planning up front, but clearer communication.
- **Decision:** leave specific front-end/back-end technologies as **Not decided**.
  - **Why it fits:** the team should choose based on confirmed constraints and skills (covered in more detail next lesson).
  - **Tradeoff:** less specificity now, but avoids premature commitment.

#### 8. Assumptions, risks, and open questions
- **Assumptions:** members only need a daily status; group size stays small.
- **Risks:** if reminders or multiple groups are required, responsibilities and data flow may need revision.
- **Open questions:** Is sign-in required? What exact data identifies a member? Are reminders in scope?

### Text-based component/data-flow diagram

```text
[Study group member]
        |
        | (1) submit/view check-in
        v
+------------------+      (2) check-in details       +-------------------+
|  Web interface   | ------------------------------> | Application logic |
+------------------+ <------------------------------ +-------------------+
        ^                     (5) result/status              |
        |                                                   | (3) save/read
        | (6) show updated list                             v
        |                                            +--------------+
        +-------------------------------------------- | Data storage |
                                                     +--------------+

Third-party services: None connected in current proposal.
(Possible future, provisional: Email notification service would receive
member email + reminder content only if reminders are added.)
```

**Consistency check:** the diagram names the same components as sections 2 and 5 (Web interface, Application logic, Data storage), shows the same core flow direction, and states that no third-party service is connected in the current proposal.

---

## 6. How to justify choices against constraints

Good architecture reasoning connects a choice to a need. A simple pattern is:

> **Because** [constraint or product need], **we propose** [choice], **so that** [benefit], **accepting** [tradeoff]. **Status:** [fact/assumption/provisional].

Examples:
- Because the first version serves a small study group, we propose a simple structured data store, so that the data model stays easy to understand, accepting that future features may require changes. **Status:** provisional.
- Because the team has not confirmed deployment or team skills yet, we mark the back-end technology as **Not decided**, so that the stack choice can be made against real constraints later. **Status:** fact about current planning state.

This keeps the one-pager honest. It also avoids the trap of picking tools first and inventing reasons later. Choosing among specific stacks is a separate decision step (tomorrow's focus); today's goal is to communicate a clear proposal and its rationale.

---

## 7. Keep it useful: the one-page discipline

If your one-pager starts to read like build instructions, zoom back out. Ask:

- Can someone understand the main parts and flow in a few minutes?
- Does every named component appear in the responsibilities and data flow?
- Are third-party services and outgoing data named clearly, or explicitly marked as none?
- Are facts, assumptions, and provisional choices labeled?
- Do reasons mention constraints or product needs, not just preferences?
- Have I avoided implementation-level detail?

A one-pager is most useful when it is easy to review and easy to revise.

---

## Key terms (add to your notes)

| Term | Meaning |
|---|---|
| **Architecture one-pager** | A concise document that communicates a proposed system's parts, responsibilities, data flow, external services, constraints, and rationale |
| **Component** | A major part of the system with a specific responsibility (for example, interface, application logic, or data storage) |
| **Responsibility** | What a component is accountable for doing or owning |
| **Data flow** | The path information follows through the system during an action |
| **Third-party service** | An external service outside your system that may receive data or provide a capability |
| **Constraint** | A limit or requirement that shapes decisions (such as time, team skill, audience size, or privacy needs) |
| **Tradeoff** | What you gain and what you give up when choosing one option over another |
| **Assumption** | Something treated as likely true for planning but not yet confirmed |
| **Provisional choice** | A proposed decision that may change as you learn more |
| **Rationale** | The reason a choice fits the product needs and constraints |

---

## Practice / Exercise (Γëê35 min): Create an architecture one-pager for a fictional product

**Scenario (fictional):** "Neighborhood Book Swap" is a beginner project idea for a small local group. Members want to list books they can lend, browse available books, and request a swap. A coordinator wants to see which requests are pending. This is a planning exercise only.

### Your task
Create your own architecture one-pager for **Neighborhood Book Swap** using the template from this lesson. Write it in your notes or a disposable document. **Do not write code, create accounts, use API keys, connect to live services, transfer data, or deploy anything.**

### Include all of the following
1. **Purpose and users:** problem, primary users/actors, and at least one key constraint.
2. **Components and responsibilities:** at least three components with clear responsibilities.
3. **Proposed stack:** include front end, back end, and data storage; mark each as a choice, provisional, or **Not decided**, with a short reason.
4. **High-level folder structure:** 3ΓÇô5 top-level areas with one-line descriptions (no file-level implementation detail).
5. **Data flow:** a numbered flow for one action (for example, "member requests a swap").
6. **Text-based component/data-flow diagram:** ASCII/text diagram that matches your components and flow.
7. **Third-party services and data leaving the system:** either name a possible service and what data would leave the system, or explicitly state **"No third-party services connected in this proposal."**
8. **Key decisions and reasons:** at least two decisions justified by constraints or product needs, each with a tradeoff.
9. **Assumptions, risks, and open questions:** label items clearly.

### Observable completion criteria
You are done when:
- [ ] The one-pager contains all nine sections/items listed above.
- [ ] Every component named in the diagram appears in the components list and the data flow, with consistent names.
- [ ] The data-flow steps form a clear sequence that matches the diagram's connections.
- [ ] Third-party services are either named with purpose and outgoing data labeled, or explicitly stated as none.
- [ ] Each stack element is marked as chosen, provisional, or **Not decided**, with a reason.
- [ ] At least two decisions include a constraint/product need and a tradeoff.
- [ ] Facts, assumptions, and provisional choices are labeled (no unlabeled guesses presented as facts).
- [ ] The document stays high-level (no implementation-level detail, no code, no accounts/keys/live services/data transfers/deployment).

---

## Quiz (answers at the bottom)

1. What is an architecture one-pager, and what is it **not**?
2. Why is it useful to mark some stack items as **provisional** or **Not decided**?
3. What must be true for a text-based diagram and a numbered data-flow description to be consistent?
4. If a proposal uses no external services, what should the one-pager say in the third-party services section?
5. Give one example of a strong rationale for an architecture choice. What makes it stronger than "this tool is popular"?
6. Name two kinds of details that are too implementation-level for an architecture one-pager.

<details>
<summary>Answers</summary>

1. An architecture one-pager is a concise communication artifact that describes a proposed system's purpose, components, responsibilities, data flow, external services, constraints, and rationale. It is **not** production code, not a complete technical specification, and not a guarantee that the system will work as proposed.
2. Marking items as provisional or not decided makes uncertainty visible, avoids premature commitment, and shows that choices should be made against confirmed constraints, product needs, and evidence rather than guessed as final.
3. They must name the same components, show the same direction/sequence of interactions for the described action, and agree about data stores and third-party services involved (or clearly state none are connected).
4. It should explicitly state that no third-party services are connected in the proposal (and, if relevant, clearly label any possible future service as provisional with what data would leave the system if added later).
5. Example: "Because the first version is for a small group on a short timeline, we propose a simple structured data store so the team can model check-ins clearly, accepting limited flexibility if requirements grow." It is stronger because it ties the choice to a constraint/product need and names a tradeoff, instead of relying on popularity.
6. Examples include function or class names, database column types or schemas in full detail, specific API endpoint signatures, framework-specific file-by-file code structure, configuration snippets, and deployment scripts/commands.
</details>

---

## Notes / architecture one-pager template

```text
Date:
Product (fictional or proposed):
One-page goal (what this artifact communicates):

## 1. Purpose and users
- Problem (fact/assumption):
- Primary users/actors:
- Key constraint(s):

## 2. Components and responsibilities
- Component:
  - Responsibility:
- Component:
  - Responsibility:
- Component:
  - Responsibility:

## 3. Proposed stack (provisional / not decided allowed)
- Front end: [choice | provisional | Not decided] ΓÇö reason:
- Back end: [choice | provisional | Not decided] ΓÇö reason:
- Data storage: [choice | provisional | Not decided] ΓÇö reason:
- Other: [choice | provisional | Not decided] ΓÇö reason:

## 4. High-level folder structure
- /... ΓÇö purpose
- /... ΓÇö purpose
- /... ΓÇö purpose

## 5. Data flow (numbered)
1.
2.
3.
4.

## 6. Text-based diagram
[Paste ASCII diagram here]

## 7. Third-party services and data leaving the system
- None connected in this proposal.
OR
- Service:
  - Purpose:
  - Data that would leave the system:
  - Status (fact/assumption/provisional):

## 8. Key decisions and reasons
- Decision:
  - Fits which constraint/product need:
  - Tradeoff:
  - Status:

## 9. Assumptions, risks, and open questions
- Assumptions:
- Risks:
- Open questions:

Consistency check:
- [ ] Diagram names match components and data flow
- [ ] Third-party services/outgoing data are explicit or stated as none
- [ ] Facts, assumptions, and provisional choices are labeled
```

---

**Tomorrow:** Choosing a stack ΓÇö comparing options against your project's needs and constraints so you can make a reasoned, provisional choice.
