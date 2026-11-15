import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';
import { AppFrame } from './App.js';
import { initialFrameState, type FrameState } from './frame-state.js';
import { initialKeyStatuses } from './key-status.js';
import type { SettingsScreenApi } from './settings-preferences.js';
import type { ScorerTestApi } from './scorer-test.js';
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
      tutorApi={unusedTutorApi}
      keyStatuses={initialKeyStatuses}
      onSelectNavigation={vi.fn()}
      onTogglePane={vi.fn()}
      onToggleCommandPalette={vi.fn()}
      onDismissOverlay={vi.fn()}
    />,
  );

describe('app frame presentation', () => {
  it('renders the prototype frame, real service states, workspace controls, and app version', () => {
    const markup = renderFrame(initialFrameState);
    expect(markup).toContain('id="shell"');
    expect(markup).toContain('aria-label="Side menu"');
    expect(markup).toContain('aria-label="Hide Brief pane"');
    expect(markup).toContain('aria-label="Hide Tutor pane"');
    expect(markup).toContain('Tutor Not checked');
    expect(markup).toContain('Scorer Not checked');
    expect(markup).toContain('aria-label="Search screens and tools"');
    expect(markup).toContain('aria-haspopup="dialog"');
    expect(markup).toContain('Ctrl K');
    expect(markup).toContain('aria-current="page"');
    expect(markup).toContain('Version 0.1.0');
  });

  it('keeps lesson panes around the workspace in prototype order', () => {
    const markup = renderFrame(initialFrameState);
    const railIndex = markup.indexOf('id="rail"');
    const briefIndex = markup.indexOf('id="brief-panel"');
    const workspaceIndex = markup.indexOf('<main aria-label="Workspace"');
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
    expect(markup).toContain('Ask about this lesson');
    expect(markup).toContain('Send question');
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

  it('renders prototype screen names and disables unbuilt screens and actions', () => {
    const markup = renderFrame({ ...initialFrameState, commandPaletteOpen: true });

    expect(markup).toContain('role="dialog" aria-modal="true" aria-label="Command palette"');
    expect(markup).toContain('role="listbox"');
    expect(markup).toContain('Lesson workspace');
    expect(markup).toContain('Cross-cutting tools');
    expect(markup).toContain('First-run setup');
    expect(markup).toContain('Toggle Brief');
    expect(markup).toContain('Focus the Tutor');
    expect(markup).toContain('Toggle focus mode');
    expect(markup).toContain('Show all shortcuts');
    expect(markup).toContain('aria-disabled="true"');
    expect(markup).toContain('Coming later');
  });

  it('keeps global pane actions available from Settings', () => {
    const markup = renderFrame({
      ...initialFrameState,
      activeNavigation: 'settings',
      commandPaletteOpen: true,
    });

    expect(markup).toMatch(
      /class="pi" role="option" aria-selected="false"><span class="sp">Toggle Brief<\/span><span class="kb">Ctrl B<\/span>/,
    );
    expect(markup).toMatch(
      /class="pi" role="option" aria-selected="false"><span class="sp">Focus the Tutor<\/span><span class="kb">Ctrl J<\/span>/,
    );
  });
});
