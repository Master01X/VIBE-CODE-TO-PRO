# M0-12: Local Opt-In Real-Key Demo Runner

**Milestone:** M0 · **Lane:** Service · **Owner:** GitHub Copilot (Lead) · **Size:** M

**Depends on:** M0-02, M0-05, M0-06 · **Branch:** `feat/M0-12-demo-ai-scenarios-lead`

## Goal

Implement a local-only, explicitly opt-in runner for the Owner-authorized M0 demo. The runner must be safe to test with fakes and must never expose key values.

## Context

- `AGENTS.md` §2.5 and §3
- `BUILD_PLAN.md` §5 (M0 gate), §6
- `docs/gates/m0-foundations.md`
- `docs/HELPER_BRIEF.md`
- `docs/handoff/LEAD.md`
- Existing key-setting and AI IPC paths in `apps/desktop/main/**` and `apps/desktop/preload/**`

## Allowed paths

- `apps/desktop/scripts/**`
- `apps/desktop/tests/**`
- `tasks/M0-12-local-demo-runner.md`
- `docs/handoff/M0-12.md`
- `TASKS.md`

## Requirements

1. Require `DEMO_REAL_KEYS=1`; otherwise exit without reading any file or making any network request.
2. Only the demo script may read the file named by `DEMO_ENV_FILE`. Parse values in memory and pass them directly through the app's existing key-setting path. Never add, print, log, persist, screenshot, or attach a key value.
3. If the environment variable or required values are absent, print exactly `Demo blocked: keys not available`; do not display the path or search for alternatives.
4. Use only synthetic prompts/submissions. Never run from CI, tests, or default build scripts.
5. Add tests with fake file-reader, IPC, and provider adapters. Tests must prove output contains neither fake key values nor provider text.
6. Do not execute the real demo in this task. It remains blocked until all M0 gate UI/export/log prerequisites are implemented and merged and the environment variable is available.
7. Fail closed before reading the designated file or starting Electron while the UI, versioned export/log path, NVIDIA token scan, or exposure-audit prerequisites are incomplete.
8. Through the existing preload API, support synthetic Tutor streaming/refusal/cancellation, Scorer calibration and injection comparison, usage accounting, cap-reached, and simulated offline/rate-limit pending-score recovery scenarios. Report fixed statuses only.

## Acceptance criteria

- Opt-in guard, missing-variable behavior, role separation, masking, and no-log/no-export rules are covered by fake-based tests.
- No test or CI path can make a real provider request.
- The script does not use or alter the M0 gate result; it only records a report after an explicitly run, fully passing demo.
- When prerequisites are incomplete, the real-key CLI path returns a fixed blocked status without reading the file or starting the app.
