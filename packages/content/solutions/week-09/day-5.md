# Worked solution: Week 9 · Day 5: HTTPS, Cookies, and CORS in Plain Language

This practice separates the roles of HTTPS, cookie attributes, CORS, and authorization using fictional StudySprint notes. This is one reasonable offline review; actual settings must follow current platform documentation and approved review.

## Step 1: Match the controls (8 min)

HTTPS/TLS protects traffic while it travels between the client and the named service. The `Secure` cookie attribute limits the browser to sending that cookie over HTTPS. `HttpOnly` limits direct access to the cookie value from page scripts. A CORS allowlist identifies which browser origin may read a cross-origin response. An authorization check decides whether this user may act on a particular resource.

One limit is that HTTPS does not decide whether Sam may read Lee’s study plan; authorization does that. `Secure` and `HttpOnly` also do not create or validate a session by themselves. CORS is not authentication or a general firewall; it is a browser response-reading rule. Matching each control to its specific job prevents a broad setting from being mistaken for a full security design. These definitions are conceptual and are not claims about the configuration of a real site.

## Step 2: Review fictional notes (10 min)

My first question is: “Which session-cookie attributes and lifetime does the authentication framework recommend for this sign-in flow, and where is that policy documented?” This asks the team to check its session design rather than copy a setting from memory. Second: “Does the product need browser requests only from `https://learn.example.test` to `https://api.example.test`, and which specific methods and response headers are required?” That replaces “enable all CORS options” with a documented need.

Third: “How do we verify that the API checks the authenticated learner’s ownership on every private study-plan operation, including reads and updates?” The notes say access rules are enforced, but the review still needs evidence. I would not make a live request or broaden origins during the exercise. If the team cannot answer a question from authorized documentation or test evidence, I record it as unknown rather than assuming a permissive configuration is safe.

## Step 3: Make a safe review checklist (10 min)

In a test environment, confirm HTTPS behavior against current hosting guidance. Record the session-cookie requirements from the maintained framework or provider and review that they match the sign-in flow. Limit CORS origins, methods, and credential behavior to what the product actually needs; do not turn on every option merely because a page is blocked.

Keep authentication responsible for establishing identity and authorization responsible for checking access to each study plan. Neither should be replaced by CORS or cookie attributes. Review configuration changes before production and note the expected behavior and evidence for each check. I would also confirm that the allowed origin and API endpoint are fictional examples only, and that no credentials, browser cookies, or private URLs are included in the review. The checklist is a plan, not a claim that a system has been tested.

## Step 4: Explain the limits (7 min)

HTTPS protects information in transit, but it does not decide whether a signed-in learner may access a particular study plan; the server’s authorization rule must do that. CORS tells a browser whether code from one origin may read a response from another origin, but it does not authenticate the user or generally prevent other kinds of clients from making requests. Cookie attributes shape when a browser stores or sends a cookie, but they do not replace a carefully managed session with appropriate identity, expiry, and server-side checks.

These are three separate boundaries: transport protection, browser cookie behavior, and browser cross-origin response reading. Each contributes to a design but none should be treated as a complete substitute for authentication or authorization. The specific configuration still requires current framework and hosting guidance and a safe test environment.

## What a strong answer shows

- Each control is matched to its actual purpose.
- The team is asked for documented needs rather than broad CORS changes.
- Session behavior and server-side access checks have explicit review questions.
- HTTPS, CORS, cookies, authentication, and authorization are not conflated.
- No live site, credentials, or production settings are touched.
