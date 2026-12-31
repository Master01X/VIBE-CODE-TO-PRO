// @vitest-environment jsdom

import { useState } from 'react';
import { act, cleanup, fireEvent, render, within } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  IPC_SCHEMA_VERSION,
  type LessonPlayerState,
  type MarkdownLessonContent,
} from '@learn-to-vibe-code/shared';
import { LessonPlayer } from './LessonPlayer.js';
import {
  DEFAULT_LESSON_VOICE_PREFERENCES,
  updateLessonVoicePreferences,
} from './lesson-voice-preferences.js';
import type { LessonWorkspaceModel } from './useLessonWorkspace.js';

interface FakeSource {
  onended: (() => void) | null;
  readonly connect: ReturnType<typeof vi.fn>;
  readonly start: ReturnType<typeof vi.fn>;
}

type LessonSpeechPayload = {
  readonly lessonId: string;
  readonly sectionId: string;
  readonly stepOutroMode: 'manual' | 'ask' | 'automatic';
  readonly index: number;
  readonly speed: number;
};

class FakeLessonAudioContext {
  static instances: FakeLessonAudioContext[] = [];
  state = 'running';
  currentTime = 0;
  readonly destination = {};
  readonly sources: FakeSource[] = [];
  readonly resume = vi.fn(async () => {});
  readonly close = vi.fn(async () => {
    this.state = 'closed';
  });

  constructor() {
    FakeLessonAudioContext.instances.push(this);
  }

  createGain() {
    return { gain: { value: 1, setTargetAtTime: vi.fn() }, connect: vi.fn() };
  }

  createBufferSource(): FakeSource {
    const source = { onended: null, connect: vi.fn(), start: vi.fn() };
    this.sources.push(source);
    return source;
  }

  decodeAudioData = vi.fn(async () => ({ duration: 0.2 }));
}

afterEach(() => {
  cleanup();
  FakeLessonAudioContext.instances = [];
  updateLessonVoicePreferences(DEFAULT_LESSON_VOICE_PREFERENCES, null);
  vi.unstubAllGlobals();
});

const lesson: MarkdownLessonContent = {
  id: 'week-1-day-1',
  week: 1,
  day: 1,
  title: 'The first lesson',
  estimatedMinutes: 45,
  learningObjectives: ['Explain the core idea.'],
  keyIdea: 'Practice makes progress.',
  doneWhen: [{ id: 'explain-core-idea', label: 'Explain the core idea.' }],
  microChallenge: 'Write one sentence.',
  sections: [
    { id: 'core-idea', kind: 'lesson', title: 'The core idea', markdown: 'Read this carefully.' },
    { id: 'second-idea', kind: 'lesson', title: '2. Second idea', markdown: 'Keep going.' },
    {
      id: 'practice',
      kind: 'practice',
      title: 'Practice task',
      markdown: '- **Build:** Try the task.',
    },
    {
      id: 'notes-template',
      kind: 'notes',
      title: 'Your notes template',
      markdown: '## Goal\n\n## Result',
    },
  ],
  quizQuestions: [
    {
      id: 'q-one',
      prompt: 'What is the core idea?',
      modelAnswer: 'Practice makes progress.',
    },
  ],
};

const initialState = (activeTab: LessonPlayerState['activeTab']): LessonPlayerState => ({
  activeLessonId: lesson.id,
  activeTab,
  activeSectionId: 'core-idea',
  completedSectionIds: [],
});

const createWorkspace = (
  playerState: LessonPlayerState,
  updatePlayerState: (state: LessonPlayerState) => void,
): LessonWorkspaceModel => ({
  catalog: [
    {
      id: lesson.id,
      week: lesson.week,
      day: lesson.day,
      title: lesson.title,
      estimatedMinutes: lesson.estimatedMinutes,
      learningObjectives: lesson.learningObjectives,
    },
  ],
  catalogStatus: 'ready',
  selectedLessonId: lesson.id,
  lesson,
  playerState,
  loadStatus: 'ready',
  loadError: null,
  saveStatus: 'idle',
  saveError: null,
  updatedAt: null,
  checkpointCount: 0,
  checkpoints: [],
  checkpointError: null,
  lessonProgress: [],
  specPackContent: null,
  lessonProgressStatus: 'ready',
  lessonProgressError: null,
  refreshLessonProgress: vi.fn(),
  selectLesson: vi.fn().mockResolvedValue(true),
  retryCatalog: vi.fn(),
  updatePlayerState,
  saveNow: vi.fn().mockResolvedValue(true),
  createCheckpoint: vi.fn().mockResolvedValue(true),
  restoreCheckpoint: vi.fn().mockResolvedValue(true),
});

const LessonPlayerHarness = ({ activeTab }: { activeTab: LessonPlayerState['activeTab'] }) => {
  const [state, setState] = useState(initialState(activeTab));
  return <LessonPlayer workspace={createWorkspace(state, setState)} />;
};

describe('LessonPlayer editor interactions', () => {
  it('opens the Spec Pack tools a lesson teaches or names', () => {
    const toolLesson: MarkdownLessonContent = {
      ...lesson,
      id: 'week-4-day-2',
      week: 4,
      day: 2,
      sections: [
        {
          id: 'core-idea',
          kind: 'lesson',
          title: 'The PRD',
          markdown: 'Bring your answers from the Idea to Spec Pipeline. Later: the MVP Cutter.',
        },
      ],
    };
    const onOpenSpecPackTool = vi.fn();
    const workspace = {
      ...createWorkspace({ ...initialState('lesson'), activeLessonId: toolLesson.id }, vi.fn()),
      lesson: toolLesson,
    };
    const { getByRole } = render(
      <LessonPlayer workspace={workspace} onOpenSpecPackTool={onOpenSpecPackTool} />,
    );
    const tools = within(getByRole('navigation', { name: 'Spec Pack tools for this lesson' }));

    expect(tools.getAllByRole('button').map((button) => button.textContent)).toEqual([
      '🔒 Practise: One-page PRD Builder · 3 rounds',
      '🔒 Practise: Idea to Spec Pipeline · 3 rounds',
    ]);
    fireEvent.click(tools.getByRole('button', { name: /Idea to Spec/ }));
    expect(onOpenSpecPackTool).toHaveBeenCalledExactlyOnceWith(
      'idea-to-spec',
      expect.objectContaining({ lessonId: 'week-4-day-2' }),
    );
  });

  it('starts three practice rounds for a tool that is a lab', () => {
    const labLesson: MarkdownLessonContent = {
      ...lesson,
      id: 'week-1-day-4',
      week: 1,
      day: 4,
      title: 'Hallucinations',
    };
    const onOpenSpecPackTool = vi.fn();
    const workspace = {
      ...createWorkspace({ ...initialState('lesson'), activeLessonId: labLesson.id }, vi.fn()),
      lesson: labLesson,
    };
    const { container } = render(
      <LessonPlayer workspace={workspace} onOpenSpecPackTool={onOpenSpecPackTool} />,
    );
    const button = within(
      within(container).getByRole('navigation', { name: 'Spec Pack tools for this lesson' }),
    ).getByRole('button');

    expect(button.textContent).toBe('🔒 Practise: Hallucination Spotter · 3 rounds');
    fireEvent.click(button);
    expect(onOpenSpecPackTool).toHaveBeenCalledExactlyOnceWith('hallucination-spotter', {
      lessonId: 'week-1-day-4',
      lessonTitle: 'Week 1 · Day 4: Hallucinations',
      sectionId: 'core-idea',
    });
  });

  it('updates practice word count and keeps the scoring button compact', () => {
    const { container } = render(<LessonPlayerHarness activeTab="practice" />);
    const panel = within(container.querySelector('#lesson-panel-practice') as HTMLElement);

    expect(panel.getByText('0 words')).toBeTruthy();
    fireEvent.change(panel.getByRole('textbox', { name: 'Your answer' }), {
      target: { value: 'Plan the work clearly.' },
    });
    expect(panel.getByText('4 words')).toBeTruthy();
    expect(panel.getByText('1 of 1 answered')).toBeTruthy();

    fireEvent.click(panel.getByRole('button', { name: 'Check answers' }));
    const submit = panel.getByRole('button', { name: 'Submit for scoring' });
    expect(submit.classList.contains('lesson-score-submit')).toBe(true);
    expect(submit.classList.contains('w100')).toBe(false);
  });

  it('updates the Quiz answered count and reveals the model answer', () => {
    const { container } = render(<LessonPlayerHarness activeTab="quiz" />);
    const panel = within(container.querySelector('#lesson-panel-quiz') as HTMLElement);

    // The answered count lives once, in the tab bar status (not repeated in the quiz card).
    const status = () => container.querySelector('.lesson-tab-status')?.textContent;
    expect(status()).toBe('0 of 1 answered');
    expect(panel.queryByText('0 of 1 answered')).toBeNull();
    fireEvent.change(panel.getByRole('textbox', { name: 'Your answer' }), {
      target: { value: 'Practice makes progress.' },
    });
    expect(status()).toBe('1 of 1 answered');

    fireEvent.click(panel.getByRole('button', { name: 'Reveal model answer' }));
    expect(panel.getByText('Model answer')).toBeTruthy();
    expect(
      within(container.querySelector('.lesson-model-answer') as HTMLElement).getByText(
        'Practice makes progress.',
      ),
    ).toBeTruthy();
  });

  it('updates Notes word count and inserts an available template only while empty', () => {
    const { container } = render(<LessonPlayerHarness activeTab="notes" />);
    const panel = within(container.querySelector('#lesson-panel-notes') as HTMLElement);

    expect(panel.getByText('0 words')).toBeTruthy();
    fireEvent.click(panel.getByRole('button', { name: 'Insert template' }));
    const notes = panel.getByRole('textbox', { name: 'Your notes' });
    expect((notes as HTMLTextAreaElement).value).toBe('## Goal\n\n## Result');
    expect(panel.queryByRole('button', { name: 'Insert template' })).toBeNull();

    fireEvent.change(notes, { target: { value: 'One note, then another.' } });
    expect(panel.getByText('4 words')).toBeTruthy();
  });

  it('asks at the step end, then reads the next step without repeating a transition', async () => {
    vi.stubGlobal('AudioContext', FakeLessonAudioContext);
    updateLessonVoicePreferences({ autoAdvance: true, autoAdvanceMode: 'ask' }, null);
    const systemSpeak = vi.fn();
    vi.stubGlobal('speechSynthesis', {
      speak: systemSpeak,
      cancel: vi.fn(),
      pause: vi.fn(),
      resume: vi.fn(),
      getVoices: () => [],
    });
    const speechRequests: LessonSpeechPayload[] = [];
    const sentenceRequests: Array<'manual' | 'ask' | 'automatic'> = [];
    const speakLessonSentence = vi.fn(async (request: { payload: LessonSpeechPayload }) => {
      speechRequests.push(request.payload);
      return {
        schemaVersion: IPC_SCHEMA_VERSION,
        payload: { wav: new Uint8Array([82, 73, 70, 70]) },
      };
    });
    Object.assign(window, {
      learnToVibeCode: {
        getLessonAudioSentences: vi.fn(
          async (request: { payload: { stepOutroMode: 'manual' | 'ask' | 'automatic' } }) => {
            sentenceRequests.push(request.payload.stepOutroMode);
            return {
              schemaVersion: IPC_SCHEMA_VERSION,
              payload: { sentences: ['A lesson sentence.'] },
            };
          },
        ),
        getLessonAudioStatus: vi.fn(async () => ({
          schemaVersion: 1,
          payload: { state: 'ready', downloadedBytes: 1, totalBytes: 1, error: null },
        })),
        speakLessonSentence,
      },
    });

    const { container } = render(<LessonPlayerHarness activeTab="lesson" />);
    const panel = within(container);
    await act(async () => {
      fireEvent.click(panel.getByRole('button', { name: /Listen/ }));
    });
    const audio = (index = 0) => FakeLessonAudioContext.instances[index]!;
    await vi.waitFor(() => expect(audio().sources).toHaveLength(1));
    await act(async () => {
      audio().sources[0]!.onended?.();
    });

    await vi.waitFor(() =>
      expect(panel.getByRole('button', { name: 'Continue to next step' })).toBeTruthy(),
    );
    expect(panel.getByRole('button', { name: 'Read this step again' })).toBeTruthy();

    await act(async () => {
      fireEvent.click(panel.getByRole('button', { name: 'Read this step again' }));
    });
    await vi.waitFor(() => expect(audio(1).sources).toHaveLength(1));
    await act(async () => {
      audio(1).sources[0]!.onended?.();
    });
    await vi.waitFor(() =>
      expect(panel.getByRole('button', { name: 'Continue to next step' })).toBeTruthy(),
    );

    await act(async () => {
      fireEvent.click(panel.getByRole('button', { name: 'Continue to next step' }));
    });
    await vi.waitFor(() =>
      expect(
        speechRequests.some(
          (payload) => payload.sectionId === 'second-idea' && payload.index === 0,
        ),
      ).toBe(true),
    );
    expect(sentenceRequests).toContain('ask');
    expect(
      speechRequests.some(
        (payload) => payload.sectionId === 'second-idea' && payload.stepOutroMode === 'manual',
      ),
    ).toBe(true);
    expect(systemSpeak).not.toHaveBeenCalled();
  });

  it('announces automatic advance at the step end and starts the next step without asking', async () => {
    vi.stubGlobal('AudioContext', FakeLessonAudioContext);
    updateLessonVoicePreferences({ autoAdvance: true, autoAdvanceMode: 'automatic' }, null);
    const speechRequests: LessonSpeechPayload[] = [];
    const sentenceRequests: Array<'manual' | 'ask' | 'automatic'> = [];
    const speakLessonSentence = vi.fn(async (request: { payload: LessonSpeechPayload }) => {
      speechRequests.push(request.payload);
      return {
        schemaVersion: IPC_SCHEMA_VERSION,
        payload: { wav: new Uint8Array([82, 73, 70, 70]) },
      };
    });
    const getLessonAudioSentences = vi.fn(
      async (request: {
        payload: { sectionId: string; stepOutroMode: 'manual' | 'ask' | 'automatic' };
      }) => {
        sentenceRequests.push(request.payload.stepOutroMode);
        return {
          schemaVersion: IPC_SCHEMA_VERSION,
          payload: {
            sentences:
              request.payload.sectionId === 'core-idea'
                ? ['Step 1 of 2.', 'Core idea.', "That's the end. Moving to the next step now."]
                : ['Step 2 of 2.', 'Second idea.'],
          },
        };
      },
    );
    Object.assign(window, {
      learnToVibeCode: {
        getLessonAudioSentences,
        getLessonAudioStatus: vi.fn(async () => ({
          schemaVersion: IPC_SCHEMA_VERSION,
          payload: { state: 'ready', downloadedBytes: 1, totalBytes: 1, error: null },
        })),
        speakLessonSentence,
      },
    });

    const { container } = render(<LessonPlayerHarness activeTab="lesson" />);
    const panel = within(container);
    await act(async () => {
      fireEvent.click(panel.getByRole('button', { name: /Listen/ }));
    });
    const firstAudio = FakeLessonAudioContext.instances[0]!;
    await vi.waitFor(() => expect(firstAudio.sources).toHaveLength(3));
    for (const source of firstAudio.sources) {
      await act(async () => {
        source.onended?.();
      });
    }

    await vi.waitFor(() =>
      expect(
        getLessonAudioSentences.mock.calls.some(
          ([request]) => request.payload.sectionId === 'second-idea',
        ),
      ).toBe(true),
    );
    expect(sentenceRequests).toContain('automatic');
    expect(panel.queryByRole('button', { name: 'Continue to next step' })).toBeNull();
    expect(
      speechRequests.some((payload) => payload.sectionId === 'second-idea' && payload.index === 0),
    ).toBe(true);
  });
});
