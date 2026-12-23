import { Pressable, ScrollView, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import { course, dayLabel, lessonById, shortDayLabel, weekOf, type CourseLesson } from '../course';
import { Button, Card, ProgressBar, SectionLabel } from '../components/ui';
import { WeekCover, weekPalette } from '../components/WeekCover';
import { lessonStatus, useAppState, type LessonStatus } from '../state/AppState';
import { useNavigation } from '../navigation';
import { usePlayerControls } from '../audio/PlayerProvider';
import { colors, fonts, radius } from '../theme';

const STATUS_LABEL: Record<LessonStatus, string> = {
  passed: 'Passed',
  current: 'Current',
  listened: 'Listened',
  ahead: 'Ahead',
};

export const StatusChip = ({ status }: { status: LessonStatus }) => (
  <View
    style={[
      chip.base,
      status === 'passed' && { backgroundColor: colors.greenSoft },
      status === 'current' && { backgroundColor: colors.accent },
      status === 'listened' && { backgroundColor: colors.blueSoft },
    ]}
  >
    <Text
      style={[
        chip.text,
        status === 'passed' && { color: colors.green },
        status === 'current' && { color: colors.accentInk },
        status === 'listened' && { color: colors.blue },
      ]}
    >
      {STATUS_LABEL[status]}
    </Text>
  </View>
);

export const LearnScreen = () => {
  const app = useAppState();
  const nav = useNavigation();
  const player = usePlayerControls();
  const current: CourseLesson =
    lessonById(app.lastLessonId) ??
    lessonById(app.pcLink?.currentLessonId) ??
    course.weeks[0]!.lessons[0]!;
  const week = weekOf(current);
  const position = app.positions[current.id] ?? 0;
  const progress = current.segments.length > 0 ? position / current.segments.length : 0;
  const passed = new Set(app.pcLink?.passedLessonIds ?? []);
  const tile = Math.floor((useWindowDimensions().width - 36 - 20) / 3);

  return (
    <ScrollView contentContainerStyle={styles.page}>
      <View style={styles.header}>
        <View style={styles.brand}>
          <View style={styles.brandBar} />
          <Text style={styles.brandText}>Vibely Mobile</Text>
        </View>
        <Pressable
          accessibilityRole="button"
          onPress={() => nav.push({ name: 'linkPc' })}
          style={styles.linkChip}
        >
          <View
            style={[styles.dot, { backgroundColor: app.pcLink ? colors.green : colors.faint }]}
          />
          <Text style={styles.linkText}>{app.pcLink ? 'Linked to PC' : 'Link to PC'}</Text>
        </Pressable>
      </View>

      <Card style={styles.continueCard}>
        <View style={styles.continueRow}>
          <WeekCover
            week={current.week}
            size={84}
            big={shortDayLabel(current)}
            showDrawing={false}
          />
          <View style={{ flex: 1, gap: 4 }}>
            <Text style={styles.kicker}>
              Continue · Week {current.week} · {dayLabel(current)}
            </Text>
            <Text style={styles.lessonTitle} numberOfLines={2}>
              {current.title}
            </Text>
            <Text style={styles.meta}>
              Part {Math.min(position + 1, current.segments.length)} of {current.segments.length}
            </Text>
          </View>
        </View>
        <ProgressBar value={progress} />
        <View style={styles.buttons}>
          <Button
            label="Walkthrough"
            icon="text"
            style={{ flex: 1 }}
            onPress={() => nav.push({ name: 'walkthrough', lessonId: current.id })}
          />
          <Button
            label="Audio only"
            icon="headphones"
            kind="secondary"
            style={{ flex: 1 }}
            onPress={() => {
              const ids = week.lessons.map((lesson) => lesson.id);
              player.playQueue(ids, ids.indexOf(current.id), position);
              nav.push({ name: 'nowPlaying' });
            }}
          />
        </View>
      </Card>

      <SectionLabel
        right={`${week.lessons.filter((lesson) => passed.has(lesson.id)).length} of ${week.lessons.length} passed on PC`}
      >
        Week {week.week} · {week.phase}
      </SectionLabel>
      <Card style={{ overflow: 'hidden' }}>
        {week.lessons.map((lesson, index) => (
          <Pressable
            key={lesson.id}
            accessibilityRole="button"
            accessibilityLabel={`${dayLabel(lesson)}: ${lesson.title}`}
            onPress={() => nav.push({ name: 'walkthrough', lessonId: lesson.id })}
            style={[styles.lessonRow, index > 0 && styles.rowLine]}
          >
            <Text style={styles.day}>{shortDayLabel(lesson)}</Text>
            <Text style={styles.rowTitle} numberOfLines={1}>
              {lesson.title}
            </Text>
            <StatusChip status={lessonStatus(app, lesson.id)} />
          </Pressable>
        ))}
      </Card>

      <SectionLabel>Course</SectionLabel>
      <View style={styles.weekGrid}>
        {course.weeks.map((item) => {
          const done = item.lessons.filter((lesson) => passed.has(lesson.id)).length;
          const palette = weekPalette(item.week);
          return (
            <Pressable
              key={item.week}
              accessibilityRole="button"
              accessibilityLabel={`Week ${item.week}, ${item.phase}, ${done} of ${item.lessons.length} passed`}
              onPress={() => nav.push({ name: 'week', week: item.week })}
              style={[styles.weekTile, { width: tile, height: tile }]}
            >
              <WeekCover week={item.week} size={tile} labelled />
              <Text style={[styles.weekNumber, { color: palette.ink }]}>W{item.week}</Text>
              <View style={styles.weekBar}>
                <ProgressBar value={done / item.lessons.length} color={palette.ink} height={3} />
              </View>
            </Pressable>
          );
        })}
      </View>
    </ScrollView>
  );
};

const chip = StyleSheet.create({
  base: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 99,
    backgroundColor: colors.panel2,
  },
  text: { color: colors.muted, fontFamily: fonts.semibold, fontSize: 11 },
});

const styles = StyleSheet.create({
  page: { padding: 18, gap: 16, paddingBottom: 28 },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  brand: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  brandBar: { width: 4, height: 22, borderRadius: 2, backgroundColor: colors.accent },
  brandText: { color: colors.text, fontFamily: fonts.heavy, fontSize: 19 },
  linkChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    height: 36,
    paddingHorizontal: 12,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: colors.line,
    backgroundColor: colors.panel,
  },
  dot: { width: 7, height: 7, borderRadius: 4 },
  linkText: { color: colors.muted, fontFamily: fonts.medium, fontSize: 12 },
  continueCard: { padding: 16, gap: 14 },
  continueRow: { flexDirection: 'row', gap: 14, alignItems: 'center' },
  kicker: {
    color: colors.accent,
    fontFamily: fonts.bold,
    fontSize: 11,
    letterSpacing: 0.9,
    textTransform: 'uppercase',
  },
  lessonTitle: { color: colors.text, fontFamily: fonts.bold, fontSize: 16, lineHeight: 21 },
  meta: { color: colors.muted, fontFamily: fonts.regular, fontSize: 12 },
  buttons: { flexDirection: 'row', gap: 10 },
  lessonRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    minHeight: 48,
    paddingHorizontal: 14,
  },
  rowLine: { borderTopWidth: 1, borderTopColor: colors.lineSoft },
  day: { width: 34, color: colors.muted, fontFamily: fonts.mono, fontSize: 12 },
  rowTitle: { flex: 1, color: colors.text, fontFamily: fonts.medium, fontSize: 14 },
  weekGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  weekTile: { borderRadius: radius.md, overflow: 'hidden' },
  weekNumber: { position: 'absolute', left: 10, bottom: 14, fontFamily: fonts.heavy, fontSize: 20 },
  weekBar: { position: 'absolute', left: 10, right: 10, bottom: 8 },
});
