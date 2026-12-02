# Worked solution: Week 6 · Day 1: The Vibe Coding Build Loop

This paper exercise asks you to rehearse one learner-controlled build loop for Snack Shelf without tools or an AI service. This is one good way to make the decisions visible; your wording and next slice may differ.

## Step 1 — Pick one small slice

**Slice:** Show "No snacks on the shelf yet." when Snack Shelf's list is empty.

**In scope:** The empty list shows the message. A list containing a snack continues to show the snack normally.

**Out of scope:** Do not add categories, editing, a database, a new visual design, or online deployment.

**Acceptance check:** With an empty list, the message appears. With the example snack "Apple slices," the message is absent and the snack appears.

This is one visible behavior with two checks. It is small enough to describe and review, and the out-of-scope list prevents the slice from growing while it is being planned. These are intended checks, not results from an app run. Since the exercise is paper-only, write what evidence you would look for rather than claiming that you tested a real page.

## Step 2 — Draft a plan request using Week 4 spec + Week 5 prompting

Here is a paper prompt draft: "Project: fictional local Snack Shelf. The Week 4 spec says an empty snack list should show 'No snacks on the shelf yet.' With one snack, the list should display normally. First propose a short plan with the files or areas to change, steps, and local checks. Change only this empty-state behavior. Do not add categories, editing, persistence, redesign, or deployment. I will approve or adjust the plan before implementation. I will check an empty list and a list containing 'Apple slices', then inspect the diff."

The prompt gives context, one outcome, boundaries and verification. It explicitly asks for a plan before code. The learner will not send this to a service in this exercise; the prompt is a planning artifact that demonstrates how Week 4 scope and Week 5 prompt structure fit together.

## Step 3 — Approve or adjust a sample plan

Keep the sample plan's first item: update the list view so the empty message appears when the list has no snacks. Reject the variable renaming because it is an unrelated refactor. Reject categories and styling because they are explicitly outside this slice.

An adjusted instruction could say: "Keep only the empty-state condition in the list view. Remove variable renaming, category labels and style changes; they are outside the approved slice. Do not write code until I approve this narrower plan."

This makes approval specific rather than treating a plan as all-or-nothing. The learner is responsible for narrowing the proposal, then deciding whether the revised plan is clear enough to approve.

A plan that names files but also adds unrelated work is not automatically acceptable; each proposed edit should support the acceptance check.

## Step 4 — Interpret run/use evidence and an inspected diff

The empty-list check passes because the message appears. The non-empty check passes because "Apple slices" appears and the empty message does not. The diff also matches the plan: only the example list-view file changed and the new behavior is an empty-list condition.

Based on both kinds of evidence, accept the slice. The run/use result answers whether the behavior matches the acceptance checks. The diff answers whether the change stayed within the approved scope. Neither by itself proves every part of Snack Shelf works.

If the message appeared above the heading instead of in the list area, give precise feedback: "Expected: the empty message appears in the list area. Actual: it appears above the heading. Please move only that message into the list area." Then review the next result and diff again.

## Step 5 — Write a checkpoint and iteration note

A suitable checkpoint message is: "Add empty-state message for Snack Shelf list." It describes one working behavior. Because the exercise is paper-only, record it as an intended commit message rather than claiming a commit was created.

A possible next slice is to let the learner remove a snack from the list, but do not include it in the current change. If the empty-state attempt failed, pause, write down expected versus actual behavior, and ask for one small correction. If the change became confusing, return to the last known-good checkpoint rather than making several speculative edits.

This is blame-free iteration: you collect evidence, narrow the request, and keep the original slice understandable. Continue only after the current checkpoint is reviewed and trusted.

## What a strong answer shows

- The slice has one visible outcome, in-scope and out-of-scope boundaries, and two checks.
- The prompt asks for a plan first and states how the result will be verified.
- The sample plan is narrowed before approval.
- Both behavior evidence and diff evidence inform the accept decision.
- The checkpoint, next slice and failure response stay small and safe.
