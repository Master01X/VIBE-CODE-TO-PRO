# M1-04b: Tutor panel UI

**Milestone:** M1 · **Lane:** UI · **Owner:** GitHub Copilot (direct per user instruction)
**Size:** M · **Depends on:** M1-04a · **Branch:** `feat/M1-04b-tutor-panel`

## Goal

Turn the existing Tutor test panel into a lesson-aware chat surface with selectable Tutor modes, discoverable slash commands, streaming/cancellation, and a per-lesson hint count.

## Context

- `AGENTS.md`
- `BUILD_PLAN.md` §5 (M1-04b), §6
- `TASK_MANAGEMENT.md`
- `packages/shared/src/common.ts` and `packages/shared/src/tutor.ts` (read-only contracts)
- `apps/desktop/main/ai-tutor-service.ts` (command behavior)

## Allowed paths

- `apps/desktop/renderer/TutorPanel.tsx`
- `apps/desktop/renderer/App.tsx`
- `apps/desktop/renderer/tutor-test.ts`
- `apps/desktop/renderer/app.css`
- `apps/desktop/renderer/TutorPanel.test.tsx`
- `apps/desktop/renderer/tutor-test.test.ts`
- `apps/desktop/renderer/App.test.tsx`
- `tasks/M1-04b-tutor-panel.md`
- `docs/handoff/M1-04b.md`
- `TASKS.md`

## Forbidden paths

- `packages/shared/**`, `packages/db/**`, `packages/content/**`
- `apps/desktop/main/**`, `apps/desktop/preload/**`
- Root configuration and dependency manifests
- Prototype/reference assets and any path not listed above
- Real API keys and real provider requests

## Requirements

1. Keep all shared Tutor schemas and IPC channels unchanged. Pass the selected lesson context and visible mode with each request; keep `interviewee` contract compatibility without exposing it as a UI mode.
2. Provide keyboard-operable mode chips for Coach, Interview, Critic, and Prompt lab, plus discoverable controls for `/hint`, `/ask`, `/review`, `/example`, `/diff`, `/reset`, and `/submit`.
3. Keep the existing request-ID filtering, streaming, safe errors, and cancellation behavior. Display partial output and terminal status accessibly.
4. Track the number of successfully completed `/hint` commands for the current panel/lesson session; failed or cancelled requests do not increment the count.
5. Clear chat and hint count when the supplied lesson changes. Preserve bounded conversation history and use only typed preload methods. Do not render provider content as HTML.
6. Add focused tests for selected mode/context in IPC payloads, all available commands, hint-count success/failure, and stream/cancel/error states.

## Acceptance criteria

- [ ] Each visible mode is selectable with keyboard and is included in the outgoing request.
- [ ] Every supported slash command can be inserted and sent; local commands remain handled by the service.
- [ ] Streaming text is shown, can be cancelled, and stale request events are ignored.
- [ ] Hint count increments only after a `/hint` request completes successfully.
- [ ] Tutor controls and status are labelled and keyboard reachable with visible focus.
- [ ] Lint, typecheck, tests, build, and the repository secret scan pass without changing shared contracts.

## Test plan

- Unit: request construction and reducer cases in `tutor-test.test.ts`.
- UI: static rendering and accessible controls in `TutorPanel.test.tsx`.
- Run targeted renderer tests and the full repository lint, typecheck, test, build, and secret-scan commands.

## Out of scope

- Lesson-player implementation or lesson selection/routing.
- Changing Tutor prompts, provider behavior, IPC contracts, or Scorer behavior.
- Clearing lesson work or submitting for scoring from the panel.

## Risks / notes

- Until M1-03 provides a selected lesson, the existing test lesson remains the default. The panel accepts an explicit lesson context so the player can supply the real lesson later.
- `/reset` and `/submit` are terminal local Tutor responses in M1-04a; this UI only exposes and sends those commands.
- This branch is stacked on M1-04a and must not merge before its parent.
