import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';
import type { LessonPlayerState, MarkdownLessonContent } from '@learn-to-vibe-code/shared';
import { LessonBrief } from './LessonBrief.js';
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
  checkpoints: [],
  checkpointError: null,
  lessonProgress: [],
  specPackContent: null,
  lessonProgressStatus: 'ready',
  lessonProgressError: null,
  refreshLessonProgress: vi.fn(),
  selectLesson: vi.fn().mockResolvedValue(true),
  retryCatalog: vi.fn(),
  updatePlayerState: vi.fn(),
  saveNow: vi.fn().mockResolvedValue(true),
  createCheckpoint: vi.fn().mockResolvedValue(true),
  restoreCheckpoint: vi.fn().mockResolvedValue(true),
};

describe('LessonBrief', () => {
  it('renders source-backed details and does not fabricate rubric values', () => {
    const markup = renderToStaticMarkup(<LessonBrief workspace={workspace} />);
    expect(markup).toContain('You&#x27;ll learn');
    expect(markup).toContain('Explain the core idea.');
    expect(markup).toContain('Done when');
    expect(markup).toContain('Micro-challenge');
    expect(markup).not.toContain('Rubric details are not included in this lesson content yet.');
    expect(markup).not.toContain('Scoring rubric');
    expect(markup).not.toContain('25%');
  });

  it('omits brief sections whose lesson content is missing', () => {
    const emptyWorkspace: LessonWorkspaceModel = {
      ...workspace,
      lesson: {
        ...lesson,
        learningObjectives: [],
        keyIdea: '',
        doneWhen: [],
        microChallenge: '',
      },
    };

    const markup = renderToStaticMarkup(<LessonBrief workspace={emptyWorkspace} />);

    expect(markup).not.toContain('You&#x27;ll learn');
    expect(markup).not.toContain('Key idea');
    expect(markup).not.toContain('Done when');
    expect(markup).not.toContain('Micro-challenge');
    expect(markup).not.toContain('No key idea is provided');
    expect(markup).not.toContain('This lesson does not include a done-when checklist.');
    expect(markup).not.toContain('No micro-challenge is provided');
  });
});
