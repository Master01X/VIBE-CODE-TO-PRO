import { z } from 'zod';
import { ReleaseSummarySchema } from './release-notes.js';
import {
  AiRoleSchema,
  NonEmptyTextSchema,
  RequestIdSchema,
  SafeAiErrorSchema,
  SlugSchema,
} from './common.js';
import { PublicRubricSchema, type PublicRubric } from './lesson.js';
import { MarkdownLessonCatalogSchema, MarkdownLessonContentSchema } from './lesson-content.js';
import { LessonPlayerStateSchema } from './lesson-state.js';
import { ScoreSchema, createScoreSchemaForRubric } from './score.js';
import { MAX_SPOKEN_SENTENCE_CHARS, MAX_SPOKEN_SENTENCES } from './lesson-speech.js';
import { SpecPackContentSchema, SpecPackRecordSchema } from './spec-pack.js';
import {
  TutorCancelRequestSchema,
  TutorCancelResponseSchema,
  TutorSendRequestSchema,
  TutorSendResponseSchema,
  TutorStreamEventSchema,
} from './tutor.js';
import {
  DEFAULT_USAGE_LIMITS,
  UsageLimitsSchema,
  UsageLimitsUpdateSchema,
  UsageMeterSchema,
} from './usage.js';

export const IPC_SCHEMA_VERSION = 4 as const;
export const API_KEY_EXPECTED_PREFIX = 'nvapi-' as const;
export const MAX_API_KEY_LENGTH = 4_096;
export const MAX_SCORER_SUBMISSION_CHARS = 320_000;
export const MAX_BACKUP_FILE_BYTES = 50 * 1024 * 1024;
export const SAFE_KEY_INPUT_ERROR_MESSAGE = 'The API key request is invalid.';

const EmptyRequestSchema = z.object({}).strict();
const VersionedRequestSchema = <T extends z.ZodType>(payloadSchema: T) =>
  z
    .object({
      schemaVersion: z.literal(IPC_SCHEMA_VERSION),
      payload: payloadSchema,
    })
    .strict();
const RoleRequestSchema = VersionedRequestSchema(z.object({ role: AiRoleSchema }).strict());

export const createIpcEnvelopeSchema = VersionedRequestSchema;

export const GitHubLatestReleaseSchema = z.object({
  tag_name: z.string().min(1).max(100),
  name: z.string().max(500).nullable(),
  published_at: z.iso.datetime(),
  html_url: z.string().url().max(2_048),
  prerelease: z.boolean(),
  /** The release notes in Markdown. */
  body: z.string().max(200_000).nullish(),
  assets: z
    .array(
      z.object({
        name: z.string().min(1).max(255),
        browser_download_url: z.string().url().max(2_048),
        size: z.number().int().positive().optional(),
        /** "sha256:…", worked out by GitHub when the file was uploaded. */
        digest: z.string().max(200).nullish(),
      }),
    )
    .max(1_000),
});

export type GitHubLatestRelease = z.infer<typeof GitHubLatestReleaseSchema>;

export const AiSettingsSchema = z
  .object({
    models: z
      .object({
        tutor: z.string().min(1).max(200),
        scorer: z.string().min(1).max(200),
      })
      .strict(),
    usageLimits: UsageLimitsSchema,
  })
  .strict();

export const DEFAULT_AI_USAGE_LIMITS = UsageLimitsSchema.parse(DEFAULT_USAGE_LIMITS);

export const SettingsUpdateRequestSchema = z
  .object({
    models: z
      .object({
        tutor: z.string().min(1).max(200).optional(),
        scorer: z.string().min(1).max(200).optional(),
      })
      .strict()
      .optional(),
    usageLimits: UsageLimitsUpdateSchema.optional(),
  })
  .strict()
  .superRefine((settings, context) => {
    const hasModelUpdate =
      settings.models !== undefined &&
      Object.values(settings.models).some((value) => value !== undefined);
    const hasUsageUpdate =
      settings.usageLimits !== undefined &&
      Object.values(settings.usageLimits).some(
        (roleLimits) =>
          roleLimits !== undefined &&
          Object.values(roleLimits).some((value) => value !== undefined),
      );
    if (!hasModelUpdate && !hasUsageUpdate) {
      context.addIssue({
        code: 'custom',
        message: 'At least one settings value must be provided.',
      });
    }
  });

export const KeySetRequestSchema = z
  .object({
    role: AiRoleSchema,
    key: z
      .string()
      .trim()
      .min(8)
      .max(MAX_API_KEY_LENGTH)
      .regex(/^\S+$/, 'API keys cannot contain spaces or newlines.'),
  })
  .strict();

export const MaskedKeySchema = z
  .object({
    role: AiRoleSchema,
    lastFour: z.string().length(4),
    configured: z.literal(true),
    prefixWarning: z.literal('unrecognized_prefix').nullable(),
  })
  .strict();

export const createMaskedKey = (role: 'tutor' | 'scorer', rawKey: string) => {
  const parsedKey = KeySetRequestSchema.shape.key.safeParse(rawKey);
  if (!parsedKey.success) {
    throw new Error(SAFE_KEY_INPUT_ERROR_MESSAGE);
  }

  return MaskedKeySchema.parse({
    role,
    lastFour: parsedKey.data.slice(-4),
    configured: true,
    prefixWarning: parsedKey.data.startsWith(API_KEY_EXPECTED_PREFIX)
      ? null
      : 'unrecognized_prefix',
  });
};

export const KeyRemoveRequestSchema = z
  .object({
    role: AiRoleSchema,
  })
  .strict();

export const KeyTestRequestSchema = KeyRemoveRequestSchema;

export const KeyTestDiagnosticCodeSchema = z.enum([
  'invalid_key',
  'rate_limited',
  'offline',
  'provider_error',
  'http_error',
  'timeout',
  'network_error',
  'invalid_output',
  'invalid_json',
  'missing_choices',
  'missing_message',
  'missing_content',
]);

export const KeyTestResponseSchema = z
  .discriminatedUnion('status', [
    z
      .object({
        status: z.literal('valid'),
        role: AiRoleSchema,
      })
      .strict(),
    z
      .object({
        status: z.enum([
          'missing_key',
          'invalid_key',
          'rate_limited',
          'offline',
          'usage_limit_reached',
          'provider_error',
        ]),
        role: AiRoleSchema,
        error: SafeAiErrorSchema,
        diagnosticCode: KeyTestDiagnosticCodeSchema.optional(),
      })
      .strict(),
  ])
  .superRefine((result, context) => {
    if ('error' in result && result.error.code !== result.status) {
      context.addIssue({
        code: 'custom',
        message: 'Key test status and error code must match.',
        path: ['error', 'code'],
      });
    }
  });

export const ScorerEvidenceSchema = z
  .object({
    hintCount: z.number().int().nonnegative(),
    timeSpentSeconds: z.number().int().nonnegative(),
    toolChecks: z
      .array(
        z
          .object({
            id: SlugSchema,
            description: NonEmptyTextSchema,
            status: z.enum(['pass', 'fail', 'warning']),
          })
          .strict(),
      )
      .max(8),
  })
  .strict();

export const ScorerSubmitRequestSchema = z
  .object({
    requestId: RequestIdSchema,
    lessonId: SlugSchema,
    submission: z.string().min(1).max(MAX_SCORER_SUBMISSION_CHARS),
    rubric: PublicRubricSchema,
    evidence: ScorerEvidenceSchema,
  })
  .strict();

export const LessonScoreSummarySchema = z
  .object({
    lessonId: SlugSchema,
    bestScore: z.number().int().min(0).max(100).nullable(),
    passed: z.boolean(),
    attempts: z.number().int().nonnegative(),
    lastSubmittedAt: z.iso.datetime().nullable(),
  })
  .strict();

export type LessonScoreSummary = z.infer<typeof LessonScoreSummarySchema>;

/** One scored attempt of a lesson with its full feedback, and the score before it. */
export const LessonScoreResultSchema = z
  .object({
    score: ScoreSchema,
    /** The answers that were scored, so the app can tell when they changed since. */
    submission: z.string().min(1).max(MAX_SCORER_SUBMISSION_CHARS),
    scoredAt: z.iso.datetime(),
    previous: ScoreSchema.nullable(),
  })
  .strict();

export type LessonScoreResult = z.infer<typeof LessonScoreResultSchema>;

/** An attempt in short, for the list of attempts; the first attempt is number 1. */
export const LessonAttemptSchema = z
  .object({
    number: z.number().int().positive(),
    overallScore: z.number().int().min(0).max(100),
    scoredAt: z.iso.datetime(),
  })
  .strict();

export type LessonAttempt = z.infer<typeof LessonAttemptSchema>;

export const createScorerSubmitResponseSchemaForRubric = (rubric: PublicRubric) =>
  z.discriminatedUnion('status', [
    z
      .object({
        status: z.literal('scored'),
        requestId: RequestIdSchema,
        score: createScoreSchemaForRubric(rubric),
      })
      .strict(),
    z
      .object({
        status: z.literal('pending'),
        requestId: RequestIdSchema,
        reason: z.enum(['missing_key', 'offline', 'rate_limited', 'usage_limit_reached']),
      })
      .strict(),
  ]);

type ResponseSchemaFactory = (request: unknown) => z.ZodType;
const staticResponse =
  <Schema extends z.ZodType>(schema: Schema) =>
  (): Schema =>
    schema;

const AppVersionRequestSchema = VersionedRequestSchema(EmptyRequestSchema);
const UpdateCheckRequestSchema = VersionedRequestSchema(EmptyRequestSchema);
const UpdateAvailableSchema = z
  .object({
    status: z.literal('update_available'),
    currentVersion: z.string().min(1).max(100),
    latestVersion: z.string().min(1).max(100),
    releaseName: z.string().min(1).max(500),
    publishedAt: z.iso.datetime(),
    releaseUrl: z.url().max(2_048),
    downloadUrl: z.url().max(2_048),
    /** What changed, in short, from the release notes. */
    summary: ReleaseSummarySchema,
  })
  .strict();
const UpdateCheckResponseSchema = VersionedRequestSchema(
  z.discriminatedUnion('status', [
    z
      .object({
        status: z.literal('up_to_date'),
        currentVersion: z.string().min(1).max(100),
        latestVersion: z.string().min(1).max(100),
      })
      .strict(),
    UpdateAvailableSchema,
    z
      .object({
        status: z.literal('no_release'),
        currentVersion: z.string().min(1).max(100),
      })
      .strict(),
    z
      .object({
        status: z.literal('could_not_check'),
        currentVersion: z.string().min(1).max(100),
        reason: z.enum(['offline', 'rate_limited', 'unavailable', 'invalid_response']),
      })
      .strict(),
  ]),
);
const UpdateOpenUrlRequestSchema = VersionedRequestSchema(
  z.object({ url: z.string().min(1).max(2_048) }).strict(),
);
const UpdateOpenUrlResponseSchema = VersionedRequestSchema(
  z.object({ opened: z.literal(true) }).strict(),
);
export const UpdateDownloadStatusSchema = z
  .object({
    state: z.enum(['idle', 'downloading', 'ready', 'error']),
    version: z.string().min(1).max(100).nullable(),
    downloadedBytes: z.number().int().nonnegative(),
    totalBytes: z.number().int().nonnegative(),
    error: z.enum(['offline', 'download_failed', 'checksum_mismatch', 'disk_error']).nullable(),
  })
  .strict();
export type UpdateDownloadStatus = z.infer<typeof UpdateDownloadStatusSchema>;
/** The download, and the new version it belongs to as the last check found it. */
const UpdateStatusSchema = UpdateDownloadStatusSchema.extend({
  release: UpdateAvailableSchema.nullable(),
});
export type UpdateStatus = z.infer<typeof UpdateStatusSchema>;
export const LessonAudioStatusSchema = z
  .object({
    state: z.enum(['not_installed', 'downloading', 'ready', 'error']),
    downloadedBytes: z.number().int().nonnegative(),
    totalBytes: z.number().int().nonnegative(),
    error: z
      .enum(['offline', 'download_failed', 'checksum_mismatch', 'disk_error', 'engine_failed'])
      .nullable(),
  })
  .strict();
export type LessonAudioStatus = z.infer<typeof LessonAudioStatusSchema>;
const LessonAudioEmptyRequestSchema = VersionedRequestSchema(EmptyRequestSchema);
const LessonAudioStatusResponseSchema = VersionedRequestSchema(LessonAudioStatusSchema);
const LessonAudioSectionSchema = z.object({ lessonId: SlugSchema, sectionId: SlugSchema }).strict();
const LessonStepOutroModeSchema = z.enum(['manual', 'ask', 'automatic']).default('manual');
const LessonAudioSentencesRequestSchema = VersionedRequestSchema(
  LessonAudioSectionSchema.extend({ stepOutroMode: LessonStepOutroModeSchema }).strict(),
);
const LessonAudioSentencesResponseSchema = VersionedRequestSchema(
  z
    .object({
      sentences: z
        .array(z.string().min(1).max(MAX_SPOKEN_SENTENCE_CHARS))
        .max(MAX_SPOKEN_SENTENCES),
    })
    .strict(),
);
const LessonAudioSpeakRequestSchema = VersionedRequestSchema(
  LessonAudioSectionSchema.extend({
    stepOutroMode: LessonStepOutroModeSchema,
    index: z
      .number()
      .int()
      .nonnegative()
      .max(MAX_SPOKEN_SENTENCES - 1),
    /** Reading speed, applied by the voice itself so the pitch stays natural. */
    speed: z.number().min(0.5).max(2).default(1),
  }).strict(),
);
const LessonAudioSpeakResponseSchema = VersionedRequestSchema(
  z.object({ wav: z.instanceof(Uint8Array) }).strict(),
);
/** Voice chat records 16 kHz mono, the rate the listening model expects. */
export const VOICE_SAMPLE_RATE = 16_000;
export const MAX_VOICE_SECONDS = 30;
/** Hands-free listening looks at the sound in steps of 32 ms. */
export const VOICE_FRAME_SAMPLES = 512;
const MAX_VOICE_FRAMES = 64;
const VoiceChatHearRequestSchema = VersionedRequestSchema(
  z
    .object({
      samples: z
        .instanceof(Float32Array)
        .refine(
          ({ length }) =>
            length > 0 &&
            length % VOICE_FRAME_SAMPLES === 0 &&
            length <= VOICE_FRAME_SAMPLES * MAX_VOICE_FRAMES,
          'The sound must be in whole frames.',
        ),
      /** True for the first sound after a break. */
      restart: z.boolean(),
    })
    .strict(),
);
const VoiceChatTranscribeRequestSchema = VersionedRequestSchema(
  z
    .object({
      samples: z
        .instanceof(Float32Array)
        .refine(
          ({ length }) => length > 0 && length <= VOICE_SAMPLE_RATE * MAX_VOICE_SECONDS,
          'The recording is empty or too long.',
        ),
    })
    .strict(),
);
const VoiceChatSpeakRequestSchema = VersionedRequestSchema(
  z.object({ text: z.string().min(1).max(MAX_SPOKEN_SENTENCE_CHARS) }).strict(),
);
const SettingsGetRequestSchema = VersionedRequestSchema(EmptyRequestSchema);
const SettingsUpdateEnvelopeSchema = VersionedRequestSchema(SettingsUpdateRequestSchema);
const ModelsListResponseSchema = VersionedRequestSchema(
  z
    .object({
      role: AiRoleSchema,
      status: z.enum([
        'available',
        'missing_key',
        'invalid_key',
        'rate_limited',
        'offline',
        'provider_error',
      ]),
      modelIds: z.array(z.string().min(1).max(128)).max(500),
    })
    .strict(),
);
const WorkspaceFolderResponseSchema = VersionedRequestSchema(
  z.object({ folderPath: z.string().min(1).max(4_096).nullable() }).strict(),
);
const WorkspaceFolderChooseResponseSchema = VersionedRequestSchema(
  z
    .object({
      status: z.enum(['selected', 'cancelled']),
      folderPath: z.string().min(1).max(4_096).nullable(),
    })
    .strict()
    .superRefine((result, context) => {
      if ((result.status === 'selected') !== (result.folderPath !== null)) {
        context.addIssue({ code: 'custom', message: 'Folder selection status is inconsistent.' });
      }
    }),
);
const KeySetEnvelopeSchema = VersionedRequestSchema(KeySetRequestSchema);
const KeyRemoveEnvelopeSchema = VersionedRequestSchema(KeyRemoveRequestSchema);
const KeyTestEnvelopeSchema = VersionedRequestSchema(KeyTestRequestSchema);
const TutorSendEnvelopeSchema = VersionedRequestSchema(TutorSendRequestSchema);
const TutorCancelEnvelopeSchema = VersionedRequestSchema(TutorCancelRequestSchema);
const ScorerSubmitEnvelopeSchema = VersionedRequestSchema(ScorerSubmitRequestSchema);
const UsageGetRequestSchema = VersionedRequestSchema(EmptyRequestSchema);
const LessonsListRequestSchema = VersionedRequestSchema(EmptyRequestSchema);
const LessonGetRequestSchema = VersionedRequestSchema(z.object({ lessonId: SlugSchema }).strict());
const LessonStateGetRequestSchema = VersionedRequestSchema(
  z.object({ lessonId: SlugSchema }).strict(),
);
const LessonStatePayloadSchema = z
  .object({
    lessonId: SlugSchema,
    state: LessonPlayerStateSchema,
  })
  .strict()
  .superRefine((payload, context) => {
    if (payload.lessonId !== payload.state.activeLessonId) {
      context.addIssue({
        code: 'custom',
        message: 'The player state must belong to the requested lesson.',
        path: ['state', 'activeLessonId'],
      });
    }
  });
const LessonStateSaveRequestSchema = VersionedRequestSchema(LessonStatePayloadSchema);
const LessonCheckpointCreateRequestSchema = VersionedRequestSchema(LessonStatePayloadSchema);
const LessonCheckpointListRequestSchema = VersionedRequestSchema(
  z.object({ lessonId: SlugSchema }).strict(),
);
const LessonCheckpointRestoreRequestSchema = VersionedRequestSchema(
  z
    .object({
      lessonId: SlugSchema,
      checkpointId: z.string().min(1).max(200),
    })
    .strict(),
);
const LessonCheckpointRecordSchema = z
  .object({
    id: z.string().min(1).max(200),
    sequence: z.number().int().positive(),
    createdAt: z.iso.datetime(),
    state: LessonPlayerStateSchema,
  })
  .strict();
const LessonScoreGetRequestSchema = VersionedRequestSchema(
  z.object({ lessonId: SlugSchema }).strict(),
);
const LessonScoreGetResponseSchema = VersionedRequestSchema(
  z
    .object({
      summary: LessonScoreSummarySchema,
      latest: LessonScoreResultSchema.nullable(),
      /** Newest first. */
      attempts: z.array(LessonAttemptSchema),
    })
    .strict(),
);
const LessonAttemptGetRequestSchema = VersionedRequestSchema(
  z.object({ lessonId: SlugSchema, number: z.number().int().positive() }).strict(),
);
const LessonAttemptGetResponseSchema = VersionedRequestSchema(
  z.object({ result: LessonScoreResultSchema.nullable() }).strict(),
);
const LessonScoresListRequestSchema = VersionedRequestSchema(EmptyRequestSchema);
const LessonScoresListResponseSchema = VersionedRequestSchema(
  z.object({ summaries: z.array(LessonScoreSummarySchema).max(1_000) }).strict(),
);
const BackupExportRequestSchema = VersionedRequestSchema(EmptyRequestSchema);
const BackupImportRequestSchema = VersionedRequestSchema(EmptyRequestSchema);
const SpecPackGetRequestSchema = VersionedRequestSchema(EmptyRequestSchema);
const SpecPackSaveRequestSchema = VersionedRequestSchema(
  z.object({ content: SpecPackContentSchema }).strict(),
);
export const MAX_SPEC_PACK_EXPORT_FILES = 64;
export const MAX_SPEC_PACK_EXPORT_FILE_CHARS = 200_000;
const EXPORT_SEGMENT = /^[A-Za-z0-9][A-Za-z0-9_-]*(?:\.[A-Za-z0-9_-]+)*$/;
const RESERVED_NAME = /^(con|prn|aux|nul|com\d|lpt\d)(\.|$)/i;
/** A relative path inside the export folder: at most 3 plain segments, no `..`, no drive. */
export const isSafeExportPath = (path: string): boolean => {
  const segments = path.split('/');
  return (
    path.length <= 160 &&
    segments.length <= 3 &&
    segments.every(
      (segment) =>
        segment.length <= 80 && EXPORT_SEGMENT.test(segment) && !RESERVED_NAME.test(segment),
    ) &&
    /\.(md|sql)$/.test(path)
  );
};
const SpecPackExportFileSchema = z
  .object({
    path: z.string().refine(isSafeExportPath, 'Export paths must be plain relative file paths.'),
    text: z.string().min(1).max(MAX_SPEC_PACK_EXPORT_FILE_CHARS),
  })
  .strict();
const SpecPackExportRequestSchema = VersionedRequestSchema(
  z
    .object({
      projectName: z.string().max(200),
      files: z
        .array(SpecPackExportFileSchema)
        .min(1)
        .max(MAX_SPEC_PACK_EXPORT_FILES)
        .refine(
          (files) => new Set(files.map((file) => file.path.toLowerCase())).size === files.length,
          'Export paths must be unique.',
        ),
    })
    .strict(),
);
const SpecPackGetResponseSchema = VersionedRequestSchema(
  z.object({ pack: SpecPackRecordSchema.nullable() }).strict(),
);
const SpecPackSaveResponseSchema = VersionedRequestSchema(
  z.object({ pack: SpecPackRecordSchema }).strict(),
);
const SpecPackExportResponseSchema = VersionedRequestSchema(
  z.discriminatedUnion('status', [
    z
      .object({
        status: z.literal('exported'),
        folder: z.string().min(1).max(1_000),
        count: z.number().int().positive(),
      })
      .strict(),
    z.object({ status: z.literal('cancelled') }).strict(),
  ]),
);
const BackupExportResponseSchema = VersionedRequestSchema(
  z.object({ status: z.enum(['exported', 'cancelled', 'failed']) }).strict(),
);
const BackupImportResponseSchema = VersionedRequestSchema(
  z
    .object({
      status: z.enum([
        'imported',
        'cancelled',
        'too_large',
        'unsupported_version',
        'invalid_file',
        'failed',
      ]),
    })
    .strict(),
);

export const IpcContracts = {
  'app:get-version': {
    request: AppVersionRequestSchema,
    response: staticResponse(
      VersionedRequestSchema(z.object({ version: z.string().min(1) }).strict()),
    ),
  },
  'updates:check': {
    request: UpdateCheckRequestSchema,
    response: staticResponse(UpdateCheckResponseSchema),
  },
  'updates:open-url': {
    request: UpdateOpenUrlRequestSchema,
    response: staticResponse(UpdateOpenUrlResponseSchema),
  },
  'updates:status': {
    request: UpdateCheckRequestSchema,
    response: staticResponse(VersionedRequestSchema(UpdateStatusSchema)),
  },
  'updates:install': {
    request: UpdateCheckRequestSchema,
    response: staticResponse(VersionedRequestSchema(z.object({ started: z.boolean() }).strict())),
  },
  'lesson-audio:status': {
    request: LessonAudioEmptyRequestSchema,
    response: staticResponse(LessonAudioStatusResponseSchema),
  },
  'lesson-audio:download': {
    request: LessonAudioEmptyRequestSchema,
    response: staticResponse(LessonAudioStatusResponseSchema),
  },
  'lesson-audio:cancel': {
    request: LessonAudioEmptyRequestSchema,
    response: staticResponse(LessonAudioStatusResponseSchema),
  },
  'lesson-audio:remove': {
    request: LessonAudioEmptyRequestSchema,
    response: staticResponse(LessonAudioStatusResponseSchema),
  },
  'lesson-audio:sentences': {
    request: LessonAudioSentencesRequestSchema,
    response: staticResponse(LessonAudioSentencesResponseSchema),
  },
  'lesson-audio:speak': {
    request: LessonAudioSpeakRequestSchema,
    response: staticResponse(LessonAudioSpeakResponseSchema),
  },
  'voice-chat:status': {
    request: LessonAudioEmptyRequestSchema,
    response: staticResponse(LessonAudioStatusResponseSchema),
  },
  'voice-chat:download': {
    request: LessonAudioEmptyRequestSchema,
    response: staticResponse(LessonAudioStatusResponseSchema),
  },
  'voice-chat:cancel': {
    request: LessonAudioEmptyRequestSchema,
    response: staticResponse(LessonAudioStatusResponseSchema),
  },
  'voice-chat:warm': {
    request: LessonAudioEmptyRequestSchema,
    response: staticResponse(VersionedRequestSchema(z.object({ ready: z.literal(true) }).strict())),
  },
  'voice-chat:transcribe': {
    request: VoiceChatTranscribeRequestSchema,
    response: staticResponse(VersionedRequestSchema(z.object({ text: z.string() }).strict())),
  },
  'voice-chat:hear': {
    request: VoiceChatHearRequestSchema,
    response: staticResponse(
      VersionedRequestSchema(z.object({ scores: z.array(z.number().min(0).max(1)) }).strict()),
    ),
  },
  'voice-chat:finished': {
    request: VoiceChatTranscribeRequestSchema,
    response: staticResponse(
      VersionedRequestSchema(z.object({ score: z.number().min(0).max(1) }).strict()),
    ),
  },
  'voice-chat:speak': {
    request: VoiceChatSpeakRequestSchema,
    response: staticResponse(LessonAudioSpeakResponseSchema),
  },
  'settings:get': {
    request: SettingsGetRequestSchema,
    response: staticResponse(VersionedRequestSchema(AiSettingsSchema)),
  },
  'settings:update': {
    request: SettingsUpdateEnvelopeSchema,
    response: staticResponse(VersionedRequestSchema(AiSettingsSchema)),
  },
  'models:list': {
    request: RoleRequestSchema,
    response: staticResponse(ModelsListResponseSchema),
  },
  'workspace:get-folder': {
    request: VersionedRequestSchema(EmptyRequestSchema),
    response: staticResponse(WorkspaceFolderResponseSchema),
  },
  'workspace:choose-folder': {
    request: VersionedRequestSchema(EmptyRequestSchema),
    response: staticResponse(WorkspaceFolderChooseResponseSchema),
  },
  'workspace:clear-folder': {
    request: VersionedRequestSchema(EmptyRequestSchema),
    response: staticResponse(WorkspaceFolderResponseSchema),
  },
  'settings:export': {
    request: BackupExportRequestSchema,
    response: staticResponse(BackupExportResponseSchema),
  },
  'settings:import': {
    request: BackupImportRequestSchema,
    response: staticResponse(BackupImportResponseSchema),
  },
  'spec-pack:get': {
    request: SpecPackGetRequestSchema,
    response: staticResponse(SpecPackGetResponseSchema),
  },
  'spec-pack:save': {
    request: SpecPackSaveRequestSchema,
    response: staticResponse(SpecPackSaveResponseSchema),
  },
  'spec-pack:export': {
    request: SpecPackExportRequestSchema,
    response: staticResponse(SpecPackExportResponseSchema),
  },
  'keys:set': {
    request: KeySetEnvelopeSchema,
    response: staticResponse(VersionedRequestSchema(MaskedKeySchema)),
  },
  'keys:remove': {
    request: KeyRemoveEnvelopeSchema,
    response: staticResponse(
      VersionedRequestSchema(
        z
          .object({
            role: AiRoleSchema,
            removed: z.boolean(),
          })
          .strict(),
      ),
    ),
  },
  'keys:test': {
    request: KeyTestEnvelopeSchema,
    response: staticResponse(VersionedRequestSchema(KeyTestResponseSchema)),
  },
  'tutor:send': {
    request: TutorSendEnvelopeSchema,
    response: staticResponse(VersionedRequestSchema(TutorSendResponseSchema)),
  },
  'tutor:cancel': {
    request: TutorCancelEnvelopeSchema,
    response: staticResponse(VersionedRequestSchema(TutorCancelResponseSchema)),
  },
  'scorer:submit': {
    request: ScorerSubmitEnvelopeSchema,
    response: (request: unknown) => {
      const parsedRequest = ScorerSubmitEnvelopeSchema.parse(request);
      return VersionedRequestSchema(
        createScorerSubmitResponseSchemaForRubric(parsedRequest.payload.rubric),
      );
    },
  },
  'usage:get': {
    request: UsageGetRequestSchema,
    response: staticResponse(VersionedRequestSchema(UsageMeterSchema)),
  },
  'lessons:list': {
    request: LessonsListRequestSchema,
    response: staticResponse(
      VersionedRequestSchema(z.object({ lessons: MarkdownLessonCatalogSchema }).strict()),
    ),
  },
  'lessons:get': {
    request: LessonGetRequestSchema,
    response: staticResponse(
      VersionedRequestSchema(z.object({ lesson: MarkdownLessonContentSchema.nullable() }).strict()),
    ),
  },
  'lesson-score:get': {
    request: LessonScoreGetRequestSchema,
    response: staticResponse(LessonScoreGetResponseSchema),
  },
  'lesson-score:attempt': {
    request: LessonAttemptGetRequestSchema,
    response: staticResponse(LessonAttemptGetResponseSchema),
  },
  'lesson-scores:list': {
    request: LessonScoresListRequestSchema,
    response: staticResponse(LessonScoresListResponseSchema),
  },
  'lesson-state:get': {
    request: LessonStateGetRequestSchema,
    response: staticResponse(
      VersionedRequestSchema(
        z
          .object({
            state: LessonPlayerStateSchema.nullable(),
            checkpointCount: z.number().int().nonnegative(),
            updatedAt: z.iso.datetime().nullable(),
          })
          .strict(),
      ),
    ),
  },
  'lesson-state:save': {
    request: LessonStateSaveRequestSchema,
    response: staticResponse(
      VersionedRequestSchema(z.object({ updatedAt: z.iso.datetime() }).strict()),
    ),
  },
  'lesson-checkpoint:create': {
    request: LessonCheckpointCreateRequestSchema,
    response: staticResponse(
      VersionedRequestSchema(
        z
          .object({
            sequence: z.number().int().positive(),
            createdAt: z.iso.datetime(),
          })
          .strict(),
      ),
    ),
  },
  'lesson-checkpoints:list': {
    request: LessonCheckpointListRequestSchema,
    response: staticResponse(
      VersionedRequestSchema(
        z.object({ checkpoints: z.array(LessonCheckpointRecordSchema).max(1_000) }).strict(),
      ),
    ),
  },
  'lesson-checkpoint:restore': {
    request: LessonCheckpointRestoreRequestSchema,
    response: staticResponse(
      VersionedRequestSchema(
        z
          .object({
            state: LessonPlayerStateSchema,
            updatedAt: z.iso.datetime(),
          })
          .strict(),
      ),
    ),
  },
} as const;

export const IpcEventSchemas = {
  'tutor:stream': VersionedRequestSchema(TutorStreamEventSchema),
} as const;

export type IpcChannel = keyof typeof IpcContracts;
export type IpcRequest<C extends IpcChannel> = z.input<(typeof IpcContracts)[C]['request']>;
export type ParsedIpcRequest<C extends IpcChannel> = z.output<(typeof IpcContracts)[C]['request']>;

type IpcResponseSchema<T> = T extends (...args: infer _Arguments) => infer Schema
  ? Schema extends z.ZodType
    ? Schema
    : never
  : never;

export type IpcResponse<C extends IpcChannel> = z.output<
  IpcResponseSchema<(typeof IpcContracts)[C]['response']>
>;
export type IpcEventName = keyof typeof IpcEventSchemas;
export type IpcEventPayload<C extends IpcEventName> = z.output<(typeof IpcEventSchemas)[C]>;

export const validateIpcRequest = <C extends IpcChannel>(
  channel: C,
  input: unknown,
): ParsedIpcRequest<C> => {
  if (channel === 'keys:set') {
    const result = KeySetEnvelopeSchema.safeParse(input);
    if (!result.success) {
      throw new Error(SAFE_KEY_INPUT_ERROR_MESSAGE);
    }

    return result.data as ParsedIpcRequest<C>;
  }

  const contract = IpcContracts[channel] as {
    request: z.ZodType;
  };
  return contract.request.parse(input) as ParsedIpcRequest<C>;
};

export const validateIpcResponse = <C extends IpcChannel>(
  channel: C,
  request: ParsedIpcRequest<C>,
  response: unknown,
): IpcResponse<C> => {
  const contract = IpcContracts[channel] as {
    response: ResponseSchemaFactory;
  };
  const result = contract.response(request).safeParse(response);
  if (!result.success) {
    const message =
      channel === 'keys:set' || channel === 'keys:remove' || channel === 'keys:test'
        ? 'The key operation response was invalid.'
        : 'The IPC response failed validation.';
    throw new Error(message);
  }

  return result.data as IpcResponse<C>;
};

export interface PreloadApi {
  getAppVersion(request: IpcRequest<'app:get-version'>): Promise<IpcResponse<'app:get-version'>>;
  checkForUpdates(request: IpcRequest<'updates:check'>): Promise<IpcResponse<'updates:check'>>;
  openUpdateUrl(request: IpcRequest<'updates:open-url'>): Promise<IpcResponse<'updates:open-url'>>;
  getUpdateStatus(request: IpcRequest<'updates:status'>): Promise<IpcResponse<'updates:status'>>;
  installUpdate(request: IpcRequest<'updates:install'>): Promise<IpcResponse<'updates:install'>>;
  getSpecPack(request: IpcRequest<'spec-pack:get'>): Promise<IpcResponse<'spec-pack:get'>>;
  saveSpecPack(request: IpcRequest<'spec-pack:save'>): Promise<IpcResponse<'spec-pack:save'>>;
  exportSpecPack(request: IpcRequest<'spec-pack:export'>): Promise<IpcResponse<'spec-pack:export'>>;
  getSettings(request: IpcRequest<'settings:get'>): Promise<IpcResponse<'settings:get'>>;
  updateSettings(request: IpcRequest<'settings:update'>): Promise<IpcResponse<'settings:update'>>;
  listModels(request: IpcRequest<'models:list'>): Promise<IpcResponse<'models:list'>>;
  getWorkspaceFolder(
    request: IpcRequest<'workspace:get-folder'>,
  ): Promise<IpcResponse<'workspace:get-folder'>>;
  chooseWorkspaceFolder(
    request: IpcRequest<'workspace:choose-folder'>,
  ): Promise<IpcResponse<'workspace:choose-folder'>>;
  clearWorkspaceFolder(
    request: IpcRequest<'workspace:clear-folder'>,
  ): Promise<IpcResponse<'workspace:clear-folder'>>;
  exportBackup(request: IpcRequest<'settings:export'>): Promise<IpcResponse<'settings:export'>>;
  importBackup(request: IpcRequest<'settings:import'>): Promise<IpcResponse<'settings:import'>>;
  setKey(request: IpcRequest<'keys:set'>): Promise<IpcResponse<'keys:set'>>;
  removeKey(request: IpcRequest<'keys:remove'>): Promise<IpcResponse<'keys:remove'>>;
  testKey(request: IpcRequest<'keys:test'>): Promise<IpcResponse<'keys:test'>>;
  sendTutorMessage(request: IpcRequest<'tutor:send'>): Promise<IpcResponse<'tutor:send'>>;
  cancelTutorRequest(request: IpcRequest<'tutor:cancel'>): Promise<IpcResponse<'tutor:cancel'>>;
  submitForScore(request: IpcRequest<'scorer:submit'>): Promise<IpcResponse<'scorer:submit'>>;
  getUsage(request: IpcRequest<'usage:get'>): Promise<IpcResponse<'usage:get'>>;
  listLessons(request: IpcRequest<'lessons:list'>): Promise<IpcResponse<'lessons:list'>>;
  getLesson(request: IpcRequest<'lessons:get'>): Promise<IpcResponse<'lessons:get'>>;
  getLessonScore(request: IpcRequest<'lesson-score:get'>): Promise<IpcResponse<'lesson-score:get'>>;
  getLessonAttempt(
    request: IpcRequest<'lesson-score:attempt'>,
  ): Promise<IpcResponse<'lesson-score:attempt'>>;
  listLessonScores(
    request: IpcRequest<'lesson-scores:list'>,
  ): Promise<IpcResponse<'lesson-scores:list'>>;
  getLessonState(request: IpcRequest<'lesson-state:get'>): Promise<IpcResponse<'lesson-state:get'>>;
  saveLessonState(
    request: IpcRequest<'lesson-state:save'>,
  ): Promise<IpcResponse<'lesson-state:save'>>;
  createLessonCheckpoint(
    request: IpcRequest<'lesson-checkpoint:create'>,
  ): Promise<IpcResponse<'lesson-checkpoint:create'>>;
  listLessonCheckpoints(
    request: IpcRequest<'lesson-checkpoints:list'>,
  ): Promise<IpcResponse<'lesson-checkpoints:list'>>;
  restoreLessonCheckpoint(
    request: IpcRequest<'lesson-checkpoint:restore'>,
  ): Promise<IpcResponse<'lesson-checkpoint:restore'>>;
  getLessonAudioStatus(
    request: IpcRequest<'lesson-audio:status'>,
  ): Promise<IpcResponse<'lesson-audio:status'>>;
  downloadLessonAudio(
    request: IpcRequest<'lesson-audio:download'>,
  ): Promise<IpcResponse<'lesson-audio:download'>>;
  cancelLessonAudioDownload(
    request: IpcRequest<'lesson-audio:cancel'>,
  ): Promise<IpcResponse<'lesson-audio:cancel'>>;
  removeLessonAudio(
    request: IpcRequest<'lesson-audio:remove'>,
  ): Promise<IpcResponse<'lesson-audio:remove'>>;
  getLessonAudioSentences(
    request: IpcRequest<'lesson-audio:sentences'>,
  ): Promise<IpcResponse<'lesson-audio:sentences'>>;
  speakLessonSentence(
    request: IpcRequest<'lesson-audio:speak'>,
  ): Promise<IpcResponse<'lesson-audio:speak'>>;
  getVoiceChatStatus(
    request: IpcRequest<'voice-chat:status'>,
  ): Promise<IpcResponse<'voice-chat:status'>>;
  downloadVoiceChat(
    request: IpcRequest<'voice-chat:download'>,
  ): Promise<IpcResponse<'voice-chat:download'>>;
  cancelVoiceChatDownload(
    request: IpcRequest<'voice-chat:cancel'>,
  ): Promise<IpcResponse<'voice-chat:cancel'>>;
  warmVoiceChat(request: IpcRequest<'voice-chat:warm'>): Promise<IpcResponse<'voice-chat:warm'>>;
  transcribeSpeech(
    request: IpcRequest<'voice-chat:transcribe'>,
  ): Promise<IpcResponse<'voice-chat:transcribe'>>;
  /** How likely speech is in each frame of sound. */
  hearSpeech(request: IpcRequest<'voice-chat:hear'>): Promise<IpcResponse<'voice-chat:hear'>>;
  /** How likely it is that the speaker has finished, not only paused. */
  hasFinishedSpeaking(
    request: IpcRequest<'voice-chat:finished'>,
  ): Promise<IpcResponse<'voice-chat:finished'>>;
  speakReply(request: IpcRequest<'voice-chat:speak'>): Promise<IpcResponse<'voice-chat:speak'>>;
  onTutorStream(listener: (event: IpcEventPayload<'tutor:stream'>) => void): () => void;
}

export type AiSettings = z.infer<typeof AiSettingsSchema>;
export type SettingsUpdateRequest = z.infer<typeof SettingsUpdateRequestSchema>;
export type KeySetRequest = z.infer<typeof KeySetRequestSchema>;
export type MaskedKey = z.infer<typeof MaskedKeySchema>;
export type KeyRemoveRequest = z.infer<typeof KeyRemoveRequestSchema>;
export type KeyTestRequest = z.infer<typeof KeyTestRequestSchema>;
export type KeyTestResponse = z.infer<typeof KeyTestResponseSchema>;
export type KeyTestDiagnosticCode = z.infer<typeof KeyTestDiagnosticCodeSchema>;
export type ScorerEvidence = z.infer<typeof ScorerEvidenceSchema>;
export type ScorerSubmitRequest = z.infer<typeof ScorerSubmitRequestSchema>;
export type ScorerSubmitResponseForRubric = z.output<
  ReturnType<typeof createScorerSubmitResponseSchemaForRubric>
>;
export type ScorerSubmitResponse = ScorerSubmitResponseForRubric;
