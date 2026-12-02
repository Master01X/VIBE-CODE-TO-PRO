# Worked solution: Week 9 · Day 4: Access Control — Who Can See and Change What?

This exercise applies StudySprint’s fictional ownership rule to a small offline test matrix and records a safe result. This is one careful design review; actual outcomes remain “not run” unless the authorized test environment is used.

## Step 1: State the rule (7 min)

A signed-in learner may read and edit study plans that belong to that learner, but may not read or edit another learner’s plan. A signed-out visitor may not read private plans. The actor is the authenticated learner or visitor; the resource is a particular study plan; the actions are read and edit; and the boundary is ownership.

For support access, I would state: “Support access is not defined in this exercise and must be clarified by the product owner before implementation.” This avoids assuming that support staff can read every plan. If the product later needs support access, the team must define the minimum records and actions required and document the rule. A learner’s signed-in identity alone does not grant permission to every plan, and a plan identifier does not prove ownership.

## Step 2: Fill out the test matrix (12 min)

The expected cases are: Sam reading Sam’s plan is allowed, and the plan does not change; Lee reading Lee’s plan is allowed, and the plan does not change. Sam reading Lee’s plan is denied; Lee reading Sam’s plan is denied. These cross-owner read cases return no private plan content.

Sam editing Sam’s plan is allowed, and only that plan is updated. Lee editing Sam’s plan is denied, and Sam’s record remains unchanged. Sam editing Lee’s plan is also denied and leaves Lee’s plan unchanged. A signed-out visitor reading Sam’s private plan is denied without exposing its contents. Every case uses only fictional identities and has an explicit data-integrity expectation. If these cases are being reasoned about on paper rather than run in an approved test environment, I record actual result as “not run,” not as a pass.

## Step 3: Locate the enforcement point (8 min)

The flow is: a client request reaches the server, the server obtains identity from the normal authentication mechanism, and the server applies the ownership rule before reading or changing the requested plan. If the request is allowed, the operation proceeds; otherwise, it is denied and the record stays unchanged. The decision belongs in the server-side operation that loads or updates the resource.

A hidden edit button is only interface behavior; it does not stop another request path from reaching the operation. A client-supplied `userId` is also untrusted and cannot replace the identity established by the server’s authentication context. Likewise, a plan ID only identifies a requested resource; it is not evidence that the requester owns it. This paper diagram describes the enforcement point without contacting a live system or attempting to access anyone’s data.

## Step 4: Write a safe result note (8 min)

For the fictional case “Sam attempts to edit Lee’s plan,” the expected result is deny. The actual result is “not run,” because this is an offline design exercise. The protected record should remain unchanged. A safe user-facing message is “This study plan isn’t available.” It does not confirm who owns the plan or expose internal error details.

The follow-up for the product owner is to clarify whether support access exists and, if so, document its narrow purpose and limits. Before claiming implementation readiness, a reviewer should run the corresponding allowed and denied cases in an authorized test environment and record the results without including private content. This distinction between expected and observed behavior matters: the paper rule demonstrates a plan, not proof that a live system enforces it. The example uses no real accounts, credentials, or targets.

## What a strong answer shows

- The ownership rule names actors, resources, actions, and boundaries.
- Both owner and non-owner read and edit cases are considered.
- Denied changes leave the protected record unchanged.
- Server-side identity and authorization are not replaced by UI state or client IDs.
- Unrun cases are reported honestly with privacy-safe messages.
