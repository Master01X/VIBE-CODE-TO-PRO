import { memo } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Svg, { Circle, Ellipse, G, Path, Rect } from 'react-native-svg';
import { themeOf } from '../course';
import { fonts } from '../theme';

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

/** A drawing per theme, in a 100×100 box. */
const Illustration = ({ theme, ink, line }: { theme: number; ink: string; line: string }) => {
  const s = {
    stroke: ink,
    strokeWidth: 4,
    strokeLinecap: 'round',
    strokeLinejoin: 'round',
    fill: 'none',
  } as const;
  const soft = { ...s, stroke: line } as const;
  switch (theme) {
    case 1: // lightbulb: the mindset
      return (
        <G>
          <Path
            d="M50 14a24 24 0 0 0-14 43c3 3 5 7 5 11h18c0-4 2-8 5-11a24 24 0 0 0-14-43z"
            {...s}
          />
          <Path d="M41 78h18M44 86h12" {...s} />
          <Path d="M50 30v14l-6 6M50 44l6 6" {...soft} />
          <Path d="M14 38H6M94 38h-8M22 14l-6-6M78 14l6-6" {...s} />
        </G>
      );
    case 2: // globe: how the web works
      return (
        <G>
          <Circle cx="50" cy="50" r="34" {...s} />
          <Ellipse cx="50" cy="50" rx="14" ry="34" {...s} />
          <Path d="M17 38h66M17 62h66" {...soft} />
        </G>
      );
    case 3: // branches: Git and debugging
      return (
        <G>
          <Circle cx="30" cy="20" r="8" {...s} />
          <Circle cx="30" cy="80" r="8" {...s} />
          <Circle cx="72" cy="40" r="8" {...s} />
          <Path d="M30 28v44M72 48c0 14-14 18-42 24" {...s} />
        </G>
      );
    case 4: // wireframe: structuring ideas
      return (
        <G>
          <Rect x="14" y="16" width="72" height="68" rx="8" {...s} />
          <Path d="M14 32h72" {...s} />
          <Rect x="24" y="42" width="22" height="30" rx="3" {...soft} />
          <Path d="M56 44h20M56 54h20M56 64h12" {...s} />
        </G>
      );
    case 5: // speech bubble with sparkle: prompting
      return (
        <G>
          <Path
            d="M16 24a8 8 0 0 1 8-8h52a8 8 0 0 1 8 8v34a8 8 0 0 1-8 8H42L26 82V66h-2a8 8 0 0 1-8-8z"
            {...s}
          />
          <Path d="M50 28l3 8 8 3-8 3-3 8-3-8-8-3 8-3z" {...s} />
        </G>
      );
    case 6: // loop: the build workflow
      return (
        <G>
          <Path d="M24 50a26 26 0 0 1 44-19" {...s} />
          <Path d="M76 50a26 26 0 0 1-44 19" {...s} />
          <Path d="M68 18v13H55M32 82V69h13" {...s} />
          <Circle cx="50" cy="50" r="5" {...soft} />
        </G>
      );
    case 7: // layers: full stack
      return (
        <G>
          <Path d="M50 16 86 34 50 52 14 34z" {...s} />
          <Path d="M14 50l36 18 36-18" {...s} />
          <Path d="M14 66l36 18 36-18" {...soft} />
        </G>
      );
    case 8: // database: data and storage
      return (
        <G>
          <Ellipse cx="50" cy="22" rx="30" ry="9" {...s} />
          <Path d="M20 22v56c0 5 13 9 30 9s30-4 30-9V22" {...s} />
          <Path d="M20 41c0 5 13 9 30 9s30-4 30-9M20 60c0 5 13 9 30 9s30-4 30-9" {...soft} />
        </G>
      );
    case 9: // shield with lock: security
      return (
        <G>
          <Path d="M50 12 82 24v24c0 20-14 34-32 40-18-6-32-20-32-40V24z" {...s} />
          <Rect x="38" y="46" width="24" height="20" rx="3" {...s} />
          <Path d="M43 46v-6a7 7 0 0 1 14 0v6" {...s} />
        </G>
      );
    case 10: // untangled line: tangles
      return (
        <G>
          <Path d="M10 30c20 0 20 40 40 40s20-40 40-40" {...soft} />
          <Path d="M10 70c20 0 20-40 40-40s20 40 40 40" {...soft} />
          <Path d="M10 50h80" {...s} />
          <Path d="M78 42l12 8-12 8" {...s} />
        </G>
      );
    case 11: // rocket: hosting and shipping
      return (
        <G>
          <Path d="M50 10c14 10 20 26 18 44H32c-2-18 4-34 18-44z" {...s} />
          <Circle cx="50" cy="36" r="6" {...s} />
          <Path d="M32 54 20 68h16M68 54l12 14H64" {...s} />
          <Path d="M44 72v12M56 72v12M50 74v16" {...soft} />
        </G>
      );
    default: // flag on a summit: capstone
      return (
        <G>
          <Path d="M10 86 40 40l14 20 10-12 26 38z" {...s} />
          <Path d="M54 60V14" {...s} />
          <Path d="M54 16h26l-6 8 6 8H54" {...s} />
        </G>
      );
  }
};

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
  }: {
    week: number;
    size: number;
    /** Large mark, e.g. "D3" or "W1". */
    big?: string;
    /** Small label at the top, e.g. "WEEK 1 · MINDSET". */
    small?: string;
    showDrawing?: boolean;
  }) => {
    const palette = weekPalette(week);
    const radius = Math.max(8, Math.round(size * 0.12));
    const drawing = Math.round(size * (big ? 0.46 : 0.62));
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
              right: size * 0.08,
              top: size * (big ? 0.1 : 0.19),
              width: drawing,
              height: drawing,
            }}
          >
            <Svg width={drawing} height={drawing} viewBox="0 0 100 100">
              <Illustration theme={themeOf(week)} ink={palette.ink} line={palette.line} />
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
