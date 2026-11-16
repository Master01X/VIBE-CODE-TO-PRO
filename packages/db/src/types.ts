import type { Lesson, LessonPlayerState, Score, TutorMessage } from '@learn-to-vibe-code/shared';

export type JsonValue =
  null | boolean | number | string | JsonValue[] | { [key: string]: JsonValue };

export interface User {
  id: string;
  displayName: string;
  createdAt: string;
  updatedAt: string;
}

export interface Course {
  id: string;
  title: string;
  version: string;
  createdAt: string;
  updatedAt: string;
}

export interface Phase {
  id: string;
  courseId: string;
  title: string;
  position: number;
  createdAt: string;
  updatedAt: string;
}

export interface StoredLesson {
  phaseId: string;
  position: number;
  lesson: Lesson;
  createdAt: string;
  updatedAt: string;
}

export interface ToolSession {
  id: string;
  userId: string;
  lessonId: string;
  status: 'active' | 'completed';
  state: JsonValue;
  createdAt: string;
  updatedAt: string;
}

export interface Checkpoint {
  id: string;
  toolSessionId: string;
  sequence: number;
  label: string;
  content: JsonValue;
  createdAt: string;
}

export interface LessonPlayerStateRecord {
  lessonId: string;
  state: LessonPlayerState;
  updatedAt: string;
}

export interface LessonPlayerCheckpoint {
  id: string;
  lessonId: string;
  sequence: number;
  state: LessonPlayerState;
  createdAt: string;
}

export interface Submission {
  id: string;
  userId: string;
  lessonId: string;
  toolSessionId: string | null;
  content: string;
  createdAt: string;
}

export interface StoredScore {
  id: string;
  submissionId: string;
  score: Score;
  createdAt: string;
}

export interface AiMessage {
  id: string;
  userId: string;
  lessonId: string;
  message: TutorMessage;
}

export interface SpecPack {
  id: string;
  userId: string;
  courseId: string;
  version: number;
  content: JsonValue;
  createdAt: string;
  updatedAt: string;
}

export interface Achievement {
  id: string;
  userId: string;
  code: string;
  title: string;
  metadata: JsonValue;
  earnedAt: string;
}

export interface UserInput {
  id?: string;
  displayName: string;
}

export interface CourseInput {
  id?: string;
  title: string;
  version: string;
}

export interface PhaseInput {
  id?: string;
  courseId: string;
  title: string;
  position: number;
}

export interface LessonInput {
  phaseId: string;
  position: number;
  lesson: Lesson;
}

export interface ToolSessionInput {
  id?: string;
  userId: string;
  lessonId: string;
  state?: JsonValue;
}

export interface CheckpointInput {
  id?: string;
  toolSessionId: string;
  sequence: number;
  label: string;
  content: JsonValue;
}

export interface LessonPlayerStateInput {
  lessonId: string;
  state: LessonPlayerState;
}

export type LessonPlayerCheckpointInput = LessonPlayerStateInput;

export interface SubmissionInput {
  id?: string;
  userId: string;
  lessonId: string;
  toolSessionId?: string | null;
  content: string;
}

export interface ScoreInput {
  id?: string;
  submissionId: string;
  score: Score;
}

export interface AiMessageInput {
  id?: string;
  userId: string;
  lessonId: string;
  message: TutorMessage;
}

export interface SpecPackInput {
  id?: string;
  userId: string;
  courseId: string;
  version: number;
  content: JsonValue;
}

export interface AchievementInput {
  id?: string;
  userId: string;
  code: string;
  title: string;
  metadata?: JsonValue;
}
