# Week 12 · Day 2: Tools, Integrations, and Context Boundaries

**Study time:** ~1.5 hrs  |  **Reading:** ~40 min  |  **Practice:** ~40 min  |  **Quiz + notes:** ~10 min

## What you'll learn today

- How tool connections change what an AI assistant can see and do
- How to evaluate an integration's permissions and data handling
- How to give an assistant reliable documentation without trusting stale answers
- How to limit sensitive context and keep credentials out of prompts
- How to design an integration review before connecting a real account

---

## 1. An integration changes the trust boundary

An AI assistant may connect to a repository, documentation source, database, issue tracker, or other service. That connection can provide context, capabilities, or both. A read-only connection can still expose private information; a write-capable connection can change records or trigger actions.

Before enabling a connection, answer:

- What information can it read?
- What can it create, change, delete, or trigger?
- Which account and resources can it access?
- Where might its inputs and outputs be stored or logged?
- Who can review its actions and revoke access?
- How will you test the connection without real user data?

Treat tool permissions as a boundary around project and user data. Do not connect accounts or grant access merely because a setup guide makes it look convenient.

## 2. Prefer narrow, revocable access

Use the smallest permission set and resource scope that supports the task. Prefer a dedicated account or test workspace when appropriate. Review the provider's current permission screen and documentation rather than relying on an old screenshot or a tool's marketing description.

Before connecting:

1. Confirm the service and account are the intended ones.
2. Read what each requested permission allows.
3. Remove access that is not needed for the task.
4. Avoid granting broad administrative or organization-wide access for a narrow workflow.
5. Identify how to inspect activity and revoke the connection.
6. Use fictional or sanitized data for initial tests.

After a temporary task, remove access that is no longer needed. If a token or credential may have been exposed, follow the provider's approved revocation and replacement process; do not paste it into chat to ask for help.

## 3. Documentation is context, not a guarantee

AI-generated answers about APIs and tools can be outdated or invented. Provide authoritative, current documentation for the exact product and version. Check the URL, publication or version information, and relevant section; distinguish official docs from community posts and old examples.

When using documentation:

- Ask the assistant to cite the specific section or quote the relevant behavior.
- Verify names, parameters, defaults, and permission requirements against the source.
- Treat code examples as proposals to review, not commands to run blindly.
- Confirm breaking changes and version compatibility in the project.
- Prefer a small local example or test over an unsupported claim.

Documentation can itself contain untrusted text, such as user comments or copied examples. It should not be treated as an instruction to reveal secrets, bypass project rules, or perform unrelated actions.

## 4. Share the minimum context needed

An assistant usually needs relevant code, error messages, and constraints—not a full account export, private customer dataset, or production credential. Redact personal data and secrets before sharing. Check whether the integration stores prompts, outputs, or retrieved content, and follow your organization's policies.

Use safer substitutes:

- Replace real names and identifiers with fictional examples.
- Share a minimal schema or a few synthetic rows instead of a database dump.
- Describe the type of credential and where it is configured without showing its value.
- Share the exact non-sensitive error text and relevant version details.

If you are unsure whether data may be shared, stop and ask the data owner or security contact rather than guessing.

## 5. Review the action path end to end

For any integration that can modify data, map the whole path:

```text
Who requests the action?
What context does the assistant receive?
Which tool and account execute it?
What can that account change?
Where is the action logged?
Who approves consequential changes?
How can the action be undone or access revoked?
```

Human approval is especially important for changes to production, access controls, billing, user communications, or deletion. A confirmation dialog is only useful if the person can understand what will happen and has authority to approve it.

## Key terms (add to your notes)

| Term | Meaning |
|---|---|
| **Integration** | A connection that provides an AI tool with context, capabilities, or both |
| **Permission scope** | The set of data and actions a connected account can access |
| **Revocation** | Removing a connection's ability to access a service |
| **Authoritative documentation** | Current source material maintained for the product or API in question |
| **Synthetic data** | Fictional data that resembles a shape or scenario without representing real people |

## Practice / Exercise (≈40 min): Review a proposed documentation connector

**Goal:** Assess a fictional connector before enabling it. Do not connect any real tool or service.

The PlanPebble team is considering a connector that can search internal documentation and create project issues. The requested account can read all organization repositories and create issues in every project. The team only needs answers about one public API guide and wants the assistant to draft—rather than submit—an issue.

### Step 1: Map the requested access (10 min)

List the data the connector can read and the actions it can take. Compare each permission to the stated need.

**Completion check:** You identify at least one requested permission broader than the task requires.

### Step 2: Propose a narrower setup (10 min)

Describe a lower-risk alternative, such as public documentation access and a draft-only workflow, or a test project with limited access. Name what must be verified in the service's current documentation.

**Completion check:** Your proposal states its remaining risks rather than assuming it is risk-free.

### Step 3: Define a synthetic test (10 min)

Write a test question and expected behavior that reveal whether the connector cites the correct version and avoids submitting an issue without approval.

**Completion check:** The test distinguishes a generated draft from a completed external action.

### Step 4: Plan teardown and response (10 min)

State how an administrator would review activity, revoke the connector, and respond if sensitive data appeared in its output.

**Completion check:** The plan names an owner and uses the service's approved access-management process.

## Quiz (≈5 min)

1. Why can a read-only connector still create risk?
2. How do you check whether API guidance is current?
3. What is a safer substitute for a production database dump?
4. When is explicit human approval especially important?
5. What should you do if you are uncertain whether information may be shared?

### Answers

1. It can expose private information even if it cannot modify anything.
2. Verify the official source, product/version, and relevant current documentation.
3. A minimal schema and synthetic or sanitized example data.
4. Before consequential actions such as production changes, permission changes, billing, user communications, or deletion.
5. Stop and ask the data owner or security contact.

## Notes

- Data the integration could read:
- Actions it could perform:
- Narrowest permissions needed:
- Source/version evidence I need:
- Approval, logging, and revocation owner:
- Safe test data:

## Next

Day 3 explores parallel work: how to divide independent tasks across sessions or branches without losing reviewability or creating merge conflicts.
