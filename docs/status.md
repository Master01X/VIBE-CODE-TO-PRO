# Status

**Updated:** 2026-11-17
**Repository:** `Master01X/VIBE-CODE-TO-PRO` (private), branch `main`
**App:** Windows desktop, Electron 45 + React 19 + TypeScript, local SQLite, NVIDIA API for Tutor and Scorer
**Build:** runs — `pnpm build` produces the Electron main, preload and renderer bundles; `pnpm dev` launches the app

Legend: **Done** = implemented and exercised by unit tests or a real code path. **Partial** = works but a piece of the feature is missing. **To do** = not built.

---

## Quality gates

| Gate                   | Command                                 | Status                                                        |
| ---------------------- | --------------------------------------- | ------------------------------------------------------------- |
| Lint + formatting      | `pnpm lint`                             | Done — clean                                                  |
| Types                  | `pnpm typecheck`                        | Done — clean                                                  |
| Unit/integration tests | `pnpm test`                             | Done — 362 tests in 48 files pass                             |
| Build                  | `pnpm build`                            | Done — all bundles emit                                       |
| Secret scan            | `pnpm secret:scan`, pre-commit hook, CI | Done                                                          |
| Windows CI             | `.github/workflows/ci.yml`              | Done — lint, typecheck, test, build, scan on `windows-latest` |
| End-to-end tests       | —                                       | To do — no Playwright/e2e suite exists                        |
| Accessibility audit    | —                                       | To do — only per-component checks                             |
| Installer build        | —                                       | To do — no packaging tool configured                          |

---

## Done

### App shell and security

| Feature                                   | Status | Evidence                                                                                      |
| ----------------------------------------- | ------ | --------------------------------------------------------------------------------------------- |
| Electron shell with hardened window       | Done   | `contextIsolation`, `sandbox`, no `nodeIntegration`, `webviewTag: false` (`main/security.ts`) |
| Strict CSP                                | Done   | `default-src 'none'` with self-only script/style/img/font/connect (`renderer/index.html`)     |
| Single-instance lock and focus restore    | Done   | `acquireSingleInstance` (`main/security.ts`)                                                  |
| Typed preload bridge, no Node in renderer | Done   | `preload/index.cts`, isolation tests                                                          |
| IPC contract validation (zod, versioned)  | Done   | 21 channels, request/response validation (`packages/shared/src/ipc.ts`)                       |
| Trusted-sender check on every handler     | Done   | `isTrustedRendererUrl` guard in `main/index.ts`                                               |
| Navigation and window-open denial         | Done   | `denyUntrustedNavigation`                                                                     |
| Redaction helper for logs and errors      | Done   | `main/redact.ts`, tests                                                                       |

### Data and storage

| Feature                                     | Status | Evidence                                                                                                                                                     |
| ------------------------------------------- | ------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| SQLite database with append-only migrations | Done   | 14 tables, migrations 001–002, migration tests                                                                                                               |
| Repositories for every table                | Done   | users, courses, phases, lessons, tool sessions, checkpoints, submissions, scores, AI messages, Spec Packs, achievements, lesson player state and checkpoints |
| Local user/course bootstrap                 | Done   | `spec-pack-ipc.ts`, `lesson-state-ipc.ts`                                                                                                                    |
| Key-free backup export/import               | Done   | `backup-ipc.ts`, `packages/db/src/backup.ts`, tests                                                                                                          |
| Lesson state and checkpoint persistence     | Done   | `lesson-state-ipc.ts`, debounced autosave tests                                                                                                              |

### AI services

| Feature                                                | Status | Evidence                                                  |
| ------------------------------------------------------ | ------ | --------------------------------------------------------- |
| NVIDIA adapter (fixed host, no SSRF path)              | Done   | `main/nvidia.ts`, `nvidia.test.ts`                        |
| Tutor streaming and cancellation                       | Done   | `ai-tutor-service.ts`, `ai-ipc.ts`, stream tests          |
| Tutor scope guard and prompt-injection resistance      | Done   | System prompt rules; injection tests                      |
| Scorer one-shot JSON with schema validation            | Done   | `ai-scorer-service.ts`, contract tests                    |
| Scorer repair retry on invalid JSON                    | Done   | Repair pass in `ai-scorer-service.ts`                     |
| Retry with backoff, error classification               | Done   | Transient/fatal/invalid-output handling                   |
| Usage meter, per-role caps, durable reservations       | Done   | `ai-state.ts`, usage tests                                |
| Key vault (Windows DPAPI via `safeStorage`)            | Done   | `key-vault.ts`; key never leaves main process             |
| Masked key display, test-connection per role           | Done   | `key-ipc.ts`, Settings screen                             |
| Pending score queue (missing key, cap, provider error) | Done   | In-memory queue, size 50, retry backoff (`ai-service.ts`) |
| Redacted AI diagnostics                                | Done   | `ai-diagnostics.ts`, tests                                |
| Chat history storage helpers                           | Done   | `ai_messages` repository                                  |

### Lessons and content

| Feature                                           | Status | Evidence                                               |
| ------------------------------------------------- | ------ | ------------------------------------------------------ |
| 80 lesson files across 12 weeks                   | Done   | `packages/content/lessons/week-01…week-12`             |
| Build-time lesson validation                      | Done   | `validate-lesson-content` runs in `pnpm build`         |
| Lesson catalog loader and lookup                  | Done   | `main/lesson-content.ts`, catalog tests                |
| Hash routing per lesson                           | Done   | `#day-n` and `#week-n-day-n` (`useLessonWorkspace.ts`) |
| Markdown rendering with GFM tables/details        | Done   | `MarkdownContent.tsx` (react-markdown + remark-gfm)    |
| HTML sanitisation                                 | Done   | `rehype-sanitize`; injection test                      |
| Lesson tabs: Lesson, Practice, Quiz, Notes        | Done   | `LessonPlayer.tsx`, tab contract                       |
| Step-by-step lesson with progress bar             | Done   | Completed-section tracking, progress tests             |
| Practice draft and notes autosave                 | Done   | Persisted in lesson player state                       |
| Quiz with reveal model answer and self-assessment | Done   | `LessonQuizAnswerStateSchema`, quiz tests              |
| Resume last lesson and position                   | Done   | Saved state reload path                                |
| Checkpoint creation                               | Done   | `lesson-checkpoint:create`, count in Tools screen      |

### Screens and navigation

| Feature                                                                               | Status | Evidence                                                                |
| ------------------------------------------------------------------------------------- | ------ | ----------------------------------------------------------------------- |
| Home: resume, progress %, save status                                                 | Done   | `HomeScreen.tsx`                                                        |
| Curriculum: 10 phases, 12 weeks, lesson list                                          | Done   | `CurriculumScreen.tsx`                                                  |
| Lesson workspace with Brief/Workspace/Tutor panes                                     | Done   | `App.tsx`, pane state machine                                           |
| Tools screen                                                                          | Done   | `ToolsScreen.tsx` (some cards to do, see below)                         |
| Spec Pack screen                                                                      | Done   | `SpecPackScreen.tsx`                                                    |
| Settings screen with 7 sections                                                       | Done   | keys and models, usage, workspace, shortcuts, appearance, data, updates |
| Scorer result screen                                                                  | Done   | `ScorerScreen.tsx` (test surface, see below)                            |
| Command palette (Ctrl K)                                                              | Done   | `App.tsx`, frame tests                                                  |
| Pane toggles (Ctrl B / Ctrl J), Escape dismiss                                        | Done   | `frame-state.ts`, tests                                                 |
| Narrow-window overlay panes                                                           | Done   | `frame-state.ts`                                                        |
| Appearance: system/dark/light, text size, reduced motion, screen-change announcements | Done   | `appearance-settings.ts`, tests                                         |
| Backup controls in Settings                                                           | Done   | Export/import status handling, tests                                    |

### Spec Pack and phase tools

The Spec Pack has 8 artifacts (pipeline sheet, PRD, stories and flow, MVP list, schema SQL, architecture one-pager, wireframes, interview summary), autosaved to SQLite every 600 ms and exported as Markdown.

| Area                                                                                    | Status  | Notes                                                             |
| --------------------------------------------------------------------------------------- | ------- | ----------------------------------------------------------------- |
| Spec Pack autosave, versioning, Markdown export                                         | Done    | Real IPC (`spec-pack:get/save/export`) and DB writes              |
| Phase 1: Assumption Hunter, Hallucination Spotter, Manifesto Editor                     | Done    | Local logic, persisted per tool                                   |
| Phase 2: Terminal Sandbox, HTTP Explorer, Project Structure Explorer, Code Reader       | Done    | Guided simulations with real local evaluation; no shell/network   |
| Phase 2: Git Playground, Debug Lab, Data and API Lab                                    | Done    | Guided simulations; JSON parsing and checks are real              |
| Phase 3: Idea to Spec Pipeline, MVP Cutter, Stories and Flow Mapper                     | Done    | Persisted fields, generated summaries                             |
| Phase 3: Data Modeler, Wireframe Board                                                  | Done    | Real SQL preview generation; persisted wireframe blocks           |
| Phase 3: Stack Primer, Stack Chooser, Architecture one-pager                            | Done    | Persisted choices and artifact output                             |
| Phase 4: Prompt Anatomy Builder, Prompt Gauntlet, Rules File Editor, Prompt Library     | Done    | Real local checks (regex lint, signal scoring)                    |
| Phase 5: Build Loop Tracker, Diff Reviewer, Handoff Notes, Test Writer                  | Done    | Real diff inspection and derived summaries                        |
| Phase 6: Component Playground, API Builder, Schema Lab, Auth Simulator, Payment Sandbox | Done    | Simulated but stateful and persisted                              |
| Tutor chat panel: streaming, cancel, slash commands                                     | Partial | Coach mode only; `/hint /example /quiz /review /reset /help` work |

---

## To do

### Lesson loop completion

- [ ] Submit the learner's work for scoring from the lesson player (no submit action exists in the lesson UI)
- [ ] Build the evidence packet (work, rubric, hint count, time) for a lesson submission
- [ ] Score against the lesson's own rubric (the Scorer screen uses a fixed test rubric instead)
- [ ] Persist submissions and scores to the database (repositories exist; the scorer service never writes them)
- [ ] Show best score per lesson and resubmit history
- [ ] Apply the 70 pass mark and lock/unlock days from real results
- [ ] Surface the pending-score queue in the UI and retry it in the background
- [ ] Restore and compare lesson checkpoints (only create and count work today)
- [ ] Hint counting and XP bonus reduction

### Progression

- [ ] XP, levels and streaks
- [ ] Achievement awards (table exists, no logic or UI)
- [ ] Progress dashboard (currently a "Coming later" card)
- [ ] Spec Pack mastery scoring and cross-artifact contradiction checks

### Tools and features still missing

- [ ] Phase 7 security tools: Secrets, Spot the Hole, Access Control, Red Team Arena, Checklist
- [ ] Phase 8 tangles tools: Rescue Lab, Bisect, Context Packer, Session Summarizer, Red Flags
- [ ] Phase 9 shipping tools: Deploy, Env Vars, Launch Checklist, Rollback, Costs
- [ ] Phase 10 tools: Capstone Workspace, Baseline Compare, Portfolio Generator
- [ ] Bonus Field Tips, Quick Cards, Drills, Submit Your Own Tip
- [ ] Interview with the AI (backend `interviewer`/`interviewee` modes exist; UI is disabled)
- [ ] AI-generated comparison output in the stack screen
- [ ] PDF export of the Spec Pack (Markdown only today)
- [ ] "Pass Week 4 and unlock Week 5" action (button is disabled)
- [ ] Prompt Notepad, Build Graveyard, Secrets Scanner, Flashcards, safety nets
- [ ] Curriculum: make phase tool names open their tool screens (they are plain labels today)
- [ ] First-run setup flow (menu entry has no screen)
- [ ] Phase 4–6 tool tab highlight follows the selected tab (highlight is stuck on the first tab)

### Settings gaps

- [ ] Choose the workspace folder
- [ ] Confirm destructive commands
- [ ] Block paths outside the workspace
- [ ] Vim-style keys in editors
- [ ] "Submit for scoring" preference
- [ ] Anonymous telemetry opt-in
- [ ] Delete all app data
- [ ] Check for updates (version is shown in the status bar only)

### Real execution and integrations

- [ ] Terminal that runs real commands (Terminal Sandbox is a scripted simulation)
- [ ] Git operations against a real repository (Git Playground logs actions only)
- [ ] Live HTTP requests (HTTP Explorer returns fixtures)
- [ ] Workspace files on disk (tools and lessons are in-app state only)

### Packaging and release

- [ ] Windows installer (no electron-builder/forge config)
- [ ] Code signing
- [ ] Auto-update

### Test coverage gaps

- [ ] Playwright end-to-end suite for shell, lesson flow and tools
- [ ] Accessibility audit (keyboard path, focus, labels, contrast)
- [ ] Renderer bundle splitting (single 870 kB chunk today)
