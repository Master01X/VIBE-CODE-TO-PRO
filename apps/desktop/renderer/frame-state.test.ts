import { describe, expect, it } from 'vitest';
import { initialFrameState, shortcutAction, transitionFrame } from './frame-state.js';

describe('app frame interactions', () => {
  it('selects a rail destination and toggles wide panes independently', () => {
    const selected = transitionFrame(initialFrameState, {
      type: 'select-navigation',
      item: 'tools',
    });
    expect(selected.activeNavigation).toBe('tools');

    const briefHidden = transitionFrame(selected, {
      type: 'toggle-pane',
      pane: 'brief',
    });
    expect(briefHidden.briefVisible).toBe(false);
    expect(briefHidden.tutorVisible).toBe(true);
  });

  it('opens one narrow overlay at a time and dismisses it cleanly', () => {
    const narrow = transitionFrame(initialFrameState, {
      type: 'set-narrow',
      narrow: true,
    });
    const briefOpen = transitionFrame(narrow, {
      type: 'toggle-pane',
      pane: 'brief',
    });
    const tutorOpen = transitionFrame(briefOpen, {
      type: 'toggle-pane',
      pane: 'tutor',
    });

    expect(briefOpen.openPane).toBe('brief');
    expect(tutorOpen.openPane).toBe('tutor');
    expect(transitionFrame(tutorOpen, { type: 'dismiss-overlay' }).openPane).toBeNull();
    expect(transitionFrame(tutorOpen, { type: 'set-narrow', narrow: false }).openPane).toBeNull();
  });

  it('maps Ctrl+B and Ctrl+J while leaving modified and editable shortcuts alone', () => {
    const shortcut = (key: string) => ({
      key,
      ctrlKey: true,
      altKey: false,
      metaKey: false,
      targetIsEditable: false,
    });

    expect(shortcutAction(shortcut('b'))).toEqual({ type: 'toggle-pane', pane: 'brief' });
    expect(shortcutAction(shortcut('J'))).toEqual({ type: 'toggle-pane', pane: 'tutor' });
    expect(shortcutAction({ ...shortcut('b'), targetIsEditable: true })).toBeNull();
    expect(shortcutAction({ ...shortcut('j'), altKey: true })).toBeNull();
  });

  it('dismisses an open pane when navigating to another route', () => {
    const paneOpen = { ...initialFrameState, openPane: 'brief' as const };
    const selected = transitionFrame(paneOpen, {
      type: 'select-navigation',
      item: 'settings',
    });
    expect(selected.activeNavigation).toBe('settings');
    expect(selected.openPane).toBeNull();
  });
});
