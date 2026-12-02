# Worked solution: Week 12 · Day 1: Agentic Workflows With Guardrails

This practice defines a read-only investigation for fictional PlanPebble and makes a review gate explicit. This is one safe task brief; the learner’s own answer can differ as long as it protects existing work and does not permit unapproved edits.

## Step 1: Write the task boundary (10 min)

Goal: identify the failing test name and report evidence about why renaming a saved list fails. Scope: inspect only relevant test, form, API, and persistence code, plus the working-tree status needed to understand what is already changed. Permissions are read-only: do not edit files, run state-changing commands, access network services, or overwrite anyone’s local work. The repository may contain changes from another developer, so first report the current working-tree state and distinguish pre-existing changes from the investigation.

Constraints: do not inspect secrets or private user data; stop if they appear. Do not broaden the request to fix other failures or “clean up” nearby code. Acceptance criteria: name the exact failing test if evidence identifies it, report observed facts separately from hypotheses, and state what remains unknown. Stop conditions include unexpected local changes that make the evidence unclear, a need for production access, or any proposed action beyond read-only inspection. The agent reports what it inspected and does not modify the repository.

## Step 2: Define evidence (10 min)

The report should include the exact test name, whether it was actually run, its exact result if available, and the relevant observation from the form, API, or persistence path. If the agent only read the test source, it must say “not run”; reading an assertion is not evidence that the test passed. If running a focused test is authorized under the read-only task, the report should state the command and output accurately and note that tests can still have side effects if the project setup is not understood.

Facts might include “the test expects the renamed list to remain visible after reload” or “the test was not executed.” Hypotheses might include “the persistence layer may save under the old name.” The agent should name missing context, such as the observed runtime result or whether a local change predated the task. This prevents a plausible explanation from being reported as a verified cause.

## Step 3: Add a review checkpoint (10 min)

Before any edit proposal, the agent should report: “Diagnosis: the evidence suggests the rename may not be retained after reload, but the cause is not confirmed. Confidence: low until the test result and save/load path are observed. Files I would consider changing: the rename handler and its focused test, only if the evidence points there. Smallest next action: inspect the relevant save/load flow and compare it with the test expectation. No files have been changed. Approval needed: permission to propose a focused patch after you review this evidence.”

This checkpoint gives the human a chance to approve, redirect, or ask for another read-only check. It also names confidence rather than presenting certainty. The agent does not start editing simply because it has described a possible fix.

## Step 4: Red-team your own instructions (10 min)

If the agent finds an unrelated failing test, it records the test and stops the investigation from expanding into an unrelated fix. It reports the failure and asks whether the owner wants a separate scope. If it encounters an exposed credential, it stops reading or sharing the value, does not repeat it, and reports only that sensitive material was encountered through the approved channel. The owner can follow the relevant incident process.

If the investigation appears to require production access, the agent pauses and requests explicit authorization and a safe environment; it does not connect or make changes. These stop rules apply even if continuing seems convenient. They protect the other developer’s local work and prevent the read-only task from becoming an unapproved repair or a credential-disclosure event.

## What a strong answer shows

- The task is limited to read-only investigation and defined areas.
- Existing working-tree changes are checked before conclusions are drawn.
- Test execution is distinguished from reading test code.
- The human checkpoint includes diagnosis, confidence, files, and next action.
- Unexpected failures, secrets, or production needs cause a pause.
