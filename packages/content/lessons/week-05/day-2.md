# Week 5 · Day 2: Assembling and Reviewing Your Spec Pack

**Study time:** ~2.1 hrs  |  **Reading:** ~45 min  |  **Worked example:** ~25 min  |  **Exercise:** ~40 min  |  **Quiz + self-check:** ~15 min

## What you'll learn today
- What a **Spec Pack** is and how its planning artifacts fit together as one coherent plan
- How to check consistency across the One-Page PRD, user stories/flow, data model, architecture one-pager, wireframe references, and prioritized feature list/MVP boundary
- How to run a structured critic/review that finds gaps, contradictions, unclear assumptions, and risks without silently rewriting your work
- How to document feedback decisions (accept, revise, or reject) with clear reasons so the learner stays in control

---

## 1. What a Spec Pack is

A **Spec Pack** is a set of connected planning artifacts that describe the same product idea from different angles. No single document is enough on its own: the PRD explains the problem and goals, stories describe what users do, the data model describes what information must exist, the architecture one-pager describes major components and responsibilities, wireframe references show intended screens or layouts, and the prioritized feature list defines the MVP boundary.

Think of a Spec Pack like a blueprint packet for a small building project. The floor plan, materials list, and budget must agree. If one drawing shows a window where another shows a wall, the issue must be found during review—not discovered later by guessing.

### Core artifacts in this Spec Pack

| Artifact | Purpose | Questions it should answer |
|---|---|---|
| **One-Page PRD** | Defines the problem, target user, goals, non-goals, constraints, and success signals | What are we solving, for whom, and why now? What is out of scope? |
| **User stories / user flow** | Describes who does what, in what order, and why | What steps must a user take to reach value? What alternate or error paths matter? |
| **Data model** | Describes entities, fields, and relationships needed to support the experience | What information must be stored or referenced? How do items relate? |
| **Architecture one-pager** | Shows major components/services and how they interact at a planning level | Which parts are responsible for UI, logic, storage, and external concerns? |
| **Wireframe references** | Points to low-fidelity screen/layout sketches or descriptions | Where do key actions and information appear? Do screens reflect the stories? |
| **Prioritized feature list / MVP boundary** | Orders features by priority and marks what is in vs out of the first version | What must exist in the MVP, what can wait, and what is explicitly excluded? |

**Important:** A Spec Pack is a planning and review artifact. It does **not** require writing code, deploying software, connecting to live AI or network services, or using real credentials.

---

## 2. Cross-artifact consistency: how to check the packet

A strong review does not only ask, "Is each document good?" It asks, "Do these documents describe the same product?" Use the checks below to trace one idea across the pack.

### Consistency checks

1. **Same user, problem, and goals**
   - The PRD's target user and problem should match the actors and goals in user stories.
   - Success signals in the PRD should be measurable in principle from the flows and data the MVP supports.
   - Example check: if the PRD targets "busy student mentors," stories should not suddenly focus on "enterprise HR admins."

2. **Story flows supported by MVP scope**
   - Every story labeled as MVP must map to features inside the MVP boundary.
   - Steps in the primary flow must be possible with in-scope features only.
   - Out-of-scope items must stay excluded from MVP stories, wireframes, and acceptance expectations.

3. **Data model supports required information**
   - For each MVP story, confirm the data model includes the entities/fields needed to complete it.
   - Relationships should make sense (for example, a "saved review note" must belong to a user/project/spec item if the flow requires that).
   - Watch for missing states (draft/submitted), timestamps, or identifiers referenced by stories.

4. **Architecture matches stated components/services**
   - Components named in the architecture one-pager should align with responsibilities implied by the PRD and flows (UI, validation, storage, review/export logic, etc.).
   - Do not introduce services in stories or wireframes that the architecture never mentions without explaining them.
   - Planning-level architecture should be realistic for the MVP boundary (no unnecessary complexity for excluded features).

5. **Wireframe references reflect stories**
   - Key screens or sections should support the main user actions in the flow.
   - Labels, fields, and actions shown in wireframes should match story language and data fields.
   - If a wireframe shows a button or panel, the feature list should clarify whether it is MVP, later, or out of scope.

6. **Out-of-scope items stay excluded**
   - Non-goals in the PRD, "Later" items in the feature list, and excluded capabilities in stories must agree.
   - Contradictions often appear as "not in MVP" in one place but visible as required in another.

### A quick trace pattern

Pick one MVP goal and trace it end-to-end:
**PRD goal → user story step → wireframe element → feature list item → data fields → architecture component**.
If any link is missing or conflicts, record it as a finding.

---

## 3. Critic/review mode: find issues without taking over

A critic review is a structured quality check. The reviewer (a person or an AI acting as critic) **reports findings**; they do **not** silently rewrite the Spec Pack. The learner remains the owner and decides what to accept, revise, or reject.

### Rules for a trustworthy review

- **Cite evidence:** Every finding must point to specific artifact names and sections/headings/IDs (for example, "PRD §Goals" vs "Feature List, MVP table row 3").
- **Distinguish evidence from speculation:** State what the artifacts show, then label any inference as an assumption or risk.
- **Be specific:** "The flow and MVP disagree" is weak; "User Flow step 4 requires saving drafts, but MVP feature list marks drafts as Later" is useful.
- **No silent rewrites:** Do not replace the learner's text. Suggest options or questions instead.
- **No invented facts:** Do not claim user research, technical feasibility, integrations, or requirements that are not present in the artifacts.
- **Bounded scope:** Review planning consistency and clarity, not code implementation, deployment, or live service behavior.

### Structured critic/review checklist

Use this checklist during review and capture evidence for each item.

- [ ] **Artifact coverage:** Are PRD, user stories/flow, data model, architecture one-pager, wireframe references, and prioritized feature list/MVP boundary all present and identifiable?
- [ ] **User/problem/goals alignment:** Do all artifacts describe the same target user, core problem, and primary goals?
- [ ] **Flow-to-MVP support:** Can each MVP story/flow step be completed with in-scope features only?
- [ ] **Data sufficiency:** Does the data model include entities, fields, and relationships needed by MVP stories and screens?
- [ ] **Architecture alignment:** Do named components/services match the responsibilities and complexity implied by the MVP?
- [ ] **Wireframe alignment:** Do wireframe references reflect the key actions, information, and states described in stories?
- [ ] **Scope boundaries:** Are out-of-scope/non-goal items consistently excluded across artifacts?
- [ ] **Assumptions and risks:** Are unclear assumptions, missing decisions, or risks explicitly called out?
- [ ] **Evidence quality:** Does every finding cite artifact sections and separate observed evidence from speculation?

### Prompt template for a person or AI critic

Copy and adapt this template. Replace bracketed placeholders with your fictional project details.

```text
You are a critic reviewing a Spec Pack for a planning exercise. Do NOT rewrite the Spec Pack and do NOT invent facts.

Review only these artifacts:
- One-Page PRD: [section names/IDs]
- User stories / user flow: [section names/IDs]
- Data model: [section names/IDs]
- Architecture one-pager: [section names/IDs]
- Wireframe references: [section names/IDs]
- Prioritized feature list / MVP boundary: [section names/IDs]

Find specific gaps, contradictions, unclear assumptions, and risks.
For each finding:
1. Type: gap | contradiction | unclear assumption | risk
2. Severity: high | medium | low
3. Evidence: cite exact artifact names and sections/IDs (quote short phrases only if needed)
4. Observation: what the artifacts state (evidence only)
5. Why it matters: impact on consistency, feasibility of the plan, or learner understanding
6. Inference/speculation (if any): clearly labeled and separated from evidence
7. Suggested question or option: offer guidance without rewriting

Rules:
- Cite artifact sections for every finding.
- Distinguish evidence from speculation.
- Do not silently rewrite content.
- Do not invent user research, metrics, technical facts, or requirements.
- If information is missing, report it as a gap or unclear assumption.
```

---

## 4. Worked example: two cross-artifact inconsistencies

**Fictional project:** *Study Circle Planner* — a planning concept for students to organize weekly group study sessions. All names and details below are placeholders for learning only.

### Mini artifact excerpts (fictional)

- **PRD §Problem/Goal:** "Help a student host create a weekly study session and share a simple agenda with invited classmates."
- **PRD §Non-goals:** "No calendar sync, no real-time chat, no external notifications in MVP."
- **User Flow (MVP):** 1) Host creates session → 2) Host adds agenda items → 3) Host saves draft → 4) Host publishes and shares session link → 5) Guest views agenda.
- **Feature List / MVP boundary:** "Create session" = MVP, "Add agenda items" = MVP, "Publish/share link" = MVP, "Save draft" = **Later**, "Calendar sync" = Out of scope.
- **Data Model:** Entities include `Session` (id, title, date, host_name, status: published), `AgendaItem` (id, session_id, text, order). No draft state or draft owner fields shown.
- **Architecture one-pager:** Browser UI → Planning App logic → Local planning store (conceptual). No notification service, no calendar integration.
- **Wireframe references:** Screen A "Create Session" shows fields and a **"Save Draft"** button; Screen B "Session View" shows agenda and a **"Share"** action.

### Inconsistency 1 — Draft flow contradicts MVP boundary and data model

| Field | Finding |
|---|---|
| **Type** | Contradiction + gap |
| **Severity** | High |
| **Evidence (cited)** | User Flow step 3 states "Host saves draft"; Feature List marks "Save draft" as **Later**; Wireframe Screen A includes a **"Save Draft"** button; Data Model `Session.status` lists only `published` (no `draft`) and no draft-related fields. |
| **Observation (evidence)** | The flow and wireframe require draft saving in the MVP path, while the feature list excludes it and the data model cannot represent an unpublished draft state. |
| **Why it matters** | A learner could plan an MVP that cannot be completed as described, causing confusion about scope and required information. |
| **Inference/speculation** | *Speculation:* the author may have intended drafts as a convenience, but the artifacts do not state this priority decision clearly. |
| **Suggested options (no rewrite)** | (A) Keep drafts out of MVP: remove draft step/button from MVP flow and wireframe references, keep feature as Later. (B) Move drafts into MVP: update feature priority, add `status` values/fields in data model, and confirm architecture supports saving unpublished sessions. |

**Transparent resolution (learner decision, recorded):** **Revise.** Reason: "I chose option A to protect the MVP boundary stated in the PRD non-goals and feature list. I will update the MVP flow to go directly from add agenda to publish/share, mark the Save Draft button as a Later wireframe note, and keep the data model limited to published sessions for now." (The learner makes this change; the reviewer does not.)

### Inconsistency 2 — Implied sharing capability needs scope clarity

| Field | Finding |
|---|---|
| **Type** | Unclear assumption / risk |
| **Severity** | Medium |
| **Evidence (cited)** | User Flow step 4 says "publishes and shares session link"; Feature List includes "Publish/share link" as MVP; PRD §Non-goals states "no external notifications in MVP"; Architecture one-pager lists Browser UI, Planning App logic, and Local planning store only. |
| **Observation (evidence)** | Sharing is in scope as a link action, but the artifacts do not clarify whether "share" means copying a placeholder link text, generating a viewable reference, or sending messages through external services (which would conflict with non-goals). |
| **Why it matters** | Without clarification, wireframes or future planning might assume notifications/integrations that are explicitly out of scope. |
| **Inference/speculation** | *Speculation:* "share link" likely means manually copying a displayed link within the planning UI, but this is not explicitly stated. |
| **Suggested options (no rewrite)** | (A) Clarify in PRD/feature list that MVP sharing = display/copy a placeholder session reference with no external notifications. (B) If external sending is desired, move it to Later and update non-goals/architecture accordingly. |

**Transparent resolution (learner decision, recorded):** **Accept finding and revise for clarity.** Reason: "I accept the risk. I will explicitly define MVP sharing as 'copy a fictional session reference shown on screen' and keep external notifications out of scope, so PRD, flow, and architecture remain aligned."

---

## 5. Practice: build and review your own Spec Pack (no-code)

**Goal:** Assemble a small, consistent Spec Pack for a fictional idea and run a critic review that you control.

**Time:** ~35 minutes
**Materials:** Plain text editor or paper. Use **fictional placeholders only** (for example, "Project: Campus Lunch Poll", "User: Alex", "Session ID: SAMPLE-123").

### Safety and scope rules (required)
- Do **not** send or include private data, real names you must protect, real credentials, API keys, tokens, or real URLs tied to private accounts.
- Do **not** create accounts, call AI or network services, install dependencies, run downloaded scripts, or deploy anything.
- This is a **planning and review** exercise only.

### Steps

1. **Choose a fictional idea (3 min).** Pick a simple concept (event planner, reading list, habit reminder concept, etc.). Write a one-sentence problem and target user.
2. **Assemble the Spec Pack (15 min).** Create short entries for all six artifacts:
   - One-Page PRD (problem, user, goals, non-goals, constraints, success signal)
   - User stories/user flow (at least 3 MVP steps)
   - Data model (at least 2 entities with key fields/relationships)
   - Architecture one-pager (major components/services and responsibilities)
   - Wireframe references (name 2 screens/sections and key elements)
   - Prioritized feature list / MVP boundary (MVP, Later, Out of scope)
3. **Run the critic checklist (10 min).** Use the checklist and prompt template in Section 3. Produce at least **3 findings** total, including at least **1 gap or contradiction**. Each finding must cite artifact sections and separate evidence from speculation.
4. **Decide and record (7 min).** For each finding, mark **Accept**, **Revise**, or **Reject** and write a one-sentence reason. Apply revisions to your own notes only if you choose to revise (no one rewrites it for you).

### Use the Final spec summary and the Spec Pack review

1. Open **Final spec summary** with the button at the top of this lesson, or from the Spec Pack, and work through three rounds. Check each line of the AI summary against the pack and name the artifact that settles it.
2. Open **Spec Pack review** the same way and work through three rounds. Look for conflicts between the artifacts, then decide which AI findings are valid and which misquote or invent something.

### Observable completion criteria

You have completed this exercise when you can show:
- [ ] A Spec Pack containing all six required artifacts for one fictional idea
- [ ] A critic/review output with at least 3 findings, each citing artifact sections/IDs
- [ ] At least 1 finding identified as a gap or contradiction with evidence
- [ ] Each finding labeled by type (gap/contradiction/unclear assumption/risk) and including evidence vs speculation where relevant
- [ ] A feedback disposition for every finding: **Accept**, **Revise**, or **Reject** with a written reason
- [ ] Confirmation that no private data, real credentials, accounts, network/AI calls, installs, or deployment were used

---

### Use the Spec Pack

1. Open **Spec Pack** from the app's Tools tab and select the review area.
2. Check one artifact against the matching acceptance criteria and record a finding with evidence.

## 6. Quiz

1. What is a Spec Pack, and why is it more useful than reviewing a single planning document in isolation?
2. Name the six artifacts required in this lesson's Spec Pack and give one consistency question for each.
3. If a user flow includes an MVP step that depends on a feature marked "Later," what kind of finding is this and what evidence should you cite?
4. Why must a critic distinguish evidence from speculation, and why must they avoid silent rewrites?
5. A wireframe shows a "Send email reminder" button, but the PRD non-goals and MVP boundary exclude notifications. How should the learner handle this feedback?

<details>
<summary>Answers</summary>

1. A Spec Pack is a set of connected planning artifacts (PRD, stories/flow, data model, architecture one-pager, wireframe references, prioritized feature list/MVP boundary) describing the same product. Reviewing them together reveals cross-artifact gaps and contradictions that a single document can hide.
2. **One-Page PRD** (do goals/problem/user match other artifacts?), **User stories/flow** (are MVP steps feasible within scope?), **Data model** (does it store/support required information?), **Architecture one-pager** (do components/responsibilities match the plan?), **Wireframe references** (do screens reflect stories and fields?), **Prioritized feature list/MVP boundary** (are in/out-of-scope items consistent everywhere?).
3. It is a **contradiction** (and may imply a scope/gap). Cite the specific user flow step/ID and the feature list entry/MVP boundary showing the feature is "Later" or out of MVP, quoting or referencing the exact labels.
4. Evidence shows what the artifacts actually state; speculation is an inference that may be wrong. Separating them keeps the review trustworthy. Avoiding silent rewrites keeps the learner in control and makes changes transparent and intentional.
5. Record it as a cited finding (contradiction/scope risk), then decide to **accept/revise/reject** with reason. A likely revision is to remove or relabel the button as out of scope/Later so wireframes, PRD, and MVP boundary align; the learner makes and owns that decision.
</details>

---

## 7. Key terms

| Term | Meaning |
|---|---|
| **Spec Pack** | A bundle of connected planning artifacts that together describe one product idea coherently |
| **One-Page PRD** | A concise product requirements document covering problem, user, goals, non-goals, constraints, and success signals |
| **User story / user flow** | A description of user goals and the sequence of steps taken to accomplish them |
| **Data model** | A planning view of entities, fields, and relationships needed by the product |
| **Architecture one-pager** | A high-level map of major components/services and their responsibilities |
| **Wireframe reference** | A pointer to or description of low-fidelity screen/layout intent |
| **MVP boundary** | The explicit line between what is included in the first version, later, and out of scope |
| **Cross-artifact consistency** | Agreement across artifacts on user, goals, scope, data, components, and UI intent |
| **Gap** | Missing information or a missing link needed for the plan to be complete and testable as a plan |
| **Contradiction** | Two or more artifacts making incompatible claims |
| **Evidence vs speculation** | Observed statements from artifacts versus inferred assumptions/risks labeled as such |
| **Feedback disposition** | The learner's recorded decision for each finding: accept, revise, or reject, with reason |

## Final mastery checklist

- [ ] I can name every required Spec Pack artifact and explain its role
- [ ] I can trace one goal across PRD, flow, wireframes, MVP, data model, and architecture
- [ ] I can identify gaps, contradictions, unclear assumptions, and risks with cited evidence
- [ ] I can separate evidence from speculation in a review
- [ ] I can use a critic prompt that forbids silent rewrites and invented facts
- [ ] I can record accept/revise/reject decisions with reasons and keep ownership of changes

---

## 8. Spec Pack / review-notes template

```text
Spec Pack & Review Notes (fictional project)

Project name (placeholder):
Target user / problem:
Date:

## 1) Spec Pack artifacts
- One-Page PRD: [location/section IDs]
  - Goals:
  - Non-goals:
  - Success signal:
- User stories / user flow: [location/section IDs]
  - MVP steps:
- Data model: [location/section IDs]
  - Entities/fields/relationships:
- Architecture one-pager: [location/section IDs]
  - Components/services:
- Wireframe references: [location/section IDs]
  - Screens/sections:
- Prioritized feature list / MVP boundary: [location/section IDs]
  - MVP:
  - Later:
  - Out of scope:

## 2) Cross-artifact consistency checks
- User/problem/goals aligned? [Yes/No + evidence]
- MVP supports all MVP flow steps? [Yes/No + evidence]
- Data model supports required info? [Yes/No + evidence]
- Architecture matches components/responsibilities? [Yes/No + evidence]
- Wireframes reflect stories? [Yes/No + evidence]
- Out-of-scope items excluded consistently? [Yes/No + evidence]

## 3) Critic findings (cite artifact sections for each)
Finding 1:
- Type (gap/contradiction/unclear assumption/risk):
- Severity (high/medium/low):
- Evidence (artifact + section/ID):
- Observation (evidence):
- Why it matters:
- Inference/speculation (if any, labeled):
- Suggested question/option (no rewrite):

Finding 2:
- ...

## 4) Feedback disposition (learner-owned)
Finding 1: [Accept / Revise / Reject]
- Reason:
- Revision made (if any):
Finding 2: [Accept / Revise / Reject]
- Reason:
- Revision made (if any):

## 5) Final notes
- What is now consistent:
- What remains unclear/risky:
- Next planning step:
```

## Notes template

```text
Week 9 Day 2 Notes

Key takeaways:
-
-

Cross-artifact links I can trace:
-
-

Review habits I will keep (cite evidence, no silent rewrites, label speculation):
-
-

Questions to revisit:
-
-
```

**Tomorrow:** Week 9 Day 3 — The Anatomy of an Excellent Prompt: learn how to communicate role, goal, context, constraints, and acceptance criteria clearly.
