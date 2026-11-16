import { readFileSync } from 'node:fs';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';
import { AppFrame } from './App.js';
import { initialFrameState, type FrameState } from './frame-state.js';
import { initialKeyStatuses } from './key-status.js';
import type { SettingsScreenApi } from './settings-preferences.js';
import type { ScorerTestApi } from './scorer-test.js';
import type { SpecPackApi } from './spec-pack-api.js';
import type { TutorTestApi } from './tutor-test.js';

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

const renderFrame = (state: FrameState, version: 'ready' | 'error' = 'ready') =>
  renderToStaticMarkup(
    <AppFrame
      state={state}
      version={version === 'ready' ? { status: 'ready', version: '0.1.0' } : { status: 'error' }}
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

  it('renders the prototype frame, real service states, workspace controls, and app version', () => {
    const markup = renderFrame(initialFrameState);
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

  it('matches the prototype rail and grouped screen menu without a top Settings icon', () => {
    const markup = renderFrame(initialFrameState);
    const rail = markup.slice(
      markup.indexOf('<nav id="rail"'),
      markup.indexOf('</nav>', markup.indexOf('<nav id="rail"')),
    );
    const sideMenu = markup.slice(
      markup.indexOf('<nav id="sideNav"'),
      markup.indexOf('</nav>', markup.indexOf('<nav id="sideNav"')),
    );

    expect(rail.match(/aria-label="Settings"/g)).toHaveLength(1);
    expect(rail).toContain('aria-label="Lesson"');
    expect(rail).toContain('aria-label="Course"');
    expect(rail).toContain('aria-label="Home"');
    expect(rail).toContain('data-go="tools"');
    expect(rail).not.toContain('aria-label="Course: Coming later"');
    expect(rail).toContain('data-go="home"');
    expect(sideMenu).toContain('Start');
    expect(sideMenu).toContain('Lesson loop');
    expect(sideMenu).toContain('data-go="curriculum"');
    expect(sideMenu).toContain('Phase 10 · Capstone');
    expect(sideMenu).toContain('data-go="tools"');
    expect(sideMenu).toContain('data-go="scorer"');
    expect(sideMenu).toContain('data-go="spec-pack"');
    expect(sideMenu).toContain('Cross-cutting tools');
    expect(sideMenu).toContain('Coming later');
    expect(sideMenu).toContain('Command palette and shortcuts');
  });

  it('keeps lesson panes around the workspace in prototype order', () => {
    const markup = renderFrame(initialFrameState);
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
    const markup = renderFrame(initialFrameState, 'error');
    expect(markup).toContain('role="alert"');
    expect(markup).toContain('App version unavailable');
    expect(markup).toContain('aria-label="Application status"');
  });

  it('routes Tools to the prototype cross-cutting overview without sample data', () => {
    const markup = renderFrame({ ...initialFrameState, activeNavigation: 'tools' });
    expect(markup).toContain('id="v-cross"');
    expect(markup).toContain('Checkpoint history');
    expect(markup).toContain('Prompt Notepad');
    expect(markup).toContain('Build Graveyard');
    expect(markup).toContain('Spec Pack exporter');
    expect(markup).toContain('Secrets Scanner');
    expect(markup).toContain('Coming later');
    expect(markup).not.toContain('cp3');
    expect(markup).not.toContain('Level 3');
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

  it('routes Spec Pack to the prototype phase workspace', () => {
    const markup = renderFrame({ ...initialFrameState, activeNavigation: 'spec-pack' });
    expect(markup).toContain('id="v-spec-pack"');
    expect(markup).toContain('Interview the AI, then the Week 4 Spec Pack review');
    expect(markup).toContain('aria-label="Spec Pack phases"');
    expect(markup).toContain('1 Mindset');
    expect(markup).toContain('2 Literacy');
    expect(markup).toContain('3 Stack chooser');
    expect(markup).toContain('4 Prompting');
    expect(markup).toContain('5 Workflow');
    expect(markup).toContain('6 Full-stack');
    expect(markup).toContain('Loading your Spec Pack');
    expect(markup).not.toContain('This area will be available in a later milestone.');
  });

  it('renders the local lesson curriculum instead of a placeholder', () => {
    const markup = renderFrame({ ...initialFrameState, activeNavigation: 'curriculum' });

    expect(markup).toContain('id="v-curriculum"');
    expect(markup).toContain('Curriculum map');
    expect(markup).toContain('12-week course');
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
    const markup = renderFrame(initialFrameState);
    expect(markup).toContain('Test lesson:');
    expect(markup).toContain('Build a safe file path');
    expect(markup).not.toContain('Ask about this lesson');
    expect(markup).not.toContain('Send question');
    expect(markup).toContain('Press Enter to send');
    expect(markup).not.toContain('PRIVATE_RUBRIC');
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

  it('renders the command palette with screen and workspace actions', () => {
    const markup = renderFrame({ ...initialFrameState, commandPaletteOpen: true });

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
    expect(markup).toContain('Pick up where you left off');
    expect(markup).toContain('Continue learning');
    expect(markup).toContain('Your course');
    expect(markup).toContain('Open the hands-on tool screens.');
    expect(markup).toContain('Keep project decisions together as you build.');
    expect(markup).toContain('Loading your lessons');
    expect(markup).not.toContain('Streak 6 days');
    expect(markup).not.toContain('3,420 XP');
    expect(markup).not.toContain('Usage today');
  });
});
