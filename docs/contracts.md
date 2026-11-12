# Shared contracts

`@learn-to-vibe-code/shared` is the runtime contract boundary for the Electron main process and renderer. It exports Zod schemas and TypeScript types from the same definitions; parse untrusted IPC and AI payloads at the boundary rather than trusting TypeScript types alone.

## M0 schemas

- **Lesson:** `LessonSchema` contains stable metadata only: ID, week/day, title, estimated time, learning objectives, tool configuration, and rubric. The full steps, tabs, practice, quiz, and notes content belongs to M1-00.
- **Tool:** `ToolConfigSchema` identifies the tool kind and the learner's submission format.
- **Rubric:** four to six unique dimensions, each weighted with an integer percentage; weights must total 100. The only pass mark is 70.
- **Score:** `ScoreSchema` requires an overall score and four to six unique per-dimension results, exactly two strengths, exactly three gaps, one next action, and a verdict consistent with the 70-point pass mark. Validate model output with `createScoreSchemaForRubric` or `createScorerSubmitResponseSchemaForRubric` to ensure its dimension IDs match the submitted rubric.
- **Tutor:** `TutorMessageSchema` admits only user/assistant messages and the five course-plan modes. `TutorLessonContextSchema` intentionally excludes rubrics. Streaming uses `TutorStreamEventSchema` (`delta`, `complete`, or safe `error`).
- **Usage:** `UsageMeterSchema` tracks daily requests, input/output tokens, and estimated USD cost per role and in aggregate. The aggregate must equal the role totals. Nullable caps mean no configured cap; caps apply to combined Tutor and Scorer use.
- **Errors:** `SafeAiErrorSchema` carries a stable code and its fixed, code-mapped user-safe message; arbitrary provider text cannot cross IPC.

## Invoke channels

| Channel           | Direction             | Request                                                                               | Response                     |
| ----------------- | --------------------- | ------------------------------------------------------------------------------------- | ---------------------------- |
| `app:get-version` | renderer → main       | `{}`                                                                                  | `{ version }`                |
| `settings:get`    | renderer → main       | `{}`                                                                                  | `AiSettingsSchema`           |
| `settings:update` | renderer → main       | partial model IDs and/or daily caps                                                   | `AiSettingsSchema`           |
| `keys:set`        | renderer → main       | AI role and key                                                                       | masked key metadata only     |
| `keys:remove`     | renderer → main       | AI role                                                                               | role and removal result      |
| `keys:test`       | renderer → main       | AI role                                                                               | valid or safe failure status |
| `tutor:send`      | renderer → main       | request ID, rubric-free lesson context, mode, message/history, optional learner draft | request ID acknowledgement   |
| `tutor:cancel`    | renderer → main       | request ID                                                                            | cancellation result          |
| `scorer:submit`   | renderer → main       | request ID, lesson ID, final work, rubric, evidence                                   | score or pending result      |
| `usage:get`       | renderer → main       | `{}`                                                                                  | `UsageMeterSchema`           |
| `tutor:stream`    | main → renderer event | —                                                                                     | `TutorStreamEventSchema`     |

`IpcContracts` maps each invoke channel to its request and response contracts. `IpcRequest<C>` and `IpcResponse<C>` derive the corresponding static types. `IpcEventSchemas` and `IpcEventPayload<C>` describe main-to-renderer events. The `scorer:submit` response contract is a schema factory: parse the request first, then call `IpcContracts['scorer:submit'].response(parsedRequest)` so the score dimensions are bound to that request's rubric.

## Security boundaries

- The key-setting request is the only contract that carries a raw key and rejects values shorter than eight characters so a four-character suffix cannot reveal the entire submitted value. Its strict response contains only the role, last four characters, and configured state. Key values must stay in the main process after receipt and must never be logged, exported, or returned.
- `ScorerSubmitRequestSchema` is strict and has no Tutor history field. The Scorer receives the learner's final submission, rubric, and non-chat evidence only.
- The `scorer:submit` IPC response factory rejects scores whose dimension IDs differ from the submitted rubric; do not validate Scorer output with a generic score schema alone.
- `TutorSendRequestSchema` uses a rubric-free lesson context; learner drafts and messages are untrusted data.
- Provider errors must be converted to a `SafeAiErrorCode` and `createSafeAiError` before crossing IPC. Never include a raw provider message or key in `message`.
- Tutor history is limited to user/assistant messages. System prompts and scoring prompts are not renderer-facing contracts.
- IPC schemas are strict so unexpected fields are rejected instead of silently stripped.
- Error messages crossing to the renderer must be safe and must not include secrets or raw provider responses.

## Usage

```ts
import { IpcContracts, type IpcRequest, type IpcResponse } from '@learn-to-vibe-code/shared';

type SettingsRequest = IpcRequest<'settings:get'>;
type SettingsResponse = IpcResponse<'settings:get'>;

const request: SettingsRequest = {};
const result: SettingsResponse = IpcContracts['settings:get'].response.parse({
  models: { tutor: 'configured-tutor-model', scorer: 'configured-scorer-model' },
  dailyCaps: { dailyRequestCap: null, dailyTokenCap: null },
});
```

Treat values from IPC, storage, and model responses as untrusted until parsed by the corresponding schema.
