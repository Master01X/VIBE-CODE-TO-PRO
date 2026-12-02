import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { dayLabel, lessonById, minutesFor, shortDayLabel } from '../course';
import { Card, IconButton, SectionLabel } from '../components/ui';
import { Icon } from '../components/Icon';
import { WeekCover } from '../components/WeekCover';
import { usePlayer } from '../audio/PlayerProvider';
import { useAppState } from '../state/AppState';
import { useNavigation } from '../navigation';
import { colors, fonts, radius } from '../theme';

export const QueueScreen = () => {
  const player = usePlayer();
  const app = useAppState();
  const nav = useNavigation();
  const lesson = player.lesson;
  const upNext = player.queue
    .slice(player.lessonIndex + 1)
    .map((id) => lessonById(id)!)
    .filter(Boolean);

  return (
    <View style={{ flex: 1 }}>
      <View style={styles.header}>
        <IconButton icon="chevronDown" label="Back" onPress={nav.pop} size={26} />
        <Text style={styles.title}>Queue</Text>
        {upNext.length > 0 ? (
          <Pressable accessibilityRole="button" onPress={player.clearUpNext} style={styles.clear}>
            <Text style={styles.clearText}>Clear up next</Text>
          </Pressable>
        ) : null}
      </View>
      <ScrollView contentContainerStyle={styles.page}>
        {lesson ? (
          <>
            <SectionLabel>Now playing · chapters</SectionLabel>
            <Card style={styles.nowCard}>
              <WeekCover
                week={lesson.week}
                size={52}
                big={shortDayLabel(lesson)}
                showDrawing={false}
              />
              <View style={{ flex: 1, gap: 3 }}>
                <Text style={styles.rowTitle} numberOfLines={2}>
                  {lesson.title}
                </Text>
                <Text style={styles.meta}>
                  Week {lesson.week} · {dayLabel(lesson)} · {player.segments.length} chapters
                </Text>
              </View>
            </Card>
            <Card style={{ overflow: 'hidden' }}>
              {player.segments.map((segment, index) => {
                const state =
                  index < player.segmentIndex
                    ? 'done'
                    : index === player.segmentIndex
                      ? 'now'
                      : 'next';
                return (
                  <Pressable
                    key={segment.id}
                    accessibilityRole="button"
                    accessibilityLabel={`Play chapter ${index + 1}: ${segment.title}`}
                    onPress={() => player.jumpToChapter(index)}
                    style={[
                      styles.chapter,
                      index > 0 && styles.line,
                      state === 'now' && { backgroundColor: '#1b1d1a' },
                    ]}
                  >
                    <View style={styles.mark}>
                      {state === 'done' ? (
                        <Icon name="check" size={16} color={colors.green} strokeWidth={2.6} />
                      ) : state === 'now' ? (
                        <Icon name="wave" size={16} color={colors.accent} />
                      ) : (
                        <Text style={styles.number}>{index + 1}</Text>
                      )}
                    </View>
                    <Text
                      style={[
                        styles.chapterTitle,
                        state === 'now' && { color: colors.accent, fontFamily: fonts.bold },
                        state === 'done' && { color: colors.muted },
                      ]}
                      numberOfLines={1}
                    >
                      {segment.title}
                    </Text>
                    <Text style={styles.kind}>
                      {segment.kind === 'step'
                        ? ''
                        : segment.kind === 'solution' || segment.kind === 'practice'
                          ? 'Solution'
                          : 'Quiz'}
                    </Text>
                  </Pressable>
                );
              })}
            </Card>
          </>
        ) : (
          <Text style={styles.meta}>Nothing is playing yet. Pick a week in the Player.</Text>
        )}

        <SectionLabel right={app.settings.autoplay ? 'Auto-play on' : 'Auto-play off'}>
          Up next
        </SectionLabel>
        {upNext.length === 0 ? (
          <Text style={styles.meta}>Nothing queued after this lesson.</Text>
        ) : null}
        {upNext.map((item) => (
          <View key={item.id} style={styles.upRow}>
            <WeekCover week={item.week} size={42} big={shortDayLabel(item)} showDrawing={false} />
            <View style={{ flex: 1, gap: 2 }}>
              <Text style={styles.rowTitle} numberOfLines={1}>
                {item.title}
              </Text>
              <Text style={styles.meta}>
                {dayLabel(item)} · {minutesFor(item, app.settings.include)} min
              </Text>
            </View>
            <IconButton
              icon="close"
              label={`Remove ${item.title} from the queue`}
              color={colors.muted}
              size={18}
              onPress={() => player.removeFromQueue(item.id)}
            />
          </View>
        ))}
        <Pressable accessibilityRole="button" onPress={() => nav.pop()} style={styles.add}>
          <Icon name="plus" size={16} color={colors.muted} strokeWidth={2.4} />
          <Text style={styles.addText}>Add lessons from the library</Text>
        </Pressable>
      </ScrollView>
    </View>
  );
};

const styles = StyleSheet.create({
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 8,
    paddingTop: 6,
  },
  title: { flex: 1, color: colors.text, fontFamily: fonts.heavy, fontSize: 18 },
  clear: {
    height: 36,
    paddingHorizontal: 12,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: colors.line,
    backgroundColor: colors.panel,
    justifyContent: 'center',
    marginRight: 8,
  },
  clearText: { color: colors.muted, fontFamily: fonts.semibold, fontSize: 12 },
  page: { padding: 16, gap: 12, paddingBottom: 30 },
  nowCard: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 12 },
  rowTitle: { color: colors.text, fontFamily: fonts.semibold, fontSize: 14 },
  meta: { color: colors.muted, fontFamily: fonts.regular, fontSize: 12 },
  chapter: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    minHeight: 50,
    paddingHorizontal: 12,
    backgroundColor: colors.panel,
  },
  line: { borderTopWidth: 1, borderTopColor: colors.lineSoft },
  mark: { width: 26, alignItems: 'center' },
  number: { color: colors.muted, fontFamily: fonts.mono, fontSize: 12 },
  chapterTitle: { flex: 1, color: colors.text, fontFamily: fonts.medium, fontSize: 14 },
  kind: { color: colors.muted, fontFamily: fonts.semibold, fontSize: 11 },
  upRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingLeft: 12,
    paddingVertical: 6,
    borderRadius: radius.md,
    backgroundColor: colors.panel,
    borderWidth: 1,
    borderColor: colors.line,
  },
  add: {
    height: 48,
    borderRadius: radius.sm + 2,
    borderWidth: 1,
    borderStyle: 'dashed',
    borderColor: colors.line,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  addText: { color: colors.muted, fontFamily: fonts.semibold, fontSize: 13 },
});
