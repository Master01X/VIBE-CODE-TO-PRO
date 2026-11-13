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
| M0-01 | Monorepo scaffold + CI | Shared (Lead-owned root config) | GitHub Copilot | Done | feat/M0-01-scaffold | #77 | ADR-001 | Merged; Owner authorized proceeding without branch protection; repository visibility unchanged |
| M0-02 | Electron shell, hardened | Service | OpenCode | In Review | feat/M0-02-shell | #79 | M0-00, M0-01 | First production runtime; do not load or ship static prototypes |
| M0-03 | App frame (React, tokens) | UI | Cline | In Review | feat/M0-03-app-frame | #80 | M0-01 | Stacked on M0-02; CI green |
| M0-04 | SQLite + migrations | Service | OpenCode (Lead-assigned service worker) | In Review | feat/M0-04-db | #81 | M0-00, M0-02 | Stacked on M0-02; local gates and Windows CI run 43346985234 pass |
| M0-05 | Key vault + redact + scanner | Service | OpenCode | In Review | feat/M0-05-key-vault | #83 | M0-02, M0-04 | Stacked on M0-04; security review passed with no findings |
| M0-06 | AI service layer | Service | OpenCode (Cline closeout) | In Review | feat/M0-06-ai-service | #84 | M0-00, M0-05 | Stacked on M0-05; one Medium token-cap finding accepted by Owner; Windows CI quality passed |
| M0-07 | Settings page | UI | Cline | Backlog | feat/M0-07-settings | | M0-03, M0-05 | |
| M0-08a | Keyless mode + errors (UI) | UI | Cline | Backlog | feat/M0-08a-keyless-ui | | M0-06, M0-07 | |
| M0-08b | Pending-score queue (service) | Service | GitHub Copilot (Lead lane swap) | In Review | feat/M0-08b-pending-queue | #87 | M0-06 | In-memory automatic retry selected by Owner; lost on app restart; local full gate passed, Windows CI pending |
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
