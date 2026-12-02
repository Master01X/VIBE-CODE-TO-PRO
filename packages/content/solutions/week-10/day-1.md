# Worked solution: Week 10 · Day 1: Why AI Projects Tangle

This practice reviews fictional StudySprint reminder notes and turns them into a bounded diagnosis plan. This is one evidence-based way to start; your first safe action may differ if it addresses the same observed signals without assuming a cause.

## Step 1: Read the fictional notes (8 min)

The three patches in one week are a possible accumulated-patches and repeated-symptom signal. The browser component and server job changing for the same reminder issue are a possible unclear-boundary signal. A new helper that duplicates nearby formatting logic is a consistency and duplication signal. Six changed files when the task named two is a scope signal. The missing decision about per-user versus per-team reminders is an undocumented product decision and context gap.

I would group the signals rather than label them all as proof of a bug. For example, the extra helper suggests inconsistent ownership of formatting, but I still need to inspect how each helper is used before deciding what should remain. The notes give more than four distinct signals and point to a pause-and-map response. They do not prove which of the patches caused the repeated reminder behavior, or whether the extra files were all unnecessary.

## Step 2: Separate facts from guesses (8 min)

Observed facts are that three patches were made this week, changes touched a browser component and a server job, a helper duplicates formatting logic, six files changed although two were named, and the per-user or per-team reminder rule is undocumented. These statements come directly from the fictional notes.

Possible explanations include: two server handlers may both send reminders; the browser change may not affect server-side delivery; formatting may have been implemented twice because no module boundary was clear; and the broad diff may have introduced unrelated changes. Those are hypotheses, not established causes. To test them, I would inspect the reminder flow and the exact changed files, then compare the behavior with an agreed product rule. I would not claim that a scheduler bug is proven merely because two areas changed. Keeping these labels separate prevents the team from treating a plausible story as a reason to make another patch.

## Step 3: Write a diagnosis-first request (12 min)

I would send: “Do not edit files yet. Expected behavior is one weekly reminder for each intended recipient; the current fictional report says the reminder bug has had three patches. Observed signals are changes in both a browser component and a server job, duplicated formatting helpers, six changed files although the task named two, and no written per-user versus per-team rule. Rank the plausible causes, state which evidence supports each, and suggest one small read-only check for each. What information is missing? Stop before proposing edits or a broad rewrite.”

A typical reply may rank duplicate server registration above a browser-only issue, or ask for the relevant diff and reminder flow. I would treat that as a hypothesis list, not a diagnosis. The next step is to verify the evidence and clarify the product rule before authorizing a change. The prompt has an explicit no-edit boundary, a stop condition, and a request for missing context.

## Step 4: Pick the first safe action (7 min)

I would pause feature work and map the reminder flow against the existing architecture note before making another patch. The evidence says multiple patches touched both browser and server code, and the ownership rule for reminders is missing. A map can show where a reminder is scheduled and sent without changing project state; clarifying per-user versus per-team behavior also gives the investigation a definite expected result.

This is safer than adding another patch because the current report does not yet establish a root cause. A test may be useful next, but its expected result depends on the still-unclear recipient rule. I would preserve the current work, review the changed-file scope, and ask the product owner to decide the intended reminder boundary. Once that is clear, the team can choose a focused test or repair. The first action is small, evidence-driven, and does not rewrite the system.

## What a strong answer shows

- Tangle signals are grouped by context, consistency, scope, and missing decisions.
- Direct observations are kept separate from possible explanations.
- The diagnosis prompt forbids edits and asks for evidence and missing context.
- The first action reduces uncertainty without layering on another patch.
- The answer does not claim a cause before a check supports it.
