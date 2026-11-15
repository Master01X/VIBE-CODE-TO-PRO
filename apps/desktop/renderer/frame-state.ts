export type PaneName = 'brief' | 'tutor';

export type NavigationItem = 'workspace' | 'curriculum' | 'tools' | 'settings';

export interface FrameState {
  activeNavigation: NavigationItem;
  briefVisible: boolean;
  tutorVisible: boolean;
  narrow: boolean;
  openPane: PaneName | null;
}

export type FrameAction =
  | { type: 'select-navigation'; item: NavigationItem }
  | { type: 'toggle-pane'; pane: PaneName }
  | { type: 'set-narrow'; narrow: boolean }
  | { type: 'dismiss-overlay' };

export interface ShortcutEvent {
  key: string;
  ctrlKey: boolean;
  altKey: boolean;
  metaKey: boolean;
  targetIsEditable: boolean;
}

export const initialFrameState: FrameState = {
  activeNavigation: 'workspace',
  briefVisible: true,
  tutorVisible: true,
  narrow: false,
  openPane: null,
};

export const transitionFrame = (state: FrameState, action: FrameAction): FrameState => {
  switch (action.type) {
    case 'select-navigation':
      return {
        ...state,
        activeNavigation: action.item,
        openPane: null,
      };
    case 'toggle-pane':
      if (state.narrow) {
        return {
          ...state,
          openPane: state.openPane === action.pane ? null : action.pane,
        };
      }

      return action.pane === 'brief'
        ? { ...state, briefVisible: !state.briefVisible }
        : { ...state, tutorVisible: !state.tutorVisible };
    case 'set-narrow':
      return state.narrow === action.narrow
        ? state
        : { ...state, narrow: action.narrow, openPane: null };
    case 'dismiss-overlay':
      return state.openPane === null ? state : { ...state, openPane: null };
  }
};

export const shortcutAction = (event: ShortcutEvent): FrameAction | null => {
  if (!event.ctrlKey || event.altKey || event.metaKey || event.targetIsEditable) return null;

  const key = event.key.toLowerCase();
  if (key === 'b') return { type: 'toggle-pane', pane: 'brief' };
  if (key === 'j') return { type: 'toggle-pane', pane: 'tutor' };
  return null;
};
