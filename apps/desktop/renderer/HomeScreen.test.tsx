// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { MarkdownLessonCatalogEntry, MarkdownLessonContent } from '@learn-to-vibe-code/shared';
import { HomeScreen } from './HomeScreen.js';
import type { LessonProgressEntry } from './lesson-progress.js';
import type { LessonWorkspaceModel } from './useLessonWorkspace.js';

const catalog: MarkdownLessonCatalogEntry[] = [
  {
    id: 'week-1-day-1',
    week: 1,
    day: 1,
    title: 'Start with a clear question',
    estimatedMinutes: 30,
    learningObjectives: [],
  },
  {
    id: 'week-1-day-2',
    week: 1,
    day: 2,
    title: 'Give the model useful context',
    estimatedMinutes: 45,
    learningObjectives: [],
  },
  {
    id: 'week-1-day-7',
    week: 1,
    day: 7,
    title: 'Check the result',
    estimatedMinutes: 35,
    learningObjectives: [],
  },
  {
    id: 'week-4-day-1',
    week: 4,
    day: 1,
    title: 'Define done before coding',
    estimatedMinutes: 40,
    learningObjectives: [],
  },
  {
    id: 'week-1-day-2-optional',
    week: 1,
    day: 2,
    title: 'Optional: Explore another prompt',
    estimatedMinutes: 20,
    learningObjectives: [],
  },
];

const lessonContent: MarkdownLessonContent = {
  id: 'week-1-day-2',
  week: 1,
  day: 2,
  title: 'Give the model useful context',
  estimatedMinutes: 45,
  learningObjectives: ['Add relevant context.'],
  sections: [
    { id: 'context', kind: 'lesson', title: 'Context', markdown: 'Add useful context.' },
    { id: 'constraints', kind: 'lesson', title: 'Constraints', markdown: 'Set clear limits.' },
  ],
};

const availableProgress: LessonProgressEntry[] = [
  {
    lessonId: 'week-1-day-1',
    locked: false,
    passed: false,
    bestScore: null,
    attempts: 0,
    note: '',
  },
  {
    lessonId: 'week-1-day-2',
    locked: true,
    passed: false,
    bestScore: null,
    attempts: 0,
    note: '',
  },
  {
    lessonId: 'week-1-day-7',
    locked: true,
    passed: false,
    bestScore: null,
    attempts: 0,
    note: '',
  },
  {
    lessonId: 'week-4-day-1',
    locked: true,
    passed: false,
    bestScore: null,
    attempts: 0,
    note: '',
  },
  {
    lessonId: 'week-1-day-2-optional',
    locked: true,
    passed: false,
    bestScore: null,
    attempts: 0,
    note: '',
  },
];

const createWorkspace = (overrides: Partial<LessonWorkspaceModel> = {}): LessonWorkspaceModel => ({
  catalog,
  catalogStatus: 'ready',
  selectedLessonId: 'week-1-day-1',
  lesson: null,
  playerState: null,
  loadStatus: 'ready',
  loadError: null,
  saveStatus: 'idle',
  saveError: null,
  updatedAt: null,
  checkpointCount: 0,
  checkpoints: [],
  checkpointError: null,
  lessonProgress: availableProgress,
  specPackContent: null,
  lessonProgressStatus: 'ready',
  lessonProgressError: null,
  refreshLessonProgress: vi.fn(),
  selectLesson: vi.fn(async () => true),
  retryCatalog: vi.fn(),
  updatePlayerState: vi.fn(),
  saveNow: vi.fn(async () => true),
  createCheckpoint: vi.fn(async () => true),
  restoreCheckpoint: vi.fn(async () => true),
  ...overrides,
});

const handlers = () => ({
  onOpenWorkspace: vi.fn(),
  onOpenCurriculum: vi.fn(),
  onOpenTools: vi.fn(),
  onOpenTool: vi.fn(),
  onOpenLesson: vi.fn(),
  onOpenSpecPack: vi.fn(),
});

const renderHome = (workspace: LessonWorkspaceModel, actions = handlers()) => ({
  ...actions,
  ...render(
    <HomeScreen
      workspace={workspace}
      onOpenWorkspace={actions.onOpenWorkspace}
      onOpenCurriculum={actions.onOpenCurriculum}
      onOpenTools={actions.onOpenTools}
      onOpenTool={actions.onOpenTool}
      onOpenLesson={actions.onOpenLesson}
      onOpenSpecPack={actions.onOpenSpecPack}
    />,
  ),
});

beforeEach(() => localStorage.clear());
afterEach(cleanup);

describe('Home dashboard', () => {
  it('shows a real zero-progress state that points to the first step', () => {
    renderHome(createWorkspace());

    expect(screen.getByText('0 / 4')).toBeTruthy();
    expect(screen.getByText('0 / 6')).toBeTruthy();
    expect(screen.getByText('0 / 0')).toBeTruthy();
    expect(screen.getByText('0 / 10')).toBeTruthy();
    expect(screen.getByText('Your first passed lesson starts the ring.')).toBeTruthy();
    expect(screen.getByText('Pass your first lesson to unlock a tool.')).toBeTruthy();
    expect(screen.getByText('Pass a linked lesson to unlock field tips.')).toBeTruthy();
    expect(screen.getByText('Save your first phase output in Spec Pack.')).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Open Start with a clear question' })).toBeTruthy();
    expect(screen.getByRole('img', { name: /Progress by week/ })).toBeTruthy();
    expect(screen.getByRole('img', { name: /No passed lesson scores yet/ })).toBeTruthy();
  });

  it('renders populated progress, current sections, and actionable next steps', () => {
    const workspace = createWorkspace({
      selectedLessonId: 'week-1-day-2',
      lesson: lessonContent,
      playerState: {
        activeLessonId: lessonContent.id,
        activeTab: 'lesson',
        activeSectionId: 'constraints',
        completedSectionIds: ['context'],
      },
      lessonProgress: [
        {
          ...availableProgress[0]!,
          passed: true,
          bestScore: 85,
          attempts: 1,
        },
        {
          ...availableProgress[1]!,
          locked: false,
          bestScore: 60,
          attempts: 2,
        },
        ...availableProgress.slice(2),
      ],
    });
    const actions = handlers();
    renderHome(workspace, actions);

    expect(screen.getByText('1 / 4')).toBeTruthy();
    expect(screen.getByText('73%')).toBeTruthy();
    expect(screen.getByText('1 of 2 sections complete')).toBeTruthy();
    expect(screen.getByRole('img', { name: /Week 1 Day 1/ })).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Resume lesson' })).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Open Give the model useful context' })).toBeTruthy();
    expect(screen.getByRole('button', { name: /Notes/ })).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: 'Resume lesson' }));
    fireEvent.click(screen.getByRole('button', { name: 'Open Give the model useful context' }));
    fireEvent.click(screen.getByRole('button', { name: /Notes/ }));
    fireEvent.click(screen.getByRole('button', { name: /Choose a lesson and see the course map/ }));
    fireEvent.click(screen.getByRole('button', { name: /Open your hands-on tools/ }));
    fireEvent.click(screen.getByRole('button', { name: /Keep project decisions together/ }));

    expect(actions.onOpenWorkspace).toHaveBeenCalledOnce();
    expect(actions.onOpenLesson).toHaveBeenCalledExactlyOnceWith('week-1-day-2');
    expect(actions.onOpenTool).toHaveBeenCalledExactlyOnceWith('notes');
    expect(actions.onOpenCurriculum).toHaveBeenCalledOnce();
    expect(actions.onOpenTools).toHaveBeenCalledOnce();
    expect(actions.onOpenSpecPack).toHaveBeenCalledOnce();
  });
});
