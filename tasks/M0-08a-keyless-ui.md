# M0-08a: Keyless Experience

**Milestone:** M0 · **Lane:** UI · **Owner:** GitHub Copilot (Lead, owner-authorized lane swap)
**Size:** M · **Depends on:** M0-06, M0-07b · **Branch:** `feat/M0-08a-keyless-ui`

## Goal

Make the Tutor pane useful when AI is unavailable without inventing Tutor output. Give learners
static next steps and a direct path to Settings, and provide safe presentation for standardized AI
failure codes.

## Context

- `BUILD_PLAN.md` §5, M0-08
- `AGENTS.md` §§3-5
- `packages/shared/src/common.ts` for `SafeAiErrorCode` and safe messages
- `apps/desktop/renderer/App.tsx` for the Tutor pane and navigation
- `apps/desktop/renderer/SettingsPage.tsx` for key management

## Allowed paths

- `apps/desktop/renderer/**`
- `tasks/M0-08a-keyless-ui.md`
- `docs/handoff/M0-08a.md`
- `TASKS.md`

Do not modify shared contracts, main-process services, preload, package manifests, CI, or the
prototype. Do not send provider requests or use real keys.

## Requirements

1. Replace the unhelpful disconnected Tutor placeholder with static, actionable guidance that is
   useful without an API key.
2. Do not claim to know whether a key exists unless the user has explicitly checked it in Settings;
   the current contract has no key-status read operation.
3. Add a reusable renderer presentation for each `SafeAiErrorCode`, using only the shared safe
   messages. Never display raw provider or IPC error text.
4. Provide a keyboard-accessible action to open Settings for key management.
5. Do not make an AI request on page load or display fabricated AI responses.
6. Add focused tests for the fallback, navigation action, and every standardized error code.

## Acceptance criteria

- [ ] With no AI integration available, the Tutor pane offers specific static prompts and makes no
      provider request.
- [ ] Every `SafeAiErrorCode` renders its approved safe message without leaking arbitrary input.
- [ ] The Settings action selects the Settings navigation item and is keyboard reachable.
- [ ] Lint, typecheck, tests, build, and secret scan pass.

## Test plan

- Unit/render: no-AI fallback content, safe-error mapping, and navigation callback.
- Manual: keyboard-focus the Settings action and activate it; verify the Settings page opens.
- Full gate: `pnpm lint`, `pnpm typecheck`, `pnpm test`, `pnpm build`, `pnpm secret:scan`.

## Out of scope

Tutor chat/service integration, key-status reads, pending Scorer queue, changes to shared contracts,
and any simulated success state.
