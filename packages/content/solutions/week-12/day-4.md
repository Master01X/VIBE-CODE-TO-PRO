# Worked solution: Week 12 · Day 4: Performance and Code Quality That Matter

This practice plans a small investigation of the fictional PlanPebble dashboard without treating a screenshot as proof. This is one evidence-led approach; the first optimization should depend on what the comparable measurements show.

## Step 1: Separate observations from hypotheses (10 min)

Known facts are that some users report the dashboard feels slow, one screenshot shows many large thumbnails, a developer suspects the database, and a type check was added without a runtime measurement. None of these facts identifies the bottleneck. Hypotheses include slow image loading, a slow database query, excessive frontend rendering, or a combination.

I would measure one user action: opening the dashboard until its main content is usable. The baseline should use the same fictional account shape, comparable device and network conditions, and the same page state before and after a change. I would record environment and timing without collecting personal details. A screenshot can suggest image weight, but not prove that images dominate the delay. A type check catches certain value-shape mistakes; it does not measure runtime speed.

## Step 2: Choose a diagnostic sequence (10 min)

First, use existing browser or application timing tools to see whether the delay is before the main content renders or while thumbnails load. This distinguishes frontend and image work without storing user content. Second, inspect safe query timing or existing database diagnostics for the dashboard request; do not capture private records. If query time is small compared with the total delay, the database hypothesis weakens.

Third, check whether frontend rendering performs repeated work or waits for sequential requests, using existing profiling tools and a synthetic account. Each check has an observable outcome: timings, request counts, or render duration. I would avoid adding paid infrastructure or broad instrumentation. If the tool would access production or personal data, stop and request an approved test environment. These checks are ordered to identify the dominant evidenced cost before choosing a change.

## Step 3: Propose a bounded change (10 min)

If measurement shows large thumbnails are the main delay, a bounded first improvement is to use appropriately sized thumbnail assets or defer loading images below the visible area, following the existing image-handling pattern. I would not add a cache or paid service without evidence. Acceptance criteria are: the same dashboard content remains correct; the initial view becomes usable sooner under the same test conditions; and images still load when needed.

If query timing instead shows a slow database operation, the proposal changes: inspect the query plan or existing data access pattern and ask for review before altering it. I would not optimize both the images and database at once because that makes the result difficult to attribute. The choice remains conditional on measurements; the screenshot alone does not justify a specific fix.

## Step 4: Plan quality verification (10 min)

Run the existing dashboard tests that cover content and loading/error states, plus focused checks for the chosen change. Use lint, type checking, and build only as relevant project checks, and report exact outcomes. A passing type check does not prove the user-visible performance improvement. Compare the same dashboard action before and after under similar device, network, and data conditions, and record the measurement and limitations.

Review the full diff for unrelated files, changed defaults, dependencies, or configuration. If the performance measure does not improve or correctness changes, keep the failure visible and revisit the diagnosis instead of hiding a test or adding another optimization. The report should say what was measured, what passed, what did not run, and whether the same behavior remained correct. No benchmark is actually run in this fictional exercise.

## What a strong answer shows

- Observations are separated from unproven database or image hypotheses.
- The baseline defines one action and comparable conditions.
- Diagnostic checks distinguish likely bottlenecks and avoid unnecessary data collection.
- The proposed optimization is bounded and depends on evidence.
- Correctness checks and before/after measurement are both planned honestly.
