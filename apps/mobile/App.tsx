import * as Notifications from 'expo-notifications';
import { StatusBar } from 'expo-status-bar';
import { useEffect, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import { dayLabel, shortDayLabel } from './src/course';
import { Icon, type IconName } from './src/components/Icon';
import { WeekCover, weekPalette } from './src/components/WeekCover';
import { PlayerProvider, usePlayer } from './src/audio/PlayerProvider';
import { PacksProvider } from './src/audio/packs';
import { AppStateProvider, useAppState } from './src/state/AppState';
import { NavigationProvider, useNavigation, type Route, type Tab } from './src/navigation';
import { LearnScreen } from './src/screens/LearnScreen';
import { PlayerLibraryScreen } from './src/screens/PlayerLibraryScreen';
import { NowPlayingScreen } from './src/screens/NowPlayingScreen';
import { QueueScreen } from './src/screens/QueueScreen';
import { PlaybackSettingsScreen } from './src/screens/PlaybackSettingsScreen';
import { WalkthroughScreen } from './src/screens/WalkthroughScreen';
import { LinkPcScreen } from './src/screens/LinkPcScreen';
import { IntroScreen, useIntroNeeded } from './src/screens/IntroScreen';
import { DownloadsScreen, SettingsScreen, WeekScreen } from './src/screens/OtherScreens';
import {
  isUpdateLive,
  UPDATE_NOTIFICATION_TARGET,
  UpdatesProvider,
  useUpdates,
} from './src/updates/AppUpdates';
import { colors, fonts } from './src/theme';

const TABS: { tab: Tab; label: string; icon: IconName }[] = [
  { tab: 'learn', label: 'Learn', icon: 'learn' },
  { tab: 'player', label: 'Player', icon: 'headphones' },
  { tab: 'downloads', label: 'Downloads', icon: 'download' },
  { tab: 'settings', label: 'Settings', icon: 'settings' },
];

const TabBar = () => {
  const nav = useNavigation();
  const updateLive = isUpdateLive(useUpdates().state);
  return (
    <View style={styles.tabBar} accessibilityRole="tablist">
      {TABS.map(({ tab, label, icon }) => {
        const on = nav.tab === tab && nav.stack.length === 0;
        return (
          <Pressable
            key={tab}
            accessibilityRole="tab"
            accessibilityState={{ selected: on }}
            accessibilityLabel={
              tab === 'settings' && updateLive ? `${label}, a new version is available` : label
            }
            onPress={() => nav.setTab(tab)}
            style={styles.tab}
          >
            <View>
              <Icon name={icon} size={22} color={on ? colors.accent : colors.muted} />
              {tab === 'settings' && updateLive ? <View style={styles.updateDot} /> : null}
            </View>
            <Text
              style={[
                styles.tabLabel,
                {
                  color: on ? colors.accent : colors.muted,
                  fontFamily: on ? fonts.semibold : fonts.medium,
                },
              ]}
            >
              {label}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
};

const MiniPlayer = () => {
  const player = usePlayer();
  const nav = useNavigation();
  const lesson = player.lesson;
  if (!lesson || player.status === 'idle') return null;
  const playing = player.status === 'playing' || player.status === 'thinking';
  const progress = player.total > 0 ? player.elapsed / player.total : 0;
  const ink = weekPalette(lesson.week).ink;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`Open player: ${lesson.title}`}
      onPress={() => nav.push({ name: 'nowPlaying' })}
      style={styles.mini}
    >
      <WeekCover week={lesson.week} size={42} big={shortDayLabel(lesson)} showDrawing={false} />
      <View style={{ flex: 1, gap: 2 }}>
        <Text style={styles.miniTitle} numberOfLines={1}>
          {player.segments[player.segmentIndex]?.title ?? lesson.title}
        </Text>
        <Text style={styles.miniMeta} numberOfLines={1}>
          Week {lesson.week} · {dayLabel(lesson)} · Chapter {player.segmentIndex + 1} of{' '}
          {player.segments.length}
        </Text>
      </View>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={playing ? 'Pause' : 'Play'}
        onPress={player.toggle}
        hitSlop={8}
        style={styles.miniButton}
      >
        <Icon name={playing ? 'pause' : 'play'} size={24} />
      </Pressable>
      <View style={[styles.miniProgress, { width: `${progress * 100}%`, backgroundColor: ink }]} />
    </Pressable>
  );
};

/** A small strip above the player once a new version is downloaded and checked. */
const UpdateBanner = () => {
  const updates = useUpdates();
  const [hidden, setHidden] = useState<string | null>(null);
  const { state } = updates;
  if (state.status !== 'ready' || hidden === state.update.version) return null;
  return (
    <View style={styles.update}>
      <Icon name="sparkle" size={18} color={colors.green} />
      <Text style={styles.updateText} numberOfLines={1}>
        Vibely Mobile {state.update.version} is ready
      </Text>
      <Pressable accessibilityRole="button" onPress={updates.install} hitSlop={8}>
        <Text style={styles.updateAction}>Install</Text>
      </Pressable>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Hide until next time"
        onPress={() => setHidden(state.update.version)}
        hitSlop={8}
      >
        <Icon name="close" size={16} color={colors.muted} />
      </Pressable>
    </View>
  );
};

const RouteScreen = ({ route }: { route: Route }) => {
  switch (route.name) {
    case 'nowPlaying':
      return <NowPlayingScreen />;
    case 'queue':
      return <QueueScreen />;
    case 'playbackSettings':
      return <PlaybackSettingsScreen />;
    case 'walkthrough':
      return <WalkthroughScreen lessonId={route.lessonId} />;
    case 'linkPc':
      return <LinkPcScreen />;
    case 'week':
      return <WeekScreen week={route.week} />;
  }
};

/** Tapping the update notification opens Settings, where the update and its summary are. */
const useOpenUpdateNotification = (setTab: (tab: Tab) => void) => {
  const response = Notifications.useLastNotificationResponse();
  const id = response?.notification.request.identifier;
  const target = response?.notification.request.content.data?.open;
  useEffect(() => {
    if (id && target === UPDATE_NOTIFICATION_TARGET) {
      setTab('settings');
      Notifications.clearLastNotificationResponse();
    }
  }, [id, target, setTab]);
};

const Shell = () => {
  const nav = useNavigation();
  const app = useAppState();
  const top = nav.stack.at(-1);
  useOpenUpdateNotification(nav.setTab);
  const [introNeeded, introDone] = useIntroNeeded();
  if (!app.ready) return <View style={{ flex: 1, backgroundColor: colors.bg }} />;
  // New learners only: someone who already listened or linked the PC knows the app.
  const newLearner = app.lastLessonId === null && app.finished.length === 0 && !app.pcLink;
  if (introNeeded && (newLearner || nav.tab === 'settings')) {
    return <IntroScreen onDone={introDone} onLinkPc={() => nav.push({ name: 'linkPc' })} />;
  }
  const fullScreen =
    top?.name === 'nowPlaying' || top?.name === 'walkthrough' || top?.name === 'linkPc';
  return (
    <View style={{ flex: 1 }}>
      <View style={{ flex: 1 }}>
        {top ? (
          <RouteScreen route={top} />
        ) : nav.tab === 'learn' ? (
          <LearnScreen />
        ) : nav.tab === 'player' ? (
          <PlayerLibraryScreen />
        ) : nav.tab === 'downloads' ? (
          <DownloadsScreen />
        ) : (
          <SettingsScreen />
        )}
      </View>
      {!fullScreen && <UpdateBanner />}
      {!fullScreen && <MiniPlayer />}
      {!fullScreen && <TabBar />}
    </View>
  );
};

export default function App() {
  return (
    <SafeAreaProvider>
      <StatusBar style="light" />
      <SafeAreaView style={styles.root} edges={['top', 'bottom']}>
        <AppStateProvider>
          <PacksProvider>
            <PlayerProvider>
              <UpdatesProvider>
                <NavigationProvider>
                  <Shell />
                </NavigationProvider>
              </UpdatesProvider>
            </PlayerProvider>
          </PacksProvider>
        </AppStateProvider>
      </SafeAreaView>
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.bg },
  tabBar: {
    height: 66,
    flexDirection: 'row',
    borderTopWidth: 1,
    borderTopColor: colors.panel2,
    backgroundColor: colors.bg2,
  },
  tab: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 4 },
  tabLabel: { fontSize: 11 },
  updateDot: {
    position: 'absolute',
    top: -2,
    right: -4,
    width: 10,
    height: 10,
    borderRadius: 5,
    borderWidth: 2,
    borderColor: colors.bg2,
    backgroundColor: colors.green,
  },
  mini: {
    marginHorizontal: 12,
    marginBottom: 8,
    height: 62,
    borderRadius: 14,
    backgroundColor: colors.panel2,
    borderWidth: 1,
    borderColor: colors.line,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingLeft: 10,
    paddingRight: 6,
    overflow: 'hidden',
  },
  miniTitle: { color: colors.text, fontFamily: fonts.semibold, fontSize: 13 },
  miniMeta: { color: colors.muted, fontFamily: fonts.regular, fontSize: 11 },
  miniButton: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
  miniProgress: { position: 'absolute', left: 0, bottom: 0, height: 2 },
  update: {
    marginHorizontal: 12,
    marginBottom: 8,
    paddingHorizontal: 12,
    height: 40,
    borderRadius: 12,
    backgroundColor: colors.greenSoft,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  updateText: { flex: 1, color: colors.text, fontFamily: fonts.medium, fontSize: 13 },
  updateAction: { color: colors.green, fontFamily: fonts.bold, fontSize: 13 },
});
