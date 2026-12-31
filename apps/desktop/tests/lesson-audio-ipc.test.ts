import { describe, expect, it, vi } from 'vitest';
import {
  IPC_SCHEMA_VERSION,
  sectionSpeech,
  type LessonAudioStatus,
  type MarkdownLessonContent,
} from '@learn-to-vibe-code/shared';
import {
  LESSON_AUDIO_NOT_INSTALLED_MESSAGE,
  createLessonAudioIpcHandlers,
} from '../main/lesson-audio-ipc.js';

const RENDERER_URL = 'file:///C:/app/renderer/index.html';
const trusted = { senderFrame: { url: RENDERER_URL } };
const TITLE = '1. The big idea';
const MARKDOWN = 'It predicts. It does not know.';
const lesson = {
  id: 'week-1-day-1',
  sections: [{ id: 'big-idea', kind: 'lesson', title: TITLE, markdown: MARKDOWN }],
} as unknown as MarkdownLessonContent;
const ready: LessonAudioStatus = {
  state: 'ready',
  downloadedBytes: 10,
  totalBytes: 10,
  error: null,
};

const createHarness = (installed = true, lessons: readonly MarkdownLessonContent[] = [lesson]) => {
  const engine = {
    synthesize: vi.fn(async () => ({ samples: new Float32Array([0, 0.5]), sampleRate: 24_000 })),
    stop: vi.fn(),
  };
  const store = {
    status: vi.fn(async () => ready),
    startDownload: vi.fn(async () => ready),
    cancelDownload: vi.fn(),
    remove: vi.fn(async () => undefined),
    isInstalled: vi.fn(async () => installed),
  };
  const handlers = createLessonAudioIpcHandlers({
    lessons,
    expectedRendererUrl: RENDERER_URL,
    store,
    engine,
  });
  return { handlers, engine, store };
};

const speak = (index: number) => ({
  schemaVersion: IPC_SCHEMA_VERSION,
  payload: {
    lessonId: 'week-1-day-1',
    sectionId: 'big-idea',
    index,
  },
});

describe('lesson audio IPC', () => {
  it('lists the spoken sentences for a lesson section', () => {
    const { handlers } = createHarness();
    const response = handlers.sentences(trusted, {
      schemaVersion: IPC_SCHEMA_VERSION,
      payload: { lessonId: 'week-1-day-1', sectionId: 'big-idea' },
    });
    expect(response.payload.sentences).toEqual(sectionSpeech(lesson.sections, 'big-idea'));
    expect(response.payload.sentences[0]).toBe('Step 1 of 1.');
    expect(response.payload.sentences.at(-1)).toBe(
      "That's the end of the last step, The big idea. Press Finish lesson when you're ready.",
    );
  });

  it('uses the selected step outro consistently for listing and synthesis', async () => {
    const nextLesson = {
      ...lesson,
      sections: [
        ...lesson.sections,
        { id: 'next-idea', kind: 'lesson', title: '2. Next idea', markdown: 'Keep going.' },
      ],
    } as unknown as MarkdownLessonContent;
    const { handlers, engine } = createHarness(true, [nextLesson]);
    const sentences = handlers.sentences(trusted, {
      schemaVersion: IPC_SCHEMA_VERSION,
      payload: {
        lessonId: 'week-1-day-1',
        sectionId: 'big-idea',
        stepOutroMode: 'ask',
      },
    });
    const outro = sentences.payload.sentences.at(-1);
    expect(outro).toBe(
      "That's the end of step 1, The big idea. Would you like to move on to the next step of the lesson, or should I read this step again?",
    );
    await handlers.speak(trusted, {
      schemaVersion: IPC_SCHEMA_VERSION,
      payload: {
        lessonId: 'week-1-day-1',
        sectionId: 'big-idea',
        stepOutroMode: 'ask',
        index: sentences.payload.sentences.length - 1,
      },
    });
    expect(engine.synthesize).toHaveBeenCalledWith(outro, 1);
  });

  it('voices lesson text from the main process and caches repeats', async () => {
    const { handlers, engine } = createHarness();

    const first = await handlers.speak(trusted, speak(2));
    await handlers.speak(trusted, speak(2));

    expect(engine.synthesize).toHaveBeenCalledTimes(1);
    expect(engine.synthesize).toHaveBeenCalledWith('It predicts.', 1);
    expect(new TextDecoder().decode(first.payload.wav.slice(0, 4))).toBe('RIFF');
  });

  it('refuses to speak before the voice is installed, or past the last sentence', async () => {
    await expect(createHarness(false).handlers.speak(trusted, speak(0))).rejects.toThrow(
      LESSON_AUDIO_NOT_INSTALLED_MESSAGE,
    );
    await expect(createHarness().handlers.speak(trusted, speak(9))).rejects.toThrow(
      'not available',
    );
  });

  it('rejects untrusted senders and stops the engine when the voice is removed', async () => {
    const { handlers, engine, store } = createHarness();
    await expect(
      handlers.speak({ senderFrame: { url: 'https://example.test/' } }, speak(0)),
    ).rejects.toThrow('Unauthorized IPC sender.');

    await handlers.remove(trusted, { schemaVersion: IPC_SCHEMA_VERSION, payload: {} });
    expect(engine.stop).toHaveBeenCalled();
    expect(store.remove).toHaveBeenCalled();
  });
});
