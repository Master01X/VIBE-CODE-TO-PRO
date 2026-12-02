# Worked solution: Week 10 · Day 3: Keep Changes Small, Consistent, and Testable

This exercise narrows a broad reminder request into one label change and reviews a fictional diff. This is one focused solution; the exact test may differ if it proves the same behavior and important non-change.

## Step 1: Narrow the request (8 min)

The original request combines reminder improvements, settings cleanup, and unspecified related fixes. I rewrite it as: “Change the settings label to ‘Weekly reminder’ and leave reminder scheduling and all other settings unchanged.” This has one observable result: the learner sees the new label in the settings page.

The exclusions matter because the broad request could otherwise invite changes to the scheduler or unrelated settings. The task is not asking for a new reminder frequency, a code cleanup, or a wider redesign. Before implementation, I would inspect the relevant settings component and confirm how its neighboring labels are written. If the product owner intended a behavior change as well as a label correction, that should become a separate scoped task with its own acceptance criteria.

## Step 2: Add acceptance criteria (8 min)

The first criterion is that the settings page displays the exact label “Weekly reminder.” The second is that the existing reminder schedule and delivery behavior do not change. The third is that the label remains readable at the app’s narrow layout. A fourth useful criterion is that no unrelated settings or files are changed without an explanation and approval.

Each criterion can be checked. A reviewer can inspect the rendered label, run or manually perform the focused layout check, and compare the change scope with the request. The non-change criterion matters as much as the new wording: a task can appear successful while accidentally changing reminder behavior. I would record which check verifies each criterion rather than saying only “looks good.” If no automated layout test exists, the handoff should state the manual check and its result.

## Step 3: Choose the example and test (9 min)

I would inspect a nearby settings label or the existing reminder-preference component to learn the local wording, spacing, and localization pattern. I would not copy a pattern blindly if it conflicts with the project’s current rules; any issue should be raised before creating a second style.

The focused verification is to open the settings view in the supported narrow layout and confirm the new label is visible and not clipped. I would also check the existing reminder schedule configuration or its focused test to confirm it was not changed. If that test is not available or is not run, I would report that limitation honestly instead of claiming the schedule passed. The verification stays aligned to the label change and does not invoke unrelated parts of the system.

## Step 4: Review a fictional diff summary (10 min)

The summary reports a changed label, a rewritten reminder scheduler, a new date-format package, and unrelated README wording. The scheduler rewrite, new package, and README change need explanation because none is required for a label-only task; they should be removed from this patch unless the owner explicitly expands scope. I would also read the actual diff rather than rely on the summary.

My follow-up is: “Please keep this change limited to the requested settings label, explain why the scheduler, dependency, and README changed, and provide the exact focused check and result for the label and unchanged schedule.” “Everything should be fine” is not verification evidence. The assistant must state what ran and what it showed. If the scheduler change is genuinely needed, it should be proposed as a separate task with its own rationale and review.

## What a strong answer shows

- The broad request becomes one coherent, observable change.
- Criteria cover the new label and behavior that must remain unchanged.
- Verification follows a nearby pattern and accurately reports test status.
- Out-of-scope diff entries are challenged rather than silently accepted.
- A summary is not treated as a substitute for reading the diff.
