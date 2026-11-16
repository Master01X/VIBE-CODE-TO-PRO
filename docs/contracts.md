# Shared contracts

`@learn-to-vibe-code/shared` is the runtime contract boundary for the Electron main process and renderer. It exports Zod schemas and TypeScript types from the same definitions. All IPC objects are strict; validate untrusted input before using it, and never rely on TypeScript types as runtime validation.

## Contract invariants and caps

| Area              | Contract                                                                                                                                                                                                                                                                                                                                                                                                            |
| ----------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Lesson and tool   | `LessonSchema` contains stable metadata, learning objectives, tool configuration, and the public rubric. Detailed lesson steps, tabs, practice, quizzes, and notes belong to M1-00.                                                                                                                                                                                                                                 |
| Public rubric     | Four to six uniquely identified dimensions, integer weights totaling 100, a name and description per dimension, and the fixed pass mark of 70. This is the only rubric shape allowed in renderer-facing contracts.                                                                                                                                                                                                  |
| Private rubric    | `src/private-rubric.ts` separately defines the scoring prompt and exactly three anchor examples. It is not re-exported from the package entry point and is not included in Tutor or renderer IPC payloads.                                                                                                                                                                                                          |
| Score             | Each dimension has an integer score and an exact evidence excerpt from the learner's submission, trimmed and capped at 240 characters. Strengths cap at 2 items, gaps at 3, each at 240 characters. `nextAction` is one string capped at 280 characters.                                                                                                                                                            |
| Feedback minimums | For a computed score of 30 or below, no strength is required; at 90 or above, no gap is required. Otherwise at least one of each is required.                                                                                                                                                                                                                                                                       |
| Tutor             | Messages cap at 20,000 characters, history at 100 messages, work-in-progress text at 100,000 characters. Attachments are Tutor-only: at most 4 JPEG/PNG/WebP images, 2 MiB each and 6 MiB total.                                                                                                                                                                                                                    |
| Scorer            | Submission text caps at 320,000 characters; tool-check metadata caps at 8 entries. The cap assumes a compiled Week 4 Spec Pack with eight tool outputs of up to 32,000 characters each (about 256,000 characters), plus headings and explanatory text. A test fixture with eight 32,000-character outputs verifies this fits.                                                                                       |
| API keys          | Keys are trimmed, must contain no spaces or newlines, and cap at 4,096 characters. A key not beginning with `nvapi-` is accepted with a warning. Key responses contain only the last four characters; malformed-key errors are fixed safe text.                                                                                                                                                                     |
| Usage             | Tutor and Scorer have independent daily request/token caps and per-minute request limits. Defaults for each role are 100 requests/day, 100,000 tokens/day, and 5 requests/minute. Nullable daily caps mean unlimited; the per-minute limit must be positive. Token totals include an explicit estimated/not-estimated flag. Provider key-test requests count against the selected role's daily and per-minute caps. |

Before a `keys:test` provider call, reserve the estimated prompt tokens plus maximum output tokens. Each attempt increments the selected role's daily request counter and rolling per-minute count. Enforce that role's daily request, daily token, and per-minute caps; return `usage_limit_reached` without contacting the provider when any cap is reached.

Prompt estimates use one token per UTF-8 byte of the serialized message array, and fallback output estimates use one token per UTF-8 byte of the output. This deliberately overestimates ordinary text rather than allowing character-based undercounting. Image token usage has no documented safe upper bound, so Tutor image requests are rejected with `usage_limit_reached` while a daily token cap is finite. Setting that cap to `null` allows image requests; daily request and per-minute limits still apply.

## Score computation

The model-output schema accepts only dimension scores, evidence, bounded strengths and gaps, and one next action. It has no total-score or verdict field. `computeScore` is the single exported function that calculates the weighted total from public rubric weights and dimension scores, rounds to the nearest integer using JavaScript `Math.round` (half values round upward), and assigns `pass` at 70 or above and `revise` below 70. Rubric-bound final response validation independently rejects a total or verdict inconsistent with those dimensions.

Evidence must be an exact substring of the submitted learner text, not a model paraphrase. The model-output and computed-score schemas are strict, so extra fields such as `overallScore` and `verdict` are rejected from model output.

## M1 lesson content and learning records

`LessonContentSchema` extends `LessonSchema` with the learner-facing brief,
lesson tabs, ordered Markdown steps, practice tasks, optional quiz questions,
and notes prompts. Step, practice, and quiz identifiers are unique within
their collections. Lesson, practice, and notes tabs are required; the quiz tab
must be present exactly when quiz content exists. Markdown remains untrusted
content and must be sanitized by the renderer before display.

`MarkdownLessonContentSchema` and `MarkdownLessonCatalogSchema` are separate,
source-backed contracts for the existing Markdown lesson files. They allow
source-absent instructional metadata to remain absent instead of fabricating
values to satisfy the structured `LessonContentSchema`. The catalog is bounded
to 500 entries and rejects duplicate lesson IDs or week/day positions. These
schemas do not change the existing structured lesson contract.

`LessonSubmissionSchema` bounds final work to the existing Scorer submission
limit and requires an ISO timestamp. `SubmissionEvidencePacketSchema` binds
that submission to its public rubric and the existing `ScorerEvidenceSchema`
(hint count, elapsed time, and bounded tool checks). It contains no Tutor
history or private rubric. The M1 scoring service can map this packet into the
existing `scorer:submit` request without changing the IPC envelope version.

`LessonProgressSchema` records the active tab/step, completed step IDs, and
update time for resumable lesson position. `LessonProgressEventSchema` defines
typed start, step, quiz, and completion events. `XpAwardEventSchema` records a
positive award linked to its source event without prescribing XP amounts or
award rules; progression policy remains in the M1 progression task.

`LessonPlayerStateSchema` is the persisted state for a source-backed Markdown
lesson. It bounds practice drafts and notes, restricts tab and section
identifiers, rejects duplicate completion/checklist/quiz identifiers, and
requires a model answer to be revealed before a quiz answer can be
self-assessed. The main process also checks section, checklist, and quiz IDs
against the loaded lesson before persistence. State is keyed by the stable
lesson ID. Migration 002 stores one current state per lesson and immutable,
monotonically numbered checkpoints; database triggers reject checkpoint
updates and deletes.

## IPC

Every request, response, and event uses the versioned envelope `{ schemaVersion: 3, payload: ... }`. Channel names, request schemas, and response schemas/factories live in `IpcContracts`; event schemas live in `IpcEventSchemas`. Use `validateIpcRequest` on incoming IPC and `validateIpcResponse` on outgoing results in the main process. The Scorer response factory binds the response schema to the parsed request's public rubric. Version 2 added an explicit daily-usage-limit result to `keys:test`; version 3 adds an optional diagnostic code selected from a fixed allowlist to key-test failures. Provider text is never included.

| Channel                    | Direction             | Payload                                                                                  |
| -------------------------- | --------------------- | ---------------------------------------------------------------------------------------- |
| `app:get-version`          | renderer → main       | Empty request; version result                                                            |
| `settings:get`             | renderer → main       | Empty request; model IDs and per-role usage limits                                       |
| `settings:update`          | renderer → main       | Partial model IDs and/or per-role usage limits                                           |
| `settings:export`          | renderer → main       | Empty request; main-process save dialog and fixed export status                          |
| `settings:import`          | renderer → main       | Empty request; main-process open/confirmation dialogs and fixed import status            |
| `keys:set`                 | renderer → main       | AI role and key; response is masked metadata plus an optional prefix warning             |
| `keys:remove`              | renderer → main       | AI role; removal result                                                                  |
| `keys:test`                | renderer → main       | AI role; valid or fixed safe failure, including the selected role's daily usage limit    |
| `tutor:send`               | renderer → main       | Request ID, allowlisted lesson context, mode, message/history, optional draft and images |
| `tutor:cancel`             | renderer → main       | Request ID                                                                               |
| `scorer:submit`            | renderer → main       | Request ID, lesson ID, learner submission, public rubric, non-chat evidence              |
| `usage:get`                | renderer → main       | Empty request; per-role meter and limits                                                 |
| `lessons:list`             | renderer → main       | Empty request; bounded Markdown lesson catalog                                           |
| `lessons:get`              | renderer → main       | Slug lesson ID; source-backed lesson or `null`                                           |
| `lesson-state:get`         | renderer → main       | Slug lesson ID; current state, checkpoint count, and update time                         |
| `lesson-state:save`        | renderer → main       | Slug lesson ID and matching, lesson-validated player state                               |
| `lesson-checkpoint:create` | renderer → main       | Slug lesson ID and matching player-state snapshot; returns per-lesson sequence           |
| `tutor:stream`             | main → renderer event | Versioned `chunk`, `done`, `error`, or `cancel`, each tied to a request ID               |

The lesson catalog channels are additive and continue to use the version-3
envelope; they do not alter any existing request or response shape. `PreloadApi`
declares named methods for implemented operations and a named Tutor-stream
subscription; it does not expose a generic `invoke(channel)` method. The
Electron preload and main-process handlers for lesson loading are implemented
in M1-01; lesson-state handlers additionally validate all requests and
responses, authorize the local renderer URL, and reject IDs not present in the
loaded lesson catalog.

## Backup format v1

`BackupDocumentSchema` defines the local export/import file format independently of the IPC envelope. A document has the fixed format identifier `learn-to-vibe-code-backup`, `formatVersion: 1`, the export time and app version, and a strict allowlist of persisted domain records. Its version is independent of `IPC_SCHEMA_VERSION`; adding backup support does not require changing the IPC envelope.

The allowlist covers users, courses, phases, lessons, tool sessions, checkpoints, submissions, scores, Tutor messages, spec packs, and achievements. Unknown fields on the document and typed records are rejected; learner-owned JSON fields preserve arbitrary finite JSON values with a 64-level nesting limit. Each record collection is bounded. The format deliberately excludes the separate key vault, app settings, application logs, and SQLite migration metadata. Import files are capped at 50 MiB; the main process checks their size before reading or parsing, then validates the complete document and scans it for configured keys and recognizable NVIDIA tokens before asking for confirmation. Replacement is atomic, so invalid input or failure leaves the existing database unchanged. Export recursively redacts configured keys and recognizable NVIDIA tokens, validates and scans the final serialized file, and fails closed if any secret remains.

## Local application logs

The local application-log directory is returned by Electron 45's `app.getPath('logs')`. If no custom logs path was set first, this call creates the default directory inside the app's `userData` directory on Windows. Keep log paths and log contents in the main process. Do not expose paths to the renderer or include logs in backup files. The app adds no telemetry or remote logging.

Example:

```ts
import {
  IpcContracts,
  validateIpcRequest,
  validateIpcResponse,
  type IpcRequest,
  type IpcResponse,
} from '@learn-to-vibe-code/shared';

type SettingsRequest = IpcRequest<'settings:get'>;
type SettingsResponse = IpcResponse<'settings:get'>;

const request: SettingsRequest = { schemaVersion: 3, payload: {} };
const parsedRequest = validateIpcRequest('settings:get', request);
const result: SettingsResponse = validateIpcResponse('settings:get', parsedRequest, {
  schemaVersion: 3,
  payload: {
    models: { tutor: 'configured-tutor-model', scorer: 'configured-scorer-model' },
    usageLimits: {
      tutor: { dailyRequestCap: 100, dailyTokenCap: 100_000, perMinuteRequestLimit: 5 },
      scorer: { dailyRequestCap: 100, dailyTokenCap: 100_000, perMinuteRequestLimit: 5 },
    },
  },
});
```

## Privacy and validation boundaries

- The Tutor context builder copies only lesson ID, week/day, title, objectives, and tool configuration. The strict Tutor request does not accept a rubric, private scoring data, or unexpected fields.
- The Scorer request accepts only the learner's submission, public rubric, and non-chat evidence; strict parsing rejects Tutor history, image attachments, private rubric fields, and other unknown data.
- The private rubric schema is kept out of the public package entry point. Do not serialize private prompts or examples to the renderer or include them in Tutor context.
- Only `keys:set` accepts a raw key, and only in its request. Use the IPC validation helper so malformed-key errors are normalized to fixed text. Never log the input or relay raw Zod issues. Provider key checks must return a `SafeAiErrorCode` and fixed code-mapped message.
- Provider errors must be converted with `createSafeAiError`; arbitrary provider messages and secrets are not valid renderer errors.
- `isUsageLimitReached(role, usage, limits)` checks only the selected role's counters and limits. Tutor traffic therefore cannot consume the Scorer's daily cap. The actual persistence and request scheduling enforcement will be implemented with the M0 AI services.
- Schema versioning allows a later contract migration to be explicit. Update the version and schemas together when compatibility changes.

Treat IPC, persisted settings, and model responses as untrusted until parsed by the corresponding schema.
