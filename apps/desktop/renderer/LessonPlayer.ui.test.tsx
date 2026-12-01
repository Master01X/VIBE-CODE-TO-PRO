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
  it('lists every step and jumps to a step without marking it complete', () => {
    const { container } = render(<LessonPlayerHarness activeTab="lesson" />);
    const stepper = within(container.querySelector('.lesson-stepper') as HTMLElement);

    expect(stepper.getAllByRole('button')).toHaveLength(2);
    expect(
      stepper.getByRole('button', { name: /The core idea/ }).getAttribute('aria-current'),
    ).toBe('step');

    fireEvent.click(stepper.getByRole('button', { name: /Second idea/ }));

    expect(within(container).getByRole('heading', { name: 'Second idea' })).toBeTruthy();
    expect(stepper.getByRole('button', { name: /Second idea/ }).getAttribute('aria-current')).toBe(
      'step',
    );
    expect(container.querySelector('.lesson-stepper-item.done')).toBeNull();
    expect(
      within(container)
        .getByRole('progressbar', { name: 'Lesson progress' })
        .getAttribute('aria-valuenow'),
    ).toBe('0');
  });

  it('updates practice word count and keeps the scoring button compact', () => {
    const { container } = render(<LessonPlayerHarness activeTab="practice" />);
    const panel = within(container.querySelector('#lesson-panel-practice') as HTMLElement);

    expect(panel.getByText('0 words')).toBeTruthy();
    const notes = panel.getByRole('textbox', { name: 'Your practice notes' });
    fireEvent.change(notes, { target: { value: 'Plan the work clearly.' } });

    expect(panel.getByText('4 words')).toBeTruthy();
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
