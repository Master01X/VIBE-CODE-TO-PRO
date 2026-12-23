# Week 4 · Day 6: Architecture + Stack Choice — Plan the System and Pick Provisional Tools

**Study time:** ~3 hrs  |  **Part 1 (Architecture one-pager):** ~1.5 hrs  |  **Part 2 (Choosing a stack):** ~1.5 hrs

This combined lesson covers two connected planning steps in one day: first, describe how your system fits together at a high level (architecture one-pager), then choose provisional technologies for those parts based on needs and constraints (stack choice).

---

## Part 1: The Architecture One-Pager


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
- **Proposed stack:** front end, back end, data storage, and other major choices — including **"Not decided"** where appropriate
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
- Front end: [choice or Not decided] — [reason]
- Back end: [choice or Not decided] — [reason]
- Data storage: [choice or Not decided] — [reason]
- Other: [choice or Not decided] — [reason]

## 4. High-level folder structure
- /[area] — [what lives here]
- /[area] — [what lives here]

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
- **Front end:** Not decided — reason: the team first needs to confirm whether a single-page view is enough for the prototype.
- **Back end:** Not decided — reason: choice depends on team familiarity and hosting constraints still under review.
- **Data storage:** Provisional: simple structured store for members and check-ins — reason: the data model is small and relationship-based; tradeoff: may need revisiting if features grow.
- **Hosting/deployment:** Not decided — out of scope for this one-pager.

#### 4. High-level folder structure
- `/docs` — planning artifacts such as PRD, data model notes, and this architecture one-pager
- `/app` — user-facing screens and interaction flow (high-level area, not specific files)
- `/services` — application rules and coordination between interface and data storage
- `/data` — data-shape definitions or storage-related organization at a high level
- `/tests` — future checks for important behaviors (placeholder area)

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
  - **Why it fits:** the team should choose based on confirmed constraints and skills (covered in Part 2 of this lesson).
  - **Tradeoff:** less specificity now, but avoids premature commitment.

#### 8. Assumptions, risks, and open questions
- **Assumptions:** members only need a daily status; group size stays small.
- **Risks:** if reminders or multiple groups are required, responsibilities and data flow may need revision.
- **Open questions:** Is sign-in required? What exact data identifies a member? Are reminders in scope?

### Text-based component/data-flow diagram

```text
[Study group member]
        |            ^
        | (1) submit | (6) show updated list
        v            |
+------------------+      (2) check-in details       +-------------------+
|  Web interface   | ------------------------------> | Application logic |
+------------------+ <------------------------------ +-------------------+
                              (5) updated result          |        ^
                                                 (3) save |        | (4) saved record
                                                          v        |
                                                       +--------------+
                                                       | Data storage |
                                                       +--------------+

Third-party services: None connected in current proposal.
(Possible future, provisional: Email notification service would receive
member email + reminder content only if reminders are added.)
```

**Consistency check:** the diagram names the same components as sections 2 and 5 (Web interface, Application logic, Data storage), shows the same six steps in the same order, and states that no third-party service is connected in the current proposal.

---

## 6. How to justify choices against constraints

Good architecture reasoning connects a choice to a need. A simple pattern is:

> **Because** [constraint or product need], **we propose** [choice], **so that** [benefit], **accepting** [tradeoff]. **Status:** [fact/assumption/provisional].

Examples:
- Because the first version serves a small study group, we propose a simple structured data store, so that the data model stays easy to understand, accepting that future features may require changes. **Status:** provisional.
- Because the team has not confirmed deployment or team skills yet, we mark the back-end technology as **Not decided**, so that the stack choice can be made against real constraints later. **Status:** fact about current planning state.

This keeps the one-pager honest. It also avoids the trap of picking tools first and inventing reasons later. Choosing among specific stacks is a separate decision step (Part 2 of this lesson); the goal of Part 1 is to communicate a clear proposal and its rationale.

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

## Practice / Exercise (≈35 min): Create an architecture one-pager for a fictional product

**Scenario (fictional):** "Neighborhood Book Swap" is a beginner project idea for a small local group. Members want to list books they can lend, browse available books, and request a swap. A coordinator wants to see which requests are pending. This is a planning exercise only.

### Your task
Create your own architecture one-pager for **Neighborhood Book Swap** using the template from this lesson. Write it in your notes or a disposable document. **Do not write code, create accounts, use API keys, connect to live services, transfer data, or deploy anything.**

### Include all of the following
1. **Purpose and users:** problem, primary users/actors, and at least one key constraint.
2. **Components and responsibilities:** at least three components with clear responsibilities.
3. **Proposed stack:** include front end, back end, and data storage; mark each as a choice, provisional, or **Not decided**, with a short reason.
4. **High-level folder structure:** 3–5 top-level areas with one-line descriptions (no file-level implementation detail).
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
- Front end: [choice | provisional | Not decided] — reason:
- Back end: [choice | provisional | Not decided] — reason:
- Data storage: [choice | provisional | Not decided] — reason:
- Other: [choice | provisional | Not decided] — reason:

## 4. High-level folder structure
- /... — purpose
- /... — purpose
- /... — purpose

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



---

## Part 2: Choosing a Stack

**Study time:** ~1.5 hrs  |  **Reading:** ~45 min  |  **Worked example:** ~20 min  |  **Practice:** ~20 min  |  **Quiz + notes:** ~5 min

## What you'll learn today
- What a **technology stack** is and how it differs from **architecture**
- A simple, beginner-friendly process for choosing a stack based on real needs and constraints
- What people mean by **"boring technology"** and why that can be a smart default
- How to compare at least two plausible options, make a provisional choice, and name tradeoffs
- How to record a stack decision (including alternatives and when to revisit it)
- How to use AI suggestions safely without trusting package names or claims you have not checked

---

## 1. Stack vs architecture: related, not the same

In Week 7 you have been thinking about how an app is organized (its parts and how data flows). Two words often get mixed up:

| Concept | What it describes | Example questions |
|---|---|---|
| **Architecture** | The **system parts and relationships**: what components exist, what each is responsible for, and how data moves between them | "Where does the data live?" "What talks to what?" "What happens when a user submits a form?" |
| **Technology stack** | The **specific technologies selected** to build those parts (languages, frameworks, databases, hosting, tools) | "Which frontend framework?" "Which database?" "Where will we host it?" |

**A helpful way to remember:** architecture is the *map of roles and connections*; the stack is the *set of tools you pick for each role*.

You can sketch the same architecture (for example, browser UI → backend API → database) and still choose different stacks. And the same stack can be used in different architectures. They influence each other, but they are not the same decision.

> **Not today's lesson:** This is not an architecture one-pager or a diagramming exercise. We focus on *choosing technologies* for parts you can already describe. It is also not wireframing (that comes tomorrow): wireframes show screens and layout, not implementation technologies.

---

## 2. A simple decision process (needs before tools)

Beginners often ask, "What is the best stack?" A better question is: **"What stack fits this project, right now, given our constraints?"** Use a process instead of hype or guesses.

### Step-by-step

1. **Describe the product need.** What are you building, for whom, and what must it do first? (Start from the smallest useful version.)
2. **Identify the platform and users.** Web, mobile, desktop, or a mix? Who needs access, and from where?
3. **List constraints.** Time, budget, team skill, deadlines, and any rules you must follow.
4. **Consider quality and risk factors.** Security/privacy needs, data sensitivity, reliability expectations, and maintenance over time.
5. **Check ecosystem signals.** Documentation quality, community/support, learning resources, and **compatibility** with tools/platforms you already must use.
6. **Compare a small set of plausible options.** Look at tradeoffs, not "winners."
7. **Make a provisional choice.** Pick what fits now, record why, name alternatives, and state what would make you revisit the decision.

### Factors to weigh

| Factor | Questions to ask |
|---|---|
| **Product needs** | What core problem must v1 solve? What features are essential vs optional? |
| **Platform** | Browser app, iOS/Android, desktop, internal tool, API-only? |
| **Team skill** | What can the team learn and maintain safely? What do they already know? |
| **Time / budget** | How fast must you ship? What can you afford to build, host, and maintain? |
| **Security / privacy** | What data is stored? Who can access it? Any compliance or sensitivity concerns? |
| **Maintenance** | Who will fix bugs later? How easy is it to update dependencies and onboard others? |
| **Documentation** | Are official docs clear and current? Can a beginner find trustworthy examples? |
| **Compatibility** | Does it work with required services, devices, existing systems, or deployment targets? |

**Key idea:** a "powerful" tool that your team cannot learn, secure, or maintain on time is often a worse choice than a simpler, well-understood one.

---

## 3. "Boring technology": a practical default, not a rule

You may hear advice to "choose boring technology." In this context, **boring** usually means:

- **Established:** widely used in real projects, with known strengths and limits
- **Well-documented:** official docs, tutorials, and common patterns are easy to find
- **Maintainable:** easier to hire for, debug, update, and keep running over time

**What "boring" does *not* mean:**
- automatically old
- automatically the best choice
- always the right answer for every project, team, or constraint

Sometimes a newer or less common tool is justified (for example, a platform requirement, a specific capability, or strong team expertise). The point is to choose deliberately: prefer clarity, support, and fit over novelty or hype.

---

## 4. Worked example: choosing a stack with explicit constraints

**Scenario:** A small community garden club wants a simple web app where members can see upcoming volunteer shifts and sign up. An organizer (not a developer) will need to update shift details occasionally.

### Stated needs and constraints
- **Product (v1):** public list of upcoming shifts, a sign-up form (name + contact), and a simple way for one organizer to manage shifts
- **Platform:** web, usable on phones and laptops (no native mobile app required)
- **Team skill:** one beginner builder comfortable with basic HTML/CSS/JavaScript; no prior backend operations experience
- **Time/budget:** prototype in 2 weeks; near-zero hosting cost preferred
- **Security/privacy:** collects limited personal contact info; must avoid exposing private data publicly; keep secrets out of code
- **Maintenance:** should be understandable and editable months later by a beginner
- **Documentation/compatibility:** prefer well-documented tools and easy browser-based access

### Two plausible options

| Option | What it uses (for the parts) | Strengths | Tradeoffs / risks |
|---|---|---|---|
| **A. Static site + hosted form/spreadsheet service** | Static HTML/CSS/JS pages for the UI; a third-party form tool stores sign-ups in a managed sheet/table | Very fast to start, low ops burden, minimal server code, easy to host cheaply, clear docs for common form tools | Limited custom logic, vendor limits/pricing changes possible, organizer workflow depends on the external tool, must review data/privacy settings carefully |
| **B. Custom web app with a backend and database** | Frontend UI + a small backend API + a database to store shifts and sign-ups | Flexible data model and custom workflows, can grow into richer features, full control over behavior | More moving parts to build and secure, higher setup/maintenance burden, harder for a beginner to deliver safely in 2 weeks |

### Provisional recommendation (fits these constraints)
**Provisional choice:** **Option A** for v1.

**Why this follows from the constraints:** the goal is a small, time-limited prototype with minimal cost and a beginner team. Option A reduces implementation and operational complexity while still meeting the core need (list shifts + collect sign-ups). It favors maintainability and speed-to-learn over flexibility we do not yet need.

**Tradeoffs accepted:** less customization, dependence on a third-party service, and possible migration work later if requirements grow.

### Assumptions and open questions (label them)
- **Assumption:** the chosen form/spreadsheet service can restrict access so only the organizer can view contact details. (Must be verified in official docs/settings.)
- **Assumption:** expected traffic and data volume are small for a community club.
- **Open question:** what are the service's data retention, export, and privacy controls?
- **Open question:** does the organizer need role-based access or approval workflows in v1, or is a simple managed workflow enough?

**Important:** This is a *provisional* decision for this context. A different team, timeline, or privacy requirement could justify Option B or another option entirely. No single stack is universally correct.

---

## 5. Record the decision (and revisit it on purpose)

Good teams write down decisions so future-you (or a teammate) understands the reasoning.

### What to capture
- **Decision:** what you chose for each relevant part (provisional is fine)
- **Context/constraints:** the needs and limits that shaped the choice
- **Alternatives considered:** other plausible options you compared
- **Reasons:** why the choice fits now
- **Tradeoffs:** what you gave up or accepted
- **Assumptions & open questions:** what is unverified
- **Revisit trigger:** what change would make you reconsider

A **revisit trigger** is a specific condition, for example: "Revisit if we need custom roles/permissions," "if monthly active users exceed X," "if the form tool cannot meet privacy requirements," or "if maintenance becomes too manual."

### Using AI safely when exploring stacks
AI can help you brainstorm options and questions, but:
- **Do not trust AI-suggested package, library, or service names without checking.** Names can be wrong, outdated, hallucinated, or maliciously similar to real ones.
- **Do not trust unsupported claims.** Verify features, pricing, security properties, and compatibility in **official documentation** and primary sources.
- Treat AI output as a draft to investigate, not an authority.

---

## Key terms

| Term | Meaning |
|---|---|
| **Technology stack** | The set of specific technologies chosen to implement parts of a system (e.g., frontend, backend, database, hosting) |
| **Architecture** | The structure of a system: its parts, responsibilities, and how they relate and exchange data |
| **Constraint** | A limit or requirement that shapes choices (time, budget, skills, platform, security, etc.) |
| **Tradeoff** | What you gain and give up when choosing one option over another |
| **Boring technology** | Established, well-documented, maintainable technology chosen for reliability and fit, not novelty |
| **Provisional decision** | A choice made for now, with reasons recorded and openness to revisiting when conditions change |
| **Alternative** | Another plausible option considered before deciding |
| **Revisit trigger** | A specific condition or change that should prompt reconsidering a decision |
| **Compatibility** | Whether technologies work well together and with required platforms, tools, or services |

---

## Practice / Exercise (≈20 min): write a provisional stack decision (no code)

**Goal:** produce a short, explainable, provisional stack-decision record based on explicit needs and constraints. This is a thinking-and-writing exercise.

### Safety rules
- **No code implementation.** Do not install packages, scaffold projects, or write app code.
- **No accounts, no real credentials, no network calls, no deployment.** Use placeholders and hypothetical service names if needed.
- If you mention a real tool or service, treat details as **unverified** unless you already know them; do not browse or fetch docs as part of this exercise.

### Step 1: Choose a simple scenario (3 min)
Pick one (or invent your own):
- a class project that collects event RSVPs
- a personal reading log for a single user
- a neighborhood tool-lending list

Write 2-3 sentences describing the product need (v1 only).

### Step 2: List constraints (4 min)
Write bullets for at least four of these: platform, team skill, time/budget, security/privacy, maintenance, documentation, compatibility.

### Step 3: Compare two plausible options (6 min)
Create a small comparison (a table or bullets) with **at least two options**. For each, note 1-2 strengths and 1-2 tradeoffs **against your stated constraints**.

### Step 4: Make a provisional decision record (7 min)
Fill in the template below with your choice, reasons, alternatives, tradeoffs, assumptions/open questions, and a revisit trigger.

### Use the Stack Explorer and the Stack Chooser

1. Open **Stack Explorer** with the button at the top of this lesson, or from the Spec Pack, and work through three rounds. Match each job to its layer and put the steps of a request in order.
2. Open **Stack Chooser** the same way and work through three rounds. Sort the client notes into facts, assumptions and open choices, then say which parts of the draft stack fit and which are overbuilt, unsafe or missing a reason.

### Observable completion criteria
You are done when you have a written record that:
- [ ] Names the scenario and v1 product need
- [ ] Lists explicit constraints (at least four factors)
- [ ] Compares **at least two** plausible stack options against those constraints
- [ ] States a **provisional** choice with reasons that follow from the constraints
- [ ] Names at least one tradeoff and at least one alternative
- [ ] Includes at least one assumption or open question (labeled)
- [ ] Includes at least one **revisit trigger**
- [ ] Contains **no** installed packages, accounts, real credentials, network calls, or deployment steps

---

## Stack-decision template (copy into your notes)

```text
Stack Decision Record (provisional)

Project / scenario:
v1 product need:

Constraints:
- Platform:
- Team skill:
- Time / budget:
- Security / privacy:
- Maintenance:
- Documentation / compatibility:
- Other:

Options compared:
1) Option A (stack/approach for relevant parts):
   - Strengths (vs constraints):
   - Tradeoffs / risks:
2) Option B (stack/approach for relevant parts):
   - Strengths (vs constraints):
   - Tradeoffs / risks:

Provisional decision:
- Chosen option:
- Reasons (tied to constraints):

Alternatives considered (and why not now):

Assumptions (unverified):
-

Open questions:
-

Revisit trigger(s):
- Revisit this decision if...

Notes on AI use (if any):
- Claims/package names to verify in official docs:
```

---

## Quiz (answers at the bottom)

1. What is the difference between **architecture** and a **technology stack**?
2. Name three factors you should consider when choosing a stack and give one question for each.
3. What does "boring technology" usually mean in this context, and what does it *not* mean?
4. Why is a stack choice "provisional," and what is a **revisit trigger**?
5. A friend suggests an AI-recommended package you have never heard of. What should you do before using it?

<details>
<summary>Answers</summary>

1. **Architecture** describes a system's parts, responsibilities, and relationships/data flow. A **technology stack** is the set of specific technologies chosen to implement those parts. They are related but different decisions.
2. Examples (any three): **Product needs** (What must v1 do?), **Platform** (Web/mobile/desktop?), **Team skill** (What can we learn and maintain?), **Time/budget** (What can we deliver now?), **Security/privacy** (What data and risks exist?), **Maintenance** (Who maintains it?), **Documentation** (Are official docs clear?), **Compatibility** (Does it fit required systems/platforms?).
3. It usually means **established, well-documented, maintainable** technology. It does **not** automatically mean old, best, or right for every project.
4. Choices depend on current needs and constraints and may change as you learn more. A **revisit trigger** is a specific condition (new requirement, scale, security need, tool limitation, etc.) that should prompt you to reconsider the decision.
5. Do **not** trust it blindly: verify the package/service exists, check **official documentation** and reputable sources, confirm maintenance/security/compatibility, and avoid acting on unsupported claims or hallucinated names.
</details>

---

## Your notes template

```text
Today I learned:
-
The difference between architecture and stack:
-
A "boring technology" choice is good when:
-
One tradeoff I noticed in my example:
-
One claim or package name I would verify in official docs:
-
Something I'm still unsure about:
-
```



**Tomorrow:** Wireframing — sketching screens, layout, and user flows so you can plan what to build before choosing visual details or writing code.
