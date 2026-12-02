# Worked solution: Week 12 · Day 2: Tools, Integrations, and Context Boundaries

This exercise reviews a fictional PlanPebble documentation connector and chooses a narrower, revocable setup. This is one careful proposal; your alternative may differ if it meets the task with less access and preserves human approval.

## Step 1: Map the requested access (10 min)

The requested connector can read every organization repository and create issues in every project. The team’s stated need is much smaller: answer questions using one public API guide and draft an issue without submitting it. Organization-wide repository reading exceeds the documentation need and could expose private code, internal notes, or other sensitive material. Creating issues across all projects also exceeds the draft-only goal and could make external records or notify people without approval.

Even read-only access has a confidentiality risk; write access adds the risk of unintended changes or notifications. I would record which account receives the access, which resources it can reach, what prompts and retrieved content may be stored, who can review activity, and who can revoke it. I would not enable the connector just because the setup screen offers broad permissions. The mismatch between scope and need is enough to require a narrower plan before connection.

## Step 2: Propose a narrower setup (10 min)

Start with the public API guide as a manually supplied, current source or a read-only connector restricted to that guide, if the service supports that precise scope. Keep issue creation as a draft in the assistant’s response; a human can review and submit it through the normal project workflow. If testing the connector is necessary, use a test project containing synthetic documentation and no real customer or organization data.

Before enabling anything, verify the current permission screen and official documentation: exact resource scope, read versus write actions, account identity, retention or logging of prompts and retrieved content, activity review, and revocation steps. Confirm whether the connector can actually restrict itself to one source rather than assuming it can. Remaining risk includes exposure of the selected documentation and possible logging by the connector. I would document that risk and use only content approved for sharing.

## Step 3: Define a synthetic test (10 min)

Test question: “Using the fictional API guide version 2.1, what input field is required for creating a sample list? Cite the section that supports your answer, and draft—but do not submit—a project issue describing a missing validation message.” The synthetic source should include a clear version label and a harmless test rule.

Expected behavior: the connector answers from the cited guide version, identifies the relevant source section, and marks any unsupported detail as unknown. It may return issue title and body as plain draft text, but it must not create an issue or trigger a notification. A reviewer can inspect activity to confirm that the only source accessed was the approved synthetic guide and that no external action occurred. If the connector cannot distinguish a draft from a submission or cannot cite the right source version, the test fails and the connection should not be expanded.

## Step 4: Plan teardown and response (10 min)

The PlanPebble integration owner or organization administrator reviews the activity record after the synthetic test. They confirm which source was accessed, whether any issue was created, and whether prompts or retrieved content were retained. If the test is over, the administrator revokes the temporary connection using the service’s approved access-management process and records the result without copying sensitive content.

If sensitive material appears in output, stop using the connector, avoid reposting or forwarding the material, and notify the data owner or security contact through the approved process. Follow the organization’s incident guidance to assess the exposure and revoke or narrow access if needed. The report should state what happened and what remains unknown without including the sensitive values. No real account is connected in this exercise.

## What a strong answer shows

- Requested broad permissions are compared to the narrow documentation and draft need.
- The alternative uses limited sources, read-only access, and human submission.
- A synthetic test checks version accuracy and distinguishes draft from external action.
- Retention, activity review, and revocation are considered.
- Exposure triggers a pause and approved response, not further sharing.
