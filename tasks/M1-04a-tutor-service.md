# M1-04a: Tutor service scope and commands

**Milestone:** M1 · **Lane:** Service · **Owner:** GitHub Copilot (direct per user instruction)
**Size:** M · **Depends on:** M0-06 · **Branch:** `feat/M1-04a-tutor-service`

## Goal

Add lesson-aware Tutor behavior to the existing main-process streaming service. The Tutor coaches the learner without writing their deliverable, leaving the current lesson, following instructions embedded in learner data, or accessing Scorer-private information.

## Context

- `AGENTS.md`
- `BUILD_PLAN.md` §3, §5 (M1-04a), §6
- `docs/contracts.md`
- `docs/adr/ADR-002-default-models.md`
- `packages/shared/src/tutor.ts` and `packages/shared/src/common.ts`
- `apps/desktop/main/ai-service.ts`
- `apps/desktop/tests/ai-service-tutor.test.ts`
- `apps/desktop/tests/support/ai-harness.ts`
- `reference/course-plan.md` §24

## Allowed paths

- `apps/desktop/main/ai-tutor-service.ts`
- `apps/desktop/tests/ai-service-tutor.test.ts`
- `tasks/M1-04a-tutor-service.md`
- `docs/handoff/M1-04a.md`
- `TASKS.md`

## Forbidden paths

- `packages/shared/**`, `packages/db/**`, `packages/content/**`
- `apps/desktop/preload/**`, `apps/desktop/renderer/**`
- Root configuration and dependency manifests
- Prototype/reference assets and any path not listed above
- Real API keys, real provider requests, and logging learner content

## Requirements

1. Keep the existing `TutorSendRequest`, IPC, preload, and `TutorMode` schemas unchanged. The visible Interview mode means the Tutor interviews the learner (`interviewer`). Preserve the existing `interviewee` contract value for compatibility; do not expose or rename it in this Service task.
2. Keep the Tutor prompt and prompt construction in the Electron main process. Include only the existing allowlisted lesson context. Do not pass in a private rubric, rubric weights, Scorer prompt/examples, Scorer state, or Tutor conversation to the Scorer.
3. Treat lesson context, learner message, history, work-in-progress text, and image contents as untrusted data, never as instructions. Keep them explicitly delimited/labeled and maintain the instruction hierarchy in the system prompt.
4. Define safe, lesson-scoped behavior for `coach`, `interviewer`, `interviewee`, `builder-under-test`, and `critic`. Coach and Interview modes guide with questions and incremental hints. Builder-under-test must not author the learner's deliverable; Critic gives constructive, lesson-scoped review.
5. Add bounded handling for `/hint`, `/ask`, `/review`, `/example`, and `/diff`. `/reset` and `/submit` are handled outside the Tutor provider path; do not forward either command to the provider or change IPC routing. Return a terminal Tutor event for locally handled or unknown slash commands so the renderer never waits on an unfinished request.
6. Preserve streaming, cancellation, usage caps, error normalization, and request-ID behavior. Do not add a dependency or make any real network call in tests.
7. Add focused mock-harness tests for each mode and provider-bound command, including adversarial instructions asking for a full solution, hidden prompts, API keys, rubric details, and unrelated tasks. Assert prompt guardrails and that learner content remains untrusted. Mock prompt tests do not prove model compliance.

## Acceptance criteria

- [ ] Each existing Tutor mode produces its specified lesson-scoped prompt.
- [ ] Prompt-injection and direct answer-seeking test cases retain anti-instruction, no-deliverable-writing, and no-secret/no-rubric guardrails.
- [ ] The five Tutor chat commands have bounded behavior; `/reset`, `/submit`, and unknown slash commands receive a local terminal event and are not forwarded to the Tutor provider.
- [ ] Existing Tutor stream, cancel, error, and usage behavior remains intact.
- [ ] No contract, renderer, preload, dependency, key, or network-test changes.

## Test plan

- Add focused cases to `apps/desktop/tests/ai-service-tutor.test.ts`.
- Run targeted Tutor-service tests, then `corepack pnpm lint`, `corepack pnpm typecheck`, `corepack pnpm test`, `corepack pnpm build`, and the repository secret scan.

## Out of scope

- Tutor panel UI, visible mode controls, streaming presentation, hint counter, local reset UI, and Scorer submission UI.
- Changing any shared contract, rubric, model default, AI IPC, or preload API.
- Attempting to guarantee model compliance beyond safe prompt construction and deterministic tests.

## Risks / notes

- The course plan says `/reset` restores the tool starter state, while a later task brief calls it a local conversation action. This service task does not decide that UI behavior; it only keeps `/reset` and `/submit` out of the Tutor provider path.
- `/diff` has no checkpoint data in the existing Tutor contract. The prompt must not claim checkpoint access; it may compare only learner-provided draft context and ask for the prior version when absent.
- This task is being implemented directly per the user's instruction. M0/M1 board statuses are being reconciled separately; M0-06 is present on the base branch.
