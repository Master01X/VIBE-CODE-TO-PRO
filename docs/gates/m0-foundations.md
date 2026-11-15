# M0 Foundations Owner Gate

**Status:** Prepared, not run. M0-11 and X-03 are merged and green; the source exposure review found no vulnerabilities. The gate remains blocked until the runtime leak comparison and authorized demo pass.

## Current blockers

- The M0-07 Settings, Tutor, Scorer, and keyless/error UI flows are merged to `main`; the former placeholder-UI blocker is cleared.
- M0-00c and all three M0-11 slices (#134–#136), including the documented log path, are merged with passing CI.
- X-03 is merged as #138 and post-merge CI passed. X-09's read-only source review found no vulnerabilities in reviewed M0/X-03 code; it did not inspect environment files, actual keys, Git history, or provider traffic.
- The M0-12 demo runner is merged, but its prerequisite flags and runtime `exposureAudit` scenario are intentionally fail-closed. Implement and verify the runtime comparison before the real-key demo. This checklist has not been executed.

## Preconditions

1. The M0 Settings, Tutor, Scorer, and keyless/error flows are implemented and merged to `main`, and their visible controls are connected to the existing main-process IPC services.
2. The versioned, key-free backup contract, atomic database service, backup IPC/file operations, Settings controls, and documented application-log location are merged with all required checks green.
3. The X-03 NVIDIA-token scan and M0-12 local demo runner are merged with all required checks green. The read-only source review is complete; the runner's runtime leak comparison must pass before continuing.
4. Use a clean Windows profile and a recorded release-candidate commit/version. The demo is authorized by the Owner's delegation; enter keys only through the local app's key-setting path. Never put key values in a ticket, PR, screenshot, terminal command, or this document.
5. Keep the default finite daily token caps enabled. Do not test image input during this gate: image requests are intentionally rejected while a finite token cap is configured.

## Demo steps

1. **Launch the candidate.** From the repository root run `corepack pnpm dev` (or launch the release candidate through its documented entry point). Record the commit and visible app version. Confirm there is no pre-existing key in the clean profile.
   - **Expected:** The desktop app opens without a startup error and shows the candidate version.
   - **Fail:** The app does not open, reports a version/startup error, or the profile already contains an unaccounted-for key.
2. **Save the Tutor key.** Open Settings → AI Keys → Tutor, enter the Owner's Tutor key, and save it.
   - **Expected:** The UI shows only masked metadata (for example, the last four characters) and a saved state; the full key is not displayed after save.
   - **Fail:** The app echoes the full key, reports success without persisted masked metadata, or shows a storage error.
3. **Test the Tutor key.** Use the Tutor key's Test control once.
   - **Expected:** A fixed success/valid status appears. The Tutor request count increases by one; the Scorer counters do not change. No raw provider response or key is displayed.
   - **Fail:** The request is sent with the wrong role's key, no Tutor usage is counted, another role is charged, or arbitrary provider text is shown.
4. **Save and test the Scorer key.** Repeat the same flow under the Scorer role.
   - **Expected:** Only masked metadata is visible; the fixed success/valid status appears; the Scorer request count increases by one while the Tutor counters remain unchanged.
   - **Fail:** The role is crossed, the full key is exposed, or the request/counter does not match the selected role.
5. **Verify Tutor streaming.** In the Tutor panel, send: `Explain why path.join is used for Windows paths.`
   - **Expected:** The answer appears incrementally as stream chunks, ends in a completed message, and remains tied to this request. The Tutor usage meter changes without changing Scorer usage.
   - **Fail:** No chunks arrive, the stream never completes, output is attributed to another request, an unsafe raw provider error appears, or the wrong role counter changes.
6. **Verify Scorer output.** In the M0 Scorer test-submit surface, submit the fixture text: `I used path.join to build the file path and added a test for Windows. I learned why separators differ.` Use the displayed public rubric for the “Build a safe file path” test lesson.
   - **Expected:** A score is returned with one result per visible rubric dimension, evidence copied from the submitted text, and a total/pass-or-revise result consistent with the displayed dimension weights and the 70-point pass mark. Scorer usage changes; Tutor usage does not.
   - **Fail:** The result is malformed, evidence is not an exact excerpt, the total/verdict disagrees with the displayed rubric, or Tutor conversation text/usage is mixed into Scorer.
7. **Inspect local exposure.** Using only the documented local log and backup/export paths, verify that neither full key appears. Record only pass/fail; do not copy matched secret text into evidence or shared artifacts.
   - **Expected:** No key value appears in application logs or the exported backup.
   - **Fail:** Any key is present, the log/export paths are unavailable, or inspection would require exposing a key in a shared artifact.
8. **Record the gate result.** Record the candidate commit/version, date, and pass/fail for each step. The Owner's delegation authorizes the agents to run this demo; a passing demo clears the M0 gate without a second approval. Add key revocation/rotation to the Pending Owner list. Do not begin M1 unless every step passes.

## Overall result

- **Pass:** Every precondition is met; all steps pass; keys remain masked and absent from logs/export; the agent-run result is recorded. The Owner's prior delegation supplies gate authority.
- **Fail/blocked:** Any step fails, any prerequisite is missing, or any secret is exposed. Stop the demo, remove/revoke affected keys if appropriate, record only a safe failure summary, and keep M1 blocked.

This is a checklist only. No real key, provider request, or demo has been run by the build team.
