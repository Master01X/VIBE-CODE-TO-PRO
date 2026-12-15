import { z } from 'zod';
import {
  NonEmptyTextSchema,
  RequestIdSchema,
  SafeAiErrorSchema,
  SlugSchema,
  TutorModeSchema,
} from './common.js';
import { ToolConfigSchema, type Lesson } from './lesson.js';

export const MAX_TUTOR_IMAGES = 4;
export const MAX_TUTOR_IMAGE_BYTES = 2 * 1024 * 1024;
export const MAX_TUTOR_TOTAL_IMAGE_BYTES = 6 * 1024 * 1024;
const MAX_TUTOR_IMAGE_BASE64_LENGTH = Math.ceil(MAX_TUTOR_IMAGE_BYTES / 3) * 4;

const TutorImageSchema = z
  .object({
    mimeType: z.enum(['image/jpeg', 'image/png', 'image/webp']),
    dataBase64: z
      .string()
      .min(4)
      .max(MAX_TUTOR_IMAGE_BASE64_LENGTH)
      .regex(/^(?:[A-Za-z0-9+/]{4})*(?:[A-Za-z0-9+/]{2}==|[A-Za-z0-9+/]{3}=)?$/),
  })
  .strict()
  .superRefine((image, context) => {
    const padding = image.dataBase64.endsWith('==') ? 2 : image.dataBase64.endsWith('=') ? 1 : 0;
    const decodedBytes = (image.dataBase64.length / 4) * 3 - padding;
    if (decodedBytes > MAX_TUTOR_IMAGE_BYTES) {
      context.addIssue({
        code: 'custom',
        message: 'Tutor image exceeds the per-image size limit.',
        path: ['dataBase64'],
      });
    }
  });

export const TutorMessageSchema = z
  .object({
    id: RequestIdSchema,
    role: z.enum(['user', 'assistant']),
    mode: TutorModeSchema,
    content: z.string().min(1).max(20_000),
    createdAt: z.iso.datetime(),
  })
  .strict();

export const TutorLessonContextSchema = z
  .object({
    id: SlugSchema,
    week: z.number().int().positive(),
    day: z.number().int().positive(),
    title: NonEmptyTextSchema,
    learningObjectives: z.array(NonEmptyTextSchema).min(1).max(8),
    tool: ToolConfigSchema,
  })
  .strict();

export const buildTutorLessonContext = (
  lesson: Pick<Lesson, 'id' | 'week' | 'day' | 'title' | 'learningObjectives' | 'tool'>,
) =>
  TutorLessonContextSchema.parse({
    id: lesson.id,
    week: lesson.week,
    day: lesson.day,
    title: lesson.title,
    learningObjectives: lesson.learningObjectives,
    tool: lesson.tool,
  });

export const TutorAssistantMessageSchema = TutorMessageSchema.extend({
  role: z.literal('assistant'),
}).strict();

export const TutorSendRequestSchema = z
  .object({
    requestId: RequestIdSchema,
    lesson: TutorLessonContextSchema,
    mode: TutorModeSchema,
    message: z.string().min(1).max(20_000),
    history: z.array(TutorMessageSchema).max(100),
    workInProgress: z.string().max(100_000).optional(),
    /** The learner is talking: the reply is read aloud, so it must be short and plain. */
    spoken: z.literal(true).optional(),
    images: z.array(TutorImageSchema).max(MAX_TUTOR_IMAGES).optional(),
  })
  .strict()
  .superRefine((request, context) => {
    const totalBytes = (request.images ?? []).reduce((total, image) => {
      const padding = image.dataBase64.endsWith('==') ? 2 : image.dataBase64.endsWith('=') ? 1 : 0;
      return total + (image.dataBase64.length / 4) * 3 - padding;
    }, 0);

    if (totalBytes > MAX_TUTOR_TOTAL_IMAGE_BYTES) {
      context.addIssue({
        code: 'custom',
        message: 'Tutor image attachments exceed the total size limit.',
        path: ['images'],
      });
    }
  });

export const TutorCancelRequestSchema = z
  .object({
    requestId: RequestIdSchema,
  })
  .strict();

export const TutorStreamEventSchema = z.discriminatedUnion('type', [
  z
    .object({
      type: z.literal('chunk'),
      requestId: RequestIdSchema,
      chunk: z.string().min(1).max(20_000),
    })
    .strict(),
  z
    .object({
      type: z.literal('done'),
      requestId: RequestIdSchema,
      message: TutorAssistantMessageSchema,
    })
    .strict(),
  z
    .object({
      type: z.literal('error'),
      requestId: RequestIdSchema,
      error: SafeAiErrorSchema,
    })
    .strict(),
  z
    .object({
      type: z.literal('cancel'),
      requestId: RequestIdSchema,
    })
    .strict(),
]);

export const TutorSendResponseSchema = z
  .object({
    requestId: RequestIdSchema,
  })
  .strict();

export const TutorCancelResponseSchema = z
  .object({
    requestId: RequestIdSchema,
    cancelled: z.boolean(),
  })
  .strict();

export type TutorMessage = z.infer<typeof TutorMessageSchema>;
export type TutorAssistantMessage = z.infer<typeof TutorAssistantMessageSchema>;
export type TutorLessonContext = z.infer<typeof TutorLessonContextSchema>;
export type TutorSendRequest = z.infer<typeof TutorSendRequestSchema>;
export type TutorCancelRequest = z.infer<typeof TutorCancelRequestSchema>;
export type TutorStreamEvent = z.infer<typeof TutorStreamEventSchema>;
export type TutorSendResponse = z.infer<typeof TutorSendResponseSchema>;
export type TutorCancelResponse = z.infer<typeof TutorCancelResponseSchema>;
