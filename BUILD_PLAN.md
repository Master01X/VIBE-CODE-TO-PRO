# BUILD_PLAN.md: Learn to Vibe Code (Windows Desktop App)

**Lead:** GitHub Copilot · **Workers:** Cline (UI lane), OpenCode (Service lane) · **Workspace:** Orca, one worktree per task
**Read with:** `AGENTS.md` (rules), `TASK_MANAGEMENT.md` (workflow), `TASKS.md` (board)

---

## 1. What we are building

A **local-first Windows desktop app** where every lesson is something the learner *does*. One screen, three panes: **Brief** (left), **Workspace** (center, the active tool), **Tutor** (right). A live **Tutor AI** coaches while they work. When they submit, a separate **Scorer AI** grades the work against a visible rubric and returns strict JSON.

**Design rules (from the course plan):** do, don't just read · always in action · live, not canned · honest scoring (Scorer independent from Tutor) · everything saved (Spec Pack) · mirror the real job.

**The lesson loop (every lesson):** Brief (3 to 5 min) → Work (15 to 40 min) → Coach (live) → Submit (one keystroke) → Score (10 to 30 s). Pass mark is **70** to unlock the next lesson; resubmits unlimited, best score counts; hints reduce bonus XP only.

**Two AIs, two keys.** Each learner pastes their own NVIDIA API keys (Tutor and Scorer) in Settings. Keys are encrypted on the PC, used only from the app's local background process, and sent only to NVIDIA.

**Out of scope for v1:** accounts or sign-in, a server of ours, cloud sync, macOS/Linux, certificates, telemetry (opt-in only, and not built in v1).

---

## 2. Reference assets already built

| Asset | Where | Use it for |
|---|---|---|
| Course plan (full spec) | `Learn_to_Vibe_Code_From_Beginner_to_Pro_Full-Stack_Builder.md` | Source of truth for tools, rubrics, security rules. Part II is the app spec |
| Week 1 lesson content | `week-1/day-1.md … day-7.md` | The **sample lesson set** and the content format every later week must follow |
| Lesson UI prototype | `lesson-interface.html` (published artifact) | The visual and behavioral reference for the lesson player. **It is a prototype in plain HTML/JS. Re-implement in React; do not ship it.** |
| UI board | `Learn_to_Vibe_Code_App_UI.html` | Screens for Home, Curriculum, Settings, Scorer result, Command palette, Phase tools |

Copy these into `reference/` in the repo (read-only; never edited by workers).

**Design tokens (from the prototype; keep exactly).** Dark: `--bg #0F1115 · --p1 #161A20 · --p2 #1E242C · --ln #2A313C · --tx #E7EAEE · --mu #9AA4B2 · --ac #F2B544 · --tu #7DB7FF · --ok #5FD38D · --er #FF8A8A`. A light set exists in the prototype. Fonts: Inter (UI), JetBrains Mono (code). Layout: title bar, 56px rail, 304px Brief, flexible Workspace, 344px Tutor, status bar. Light and dark follow the system theme.

**Week 1 content format (all later weeks must match).** One Markdown file per day: title; study time; "What you'll learn today"; numbered `##` lesson sections (each becomes one **step**); Practice/Exercise; Quiz with `<details>` answers; Key terms. The prototype's `build.py` shows how these split into Lesson steps, Practice, Quiz and Notes tabs.

---

## 3. Proposed architecture and repo layout

> **Proposed.** The Owner confirms in ADR-001 before M0 starts.

- **Shell:** Electron (secure defaults) · **UI:** React + TypeScript · **Local service:** runs in the Electron main process
- **Storage:** local SQLite in the app-data folder · **Keys:** Electron `safeStorage` (DPAPI on Windows)
- **Validation:** zod schemas shared between UI and service · **Tests:** Vitest (unit), Playwright (end-to-end)
- **Package manager:** pnpm workspaces · **CI:** GitHub Actions on `windows-latest`

```
vibe-code-app/
  AGENTS.md  BUILD_PLAN.md  TASK_MANAGEMENT.md  TASKS.md
  tasks/                    # one brief per task (Lead writes)
  docs/adr/  docs/handoff/  docs/status.md
  reference/                # prototype, UI board, course plan (read-only)
  packages/
    shared/                 # types, zod schemas, IPC contract, Score JSON schema   [Lead-owned]
    content/                # lessons (md), rubrics (json), tool configs; schema     [Content]
    db/                     # SQLite access, migrations                              [Service]
    ai/                     # NVIDIA adapter, Tutor, Scorer, usage meter             [Service]
    ui/                     # design tokens, shared components                       [UI]
  apps/desktop/
    main/                   # Electron main: IPC handlers, key vault, services       [Service]
    renderer/               # React app: lesson player, tools, settings              [UI]
  tests/e2e/
```

**Core data model** (SQLite): `users, courses, phases, lessons, tool_sessions, checkpoints, submissions, scores, ai_messages, spec_packs, achievements`.

---

## 4. Decisions to lock (ADRs)

The Lead drafts each ADR with options and a recommendation. **The Owner decides.** M0 does not start until ADR-001 to ADR-004 are signed. Recommendations below are starting points, not decisions.

| ADR | Decision | Lead's starting recommendation | Owner decision |
|---|---|---|---|
| 001 | App shell: Electron or Tauri | Electron: built-in `safeStorage` (DPAPI), mature terminal and auto-update tooling; bigger install size is acceptable | ☐ |
| 002 | Default NVIDIA models for Tutor and Scorer; models learners may pick | Choose **after** checking NVIDIA's current model catalog and docs. Scorer: low temperature, JSON-reliable model. Do not hard-code IDs from memory | ☐ |
| 003 | Terminal on Windows | PowerShell by default; Git Bash equivalents taught where useful; WSL not required | ☐ |
| 004 | Sandbox: real vs simulated execution | Real execution confined to the workspace folder for terminal/Git lessons; guided simulation for risky ones | ☐ |
| 005 | Git bundled or guided install | Guided install in first-run setup for v1 | ☐ |
| 006 | Content and rubric updates | Versioned **content packs** (md/json in `packages/content`), separate from app updates | ☐ |
| 007 | macOS and Linux later? | Keep code cross-platform; ship Windows only in v1 | ☐ |
| 008 | Optional cloud backup later? | Not in v1; export/import only | ☐ |

---

## 5. Step-by-step build

### Step 0: Owner prep (before any agent writes code)
1. Create the GitHub repo (private). Enable branch protection on `main`: PR required, status checks required, no force-push.
2. Install Orca and the three agent CLIs. Add the repo as a project in Orca.
3. Obtain two NVIDIA API keys for **your own** testing. Keep them in your password manager. **Never give them to an agent.** The app tests use fake keys; you test real keys by hand at gates.
4. Copy this kit into the repo root; copy the reference assets into `reference/`.

### Step 1: Agent setup (Lead + Owner, about 1 hour)
1. Make `AGENTS.md` the single source of truth. Add one-line pointer files so every tool reads it:
   - `.github/copilot-instructions.md` → "Read and follow `/AGENTS.md` before any action."
   - `.clinerules` → same line.
   - OpenCode reads `AGENTS.md` directly; confirm it loads it on first run.
2. In Orca, open three terminals: Lead (Copilot), Worker UI (Cline), Worker Service (OpenCode). Confirm each can see the repo and read `AGENTS.md` (ask it to summarize the rules back).
3. Run the **Lead kickoff prompt** (`TASK_MANAGEMENT.md` §10). Lead returns: ADR drafts, the `M0-00` brief, and a list of plan ambiguities.
4. Owner answers ADR-001 to 004 and any ambiguities. Lead updates `TASKS.md`.

### Step 2: Run each milestone the same way
For each milestone **M0 to M8**: Lead does milestone planning (`TASK_MANAGEMENT.md` §4.1) → contract task `M<n>-00` merges first → workers take tasks in parallel by lane → Lead reviews and merges → gate (§8) → tag.

### Milestone M0: Foundations
**Goal:** a learner can add two keys in Settings, and a test Tutor chat and a test Scorer call both work.

| ID | Task | Lane | Depends | Acceptance (summary) |
|---|---|---|---|---|
| M0-00 | **Shared contracts:** zod schemas for IPC channels, Score JSON (overall, per-dimension, 2 done well, 3 to fix, 1 next action, verdict), Tutor message, lesson/rubric/tool-config, usage meter | Shared | ADR-001 | Types compile; schema tests pass; documented in `docs/contracts.md` |
| M0-01 | Monorepo scaffold: pnpm workspaces, strict TS, ESLint, Prettier, Vitest, GitHub Actions on `windows-latest`, `.gitattributes`, pre-commit secret scan | Service | ADR-001 | `pnpm lint/typecheck/test/build` run green in CI on Windows |
| M0-02 | Electron shell with hardened defaults, typed preload bridge, strict CSP, single-instance lock | Service | M0-01, M0-00 | App launches; renderer has no Node access (test proves it) |
| M0-03 | App frame in React from the prototype: title bar, rail, Brief/Workspace/Tutor panes, status bar, tokens, light/dark | UI | M0-01 | Matches prototype tokens and layout; panes toggle by Ctrl B / Ctrl J; narrow-window overlay works |
| M0-04 | SQLite layer, append-only migrations, tables from the data model, repository functions | Service | M0-00, M0-02 | Migrations run on fresh and existing DBs; CRUD tested |
| M0-05 | **Key vault** (`safeStorage`), masked display (last 4), test-connection hook, `redact()` helper, secrets scanner util | Service | M0-02, M0-04 | Key never reaches renderer, logs, or exports (tests prove it) |
| M0-06 | **AI service layer** (main process): NVIDIA adapter, Tutor streaming, Scorer one-shot JSON with schema validation and one repair retry, retry with backoff, usage meter and daily caps | Service | M0-00, M0-05 | Against a mock server: stream works, invalid JSON is rejected, caps enforced; real-key check done by Owner at the gate |
| M0-07 | Settings page: two key fields with Test buttons, model pickers, usage and caps, workspace folder, data export/import (no keys), reset | UI | M0-03, M0-05 | All states shown: no key, testing, valid, invalid, rate-limited, offline |
| M0-08 | Keyless mode and graceful failures: static hints, "pending score" queue, friendly error messages | UI + Service (split into two tasks) | M0-06, M0-07 | App fully usable without keys; non-AI features unaffected |

**Gate M0:** Owner adds two real keys by hand → test Tutor chat streams → test Scorer returns valid JSON → keys absent from logs and from an exported backup.

### Milestone M1: Lesson Engine (Week 1 is the live sample)
**Goal:** Week 1, Day 1 runs end to end: brief → steps → practice → submit → score → Day 2 unlocks, with shortcuts and mouse.

| ID | Task | Lane | Depends | Acceptance (summary) |
|---|---|---|---|---|
| M1-00 | Contracts: lesson content schema (steps, tabs, quiz, rubric), submission and evidence packet, progress and XP events | Shared | M0 gate | Schemas merged; Week 1 validates against them |
| M1-01 | **Content pipeline:** loader + validator for `packages/content`; **import script** converting `week-1/*.md` into content JSON (port the prototype's `build.py` logic); quiz parsing fails loudly on count mismatch | Service | M1-00 | All 8 Week 1 days load; invalid content gives a clear error |
| M1-02 | Markdown renderer using a maintained library plus sanitizer (replace the prototype's hand-written parser) | UI | M0-03 | Tables, code, quotes, details render; script injection test passes |
| M1-03 | **Lesson player UI:** Brief pane (learn bullets, key idea, done-when checklist, visible rubric, micro-challenge); tabs Lesson (step-by-step with one progress bar, Back/Next) / Practice / Quiz / Notes; hash routing `#day-n`; saved position | UI | M1-00, M1-02 | Matches prototype behavior; progress survives restart |
| M1-04a | Tutor service: modes, system prompt, scope guard (stays inside lesson, never writes the deliverable, never reveals rubric), slash commands logic | Service | M0-06 | Prompt-injection and "give me the answer" tests pass |
| M1-04b | Tutor panel UI: streaming chat, mode chips, slash commands, hint count | UI | M1-04a | `/hint /ask /review /example /diff /reset /submit` work; stream is cancelable |
| M1-05a | Submit and score service: build evidence packet (final work, rubric, hint count, time), Scorer call, schema check, pending-score queue, pass at 70, best-score rule | Service | M1-00, M0-06 | Scorer never receives Tutor text (test proves it); offline submit queues |
| M1-05b | Score UI: ring, per-dimension bars, 2 done well, 3 to fix, 1 next action, revise and resubmit, "pending score" state | UI | M1-05a | Matches the "Scorer result and pending score" board |
| M1-06 | Checkpoints, undo/redo, `/diff`, autosave | Service + UI (split) | M0-04 | Restore any checkpoint; diff is correct |
| M1-07 | Command palette (Ctrl K), global shortcuts, focus mode, shortcut help (Ctrl /) | UI | M1-03 | Full shortcut table from plan §24 works; no conflicts |
| M1-08 | Progression: XP, streaks, levels, unlock gates, Spec Pack skeleton | Service + UI (split) | M1-05a | Day 2 locked until Day 1 ≥ 70 |
| M1-09 | **Week 1 end-to-end test** (Playwright): all 8 days playable; accessibility pass on the player | UI | all M1 | Test green on Windows CI |

**Gate M1:** Owner plays Week 1 Day 1 start to finish with real keys; a keyboard-only run also passes.

### Milestone M2: Week 4 Pilot
All eight Phase 3 tools (Idea→Spec pipeline, PRD Builder, User Stories and Flow Mapper, MVP Cutter, Data Modeler, Stack Primer/Chooser/Architecture One-Pager, Wireframe Board, Interview the AI) plus the **Spec Pack compiler**. One tool = one UI task + one service task (rubric, tool checks). The Lead reads plan §26 to §28 and writes briefs one tool at a time. **Gate:** a learner finishes Week 4 without leaving the app. *Why first: it exercises editors, canvases, both AIs, scoring, and the Spec Pack.*

### Milestones M3 to M8
| Milestone | Scope (from plan §29) | Gate |
|---|---|---|
| **M3** Prompting and Workflow | Phase 4 and 5 tools, Prompt Gauntlet side-by-side runner (Tutor as "Builder-under-test") | Learners compare prompt quality live |
| **M4** Dev Literacy | Terminal Sandbox, Git Playground, Debug Lab, Code Reader, HTTP Explorer, Data and API Lab | Safe in-app terminal and Git work; sandbox cannot leave the workspace |
| **M5** Full-Stack and Security | Phase 6 and 7 tools, Red Team Arena | Attack/defend missions run safely |
| **M6** Large Projects and Shipping | Phase 8 and 9 tools, Tangle Rescue Lab, Rollback Drill | Rescue mission and deploy drill complete |
| **M7** Capstone and Portfolio | Capstone Workspace, Baseline Compare, Portfolio Generator | Full portfolio exports |
| **M8** Polish and Launch | Scorer calibration, accessibility audit, signed installer, auto-update, cost estimates, onboarding | Public beta |

### Parallel track: Content (C-tasks)
Weeks 2 to 12 are written in the **Week 1 format**. Each day is one task (`C<week>-<nn>`): the Lead provides the course-plan section as input and the Week 1 files as the style guide; a worker drafts; the Lead reviews for accuracy and consistency; the Owner skims before merge. Content tasks fill idle worker time but **never** displace a Ready feature task.

---

## 6. Quality gates

| Gate | Command / check | Required for |
|---|---|---|
| Lint | `pnpm lint` | every PR |
| Types | `pnpm typecheck` | every PR |
| Unit tests | `pnpm test` | every PR |
| Build | `pnpm build` | every PR |
| End-to-end | `pnpm e2e` | UI flow PRs and every gate |
| Secret scan | pre-commit and CI | every PR |
| Accessibility | keyboard path, focus visible, labels, contrast | UI PRs |
| Security review | second reviewer + Owner glance | keys, IPC, sandbox, AI prompts, Scorer |

(`pnpm` scripts are created in M0-01. Until then, the Lead states the interim checks in each brief.)

---

## 7. Risks and mitigations

| Risk | Mitigation |
|---|---|
| Two workers edit the same files | Lanes, Lead-owned shared files, contract-first, WIP limits |
| Hallucinated packages or APIs | Dependency approval rule; "cite the doc" rule; no model IDs from memory |
| Key leak | Main-process-only calls, `safeStorage`, `redact()`, secret scan, tests that grep logs and exports |
| Scorer can be gamed | Treat learner text as data; anti-gaming checks; calibration set of poor/average/excellent examples |
| Scorer drift | Fixed rubric, low temperature, calibration run each release |
| Cost surprises for learners | Usage meter, daily caps, short contexts, cached hints |
| Prototype copied into production | `reference/` is read-only; M1 tasks require React re-implementation and a real Markdown library |
| Plan drift | Only the Owner changes `BUILD_PLAN.md`; the Lead proposes edits through a PR |
| Agent context bloat | Fresh session per task; handoff notes; small briefs |

---

## 8. Milestone gate checklist (the Lead copies this into `docs/gates/m<n>.md`)

- [ ] All tasks for the milestone are `Done` on the board
- [ ] `main` is green on Windows CI (lint, typecheck, test, build, e2e)
- [ ] The milestone's gate statement (above) is demonstrated, with a short demo script
- [ ] No open security findings; keys absent from logs and exports (spot-checked)
- [ ] Docs and ADRs are current; `docs/status.md` updated
- [ ] Owner approval recorded (name, date)
- [ ] Tag created: `m<n>-<slug>`
- [ ] Retro: 3 bullets (keep, drop, change)
