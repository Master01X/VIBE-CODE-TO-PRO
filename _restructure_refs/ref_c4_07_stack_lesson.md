# Week 4 ┬╖ Day 7: Choosing a Stack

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

In Week 4 you have been thinking about how an app is organized (its parts and how data flows). Two words often get mixed up:

| Concept | What it describes | Example questions |
|---|---|---|
| **Architecture** | The **system parts and relationships**: what components exist, what each is responsible for, and how data moves between them | "Where does the data live?" "What talks to what?" "What happens when a user submits a form?" |
| **Technology stack** | The **specific technologies selected** to build those parts (languages, frameworks, databases, hosting, tools) | "Which frontend framework?" "Which database?" "Where will we host it?" |

**A helpful way to remember:** architecture is the *map of roles and connections*; the stack is the *set of tools you pick for each role*.

You can sketch the same architecture (for example, browser UI ΓåÆ backend API ΓåÆ database) and still choose different stacks. And the same stack can be used in different architectures. They influence each other, but they are not the same decision.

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

## Practice / Exercise (Γëê20 min): write a provisional stack decision (no code)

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

**Tomorrow:** Wireframing ΓÇö sketching screens, layout, and user flows so you can plan what to build before choosing visual details or writing code.
