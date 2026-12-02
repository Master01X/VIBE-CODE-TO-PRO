import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import { BackHandler } from 'react-native';

export type Tab = 'learn' | 'player' | 'downloads' | 'settings';

export type Route =
  | { readonly name: 'nowPlaying' }
  | { readonly name: 'queue' }
  | { readonly name: 'playbackSettings' }
  | { readonly name: 'walkthrough'; readonly lessonId: string }
  | { readonly name: 'linkPc' }
  | { readonly name: 'week'; readonly week: number };

interface Navigation {
  readonly tab: Tab;
  readonly stack: readonly Route[];
  setTab(tab: Tab): void;
  push(route: Route): void;
  pop(): void;
}

const NavigationContext = createContext<Navigation | null>(null);

/** Tabs plus a simple screen stack on top; Android back pops the stack. */
export const NavigationProvider = ({ children }: { children: ReactNode }) => {
  const [tab, setTabState] = useState<Tab>('learn');
  const [stack, setStack] = useState<readonly Route[]>([]);

  const pop = useCallback(() => setStack((current) => current.slice(0, -1)), []);
  const push = useCallback((route: Route) => setStack((current) => [...current, route]), []);
  const setTab = useCallback((next: Tab) => {
    setStack([]);
    setTabState(next);
  }, []);

  useEffect(() => {
    const subscription = BackHandler.addEventListener('hardwareBackPress', () => {
      if (stack.length > 0) {
        pop();
        return true;
      }
      if (tab !== 'learn') {
        setTab('learn');
        return true;
      }
      return false;
    });
    return () => subscription.remove();
  }, [stack.length, tab, pop, setTab]);

  const value = useMemo(() => ({ tab, stack, setTab, push, pop }), [tab, stack, setTab, push, pop]);
  return <NavigationContext.Provider value={value}>{children}</NavigationContext.Provider>;
};

export const useNavigation = (): Navigation => {
  const value = useContext(NavigationContext);
  if (!value) throw new Error('useNavigation must be used inside NavigationProvider.');
  return value;
};
