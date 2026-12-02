# Worked solution: Week 12 · Day 3: Parallel Work Without Losing Control

This practice divides fictional PlanPebble reminder work while setting timezone and quiet-hour behavior before implementation. This is one safe plan; your own task split can differ if shared assumptions have one owner and integration checks are explicit.

## Step 1: Identify dependencies (10 min)

The settings screen and notification scheduling service depend on the same timezone and quiet-hours decisions, so neither should independently invent those values or semantics. A coordinator first decides the shared contract. After that, the UI and service can work in separate areas against the same interface. Documentation can be drafted independently once the behavior is fixed, or it can start with a clearly marked placeholder while that decision is pending.

The settings UI can prepare layout work that does not assume the final field names, but it should not wire values until the contract is agreed. The service can map its existing scheduling flow, but it should not change scheduling behavior while the contract remains unresolved. This distinguishes independent work from tasks that only appear parallel. A branch or workspace prevents file overwrites; it does not decide the product behavior or guarantee the combined result works.

## Step 2: Write the shared contract (10 min)

The fictional contract uses `timeZone` as a supported timezone identifier and `quietHoursStart` and `quietHoursEnd` as local clock times. A learner may choose a supported timezone and a start/end interval; the service interprets the interval in that timezone. Quiet hours mean non-urgent reminders are delayed until the interval ends. The settings screen displays the saved choices and explains the effect in plain language.

If a value is missing or invalid, the system must not silently guess a different timezone or send a reminder at an unintended time. The UI asks the learner to choose a valid setting; the server rejects an invalid saved value and preserves the last valid preference. The team would confirm exact accepted formats and behavior against the existing product and its libraries before implementation. The contract is written down and owned by the coordinator so both contributors use the same assumptions.

## Step 3: Assign scope and ownership (10 min)

The coordinator owns the timezone and quiet-hours contract and approves any change to it. Contributor A owns the settings interface and its focused UI tests; they do not edit the scheduling service. Contributor B owns the scheduling service and its unit tests; they do not edit the settings screen. Contributor C drafts user documentation from the approved contract and flags any unclear wording rather than deciding a new behavior.

Each task has a separate file area and acceptance criteria. The UI shows the documented fields and validation feedback. The service applies the documented time behavior using the accepted values. The documentation explains those same settings without promising unsupported behavior. Before work starts, contributors check for existing uncommitted changes and use isolated branches or workspaces. Any unavoidable file overlap or contract question goes to the coordinator before further edits.

## Step 4: Plan integration (10 min)

First, the coordinator reviews the shared contract and confirms that UI values, service expectations, and documentation agree. Next, each contributor submits a focused change with its exact checks and any open questions. The integration owner reviews file overlap and diffs, then combines one coherent change at a time. If the UI and service interpret timezone or quiet hours differently, integration pauses until the contract is clarified; no contributor independently patches the other’s area.

After integration, run checks that cover the combined reminder flow: saving a preference, scheduling against it, and confirming non-urgent reminders respect the quiet period. Also verify the documented behavior matches the implementation. If any check was not run, report that rather than implying success. Isolation helps review but does not replace combined verification.

## What a strong answer shows

- Shared timezone and quiet-hours assumptions are decided before dependent work.
- Each task has a distinct owner, area, and acceptance criteria.
- Contributors preserve existing work and use isolation without treating it as approval.
- Contract mismatches cause a pause and coordinator decision.
- Combined behavior is verified after integration.
