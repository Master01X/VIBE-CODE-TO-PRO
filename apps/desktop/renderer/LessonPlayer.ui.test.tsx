// @vitest-environment jsdom

import { useState } from 'react';
import { fireEvent, render, within } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import type { LessonPlayerState, MarkdownLessonContent } from '@learn-to-vibe-code/shared';
import { LessonPlayer } from './LessonPlayer.js';
import type { LessonWorkspaceModel } from './useLessonWorkspace.js';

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
    // The answer box starts collapsed so the tasks get the room.
    expect(panel.queryByRole('textbox', { name: 'Your answers' })).toBeNull();
    fireEvent.click(panel.getByRole('button', { name: 'Write answers' }));
    const notes = panel.getByRole('textbox', { name: 'Your answers' });
    fireEvent.change(notes, { target: { value: 'Plan the work clearly.' } });

    expect(panel.getByText('4 words')).toBeTruthy();
    fireEvent.click(panel.getByRole('button', { name: 'Hide answers' }));
    expect(panel.queryByRole('textbox', { name: 'Your answers' })).toBeNull();
    expect(panel.getByRole('button', { name: 'Edit answers' })).toBeTruthy();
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
});
