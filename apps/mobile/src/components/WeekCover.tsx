import { memo } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Svg, { Circle } from 'react-native-svg';
import { themeOf } from '../course';
import { fonts } from '../theme';
import { WeekDrawing } from './WeekDrawing';

/** One colour family per theme: dark ground, mid line, bright ink. */
const palettes = [
  { ground: '#2a2210', line: '#5b4719', ink: '#f2b544' }, // 1 Mindset
  { ground: '#0f1a2a', line: '#23476e', ink: '#7db7ff' }, // 2 Developer literacy
  { ground: '#0d2223', line: '#1d4b4d', ink: '#5fd3c8' }, // 3 Developer literacy
  { ground: '#1d1730', line: '#3e3366', ink: '#b9a2ff' }, // 4 Structuring ideas
  { ground: '#2a1424', line: '#5a2c4e', ink: '#ff9ad5' }, // 5 Prompting
  { ground: '#2a1a10', line: '#5c3a1d', ink: '#ffae6b' }, // 6 Workflow
  { ground: '#0d2028', line: '#1d4656', ink: '#6ad2ff' }, // 7 Full-stack
  { ground: '#12271b', line: '#1f4a32', ink: '#5fd38d' }, // 8 Full-stack
  { ground: '#2a1314', line: '#5c2a2c', ink: '#ff8a8a' }, // 9 Security
  { ground: '#1f2410', line: '#45501f', ink: '#c8e06a' }, // 10 Tangles
  { ground: '#111c2c', line: '#2a4166', ink: '#9cc2ff' }, // 11 Hosting and shipping
  { ground: '#2a2410', line: '#5d4f1a', ink: '#ffd76a' }, // 12 Pro and capstone
];

export const weekPalette = (week: number) => palettes[(themeOf(week) - 1) % palettes.length]!;

/**
 * Album-style cover for a week or a lesson: tinted ground, rings, the week's drawing and
 * labels. `size` is the square's edge in dp.
 */
export const WeekCover = memo(
  ({
    week,
    size,
    big,
    small,
    showDrawing = true,
    labelled = false,
  }: {
    week: number;
    size: number;
    /** Large mark, e.g. "D3" or "W1". */
    big?: string;
    /** Small label at the top, e.g. "WEEK 1 · MINDSET". */
    small?: string;
    showDrawing?: boolean;
    /** Leaves the lower third free for a label the screen puts on top. */
    labelled?: boolean;
  }) => {
    const palette = weekPalette(week);
    const radius = Math.max(8, Math.round(size * 0.12));
    const drawing = Math.round(size * (big ? 0.46 : labelled ? 0.52 : 0.62));
    return (
      <View
        accessible={false}
        style={[
          styles.cover,
          {
            width: size,
            height: size,
            borderRadius: radius,
            backgroundColor: palette.ground,
            borderColor: palette.line,
          },
        ]}
      >
        <Svg width={size} height={size} viewBox="0 0 100 100" style={StyleSheet.absoluteFill}>
          {[22, 40, 58, 76, 94].map((r) => (
            <Circle
              key={r}
              cx="100"
              cy="100"
              r={r}
              stroke={palette.line}
              strokeWidth={0.8}
              fill="none"
            />
          ))}
        </Svg>
        {showDrawing && (
          <View
            style={{
              position: 'absolute',
              right: size * (big || labelled ? 0.08 : 0.19),
              top: size * (big || labelled ? 0.1 : 0.19),
              width: drawing,
              height: drawing,
            }}
          >
            <Svg width={drawing} height={drawing} viewBox="0 0 100 100">
              <WeekDrawing week={week} ink={palette.ink} ground={palette.ground} />
            </Svg>
          </View>
        )}
        {small && size >= 120 && (
          <Text
            style={[
              styles.small,
              {
                color: palette.ink,
                fontSize: Math.max(9, size * 0.045),
                left: size * 0.08,
                top: size * 0.08,
              },
            ]}
            numberOfLines={1}
          >
            {small}
          </Text>
        )}
        {big && (
          <Text
            style={[
              styles.big,
              {
                color: palette.ink,
                fontSize: size * 0.36,
                left: size * 0.06,
                bottom: size * 0.07,
              },
            ]}
          >
            {big}
          </Text>
        )}
      </View>
    );
  },
);
WeekCover.displayName = 'WeekCover';

const styles = StyleSheet.create({
  cover: { overflow: 'hidden', borderWidth: 1 },
  small: { position: 'absolute', fontFamily: fonts.mono, letterSpacing: 1.2 },
  big: { position: 'absolute', fontFamily: fonts.heavy, letterSpacing: -2, lineHeight: undefined },
});
