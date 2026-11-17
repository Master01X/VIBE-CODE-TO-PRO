import { TutorMessageSchema, type TutorMessage } from '@learn-to-vibe-code/shared';

export const MAX_SAVED_TUTOR_MESSAGES = 100;
const storageKey = 'learn-to-vibe-code:tutor-history:v1';

type TutorHistoryStorage = Pick<Storage, 'getItem' | 'setItem' | 'removeItem'>;

export interface TutorHistoryResult {
  readonly messages: TutorMessage[];
  readonly error: string | null;
}

const resolveStorage = (
  storage?: TutorHistoryStorage | null,
): { storage: TutorHistoryStorage | null; error: string | null } => {
  if (storage !== undefined) return { storage, error: null };
  try {
    return {
      storage: typeof window === 'undefined' ? null : window.localStorage,
      error: null,
    };
  } catch {
    return { storage: null, error: 'Tutor conversation storage could not be accessed.' };
  }
};

const lessonStorageKey = (lessonId: string): string =>
  `${storageKey}:${encodeURIComponent(lessonId)}`;

export const readTutorHistory = (
  lessonId: string,
  storage?: TutorHistoryStorage | null,
): TutorHistoryResult => {
  const resolved = resolveStorage(storage);
  if (resolved.error) return { messages: [], error: resolved.error };
  if (resolved.storage === null) return { messages: [], error: null };

  try {
    const stored = resolved.storage.getItem(lessonStorageKey(lessonId));
    if (stored === null) return { messages: [], error: null };

    const parsed: unknown = JSON.parse(stored);
    if (!Array.isArray(parsed)) {
      return { messages: [], error: 'Saved Tutor conversation is invalid.' };
    }
    const messages: TutorMessage[] = [];
    for (const message of parsed) {
      const result = TutorMessageSchema.safeParse(message);
      if (!result.success) {
        return { messages: [], error: 'Saved Tutor conversation is invalid.' };
      }
      messages.push(result.data);
    }

    return {
      messages: messages.slice(-MAX_SAVED_TUTOR_MESSAGES),
      error: null,
    };
  } catch {
    return { messages: [], error: 'Saved Tutor conversation could not be read.' };
  }
};

export const writeTutorHistory = (
  lessonId: string,
  messages: readonly TutorMessage[],
  storage?: TutorHistoryStorage | null,
): string | null => {
  const resolved = resolveStorage(storage);
  if (resolved.error) return resolved.error;
  if (resolved.storage === null) return null;

  const existing = readTutorHistory(lessonId, resolved.storage);
  if (existing.error) return existing.error;

  const recentMessages = messages.slice(-MAX_SAVED_TUTOR_MESSAGES);
  if (!recentMessages.every((message) => TutorMessageSchema.safeParse(message).success)) {
    return 'Tutor conversation could not be saved because a message is invalid.';
  }

  try {
    resolved.storage.setItem(lessonStorageKey(lessonId), JSON.stringify(recentMessages));
    return null;
  } catch {
    return 'Tutor conversation could not be saved on this device.';
  }
};

export const clearTutorHistory = (
  lessonId: string,
  storage?: TutorHistoryStorage | null,
): string | null => {
  const resolved = resolveStorage(storage);
  if (resolved.error) return resolved.error;
  if (resolved.storage === null) return null;

  try {
    resolved.storage.removeItem(lessonStorageKey(lessonId));
    return null;
  } catch {
    return 'Saved Tutor conversation could not be cleared.';
  }
};
