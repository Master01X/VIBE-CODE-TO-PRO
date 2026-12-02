# Worked solution: Week 10 · Day 4: The Untangling Playbook — Stop, Compare, Decide

This practice uses the fictional StudySprint timeline to choose a safe investigation path without changing a repository. This is one cautious interpretation; because evidence is incomplete, investigate further is a valid result.

## Step 1: Read the timeline (8 min)

Known facts: the Monday checkpoint called “one reminder” passed its focused test; the template changed Tuesday; a new scheduler was added Wednesday while the old job remained; a browser-side check was added Thursday; duplicates continued; the current test report is incomplete; and some local work is uncommitted. The strongest lead is the Wednesday addition of a second scheduler, because two server jobs could plausibly send the same reminder. That is not proven: the timeline gives no evidence that both jobs ran or delivered.

The template change might affect the message text but does not by itself establish duplicate scheduling. The browser check may be unrelated to server-side delivery. I would preserve the uncommitted work and avoid deleting, resetting, or rewriting anything. The note distinguishes direct evidence from an explanation that still needs a check. It also recognizes that a passing Monday test establishes a useful comparison point, not that every part of the application was perfect then.

## Step 2: Choose a safe comparison (8 min)

I would compare the current reminder-related changes with the Monday “one reminder” checkpoint using the project’s normal read-only history and diff review. I would inspect which files changed Tuesday through Thursday, especially the two scheduler registrations and any test updates. I would not immediately revert the Wednesday change because other useful work may be present and the cause remains unconfirmed.

Before any state-changing action, I would preserve uncommitted work using the team’s approved process and confirm what is included. In this paper exercise, I simply record that the work must remain untouched. I would ask for approval before any operation that could discard, overwrite, or alter shared state. Comparison should identify what changed without assuming that the newest code or the Monday checkpoint is automatically the right final design.

## Step 3: Decide what evidence is missing (10 min)

First, in an isolated test environment, inspect a read-only trace or configuration view showing whether both scheduler registrations are active and which one invokes the delivery path. Approval is needed if this requires test data or changes to a shared test setup. If both registrations execute the same send operation, that supports the duplicate-scheduler hypothesis; if only one runs, it weakens it.

Second, review the focused test and safe delivery records for one fictional learner to see how many send attempts each handler produces, without sending real reminders or touching production data. If each handler emits one delivery, that supports the duplication explanation; if one delivery occurs but the display shows two, investigate reporting or template behavior instead. I would keep actual test results separate from the expected interpretations and ask a teammate before using any environment whose safety is unclear.

## Step 4: Draft the decision note (9 min)

Decision: investigate further. The duplicate scheduler is the strongest lead because a new scheduler was added while the old job remained, but the timeline does not show whether both registrations execute or send. I will preserve uncommitted work, compare the reminder changes with the Monday checkpoint, and run only an approved isolated observation before choosing repair or revert.

If evidence confirms that both jobs send the same reminder, I would consider a focused repair that leaves one intended scheduler and adds a repeated-run test. If evidence shows only one job sends, I would revise the diagnosis rather than removing code based on timing alone. This is reversible in the sense that it delays state-changing work until the evidence is clearer. No production change or history rewrite is proposed.

## What a strong answer shows

- The timeline is summarized as facts, with the strongest lead labeled unproven.
- Uncommitted work is protected before any state-changing choice.
- Checks can distinguish scheduling from formatting or reporting behavior.
- Investigation occurs only in a safe, approved test environment.
- The decision and conditions for changing it are documented honestly.
