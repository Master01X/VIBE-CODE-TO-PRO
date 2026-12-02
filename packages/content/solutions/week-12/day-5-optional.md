# Worked solution: Week 12 · Optional: Collaborate and Hand Off Work Clearly

This practice creates a fictional handoff for a small PlanPebble search fix and identifies what remains unverified. This is one concise example; your status and evidence should match what actually happened in your own work.

## Status note (10 min)

Goal: keep the selected search filter after refreshing the fictional task tracker. Completed work: the search control now displays the saved filter value in the local prototype. Current state: the UI behavior is implemented in the simulation, but mobile layout has not been checked. No live users or production data were involved.

The status distinguishes a completed prototype change from an unverified responsive behavior. It does not say “finished” or “ready” without qualification. A teammate can see the user goal, what was changed, what remains, and that this is a fictional example. If an actual check has not been run, I write “not run,” not a success-shaped summary.
I would also name the project area that owns the filter state so the next person can find the relevant code.

## Evidence list (10 min)

Check one is the focused filter-state test, with outcome “passed in the fictional exercise”; it verifies that the selected filter value remains visible after the modeled refresh. Check two is the mobile-layout review, with outcome “not run.” The test name and outcome should be recorded together, and I would link the project artifact using its normal repository path in a real handoff.

Because this is a fictional scenario, these are example outcomes rather than claims about a real project or test suite. If the exercise did not actually execute the focused test either, that status must also be “not run.” The key is to identify exactly what evidence supports each claim and avoid suggesting that an unperformed check passed.
The test outcome should be linked to its normal project artifact, not replaced by a general statement that search works.

## Risk and decision (10 min)

Open risk: the saved filter may be clipped or difficult to reach on a narrow screen. Available evidence: the desktop-oriented focused state check passed in the fictional example, but no mobile check has been performed. Decision needed: whether the current mobile layout is acceptable or requires a small responsive adjustment before the change is accepted.

The next reviewer should inspect the narrow layout using the approved test setup and report the exact result. Until then, the feature is not fully verified across layouts. I would not ask for a broad search redesign; if the issue is confirmed, the team can scope a small layout fix. The note avoids private user details and names the evidence that would reduce uncertainty.
The owner should decide whether that evidence is required before accepting the change.

## Next actions (15 min)

The next action is for the frontend reviewer to check the search control on the supported narrow layout and record whether the selected value remains readable. Dependency: use the team’s approved test device or responsive preview; no production account is needed. If the check fails, the same reviewer files a small task for the control’s layout rather than changing search behavior.

The feature owner then reviews that evidence and decides whether the change is ready to merge. The handoff should remove any private account data, credentials, or unrelated discussion and keep only the artifact path, test name, outcome, and open risk. Each unresolved item has a named role and a safe starting point. This allows another person to continue without assuming the mobile check is complete.

## What a strong answer shows

- Completed work and unverified behavior are clearly distinguished.
- Checks include names and actual outcomes.
- The open risk is tied to evidence and a decision needed.
- Every next action has an owner and dependency.
- The handoff contains no unnecessary private data or unsupported claims.
