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
| M0-02 | Electron shell, hardened | Service | OpenCode | In Review | feat/M0-02-shell-rebased | #90 | M0-00, M0-01 | Replacement for #79, rebased after M0-00b; first production runtime; no prototypes shipped |
| M0-03 | App frame (React, tokens) | UI | Cline | Done | feat/M0-03-frame-final | #94 | M0-01, M0-02 | M0-03 stack #91–#94; Settings UI excluded and retained for M0-07a after M0-05 |
| M0-04 | SQLite + migrations | Service | OpenCode | In Review | feat/M0-04-electron-integration | #97 | M0-00, M0-02 | Stack: #95 migration foundation, #96 typed repositories, #97 main-process lifecycle integration |
| M0-05 | Key vault + redact + scanner | Service | OpenCode | In Review | feat/M0-05-key-ipc | #99 | M0-02, M0-04 | Stack: #98 vault/redaction, #99 IPC handlers; independent security review required |
| M0-06 | AI service layer | Service | OpenCode | In Progress | Master01X/m0-06-ai-ipc | #100–#105 | M0-00, M0-05 | Replacement stack: #100 transport, #101 usage state, #102 keys:test accounting, #103 Tutor, #104 Scorer, #105 IPC/wiring; M0-08b separate; security review pending |
| M0-07 | Settings page | UI | Cline | Backlog | feat/M0-07-settings | | M0-03, M0-05 | |
| M0-08a | Keyless mode + errors (UI) | UI | Cline | Backlog | feat/M0-08a-keyless-ui | | M0-06, M0-07 | |
| M0-08b | Pending-score queue (service) | Service | GitHub Copilot | In Progress | Master01X/m0-08b-queue | #107 | M0-06 | Replacement for #87; bounded in-memory retries; queue intentionally lost on restart |
| M0-GATE | Milestone gate + tag `m0-foundations` | Lead | Lead + Owner | Backlog | | | all M0 | |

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
