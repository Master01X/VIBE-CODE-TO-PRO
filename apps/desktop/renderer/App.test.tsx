import { readFileSync } from 'node:fs';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';
import type { MarkdownLessonContent } from '@learn-to-vibe-code/shared';
import { AppFrame } from './App.js';
import { initialFrameState, type FrameState } from './frame-state.js';

const workspaceFrame: FrameState = { ...initialFrameState, activeNavigation: 'workspace' };
import { initialKeyStatuses } from './key-status.js';
import type { SettingsScreenApi } from './settings-preferences.js';
import type { ScorerTestApi } from './scorer-test.js';
import type { SpecPackApi } from './spec-pack-api.js';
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
  listModels: async () => {
    throw new Error('Unexpected model catalog call.');
  },
  getUsage: async () => {
    throw new Error('Unexpected usage API call.');
  },
  getWorkspaceFolder: async () => {
    throw new Error('Unexpected workspace folder API call.');
  },
  chooseWorkspaceFolder: async () => {
    throw new Error('Unexpected workspace folder API call.');
  },
  clearWorkspaceFolder: async () => {
    throw new Error('Unexpected workspace folder API call.');
  },
  exportBackup: async () => {
    throw new Error('Unexpected backup API call.');
  },
  importBackup: async () => {
    throw new Error('Unexpected backup API call.');
  },
  getAppVersion: async () => {
    throw new Error('Unexpected app version API call.');
  },
  checkForUpdates: async () => {
    throw new Error('Unexpected update check API call.');
  },
  openUpdateUrl: async () => {
    throw new Error('Unexpected update URL API call.');
  },
  getUpdateStatus: async () => {
    throw new Error('Unexpected update URL API call.');
  },
  installUpdate: async () => {
    throw new Error('Unexpected update URL API call.');
  },
  getLessonAudioStatus: async () => {
    throw new Error('Unexpected lesson voice call.');
  },
  downloadLessonAudio: async () => {
    throw new Error('Unexpected lesson voice call.');
  },
  cancelLessonAudioDownload: async () => {
    throw new Error('Unexpected lesson voice call.');
  },
  removeLessonAudio: async () => {
    throw new Error('Unexpected lesson voice call.');
  },
  listLessons: async () => {
    throw new Error('Unexpected lesson list call.');
  },
  listLessonScores: async () => {
    throw new Error('Unexpected lesson scores call.');
  },
};

const unusedScorerApi: ScorerTestApi = {
  submitForScore: async () => {
    throw new Error('Unexpected Scorer API call.');
  },
};

const unusedSpecPackApi: SpecPackApi = {
  getSpecPack: async () => {
    throw new Error('Unexpected Spec Pack API call.');
  },
  saveSpecPack: async () => {
    throw new Error('Unexpected Spec Pack API call.');
  },
  exportSpecPack: async () => {
    throw new Error('Unexpected Spec Pack API call.');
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

const createWorkspace = (
  hasPassedLesson = true,
  lesson: MarkdownLessonContent | null = null,
): LessonWorkspaceModel => ({
  catalog: [],
  catalogStatus: 'loading',
  selectedLessonId: null,
  lesson,
  playerState: null,
  loadStatus: 'ready',
  loadError: null,
  saveStatus: 'idle',
  saveError: null,
  updatedAt: null,
  checkpointCount: 0,
  checkpoints: [],
  checkpointError: null,
  lessonProgress: hasPassedLesson
    ? [
        {
          lessonId: 'week-1-day-1',
          locked: false,
          passed: true,
          bestScore: 80,
          attempts: 1,
          note: 'Passed with 80 / 100.',
        },
      ]
    : [],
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
});

const renderFrame = (
  state: FrameState,
  version: 'ready' | 'error' = 'ready',
  hasPassedLesson = true,
  lesson: MarkdownLessonContent | null = null,
) =>
  renderToStaticMarkup(
    <AppFrame
      state={state}
      version={version === 'ready' ? { status: 'ready', version: '0.1.0' } : { status: 'error' }}
      lessonWorkspace={createWorkspace(hasPassedLesson, lesson)}
      settingsApi={unusedSettingsApi}
      scorerApi={unusedScorerApi}
      specPackApi={unusedSpecPackApi}
      tutorApi={unusedTutorApi}
      keyStatuses={initialKeyStatuses}
      onSelectNavigation={vi.fn()}
      onTogglePane={vi.fn()}
      onToggleCommandPalette={vi.fn()}
      onDismissOverlay={vi.fn()}
      onKeyStatusChange={vi.fn()}
    />,
  );

describe('app frame presentation', () => {
  it('keeps Tools and Spec Pack navigable while their course resources are locked', () => {
    const tools = renderFrame({ ...initialFrameState, activeNavigation: 'tools' }, 'ready', false);
    const specPack = renderFrame(
      { ...initialFrameState, activeNavigation: 'spec-pack' },
      'ready',
      false,
    );

    expect(tools).toContain('aria-label="Tools"');
    expect(tools).toContain('Checkpoint history');
    expect(tools).toContain('Locked');
    expect(specPack).toContain('id="v-spec-pack"');
    expect(specPack).toContain('aria-label="Plan your project work areas"');
    expect(specPack).toContain('Loading your Spec Pack');
  });

  it('opens a weekly test on its own page, outside the course map and every menu', () => {
    const markup = renderFrame({ ...initialFrameState, activeNavigation: 'weekly-test' });
    expect(markup).toContain('id="v-weekly-test"');
    expect(markup).toContain('<span>Week 1 test</span>');
    expect(markup).toContain('← Course map');
    expect(markup).not.toContain('id="v-curriculum"');
    expect(markup).not.toContain('data-go="weekly-test"');
  });

  it('opens a week review on its own page, outside the course map and every menu', () => {
    const markup = renderFrame({ ...initialFrameState, activeNavigation: 'week-review' });
    expect(markup).toContain('id="v-week-review"');
    expect(markup).toContain('<span>Week 1 review</span>');
    expect(markup).not.toContain('id="v-curriculum"');
    expect(markup).not.toContain('data-go="week-review"');
  });

  it('lets the workspace column fill the lesson row', () => {
    const appStyles = readFileSync(new URL('./app.css', import.meta.url), 'utf8');
    const prototypeStyles = readFileSync(new URL('./prototype.css', import.meta.url), 'utf8');
    const workspaceRule = appStyles.match(
      /\.lesson\s*>\s*main\[aria-label=['"]Workspace['"]\]\s*\{([^}]*)\}/,
    );

    expect(workspaceRule).not.toBeNull();
    expect(workspaceRule?.[1] ?? '').toMatch(/(?:^|;)\s*flex\s*:\s*1\s*;/);
    expect(workspaceRule?.[1] ?? '').toMatch(/(?:^|;)\s*min-width\s*:\s*0\s*;/);
    expect(prototypeStyles).toMatch(/\.top\{[^}]*background:var\(--bg2\)/);
    expect(prototypeStyles).toMatch(/#side\{[^}]*background:var\(--bg2\)/);
  });

  it('keeps the unlock notice content sized to its message and actions', () => {
    const appStyles = readFileSync(new URL('./app.css', import.meta.url), 'utf8');
    const noticeBodyRule = appStyles.match(/\.course-unlock-notice\s*>\s*\.pb\s*\{([^}]*)\}/);

    expect(noticeBodyRule).not.toBeNull();
    expect(noticeBodyRule?.[1] ?? '').toMatch(/(?:^|;)\s*flex\s*:\s*none\s*;/);
    // .pb is a column by default; without a row the copy's 320px flex-basis became its height.
    expect(noticeBodyRule?.[1] ?? '').toMatch(/flex-direction\s*:\s*row\s*;/);
  });

  it('shows the lesson pass notice as a floating popup that does not push the layout', () => {
    const appStyles = readFileSync(new URL('./app.css', import.meta.url), 'utf8');
    const noticeRule = appStyles.match(/\.course-unlock-notice\s*\{([^}]*)\}/);

    expect(noticeRule?.[1] ?? '').toMatch(/position\s*:\s*fixed\s*;/);
    expect(noticeRule?.[1] ?? '').toMatch(/z-index\s*:/);
  });

  it('renders the prototype frame, real service states, workspace controls, and app version', () => {
    const markup = renderFrame(workspaceFrame);
    expect(markup).toContain('id="shell"');
    expect(markup).toContain('data-theme="system"');
    expect(markup).toContain('data-text-size="medium"');
    expect(markup).toContain('data-reduced-motion="false"');
    expect(markup).toContain('aria-atomic="true"');
    expect(markup).toContain('aria-label="Side menu"');
    expect(markup).toContain('aria-label="Hide Brief pane"');
    expect(markup).toContain('aria-label="Hide Tutor pane"');
    expect(markup).toContain('Tutor Not checked');
    expect(markup).toContain('Scorer Not checked');
    expect(markup).not.toContain('app-brand-icon');
    expect(markup).toContain('Learn to Vibe Code');
    expect(markup).toContain('All data stays on this PC');
    expect(markup).toContain('Loading lessons');
    expect(markup).not.toContain(
      'Lesson content and learning services will appear in a later milestone',
    );
    expect(markup).toContain('aria-label="Search screens and tools"');
    expect(markup).toContain('aria-haspopup="dialog"');
    expect(markup).toContain('Ctrl K');
    expect(markup).toContain('aria-current="page"');
    expect(markup).toContain('Version 0.1.0');
  });

  it('shows the rail and a side menu built from the course, without a top Settings icon', () => {
    const markup = renderFrame(workspaceFrame);
    const rail = markup.slice(
      markup.indexOf('<nav id="rail"'),
      markup.indexOf('</nav>', markup.indexOf('<nav id="rail"')),
    );
    const sideMenu = markup.slice(
      markup.indexOf('<nav id="sideNav"'),
      markup.indexOf('</nav>', markup.indexOf('<nav id="sideNav"')),
    );

    expect(rail.match(/aria-label="Settings"/g)).toHaveLength(1);
    expect(rail).toContain('class="settings-menu-icon"');
    expect(rail).toContain('aria-label="Lesson"');
    expect(rail).toContain('aria-label="Course"');
    expect(rail).toContain('aria-label="Home"');
    expect(rail).toContain('data-go="tools"');
    expect(rail).not.toContain('aria-label="Course: Coming later"');
    expect(rail).toContain('data-go="home"');
    // The side menu is the real app, not the prototype's screen list.
    expect(sideMenu).toContain('Learn');
    expect(sideMenu).toContain('Course phases');
    expect(sideMenu).toContain('data-go="curriculum"');
    expect(sideMenu).toContain('1 · Mindset');
    expect(sideMenu).toContain('10 · Pro and capstone');
    expect(sideMenu).toContain('Wk 1–2');
    expect(sideMenu).toContain('data-go="tools"');
    expect(sideMenu).toContain('data-go="scorer"');
    expect(sideMenu).toContain('data-go="spec-pack"');
    // Resources sits directly under Spec Pack, in the icon rail and in the full menu.
    for (const menu of [rail, sideMenu])
      expect([...menu.matchAll(/data-go="([^"]+)"/g)].map((match) => match[1]).join(' ')).toContain(
        'spec-pack resources',
      );
    // One entry per phase, and nothing that leads nowhere.
    expect(sideMenu.match(/· Developer literacy/g)).toHaveLength(1);
    expect(sideMenu).not.toContain('Coming later');
    expect(sideMenu).not.toContain('First-run setup');
    expect(sideMenu).not.toContain('Cross-cutting tools');
    expect(sideMenu).not.toMatch(/class="n"/);
  });

  it('keeps lesson panes around the workspace in prototype order', () => {
    const markup = renderFrame(workspaceFrame);
    const railIndex = markup.indexOf('id="rail"');
    const briefIndex = markup.indexOf('id="brief-panel"');
    const workspaceIndex = markup.indexOf('<main aria-label="Workspace"');
    const tutorIndex = markup.indexOf('id="tutor-panel"');

    expect(markup).toContain('id="stage" class="workspace-stage"');
    expect(markup).toContain('class="pn lesson-workspace-panel"');
    expect(markup.slice(briefIndex, workspaceIndex)).not.toContain('Choose a lesson');
    expect(markup.slice(briefIndex, workspaceIndex)).not.toContain('Checkpoint (');
    expect(markup.slice(briefIndex, workspaceIndex)).not.toContain('Saved on this device');
    expect(markup.slice(workspaceIndex, tutorIndex)).not.toContain('aria-label="Choose a lesson"');
    expect(railIndex).toBeLessThan(briefIndex);
    expect(briefIndex).toBeLessThan(workspaceIndex);
    expect(workspaceIndex).toBeLessThan(tutorIndex);
  });

  it('provides a safe error message and a retry action when version loading fails', () => {
    const markup = renderFrame(workspaceFrame, 'error');
    expect(markup).toContain('role="alert"');
    expect(markup).toContain('App version unavailable');
    expect(markup).toContain('aria-label="Application status"');
  });

  it('routes Tools to the functional cross-cutting tools without sample data', () => {
    const markup = renderFrame({ ...initialFrameState, activeNavigation: 'tools' });
    expect(markup).toContain('id="v-cross"');
    expect(markup).toContain('Checkpoint history');
    expect(markup).toContain('Prompt Notepad');
    expect(markup).toContain('Build Graveyard');
    expect(markup).toContain('Spec Pack');
    expect(markup).toContain('Secrets Scanner');
    expect(markup).toContain('Flashcards');
    expect(markup).not.toContain('tools-tab-progress');
    expect(markup).not.toContain('tools-tab-field-tips');
    expect(markup).not.toContain('cp3');
    expect(markup).not.toContain('Level 3');
    expect(markup).not.toContain('not available in this build');
    expect(markup).not.toContain('Scorer test submit');
  });

  it('keeps the Scorer test reachable through its own result route', () => {
    const markup = renderFrame({ ...initialFrameState, activeNavigation: 'scorer' });
    expect(markup).toContain('id="v-score"');
    expect(markup).toContain('Scorer test submit');
    expect(markup).toContain('Test lesson: Build a safe file path');
    expect(markup).toContain('Public rubric');
    expect(markup).toContain('Prompt injection');
  });

  it('opens Resources as its own screen', () => {
    const markup = renderFrame({ ...initialFrameState, activeNavigation: 'resources' });
    expect(markup).toContain('id="v-resources"');
    expect(markup).not.toContain('id="v-curriculum"');
  });

  it('routes Spec Pack to its project work areas without roadmap labels', () => {
    const markup = renderFrame({ ...initialFrameState, activeNavigation: 'spec-pack' });
    expect(markup).toContain('id="v-spec-pack"');
    expect(markup).toContain('Turn the problem into a testable product plan');
    expect(markup).toContain('aria-label="Practice labs work areas"');
    expect(markup).toContain('aria-label="Build it work areas"');
    expect(markup).toContain('AI foundations');
    expect(markup).toContain('Web &amp; terminal');
    expect(markup).toContain('Technology choices');
    expect(markup).toContain('Build workflow');
    expect(markup).not.toContain('Phase 1 · Week 1');
    expect(markup).not.toContain('Phase 2 · Weeks');
    expect(markup).toContain('Loading your Spec Pack');
    expect(markup).not.toContain('This area will be available in a later milestone.');
  });

  it('renders the local lesson curriculum instead of a placeholder', () => {
    const markup = renderFrame({ ...initialFrameState, activeNavigation: 'curriculum' });

    expect(markup).toContain('id="v-curriculum"');
    expect(markup).toContain('Curriculum map');
    expect(markup).toContain('22-week course');
    expect(markup).toContain('Loading lessons');
    expect(markup).not.toContain('This area will be available in a later milestone.');
  });

  it('keeps lesson-only panes and shortcuts off non-lesson routes', () => {
    const markup = renderFrame({ ...initialFrameState, activeNavigation: 'settings' });
    expect(markup).toContain('id="v-settings"');
    expect(markup).not.toContain('id="brief-panel"');
    expect(markup).not.toContain('id="tutor-panel"');
    expect(markup).not.toContain('aria-label="Hide Brief pane"');
    expect(markup).not.toContain('aria-label="Hide Tutor pane"');
  });

  it('connects the Tutor pane to the lesson-scoped coach panel', () => {
    const lesson: MarkdownLessonContent = {
      id: 'week-5-day-3',
      week: 5,
      day: 3,
      title: 'The Anatomy of an Excellent Prompt',
      estimatedMinutes: 90,
      learningObjectives: ['Write clear, testable prompts.'],
      sections: [
        {
          id: 'main-lesson',
          kind: 'lesson',
          title: 'Prompt anatomy',
          markdown: 'Write a clear prompt.',
        },
      ],
    };
    const markup = renderFrame(workspaceFrame, 'ready', true, lesson);
    expect(markup).toContain('Week 9 · Day 3:');
    expect(markup).toContain('The Anatomy of an Excellent Prompt');
    expect(markup).not.toContain('Build a safe file path');
    expect(markup).not.toContain('Ask about this lesson');
    expect(markup).not.toContain('Send question');
    expect(markup).toContain('Press Enter to send');
    expect(markup).not.toContain('PRIVATE_RUBRIC');
  });

  it('marks a narrow pane as a dismissible dialog', () => {
    const markup = renderFrame({
      ...workspaceFrame,
      narrow: true,
      openPane: 'brief',
    });
    expect(markup).toContain('role="dialog"');
    expect(markup).toContain('aria-modal="true"');
    expect(markup.match(/aria-label="Close Brief pane"/g)).toHaveLength(2);
  });

  it('renders the command palette with screen and workspace actions', () => {
    const markup = renderFrame({ ...workspaceFrame, commandPaletteOpen: true });

    expect(markup).toContain('aria-label="Command palette"');
    expect(markup).toContain('role="listbox" aria-label="Screens and actions"');
    expect(markup).toContain('Scorer result');
    expect(markup).toContain('Tools');
    expect(markup).toContain('Workspace');
    expect(markup).toContain('Home');
    expect(markup).toContain('Toggle Brief pane');
  });

  it('renders the local home menu without invented progress or usage figures', () => {
    const markup = renderFrame({ ...initialFrameState, activeNavigation: 'home' });

    expect(markup).toContain('id="v-home-menu"');
    expect(markup).toContain('Welcome back');
    expect(markup).toContain('aria-label="Course stats"');
    expect(markup).toContain('Progress by week');
    expect(markup).toContain('Recently unlocked');
    expect(markup).toContain('Loading your course progress');
    expect(markup).not.toContain('Streak 6 days');
    expect(markup).not.toContain('3,420 XP');
    expect(markup).not.toContain('Usage today');
    expect(markup).not.toContain('home-shortcut');
  });
});
