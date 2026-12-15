import { useCallback, useEffect, useRef, useState, type ComponentRef } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import type { SpeechBlock } from '@learn-to-vibe-code/shared';
import { dayLabel, lessonById, partOf } from '../course';
import { Icon } from '../components/Icon';
import { LessonBlock } from '../components/LessonBlock';
import { IconButton } from '../components/ui';
import { weekPalette } from '../components/WeekCover';
import { usePlayer } from '../audio/PlayerProvider';
import { useAppState } from '../state/AppState';
import { useNavigation } from '../navigation';
import { colors, fonts, radius } from '../theme';

const EVERYTHING = { lesson: true, solution: true, quiz: true } as const;
const PART_COLOR = { lesson: colors.accent, solution: colors.blue, quiz: colors.green } as const;
const PART_LABEL = { lesson: 'Lesson step', solution: 'Worked solution', quiz: 'Quiz' } as const;
const SIZES = [15, 17, 20] as const;
/** How long the page stays where the reader scrolled it while the voice goes on. */
const SCROLL_PAUSE_MS = 6_000;

/** A table names its columns on its first row only. */
const columnsOf = (blocks: readonly SpeechBlock[], index: number): readonly string[] => {
  for (let row = index; row >= 0 && blocks[row]!.k === 'row'; row -= 1) {
    const { h } = blocks[row]!;
    if (h) return h;
  }
  return NO_COLUMNS;
};
const NO_COLUMNS: readonly string[] = [];

export const WalkthroughScreen = ({ lessonId }: { lessonId: string }) => {
  const lesson = lessonById(lessonId)!;
  const player = usePlayer();
  const app = useAppState();
  const nav = useNavigation();
  const [localSegment, setLocalSegment] = useState(app.positions[lessonId] ?? 0);
  const [size, setSize] = useState<(typeof SIZES)[number]>(17);
  const scroll = useRef<ComponentRef<typeof ScrollView>>(null);
  const isActive =
    player.lesson?.id === lessonId && player.segments.length === lesson.segments.length;
  const segmentIndex = isActive ? player.segmentIndex : localSegment;
  const segment = lesson.segments[segmentIndex] ?? lesson.segments[0]!;
  const part = partOf(segment);
  const playing = isActive && (player.status === 'playing' || player.status === 'thinking');
  const palette = weekPalette(lesson.week);
  const stepNumber = lesson.segments.filter((s) => s.kind === 'step').indexOf(segment) + 1;

  const sentence = isActive ? player.sentenceIndex : -1;
  const activeBlock = segment.blocks.findIndex(
    ({ s, n }) => sentence >= s && sentence < s + Math.max(1, n),
  );
  /** Where each block starts, to keep the one being read in view. */
  const tops = useRef<number[]>([]);
  const touchedAt = useRef(0);
  const placeBlock = useCallback((index: number, y: number) => {
    tops.current[index] = y;
  }, []);

  useEffect(() => {
    tops.current = [];
    touchedAt.current = 0;
    scroll.current?.scrollTo({ y: 0, animated: false });
  }, [lessonId, segmentIndex]);

  // Follow the voice, unless the reader scrolled a moment ago.
  useEffect(() => {
    const top = tops.current[activeBlock];
    if (top === undefined || Date.now() - touchedAt.current < SCROLL_PAUSE_MS) return;
    scroll.current?.scrollTo({ y: Math.max(0, top - 110), animated: true });
  }, [activeBlock]);

  const start = (segmentAt: number) => {
    player.playQueue([lessonId], 0, segmentAt, EVERYTHING);
  };
  const goTo = (target: number) => {
    const clamped = Math.max(0, Math.min(lesson.segments.length - 1, target));
    if (isActive) player.jumpToChapter(clamped);
    else setLocalSegment(clamped);
  };

  return (
    <View style={{ flex: 1 }}>
      <View style={styles.header}>
        <View style={styles.headerRow}>
          <IconButton icon="chevronLeft" label="Back" onPress={nav.pop} />
          <View style={{ flex: 1 }}>
            <Text style={styles.kicker}>
              Week {lesson.week} · {dayLabel(lesson)}
            </Text>
            <Text style={styles.headerTitle} numberOfLines={1}>
              {lesson.title}
            </Text>
          </View>
        </View>
        <View
          style={styles.strip}
          accessibilityLabel={`Part ${segmentIndex + 1} of ${lesson.segments.length}`}
        >
          {lesson.segments.map((item, index) => {
            const color = PART_COLOR[partOf(item)];
            return (
              <Pressable
                key={item.id}
                accessibilityRole="button"
                accessibilityLabel={`Go to ${item.title}`}
                onPress={() => goTo(index)}
                hitSlop={{ top: 10, bottom: 10 }}
                style={[
                  styles.stripItem,
                  {
                    backgroundColor: index <= segmentIndex ? color : colors.line,
                    height: index === segmentIndex ? 6 : 4,
                  },
                ]}
              />
            );
          })}
        </View>
        <View style={styles.legend}>
          {(['lesson', 'solution', 'quiz'] as const).map((key) => (
            <View key={key} style={styles.legendItem}>
              <View style={[styles.legendDot, { backgroundColor: PART_COLOR[key] }]} />
              <Text style={styles.legendText}>
                {key === 'lesson' ? 'Lesson steps' : PART_LABEL[key]}
              </Text>
            </View>
          ))}
        </View>
      </View>

      <ScrollView
        ref={scroll}
        contentContainerStyle={styles.article}
        onScrollBeginDrag={() => {
          touchedAt.current = Date.now();
        }}
      >
        <Text style={[styles.partLabel, { color: PART_COLOR[part] }]}>
          {part === 'lesson' && stepNumber > 0
            ? `Step ${stepNumber} of ${lesson.segments.filter((s) => s.kind === 'step').length}`
            : PART_LABEL[part]}
        </Text>
        <Text style={styles.segmentTitle}>{segment.title}</Text>
        {segment.blocks.map((block, index) => (
          <LessonBlock
            key={`${segment.id}-${index}`}
            index={index}
            block={block}
            columns={columnsOf(segment.blocks, index)}
            follows={segment.blocks[index - 1]?.k === block.k}
            size={size}
            ink={palette.ink}
            ground={palette.ground}
            now={sentence >= block.s && sentence < block.s + block.n ? sentence - block.s : -1}
            onPlace={placeBlock}
          />
        ))}
        {player.status === 'thinking' && isActive ? (
          <View style={styles.thinking}>
            <Icon name="sparkle" size={16} color={colors.green} />
            <Text style={styles.thinkingText}>Think about your answer…</Text>
          </View>
        ) : null}
      </ScrollView>

      <View style={styles.footer}>
        <View style={styles.controls}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={`Reading speed ${app.settings.speed}×`}
            onPress={() => {
              const speeds = [0.8, 1, 1.2, 1.5, 2];
              app.updateSettings({
                speed: speeds[(speeds.indexOf(app.settings.speed) + 1) % speeds.length]!,
              });
            }}
            style={styles.side}
          >
            <Text style={[styles.sideText, { fontFamily: fonts.mono }]}>
              {app.settings.speed.toFixed(1)}×
            </Text>
          </Pressable>
          <IconButton
            icon="previous"
            label="Previous part"
            size={28}
            onPress={() => goTo(segmentIndex - 1)}
          />
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={playing ? 'Pause' : 'Play'}
            onPress={() => (isActive ? player.toggle() : start(segmentIndex))}
            style={[styles.play, { backgroundColor: palette.ink }]}
          >
            <Icon name={playing ? 'pause' : 'play'} size={28} color={colors.accentInk} />
          </Pressable>
          <IconButton
            icon="next"
            label="Next part"
            size={28}
            onPress={() => goTo(segmentIndex + 1)}
          />
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Text size"
            onPress={() => setSize(SIZES[(SIZES.indexOf(size) + 1) % SIZES.length]!)}
            style={styles.side}
          >
            <Text style={styles.sideText}>Aa</Text>
          </Pressable>
        </View>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  header: {
    paddingHorizontal: 12,
    paddingBottom: 12,
    gap: 10,
    borderBottomWidth: 1,
    borderBottomColor: colors.panel2,
  },
  headerRow: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  kicker: {
    color: colors.muted,
    fontFamily: fonts.bold,
    fontSize: 11,
    letterSpacing: 0.9,
    textTransform: 'uppercase',
  },
  headerTitle: { color: colors.text, fontFamily: fonts.bold, fontSize: 15 },
  strip: { flexDirection: 'row', gap: 3, alignItems: 'center', paddingHorizontal: 4 },
  stripItem: { flex: 1, borderRadius: 99 },
  legend: { flexDirection: 'row', gap: 14, paddingHorizontal: 4 },
  legendItem: { flexDirection: 'row', alignItems: 'center', gap: 5 },
  legendDot: { width: 8, height: 8, borderRadius: 2 },
  legendText: { color: colors.muted, fontFamily: fonts.regular, fontSize: 11 },
  article: { padding: 20, paddingBottom: 40 },
  partLabel: {
    fontFamily: fonts.bold,
    fontSize: 11,
    letterSpacing: 1.2,
    textTransform: 'uppercase',
  },
  segmentTitle: {
    color: colors.text,
    fontFamily: fonts.heavy,
    fontSize: 24,
    lineHeight: 31,
    marginTop: 6,
  },
  thinking: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginTop: 18,
    padding: 12,
    borderRadius: radius.md,
    backgroundColor: colors.greenSoft,
  },
  thinkingText: { color: colors.green, fontFamily: fonts.semibold, fontSize: 14 },
  footer: {
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderTopWidth: 1,
    borderTopColor: colors.panel2,
    backgroundColor: colors.bg2,
  },
  controls: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  side: {
    width: 54,
    height: 44,
    borderRadius: radius.sm,
    borderWidth: 1,
    borderColor: colors.line,
    backgroundColor: colors.panel,
    alignItems: 'center',
    justifyContent: 'center',
  },
  sideText: { color: colors.text, fontFamily: fonts.bold, fontSize: 14 },
  play: { width: 66, height: 66, borderRadius: 33, alignItems: 'center', justifyContent: 'center' },
});
