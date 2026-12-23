import { useEffect } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { course, dayLabel, formatMinutes, minutesFor, shortDayLabel } from '../course';
import {
  Button,
  Card,
  IconButton,
  ProgressBar,
  SectionLabel,
  Title,
  Toggle,
} from '../components/ui';
import { Icon } from '../components/Icon';
import { WeekCover, weekPalette } from '../components/WeekCover';
import { lessonStatus, useAppState } from '../state/AppState';
import { useNavigation } from '../navigation';
import { usePlayerControls } from '../audio/PlayerProvider';
import { usePacks } from '../audio/packs';
import { APP_VERSION, useUpdates, type UpdateState } from '../updates/AppUpdates';
import { StatusChip } from './LearnScreen';
import { showIntroAgain } from './IntroScreen';
import { colors, fonts, radius } from '../theme';

/** One week, opened from the Learn course grid. */
export const WeekScreen = ({ week: number }: { week: number }) => {
  const app = useAppState();
  const nav = useNavigation();
  const player = usePlayerControls();
  const week = course.weeks.find((item) => item.week === number)!;
  const palette = weekPalette(week.week);
  return (
    <ScrollView contentContainerStyle={styles.page}>
      <View style={styles.row}>
        <IconButton icon="chevronLeft" label="Back" onPress={nav.pop} />
      </View>
      <View style={{ alignItems: 'center', gap: 12 }}>
        <WeekCover
          week={week.week}
          size={200}
          big={`W${week.week}`}
          small={week.phase.toUpperCase()}
        />
        <Text style={[styles.kicker, { color: palette.ink }]}>Week {week.week}</Text>
        <Text style={styles.big}>{week.phase}</Text>
        <Text style={styles.meta}>
          {week.lessons.length} {week.lessons.length === 1 ? 'lesson' : 'lessons'} ·{' '}
          {formatMinutes(
            week.lessons.reduce((sum, lesson) => sum + minutesFor(lesson, app.settings.include), 0),
          )}{' '}
          to listen
        </Text>
        <Button
          label="Play the week"
          icon="play"
          onPress={() => {
            player.playQueue(week.lessons.map((lesson) => lesson.id));
            nav.push({ name: 'nowPlaying' });
          }}
        />
      </View>
      <Card style={{ overflow: 'hidden' }}>
        {week.lessons.map((lesson, index) => (
          <Pressable
            key={lesson.id}
            accessibilityRole="button"
            onPress={() => nav.push({ name: 'walkthrough', lessonId: lesson.id })}
            style={[styles.lessonRow, index > 0 && styles.line]}
          >
            <Text style={styles.day}>{shortDayLabel(lesson)}</Text>
            <View style={{ flex: 1, gap: 2 }}>
              <Text style={styles.rowTitle} numberOfLines={2}>
                {lesson.title}
              </Text>
              <Text style={styles.meta}>
                {dayLabel(lesson)} · {lesson.hasWorkedSolution ? 'worked solution' : 'practice'}
              </Text>
            </View>
            <StatusChip status={lessonStatus(app, lesson.id)} />
          </Pressable>
        ))}
      </Card>
    </ScrollView>
  );
};

/** Downloads tab: the recorded Michael voice packs (phone voice until a week is downloaded). */
export const DownloadsScreen = () => {
  const packs = usePacks();
  const { refreshManifest } = packs;
  // New or re-recorded weeks show up whenever the tab is opened.
  useEffect(() => refreshManifest(), [refreshManifest]);
  const installedMinutes = [...packs.installed.keys()].reduce(
    (sum, week) => sum + (packs.manifest?.weeks.find((entry) => entry.week === week)?.minutes ?? 0),
    0,
  );
  return (
    <ScrollView contentContainerStyle={styles.page}>
      <Title>Downloads</Title>
      <Card style={styles.voiceCard}>
        <View style={styles.voiceIcon}>
          <Icon name="headphones" size={26} color={colors.accent} />
        </View>
        <View style={{ flex: 1, gap: 4 }}>
          <Text style={styles.rowTitle}>Michael, the Vibely voice</Text>
          <Text style={styles.meta}>
            Download a week once and it plays offline with lock-screen controls. Weeks not
            downloaded use your phone's own voice, also offline.
          </Text>
          {packs.installed.size > 0 ? (
            <Text style={[styles.meta, { color: colors.green }]}>
              {packs.installed.size} week{packs.installed.size === 1 ? '' : 's'} on this phone ·{' '}
              {formatMinutes(installedMinutes)}
            </Text>
          ) : null}
        </View>
      </Card>
      {packs.manifestError ? (
        <View style={styles.notice}>
          <Text style={styles.meta}>{packs.manifestError}</Text>
          <Pressable accessibilityRole="button" onPress={packs.refreshManifest}>
            <Text style={styles.retry}>Try again</Text>
          </Pressable>
        </View>
      ) : null}
      <SectionLabel>Weeks</SectionLabel>
      {course.weeks.map((week) => {
        const entry = packs.manifest?.weeks.find((item) => item.week === week.week);
        const installed = packs.installed.has(week.week);
        const outdated = packs.outdated.has(week.week);
        const state = packs.downloads.get(week.week);
        const palette = weekPalette(week.week);
        return (
          <View key={week.week} style={styles.packRow}>
            <WeekCover week={week.week} size={48} />
            <View style={{ flex: 1, gap: 3 }}>
              <Text style={styles.rowTitle}>
                Week {week.week} · {week.phase}
              </Text>
              <Text style={[styles.meta, state?.status === 'error' && { color: colors.red }]}>
                {state?.status === 'downloading'
                  ? `Downloading… ${Math.round(state.progress * 100)}%`
                  : state?.status === 'installing'
                    ? 'Checking and unpacking…'
                    : state?.status === 'error'
                      ? state.message
                      : outdated
                        ? 'Michael · new recording, tap to update'
                        : installed
                          ? `Michael · ${entry ? `${entry.minutes} min · ${(entry.bytes / 1e6).toFixed(0)} MB` : 'on this phone'}`
                          : entry
                            ? `Phone voice · ${entry.minutes} min, ${(entry.bytes / 1e6).toFixed(0)} MB to download`
                            : 'Phone voice · recording not published yet'}
              </Text>
              {state?.status === 'downloading' ? (
                <ProgressBar value={state.progress} color={palette.ink} height={3} />
              ) : null}
            </View>
            {outdated && entry && !state ? (
              <IconButton
                icon="download"
                label={`Update week ${week.week} recording`}
                color={palette.ink}
                onPress={() => packs.download(entry)}
              />
            ) : installed ? (
              <IconButton
                icon="close"
                label={`Remove week ${week.week} recording`}
                color={colors.muted}
                size={18}
                onPress={() => packs.remove(week.week)}
              />
            ) : entry && !state ? (
              <IconButton
                icon="download"
                label={`Download week ${week.week}`}
                color={palette.ink}
                onPress={() => packs.download(entry)}
              />
            ) : entry && state?.status === 'error' ? (
              <IconButton
                icon="download"
                label={`Retry week ${week.week}`}
                color={colors.red}
                onPress={() => packs.download(entry)}
              />
            ) : (
              <View style={styles.packState}>
                <Icon name={installed ? 'check' : 'download'} size={18} color={colors.faint} />
              </View>
            )}
          </View>
        );
      })}
    </ScrollView>
  );
};

/** Settings tab: link, playback, about. */
export const SettingsScreen = () => {
  const app = useAppState();
  const nav = useNavigation();
  const linked = app.pcLink;
  return (
    <ScrollView contentContainerStyle={styles.page}>
      <Title>Settings</Title>
      <SectionLabel>Your PC</SectionLabel>
      <Card style={styles.voiceCard}>
        <View
          style={[styles.voiceIcon, { backgroundColor: linked ? colors.greenSoft : colors.panel2 }]}
        >
          <Icon name="link" size={24} color={linked ? colors.green : colors.muted} />
        </View>
        <View style={{ flex: 1, gap: 4 }}>
          <Text style={styles.rowTitle}>
            {linked ? 'Linked to Vibely on PC' : 'Not linked yet'}
          </Text>
          <Text style={styles.meta}>
            {linked
              ? `${linked.passedLessonIds.length} of ${course.lessonIds.length} lessons passed · scanned ${new Date(linked.linkedAt).toLocaleDateString()}`
              : 'Scan the code in Vibely › Settings › Phone app to see your progress here.'}
          </Text>
        </View>
      </Card>
      <Button
        label={linked ? 'Scan again' : 'Link to PC'}
        icon="link"
        kind="secondary"
        onPress={() => nav.push({ name: 'linkPc' })}
      />
      <SectionLabel>Playback</SectionLabel>
      <Pressable
        accessibilityRole="button"
        onPress={() => nav.push({ name: 'playbackSettings' })}
        style={styles.linkRow}
      >
        <Icon name="sliders" size={20} />
        <Text style={[styles.rowTitle, { flex: 1 }]}>Speed, skips, what plays, sleep timer</Text>
        <Icon name="chevronRight" size={18} color={colors.muted} />
      </Pressable>
      <AppUpdatesCard />
      <Button label="Show the welcome tour" kind="ghost" icon="sparkle" onPress={showIntroAgain} />
      <SectionLabel>About</SectionLabel>
      <Card style={{ padding: 14, gap: 6 }}>
        <Text style={styles.rowTitle}>Vibely Mobile {APP_VERSION}</Text>
        <Text style={styles.meta}>
          Course content {course.lessonIds.length} lessons · fingerprint {course.fingerprint}. Free
          software under GPL-3.0-or-later. Voice: Kokoro-82M (Apache-2.0).
        </Text>
      </Card>
    </ScrollView>
  );
};

const updateText = (state: UpdateState): string => {
  switch (state.status) {
    case 'idle':
      return 'Checks GitHub for a newer Vibely Mobile.';
    case 'checking':
      return 'Checking for updates…';
    case 'upToDate':
      return `You have the latest version. Checked ${new Date(state.checkedAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}.`;
    case 'available':
      return `Version ${state.update.version} is available (${(state.update.bytes / 1_048_576).toFixed(0)} MB).`;
    case 'downloading':
      return `Downloading version ${state.update.version}… ${Math.round(state.progress * 100)}%`;
    case 'ready':
      return `Version ${state.update.version} is downloaded and checked. Install it when you're ready; your progress and downloads stay.`;
    case 'error':
      return state.message;
  }
};

/** Settings › App updates: current version, check, download and install. */
const AppUpdatesCard = () => {
  const updates = useUpdates();
  const { state } = updates;
  const action =
    state.status === 'ready'
      ? { label: 'Install update', icon: 'download' as const, onPress: updates.install }
      : state.status === 'available' || (state.status === 'error' && state.update)
        ? { label: 'Download update', icon: 'download' as const, onPress: updates.download }
        : {
            label: 'Check for updates',
            icon: 'sparkle' as const,
            onPress: updates.check,
          };
  const working = state.status === 'checking' || state.status === 'downloading';
  return (
    <>
      <SectionLabel>App updates</SectionLabel>
      <Card style={{ overflow: 'hidden' }}>
        <View style={[styles.voiceCard, { paddingBottom: 6 }]}>
          <View
            style={[
              styles.voiceIcon,
              { backgroundColor: state.status === 'ready' ? colors.greenSoft : colors.panel2 },
            ]}
          >
            <Icon
              name={state.status === 'upToDate' ? 'check' : 'download'}
              size={24}
              color={state.status === 'ready' ? colors.green : colors.text}
            />
          </View>
          <View style={{ flex: 1, gap: 4 }}>
            <Text style={styles.rowTitle}>Vibely Mobile {APP_VERSION}</Text>
            <Text style={styles.meta} accessibilityLiveRegion="polite">
              {updateText(state)}
            </Text>
          </View>
        </View>
        {'update' in state && state.update && state.update.summary.length > 0 ? (
          <View
            style={styles.whatsNew}
            accessibilityLabel={`What's new in ${state.update.version}`}
          >
            <Text style={styles.kickerMuted}>What's new in {state.update.version}</Text>
            {state.update.summary.map((section) => (
              <View key={section.title} style={{ gap: 3 }}>
                {state.update?.summary.length === 1 && section.title === 'What changed' ? null : (
                  <Text style={styles.whatsNewTitle}>{section.title}</Text>
                )}
                {section.items.map((item) => (
                  <Text key={item} style={styles.whatsNewItem}>
                    • {item}
                  </Text>
                ))}
              </View>
            ))}
          </View>
        ) : null}
        {state.status === 'downloading' ? (
          <View style={{ paddingHorizontal: 14, paddingBottom: 8 }}>
            <ProgressBar value={state.progress} />
          </View>
        ) : null}
        <View style={{ paddingHorizontal: 14, paddingBottom: 12 }}>
          <Button
            label={working ? 'Please wait…' : action.label}
            icon={action.icon}
            kind={state.status === 'ready' ? 'primary' : 'secondary'}
            disabled={working}
            onPress={action.onPress}
          />
        </View>
        <Toggle
          label="Download updates automatically"
          help="Checks every few hours; you still confirm the install"
          on={updates.autoDownload}
          onChange={updates.setAutoDownload}
        />
      </Card>
    </>
  );
};

const styles = StyleSheet.create({
  page: { padding: 16, gap: 14, paddingBottom: 30 },
  row: { flexDirection: 'row', marginLeft: -8 },
  kicker: { fontFamily: fonts.bold, fontSize: 11, letterSpacing: 1.2, textTransform: 'uppercase' },
  kickerMuted: {
    color: colors.muted,
    fontFamily: fonts.bold,
    fontSize: 11,
    letterSpacing: 1.2,
    textTransform: 'uppercase',
  },
  whatsNew: {
    marginHorizontal: 14,
    marginBottom: 10,
    padding: 12,
    gap: 8,
    borderRadius: 10,
    backgroundColor: colors.panel2,
  },
  whatsNewTitle: { color: colors.text, fontFamily: fonts.semibold, fontSize: 13 },
  whatsNewItem: { color: colors.text, fontFamily: fonts.regular, fontSize: 13, lineHeight: 19 },
  big: { color: colors.text, fontFamily: fonts.heavy, fontSize: 24 },
  meta: { color: colors.muted, fontFamily: fonts.regular, fontSize: 12, lineHeight: 17 },
  lessonRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 12,
    paddingHorizontal: 14,
  },
  line: { borderTopWidth: 1, borderTopColor: colors.lineSoft },
  day: { width: 34, color: colors.muted, fontFamily: fonts.mono, fontSize: 12 },
  rowTitle: { color: colors.text, fontFamily: fonts.semibold, fontSize: 14 },
  voiceCard: { flexDirection: 'row', gap: 12, padding: 14, alignItems: 'center' },
  voiceIcon: {
    width: 48,
    height: 48,
    borderRadius: radius.md,
    backgroundColor: colors.accentSoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  packRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    padding: 10,
    borderRadius: radius.md,
    backgroundColor: colors.panel,
    borderWidth: 1,
    borderColor: colors.line,
  },
  notice: {
    gap: 6,
    padding: 12,
    borderRadius: radius.md,
    backgroundColor: colors.panel,
    borderWidth: 1,
    borderColor: colors.line,
  },
  retry: { color: colors.accent, fontFamily: fonts.semibold, fontSize: 13 },
  packState: { width: 40, height: 40, alignItems: 'center', justifyContent: 'center' },
  linkRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    padding: 14,
    borderRadius: radius.md,
    backgroundColor: colors.panel,
    borderWidth: 1,
    borderColor: colors.line,
  },
});
