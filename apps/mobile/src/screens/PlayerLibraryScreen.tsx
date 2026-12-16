import { useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import {
  course,
  dayLabel,
  formatMinutes,
  lessonById,
  minutesFor,
  chaptersFor,
  shortDayLabel,
  type CourseWeek,
} from '../course';
import { Card, Chip, IconButton, ProgressBar, Title } from '../components/ui';
import { Icon } from '../components/Icon';
import { WeekCover, weekPalette } from '../components/WeekCover';
import { useAppState } from '../state/AppState';
import { usePlayerControls } from '../audio/PlayerProvider';
import { usePacks } from '../audio/packs';
import { useNavigation } from '../navigation';
import { colors, fonts, radius } from '../theme';

export const PlayerLibraryScreen = () => {
  const app = useAppState();
  const player = usePlayerControls();
  const nav = useNavigation();
  const packs = usePacks();
  const [query, setQuery] = useState('');
  const [openWeek, setOpenWeek] = useState<number | null>(
    lessonById(player.lessonId ?? app.lastLessonId)?.week ?? 1,
  );
  const include = app.settings.include;

  const weeks = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return course.weeks;
    return course.weeks
      .map((week) => ({
        ...week,
        lessons: week.lessons.filter(
          (lesson) =>
            lesson.title.toLowerCase().includes(q) || week.phase.toLowerCase().includes(q),
        ),
      }))
      .filter((week) => week.lessons.length > 0);
  }, [query]);

  const playWeek = (week: CourseWeek, startIndex = 0) => {
    player.playQueue(
      week.lessons.map((lesson) => lesson.id),
      startIndex,
      startIndex === 0 ? 0 : (app.positions[week.lessons[startIndex]!.id] ?? 0),
    );
    nav.push({ name: 'nowPlaying' });
  };

  return (
    <ScrollView contentContainerStyle={styles.page} keyboardShouldPersistTaps="handled">
      <View style={styles.header}>
        <Title>Player</Title>
        <View style={{ flexDirection: 'row' }}>
          <IconButton icon="queue" label="Queue" onPress={() => nav.push({ name: 'queue' })} />
          <IconButton
            icon="sliders"
            label="Playback settings"
            onPress={() => nav.push({ name: 'playbackSettings' })}
          />
        </View>
      </View>

      <View style={styles.search}>
        <Icon name="search" size={18} color={colors.muted} />
        <TextInput
          accessibilityLabel="Search lessons"
          placeholder="Search lessons, topics, weeks"
          placeholderTextColor={colors.faint}
          value={query}
          onChangeText={setQuery}
          style={styles.searchInput}
        />
      </View>

      <View style={styles.chips} accessibilityLabel="What to play">
        <Chip label="Lessons" on locked />
        <Chip
          label="Worked solutions"
          on={include.solution}
          onPress={() => app.setInclude('solution', !include.solution)}
        />
        <Chip
          label="Quiz answers"
          on={include.quiz}
          onPress={() => app.setInclude('quiz', !include.quiz)}
        />
      </View>

      {weeks.map((week) => {
        const palette = weekPalette(week.week);
        const minutes = week.lessons.reduce((sum, lesson) => sum + minutesFor(lesson, include), 0);
        const open = openWeek === week.week || query.trim().length > 0;
        return (
          <Card key={week.week} style={{ overflow: 'hidden' }}>
            <Pressable
              accessibilityRole="button"
              accessibilityState={{ expanded: open }}
              accessibilityLabel={`Week ${week.week}, ${week.phase}`}
              onPress={() => setOpenWeek(open ? null : week.week)}
              style={styles.weekHead}
            >
              <WeekCover week={week.week} size={64} />
              <View style={{ flex: 1, gap: 3 }}>
                <Text style={[styles.weekKicker, { color: palette.ink }]}>Week {week.week}</Text>
                <Text style={styles.weekTitle}>{week.phase}</Text>
                <Text style={styles.meta}>
                  {week.lessons.length} {week.lessons.length === 1 ? 'lesson' : 'lessons'} ·{' '}
                  {formatMinutes(minutes)} ·{' '}
                  {packs.installed.has(week.week) ? 'Michael' : 'phone voice'}
                </Text>
              </View>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={`Play week ${week.week}`}
                onPress={() => playWeek(week)}
                style={[styles.playWeek, { backgroundColor: palette.ink }]}
              >
                <Icon name="play" size={20} color={colors.accentInk} />
              </Pressable>
            </Pressable>
            {open &&
              week.lessons.map((lesson, index) => {
                const isCurrent = player.lessonId === lesson.id;
                const position = app.positions[lesson.id] ?? 0;
                const chapters = chaptersFor(lesson, include);
                const played = app.finished.includes(lesson.id)
                  ? 1
                  : Math.min(1, position / Math.max(1, chapters));
                return (
                  <Pressable
                    key={lesson.id}
                    accessibilityRole="button"
                    accessibilityLabel={`Play ${dayLabel(lesson)}: ${lesson.title}`}
                    onPress={() => playWeek(week, index)}
                    style={[styles.track, isCurrent && styles.trackCurrent]}
                  >
                    <View style={styles.trackMark}>
                      {isCurrent ? (
                        <Icon name="wave" size={18} color={colors.accent} />
                      ) : (
                        <Text style={styles.trackNumber}>{shortDayLabel(lesson)}</Text>
                      )}
                    </View>
                    <View style={{ flex: 1, gap: 3 }}>
                      <Text
                        style={[styles.trackTitle, isCurrent && { color: colors.accent }]}
                        numberOfLines={1}
                      >
                        {lesson.title}
                      </Text>
                      <Text style={styles.meta}>
                        {dayLabel(lesson)} · {minutesFor(lesson, include)} min · {chapters} chapters
                      </Text>
                      <ProgressBar
                        value={played}
                        color={played >= 1 ? colors.green : colors.accent}
                        height={3}
                      />
                    </View>
                  </Pressable>
                );
              })}
          </Card>
        );
      })}
      {weeks.length === 0 && <Text style={styles.empty}>No lessons match “{query}”.</Text>}
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  page: { padding: 16, gap: 14, paddingBottom: 28 },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  search: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    height: 46,
    paddingHorizontal: 14,
    borderRadius: radius.md,
    backgroundColor: colors.panel,
    borderWidth: 1,
    borderColor: colors.line,
  },
  searchInput: {
    flex: 1,
    color: colors.text,
    fontFamily: fonts.regular,
    fontSize: 14,
    paddingVertical: 0,
  },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  weekHead: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 14 },
  weekKicker: {
    fontFamily: fonts.bold,
    fontSize: 11,
    letterSpacing: 1,
    textTransform: 'uppercase',
  },
  weekTitle: { color: colors.text, fontFamily: fonts.bold, fontSize: 15 },
  meta: { color: colors.muted, fontFamily: fonts.regular, fontSize: 12 },
  playWeek: {
    width: 48,
    height: 48,
    borderRadius: 24,
    alignItems: 'center',
    justifyContent: 'center',
  },
  track: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 11,
    paddingLeft: 14,
    paddingRight: 14,
    borderTopWidth: 1,
    borderTopColor: colors.lineSoft,
  },
  trackCurrent: { backgroundColor: '#1b1d1a' },
  trackMark: { width: 34, alignItems: 'center' },
  trackNumber: { color: colors.muted, fontFamily: fonts.mono, fontSize: 12 },
  trackTitle: { color: colors.text, fontFamily: fonts.semibold, fontSize: 14 },
  empty: {
    color: colors.muted,
    fontFamily: fonts.regular,
    fontSize: 14,
    textAlign: 'center',
    marginTop: 20,
  },
});
