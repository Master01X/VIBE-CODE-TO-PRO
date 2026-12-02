# Worked solution: Week 9 · Day 7: Privacy, Recovery, and Your Security Checklist

This practice turns the StudySprint starter checklist into visible statuses, next actions, a recovery note, and a privacy summary. This is one honest paper review; your project’s own status should be based on evidence rather than assumptions.

## Step 1: Review the starter checklist (10 min)

For this fictional offline review, I mark each item “Unknown” unless the lesson provides direct evidence. Secrets and dependencies are Unknown because no repository scan or dependency metadata review has been performed. Input validation, authentication, authorization, HTTPS, cookies, CORS, and AI controls are Unknown because the practice does not run or inspect an implementation. Privacy and retention documentation are also Unknown until their actual wording and behavior are reviewed.

Backup scope, access, schedule, retention, restore owner, and restore test are Unknown because no recovery evidence is supplied. Evidence and follow-up are Unknown until an owner records the status and supporting artifact for each item. Optional features may be marked “Not applicable” only when the project owner documents that they are absent or out of scope. I do not mark a control Verified merely because the lesson describes a good practice. Each Verified item would need named evidence, such as an approved test record or reviewed configuration, with secrets and personal data excluded.

## Step 2: Choose three next actions (8 min)

My first action is for the developer to review the fictional project’s secret-handling and dependency evidence in an authorized, non-production setting, then record what was checked without copying secret values. My second action is for the developer to run the approved ownership and input-validation cases in a test environment and capture expected versus actual outcomes using fictional records. My third action is for the product owner to name the recovery owner, document what data must be restored, and arrange a safe restore rehearsal.

These actions are specific and have role-based owners. I would prioritize any known high-impact gap before launch, but I would not invent a severity rating without evidence. If a privacy question requires legal interpretation, the product owner should ask a qualified reviewer rather than making an unsupported claim. The notes contain no credentials, customer records, or production logs.

## Step 3: Write a recovery note (10 min)

The fictional StudySprint recovery scope includes learner accounts, study plans, session completion state, and the configuration required to operate the service. A named operations owner is responsible for the restore procedure and for following the provider’s approved instructions, which would be stored in the team’s authorized operations documentation. Access to backups is restricted to the roles that need it.

The restore is practiced using a test copy in a non-production environment, never by experimenting on the only production copy. The owner records the date, the data scope, whether the expected plans and completion state can be restored, and any issues found. Success means the test copy is usable and the documented checks pass; it does not mean the production system was changed. The note also records the retention period and who can approve a recovery. No real backup or user data is accessed here.

## Step 4: Write a privacy summary (7 min)

I choose the fictional `weeklyGoal` field. Its purpose is to let StudySprint tailor a learner’s study plan. The learner and the limited application components needed to create or display that plan may access it; other learners may not. The product should keep the field only while it is needed for the account and plan, following the product’s documented retention and deletion behavior.

The privacy information should explain that purpose and handling in wording that matches what the app actually does. I do not claim a specific legal retention rule or say that deletion is immediate everywhere. A question for qualified privacy or legal advice is what notices, deletion timelines, or regional rights apply to the real service. This answer is a design summary, not legal advice. It names purpose, access, retention, user notice, and an uncertainty to escalate without using real personal data.

## What a strong answer shows

- “Unknown” is used where evidence has not been reviewed, not replaced by guesses.
- Follow-up actions have clear owners and avoid disclosing secrets or private data.
- Recovery includes scope, access, retention, a test restore, and a success criterion.
- The privacy summary reflects actual behavior and flags legal uncertainty for review.
- The milestone records evidence and open risks without claiming risk-free security.
