# Project status

- **Updated:** 2026-11-14
- **Repository:** `Master01X/VIBE-CODE-TO-PRO` (private)
- **Overall:** The replacement M0 service stack is merged. The M0 gate is prepared but blocked; it has not been run, no real API keys were used by the build team, and M1 has not started.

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

- #79 was replaced by #90; #80 by #91–#94. The Settings UI work from #80 remains on the parked `Master01X/M0-07-settings` branch and is not in `main`.
- #81 was replaced by #95–#97. #82 was deferred as M1-02 with no replacement, per the stop-at-M0 instruction. #83 was replaced by #98–#99.
- #84 was replaced by M0-06 #100–#106 and #108, plus separate M0-08b #107. Original #87 is not in `main`; #107 is its replacement. #79–#84 are closed with disposition comments. PRs #85–#88 were merged into feature branches, not `main`; M0-07 and M0-08a remain incomplete on `main`.

## M0 gate status

The Owner's real-key demo checklist is in [`docs/gates/m0-foundations.md`](gates/m0-foundations.md). It is **prepared, not run**. The gate is currently **blocked** because `main` still has a placeholder renderer: Settings has no key-entry/test flow, Tutor is not connected, and there is no Scorer submission UI. No user-facing backup/export feature or documented application-log path exists to complete the required secret-leak check. These gaps must be resolved before the Owner runs the checklist or M1 starts.

The #108 security re-review found no vulnerabilities. Local lint, typecheck, tests, build, Secretlint, and `git diff --check` passed; #108 Windows CI and main CI after #109 passed at `74dd5d8`. The Owner's real-key demo and gate approval remain outstanding.

## Project decisions and boundaries

- Local-first Windows desktop application; Electron main process owns privileged services and API access.
- Tutor and Scorer use separate user-supplied NVIDIA keys. Keys are stored through the existing Windows secure-storage boundary and are never placed in AI usage state.
- Tutor and Scorer have role-specific daily request/token caps and rolling per-minute limits. Token estimates conservatively use UTF-8 bytes; image inputs are rejected while the daily token cap is finite because no safe provider-side upper bound is documented.
- Do not start M1 or run the real-key demo until the blockers above are addressed and the Owner explicitly completes the gate.
