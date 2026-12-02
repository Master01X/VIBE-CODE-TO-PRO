# Worked solution: Week 8 · Day 7: Third-Party Integrations and the Full-Stack Milestone

This exercise keeps StudySprint’s core milestone separate from optional integrations and reviews fictional ExampleMail notes against their source excerpt. This is one evidence-based paper solution; a different scope is acceptable when the decision and evidence are clear.

## Step 1: Choose scope for StudySprint (10 min)

For Version 0.5, the core planning flow is required: a signed-in learner creates a study plan, sees only their own plans, and marks sessions complete. The core comes first because the milestone should prove that useful, authorized work without depending on optional services. Schema and migration plans, proven authentication, and per-user authorization are also required foundations.

Transactional email is optional and deferred. The core action should remain successful even if a confirmation message is unavailable, and the exercise does not require an external provider. I also choose hosted/test-mode payments as the one optional area to evaluate and defer them: selling a future add-on is not needed to create or complete a study session. In the notes, I state that uploads are not part of this chosen evaluation and are not in scope either. This is an explicit boundary, not a silent assumption. I make no live account or network connection.

## Step 2: Perform a docs-review on the fictional ExampleMail excerpt (15 min)

The supplied fictional official excerpt identifies ExampleMail API v2 and the `POST /messages/send` endpoint. Authentication uses a bearer API key, which is secret and belongs only in a trusted server environment; it must not appear in browser or mobile client code, public repositories, or logs. The excerpt gives a limit of 60 requests per minute per project. One error to handle is `429 rate_limited`, with a `retry_after_seconds` field; the notes also list a temporary server failure as a possible error.

Two claims in the sample model suggestion are wrong. It says to use v1, but the excerpt says API v2 and gives the v2 endpoint. It says to put the key in frontend code, but the docs say the key is secret and server-only. The same excerpt also contradicts the claims about unlimited sending and a 403 rate-limit response: it states a request limit and a 429 response. I record only what these fictional source notes say; pricing and other unprovided details remain unverified.

## Step 3: Write a server-side safety and privacy note (10 min)

- The ExampleMail credential belongs in trusted server-side secret management; it never enters client code, commits, screenshots, or chat.
- The server sends only the minimum information needed for a confirmation, such as a plan reference and necessary destination.
- Logs may include a fictional request ID, event type, timestamp, status category, and template ID.
- Logs must omit API keys, authorization headers, full message bodies, private URLs, and unnecessary recipient details.
- A notification failure does not undo a successfully created study plan; the core action remains available and message status can be handled separately.
- Retry behavior follows verified documentation and avoids duplicate messages; the excerpt’s limit and error details are checked rather than guessed.
- Any claim not supported by the excerpt is marked unverified pending authorized official documentation.

These are design constraints, not configuration steps. They keep the provider call server-side, protect the core user action, and reduce the amount of personal data leaving StudySprint.

## Step 4: Complete the Version 0.5 milestone checklist (15 min)

For this offline review, I mark schema and migrations “Blocked with reason”: there is a paper model, but no implemented migration to inspect. Proven authentication is “Blocked with reason” because no sign-in implementation is tested here. Per-user authorization is also “Blocked with reason”; the ownership rules are documented, but no running app evidence shows they are enforced. Core feature completeness is “Blocked with reason” because this exercise does not run the app to prove create, view-own, and complete behavior.

Uploads, hosted/test-mode payments, and transactional email are each “Not in scope (documented).” Reviewing the fictional ExampleMail excerpt is “Done”; its version, authentication, limit, and error behavior are recorded. Verifying the sample model claims is “Done” against that excerpt. Keeping credentials server-side and out of logs/client code is “Done” as a design rule, and “No live accounts or network calls” is “Done” for this exercise. Scope review is “Done” because optional integrations are explicitly deferred. These statuses are evidence about this paper review, not a claim that StudySprint is ready to ship.

## Step 5: Self-review against the lesson (5 min)

I would refuse to implement the model’s claim that ExampleMail v1 can be called from frontend code with a secret key, because the fictional official excerpt says v2 and server-only credentials. Credentials must stay out of logs because logs can be broadly accessible and could expose access that lets someone misuse the integration. A redacted event ID and status are safer than recording a key or full request.

Evidence for Version 0.5 would show the core create, view-own, and complete flow working, with identity established and unauthorized access denied. It would also show the schema/migration plan, required checks, and explicit deferral of optional integrations. In this paper exercise, those are checklist expectations, not claims that a live app has passed them.

## Use the Full-stack design

For the paper design, I choose a “My Study Plan” screen with a route conceptually tied to the signed-in learner. It needs to display that learner’s sessions and completion state, accept a new session plan, and let the learner mark one of their sessions complete. The data request includes the learner identity from the trusted authentication context; the client does not choose an owner ID and get to grant itself access.

The server checks the current user’s identity and ownership for every list, create, and update request. A negative case is that a different signed-in learner cannot view or complete the first learner’s session. The screen does not depend on email, payments, or uploads, so it remains within Version 0.5 scope. This describes the route, screen, data needs, and access checks without opening a tool or making a network request.

## What a strong answer shows

- Required core work is prioritized and optional services are explicitly deferred.
- Version, endpoint, authentication, rate limit, and error claims come from the supplied excerpt.
- Unsupported or model-generated claims are checked, corrected, or marked unverified.
- Credentials remain server-side, logs are minimal, and notification failure does not break the core action.
- The milestone is judged by concrete evidence, including denied access and a bounded feature scope.
