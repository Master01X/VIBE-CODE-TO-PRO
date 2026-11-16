import { renderToStaticMarkup } from 'react-dom/server';
import type { LessonPlayerState, MarkdownLessonContent } from '@learn-to-vibe-code/shared';
import { describe, expect, it, vi } from 'vitest';
import { AppFrame } from './App.js';
import { initialFrameState, type FrameState } from './frame-state.js';
import type { SettingsScreenApi } from './settings-preferences.js';
import type { ScorerTestApi } from './scorer-test.js';
import type { TutorTestApi } from './tutor-test.js';
import type { LessonWorkspaceModel } from './useLessonWorkspace.js';

const unusedSettingsApi: SettingsScreenApi = {
  setKey: async () => {
    throw new Error('Unexpected key API call.');
  },
  removeKey: async () => {
    throw new Error('Unexpected key API call.');
  },
  testKey: async () => {
    throw new Error('Unexpected key API call.');
  },
  getSettings: async () => {
    throw new Error('Unexpected settings API call.');
  },
  updateSettings: async () => {
    throw new Error('Unexpected settings API call.');
  },
  getUsage: async () => {
    throw new Error('Unexpected usage API call.');
  },
  exportBackup: async () => {
    throw new Error('Unexpected backup API call.');
  },
  importBackup: async () => {
    throw new Error('Unexpected backup API call.');
  },
};

const unusedScorerApi: ScorerTestApi = {
  submitForScore: async () => {
    throw new Error('Unexpected Scorer API call.');
  },
};

const unusedTutorApi: TutorTestApi = {
  sendTutorMessage: async () => {
    throw new Error('Unexpected Tutor API call.');
  },
  cancelTutorRequest: async () => {
    throw new Error('Unexpected Tutor API call.');
  },
  onTutorStream: () => () => {},
};

const lesson = {
  id: 'week-1-day-1',
  week: 1,
  day: 1,
  title: 'The first lesson',
  estimatedMinutes: 45,
  learningObjectives: ['Explain the core idea.'],
  keyIdea: 'Practice makes progress.',
  sections: [{ id: 'first-step', kind: 'lesson', title: 'The core idea', markdown: 'Read this.' }],
} satisfies MarkdownLessonContent;

const lessonState: LessonPlayerState = {
  activeLessonId: lesson.id,
  activeTab: 'lesson',
  activeSectionId: 'first-step',
  completedSectionIds: [],
};

const lessonWorkspace: LessonWorkspaceModel = {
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
  playerState: lessonState,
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

const renderFrame = (
  state: FrameState,
  version: 'ready' | 'error' = 'ready',
  lessonWorkspace?: LessonWorkspaceModel,
) =>
  renderToStaticMarkup(
    <AppFrame
      state={state}
      version={version === 'ready' ? { status: 'ready', version: '0.1.0' } : { status: 'error' }}
      settingsApi={unusedSettingsApi}
      scorerApi={unusedScorerApi}
      tutorApi={unusedTutorApi}
      onSelectNavigation={vi.fn()}
      onTogglePane={vi.fn()}
      onDismissOverlay={vi.fn()}
      {...(lessonWorkspace ? { lessonWorkspace } : {})}
    />,
  );

describe('app frame presentation', () => {
  it('renders labeled navigation, pane controls, status, and a real app version', () => {
    const markup = renderFrame(initialFrameState);
    expect(markup).toContain('aria-label="Workspace navigation"');
    expect(markup).toContain('aria-label="Hide Brief pane"');
    expect(markup).toContain('aria-label="Hide Tutor pane"');
    expect(markup).toContain('aria-current="page"');
    expect(markup).toContain('Version 0.1.0');
  });

  it('keeps the production frame in rail, Brief, Workspace, Tutor order', () => {
    const markup = renderFrame(initialFrameState);
    const railIndex = markup.indexOf('<nav');
    const briefIndex = markup.indexOf('id="brief-panel"');
    const workspaceIndex = markup.indexOf('<main class="workspace"');
    const tutorIndex = markup.indexOf('id="tutor-panel"');

    expect(railIndex).toBeLessThan(briefIndex);
    expect(briefIndex).toBeLessThan(workspaceIndex);
    expect(workspaceIndex).toBeLessThan(tutorIndex);
  });

  it('provides a safe error message and a retry action when version loading fails', () => {
    const markup = renderFrame(initialFrameState, 'error');
    expect(markup).toContain('role="alert"');
    expect(markup).toContain('App version unavailable');
    expect(markup).toContain('aria-label="Application status"');
  });

  it('routes Tools to the synthetic Scorer test surface', () => {
    const markup = renderFrame({ ...initialFrameState, activeNavigation: 'tools' });
    expect(markup).toContain('Scorer test submit');
    expect(markup).toContain('Test lesson: Build a safe file path');
    expect(markup).toContain('Public rubric');
    expect(markup).toContain('Prompt injection');
  });

  it('connects the Tutor pane to the lesson-scoped coach panel', () => {
    const markup = renderFrame(initialFrameState);
    expect(markup).toContain('Test lesson:');
    expect(markup).toContain('Build a safe file path');
    expect(markup).toContain('Ask about this lesson');
    expect(markup).toContain('Send question');
    expect(markup).not.toContain('PRIVATE_RUBRIC');
  });

  it('connects the local lesson player and Brief to the Workspace frame', () => {
    const markup = renderFrame(initialFrameState, 'ready', lessonWorkspace);
    expect(markup).toContain('The first lesson');
    expect(markup).toContain('role="tablist" aria-label="Lesson workspace"');
    expect(markup).toContain('Scoring rubric');
    expect(markup).toContain('Rubric details are not included in this lesson content yet.');
  });

  it('keeps lesson content out of the Tools route', () => {
    const markup = renderFrame(
      { ...initialFrameState, activeNavigation: 'tools' },
      'ready',
      lessonWorkspace,
    );
    expect(markup).toContain('Scorer test submit');
    expect(markup).not.toContain('role="tablist" aria-label="Lesson workspace"');
  });

  it('marks a narrow pane as a dismissible dialog', () => {
    const markup = renderFrame({
      ...initialFrameState,
      narrow: true,
      openPane: 'brief',
    });
    expect(markup).toContain('role="dialog"');
    expect(markup).toContain('aria-modal="true"');
    expect(markup.match(/aria-label="Close Brief pane"/g)).toHaveLength(2);
  });
});
