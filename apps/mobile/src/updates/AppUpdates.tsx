import AsyncStorage from '@react-native-async-storage/async-storage';
import { Directory, File, Paths } from 'expo-file-system';
import * as IntentLauncher from 'expo-intent-launcher';
import * as Notifications from 'expo-notifications';
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import { AppState as SystemAppState } from 'react-native';
import {
  pickListenUpdate,
  updateNotificationText,
  type GithubRelease,
  type ListenAppUpdate,
} from '@learn-to-vibe-code/shared';
import appConfig from '../../app.json';

/**
 * App updates from the project's GitHub releases. No store and no account: the app lists the
 * releases, picks the newest `Vibely-Listen-<version>-arm64.apk`, downloads it, checks its size
 * and SHA-256, and opens Android's installer. Android always asks the user to confirm.
 */
export const APP_VERSION: string = appConfig.expo.version;
const RELEASES_URL = 'https://api.github.com/repos/Master01X/VIBE-CODE-TO-PRO/releases?per_page=30';
const SETTINGS_KEY = 'vibely-listen:updates:v1';
/** Automatic checks run at most this often (on start and when the app comes back). */
const CHECK_EVERY_MS = 6 * 60 * 60 * 1000;
/** Intent.FLAG_GRANT_READ_URI_PERMISSION: lets the installer read the downloaded file. */
const GRANT_READ = 1;
/** The last version the learner was told about, so each version is announced once. */
const NOTIFIED_KEY = 'vibely-listen:updates:notified:v1';
const UPDATE_CHANNEL = 'app-updates';
/** Set in the notification's data; tapping it opens Settings › App updates. */
export const UPDATE_NOTIFICATION_TARGET = 'app-updates';

// Shown also while the app is open: the check runs when the app is opened.
Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowBanner: true,
    shouldShowList: true,
    shouldPlaySound: false,
    shouldSetBadge: false,
  }),
});

/** Tells the learner once per version, after Android's permission (asked the first time only). */
const notifyOnce = async (update: ListenAppUpdate): Promise<void> => {
  if ((await AsyncStorage.getItem(NOTIFIED_KEY)) === update.version) return;
  let permission = await Notifications.getPermissionsAsync();
  if (!permission.granted && permission.canAskAgain) {
    permission = await Notifications.requestPermissionsAsync();
  }
  // Counts as told: a refused permission is not asked for again with every version.
  await AsyncStorage.setItem(NOTIFIED_KEY, update.version);
  if (!permission.granted) return;
  await Notifications.setNotificationChannelAsync(UPDATE_CHANNEL, {
    name: 'App updates',
    importance: Notifications.AndroidImportance.DEFAULT,
  });
  await Notifications.scheduleNotificationAsync({
    content: { ...updateNotificationText(update), data: { open: UPDATE_NOTIFICATION_TARGET } },
    trigger: { channelId: UPDATE_CHANNEL },
  });
};

/** True while a new version is found, downloading or waiting to be installed. */
export const isUpdateLive = (state: UpdateState): boolean =>
  state.status === 'available' ||
  state.status === 'downloading' ||
  state.status === 'ready' ||
  (state.status === 'error' && state.update !== undefined);

export type UpdateState =
  | { readonly status: 'idle' }
  | { readonly status: 'checking' }
  | { readonly status: 'upToDate'; readonly checkedAt: number }
  | { readonly status: 'available'; readonly update: ListenAppUpdate }
  | { readonly status: 'downloading'; readonly update: ListenAppUpdate; readonly progress: number }
  | { readonly status: 'ready'; readonly update: ListenAppUpdate; readonly file: string }
  | { readonly status: 'error'; readonly message: string; readonly update?: ListenAppUpdate };

interface UpdatesValue {
  readonly state: UpdateState;
  /** Download new versions in the background as soon as they are found. */
  readonly autoDownload: boolean;
  setAutoDownload(on: boolean): void;
  check(): void;
  download(): void;
  install(): void;
}

const UpdatesContext = createContext<UpdatesValue | null>(null);

const updatesDirectory = () => new Directory(Paths.cache, 'app-updates');

const fetchUpdate = async (): Promise<ListenAppUpdate | null> => {
  const response = await fetch(RELEASES_URL, {
    headers: { Accept: 'application/vnd.github+json', 'Cache-Control': 'no-cache' },
  });
  if (!response.ok) throw new Error(`GitHub answered ${response.status}.`);
  return pickListenUpdate((await response.json()) as GithubRelease[], APP_VERSION);
};

/** True when the file is the exact APK the release lists. */
const matches = async (file: File, update: ListenAppUpdate): Promise<boolean> =>
  file.exists &&
  file.size === update.bytes &&
  (update.sha256 === null || (await file.digest('SHA-256')) === update.sha256);

export const UpdatesProvider = ({ children }: { children: ReactNode }) => {
  const [state, setState] = useState<UpdateState>({ status: 'idle' });
  const [autoDownload, setAuto] = useState(true);
  const [loaded, setLoaded] = useState(false);
  const lastCheck = useRef(0);
  const busy = useRef(false);
  const latest = useRef({ state, autoDownload });
  latest.current = { state, autoDownload };

  useEffect(() => {
    AsyncStorage.getItem(SETTINGS_KEY)
      .then((raw) => {
        const saved = raw
          ? (JSON.parse(raw) as { autoDownload?: unknown; lastCheck?: unknown })
          : {};
        if (typeof saved.autoDownload === 'boolean') setAuto(saved.autoDownload);
        if (typeof saved.lastCheck === 'number') lastCheck.current = saved.lastCheck;
      })
      .catch(() => undefined)
      .finally(() => setLoaded(true));
  }, []);

  const save = useCallback((auto: boolean) => {
    AsyncStorage.setItem(
      SETTINGS_KEY,
      JSON.stringify({ autoDownload: auto, lastCheck: lastCheck.current }),
    ).catch(() => undefined);
  }, []);

  const fetchApk = useCallback((update: ListenAppUpdate) => {
    if (busy.current) return;
    busy.current = true;
    void (async () => {
      const directory = updatesDirectory();
      const target = new File(directory, update.fileName);
      try {
        if (!directory.exists) directory.create({ intermediates: true });
        if (await matches(target, update)) {
          setState({ status: 'ready', update, file: target.uri });
          return;
        }
        if (target.exists) target.delete();
        setState({ status: 'downloading', update, progress: 0 });
        const task = File.createDownloadTask(update.url, target, {
          onProgress: ({ bytesWritten, totalBytes }) =>
            setState({
              status: 'downloading',
              update,
              progress: totalBytes > 0 ? bytesWritten / totalBytes : 0,
            }),
        });
        const file = await task.downloadAsync();
        if (!file) throw new Error('The download was cancelled.');
        if (!(await matches(file, update))) {
          throw new Error('The download did not match the published app. Try again.');
        }
        setState({ status: 'ready', update, file: file.uri });
      } catch (error) {
        if (target.exists) target.delete();
        setState({
          status: 'error',
          update,
          message: error instanceof Error ? error.message : 'The download failed.',
        });
      } finally {
        busy.current = false;
      }
    })();
  }, []);

  /** Downloads the update that was found (also used to retry after a failed download). */
  const download = useCallback(() => {
    const current = latest.current.state;
    if (current.status === 'available' || (current.status === 'error' && current.update)) {
      fetchApk(current.update!);
    }
  }, [fetchApk]);

  const runCheck = useCallback(
    (automatic: boolean) => {
      const now = latest.current.state.status;
      if (busy.current || now === 'checking' || now === 'downloading') return;
      if (automatic && Date.now() - lastCheck.current < CHECK_EVERY_MS) return;
      setState({ status: 'checking' });
      fetchUpdate()
        .then((update) => {
          lastCheck.current = Date.now();
          save(latest.current.autoDownload);
          if (!update) {
            // Up to date: remove any installer left from the last update.
            const directory = updatesDirectory();
            if (directory.exists) directory.delete();
            setState({ status: 'upToDate', checkedAt: lastCheck.current });
            return;
          }
          setState({ status: 'available', update });
          // Found when the app was opened: say so. A manual check already shows it in Settings.
          if (automatic) notifyOnce(update).catch(() => undefined);
          if (latest.current.autoDownload) fetchApk(update);
        })
        .catch((error: unknown) =>
          setState(
            automatic
              ? { status: 'idle' }
              : {
                  status: 'error',
                  message:
                    error instanceof Error && error.message.startsWith('GitHub')
                      ? `Could not check for updates. ${error.message}`
                      : 'Could not check for updates. Check your internet connection.',
                },
          ),
        );
    },
    [fetchApk, save],
  );

  // Check on start and whenever the app comes back to the front (at most every 6 hours).
  useEffect(() => {
    if (!loaded) return;
    runCheck(true);
    const subscription = SystemAppState.addEventListener('change', (next) => {
      if (next === 'active') runCheck(true);
    });
    return () => subscription.remove();
  }, [loaded, runCheck]);

  const install = useCallback(() => {
    const current = latest.current.state;
    if (current.status !== 'ready') return;
    const file = new File(current.file);
    IntentLauncher.startActivityAsync('android.intent.action.VIEW', {
      data: file.contentUri,
      type: 'application/vnd.android.package-archive',
      flags: GRANT_READ,
    }).catch(() =>
      setState({
        status: 'error',
        update: current.update,
        message:
          'Android did not open the installer. Allow Vibely Mobile to install apps in Android Settings, then try again.',
      }),
    );
  }, []);

  const setAutoDownload = useCallback(
    (on: boolean) => {
      setAuto(on);
      save(on);
      if (on && latest.current.state.status === 'available') download();
    },
    [download, save],
  );

  const value = useMemo<UpdatesValue>(
    () => ({
      state,
      autoDownload,
      setAutoDownload,
      check: () => runCheck(false),
      download,
      install,
    }),
    [state, autoDownload, setAutoDownload, runCheck, download, install],
  );
  return <UpdatesContext.Provider value={value}>{children}</UpdatesContext.Provider>;
};

export const useUpdates = (): UpdatesValue => {
  const value = useContext(UpdatesContext);
  if (!value) throw new Error('useUpdates must be used inside UpdatesProvider.');
  return value;
};
