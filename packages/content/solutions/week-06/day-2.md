# Worked solution: Week 6 · Day 2: Commits and Branches for Safe Experiments

This paper simulation uses Snack Shelf to practice a focused checkpoint, inspect-before-commit judgment and a separate experiment branch. No Git commands are needed; the example records decisions rather than changing a repository.

## Step 1 — Plan one small slice and its checkpoint

**Slice:** Add a simple name filter to Snack Shelf. Typing "app" in a list containing "Apple slices" and "Pretzels" shows only "Apple slices." Clearing the filter shows both again.

**In scope:** Basic temporary filtering of the visible snack list. **Out of scope:** categories, saving filters, redesign, network calls and unrelated refactoring.

**Checkpoint rule:** Commit only after the learner has tried the matching and cleared-filter cases, confirmed the empty-list message still works, and reviewed status and diff. A commit message could be "Add basic snack name filter."

This is a small but slightly risky slice because it affects both user input and list rendering. The checkpoint is a save point after evidence, not proof by itself. A plan that commits before the local checks or diff review would not follow the lesson's build loop.

## Step 2 — Simulate "inspect before commit" with status and diff

Do not commit the simulated changes. The status includes the intended view and helper files, but it also includes `notes/personal-passwords.txt`. The diff says that file contains a private password. Stop the commit. Do not quote, copy, or inspect the password value. In a real project, safely exclude the private file and address its presence according to the project's privacy process before continuing.

The two snack files should also be checked against the approved filter slice. If they contain only the planned filter behavior, a focused commit message is "Add basic snack name filter." Before such a commit, the evidence should include a run/use check for matching and clearing, plus a reviewed diff showing only intended files and no sensitive material.

The commit becomes appropriate only after both privacy and scope concerns are resolved. Never commit a secret just because it appeared in an accidental change.

## Step 3 — Branch planning for a risky experiment

**Stable checkpoint:** Snack Shelf's empty-state message works for an empty list and a non-empty list. That is the known-good state to preserve.

**Experiment label:** `experiment/snack-filter`.

A branch helps separate filtering from the stable empty-state work, so the learner can review the experiment before deciding to keep it. A branch is not a backup and does not replace testing or human review.

If the filter breaks the empty-state message, do not use destructive reset or force commands as casual undo. Stop the experiment and return to the stable line or checkpoint using the normal, reviewed workflow. Keep notes on what failed and compare the experiment's changes before deciding whether to fix forward or abandon that path.

The branch name here is only a paper label; no repository or history is being changed.

## Step 4 — Decide outcomes from evidence

**Outcome X: Keep.** The filter shows only "Apple slices" for "app"; clearing brings both snacks back; and an empty list still shows its message. The diff changes only the two planned example files. Behavior and scope evidence agree, so the slice is suitable to keep and checkpoint.

**Outcome Y: Fix forward with a new small slice.** Filtering works, but the empty list now shows a blank area. That is a regression because an existing behavior stopped working. The diff is still focused, but it does not make the change acceptable. Keep the stable checkpoint available and plan one correction that restores the empty message while preserving the filter checks. Re-run the same cases and inspect the new diff before deciding to commit.

Neither outcome calls for destructive history rewriting. A branch supports a clear decision, while observed behavior and diff review provide the evidence.

## What a strong answer shows

- The filtering slice has clear match and clear-filter checks.
- The simulated private file prevents committing until safely excluded.
- The branch isolates the experiment but is not mistaken for backup or review.
- Outcome decisions use run/use and status/diff evidence.
- The regression receives a focused fix-forward or safe abandon plan.
