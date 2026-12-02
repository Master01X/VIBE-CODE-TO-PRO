import { useEffect, useRef, useState } from 'react';
import { levelAt } from '@learn-to-vibe-code/shared';
import {
  Animated,
  Easing,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
  useWindowDimensions,
} from 'react-native';
import { dayLabel, lessonById, shortDayLabel, weekOf } from '../course';
import { Icon } from '../components/Icon';
import { IconButton } from '../components/ui';
import { WeekCover, weekPalette } from '../components/WeekCover';
import {
  REPEAT_LABELS,
  SLEEP_OPTIONS,
  formatClock,
  usePlayer,
  type PlayerValue,
} from '../audio/PlayerProvider';
import { useAppState } from '../state/AppState';
import { useNavigation } from '../navigation';
import { colors, fonts, radius } from '../theme';

const SPEEDS = [0.8, 1, 1.2, 1.5, 2] as const;
const BAR_COUNT = 28;
/** The bar under the playhead; bars to its left were just heard, to its right are coming up. */
const NOW_BAR = 9;
/** Seconds of audio per bar. */
const BAR_SECONDS = 0.1;

/**
 * The recorded voice's real loudness around the playhead, scrolling as it plays. For the phone
 * voice (no audio to measure) and older packs the bars breathe while it speaks.
 */
const Waveform = ({
  active,
  color,
  subscribe,
}: {
  active: boolean;
  color: string;
  subscribe: PlayerValue['subscribeProgress'];
}) => {
  const values = useRef(Array.from({ length: BAR_COUNT }, () => new Animated.Value(0.3))).current;
  const [measured, setMeasured] = useState(false);
  const measuredRef = useRef(false);

  useEffect(
    () =>
      subscribe((levels, seconds) => {
        const has = levels !== null;
        if (has !== measuredRef.current) {
          measuredRef.current = has;
          setMeasured(has);
        }
        if (!levels) return;
        values.forEach((value, index) => {
          const at = seconds + (index - NOW_BAR) * BAR_SECONDS;
          const level = (levelAt(levels, at) + levelAt(levels, at + BAR_SECONDS / 2)) / 2;
          Animated.timing(value, {
            toValue: 0.12 + level * 0.88,
            duration: 90,
            easing: Easing.linear,
            useNativeDriver: true,
          }).start();
        });
      }),
    [subscribe, values],
  );

  useEffect(() => {
    if (measured) return;
    if (!active) {
      values.forEach((value) =>
        Animated.timing(value, { toValue: 0.18, duration: 300, useNativeDriver: true }).start(),
      );
      return;
    }
    const loops = values.map((value, index) =>
      Animated.loop(
        Animated.sequence([
          Animated.timing(value, {
            toValue: 0.35 + ((index * 37) % 60) / 100,
            duration: 260 + ((index * 53) % 240),
            easing: Easing.inOut(Easing.quad),
            useNativeDriver: true,
          }),
          Animated.timing(value, {
            toValue: 0.2 + ((index * 17) % 30) / 100,
            duration: 240 + ((index * 29) % 220),
            easing: Easing.inOut(Easing.quad),
            useNativeDriver: true,
          }),
        ]),
      ),
    );
    loops.forEach((loop) => loop.start());
    return () => loops.forEach((loop) => loop.stop());
  }, [active, measured, values]);
  return (
    <View style={styles.wave} accessible={false}>
      {values.map((value, index) => (
        <Animated.View
          key={index}
          style={[
            styles.waveBar,
            {
              backgroundColor: color,
              opacity: measured && index > NOW_BAR ? 0.4 : 0.9,
              transform: [{ scaleY: value }],
            },
          ]}
        />
      ))}
    </View>
  );
};

export const NowPlayingScreen = () => {
  const player = usePlayer();
  const app = useAppState();
  const nav = useNavigation();
  const { width } = useWindowDimensions();
  const lesson = player.lesson;
  if (!lesson) {
    return (
      <View style={[styles.page, { justifyContent: 'center', alignItems: 'center', gap: 12 }]}>
        <Text style={styles.empty}>Nothing is playing.</Text>
        <Pressable onPress={nav.pop}>
          <Text style={{ color: colors.accent, fontFamily: fonts.semibold }}>Back</Text>
        </Pressable>
      </View>
    );
  }
  const week = weekOf(lesson);
  const palette = weekPalette(lesson.week);
  const segment = player.segments[player.segmentIndex];
  const playing = player.status === 'playing' || player.status === 'thinking';
  const progress = player.total > 0 ? player.elapsed / player.total : 0;
  const next = lessonById(player.queue[player.lessonIndex + 1]);
  const cover = Math.min(width - 80, 320);
  const repeatBadge = { off: undefined, lesson: '1', chapter: 'C', week: 'Q' }[player.repeat];
  const speed = app.settings.speed;
  const sleepLabel =
    player.sleep === 'off' ? 'Off' : player.sleep === 'end' ? 'End' : `${player.sleep}m`;

  return (
    <ScrollView contentContainerStyle={styles.page}>
      <View style={styles.top}>
        <IconButton icon="chevronDown" label="Close player" onPress={nav.pop} size={26} />
        <View style={{ alignItems: 'center' }}>
          <Text style={styles.from}>Playing from</Text>
          <Text style={styles.fromTitle}>
            Week {week.week} · {week.phase}
          </Text>
        </View>
        <IconButton
          icon="queue"
          label="Chapters and up next"
          onPress={() => nav.push({ name: 'queue' })}
        />
      </View>

      <View style={{ alignItems: 'center' }}>
        <WeekCover
          week={lesson.week}
          size={cover}
          big={shortDayLabel(lesson)}
          small={`WEEK ${week.week} · ${week.phase.toUpperCase()}`}
        />
      </View>

      <View style={{ gap: 4 }}>
        <View
          style={[
            styles.voice,
            player.voice === 'recorded' && {
              backgroundColor: palette.ground,
              borderColor: palette.line,
            },
          ]}
        >
          <Icon
            name={player.voice === 'recorded' ? 'headphones' : 'wave'}
            size={13}
            color={player.voice === 'recorded' ? palette.ink : colors.muted}
          />
          <Text style={[styles.voiceText, player.voice === 'recorded' && { color: palette.ink }]}>
            {player.voice === 'recorded' ? 'Michael' : 'Phone voice'}
          </Text>
        </View>
        <Text style={styles.title} numberOfLines={2}>
          {lesson.title}
        </Text>
        <Text style={[styles.chapter, { color: palette.ink }]} numberOfLines={1}>
          {player.status === 'thinking'
            ? 'Thinking time…'
            : `Chapter ${player.segmentIndex + 1} of ${player.segments.length} · ${segment?.title ?? ''}`}
        </Text>
      </View>

      <Waveform active={playing} color={palette.ink} subscribe={player.subscribeProgress} />

      <View style={{ gap: 6 }}>
        <View
          style={styles.progressTrack}
          accessibilityRole="progressbar"
          accessibilityValue={{ min: 0, max: 100, now: Math.round(progress * 100) }}
        >
          <View
            style={[
              styles.progressFill,
              { width: `${progress * 100}%`, backgroundColor: palette.ink },
            ]}
          />
          {player.chapterMarks.map((mark, index) => (
            <View key={index} style={[styles.tick, { left: `${mark * 100}%` }]} />
          ))}
          <View
            style={[styles.thumb, { left: `${progress * 100}%`, backgroundColor: palette.ink }]}
          />
        </View>
        <View style={styles.times}>
          <Text style={styles.time}>{formatClock(player.elapsed)}</Text>
          <Text style={styles.time}>−{formatClock(player.total - player.elapsed)}</Text>
        </View>
      </View>

      <View style={styles.controls}>
        <IconButton
          icon="shuffle"
          label="Shuffle up next"
          active={player.shuffle}
          color={colors.muted}
          onPress={player.toggleShuffle}
        />
        <IconButton
          icon="previous"
          label="Previous chapter"
          size={30}
          onPress={player.previousChapter}
        />
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={playing ? 'Pause' : 'Play'}
          onPress={player.toggle}
          style={({ pressed }) => [
            styles.play,
            { backgroundColor: palette.ink },
            pressed && { transform: [{ scale: 0.96 }] },
          ]}
        >
          <Icon name={playing ? 'pause' : 'play'} size={34} color={colors.accentInk} />
        </Pressable>
        <IconButton icon="next" label="Next chapter" size={30} onPress={player.nextChapter} />
        <IconButton
          icon="repeat"
          label={`Repeat: ${REPEAT_LABELS[player.repeat]}`}
          active={player.repeat !== 'off'}
          color={colors.muted}
          badge={repeatBadge}
          onPress={player.cycleRepeat}
        />
      </View>
      <Text style={styles.repeat}>
        Repeat:{' '}
        <Text style={{ color: colors.text, fontFamily: fonts.semibold }}>
          {REPEAT_LABELS[player.repeat]}
        </Text>
      </Text>

      <View style={styles.secondary}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`Back ${app.settings.skipBack} seconds`}
          onPress={player.skipBack}
          style={styles.pill}
        >
          <Icon name="back15" size={16} />
          <Text style={styles.pillText}>{app.settings.skipBack}</Text>
        </Pressable>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`Reading speed ${speed}×`}
          onPress={() =>
            app.updateSettings({
              speed:
                SPEEDS[(SPEEDS.indexOf(speed as (typeof SPEEDS)[number]) + 1) % SPEEDS.length]!,
            })
          }
          style={[styles.pill, { borderColor: palette.line, backgroundColor: palette.ground }]}
        >
          <Text style={[styles.pillText, { fontFamily: fonts.mono, color: palette.ink }]}>
            {speed.toFixed(1)}×
          </Text>
        </Pressable>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`Sleep timer ${sleepLabel}`}
          onPress={() =>
            player.setSleep(
              SLEEP_OPTIONS[(SLEEP_OPTIONS.indexOf(player.sleep) + 1) % SLEEP_OPTIONS.length]!,
            )
          }
          style={[
            styles.pill,
            player.sleep !== 'off' && {
              borderColor: colors.blueLine,
              backgroundColor: colors.blueSoft,
            },
          ]}
        >
          <Icon name="moon" size={16} color={player.sleep !== 'off' ? colors.blue : colors.text} />
          <Text style={[styles.pillText, player.sleep !== 'off' && { color: colors.blue }]}>
            {sleepLabel}
          </Text>
        </Pressable>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`Forward ${app.settings.skipForward} seconds`}
          onPress={player.skipForward}
          style={styles.pill}
        >
          <Text style={styles.pillText}>{app.settings.skipForward}</Text>
          <Icon name="forward30" size={16} />
        </Pressable>
      </View>

      <View style={styles.caption}>
        <Icon name="sparkle" size={14} color={palette.ink} />
        <Text style={styles.captionText} numberOfLines={3}>
          {player.sentence || '…'}
        </Text>
      </View>

      {next ? (
        <Pressable
          accessibilityRole="button"
          onPress={() => nav.push({ name: 'queue' })}
          style={styles.upNext}
        >
          <Text style={styles.upNextLabel}>Up next</Text>
          <WeekCover week={next.week} size={30} showDrawing={false} />
          <Text style={styles.upNextTitle} numberOfLines={1}>
            {dayLabel(next)} · {next.title}
          </Text>
          <Icon name="chevronRight" size={18} color={colors.muted} />
        </Pressable>
      ) : null}
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  page: { padding: 20, paddingTop: 8, gap: 16, paddingBottom: 30 },
  empty: { color: colors.muted, fontFamily: fonts.regular, fontSize: 15 },
  top: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  from: {
    color: colors.muted,
    fontFamily: fonts.bold,
    fontSize: 10,
    letterSpacing: 1.4,
    textTransform: 'uppercase',
  },
  fromTitle: { color: colors.text, fontFamily: fonts.semibold, fontSize: 13 },
  voice: {
    alignSelf: 'flex-start',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    height: 24,
    paddingHorizontal: 9,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: colors.line,
    backgroundColor: colors.panel,
    marginBottom: 4,
  },
  voiceText: { color: colors.muted, fontFamily: fonts.semibold, fontSize: 11 },
  title: { color: colors.text, fontFamily: fonts.heavy, fontSize: 21, lineHeight: 27 },
  chapter: { fontFamily: fonts.semibold, fontSize: 13 },
  wave: { height: 34, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  waveBar: { width: 5, height: 34, borderRadius: 3, opacity: 0.85 },
  progressTrack: { height: 22, justifyContent: 'center' },
  progressFill: { position: 'absolute', left: 0, height: 5, borderRadius: 3 },
  tick: {
    position: 'absolute',
    width: 3,
    height: 9,
    marginLeft: -1,
    borderRadius: 2,
    backgroundColor: colors.bg,
  },
  thumb: { position: 'absolute', width: 16, height: 16, marginLeft: -8, borderRadius: 8 },
  times: { flexDirection: 'row', justifyContent: 'space-between' },
  time: { color: colors.muted, fontFamily: fonts.mono, fontSize: 12 },
  controls: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  play: { width: 78, height: 78, borderRadius: 39, alignItems: 'center', justifyContent: 'center' },
  repeat: {
    color: colors.muted,
    fontFamily: fonts.regular,
    fontSize: 12,
    textAlign: 'center',
    marginTop: -8,
  },
  secondary: { flexDirection: 'row', gap: 8 },
  pill: {
    flex: 1,
    height: 48,
    borderRadius: radius.sm + 2,
    borderWidth: 1,
    borderColor: colors.line,
    backgroundColor: colors.panel,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 5,
  },
  pillText: { color: colors.text, fontFamily: fonts.semibold, fontSize: 13 },
  caption: {
    flexDirection: 'row',
    gap: 8,
    padding: 12,
    borderRadius: radius.md,
    backgroundColor: colors.panel,
    borderWidth: 1,
    borderColor: colors.line,
  },
  captionText: {
    flex: 1,
    color: colors.text,
    fontFamily: fonts.regular,
    fontSize: 13,
    lineHeight: 19,
  },
  upNext: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    padding: 10,
    borderRadius: radius.md,
    backgroundColor: colors.panel,
    borderWidth: 1,
    borderColor: colors.line,
  },
  upNextLabel: {
    color: colors.muted,
    fontFamily: fonts.bold,
    fontSize: 10,
    letterSpacing: 1.2,
    textTransform: 'uppercase',
  },
  upNextTitle: { flex: 1, color: colors.text, fontFamily: fonts.semibold, fontSize: 13 },
});
