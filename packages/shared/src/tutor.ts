import { z } from 'zod';
import {
  NonEmptyTextSchema,
  RequestIdSchema,
  SafeAiErrorSchema,
  SlugSchema,
  TutorModeSchema,
} from './common.js';
import { ToolConfigSchema } from './lesson.js';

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
  })
  .strict();

export const TutorCancelRequestSchema = z
  .object({
    requestId: RequestIdSchema,
  })
  .strict();

export const TutorStreamEventSchema = z.discriminatedUnion('type', [
  z
    .object({
      type: z.literal('delta'),
      requestId: RequestIdSchema,
      delta: z.string().min(1).max(20_000),
    })
    .strict(),
  z
    .object({
      type: z.literal('complete'),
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
]);

export const TutorSendResponseSchema = z
  .object({
    requestId: RequestIdSchema,
  })
  .strict();

export const TutorCancelResponseSchema = z
  .object({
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
