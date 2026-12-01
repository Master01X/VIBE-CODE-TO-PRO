# Week 9 · Optional: Manage AI Costs, Limits, and Token Budgets

**Study time:** ~1.25 hours | **Reading:** ~25 min | **Practice:** ~45 min | **Quiz + review:** ~15 min

## What you'll learn today
- Estimate the main inputs that affect the cost of an AI feature.
- Set request and usage limits that match a clear product need.
- Choose a safe response when a provider is slow, unavailable, or near a limit.

## 1. Count the work before estimating cost

An AI request can use input tokens, output tokens, and repeated attempts. Estimate how often the feature runs, how much context it sends, and how long a typical answer is. Use a range rather than pretending an early estimate is exact.

Keep the full input needed for correctness, but remove unrelated context. A smaller request is useful only if it still gives the model the information it needs.

## 2. Set limits that protect the feature

Choose a maximum input size, output size, and request time that match the task. Explain what the app does when a limit is reached: show a clear message, ask the learner to narrow the request, or stop safely.

A retry can multiply cost and delay. Retry only when there is a known temporary failure and a bounded policy; do not make a loop that repeatedly spends against the same limit.

## 3. Watch usage without exposing content

Track counts and durations that help you understand cost, such as request size, output size, and elapsed time. Do not save private prompts or responses just to estimate usage.

Review a sample period, compare the estimate with observed usage, and adjust the budget if the product need changes. Keep the learner's experience clear when a limit is reached.

## Worked example

A fictional study helper receives a short question and returns a structured answer. Estimate the typical request and answer size, then multiply by expected daily use to get a rough budget. Set a clear maximum and a response timeout. If the provider is unavailable, show a specific retry-later message rather than silently sending the same request many times.

## Key terms (add to your notes)
- **Token:** a piece of text the model processes or produces.
- **Budget:** a chosen maximum for expected use or cost.
- **Rate limit:** a provider's cap on how often requests can be sent.
- **Timeout:** the limit on how long an operation may wait.

## Practice (≈45 min)

1. **Usage estimate (10 min):** List expected request frequency, typical input size, and typical answer size for a fictional feature.
2. **Budget range (10 min):** Write a low and high estimate, naming the assumptions behind each.
3. **Limit policy (15 min):** Choose input, output, and time limits and explain the learner-facing behavior at each limit.
4. **Safe monitoring (10 min):** List three usage measures to review and two content values you will not log.

## You are done when
- [ ] The estimate names its frequency and size assumptions.
- [ ] The budget includes a reasonable range rather than false precision.
- [ ] Each limit has a clear and bounded response.
- [ ] The monitoring plan avoids storing prompt or answer text.

## Quiz (answers at the bottom)
1. Why include repeated attempts in a cost estimate?
2. What should happen when a request reaches a time limit?
3. Name one useful usage measure that does not require saving prompt text.

### Answers
1. Each attempt can consume additional input, output, time, and cost.
2. Stop safely and show a clear message that explains the next action.
3. Request size, output size, elapsed time, or a request count.

## Your notes template
- Feature and expected use:
- Size assumptions:
- Budget range:
- Limits and responses:
- Safe usage measures:

**Tomorrow:** Continue with Week 10 Day 1 and apply the same bounded-planning habit.
