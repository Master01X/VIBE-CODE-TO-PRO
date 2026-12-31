import {
  IPC_SCHEMA_VERSION,
  sectionSpeech,
  validateIpcRequest,
  validateIpcResponse,
  type IpcResponse,
  type LessonAudioStatus,
  type MarkdownLessonContent,
} from '@learn-to-vibe-code/shared';
import { isTrustedRendererUrl } from './security.js';
import { encodeWav, type SynthesizedSpeech } from './lesson-voice-engine.js';

export const LESSON_AUDIO_NOT_INSTALLED_MESSAGE = 'The lesson voice is not downloaded yet.';
const CACHE_LIMIT = 60;

export interface LessonAudioSenderEvent {
  readonly senderFrame?: { readonly url?: string } | null;
}

export interface LessonAudioIpcDependencies {
  readonly lessons: readonly MarkdownLessonContent[];
  readonly expectedRendererUrl: string;
  readonly store: {
    status(): Promise<LessonAudioStatus>;
    startDownload(): Promise<LessonAudioStatus>;
    cancelDownload(): void;
    remove(): Promise<void>;
    isInstalled(): Promise<boolean>;
  };
  readonly engine: {
    synthesize(text: string, speed?: number): Promise<SynthesizedSpeech>;
    stop(): void;
  };
  readonly onRemove?: () => Promise<void>;
}

/**
 * The renderer names a lesson section and a sentence number; the text itself always comes
 * from the lesson files in the main process, so the voice only ever reads course content.
 */
export const createLessonAudioIpcHandlers = (dependencies: LessonAudioIpcDependencies) => {
  const cache = new Map<string, Uint8Array>();

  const assertAuthorized = (event: LessonAudioSenderEvent): void => {
    if (!isTrustedRendererUrl(event.senderFrame?.url, dependencies.expectedRendererUrl)) {
      throw new Error('Unauthorized IPC sender.');
    }
  };

  const sentencesFor = (
    lessonId: string,
    sectionId: string,
    stepOutroMode: 'manual' | 'ask' | 'automatic' = 'manual',
  ): string[] => {
    const lesson = dependencies.lessons.find((item) => item.id === lessonId);
    if (!lesson?.sections.some((item) => item.id === sectionId)) {
      throw new Error('The requested lesson section is not available.');
    }
    return sectionSpeech(lesson.sections, sectionId, { stepOutroMode });
  };

  const statusResponse = <
    C extends
      | 'lesson-audio:status'
      | 'lesson-audio:download'
      | 'lesson-audio:cancel'
      | 'lesson-audio:remove',
  >(
    channel: C,
    request: ReturnType<typeof validateIpcRequest<C>>,
    status: LessonAudioStatus,
  ): IpcResponse<C> =>
    validateIpcResponse(channel, request, { schemaVersion: IPC_SCHEMA_VERSION, payload: status });

  return {
    async status(event: LessonAudioSenderEvent, input: unknown) {
      assertAuthorized(event);
      const request = validateIpcRequest('lesson-audio:status', input);
      return statusResponse('lesson-audio:status', request, await dependencies.store.status());
    },

    async download(event: LessonAudioSenderEvent, input: unknown) {
      assertAuthorized(event);
      const request = validateIpcRequest('lesson-audio:download', input);
      return statusResponse(
        'lesson-audio:download',
        request,
        await dependencies.store.startDownload(),
      );
    },

    async cancel(event: LessonAudioSenderEvent, input: unknown) {
      assertAuthorized(event);
      const request = validateIpcRequest('lesson-audio:cancel', input);
      dependencies.store.cancelDownload();
      return statusResponse('lesson-audio:cancel', request, await dependencies.store.status());
    },

    async remove(event: LessonAudioSenderEvent, input: unknown) {
      assertAuthorized(event);
      const request = validateIpcRequest('lesson-audio:remove', input);
      dependencies.engine.stop();
      cache.clear();
      await dependencies.store.remove();
      await dependencies.onRemove?.();
      return statusResponse('lesson-audio:remove', request, await dependencies.store.status());
    },

    sentences(
      event: LessonAudioSenderEvent,
      input: unknown,
    ): IpcResponse<'lesson-audio:sentences'> {
      assertAuthorized(event);
      const request = validateIpcRequest('lesson-audio:sentences', input);
      const { lessonId, sectionId, stepOutroMode } = request.payload;
      return validateIpcResponse('lesson-audio:sentences', request, {
        schemaVersion: IPC_SCHEMA_VERSION,
        payload: { sentences: sentencesFor(lessonId, sectionId, stepOutroMode) },
      });
    },

    async speak(
      event: LessonAudioSenderEvent,
      input: unknown,
    ): Promise<IpcResponse<'lesson-audio:speak'>> {
      assertAuthorized(event);
      const request = validateIpcRequest('lesson-audio:speak', input);
      const { lessonId, sectionId, stepOutroMode, index, speed } = request.payload;
      const text = sentencesFor(lessonId, sectionId, stepOutroMode)[index];
      if (text === undefined) throw new Error('The requested sentence is not available.');
      if (!(await dependencies.store.isInstalled())) {
        throw new Error(LESSON_AUDIO_NOT_INSTALLED_MESSAGE);
      }

      const key = `${lessonId}/${sectionId}/${stepOutroMode}/${index}@${speed}`;
      let wav = cache.get(key);
      if (wav) {
        cache.delete(key);
      } else {
        wav = encodeWav(await dependencies.engine.synthesize(text, speed));
        if (cache.size >= CACHE_LIMIT) cache.delete(cache.keys().next().value!);
      }
      cache.set(key, wav);
      return validateIpcResponse('lesson-audio:speak', request, {
        schemaVersion: IPC_SCHEMA_VERSION,
        payload: { wav },
      });
    },
  };
};
