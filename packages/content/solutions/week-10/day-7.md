# Worked solution: Week 10 · Day 7: Your Anti-Tangle Playbook and Project Handoff

This exercise assembles a reusable checklist and a factual handoff for the fictional StudySprint rescue. This is one compact kit; your checklist can differ if it remains actionable and does not present simulated work as verified.

## Step 1: Choose your checklist (10 min)

Before a task, state one goal and what must not change, find the relevant project rule and nearby example, identify the files and module boundaries, and write acceptance criteria with a focused check. During work, request one coherent change, stay within scope, and pause when the same bug returns or evidence conflicts. Before accepting, read the full diff, account for every changed file, run the focused check, and record its exact result.

The pause signal I choose is a repeated reminder bug after multiple patches. At that point I record expected and actual behavior and ask for diagnosis before another edit. This checklist is short enough to use for meaningful work without turning every tiny wording change into paperwork. Each item is observable: a reviewer can see the task boundary, the diff, the check, and whether a pause occurred.

## Step 2: Complete the milestone packet (15 min)

Simulation: StudySprint should send one weekly reminder, but some fictional learners receive two. The known-good state is `single-reminder`; later changes added two scheduler registrations and a browser-side check. Facts are the checkpoint result and the reported changes. The hypothesis that both scheduler registrations send is not confirmed. The chosen next step is an isolated observation of registrations and delivery events, with uncommitted work preserved.

Verification plan: check that repeated scheduler execution produces only one logical reminder and that a neighboring notification still works. Result: not run; this is a paper simulation. Prevention: add a repeated-run regression case and document one scheduler owner. This packet names what is known, what remains a hypothesis, and what should happen next. It does not claim a production fix, passed test, or completed rescue.

## Step 3: Write a handoff (8 min)

Goal and scope: diagnose duplicate weekly reminders without changing unrelated notification behavior. Current state: fictional report shows two deliveries; no cause is confirmed. Files and decisions: the notes mention two scheduler registrations and a browser-side check; the intended per-user or per-team rule needs owner clarification. Checks run: none; this is a simulation. Open risk: duplicate delivery could come from scheduling, retry handling, or reporting.

Next smallest step: in an isolated test setup, observe which scheduler registration runs and count fictional delivery events, after preserving any uncommitted work. A new learner can continue without assuming the suspected cause is proven or that an unrun test passed. The handoff is factual, names the boundary, and gives one independent action that can be reviewed.

## Step 4: Review your project notes (7 min)

The architecture map should change only after the team confirms which module owns weekly scheduling or a data-flow boundary has actually changed. The decision log should record the intended single server-side job and its reason once the product owner confirms that decision. Project rules may add a focused reminder regression test or require diagnosis before repeated patches if the incident demonstrates that this is a durable convention.

For now, the technical-debt list can record the missing repeated-run test and unclear reminder audience as open items with owners; it should not describe a suspected scheduler cause as confirmed debt. I would leave other notes unchanged until evidence warrants an update. This avoids turning a weak signal into a permanent rule and keeps documentation useful rather than duplicative.

## What a strong answer shows

- Checklist items are concise and observable at task boundaries.
- The milestone packet distinguishes facts, hypotheses, and simulated checks.
- The handoff records exact state and one small next step.
- Project notes are updated only when a decision or boundary is supported.
- Remaining uncertainty is carried forward without overstating progress.
