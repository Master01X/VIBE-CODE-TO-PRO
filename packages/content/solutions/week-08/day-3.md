# Worked solution: Week 8 · Day 3: Authorization — Who May Read or Change What

This practice reviews access rules for fictional Lantern Notes using ownership, roles, and least privilege. This is one consistent offline matrix; your own cases may differ if every decision follows an explicit rule and denied access stays private.

## Step 1: Write the rules in plain language (8 min)

Identity tells the app who is making a request; permissions decide what that identity may do to a specific record. A signed-in member may read, update, or delete only notes they own, unless a clearly documented rule grants something else. Guests cannot read private notes, and new profiles can be created only through the intended sign-up flow.

Riley’s Admin role allows managing workspace settings, but does not automatically grant access to private note bodies. This is least privilege: grant only the access needed for the role’s job, and deny by default when a rule is missing or unclear. The server-side service checks identity, action, target record, ownership, and role on every relevant request, including reads and lists. Hiding a button in the interface is not an access rule. Another learner should be able to apply these statements to each row and reach the same expected decision.

## Step 2: Build the permission matrix (12 min)

Here are ten reviewed cases, each with a reason and a matching result. Guest reading Sam’s Note S1 is denied because notes are private; the safe message is “You do not have access to this item.” Sam reading or updating Note S1 is allowed by ownership. Sam reading or deleting Alex’s Note A1 is denied because Sam is not its owner, using the same minimal denial message. Sam updating workspace settings is denied because members do not manage app-wide settings. Riley updating workspace settings is allowed by the admin role.

Riley reading Alex’s private note body is denied by default because admin status alone is not a need to read private content. Sam reading Sam’s profile is allowed by ownership. A guest creating a profile is allowed only through the defined sign-up flow. Alex deleting Alex’s own note is allowed by ownership. Each decision is marked “Matches” because it follows the written rules. For denied cases, the message does not name another person, confirm that a record exists, or reveal an internal ID. The matrix is fictional; no real records are used.

## Step 3: Verify server-side and privacy thinking (8 min)

For Sam attempting to read Alex’s note, hiding the note or its link in the interface is not enough; the request still needs a server-side ownership check for that specific note. The same applies when Sam tries to update workspace settings: the trusted backend must check the member’s role on every relevant request, not merely hide the settings control. If either rule fails, deny the action and use a minimal message.

Least privilege matters in Riley’s admin case. Riley can manage workspace settings, but private note bodies are outside that job, so the design denies access by default. My denial wording says only that the item or action is unavailable; it does not expose an owner, record existence, IDs, or policy details. Safe sample data includes the fictional names Sam and Alex and the note labels “Study Plan” and “Lab Ideas.” There are no real personal records or secrets in the note. This review checks the policy, not a live service.

## Step 4: Test your matrix against "allowed and denied" coverage (7 min)

The matrix has more than three allowed cases and more than three denied cases. It includes a member trying to access another person’s note, an ownership-based allowed case, a role-based settings allowance and denial, and read permissions as well as update and delete actions. This means the review does not mistake “the owner can edit” for a complete access policy.

My summary is: I verified that members can manage their own notes while guests and non-owners cannot access private notes. I would fix any design that lets a hidden UI control stand in for the server’s permission check. One rule to clarify before implementation is whether any support workflow may view limited account information; it should not silently expand access to private note bodies. Until a rule is explicit and justified, the safer outcome remains deny.

## What a strong answer shows

- Identity and permission decisions are described separately.
- Ownership and role rules produce consistent allowed and denied outcomes.
- Server-side checks cover reads and changes, not just visible buttons.
- Denial messages avoid leaking record ownership or existence.
- The matrix covers both positive and negative cases using fictional data.
