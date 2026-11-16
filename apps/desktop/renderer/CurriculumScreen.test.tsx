import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';
import type { LessonWorkspaceModel } from './useLessonWorkspace.js';
import { CurriculumScreen } from './CurriculumScreen.js';

const makeWorkspace = (overrides: Partial<LessonWorkspaceModel> = {}): LessonWorkspaceModel => ({
  catalog: [
    {
      id: 'w1d1',
      week: 1,
      day: 1,
      title: 'The first lesson',
      estimatedMinutes: 20,
      learningObjectives: [],
    },
    {
      id: 'w3d1',
      week: 3,
      day: 1,
      title: 'The next phase',
      estimatedMinutes: 20,
      learningObjectives: [],
    },
    {
      id: 'w12d1',
      week: 12,
      day: 1,
      title: 'The capstone',
      estimatedMinutes: 20,
      learningObjectives: [],
    },
  ],
  catalogStatus: 'ready',
  selectedLessonId: 'w3d1',
  lesson: null,
  playerState: null,
  loadStatus: 'ready',
  loadError: null,
  saveStatus: 'idle',
  saveError: null,
  updatedAt: null,
  checkpointCount: 0,
  checkpointError: null,
  selectLesson: vi.fn(async () => true),
  retryCatalog: vi.fn(),
  updatePlayerState: vi.fn(),
  saveNow: vi.fn(async () => true),
  createCheckpoint: vi.fn(async () => true),
  ...overrides,
});

const renderCurriculum = (
  workspace: LessonWorkspaceModel,
  selectedPhase: 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10 | null = null,
) =>
  renderToStaticMarkup(
    <CurriculumScreen
      workspace={workspace}
      selectedPhase={selectedPhase}
      onOpenWorkspace={vi.fn()}
    />,
  );

describe('curriculum screen', () => {
  it('renders the prototype map with available lessons linked by phase', () => {
    const markup = renderCurriculum(makeWorkspace());

    expect(markup).toContain('0 · Orientation');
    expect(markup).toContain('1 · Mindset');
    expect(markup).toContain('2 · Developer literacy');
    expect(markup).toContain('10 · Pro and capstone');
    expect(markup).toContain('The first lesson');
    expect(markup).toContain('Current');
    expect(markup).toContain('Terminal Sandbox');
    expect(markup).toContain('Tool screens coming later');
    expect(markup).toContain('Open 1 lesson');
    expect(markup).toContain('aria-expanded="false"');
    expect(markup).not.toContain('Locked (pass 70 to unlock)');
    expect(markup).not.toContain('>Done</span>');
  });

  it('keeps the full map visible when a side-menu phase is focused', () => {
    const markup = renderCurriculum(makeWorkspace(), 2);

    expect(markup).toContain('id="phase-1"');
    expect(markup).toContain('id="phase-2"');
    expect(markup).toContain('id="phase-10"');
    expect(markup).toContain('The next phase');
    expect(markup).toContain('The first lesson');
    expect(markup).toContain('aria-current="true"');
    expect(markup).not.toContain('The capstone');
  });

  it('opens the selected phase lessons from the menu', () => {
    const markup = renderCurriculum(makeWorkspace(), 10);

    expect(markup).toContain('id="phase-10"');
    expect(markup).toContain('aria-expanded="true"');
    expect(markup).toContain('>Hide lessons</button>');
    expect(markup).not.toContain('Back to tools');
    expect(markup).toContain('The capstone');
  });

  it('offers a retry when the local catalog cannot be loaded', () => {
    const markup = renderCurriculum(makeWorkspace({ catalogStatus: 'error' }));

    expect(markup).toContain('The local lesson list could not be loaded.');
    expect(markup).toContain('>Retry</button>');
  });
});
