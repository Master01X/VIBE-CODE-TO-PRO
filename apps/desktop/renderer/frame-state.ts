export type PaneName = 'brief' | 'tutor';

export type NavigationItem =
  | 'home'
  | 'workspace'
  | 'curriculum'
  | 'weekly-test'
  | 'week-review'
  | 'tools'
  | 'scorer'
  | 'spec-pack'
  | 'resources'
  | 'interview'
  | 'settings';

export interface FrameState {
  activeNavigation: NavigationItem;
  briefVisible: boolean;
  tutorVisible: boolean;
  narrow: boolean;
  openPane: PaneName | null;
  commandPaletteOpen: boolean;
}

export type FrameAction =
  | { type: 'select-navigation'; item: NavigationItem }
  | { type: 'toggle-pane'; pane: PaneName }
  | { type: 'toggle-command-palette' }
  | { type: 'set-narrow'; narrow: boolean }
  | { type: 'dismiss-overlay' };

export interface ShortcutEvent {
  key: string;
  ctrlKey: boolean;
  altKey: boolean;
  metaKey: boolean;
  targetIsEditable: boolean;
}

/** The app always opens on Home; the last lesson and tabs are remembered in ui-memory. */
export const initialFrameState: FrameState = {
  activeNavigation: 'home',
  briefVisible: true,
  tutorVisible: true,
  narrow: false,
  openPane: null,
  commandPaletteOpen: false,
};

export const transitionFrame = (state: FrameState, action: FrameAction): FrameState => {
  switch (action.type) {
    case 'select-navigation':
      return {
        ...state,
        activeNavigation: action.item,
        openPane: null,
        commandPaletteOpen: false,
      };
    case 'toggle-pane':
      if (state.narrow) {
        return {
          ...state,
          openPane: state.openPane === action.pane ? null : action.pane,
          commandPaletteOpen: false,
        };
      }

      return action.pane === 'brief'
        ? { ...state, briefVisible: !state.briefVisible, commandPaletteOpen: false }
        : { ...state, tutorVisible: !state.tutorVisible, commandPaletteOpen: false };
    case 'toggle-command-palette':
      return {
        ...state,
        openPane: null,
        commandPaletteOpen: !state.commandPaletteOpen,
      };
    case 'set-narrow':
      return state.narrow === action.narrow
        ? state
        : { ...state, narrow: action.narrow, openPane: null };
    case 'dismiss-overlay':
      return state.openPane === null && !state.commandPaletteOpen
        ? state
        : { ...state, openPane: null, commandPaletteOpen: false };
  }
};

export const shortcutAction = (event: ShortcutEvent): FrameAction | null => {
  if (!event.ctrlKey || event.altKey || event.metaKey) return null;

  const key = event.key.toLowerCase();
  if (key === 'k') return { type: 'toggle-command-palette' };
  if (event.targetIsEditable) return null;
  if (key === 'b') return { type: 'toggle-pane', pane: 'brief' };
  if (key === 'j') return { type: 'toggle-pane', pane: 'tutor' };
  return null;
};
