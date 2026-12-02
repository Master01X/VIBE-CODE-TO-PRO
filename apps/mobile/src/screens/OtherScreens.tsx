import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { course, dayLabel, formatMinutes, minutesFor, shortDayLabel } from '../course';
import { Button, Card, IconButton, SectionLabel, Title } from '../components/ui';
import { Icon } from '../components/Icon';
import { WeekCover, weekPalette } from '../components/WeekCover';
import { lessonStatus, useAppState } from '../state/AppState';
import { useNavigation } from '../navigation';
import { usePlayer } from '../audio/PlayerProvider';
import { StatusChip } from './LearnScreen';
import { colors, fonts, radius } from '../theme';

/** One week, opened from the Learn course grid. */
export const WeekScreen = ({ week: number }: { week: number }) => {
  const app = useAppState();
  const nav = useNavigation();
  const player = usePlayer();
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
          {week.lessons.length} lessons ·{' '}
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
export const DownloadsScreen = () => (
  <ScrollView contentContainerStyle={styles.page}>
    <Title>Downloads</Title>
    <Card style={styles.voiceCard}>
      <View style={styles.voiceIcon}>
        <Icon name="headphones" size={26} color={colors.accent} />
      </View>
      <View style={{ flex: 1, gap: 4 }}>
        <Text style={styles.rowTitle}>Michael, the Vibely voice</Text>
        <Text style={styles.meta}>
          Each week can be downloaded once as recorded audio and then plays offline. Until a week is
          downloaded, the app reads it with your phone's own voice, also offline.
        </Text>
      </View>
    </Card>
    <SectionLabel>Weeks</SectionLabel>
    {course.weeks.map((week) => (
      <View key={week.week} style={styles.packRow}>
        <WeekCover week={week.week} size={48} showDrawing />
        <View style={{ flex: 1, gap: 2 }}>
          <Text style={styles.rowTitle}>
            Week {week.week} · {week.phase}
          </Text>
          <Text style={styles.meta}>Phone voice · recorded pack not published yet</Text>
        </View>
        <View style={styles.packState}>
          <Icon name="download" size={18} color={colors.faint} />
        </View>
      </View>
    ))}
  </ScrollView>
);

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
      <SectionLabel>About</SectionLabel>
      <Card style={{ padding: 14, gap: 6 }}>
        <Text style={styles.rowTitle}>Vibely Listen 0.1.0</Text>
        <Text style={styles.meta}>
          Course content {course.lessonIds.length} lessons · fingerprint {course.fingerprint}. Free
          software under GPL-3.0-or-later. Voice: Kokoro-82M (Apache-2.0).
        </Text>
      </Card>
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  page: { padding: 16, gap: 14, paddingBottom: 30 },
  row: { flexDirection: 'row', marginLeft: -8 },
  kicker: { fontFamily: fonts.bold, fontSize: 11, letterSpacing: 1.2, textTransform: 'uppercase' },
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
