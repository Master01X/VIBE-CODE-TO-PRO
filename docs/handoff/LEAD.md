# Lead Handoff and Return Report

**Updated:** 2026-11-16 (M1-01 PR #182 opened; CI pending)

**Project:** `Master01X/VIBE-CODE-TO-PRO`

**Coordinator worktree:** `feat/M1-01-content-pipeline-2`, stacked on M1-00b PR #181
**Shared brief:** [`docs/HELPER_BRIEF.md`](../HELPER_BRIEF.md)

## Current status — 2026-11-16

- **Main:** `7daa18b` includes the M0 gate report PR #180; post-merge CI run
  `43875246715` passed. X-05 run/test/build guide PR #171 is merged as
  `71030d7`.
- **M0 gate:** cleared by Owner's delegation, demo run by agents. Tutor and
  Scorer connections, all scoring/refusal/recovery/usage scenarios, and the
  integrated exposure audit passed. Safe results are in
  `docs/audits/m0-real-key-demo.md`; no key values or provider bodies are
  recorded.
- **Security/exposure:** Secretlint passed. The final audit passed
  `category=clean` across the active working tree, registered worktrees
  (including Cline's log worktree), Git history, export, app databases,
  state/vault files, and logs. Cline's logs were scanned without opening,
  printing, copying, or changing their contents.
- **M1-00:** structured lesson/rubric/submission contracts are complete.
- **M1-00b:** additive source-backed lesson catalog schemas and
  `lessons:list`/`lessons:get` IPC contracts are implemented on
  `feat/M1-00b-lesson-catalog-contracts`. Local lint, typecheck, 282 tests,
  build, and Secretlint passed. PR #181 is open with CI green; independent
  review and Owner glance are pending. The version-3 IPC envelope is unchanged.
- **M1-01:** the local Markdown loader, build copy/validation, authorized IPC,
  typed preload methods, tests, and Week 1 source files are implemented on
  `feat/M1-01-content-pipeline-2`. Wording is unchanged; three trailing spaces
  on blank note-template bullets were normalized. Lint, typecheck, 293 tests,
  build (16 source files validated), and Secretlint passed. PR #182 is open,
  stacked on #181; CI is running and independent review is pending.
- **Open M1 PRs:** #178 (Tutor service) and #179 (Scorer service) are open with
  green CI checks. Independent review and the required Owner glance remain
  pending; neither was merged.
- **Preserved changes:** no unrelated worktree or dirty files were modified;
  other existing worktrees remain untouched.
- **In progress:** PR #181 is awaiting independent review and Owner glance;
  PR #182 has CI running and awaits independent review.
- **Next five, in priority order:** (1) complete review and Owner glance for
  contract PR #181; (2) complete CI/review for loader PR #182, then rebase it
  after #181 merges; (3) implement the Markdown renderer/sanitizer (M1-02);
  (4) build the lesson player (M1-03); (5) complete review/integration of
  Tutor/Scorer PRs #178/#179 without bypassing their review gates.
- **Pending Owner:** revoke or rotate both demo keys after the successful
  demonstration and provide the required glance/review for M1-04a/#178 and
  M1-05a/#179. No key material is included in this note.
- **Decision log:** M0 gate is cleared and documented after the authorized
  demo and exposure audit passed. M1-00b uses separate source-backed schemas
  because existing Markdown omits fields required by the structured schema;
  the change is additive and keeps IPC schema version 3. M1-01 carries a
  written size waiver because its seven existing Week 1 source files must be
  validated with the loader and build copy in one reproducible task; source
  wording is preserved and only three trailing spaces were normalized.
- **Return report:** M0 is complete and main is green. M1-00b PR #181 has green
  CI but awaits required review. M1-01 PR #182 is open and stacked on #181;
  local checks pass and CI/review are pending. No merge bypassed dependencies.

## Merged work

- Main contains the M0 replacement service stack through PR #110, including the hardened Electron shell, shared contracts, SQLite foundation, key vault, Tutor/Scorer transport, usage accounting, and pending-score service.
- The handoff, helper brief, and prioritized M0 queue merged as PR #111 (`048de10`); its quality check passed.
- The post-merge handoff update merged as PR #112 (`339a167`); main CI passed.
- M0-07a Settings key management merged as PR #113 (`b4d0f96`); post-merge main CI passed.
- M0-07e Scorer test-submit surface merged as PR #114 (`83b64fa`); post-merge Windows CI passed.
- M0-07c Tutor safety guard merged as PR #115 (`402990f`); PR checks and post-merge Windows CI passed.
- M0-07d Tutor test panel merged as PR #117 (`32b5119`); PR checks and post-merge Windows CI passed.
- Post-merge handoff update merged as PR #118 (`901ade3`); main CI passed.
- M0-07b Settings models, usage, and caps merged as PR #119 (`e4cafdc`); PR checks and post-merge Windows CI passed.
- Post-merge handoff update merged as PR #120 (`2fbd554`); post-merge Windows CI passed.
- M0-08a keyless and safe-error regression coverage merged as PR #121 (`b9dd0c7`); 190 tests, typecheck, lint, Secretlint, and post-merge Windows CI passed.
- Post-merge M0-08a handoff update merged as PR #122 (`b188cda`); post-merge Windows CI passed.
- M0-12 opt-in key-save/test runner foundation merged as PR #123 (`d71730c`); PR checks and post-merge Windows CI passed. The runner has fake-only tests; the full M0 demo remains blocked and has not run.
- Post-#123 handoff update merged as PR #124 (`948d6d1`); post-merge Windows CI passed.
- M0-12 scenario runner merged as PR #125 (`c942bf5`); PR checks passed. Post-merge main CI is in progress.
- Gate checklist and return-report refresh merged as PR #126 (`f8e871a`); full local checks and post-merge Windows CI passed.
- Post-merge handoff and review-queue update merged as PR #127 (`5ee2e8c`); local checks and post-merge Windows CI passed.
- Follow-up content-review queue merged as PR #128 (`a7a1879`); local checks and post-merge Windows CI passed.
- Week 11/12 review handoff merged as PR #129 (`e5f6e16`); PR checks and post-merge main CI passed.
- Post-merge CI status update merged as PR #130 (`845bf34`); main CI run `43631129969` passed.
- Team handoff and five ready hardening briefs merged as PR #131 (`7dacd98`); post-merge main CI run `43651861290` passed.
- M0-00c versioned key-free backup contract merged as PR #133 (`e110619`); PR quality and post-merge main CI run `43654599799` passed.
- M0-11a atomic database backup/restore merged as PR #134 (`04daefb`); 214 tests, lint, typecheck, build, Secretlint, PR quality, and post-merge main CI run `43655139294` passed.
- M0-11b versioned backup IPC, local atomic file operations, and log-path documentation merged as PR #135 (`0be2d2a`); PR quality run `43675161608` and post-merge main CI run `43675291569` passed.
- M0-11c Settings backup/import controls merged as PR #136 (`502e33b`); 228 tests, local gates, PR quality, and post-merge Windows CI run `43676047531` passed.
- Post-merge task-board and handoff update merged as PR #137 (`7001986`); post-merge main CI run `43676617011` passed.
- X-03 staged NVIDIA-token scan merged as PR #138 (`dd69334`); 233 tests, lint, typecheck, build, Secretlint, PR quality run `43676885582`, and post-merge Windows CI run `43677050429` passed.
- X-09 audit/status handoff merged as PR #139 (`4df79a3`); post-merge main CI run `43677976440` passed.
- M0-12 runtime exposure audit merged as PR #140 (`007afb9`): generated-backup IPC export, app-data/log/worktree/index/Git-history comparison, environment-file exclusion, Electron main-process launch path, and allowlisted status output. Local lint, typecheck, build, Secretlint, all 237 tests, PR CI, and post-merge main CI run `43680146205` passed.
- The authorized demo attempt returned `Demo blocked: keys not available`; no env file or key was accessed. Retry when the configured path is available.
- Post-merge handoff/status PR #141 (`47ed37b`) passed PR CI and post-merge main CI run `43680661675`.
- X-04 queue update merged as PR #142 (`236ec60`); post-merge main CI run `43681116511` passed.
- X-04 evidence merged as PR #144 (`94b4baf`); PR quality and post-merge main CI run `43687585754` passed. Frozen install and development build passed; no packaging configuration/dependency/script exists, so installer creation/install/launch remain unverified. Added X-11 to implement and verify packaging.
- X-04 handoff/status update merged as PR #145 (`875a8a3`); PR quality and post-merge main CI run `43688152861` passed.
- The authorized local real-key demo ran from clean `main` at `875a8a3` after frozen install and build passed. Both keys were accepted by the app setting path, but both connection checks and the fail-closed exposure audit failed; usage checks passed. The report is `docs/audits/m0-real-key-demo.md`. No credential values or provider response bodies were recorded.
- M0 demo failure report merged as PR #146 (`0fbdb5a`); PR quality and post-merge main CI run `43689221488` passed.
- X-12 Settings/shared-frame brief and X-13–X-15 screen queue merged as PR #147 (`86843c1`); PR quality passed and post-merge main CI is running as `43690260491`.
- X-12 is claimed by OpenCode2 at 2026-11-15 15:31 +08. Dispatch will start from a separate worktree after this claim update is merged; existing Cline/OpenCode gate-chain dispatches remain untouched. The full spec is in `tasks/X-12-settings-prototype-parity.md`.
- PR #149 (`d537ee3`) merged the X-12 claim update; post-merge CI run `43690659241` passed.
- M0-12 connection diagnosis merged as PR #150 (`8849c00`); PR quality and post-merge Windows CI run `43694379605` passed. It adds a local allowlisted JSONL diagnostic log, authenticated per-role `/v1/models` checks via the encrypted vault, and BOM/whitespace/quote/Windows-line-ending handling in the approved demo parser.
- PR #151 merged the handoff refresh as `381af1b`; post-merge Windows CI run `43694819586` passed.
- The real-key demo rerun is blocked because `DEMO_ENV_FILE` is unset. Recorded “Demo blocked: keys not available”; the runner was not launched and no file or key was accessed. Retry when the variable is available.
- The authorized demo subsequently ran from clean main at `381af1b`. Both real-role completion requests returned HTTP 200 / `invalid_output`; both authenticated model catalogs matched. The deliberate wrong-key check returned HTTP 401 / `invalid_key`. Tutor streaming and cancellation passed; deliverable refusal, Scorer calibration, prompt-injection resistance, offline/rate-limit recovery, and exposure audit did not pass. Usage accounting and lowered-cap checks passed. The exposure result is inconclusive, not evidence of a leak or a clean audit.
- The Owner's earlier manual Tutor key test in the `7d6b1ff` app returned HTTP 200 / `missing_content` using `nvidia/nemotron-3.5-super-vl-120b-a12b`; that build did not capture response shapes. No key, header, or provider body was recorded.
- The PR #152 path guard rejects repository/worktree env files before the demo reader accesses them; its regression test uses a synthetic path. The follow-up demo must still satisfy the local env-file safety condition.
- PR #152 (`7d6b1ff`) merged the diagnostics/exposure/path-guard follow-up; PR quality and post-merge main CI run `43699021269` passed.
- PR #153 (`0deb657`) merged the response-shape and invalid-output repairs; 257 tests, typecheck, lint, build, Secretlint, PR checks, and post-merge Windows CI run `43703009124` passed.
- PR #154 (`4e61625`) merged the allowlisted key-test diagnostic code, safe Settings feedback, and corrected key-status badge; 258 tests and all local checks passed, and post-merge Windows CI run `43704131854` passed.
- The Owner-test app was rebuilt from `4e61625` and restarted with the same isolated profile. No env file or keys were passed to this run.
- The Owner then manually confirmed in that app that the Tutor key saved, the connection succeeded, and Tutor responded. Treat all three manual Tutor steps as passed; no agent-run result contradicts the report. The Scorer test and full M0 demo remain pending.
- PR #155 (`81cfbd6`) recorded the post-merge app restart; its Git warning was later traced to a synthetic test fixture and is clarified here. Post-merge main CI run `43704856638` passed.
- PR #156 (`49e4a16`) recorded the Owner's manual Tutor retest; post-merge main CI run `43705340679` passed.
- UI-05 prototype extractor and route map merged as PR #158 (`13159c3`); PR quality run `43729844998` and post-merge Windows CI run `43730109497` passed. Production renderer/CSS and M0/M1 behavior were unchanged.
- UI-05 merge-status handoff merged as PR #159 (`d97173a`); post-merge Windows CI run `43730699208` passed.
- UI-07a lesson-player CSS extraction merged as PR #161 (`1d1edee`); PR checks and post-merge Windows CI run `43735728341` passed.
- PR #171 Windows run/test/build guide merged as `71030d7`; quality and post-merge Windows CI run `43810419729` passed.
- M0-12c exposure audit and Windows short-path fix merged as PR #172 (`f0d9ac1`); PR quality and post-merge main CI run `43827517450` passed.
- Handoff refresh merged as PR #174 (`be55795`); PR quality and post-merge main CI run `43833925374` passed.
- The latest M0 gate checklist is prepared but not passed.

## Superseded takeover snapshot (2026-11-15)

- **Main/merged:** `1d1edee`; Windows CI `43735728341` passed. UI-05 provides the 22-view map; UI-06 and UI-07a provide the exact base and player CSS.
- **UI owner:** Copilot owns all prototype views. UI-07a PR #161 is merged; UI-07b PR #162 is open on `feat/UI-07b-inline-style-extraction`. The previous combined diff was 836 changed lines, so the extraction was split before opening PRs. X-12 waits for UI-07b.
- **Superseded branch:** `feat/UI-07-inline-style-extraction` is the old combined push and has no PR. The active UI-07b branch starts at green main and restores only the inline-style artifacts from Copilot's own commit `7797623`; do not open a PR from the old branch.
- **Superseded Cline UI work:** `ui-skeleton-cline` and `Master01X/ui-skeleton-cline-finalize` are not active implementation sources. The standalone HTML skeleton is preparatory, not the chosen prototype or production renderer. Preserve those worktrees; do not duplicate or delete them.
- **Helpers:** Cline's M1-05a review (`ctx_2188e4c10991`) and OpenCode's X-03 task (`ctx_af16b6701e2d`) are unsettled; liveness is unverifiable. Handoffs sent: X-11 to Cline, M0-12 to OpenCode after settlement. Preserve worktrees; no renderer/prototype edits.
- **Exposure inputs:** Keep Cline's `err.txt` and `out.txt` untouched and include their registered worktree paths in the next read-only exposure audit. Do not open, print, copy, or modify their contents; report only the audit result.
- **Blockers/workarounds:** UI-07a is merged and green; UI-07b PR #162 awaits CI/review; X-12 remains queued behind it. M0 awaits the authorized demo and conclusive exposure audit; no M1 merges before M0 passes. Visual parity remains unmeasured.
- **Next five:** Complete UI-07b; OpenCode settles X-03 then runs M0-12; Cline settles M1-05a review then runs X-11; implement X-12; implement X-13.
- **Pending Owner:** Review the inconclusive exposure result and rotate/revoke keys if exposure cannot be ruled out; revoke/rotate both keys after a fully passing demo; review the proposed Light palette when visual comparison begins. No Owner response is required to continue.
- **Decision log:** Owner superseded Cline/OpenCode2 UI claims. Preserve dirty source worktrees; reuse only verified artifacts. Import exact prototype CSS before M0 `app.css`; do not claim parity before measurement. Split UI-07 into player CSS and inline styles because the combined diff exceeded 800 changed lines; use a fresh main-based branch for UI-07b rather than rewriting the pushed combined branch.
- **Return report:** Main `1d1edee` is green; UI-07a #161 merged and post-merge CI passed. UI-07b commit `bf937e3` is pushed and PR #162 is open; lint, typecheck, 264 tests, build, Secretlint, and the focused mapping check pass. Helper handoffs await existing dispatch settlement. X-12/M0 remain blocked; M1 worktrees stay isolated.

## Superseded in-progress snapshot (2026-11-15)

| Agent                     | Branch/worktree            | Task                                      | State                                                                                                                  |
| ------------------------- | -------------------------- | ----------------------------------------- | ---------------------------------------------------------------------------------------------------------------------- |
| Copilot (Lead)            | `ui-takeover-coordination` | UI-07b prototype inline-style extraction  | PR #162 open on `feat/UI-07b-inline-style-extraction`; local gates pass, CI/review pending                             |
| OpenCode (Orca helper)    | `X-03-nvidia-secret-scan`  | X-03 token secret scan                    | Existing dispatch `ctx_af16b6701e2d` is unsettled with unverifiable liveness; handoff to M0-12 sent; preserve worktree |
| Cline (Orca helper)       | `m1-05a-submit-score`      | M1-05a independent security review        | Existing dispatch `ctx_2188e4c10991` is unsettled with unverifiable liveness; handoff to X-11 sent; preserve worktree  |
| Copilot (Lead, post-gate) | `m1-05b-score-ui`          | M1-05b score-result UI                    | Existing dirty worktree preserved, not rebased or merged; M0 gate blocks integration                                   |
| Owner app test            | `test-app`                 | Exercise current green-main desktop build | Closed at Owner's request; do not restart or modify the isolated test profile                                          |

Stale-claim evidence at 2026-11-15 07:26 +08: no matching open PRs; X-03 last commit `402990f` at 00:27 +08 (29 commits behind main, 6 uncommitted paths); M1-05a last commit `98bb44f` on Nov 13 (63 behind/21 ahead, 15 uncommitted paths); M1-05b last commit `def4f62` on Nov 13 (63 behind/45 ahead, 6 uncommitted paths). These dirty worktrees were not inspected, modified, rebased, or discarded. M1 branches remain isolated and cannot merge before M0 passes; safe rebasing is deferred until the uncommitted changes are preserved and the branches can be reconciled.

The primary local checkout at `D:\VIBE CODE PRO\VIBE-CODE-TO-PRO` remains unsuitable as an integration base because it is divergent and heavily dirty.

## Superseded next-five queue (2026-11-15)

1. **Complete UI-07b.** Map all inline-style occurrences; keep the PR under 800 changed lines.
2. **Run M0-12 with OpenCode.** After its current X-03 dispatch settles, use only the approved local runner and include Cline's registered log paths in the read-only exposure audit.
3. **Complete X-11 with Cline.** After its current M1-05a review settles, configure packaging and verify clean-checkout build, installation, and launch.
4. **Complete X-12.** Implement Settings and the shared route-aware frame using the merged CSS base and mappings.
5. **Complete X-13.** Implement the existing Workspace/Home route as a separate PR.

Five independent hardening tasks remain Ready: X-05 through X-08 and X-10. X-11 is Ready and queued for Cline after its current dispatch settles. UI-06 and UI-07a are Done; UI-07b is In Progress; X-12 is Blocked on UI-07b; X-13–X-15 remain separate follow-up screen PRs.

M0-08a/M0-11 and M0-12 scenario coverage, runtime exposure comparison, and Electron launch mode are merged. The last authorized demo returned `invalid_output` for both roles; the exposure audit was inconclusive, with no leak established and no clean audit established. See `docs/audits/m0-real-key-demo.md`. OpenCode's rerun uses the approved local runner after X-03 settles and includes Cline's untouched log paths. The Owner's manual Tutor steps passed, but M0 still awaits the full demo/audit. UI-06 and UI-07a are merged; UI-07b blocks X-12. M1-05a/05b remain dirty/isolated and cannot merge before M0.

## Superseded state, blockers, and workarounds (2026-11-15)

- Remote `main` is `1d1edee`; post-merge Windows CI run `43735728341` passed. No installer/release artifact was confirmed; clean-install packaging remains unverified.
- M0-11a through M0-11c merged as PRs #134–#136. Their local checks, PR quality, and post-merge main CI passed; M0-11 is complete.
- X-03 merged as PR #138 after all local checks, PR quality CI run `43676885582`, and post-merge Windows CI run `43677050429` passed. The scanner reads staged index blobs only, rejects `.env*` by filename before reading any blob, and reports only paths and line numbers. No environment file was opened, read, copied, or scanned.
- X-09 review found no vulnerabilities in reviewed M0/X-03 source. It did not inspect Git history, actual staged credentials, or environment files and made no provider calls. M0-12 PR #140 is merged and green. The later authorized demo run failed both provider connection checks and the fail-closed exposure audit; report is `docs/audits/m0-real-key-demo.md`.
- PRs #55–#75 remain open and require branch updates/rebases before review; #60/61 also need lesson corrections. No lesson review is presently unblocked.
- Week 8–12 lesson content PRs remain open; track them individually before the all-weeks gate.
- M0-07 Settings, Tutor, Scorer, keyless, and safe-error UI flows are merged. M0-11 export/import and log-path service and Settings paths are all merged. X-03 is merged and X-09 source review is complete; the real-key demo ran but did not clear the connection and exposure checks.
- M0-07b Settings models, usage, and caps merged as #119; all required checks and post-merge Windows CI passed. M0-08a safe-state coverage merged as #121; post-merge Windows CI passed.
- M0-12 runner foundation PR #123, scenario PR #125, runtime audit PR #140, connection diagnostics/model-list verification PR #150, diagnostics/exposure/path-guard PR #152, and response-shape/output repairs PR #153 are merged. The authorized demo at `381af1b` returned HTTP 200 / `invalid_output` for both roles and matched both model catalogs; PR #153 now handles the response-shape and Scorer-repair issues. No new real-key run has happened yet.
- The approved Electron demo entry alone read the environment file and parsed the two values; the wrapper passed only the opt-in flag and path, filtered child output, and never received key material. Do not manually inspect or request the file. The exposure audit is fail-closed and its failed result is inconclusive; diagnose without printing values or provider response bodies before another run.
- `.gitignore` excludes `.env*`; the pre-commit hook preserves Secretlint and now rejects recognizable long `nvapi-` tokens from staged index blobs. It rejects staged `.env*` paths without reading their content; short documentation placeholders remain allowed. X-03 has merged.
- M0-00c's strict backup-file format v1 is merged and independent of IPC v2. M0-11a typed all-table DB backup merged in #134; M0-11b named IPC, safe local file handling, 50 MiB cap, secret scanning, and log path merged in #135; M0-11c Settings UI merged in #136.
- Main content references weeks 1–9; Week 10–12 PRs remain open. The lesson player has not passed the all-12-week end-to-end gate.
- X-04 found no installer packaging setup. X-11 must implement packaging and verify creation, installation, and launch before the installer DoD is complete.
- The original X-03 worktree and M1-05a/M1-05b worktrees were left untouched when claims were reassigned. M1 branches remain substantially behind/diverged from main and cannot be safely rebased while dirty. No M1 work may be integrated or merged before the M0 gate passes.
- The Owner-test app was closed at the Owner's request. Do not restart or modify its isolated profile.
- UI-07a player CSS extraction merged as PR #161 and its post-merge Windows CI passed. UI-07b inline-style mapping is active on a new branch from current main.
- The Git line-ending warning came from `.env.demo` created inside the synthetic temporary fixture in `apps/desktop/tests/exposure-audit.test.ts`; test teardown removes the fixture. No repository-local env file was found or accessed. The Owner asked that we await Scorer results next; the full post-fix real-key demo remains pending.

## Decision log

- 2026-11-14 — Use a clean Orca worktree from remote `main`; the local `main` checkout is divergent and heavily dirty, and project rules forbid working on `main`.
- 2026-11-14 — Follow the repository's product plan for scope, but apply the Owner's message for team continuity and task delegation; worker self-merge is allowed only after the user's required gates and an independent review where needed.
- 2026-11-14 — Do not run the real-key demo yet: the environment variable is unset and the M0 gate checklist has missing UI/export/log prerequisites; this avoids both secret exposure and a false pass.
- 2026-11-14 — Add an explicit NVIDIA token scanner before demo execution because the existing preset missed a synthetic token; preserve `.env*` exclusion and never scan/read the actual demo file.
- 2026-11-14 — Keep M1 blocked until the Owner-delegated demo passes; the requested Tutor safety checks are part of the gate work even though the detailed Tutor pedagogy task appears later in the plan.
- 2026-11-14 — Merge the shared handoff after its quality check passed; wait for post-merge main CI before starting implementation workers.
- 2026-11-14 — Take over M0-07a as Lead because it remained unclaimed and no Cline launch path is exposed by Orca; keep Cline's next UI task on the remote board.
- 2026-11-14 — Reuse the exact prototype palette (#0f1115, #0b0d10, #161a20, #1e242c, #2a313c, #e7eaee, #f2b544, #7db7ff), Inter, and JetBrains Mono. Use a left-aligned vertical Tutor/Scorer flow in the existing workspace; its width is about 696px, so side-by-side controls would be cramped. No new theme or decorative treatment.
- 2026-11-14 — Take over M0-07e as Lead because Cline remains unavailable and the task is unclaimed; use only the existing typed Scorer IPC and synthetic test inputs.
- 2026-11-15 — Restrict Scorer inputs to prewritten synthetic samples so real learner content is not accidentally sent to the provider.
- 2026-11-15 — Take over M0-07c while OpenCode continues its independent live X-03 task; the service files do not overlap.
- 2026-11-15 — Merge M0-07c after PR and post-merge Windows checks passed; take over M0-07d because Cline has no launch path and the Tutor panel is a gate prerequisite.
- 2026-11-15 — Merge M0-07d after PR and post-merge Windows checks passed; take over ready M0-07b because Cline has no launch path, using only existing settings and usage contracts.
- 2026-11-15 — Keep the real-key demo blocked on product prerequisites after the Owner confirmed the keys are available; never inspect the env file or its contents.
- 2026-11-15 — Keep model IDs and labels in shared non-IPC metadata so Settings can offer native suggestions without duplicating defaults or making provider-list calls.
- 2026-11-15 — Keep model suggestions role-specific while allowing custom model IDs; blank daily caps mean unlimited, and non-positive or non-integer caps remain rejected by the existing settings constraints.
- 2026-11-15 — Take over M0-08a because Cline has no launch path; keep the task to keyless/error UI and existing typed IPC.
- 2026-11-15 — Take over M0-12 because OpenCode is occupied by X-03, Cline has no launch path, and no M0-12 work branch exists; keep the runner tests fake-only and do not access the demo env file.
- 2026-11-15 — Do not treat unverifiable Orca liveness as proof a worker stopped; leave X-03 and M1-05a dispatches untouched and avoid duplicate work.
- 2026-11-15 — Merge the M0-12 runner foundation after PR and post-merge CI passed; keep the task in progress until the remaining demo scenarios are covered, and keep the real-key demo blocked.
- 2026-11-15 — Correct the M0 gate checklist's stale claim that M0 UI flows are missing; keep the actual export/log, scanner, and exposure-audit blockers in force.
- 2026-11-15 — Add simulated offline and 429 recovery coverage to M0-12 without touching the key file; keep the real-key path fail-closed until every prerequisite is merged and green.
- 2026-11-15 — Merge M0-12 scenario coverage after local checks and PR checks passed; the runner task remains in progress because the key-free export/log path, X-03 scan, and exposure audit are still blockers.
- 2026-11-15 — Merge the M0 gate documentation refresh after full local checks and post-merge Windows CI passed; keep remaining M0 security/export blockers unchanged.
- 2026-11-15 — Merge M0-11a after its PR quality check and post-merge main CI passed; keep backup IPC/file/log work and Settings controls in separate dependent PRs.
- 2026-11-15 — Merge M0-11b PR #135 after Windows CI passed; build the Settings controls with existing prototype card/button tokens and named preload methods, without adding visual scope or renderer file access.
- 2026-11-15 — Reuse the Settings prototype's existing card, heading, button, focus, and responsive patterns for backup actions; avoid new CSS and keep filesystem interaction behind the named preload boundary.
- 2026-11-15 — Merge M0-11c PR #136 after local and PR quality checks passed; mark M0-11 complete and take over X-03 from the stale claim using a clean main base while preserving the previous dirty worktree.
- 2026-11-15 — Merge X-03 PR #138 after local and Windows PR checks passed; complete the read-only source audit immediately, then keep the real-key demo blocked until M0-12's runtime leak comparison is implemented.
- 2026-11-15 — Request rebases for C10-01 and C10-02 because their branches do not contain current `main`; the content itself matches the course-plan outlines.
- 2026-11-15 — Request rebases for C10-03 through C10-05 because their branches do not contain current `main`; their lesson content matches the Week 10 plan.
- 2026-11-15 — Merge handoff/queue update PR #127; keep post-merge CI visible and maintain five unblocked content reviews.
- 2026-11-15 — Reassign the complete prototype UI to Copilot; mark Cline's M1 UI claims superseded without deleting their planned scope, because the Owner authorized Copilot to implement each screen.
- 2026-11-15 — Keep helpers on non-UI tasks: Cline on X-11 and OpenCode on the M0-12 demo/exposure chain; the old dirty M1-05a branch remains preserved and unmerged.
- 2026-11-15 — Do not use the standalone Cline skeleton as production UI; it is a preparatory prototype unrelated to the selected 22-view source, so only UI-05 scaffolds/map and verified CSS extraction artifacts are reusable.
- 2026-11-15 — Add UI-06 and UI-07 before X-12 because the extracted base CSS and inline-style map are absent from main; preserve app-specific M0 styles and verify exact source parity.
- 2026-11-15 — Load the generated exact prototype stylesheet before `app.css`; keep `app.css` as the M0-specific cascade layer to avoid replacing working behavior before each screen is migrated. The extraction check passes, but visual parity remains unmeasured.
- 2026-11-16 — Merge UI-06 as PR #160 after PR checks passed; confirm post-merge main CI run `43733328022` passed. Start UI-07 from current main and keep player/inline styles in separate generated files so UI-06's exact main stylesheet check remains valid.
- 2026-11-16 — Use native CSS `@scope (.lesson-player)` to isolate player CSS without adding a parser dependency. Keep the 465-entry source map grouped by class using compact occurrence tuples to meet the PR-size limit; keep dynamic widths and score state data-driven.
- 2026-11-16 — Orca reports Cline's M1-05a review and OpenCode's X-03 dispatch as unsettled with unverifiable liveness. Send each a next-task handoff but do not stop, overwrite, or duplicate the current dispatch/worktree.
- 2026-11-15 — Include Cline's untouched `err.txt` and `out.txt` paths in the next local exposure audit, but never open, print, copy, or modify their contents; this satisfies audit coverage without leaking log data.
- 2026-11-15 — Request a simulated Git-history addition for C10-06 to meet the course rescue-mission requirement without using real repositories.
- 2026-11-15 — Require C10-07's milestone checklist in the project rules file as specified by the course plan.
- 2026-11-15 — Review C11-01 and C11-02 against the Week 11 outline; request rebase because their branches do not contain current `main`.
- 2026-11-15 — Review C11-03 through C11-07 against the Week 11 outline; content aligns, but their branches are 58 commits behind and diverged from `main`. GitHub prevents this account from formally requesting changes on its own PRs, so post comments and record Changes Requested on the board.
- 2026-11-15 — Review C12-01 through C12-05 against the Week 12 outline; content aligns, but branches are 58 commits behind and diverged from `main`; post comments and record rebase state because formal self-review is unavailable.
- 2026-11-15 — Review C12-06/07; content aligns with the Week 12 course plan, but both branches are 58 commits behind and diverged, so no Week 12 PR can merge yet.
- 2026-11-15 — Merge PR #129 after its required checks passed; post-merge main CI passed at `e5f6e16`.
- 2026-11-15 — Keep the existing M1-05a/M1-05b worktrees isolated rather than interrupting or duplicating them; do not integrate or merge M1 work until the M0 gate passes.
- 2026-11-15 — Send the existing helper brief to OpenCode and Cline before any new assignment; Orca accepted both messages, though the Cline terminal cannot confirm delivery.
- 2026-11-15 — Queue X-04 through X-08 from the Owner's explicit hardening loops because every lesson review still depends on a branch update; keep the tasks unassigned until a worker's current task is complete.
- 2026-11-15 — Treat Owner confirmation as evidence that OpenCode/Cline are working, but retain Orca's liveness uncertainty rather than claiming machine-verified activity.
- 2026-11-15 — Merge PR #131 after its quality checks passed; confirm post-merge Windows CI green at `7dacd98`.
- 2026-11-15 — Keep the backup file contract at an independent `formatVersion: 1` rather than bumping IPC v2; strict whitelisting versions the export format without changing unrelated channels.
- 2026-11-15 — Reassign X-03, M1-05a, and M1-05b after verifying no new commits or matching PRs beyond the 45-minute threshold; preserve their dirty worktrees and prohibit M1 merges until M0 clears.
- 2026-11-15 — Defer rebasing the stale dirty branches because rebasing before their uncommitted changes are safely preserved could lose or conflict with active work; record the blocker rather than modifying those worktrees.
- 2026-11-15 — Merge M0-00c PR #133 after the PR quality check passed; confirm post-merge main CI before integrating dependent M0-11a work.
- 2026-11-15 — Split M0-11 into DB, IPC/file/log, and UI PRs to keep each change under the 800-line limit and preserve clear dependencies.
- 2026-11-15 — Keep the Node CLI wrapper separate from Electron: direct Node execution has no Electron APIs; launch the built app in a dedicated demo mode and allowlist child output so the key file is read only inside the authorized demo entry.
- 2026-11-15 — Merge M0-12 PR #140 after PR CI passed; confirm post-merge main CI run `43680146205` passed. Record the approved demo as blocked because keys were unavailable to the script; do not inspect or request the env file.
- 2026-11-15 — Assign X-04 to OpenCode and add X-10 from the Definition of Done to maintain five Ready tasks. Reassign X-04 to the Lead after 79 minutes without branch commits or a PR; stop the worker blocked at the screenshot permission gate and preserve its worktree.
- 2026-11-15 — Close X-04 as verification-complete after PR #144; the clean development build does not prove installer readiness, so create separate X-11 for packaging implementation and end-to-end installer verification.
- 2026-11-15 — Confirm PR #144 post-merge main CI run `43687585754` passed; main is green at `94b4baf`.
- 2026-11-15 — Run the Owner-authorized demo from clean `main` after the provided path became available. Both app key saves and usage checks passed, but both provider connections and the fail-closed exposure audit failed; keep M0 blocked and document results without key values or provider response bodies.
- 2026-11-15 — Do not infer invalid credentials or incorrect model IDs from generic connection failures. The model check is conditional on successful connections; diagnose with safe status categories before querying models or rerunning the demo.
- 2026-11-15 — Queue X-12 for OpenCode2 in a separate worktree so the existing Cline/OpenCode gate-chain dispatches remain untouched; make the committed task brief and board the worker's first read.
- 2026-11-15 — Record OpenCode2's X-12 claim on the remote task board before starting the worker, as required by the claim protocol; start only after the claim update merges.
- 2026-11-15 — Follow the explicit Settings requirement to omit a separate cap Save button and commit validated edits on blur or Enter; this keeps the controls aligned with the prototype.
- 2026-11-15 — Treat the absent visual-comparison guide as a documentation gap, not permission to invent reference values; the X-12 worker must derive comparisons from the checked-in prototype and production UI.
- 2026-11-15 — Add an allowlisted local JSONL diagnostic record and authenticated model-list verification before retrying the failed demo; this distinguishes rejected keys, request/model errors, rate limits, and network failures without exposing provider bodies or credentials.
- 2026-11-15 — Keep the existing shared model defaults unchanged until authenticated `/v1/models` results establish whether they are accepted; public catalog references alone do not prove the configured key can access a model.
- 2026-11-15 — Do not override an unset `DEMO_ENV_FILE` or search for the env file; report “Demo blocked: keys not available” and retry only when the approved runner environment supplies the variable.
- 2026-11-15 — Do not read environment files from the repository or any registered worktree; enforce path containment before calling the demo reader and test the blocked path using a synthetic file path.
- 2026-11-15 — Capture response shapes only through the opt-in demo's local diagnostic writer; the production writer excludes shape data, and terminal output remains status/category only.
- 2026-11-15 — Disable Nemotron reasoning with the model-card-supported `chat_template_kwargs.enable_thinking=false`; raise the bounded key-test output limit to 1,024 tokens rather than sending an undocumented `reasoning_effort` parameter.
- 2026-11-15 — Tolerate Scorer prose/fences only for JSON extraction, then apply the unchanged strict score schema and one repair attempt with specific validation feedback; normalize only whitespace and quote variants when checking evidence excerpts.
- 2026-11-15 — Version the key-test response addition as IPC v3, expose only fixed diagnostic codes, and label saved keys separately from real connection failures; do not expose provider text or change key storage/request behavior.
- 2026-11-15 — Take over UI-05 after the Owner's authorization, preserve Cline's worktree/log files, and merge the scaffold-only extractor after PR and post-merge Windows checks passed.

## Superseded pending-owner list

1. **Review the failed exposure audit.** See `docs/audits/m0-real-key-demo.md`; decide whether to revoke/rotate the demo keys before another run if exposure cannot be ruled out. Expected result: any potentially exposed keys are no longer active.
2. **After a successful real-key demo:** revoke or rotate both demo keys. Expected result: no demo key remains active.
3. **Light palette:** review the proposed palette in `docs/design/visual-comparison.md` when visual comparison begins; it is not a gate for the current M0 tasks.

## Definition of Done

- A Windows installer builds from a clean checkout, installs, and starts.
- First-run setup, Settings, and keyless mode work.
- All 12 weeks of local lessons load and play end to end: lesson steps, practice, quiz, notes, checklist, hints, checkpoints, and submit.
- Tutor and Scorer paths use real service code; the authorized real-key demo passes with safe errors, role isolation, rubric separation, score validation/evidence/computed verdict, caps, retry/pending-score behavior, and no key exposure.
- Progress, XP, levels, and Curriculum map use real saved data and persist across restarts.
- Every planned tool screen is implemented or clearly locked.
- Themes, text sizes, and accessibility settings work.
- The security checklist passes and all required checks are green on main.
- Run, test, and build documentation exists.

The repository's M0 gate checklist and approval rule remain authoritative for technical prerequisites. The Owner's delegation supplies gate authority once the complete demo passes; until then, M0 is blocked and existing M1 work remains isolated and cannot be integrated or merged.

## Superseded return report (2026-11-15)

1. **Main and installer:** `origin/main` at `1d1edee`; post-merge Windows CI run `43735728341` passed. No installer is configured; clean-checkout build, install, and launch remain unverified and queued for Cline after its current dispatch settles.
2. **Merged/open/blocked:** UI-05, UI-06 (#160), and UI-07a (#161) are merged. UI-07b is active on `feat/UI-07b-inline-style-extraction`; X-12 is blocked on UI-07b. X-13–X-15 remain one-screen follow-ups. M0 remains blocked; M1-05a/05b remain isolated and unmerged.
3. **Pending Owner:** review the inconclusive exposure audit and rotate/revoke keys if exposure cannot be ruled out; after a successful demo, rotate/revoke both keys. Review the proposed Light palette when visual comparison begins.
4. **Decisions without Owner:** preserve dirty worktrees; use a clean Orca worktree from remote main; keep M1 changes unmerged until M0 clears; load exact prototype CSS before the retained M0 stylesheet; keep helpers on non-UI tasks; include Cline's untouched logs only in the read-only exposure audit.
5. **Known risks:** The last real-key demo returned `invalid_output` for both roles and the exposure audit was inconclusive; no leak is established and no clean audit is established. The post-fix demo remains pending. Installer and all-12-week E2E are unverified. UI-07b mappings are not on main until PR merge; visual parity is not measured.
6. **Run/test/package:** UI-06/07a/07b extraction checks, lint, typecheck, `corepack pnpm test` (264 tests), build, and Secretlint passed locally. Use verified `corepack pnpm` commands (`dev`, `lint`, `typecheck`, `test`, `build`, `secret:scan`) as applicable. The gate checklist is `docs/gates/m0-foundations.md`; X-11 owns installer configuration and verification. The real demo is local opt-in only and never runs in CI.
7. **Owner test app:** closed at the Owner's request. Do not restart or modify its isolated test profile.
