# Week 12 · Day 6: Know Your Limits and Tell Your Project Story

**Study time:** ~1.5 hrs  |  **Reading:** ~40 min  |  **Practice:** ~40 min  |  **Quiz + notes:** ~10 min

## What you'll learn today

- How to recognize decisions that need qualified human expertise
- How to escalate risk without abandoning useful preparation
- How to describe your product and contributions honestly
- How to create a case study from evidence, trade-offs, and learning
- How to protect users and collaborators when sharing a project publicly

---

## 1. Knowing when to ask for an expert is a professional skill

AI can help organize questions and explain concepts, but it is not a substitute for accountable expertise in high-impact or regulated areas. Bring in a qualified person when the consequences of being wrong exceed your ability to evaluate the result.

Examples include:

- Security incidents, sensitive data exposure, or complex authorization design
- Legal obligations, privacy compliance, contracts, or intellectual property questions
- Payment disputes, tax obligations, or financial decisions
- Production data recovery, complex infrastructure, or high availability
- Safety-critical behavior or products affecting health and well-being

The right expert depends on the issue and jurisdiction. Do not treat a general online answer or AI-generated checklist as legal, financial, medical, or security approval.

## 2. Prepare a useful escalation packet

You can make an expert consultation more efficient without pretending to solve the issue alone. Prepare:

- The decision or incident that needs help
- The product and affected user workflow
- Relevant architecture, versions, and constraints
- What you observed, when it happened, and evidence you can safely share
- What you tried and the exact outcomes
- Known risks and the decision deadline
- Questions you need answered

Remove credentials, unnecessary personal data, and private customer records. If an incident is active, follow the organization's response process and preserve relevant evidence safely; do not make unauthorized changes or publicly disclose details.

## 3. Be precise about what you built

A portfolio is a record of your work, not a claim that every feature is production-ready. Distinguish:

- What you implemented yourself
- What an AI assistant or collaborator generated or contributed
- What is a prototype, simulation, or incomplete feature
- What has actually been tested or deployed
- What remains a limitation or known risk

Do not publish secrets, private data, proprietary code, or screenshots that expose account details. Confirm you have permission to share collaborators' contributions, user feedback, and third-party assets.

## 4. Build a case study from evidence

A useful case study helps readers understand your decisions, not just admire a screenshot. Structure it around:

1. **Problem and audience:** who needed what and why?
2. **Scope:** what did you choose to build, and what did you deliberately leave out?
3. **Approach:** what were the important product, design, and technical choices?
4. **Evidence:** what did you test, measure, or learn from users?
5. **Challenges:** what failed or changed, and how did you respond?
6. **Outcome:** what is complete, what is deployed, and what is not verified?
7. **Next step:** what would you improve with more time or evidence?

Use real results with context. If you did not measure a performance change, do not claim a percentage improvement. If you did not launch, call it a prototype rather than a live product.

## 5. Turn limitations into a responsible plan

An honest limitation is more useful than an unsupported promise. For each important limitation, note its impact, what evidence is missing, who can resolve it, and what safe next step is possible.

If you encounter a serious unresolved issue—such as exposed credentials, unauthorized access, or possible data loss—avoid sharing sensitive details broadly. Use the approved incident or reporting channel and seek qualified help.

## Key terms (add to your notes)

| Term | Meaning |
|---|---|
| **Escalation** | Bringing a decision or incident to a person with appropriate authority or expertise |
| **Evidence packet** | A concise, redacted set of facts, context, actions, and questions for review |
| **Case study** | A structured account of a product problem, decisions, evidence, and outcome |
| **Attribution** | Accurately identifying who or what contributed to work |
| **Limitation** | A known boundary or unverified aspect of a product |

## Practice / Exercise (≈40 min): Draft an honest case study

**Goal:** Prepare a fictional portfolio summary for StudySprint. Do not publish private code or claim a real deployment.

StudySprint has a working prototype with a fictional study-plan flow. A test account demonstrates basic saving, but no external users have tried it. The team has not reviewed production security, accessibility, or backup recovery.

### Step 1: State the scope and contribution (10 min)

Write who the prototype is for, what workflow it demonstrates, what you contributed, and how AI or other collaborators helped.

**Completion check:** The statement distinguishes a prototype from a production service and identifies contributions accurately.

### Step 2: Separate evidence and assumptions (10 min)

List what has actually been tested, what has not, and what would require user feedback or expert review. Do not present an assumption as a result.

**Completion check:** Claims about quality and readiness have evidence or are clearly marked unknown.

### Step 3: Write the outcome and next step (10 min)

Describe the current result and choose one high-value next step. Include the relevant risk or evidence needed before launch.

**Completion check:** The next step is specific and does not imply the product has already passed unperformed checks.

### Step 4: Review for disclosure (10 min)

Check the draft for credentials, personal information, third-party assets, collaborator work without permission, and unsupported claims.

**Completion check:** The portfolio description is safe to share and honest about its limits.

## Quiz (≈5 min)

1. When should you seek qualified expertise?
2. What belongs in an escalation packet?
3. Why distinguish a prototype from a production product?
4. Can you claim a measured improvement without a baseline?
5. What should you do with sensitive incident details?

### Answers

1. When impact, uncertainty, or specialized obligations exceed your ability to responsibly evaluate the decision.
2. The issue, context, evidence, actions and outcomes, risks, deadline, and focused questions—redacted as needed.
3. Readers need to know what is implemented, deployed, and actually verified.
4. No. You need relevant comparable evidence to support the claim.
5. Share them only through an approved, appropriate reporting or response channel.

## Notes

- Decision or incident that needs expertise:
- Person or role to consult:
- Evidence I can safely provide:
- What is verified versus unknown:
- Portfolio claims that need qualification:
- Next responsible step:

## Next

Week 22 Day 1 brings the course together in the capstone: a scoped product plan, reviewable implementation, evidence-based release decision, and honest reflection.
