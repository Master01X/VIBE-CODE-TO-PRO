# M0 Foundations Owner Gate

**Status:** **Cleared** — the authorized real-key demo and exposure audit passed on 2026-11-16. Final implementation PR #176 merged as `2c7d0e0`; PR checks and post-merge main CI run `43864984820` passed. Clearance authority: Owner's delegation.

## Gate result

- All M0 prerequisites, including M0-00c, M0-11, X-03, and the M0-12 runner/audit, are merged with green checks.
- Tutor and Scorer keys were saved and connected; model catalogs matched; Tutor streaming, refusal, and cancellation passed.
- Poor, average, and excellent synthetic Scorer submissions produced ordered, contract-valid results with computed totals/verdicts. Prompt-injection content was treated as submission data.
- Usage accounting, caps, `usage_limit_reached`, bad-key handling, rate-limit/offline recovery, and pending-score recovery passed.
- The integrated exposure audit passed with category `clean`. It scanned the current worktree, registered worktrees (including Cline's log worktree), Git history, export, app databases/state/vault, and logs. Cline's log files were scanned without opening, printing, copying, or modifying their contents.
- Safe final evidence is recorded in [`../audits/m0-real-key-demo.md`](../audits/m0-real-key-demo.md). No credential values or provider response bodies are recorded.

## Preconditions

1. The M0 Settings, Tutor, Scorer, and keyless/error flows are implemented and merged to `main`, and their visible controls are connected to the existing main-process IPC services.
2. The versioned, key-free backup contract, atomic database service, backup IPC/file operations, Settings controls, and documented application-log location are merged with all required checks green.
3. The X-03 NVIDIA-token scan and M0-12 local demo runner are merged with all required checks green. The read-only source review is complete; the runner's runtime leak comparison must pass before continuing.
4. Use a clean Windows profile and a recorded release-candidate commit/version. The demo is authorized by the Owner's delegation; enter keys only through the local app's key-setting path. Never put key values in a ticket, PR, screenshot, terminal command, or this document.
5. Keep the default finite daily token caps enabled. Do not test image input during this gate: image requests are intentionally rejected while a finite token cap is configured.

## Demo steps

1. **Launch the candidate.** From the repository root run the opt-in local runner after setting `DEMO_REAL_KEYS=1` (or launch the release candidate through its documented entry point). Record the commit and visible app version. The runner uses a clean temporary app-data profile and removes it after the run.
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
7. **Inspect local exposure.** The opt-in runner compares both keys against the temporary profile's database and logs, the actual generated backup, all tracked, untracked, ignored, and nested working-tree files (including environment files and `node_modules`), the staged index, and reachable Git history. It never reads the designated environment file during this comparison.
   - **Expected:** `Exposure audit: passed`; the output contains only a pass/fail result.
   - **Fail:** The audit reports failure, any source cannot be scanned, or any key appears in an audited source.
8. **Record the gate result.** Record the candidate commit/version, date, and pass/fail for each step. The Owner's delegation authorizes the agents to run this demo; a passing demo clears the M0 gate without a second approval. Add key revocation/rotation to the Pending Owner list. Do not begin M1 unless every step passes.

## Overall result

- **Pass:** Every precondition and demo step passed; keys remained masked and the exposure audit was clean. **M0 gate cleared by Owner's delegation, demo run by agents.** M1-00 is now in progress.

The demo used only the approved local runner. The key file was not opened, printed, copied, searched, or recorded by the build team.
