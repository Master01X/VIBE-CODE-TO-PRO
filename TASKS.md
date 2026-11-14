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
| M0-01 | Monorepo scaffold + CI | Shared (Lead-owned root config) | GitHub Copilot | Done | feat/M0-01-scaffold | #77 | ADR-001 | Merged; Owner authorized proceeding without branch protection; repository visibility unchanged |
| M0-02 | Electron shell, hardened | Service | OpenCode | Done | feat/M0-02-shell-rebased | #90 | M0-00, M0-01 | Replacement for #79; merged after M0-00b |
| M0-03 | App frame (React, tokens) | UI | Cline | Done | feat/M0-03-frame-final | #94 | M0-01, M0-02 | M0-03 stack #91–#94; Settings UI excluded and retained for M0-07a after M0-05 |
| M0-04 | SQLite + migrations | Service | OpenCode | Done | feat/M0-04-electron-integration | #95–#97 | M0-00, M0-02 | Merged: migration foundation, typed repositories, and Electron lifecycle wiring |
| M0-05 | Key vault + redact + scanner | Service | OpenCode | Done | feat/M0-05-key-ipc | #98–#99 | M0-02, M0-04 | Merged vault/redaction and authorized key IPC replacement stack |
| M0-06 | AI service layer | Service | OpenCode | Done | Master01X/m0-06-ai-ipc | #100–#106, #108–#109 | M0-00, M0-05 | Merged provider, usage, Tutor, Scorer, IPC, conservative cap estimate, and handoff; security re-review found no vulnerabilities |
| M0-07 | Settings page | UI | Cline | Backlog | Master01X/M0-07-settings (parked) | #85, #88 (feature branch only) | M0-03, M0-05 | Settings work is not merged to `main`; key entry/test UI is a gate blocker |
| M0-08a | Keyless mode + errors (UI) | UI | Cline | Backlog | Master01X/M0-07-settings (parked) | #86 (feature branch only) | M0-06, M0-07 | Not merged to `main`; Tutor panel remains a placeholder |
| M0-08b | Pending-score queue (service) | Service | GitHub Copilot | Done | Master01X/m0-08b-queue | #107 | M0-06 | Separate replacement for #87; bounded in-memory retries; queue intentionally lost on restart |
| M0-GATE | Milestone gate + tag `m0-foundations` | Lead | Lead + Owner | Blocked | | #110 | all M0 | Checklist prepared, not run: `docs/gates/m0-foundations.md`; blocked by missing Settings/Tutor/Scorer UI and backup/export/log paths; Owner demo and approval remain required |

## Milestone M1: Lesson Engine (Week 1 sample)
| ID | Title | Lane | Owner | State | Depends |
|---|---|---|---|---|---|
| M1-00 | Lesson/rubric/submission contracts | Shared | Lead | Backlog | M0 gate |
| M1-01 | Content pipeline + Week 1 importer | Service | OpenCode | Backlog | M1-00 |
| M1-02 | Markdown renderer + sanitizer | UI | Cline | Backlog | M0-03 |
| M1-03 | Lesson player UI (steps, tabs, Brief) | UI | Cline | Backlog | M1-00, M1-02 |
| M1-04a | Tutor service | Service | OpenCode | Backlog | M0-06 |
| M1-04b | Tutor panel UI | UI | Cline | Backlog | M1-04a |
| M1-05a | Submit + score service | Service | OpenCode | Backlog | M1-00, M0-06 |
| M1-05b | Score UI | UI | Cline | Backlog | M1-05a |
| M1-06 | Checkpoints, undo/redo, /diff | Service + UI | split | Backlog | M0-04 |
| M1-07 | Command palette + shortcuts | UI | Cline | Backlog | M1-03 |
| M1-08 | XP, streaks, levels, unlock gates | Service + UI | split | Backlog | M1-05a |
| M1-09 | Week 1 end-to-end test + a11y pass | UI | Cline | Backlog | all M1 |
| M1-GATE | Gate + tag `m1-lesson-engine` | Lead | Lead + Owner | Backlog | all M1 |

## Later milestones
M2 to M8 are decomposed by the Lead at each milestone start (see `BUILD_PLAN.md` §5).

## Content track
| ID | Title | State |
|---|---|---|
| C1-* | Week 1 (7 days): **done**, import in M1-01 | Done |
| C2-* to C12-* | Weeks 2 to 12, one task per day, Week 1 format | Backlog |

## Follow-ups parked by reviewers
| Found in | Idea | Proposed task |
|---|---|---|
| | | |
