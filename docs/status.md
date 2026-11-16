# Project status

- **Updated:** 2026-11-17 (PR #190 integration follow-up; Windows CI pending)
- **Repository:** `Master01X/VIBE-CODE-TO-PRO` (private)
- **Overall:** `main` contains PR #150 at `8849c00`; post-merge CI run `43694379605` passed. M0-11 export/import, X-03 staged-token scanning, M0-12 runtime exposure audit, and the new M0-12 connection-diagnostics fix are merged. The prior authorized demo loaded both keys through the app setting path, but both connection checks and the fail-closed exposure audit failed; usage checks passed. PR #150 adds safe status/category/endpoint/model diagnostics, per-role authenticated `/v1/models` checks, and robust approved env parsing. The diagnostics fix passed local and Windows CI. The demo rerun is blocked because `DEMO_ENV_FILE` is unset; the approved runner was not launched and no file or key was accessed. The M0 gate remains blocked; see [`docs/audits/m0-real-key-demo.md`](audits/m0-real-key-demo.md). X-12 is claimed by OpenCode2 for prototype Settings/shared-frame parity; X-13–X-15 are separate backlog tasks. X-04 verified a clean frozen install and development build but found no Windows installer configuration, dependency, or script; installer creation, installation, and installed-app launch remain unverified. X-11 is queued to implement and verify packaging. All-12-week lesson playback remains unverified. M1-05a/M1-05b stay isolated until M0 clears.

## M0 replacement stack

The base for each PR is `main` after the preceding merge shown below. Changed-line counts are additions plus deletions. The repository threshold is 800 lines; no counting exclusions are documented, and written waivers are called out explicitly.

| PR   | Task / scope                                 | Base            | Lines | Status                      | Dependency          |
| ---- | -------------------------------------------- | --------------- | ----: | --------------------------- | ------------------- |
| #89  | M0-00b key-test usage-limit contract         | main after #78  |   168 | Merged                      | M0-00 (#78)         |
| #90  | M0-02 hardened Electron shell                | main after #89  |   565 | Merged                      | M0-00b (#89), M0-01 |
| #91  | M0-03 frame behavior and state tests         | main after #90  |   686 | Merged                      | M0-02 (#90)         |
| #92  | M0-03 renderer bootstrap and build           | main after #91  |    52 | Merged                      | M0-03 (#91)         |
| #93  | M0-03 base frame styles                      | main after #92  |   537 | Merged                      | M0-03 (#92)         |
| #94  | M0-03 responsive frame layout                | main after #93  |   435 | Merged                      | M0-03 (#93)         |
| #95  | M0-04 SQLite schema and migration foundation | main after #94  |   451 | Merged                      | M0-00, M0-02 (#90)  |
| #96  | M0-04 typed SQLite repositories              | main after #95  | 1,292 | Merged; written size waiver | M0-04 (#95)         |
| #97  | M0-04 Electron database lifecycle            | main after #96  |   228 | Merged                      | M0-04 (#96)         |
| #98  | M0-05 key vault and redaction utilities      | main after #97  |   621 | Merged                      | M0-04 (#97)         |
| #99  | M0-05 authorized key IPC handlers            | main after #98  |   406 | Merged                      | M0-05 (#98)         |
| #100 | M0-06 bounded NVIDIA transport               | main after #99  |   691 | Merged                      | M0-05 (#99), M0-00b |
| #101 | M0-06 persisted usage state and tests        | main after #100 |   946 | Merged; written size waiver | M0-06 (#100)        |
| #102 | M0-06 key-test accounting                    | main after #101 |   686 | Merged                      | M0-06 (#101)        |
| #103 | M0-06 Tutor service and tests                | main after #102 |   875 | Merged; written size waiver | M0-06 (#102)        |
| #104 | M0-06 Scorer service and tests               | main after #103 |   680 | Merged                      | M0-06 (#103)        |
| #105 | M0-06 IPC handlers and main-process wiring   | main after #104 |   665 | Merged                      | M0-06 (#104)        |
| #106 | M0-06 accounting contract and handoff docs   | main after #105 |   301 | Merged                      | M0-06 (#105)        |
| #107 | M0-08b bounded pending-score queue           | main after #106 |   419 | Merged; separate task       | M0-06 (#100–#106)   |
| #108 | M0-06 conservative token-cap estimates       | main after #107 |   171 | Merged                      | M0-06 (#100–#106)   |
| #109 | M0-06 handoff and acceptance status          | main after #108 |    40 | Merged; documentation only  | M0-06 (#108)        |

### Original PR dispositions

- #79 was replaced by #90; #80 by #91–#94. Its Settings work was superseded by the merged M0-07 Settings tasks; M0-07a–e and M0-08a are on `main`.
- #81 was replaced by #95–#97. #82 was deferred as M1-02 with no replacement, per the stop-at-M0 instruction. #83 was replaced by #98–#99.
- #84 was replaced by M0-06 #100–#106 and #108, plus separate M0-08b #107. Original #87 is not in `main`; #107 is its replacement. #79–#84 are closed with disposition comments. PRs #85–#88 were merged into feature branches, not `main`; M0-07 and M0-08a remain incomplete on `main`.

## M0 gate status

The Owner-delegated real-key demo checklist is in [`docs/gates/m0-foundations.md`](gates/m0-foundations.md). It is **run but failed**. M0-11's contract, database, IPC/file/log path, and Settings UI are merged as #133–#136; X-03 is merged as #138. X-09's read-only source review found no vulnerabilities in reviewed M0/X-03 code, but did not inspect environment files, actual keys, Git history, or provider traffic. The M0-12 runtime comparison merged as PR #140 and passed PR/main checks. The approved runner accepted both keys through the app setting path, but both connections and the exposure audit failed. Exact per-check results are in [`docs/audits/m0-real-key-demo.md`](audits/m0-real-key-demo.md); no credential values or provider response bodies were recorded. Diagnose these failures before another demo attempt.

PR #147 merged the X-12 task brief and screen queue as `86843c1`; post-merge main CI run `43690260491` is in progress. X-12 is claimed by OpenCode2 for Settings and shared-frame parity; X-13–X-15 track subsequent existing screens, one PR each. The authorized demo ran but failed both connection checks and the fail-closed exposure audit; see the report above. PRs #55–#75 still need branch updates/rebases; #60 and #61 also have targeted content follow-ups. The all-12-week lesson-player check, Windows installer creation/installation/launch, and final gate remain unverified. X-11 tracks installer implementation. M1-05a/M1-05b work is isolated and must not be integrated before M0 clears.

## Project decisions and boundaries

- Local-first Windows desktop application; Electron main process owns privileged services and API access.
- Tutor and Scorer use separate user-supplied NVIDIA keys. Keys are stored through the existing Windows secure-storage boundary and are never placed in AI usage state.
- Tutor and Scorer have role-specific daily request/token caps and rolling per-minute limits. Token estimates conservatively use UTF-8 bytes; image inputs are rejected while the daily token cap is finite because no safe provider-side upper bound is documented.
- Default sequencing remains no M1 integration before the M0 gate passes. The Owner's direct 2026-11-17 instruction authorized this specific full-app integration; it does not mean the M0 gate passed. Real-key demo reruns remain local, opt-in, and subject to the gate checklist and failure diagnosis.

## Running app integration — 2026-11-17

- The running Electron app (PID 840) was confirmed loading `file:///C:/Users/DoubleM/orca/workspaces/VIBE-CODE-TO-PRO/test-app-ui-stack-20261116/apps/desktop/renderer/dist/index.html#week-2-day-1`.
- Its saved source snapshot is `copilot/saved-active-app-20261117` at `b9e91de`. It has been merged onto a clean integration branch based on GitHub `main` at `d96798b`; four overlapping test/contract hunks were resolved by retaining the lesson-state contracts and the current Tutor prompt expectations.
- PR #190's main-based integration is 164 files (32,725 insertions, 520 deletions). The Owner's direct instruction to save the complete running build is the written exception for this one comprehensive integration; it is not being represented as a task-sized PR.
- The IPC schema is version 4, covering the lesson-state/checkpoint and Spec Pack channels; version 3 is rejected. Local lint, typecheck, 362 tests, build (80 local lesson files), and Secretlint passed. The earlier GitHub CI run passed before this IPC versioning follow-up; updated Windows CI is pending.
- The M0 gate remains blocked because the prior authorized demo failed the connection and exposure checks. This integration is an Owner-directed sequencing exception, not evidence that the gate cleared. The D: local `main` app files have not yet been updated.
