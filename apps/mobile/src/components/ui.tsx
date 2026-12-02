import type { ReactNode } from 'react';
import { Pressable, StyleSheet, Text, View, type StyleProp, type ViewStyle } from 'react-native';
import { colors, fonts, radius } from '../theme';
import { Icon, type IconName } from './Icon';

export const Title = ({ children }: { children: ReactNode }) => (
  <Text accessibilityRole="header" style={styles.title}>
    {children}
  </Text>
);

export const SectionLabel = ({ children, right }: { children: ReactNode; right?: ReactNode }) => (
  <View style={styles.sectionRow}>
    <Text accessibilityRole="header" style={styles.sectionLabel}>
      {children}
    </Text>
    {right ? <Text style={styles.sectionRight}>{right}</Text> : null}
  </View>
);

export const Card = ({
  children,
  style,
}: {
  children: ReactNode;
  style?: StyleProp<ViewStyle>;
}) => <View style={[styles.card, style]}>{children}</View>;

export const IconButton = ({
  icon,
  label,
  onPress,
  color = colors.text,
  size = 22,
  active,
  badge,
}: {
  icon: IconName;
  label: string;
  onPress: () => void;
  color?: string;
  size?: number;
  active?: boolean;
  badge?: string;
}) => (
  <Pressable
    accessibilityRole="button"
    accessibilityLabel={label}
    accessibilityState={active === undefined ? undefined : { selected: active }}
    onPress={onPress}
    hitSlop={6}
    style={({ pressed }) => [styles.iconButton, pressed && styles.pressed]}
  >
    <Icon name={icon} size={size} color={active ? colors.accent : color} />
    {badge ? (
      <View style={styles.badge}>
        <Text style={styles.badgeText}>{badge}</Text>
      </View>
    ) : null}
  </Pressable>
);

export const Button = ({
  label,
  onPress,
  icon,
  kind = 'primary',
  style,
  disabled,
}: {
  label: string;
  onPress: () => void;
  icon?: IconName;
  kind?: 'primary' | 'secondary' | 'ghost';
  style?: StyleProp<ViewStyle>;
  disabled?: boolean;
}) => {
  const ink = kind === 'primary' ? colors.accentInk : colors.text;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ disabled: !!disabled }}
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [
        styles.button,
        kind === 'primary' && styles.buttonPrimary,
        kind === 'secondary' && styles.buttonSecondary,
        kind === 'ghost' && styles.buttonGhost,
        (pressed || disabled) && styles.pressed,
        style,
      ]}
    >
      {icon ? <Icon name={icon} size={17} color={ink} strokeWidth={2.2} /> : null}
      <Text style={[styles.buttonText, { color: ink }]}>{label}</Text>
    </Pressable>
  );
};

export const Chip = ({
  label,
  on,
  onPress,
  locked,
}: {
  label: string;
  on: boolean;
  onPress?: () => void;
  locked?: boolean;
}) => (
  <Pressable
    accessibilityRole="switch"
    accessibilityState={{ checked: on, disabled: locked }}
    disabled={locked}
    onPress={onPress}
    style={[styles.chip, on ? (locked ? styles.chipLocked : styles.chipOn) : styles.chipOff]}
  >
    {on ? (
      <Icon
        name="check"
        size={14}
        color={locked ? colors.accentInk : colors.accent}
        strokeWidth={3}
      />
    ) : null}
    <Text
      style={[
        styles.chipText,
        { color: on ? (locked ? colors.accentInk : colors.accent) : colors.muted },
      ]}
    >
      {label}
    </Text>
  </Pressable>
);

export const Toggle = ({
  label,
  help,
  on,
  onChange,
}: {
  label: string;
  help?: string;
  on: boolean;
  onChange: (on: boolean) => void;
}) => (
  <Pressable
    accessibilityRole="switch"
    accessibilityState={{ checked: on }}
    accessibilityLabel={label}
    onPress={() => onChange(!on)}
    style={styles.toggleRow}
  >
    <View style={{ flex: 1, gap: 2 }}>
      <Text style={styles.toggleLabel}>{label}</Text>
      {help ? <Text style={styles.help}>{help}</Text> : null}
    </View>
    <View style={[styles.track, on ? styles.trackOn : styles.trackOff]}>
      <View style={[styles.knob, { backgroundColor: on ? colors.accentInk : colors.muted }]} />
    </View>
  </Pressable>
);

export function Segmented<T extends string | number>({
  label,
  options,
  value,
  onChange,
  format,
  mono,
}: {
  label: string;
  options: readonly T[];
  value: T;
  onChange: (value: T) => void;
  format: (value: T) => string;
  mono?: boolean;
}) {
  return (
    <View accessibilityRole="radiogroup" accessibilityLabel={label} style={styles.segmented}>
      {options.map((option) => {
        const on = option === value;
        return (
          <Pressable
            key={String(option)}
            accessibilityRole="radio"
            accessibilityState={{ checked: on }}
            onPress={() => onChange(option)}
            style={[styles.segment, on ? styles.segmentOn : styles.segmentOff]}
          >
            <Text
              style={[
                styles.segmentText,
                mono && { fontFamily: fonts.mono },
                { color: on ? colors.accentInk : colors.text },
              ]}
            >
              {format(option)}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}

export const ProgressBar = ({
  value,
  color = colors.accent,
  height = 4,
}: {
  value: number;
  color?: string;
  height?: number;
}) => (
  <View style={[styles.barTrack, { height }]}>
    <View
      style={{
        width: `${Math.round(Math.min(1, Math.max(0, value)) * 100)}%`,
        height: '100%',
        backgroundColor: color,
      }}
    />
  </View>
);

export const styles = StyleSheet.create({
  title: { color: colors.text, fontFamily: fonts.heavy, fontSize: 26, letterSpacing: -0.5 },
  sectionRow: { flexDirection: 'row', alignItems: 'baseline', justifyContent: 'space-between' },
  sectionLabel: {
    color: colors.muted,
    fontFamily: fonts.bold,
    fontSize: 11,
    letterSpacing: 1.2,
    textTransform: 'uppercase',
  },
  sectionRight: { color: colors.muted, fontFamily: fonts.regular, fontSize: 12 },
  card: {
    backgroundColor: colors.panel,
    borderColor: colors.line,
    borderWidth: 1,
    borderRadius: radius.lg,
  },
  iconButton: {
    width: 48,
    height: 48,
    borderRadius: 24,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pressed: { opacity: 0.6 },
  badge: {
    position: 'absolute',
    right: 4,
    top: 4,
    minWidth: 16,
    height: 16,
    borderRadius: 8,
    paddingHorizontal: 3,
    backgroundColor: colors.accent,
    alignItems: 'center',
    justifyContent: 'center',
  },
  badgeText: { color: colors.accentInk, fontFamily: fonts.heavy, fontSize: 10 },
  button: {
    height: 48,
    borderRadius: radius.md,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingHorizontal: 16,
  },
  buttonPrimary: { backgroundColor: colors.accent },
  buttonSecondary: { backgroundColor: colors.panel2, borderWidth: 1, borderColor: colors.line },
  buttonGhost: {
    backgroundColor: 'transparent',
    borderWidth: 1,
    borderColor: colors.line,
    borderStyle: 'dashed',
  },
  buttonText: { fontFamily: fonts.bold, fontSize: 14 },
  chip: {
    height: 36,
    borderRadius: 18,
    paddingHorizontal: 12,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    borderWidth: 1,
  },
  chipOn: { backgroundColor: colors.accentSoft, borderColor: colors.accentLine },
  chipLocked: { backgroundColor: colors.accent, borderColor: colors.accent },
  chipOff: { backgroundColor: colors.panel, borderColor: colors.line },
  chipText: { fontFamily: fonts.semibold, fontSize: 13 },
  toggleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    minHeight: 60,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderTopWidth: 1,
    borderTopColor: colors.lineSoft,
  },
  toggleLabel: { color: colors.text, fontFamily: fonts.semibold, fontSize: 14 },
  help: { color: colors.muted, fontFamily: fonts.regular, fontSize: 12, lineHeight: 17 },
  track: { width: 50, height: 30, borderRadius: 15, padding: 3 },
  trackOn: { backgroundColor: colors.accent, alignItems: 'flex-end' },
  trackOff: { backgroundColor: colors.line, alignItems: 'flex-start' },
  knob: { width: 24, height: 24, borderRadius: 12 },
  segmented: { flexDirection: 'row', gap: 6 },
  segment: {
    flex: 1,
    height: 42,
    borderRadius: radius.sm,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
  },
  segmentOn: { backgroundColor: colors.accent, borderColor: colors.accent },
  segmentOff: { backgroundColor: colors.panel2, borderColor: colors.line },
  segmentText: { fontFamily: fonts.semibold, fontSize: 13 },
  barTrack: { borderRadius: 99, backgroundColor: colors.line, overflow: 'hidden' },
});
