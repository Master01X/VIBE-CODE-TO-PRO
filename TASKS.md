# TASKS.md: The Board

Update your own row when your state changes. The Lead keeps this file tidy.
**States:** Backlog · Ready · In Progress · Blocked · In Review · Changes Requested · Done
**WIP:** each worker has 1 active task; Lead review queue is 3 or fewer.

## Owner decisions (Step 1)
| ADR | Topic | Status | Decision |
|---|---|---|---|
| 001 | App shell (Electron/Tauri) | Accepted | Electron |
| 002 | Default NVIDIA models | Accepted | Tutor: Nemotron 3.5 Super VL; Scorer: Nemotron 3.5 Lightning |
| 003 | Windows terminal | Accepted | PowerShell default; Git Bash equivalents where useful |
| 004 | Sandbox: real vs simulated | Accepted | Workspace-confined real terminal/Git; guided simulation for risky lessons |
| 005–008 | Git bundling, content updates, platforms, backup | Draft needed | |

## Owner prep
| ID | Title | Lane | Owner | State | Branch | PR | Depends | Notes |
|---|---|---|---|---|---|---|---|---|
| X-01 | Build kit + reference assets | Lead | GitHub Copilot | Done | docs/X-01-build-kit-reference-assets | #76 | ADR-001–004 | Merged; repository visibility unchanged |

## Milestone M0: Foundations
**Owner-approved sequencing exception:** Run M0-01 before M0-00 so the scaffold provides the toolchain needed to validate contracts. This is an M0 setup exception to the general contract-first order in `BUILD_PLAN.md`; M0-00 still precedes its dependent implementation tasks.
| ID | Title | Lane | Owner | State | Branch | PR | Depends | Notes |
|---|---|---|---|---|---|---|---|---|
| M0-00 | Shared contracts | Shared | Lead | Done | feat/M0-00-contracts | #78 | ADR-001, M0-01 | Owner approved; merged as `863fadbc`; local checks and Windows CI passed |
| M0-00b | Key-test usage-cap contract | Shared | GitHub Copilot | Done | feat/M0-00b-key-test-cap | #89 | M0-00 | Added `usage_limit_reached` key-test result and IPC schema v2; merged as `a3158c2`; Windows CI passed |
| M0-00c | Key-free export/import contract | Shared | GitHub Copilot (Lead) | Done | Master01X/M0-00c-key-free-export-contract | #133 | M0-00 | Merged as `e110619`; independent strict backup format v1; IPC v2 unchanged; local gates and PR CI passed |
| M0-01 | Monorepo scaffold + CI | Shared (Lead-owned root config) | GitHub Copilot | Done | feat/M0-01-scaffold | #77 | ADR-001 | Merged; Owner authorized proceeding without branch protection; repository visibility unchanged |
| M0-02 | Electron shell, hardened | Service | OpenCode | Done | feat/M0-02-shell-rebased | #90 | M0-00, M0-01 | Replacement for #79; merged after M0-00b |
| M0-03 | App frame (React, tokens) | UI | Cline | Done | feat/M0-03-frame-final | #94 | M0-01, M0-02 | M0-03 stack #91–#94; Settings UI excluded and retained for M0-07a after M0-05 |
| M0-04 | SQLite + migrations | Service | OpenCode | Done | feat/M0-04-electron-integration | #95–#97 | M0-00, M0-02 | Merged: migration foundation, typed repositories, and Electron lifecycle wiring |
| M0-05 | Key vault + redact + scanner | Service | OpenCode | Done | feat/M0-05-key-ipc | #98–#99 | M0-02, M0-04 | Merged vault/redaction and authorized key IPC replacement stack |
| M0-06 | AI service layer | Service | OpenCode | Done | Master01X/m0-06-ai-ipc | #100–#106, #108–#109 | M0-00, M0-05 | Merged provider, usage, Tutor, Scorer, IPC, conservative cap estimate, and handoff; security re-review found no vulnerabilities |
| M0-07a | Settings key management | UI | GitHub Copilot (Lead) | Done | feat/M0-07a-settings-key-management | #113 | M0-03, M0-05 | Merged as `b4d0f96`; post-merge main CI passed |
| M0-07b | Settings models, usage, and caps | UI | GitHub Copilot (Lead) | Done | feat/M0-07b-settings-usage-lead | #119 | M0-07a, M0-06 | Merged as `e4cafdc`; 181 tests, typecheck, lint, build, Secretlint, and post-merge Windows CI passed |
| M0-07c | Tutor safety guard for M0 gate | Service | GitHub Copilot (Lead) | Done | feat/M0-07c-tutor-safety-lead | #115 | M0-06 | Merged as `402990f`; PR checks and post-merge Windows CI passed |
| M0-07d | Tutor test panel | UI | GitHub Copilot (Lead) | Done | feat/M0-07d-tutor-test-panel-lead | #117 | M0-03, M0-06, M0-07c | Merged as `32b5119`; PR checks and post-merge Windows CI passed |
| M0-07e | Scorer test-submit surface | UI | GitHub Copilot (Lead) | Done | feat/M0-07e-scorer-test-surface | #114 | M0-00b, M0-03, M0-06 | Merged as `83b64fa`; post-merge Windows CI passed |
| M0-08a | Keyless mode + errors (UI) | UI | GitHub Copilot (Lead) | Done | feat/M0-08a-keyless-errors-lead | #121 | M0-06, M0-07a, M0-07d, M0-07e | Added keyless Settings, Tutor safe-error, and Scorer pending-state regression coverage; merged as `b9dd0c7`; post-merge Windows CI passed |
| M0-08b | Pending-score queue (service) | Service | GitHub Copilot | Done | Master01X/m0-08b-queue | #107 | M0-06 | Separate replacement for #87; bounded in-memory retries; queue intentionally lost on restart |
| M0-11 | Export/import and documented log path | Shared + Service | GitHub Copilot (Lead) | Done | | | M0-00c, M0-04, M0-05 | All three dependent slices merged: atomic DB (#134), IPC/file/log (#135), and Settings UI (#136) |
| M0-11a | Atomic database backup/restore | Service | GitHub Copilot (Lead) | Done | Master01X/M0-11a-key-free-backup-service | #134 | M0-00c, M0-04 | Merged as `04daefb`; local checks, PR quality, and post-merge main CI passed |
| M0-11b | Versioned backup IPC, file operations, and log path | Service | GitHub Copilot (Lead) | Done | Master01X/M0-11b-backup-ipc-log-path | #135 | M0-11a, M0-05 | Merged as `0be2d2a`; PR and post-merge Windows CI passed |
| M0-11c | Settings backup/import controls | UI | GitHub Copilot (Lead) | Done | Master01X/M0-11c-settings-backup-controls | #136 | M0-11b, M0-07a | Merged as `502e33b`; 228 tests and local gates passed; PR quality and post-merge Windows CI passed |
| M0-12 | Local opt-in real-key demo runner | Service | GitHub Copilot (Lead) | Done | fix/m0-real-demo-completion | #123, #125, #140, #150, #152, #153, #172, #175, #176 | M0-02, M0-04, M0-05, M0-06, M0-11, X-03 | Authorized real-key demo and exposure audit passed; final code merged as `2c7d0e0` with PR and post-merge main CI green. Report: `docs/audits/m0-real-key-demo.md`. |
| M0-12b | Safe key-test diagnostics in Settings | Shared + UI | GitHub Copilot (Lead) | Done | fix/m0-key-diagnostic-ui | #154 | M0-06, M0-07a | Merged as `4e61625`; 258 tests and all local checks passed; PR quality and post-merge Windows CI run `43704131854` passed. |
| M0-12c | Complete exposure-audit coverage | Service | GitHub Copilot (Lead) | Done | fix/m0-12c-exposure-audit | #172 | M0-12, X-03 | Merged as `f0d9ac1`; canonicalizes Windows paths to match Git's 8.3 expansion; synthetic scanner coverage, PR quality, and post-merge Windows CI passed. |
| M0-12d | Safe real-demo output and diagnostics | Service | GitHub Copilot (Lead) | Done | Master01X/m0-12d-safe-demo-diagnostics | #175, #176 | M0-12, M0-12c | Safe output/diagnostic hardening and final real-demo fixes merged; PR checks and post-merge main CI passed. |
| M0-GATE | Milestone gate + tag `m0-foundations` | Lead | Lead + Owner | Done | | #176 | all M0 | M0 gate cleared by Owner's delegation, demo run by agents. Authorized demo and exposure audit passed; main CI run `43864984820` passed. Full safe results: `docs/audits/m0-real-key-demo.md`. |

## Cross-cutting hardening
| ID | Title | Lane | Owner | State | Branch | PR | Depends | Notes |
|---|---|---|---|---|---|---|---|---|
| X-02 | Team handoff and helper brief | Lead | GitHub Copilot | Done | docs/X-02-team-handoff | #111 | none | `docs/HELPER_BRIEF.md`, `docs/handoff/LEAD.md`, queue and handoff |
| X-03 | NVIDIA token secret scan | CI/Service | GitHub Copilot (Lead) | Done | fix/X-03-nvidia-secret-scan-lead | #138 | M0-01 | Merged as `dd69334`; staged-index scanner, no-read `.env*` rejection, and path/line-only reporting; local, PR, and post-merge Windows checks passed |
| X-09 | M0 secret exposure audit | Security | GitHub Copilot (Lead) | Done | | | M0-11a, M0-11b, M0-11c, M0-12, X-03 | Read-only source review found no vulnerabilities in reviewed M0/X-03 changes; no env files, real keys, or network calls accessed; runtime leak check remains part of M0-12 demo |
| M0-GATE-DOCS | Refresh M0 gate checklist | Docs | GitHub Copilot (Lead) | Done | docs/m0-gate-checklist-current | #126 | M0-07, M0-12 | Merged as `f8e871a`; refreshed stale UI status, recorded Owner-delegated demo authority; current gate waits on M0-12 real-key demo |
| X-04 | Verify clean Windows installer packaging | CI/Service | GitHub Copilot (Lead) | Done | x04-windows-installer-verification-lead | #144 | none | Merged as `94b4baf`; clean frozen install and development build passed. No installer configuration/dependency/script exists, so install/package launch remain unverified; see `docs/audits/windows-installer.md` |
| X-11 | Configure and verify Windows installer packaging | CI/Service | Cline (assigned) | Ready | | | X-04 | Brief: `tasks/X-11-windows-installer-packaging.md`; Cline's existing M1-05a security-review dispatch must settle first. First read `docs/HELPER_BRIEF.md`; claim before work. Use a fresh main-based worktree. |
| UI-05 | Extract prototype view scaffolds and route map | UI/Docs | Copilot (Lead) | Done | Master01X/ui-prototype-view-extractor | #158 | none | Merged as `13159c3`; PR quality and post-merge Windows CI passed. Brief: `tasks/UI-05-prototype-view-extractor.md` |
| UI-06 | Extract and verify prototype base CSS | UI/Docs | Copilot (Lead) | Done | feat/UI-06-prototype-css-extraction | #160 | UI-05 | Merged as `a9f476b`; post-merge Windows CI run `43733328022` passed. Exact prototype base and deterministic check are on main. |
| UI-07a | Extract lesson-player CSS | UI/Docs | Copilot (Lead) | Done | feat/UI-07a-player-css | #161 | UI-06 | Merged as `1d1edee`; post-merge Windows CI run `43735728341` passed. |
| UI-07b | Extract prototype inline styles | UI/Docs | Copilot (Lead; claimed 2026-11-16) | In Review | feat/UI-07b-inline-style-extraction | #162 | UI-07a | Map 465 inline-style occurrences to 200 deterministic classes; local gates pass. Brief: `tasks/UI-07-inline-style-extraction.md`. |
| X-12 | Settings and shared frame prototype parity | UI | Copilot (Lead; OpenCode2 claim superseded) | Blocked | | | UI-06, UI-07a, UI-07b | Owner reassigned the complete prototype UI to Copilot. UI-06 is on main; blocked until both extraction tasks merge. Keep existing behavior, use real state, and add Windows DOM/style/screenshot parity within 800 changed lines. |
| X-13 | Workspace screen prototype parity | UI | Unassigned | Backlog | | | X-12 | One PR for the existing Workspace/Home route after X-12; reuse the shared frame and compare against the selected prototype |
| X-14 | Curriculum screen prototype parity | UI | Unassigned | Backlog | | | X-12 | One PR for the existing Curriculum route after X-12; reuse the shared frame and compare against the selected prototype |
| X-15 | Tools/Scorer screen prototype parity | UI | Unassigned | Backlog | | | X-12 | One PR for the existing Tools/Scorer route after X-12; preserve scorer behavior and compare against the selected prototype |
| X-05 | Document run, test, build, and package steps | Docs | GitHub Copilot (Lead) | Done | Master01X/x05-run-test-build-guide | #171 | none | Merged as `71030d7`; PR quality and post-merge main CI run `43810419729` passed. Brief: `tasks/X-05-run-test-build-guide.md` |
| X-06 | Inventory planned tool-screen states | Docs | Unassigned | Ready | | | none | Brief: `tasks/X-06-tool-screen-inventory.md`; compare the build plan with current routes and record real, locked, or missing states without adding scope |
| X-07 | Audit keyboard and mouse accessibility | UI/QA | Unassigned | Ready | | | none | Brief: `tasks/X-07-accessibility-audit.md`; inspect merged M0 surfaces and report evidence/follow-ups without overlapping active UI implementation |
| X-08 | Verify first-run, Settings, and keyless flows | UI/QA | Unassigned | Ready | | | none | Brief: `tasks/X-08-keyless-flow-verification.md`; use existing fake-only paths and report reproducible results; no real keys or network |
| X-10 | Verify progress and curriculum persistence | Service/QA | Unassigned | Ready | | | none | Brief: `tasks/X-10-progress-persistence-verification.md`; record existing progress/XP/level/Curriculum persistence across restarts without adding product scope |

## Milestone M1: Lesson Engine (Week 1 sample)
| ID | Title | Lane | Owner | State | Depends |
|---|---|---|---|---|---|
| M1-00 | Lesson/rubric/submission contracts | Shared | GitHub Copilot (Lead) | Done | M0 gate |
| M1-00b | Source-backed lesson catalog contracts | Shared | GitHub Copilot (Lead) | In Review (#181) | M1-00 |
| M1-01 | Content pipeline + Week 1 loader | Service | GitHub Copilot (Lead, direct implementation) | In Review (#182; main-integrated) | M1-00, M1-00b |
| M1-03a | Persist lesson state and immutable checkpoints | Shared + Service | GitHub Copilot (Lead, direct implementation) | In Review (#186; CI pending) | M0-04, M1-01 |
| M1-02 | Markdown renderer + sanitizer | UI | GitHub Copilot (Lead, direct implementation) | In Review (#183) | M0-GATE, M0-03 |
| M1-03 | Lesson player UI (split into M1-03b/c/d) | UI | GitHub Copilot (direct implementation) | In Progress | M0-GATE, M1-00, M1-01, M1-02, M1-03a |
| M1-03b | Renderer lesson state and hash routing | UI | GitHub Copilot (direct implementation) | In Review (#187) | M1-01, M1-03a |
| M1-03c | Lesson, Practice, Quiz, and Notes player | UI | GitHub Copilot (direct implementation) | In Review (#188) | M1-03b, M1-02 |
| M1-03d | Brief, App integration, and responsive styling | UI | GitHub Copilot (direct implementation) | In Progress | M1-03c |
| M1-04a | Tutor service | Service | OpenCode | Backlog | M0-06 |
| M1-04b | Tutor panel UI | UI | Copilot (Cline claim superseded; post-gate) | Blocked | M0-GATE, M1-04a |
| M1-05a | Submit + score service | Service | GitHub Copilot (Lead, post-gate) | Blocked | M1-00, M0-06 |
| M1-05b | Score UI | UI | GitHub Copilot (Lead, post-gate) | Blocked | M1-05a |
| M1-06 | Checkpoints, undo/redo, /diff | Service + UI | split | Backlog | M0-04 |
| M1-07 | Command palette + shortcuts | UI | Copilot (Cline claim superseded; post-gate) | Blocked | M0-GATE, M1-03 |
| M1-08 | XP, streaks, levels, unlock gates | Service + UI | split | Backlog | M1-05a |
| M1-09 | Week 1 end-to-end test + a11y pass | UI | Copilot (Cline claim superseded; post-gate) | Blocked | M0-GATE, all M1 |
| M1-GATE | Gate + tag `m1-lesson-engine` | Lead | Lead + Owner | Backlog | all M1 |

M1-05a and M1-05b claims were stale at 2026-11-15 07:26 +08: their latest commits were 2026-11-13 16:05 +08 (`98bb44f`) and 2026-11-13 22:05 +08 (`def4f62`), with no matching open PRs. Their dirty worktrees are preserved and not overwritten. Both tasks are reassigned to the Lead for post-gate integration; their branches must be safely rebased before any PR, and no M1 work may be integrated or merged before the M0 gate passes.

## Later milestones
M2 to M8 are decomposed by the Lead at each milestone start (see `BUILD_PLAN.md` §5).

## Content track
| ID | Title | State |
|---|---|---|
| C1-* | Week 1 (7 days): **done**, import in M1-01 | Done |
| C2-* to C12-* | Weeks 2 to 12, one task per day, Week 1 format | Backlog |

## Ready content reviews
| ID | Title | Lane | Owner | State | Branch | PR | Depends | Notes |
|---|---|---|---|---|---|---|---|---|
| C10-01 | Week 10 Day 1 why projects tangle | Content | Lead | Changes Requested | c10-01-week10-tangle-signals-manual | #55 | none | Content review passed; requested rebase onto current main before merge |
| C10-02 | Week 10 Day 2 project map and rules | Content | Lead | Changes Requested | c10-02-week10-prevention-manual | #56 | none | Content review passed; requested rebase onto current main before merge |
| C10-03 | Week 10 Day 3 small, testable changes | Content | Lead | Changes Requested | c10-03-week10-small-changes-manual | #57 | none | Content review passed; requested rebase onto current main before merge |
| C10-04 | Week 10 Day 4 untangling playbook | Content | Lead | Changes Requested | c10-04-week10-untangling-playbook-manual | #58 | none | Content review passed; requested rebase onto current main before merge |
| C10-05 | Week 10 Day 5 root-cause diagnosis | Content | Lead | Changes Requested | c10-05-week10-root-cause-manual | #59 | none | Content review passed; requested rebase onto current main before merge |
| C10-06 | Week 10 Day 6 project rescue mission | Content | Lead | Changes Requested | c10-06-week10-rescue-mission-manual | #60 | none | Add a fictional Git history for the rescue decision and rebase onto current main |
| C10-07 | Week 10 Day 7 anti-tangle milestone | Content | Lead | Changes Requested | c10-07-week10-antitangle-milestone-manual | #61 | none | Require the checklist in the project rules file and rebase onto current main |
| C11-01 | Week 11 Day 1 environments | Content | Lead | Changes Requested | c11-01-week11-environments-manual | #62 | none | Content review passed; requested rebase onto current main before merge |
| C11-02 | Week 11 Day 2 choosing hosting | Content | Lead | Changes Requested | c11-02-week11-hosting-choice-manual | #63 | none | Content review passed; requested rebase onto current main before merge |
| C11-03 | Week 11 Day 3 Git deployment and CI | Content | Lead | Changes Requested | c11-03-week11-git-deploy-manual | #64 | none | Content aligns with plan; requested rebase because branch is 58 commits behind/diverged; validator unavailable |
| C11-04 | Week 11 Day 4 production secrets | Content | Lead | Changes Requested | c11-04-week11-production-secrets-manual | #65 | none | Content aligns with plan; requested rebase because branch is 58 commits behind/diverged; validator unavailable |
| C11-05 | Week 11 Day 5 domains and production data | Content | Lead | Changes Requested | c11-05-week11-domain-data-manual | #66 | none | Content aligns with plan; requested rebase because branch is 58 commits behind/diverged; validator unavailable |
| C11-06 | Week 11 Day 6 pre-launch monitoring and rollback | Content | Lead | Changes Requested | c11-06-week11-launch-readiness | #67 | none | Content aligns with plan; requested rebase because branch is 58 commits behind/diverged; validator unavailable |
| C11-07 | Week 11 Day 7 launch and maintenance | Content | Lead | Changes Requested | c11-07-week11-shipping-milestone | #68 | none | Content aligns with plan; requested rebase because branch is 58 commits behind/diverged; validator unavailable |
| C12-01 | Week 12 Day 1 agentic workflows | Content | Lead | Changes Requested | c12-01-agentic-workflows | #69 | none | Content aligns with plan; requested rebase because branch is 58 commits behind/diverged; validator unavailable |
| C12-02 | Week 12 Day 2 tools and integrations | Content | Lead | Changes Requested | c12-02-tools-integrations | #70 | none | Content aligns with plan; requested rebase because branch is 58 commits behind/diverged; validator unavailable |
| C12-03 | Week 12 Day 3 parallel work | Content | Lead | Changes Requested | c12-03-parallel-work | #71 | none | Content aligns with plan; requested rebase because branch is 58 commits behind/diverged; validator unavailable |
| C12-04 | Week 12 Day 4 performance and quality | Content | Lead | Changes Requested | c12-04-performance-quality | #72 | none | Content aligns with plan; requested rebase because branch is 58 commits behind/diverged; validator unavailable |
| C12-05 | Week 12 Day 5 collaboration and planning | Content | Lead | Changes Requested | c12-05-collaboration-planning | #73 | none | Content aligns with plan; requested rebase because branch is 58 commits behind/diverged; validator unavailable |
| C12-06 | Week 12 Day 6 expert boundaries and portfolio | Content | Lead | Changes Requested | c12-06-expert-and-portfolio | #74 | none | Content aligns with plan; requested rebase because branch is 58 commits behind/diverged; validator unavailable |
| C12-07 | Week 12 Day 7 capstone | Content | Lead | Changes Requested | c12-07-capstone | #75 | none | Content aligns with plan; requested rebase because branch is 58 commits behind/diverged; validator unavailable |

## Follow-ups parked by reviewers
| Found in | Idea | Proposed task |
|---|---|---|
| | | |
