import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';
import type { LessonPlayerState, MarkdownLessonContent } from '@learn-to-vibe-code/shared';
import { LessonBrief, LessonWorkspaceControls } from './LessonBrief.js';
import type { LessonWorkspaceModel } from './useLessonWorkspace.js';

const lesson = {
  id: 'week-1-day-1',
  week: 1,
  day: 1,
  title: 'The first lesson',
  estimatedMinutes: 45,
  learningObjectives: ['Explain the core idea.'],
  keyIdea: 'Practice makes progress.',
  doneWhen: [{ id: 'explain-core-idea', label: 'Explain the core idea.' }],
  microChallenge: 'Write one sentence.',
  sections: [{ id: 'first-step', kind: 'lesson', title: 'The core idea', markdown: 'Read this.' }],
} satisfies MarkdownLessonContent;

const state: LessonPlayerState = {
  activeLessonId: lesson.id,
  activeTab: 'lesson',
  activeSectionId: 'first-step',
  completedSectionIds: [],
};

const workspace: LessonWorkspaceModel = {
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
  playerState: state,
  loadStatus: 'ready',
  loadError: null,
  saveStatus: 'idle',
  saveError: null,
  updatedAt: null,
  checkpointCount: 0,
  checkpointError: null,
  selectLesson: vi.fn().mockResolvedValue(true),
  retryCatalog: vi.fn(),
  updatePlayerState: vi.fn(),
  saveNow: vi.fn().mockResolvedValue(true),
  createCheckpoint: vi.fn().mockResolvedValue(true),
};

describe('LessonBrief', () => {
  it('renders source-backed details and does not fabricate rubric values', () => {
    const markup = renderToStaticMarkup(<LessonBrief workspace={workspace} />);
    expect(markup).toContain('You&#x27;ll learn');
    expect(markup).toContain('Explain the core idea.');
    expect(markup).toContain('Done when');
    expect(markup).toContain('Micro-challenge');
    expect(markup).toContain('Rubric details are not included in this lesson content yet.');
    expect(markup).not.toContain('25%');
  });

  it('keeps lesson selection and checkpoints available from the Brief pane controls', () => {
    const markup = renderToStaticMarkup(<LessonWorkspaceControls workspace={workspace} />);

    expect(markup).toContain('aria-label="Choose a lesson"');
    expect(markup).toContain(`value="${lesson.id}"`);
    expect(markup).toContain(`title="${lesson.title}"`);
    expect(markup).toContain('Checkpoint (0)');
  });
});
