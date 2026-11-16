import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';
import { AppFrame } from './App.js';
import { initialFrameState, type FrameState } from './frame-state.js';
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
      onSelectNavigation={vi.fn()}
      onTogglePane={vi.fn()}
      onDismissOverlay={vi.fn()}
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

  it('connects the Tutor pane to the lesson-aware Tutor panel', () => {
    const markup = renderFrame(initialFrameState);
    expect(markup).toContain('Week 1, Day 1:');
    expect(markup).toContain('Build a safe file path');
    expect(markup).toContain('Tutor mode');
    expect(markup).toContain('Hints used');
    expect(markup).toContain('Message the Tutor');
    expect(markup).toContain('Insert /hint command');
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
});
