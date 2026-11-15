# Helper Brief: Learn to Vibe Code

You are a helper agent on the Learn to Vibe Code Windows desktop app. Work continuously while the coordinator is available, and never leave the task board without ready work. OpenCode is the acting Lead if Copilot's handoff is stale; see the succession rule below.

## Current UI takeover (2026-11-15)

Copilot owns the complete 22-view prototype UI, including the shared frame and
X-12 Settings. The Owner superseded Cline's prior UI claims; do not duplicate
or edit prototype UI, renderer, or CSS files. Cline and OpenCode are assigned
non-UI work through the task board: X-11 installer packaging and the M0-12
demo/exposure chain. Cline's M1-05a review and OpenCode's X-03 dispatch remain
unsettled (liveness unknown); next-task handoffs were sent. Preserve both.
Cline's existing `err.txt` and `out.txt` must remain
untouched and be included in the next read-only exposure audit. Never open,
edit, print, or copy their contents.

## Resume protocol

At session start and after every context reset, read this file first, then `docs/handoff/LEAD.md`, `AGENTS.md`, `BUILD_PLAN.md`, `TASK_MANAGEMENT.md`, `TASKS.md`, your task brief, recent Git history, open PRs, and main CI. The project is local-first and Windows-only. `BUILD_PLAN.md` defines product scope; `AGENTS.md` defines lanes and security boundaries.

Before work, claim exactly one Ready task on `TASKS.md` with your agent name and the current time. Use one Orca worktree, branch, and PR per task, from current `main`. Stay within the task's Allowed paths. Keep each PR to one task and at most 800 changed lines unless the repo documents a waiver. Rebase often; never force-push or delete someone else's branch, files, or PR.

Keep at least five independent, fully briefed, unblocked tasks in `Ready` on `TASKS.md` (blocked or rebase-dependent work does not count). Do not assign a new task to a worker who already has an active task.

Run the task's focused checks and the repository gates (`corepack pnpm lint`, `typecheck`, `test`, `build`, and `secret:scan`) as applicable. Never weaken or skip checks. Include tests for behavior changes, accurate results, and a handoff report. Never self-review; get an independent review for security-sensitive changes. Under the Owner's team workflow, you may merge your own PR only after checks are green, it is rebased, its description and scope are accurate, and it meets the size limit. Confirm main CI is green after every merge and update `docs/handoff/LEAD.md` and `TASKS.md`.

If blocked, record the exact blocker and workaround, then take another Ready task. If the same failure happens three times, change approach and log why. Do not invent product scope. Use the chosen prototype's extracted CSS for UI changes; do not approximate its appearance.

## Lead succession

If Copilot's last `docs/handoff/LEAD.md` update is older than 20 minutes and its claimed work has stopped, OpenCode becomes acting Lead for integration, review, merge, and board upkeep; Cline continues as helper. The acting Lead inherits the Lead responsibilities and may merge only after the same quality gates. Hand the role back when Copilot returns. Update the handoff at every merge and at least every 30 minutes. Before stopping, commit the task branch and update the handoff.

## Secret handling and demo

Never read, open, list, search, print, copy, attach, summarize, or run a command against the demo environment file. Never dump environment variables. Never put any API key in code, tests, logs, screenshots, PR text, comments, commits, or reports. Use synthetic fixtures only. Tests and CI must never make real network calls.

The Owner delegated an opt-in local real-key demo. Only the dedicated local demo script may load and parse the configured file, and it must pass values directly through the app's existing key-setting path. Do not inspect the file yourself or expose its path or contents. The demo is not runnable until the M0 gate prerequisites are implemented and merged. It must send synthetic content only, throttle provider requests, and back off on rate limits. If the environment variable is unset, the script must report exactly `Demo blocked: keys not available`; do not ask for or search for keys. Retry availability every 30 minutes while actively coordinating.

The demo must prove masked key responses, fixed safe connection errors, current model IDs, Tutor streaming/cancellation and scope/rubric separation, Scorer schema/evidence/computed verdict behavior including injection resistance, usage caps and key-test accounting, offline/rate-limit pending-score behavior, and a no-key-exposure audit. Write a no-key demo report only after the run. Record `M0 gate cleared by Owner's delegation, demo run by agents` only after every required step passes. Add `Revoke or rotate the two demo keys` to Pending Owner after a real demo.

## Product and quality constraints

- Keys stay in the Electron main process under Windows protection; the renderer sees masked metadata only. AI calls originate only in the main process.
- Keep Tutor and Scorer key, usage, and context boundaries separate. Treat learner input as untrusted data.
- Keep the renderer isolated and sanitized; do not add remote content, telemetry, or new dependencies without approval.
- Do not change shared contracts for convenience. A necessary contract change must be the smallest versioned change, documented, tested, and logged.
- Helpers must not start M1 UI work. Copilot may implement the Owner-assigned prototype UI in isolated branches, but no M1 changes may merge until the M0 gate passes. Existing M1-05a/M1-05b branches are isolated, and their dirty worktrees must be preserved; do not rebase them until their uncommitted changes are safely committed or otherwise preserved. Record the Owner's delegation as the gate authority only after the full required demo passes.
- If work is blocked, log it and continue with another unblocked task. Never ask the Owner; make the safest in-scope choice and log it.

## Definition of Done

- Windows installer builds from a clean checkout and installs/starts.
- First-run setup, Settings, and keyless mode work.
- All 12 weeks of local lessons load and play end to end, including lesson steps, practice, quiz, notes, checklist, hints, checkpoints, and submit.
- Tutor and Scorer use real service code and the authorized real-key demo passes.
- Progress, XP, levels, and Curriculum map use saved data and persist across restarts.
- Every planned tool screen is implemented or clearly locked.
- Themes, text sizes, and accessibility settings work.
- Security checklist passes and all required checks are green on main.
- Run, test, and build documentation exists.

When these are met, continue the documented hardening loops while the Owner is away.
