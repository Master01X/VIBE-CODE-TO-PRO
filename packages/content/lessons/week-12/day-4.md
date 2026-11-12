# Week 12 · Day 4: Performance and Code Quality That Matter

**Study time:** ~1.5 hrs  |  **Reading:** ~40 min  |  **Practice:** ~40 min  |  **Quiz + notes:** ~10 min

## What you'll learn today

- How to use user impact and measurements to guide performance work
- Why premature optimization can make a project harder to change
- How linting, formatting, types, and tests catch different classes of mistakes
- How to read performance evidence without guessing at a cause
- How to choose a small quality improvement for a fictional app

---

## 1. Start with the user-visible problem

Performance is part of user experience, but “make it faster” is too vague to guide a safe change. Identify what feels slow, where it happens, how often, and who is affected. Measure a baseline before changing code, then compare the same behavior afterward.

Useful evidence might include:

- Time for a specific page or action to become usable
- A slow database query and its frequency
- Bundle or image size for a page
- Error or timeout rates for a critical flow
- A reproducible report from a particular device or network condition

Measurements need context. A local development result may differ from production. Averages can hide a slow experience for a subset of users. Do not collect extra user data just to produce a chart.

## 2. Prefer the smallest useful optimization

Common causes of avoidable slowness include oversized images, repeated requests, inefficient queries, excessive work during rendering, or waiting on a service. Diagnose before choosing a solution.

Use this loop:

1. Reproduce the slow behavior.
2. Record a baseline and the environment.
3. Identify the largest evidenced bottleneck.
4. Propose the smallest change that addresses it.
5. Run relevant correctness checks and repeat the same measurement.
6. Keep the change only if the result improves without unacceptable trade-offs.

Caching, concurrency, and extra infrastructure can help when justified, but they add invalidation, consistency, cost, and operational complexity. Avoid adding them because they sound advanced.

## 3. Quality tools catch different problems

- **Formatter:** applies consistent layout so diffs are easier to review.
- **Linter:** flags suspicious or disallowed code patterns.
- **Type checker:** catches certain mismatches between values and expected shapes.
- **Tests:** verify selected behavior under defined conditions.
- **Build:** checks whether the project can produce its intended output.

None of these proves the product is correct or secure. A passing test suite can miss untested cases; a type-safe program can still use the wrong business rule. Use the checks the project already defines, and understand what each one does.

When a check fails, keep the original failure visible. Do not delete the test, weaken the rule, or suppress the warning just to get a green result. If a change to the check is truly needed, explain the reason and verify that the important behavior is still covered.

## 4. Make performance and quality reviewable

Before asking an AI assistant to optimize code, provide the measured symptom, relevant context, constraints, and acceptance criteria. Ask for a diagnosis and proposed change before implementation when the cause is uncertain.

Afterward:

- Review every changed file and any dependency or configuration changes.
- Confirm tests still assert meaningful behavior.
- Compare before-and-after measurements under similar conditions.
- Record limitations and any trade-off, such as memory, freshness, or cost.
- Avoid claiming a broad performance improvement from one unrepresentative measurement.

## Key terms (add to your notes)

| Term | Meaning |
|---|---|
| **Baseline** | A measurement taken before a proposed change for comparison |
| **Bottleneck** | The part of a system that most limits the measured behavior |
| **Formatter** | A tool that applies consistent code layout |
| **Linter** | A tool that reports suspicious or disallowed code patterns |
| **Regression** | A loss of previously working behavior or performance |

## Practice / Exercise (≈40 min): Investigate a slow fictional dashboard

**Goal:** Plan an evidence-based improvement for fictional PlanPebble. Do not change or benchmark a real app.

The dashboard feels slow for some users. One screenshot shows many large thumbnails; a developer suspects the database; a recent build added a type check but no runtime measurement. The team has limited time and cannot add paid infrastructure this week.

### Step 1: Separate observations from hypotheses (10 min)

List known facts, guesses, and missing evidence. Choose one user action to measure and state the environment needed for a comparable baseline.

**Completion check:** You do not treat the screenshot or database suspicion as proof of the cause.

### Step 2: Choose a diagnostic sequence (10 min)

Write the smallest checks that could distinguish image loading, query time, and frontend work. Use existing tools and avoid collecting personal data.

**Completion check:** Each check answers a specific question and has an observable result.

### Step 3: Propose a bounded change (10 min)

Choose a likely low-risk improvement only after describing what evidence would support it. State acceptance criteria for correctness and performance.

**Completion check:** The proposal respects the no-new-paid-infrastructure constraint and does not assume caching is automatically appropriate.

### Step 4: Plan quality verification (10 min)

Name which existing tests, lint/type checks, or build checks are relevant, and how you would compare the same user behavior after the change.

**Completion check:** You verify both correctness and the intended performance change.

## Quiz (≈5 min)

1. Why should you record a baseline before optimizing?
2. What does a passing type check prove?
3. Why can adding caching create new risks?
4. What should you do when a test fails after an optimization?
5. What makes before-and-after performance measurements useful?

### Answers

1. It lets you compare the same behavior and see whether the change helped.
2. It shows certain type constraints passed; it does not prove business behavior or security.
3. It adds complexity such as stale data, invalidation, and extra operational cost.
4. Investigate the failure and preserve the behavior the test is meant to verify; do not hide it to get a green result.
5. They measure the same behavior in comparable conditions and identify the environment and limits.

## Notes

- User-visible symptom:
- Facts versus hypotheses:
- Baseline measurement:
- Smallest evidence-supported change:
- Correctness checks:
- Trade-offs or limits:

## Next

Day 5 covers documentation, estimates, user feedback, and collaboration with human reviewers.
