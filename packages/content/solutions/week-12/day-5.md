# Worked solution: Week 12 · Day 5: Documentation, Estimates, and Human Collaboration

This practice turns a vague PlanPebble request for automatic AI planning into a discovery step and a reviewable small proposal. This is one careful response; your task can differ after the user clarifies what feels confusing.

## Step 1: Clarify the user goal (10 min)

I would ask: “Which part of creating or following the weekly plan is confusing right now?” This identifies the affected step rather than assuming the whole workflow needs automation. Second: “What did you expect to happen, what happened instead, and what would make the next attempt easier?” This separates the user’s goal from a proposed feature.

Third: “Would you want the app to suggest an organization for your plan, or are you asking it to change scheduled sessions automatically? What should happen before any schedule changes are saved?” This clarifies the risk and the amount of user control expected. I would not promise an AI feature before hearing the answers. If the report includes names or private study details, I would keep only the minimal approved information needed for a reproducible example.

## Step 2: Define a small task (10 min)

After answers, suppose the specific problem is that learners cannot tell which weekly sessions are incomplete. A small proposal is to make the existing completion status more visible in the weekly plan; it does not reorganize or change schedules automatically. Acceptance criteria: each session shows a clear complete or incomplete state; existing completion data is preserved; and the display works at the app’s supported narrow layout.

Out of scope are AI-based restructuring, changing session dates, bulk edits, and unrelated screen redesign. If user feedback instead identifies another specific confusion, I would write criteria for that issue rather than force this example. The proposal is bounded and testable, and it respects the fact that automatic schedule changes could surprise a learner.

## Step 3: Estimate honestly (10 min)

Discovery includes clarifying the workflow, reviewing existing plan state and similar UI patterns, and confirming whether completion data already exists. Implementation is one focused presentation change using the existing state. Review includes reading the diff and checking that no schedule updates or unrelated files changed. Verification includes the focused display test and a narrow-layout check.

The biggest unknown is whether the current data model already exposes the needed completion state to the screen. If it does, the work may fit in a small range, such as a few hours of focused work; if not, a separate persistence task and review may be needed. That range assumes an existing component and test pattern and excludes AI automation. I would refine it after discovery instead of promising a precise duration or silently removing acceptance criteria if the work takes longer.

## Step 4: Draft a review handoff (10 min)

Motivation: learners need to distinguish completed from incomplete weekly sessions. Change: make the existing completion state clearer in the weekly plan; do not alter dates or automatically reorganize sessions. Checks: report the exact focused test and narrow-layout check run, with outcomes; mark any unrun check explicitly. Risk: confirm the screen’s state comes from the existing saved completion data. Reviewer question: “Does this make the current completion state clearer without changing schedule behavior?”

I would include links to the relevant project context through the team’s normal review process, but no private learner data or credentials. The author remains responsible for confirming the handoff accurately represents the diff and test output. If there are unresolved data-model assumptions or accessibility concerns, I would state them rather than claim they are resolved.

## What a strong answer shows

- Clarifying questions identify the user’s problem before accepting the proposed solution.
- A small task has explicit exclusions and testable criteria.
- The estimate is a range based on named assumptions and discovery.
- The handoff includes motivation, scope, checks, risks, and a reviewer question.
- AI assistance does not replace human judgment or approval.
