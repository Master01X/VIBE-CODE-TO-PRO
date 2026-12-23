# Week 9 · Day 7: Privacy, Recovery, and Your Security Checklist

**Study time:** ~1.5 hrs  |  **Reading:** ~45 min  |  **Practice:** ~35 min  |  **Quiz + notes:** ~10 min

## What you'll learn today

- How data minimization reduces privacy risk
- What to document about purpose, access, retention, and user notice
- Why backups matter and why a backup is useful only if recovery is understood
- How to turn the week's concepts into a reusable, evidence-based security checklist
- How to define the Version 0.8 security milestone without claiming unverified safety

---

## Safety and boundaries

This lesson is a **defensive planning exercise**.

- Use the fictional StudySprint scenario and sample checklist below.
- Do not review or copy real customer records, credentials, private backups, or production logs.
- Do not run scans or tests against a live or third-party system.
- For a real product, use the authorized test environment and follow the team's incident, privacy, and recovery procedures.
- This lesson is educational, not legal advice. Ask qualified privacy/legal professionals about requirements for a real service.

---

## 1. Collect less, protect less

Every piece of personal data creates work: you must explain why it is collected, limit access, keep it accurate, protect it, and decide when it should be deleted.

Before collecting a field, answer:

1. What specific feature needs it?
2. Can the feature work with less or less-sensitive information?
3. Who may access it, and for what purpose?
4. How long is it needed?
5. How can a user ask about or manage it?

Write these decisions in plain language. A privacy notice should explain the product's actual data practices; it should not promise controls the app does not have. Regional privacy rules can differ and change, so use current official guidance and qualified advice for real obligations.

---

## 2. Plan for backup and recovery

A **backup** is a separate copy of information kept so it can be restored after loss or damage. Backups are part of reliability and security planning, but a checkbox saying “backup enabled” is not proof that recovery works.

Document:

- **What is backed up:** which data and configuration are required to restore the service.
- **When it is backed up:** the schedule and how much recent work could be lost.
- **Who can access it:** limit access and protect copies according to the data's sensitivity.
- **How long it is retained:** align retention with product and policy needs.
- **How to restore:** keep a documented, authorized recovery procedure.
- **How recovery is checked:** practice with a test copy or non-production environment, and record the result.

For a real system, follow the provider's current backup and restore instructions. Never experiment on the only copy of production data.

---

## 3. Turn security ideas into evidence

A useful security checklist is not just a collection of “yes” boxes. For each item, record its status and what evidence supports it:

| Status | Meaning |
|---|---|
| **Verified** | The control is in place and the named evidence was reviewed |
| **Needs work** | A known gap remains; record an owner and next step |
| **Not applicable** | The item does not apply; record why |
| **Unknown** | There is not enough evidence yet; do not mark it verified |

This makes uncertainty visible. If an AI suggests a control, treat it as a lead to verify against current official documentation and your project's design—not as proof the control exists.

---

## 4. StudySprint Version 0.8 security checklist

Use this starter checklist for the fictional learning project. Adapt it to a real project with appropriate reviewers.

### Secrets and dependencies

- [ ] Secrets are not hardcoded or included in shared prompts, screenshots, logs, or committed files.
- [ ] Local environment files are excluded from version control; templates contain placeholders only.
- [ ] Development and production credentials are separate and have only the permissions they need.
- [ ] Dependencies are verified from trusted metadata, locked according to project policy, and reviewed with the standard package-manager audit process.

### Input, identity, and access

- [ ] Server-side validation enforces documented rules for user input.
- [ ] Authentication uses a maintained provider or framework appropriate to the app.
- [ ] Authorization is checked on every protected operation using trusted server identity.
- [ ] Fictional test cases show that one learner cannot read or change another learner's data.
- [ ] Denied actions leave protected data unchanged and do not reveal internal details.

### Web and AI features

- [ ] HTTPS and session settings follow current hosting/framework guidance.
- [ ] Browser-sharing configuration such as CORS is limited to the product's documented needs.
- [ ] AI features receive only necessary, authorized data; external content is treated as untrusted.
- [ ] Connected AI tools are limited; important changes require validation and appropriate human review.
- [ ] Public, usage-based features have server/provider limits, cost caps, and a safe fallback.

### Privacy, operations, and recovery

- [ ] Each personal-data field has a documented purpose and retention approach.
- [ ] User-facing privacy information reflects actual product behavior; uncertain legal questions are escalated.
- [ ] Logs and analytics avoid unnecessary sensitive values and are accessible only to appropriate roles.
- [ ] Backup scope, access, schedule, retention, and restore owner are documented.
- [ ] A restore has been practiced in a safe test environment and the result recorded.
- [ ] The team knows how to report a security incident and who owns the next step.

### Evidence and follow-up

- [ ] Each item is marked Verified, Needs work, Not applicable, or Unknown.
- [ ] Every open item has an owner and a next step.
- [ ] Evidence is linked or described without exposing secrets or private user data.
- [ ] A reviewer has checked any high-impact uncertainty before launch.

This checklist is a starting point, not a certification or guarantee that a product is secure.

---

## 5. The Version 0.8 milestone

The milestone of this topic is **a written security checklist you can reuse and a hardened Version 0.8 of your learning project**. “Hardened” means you have made and checked specific improvements; it does not mean “risk-free.”

For the milestone, save:

1. Your completed checklist with evidence, status, owner, and next step.
2. A short list of fixes made to the project based on its documented requirements.
3. A safe test summary showing the cases run in an authorized test environment—or marked “not run” if this was only a design exercise.
4. Your privacy and recovery notes, including the owner of the restore procedure.
5. Any remaining risks that need expert review before a real launch.

Do not claim a control is verified when you have not checked it. Be honest about what was tested, what was not, and what needs specialist review.

---

## Key terms (add to your notes)

| Term | Meaning |
|---|---|
| **Data minimization** | Collecting only the information needed for a stated purpose |
| **Retention** | How long information is kept and when it is removed |
| **Privacy notice** | Information explaining how a product handles personal data |
| **Backup** | A separate copy used to recover information after loss or damage |
| **Restore** | Returning backed-up information to a usable state |
| **Evidence** | A reviewable record that supports a checklist status |
| **Unknown** | A control whose status has not been verified |
| **Residual risk** | A risk that remains after planned controls or fixes |

---

## Practice / Exercise (≈35 min): Build your reusable security checklist

**Goal:** Complete a checklist and recovery note for a fictional StudySprint project. Keep the exercise offline.

### Step 1: Review the starter checklist (10 min)

Copy the categories from Section 4 into your notes:

- Secrets and dependencies
- Input, identity, and access
- Web and AI features
- Privacy, operations, and recovery
- Evidence and follow-up

**Task:** Mark each item Verified, Needs work, Not applicable, or Unknown based only on the fictional information you have. Do not guess.

**Completion check:** Every item has a status, and each “Verified” item names evidence.

### Step 2: Choose three next actions (8 min)

For every Needs work or Unknown item, write a small next step and an owner role (for example, developer, product owner, or qualified reviewer).

**Completion check:** Your top three actions are specific, have owners, and do not expose secrets or personal data.

### Step 3: Write a recovery note (10 min)

Using fictional data only, record:

- what important data would need recovery,
- who owns the restore procedure,
- where the approved provider instructions are documented,
- how a restore would be practiced in a test environment,
- what result would count as successful.

**Completion check:** Your note describes a safe test restore without changing production data.

### Step 4: Write a privacy summary (7 min)

Choose one fictional user-data field and state:

- its product purpose,
- who needs access,
- how long it is needed,
- how the user is told about it,
- what question needs qualified privacy/legal advice.

**Completion check:** The purpose is specific and the summary does not make unsupported legal claims.

### Final checklist

- [ ] I can explain why data minimization matters
- [ ] I can state how retention, access, and user notice fit together
- [ ] I know a backup plan includes a practiced restore
- [ ] My checklist records evidence and makes unknowns visible
- [ ] My milestone note includes owners, follow-up, and remaining risks
- [ ] I did not use real user data, credentials, production backups, or live targets

---

## Quiz (answers at the bottom)

1. Why should a product collect only the personal data its feature needs?
2. Name four things a backup plan should document.
3. Why is “backup enabled” not enough evidence of recovery readiness?
4. What is the difference between Verified and Unknown on a security checklist?
5. Why should a privacy notice match what the product actually does?
6. What should the Version 0.8 milestone record about unfinished work?
7. Does a completed checklist guarantee a product is secure?

<details>
<summary>Answers</summary>

1. Less data reduces the amount that must be protected, managed, and eventually deleted.
2. Examples: scope, schedule, access, retention, restore procedure, owner, and test evidence.
3. Recovery must be practiced and checked; a setting alone does not prove that the right data can be restored.
4. Verified has reviewed evidence. Unknown means there is not enough evidence yet and should not be marked as passed.
5. Users need an accurate explanation of the product's actual data practices; unsupported promises can mislead them.
6. Open risks, owners, next steps, and what has not been tested or verified.
7. No. A checklist helps organize evidence and follow-up, but it is not a guarantee or certification.

</details>

---

## Your notes template

```text
Today I learned:
-
The data field I can minimize:
-
The restore step I need to document:
-
One checklist item marked Unknown and its next step:
-
```

**Next week:** Begin Week 17 by learning how to prevent project tangles with clear structure, conventions, and decisions.
