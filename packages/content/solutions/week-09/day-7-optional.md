# Worked solution: Week 9 · Optional: Manage AI Costs, Limits, and Token Budgets

This optional practice estimates use for a fictional study helper, chooses bounded limits, and plans privacy-safe monitoring. This is one illustrative estimate with explicit assumptions; your own range can differ as long as it is not presented as a precise provider quote.

## Usage estimate (10 min)

The fictional feature helps a learner summarize a short study note. I assume one learner uses it about once on a typical study day, with some learners using it less and some more. I describe a typical input as one selected note and a short instruction, and a typical answer as a few concise paragraphs. These are planning assumptions, not measured usage or a claim about a real model.

To improve the estimate, the team would measure approximate input and output sizes in a safe test environment using fictional content and compare them with expected use. Repeated attempts must be included because each retry can consume additional resources. The feature should send only the selected note needed for the summary, not a learner’s entire history. This gives a realistic scope for estimating without inventing token counts, provider prices, or a guaranteed usage pattern.

## Budget range (10 min)

For a low-use planning case, I assume one request on a study day and a short answer. For a higher-use case, I assume several requests on the same day and longer selected notes and responses. The gap between these cases reflects uncertainty in frequency and size; it is more honest than a single exact number before measurements exist.

I would convert the estimated input, output, and request frequency into a budget only after checking the chosen provider’s current pricing and limits. The estimate would include bounded retries and any expected failures. I would revisit it after reviewing an appropriate sample period of aggregate usage. Until then, the budget is a range based on assumptions, not a price claim. If observed use exceeds the high estimate, the product owner reviews the feature, limits, and user need before raising the budget.

## Limit policy (15 min)

StudySprint sets a maximum input size appropriate to summarizing one selected note, a maximum answer size that keeps the result focused, and a response timeout that prevents a request from waiting indefinitely. The exact numerical values need product and provider review, so this paper solution does not invent them. The server enforces the input and request-rate limits; the browser may explain limits early but is not the enforcement point.

If the input is too large, the app asks the learner to select a shorter note or smaller portion. If the output limit is reached, the feature returns a bounded result or a clear incomplete-response message rather than silently presenting a malformed answer. If the request times out or the provider is unavailable, the app stops safely and says the summary could not be completed; it does not loop automatic retries. A single controlled retry may be considered only for a known temporary failure under a documented policy.

## Safe monitoring (10 min)

I would review request count, approximate input size, approximate output size, and elapsed time. These aggregate measures help compare actual use with the budget assumptions without retaining what the learner wrote or what the model replied. The responsible product owner reviews the trend and receives an alert before the agreed budget is exceeded.

I will not log prompt text or answer text. I also will not record secrets, private note contents, or unnecessary personal details in usage reports. A request identifier may be used if it is generated for safe operational correlation, but it should not reveal a learner’s private content. Monitoring should follow the product’s retention and access rules. If the service reaches its limit, show the learner a clear message and next step rather than hiding the failure or repeatedly spending against the same request.

## What a strong answer shows

- Frequency and input/output size assumptions are explicit and fictional.
- The budget is a range that includes retries and is not a precise price claim.
- Limits have a clear learner-facing response and are enforced outside the browser.
- Monitoring uses counts, sizes, and time without retaining prompt or answer text.
- Provider downtime or quota exhaustion leads to a safe, bounded fallback.
