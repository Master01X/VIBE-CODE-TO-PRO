import AsyncStorage from '@react-native-async-storage/async-storage';
import { useEffect, useState } from 'react';
import { DeviceEventEmitter, ScrollView, StyleSheet, Text, View } from 'react-native';
import { Button } from '../components/ui';
import { Icon, type IconName } from '../components/Icon';
import { colors, fonts, radius } from '../theme';

const SEEN_KEY = 'vibely-listen:intro:v1';
const SHOW_EVENT = 'vibely-listen:show-intro';

/** From Settings: shows the tour again. */
export const showIntroAgain = () => DeviceEventEmitter.emit(SHOW_EVENT);

interface Card {
  readonly kicker: string;
  readonly title: string;
  readonly points: readonly (readonly [IconName, string, string])[];
}

const CARDS: readonly Card[] = [
  {
    kicker: 'Welcome to Vibely Listen',
    title: 'Learn the Vibely course by listening',
    points: [
      ['headphones', 'Every lesson, read aloud', 'Learn on a walk, on the bus or while you cook.'],
      ['learn', 'The same course as on your PC', '22 weeks, one lesson a day. No coding needed.'],
    ],
  },
  {
    kicker: 'Two ways to learn',
    title: 'Read along, or just listen',
    points: [
      ['text', 'Walkthrough', 'The text moves along with the voice, with short questions.'],
      ['wave', 'Audio only', 'Like a podcast: play, skip and pick up where you left off.'],
    ],
  },
  {
    kicker: 'Offline and up to date',
    title: 'Download a week, then listen anywhere',
    points: [
      ['download', 'Downloads', 'Save a week of lessons in the Michael voice, no internet needed.'],
      ['sparkle', 'Updates', 'The app tells you when a new version is out.'],
    ],
  },
  {
    kicker: 'Your PC',
    title: 'Link the phone to your PC',
    points: [
      [
        'link',
        'See your progress',
        'In Vibely on your PC, open Settings → Phone app, then scan its code here.',
      ],
    ],
  },
];

/**
 * True when this phone has not seen the tour yet, or Settings asked for it. Unknown counts as
 * seen, so it never nags.
 */
export const useIntroNeeded = (): [boolean, () => void] => {
  const [needed, setNeeded] = useState(false);
  useEffect(() => {
    AsyncStorage.getItem(SEEN_KEY)
      .then((value) => setNeeded(value === null))
      .catch(() => setNeeded(false));
    const subscription = DeviceEventEmitter.addListener(SHOW_EVENT, () => setNeeded(true));
    return () => subscription.remove();
  }, []);
  const done = () => {
    setNeeded(false);
    AsyncStorage.setItem(SEEN_KEY, 'seen').catch(() => undefined);
  };
  return [needed, done];
};

/** The tour a new learner sees once, when the app first opens. */
export const IntroScreen = ({
  onDone,
  onLinkPc,
}: {
  readonly onDone: () => void;
  readonly onLinkPc: () => void;
}) => {
  const [step, setStep] = useState(0);
  const card = CARDS[step]!;
  const last = step === CARDS.length - 1;
  return (
    <View style={styles.page}>
      <View style={styles.top}>
        <View style={styles.dots} accessibilityLabel={`Step ${step + 1} of ${CARDS.length}`}>
          {CARDS.map(({ kicker }, index) => (
            <View
              key={kicker}
              style={[styles.dot, index < step && styles.dotDone, index === step && styles.dotOn]}
            />
          ))}
        </View>
        {!last && <Button label="Skip" kind="ghost" onPress={onDone} />}
      </View>
      <ScrollView contentContainerStyle={styles.body}>
        <Text style={styles.kicker}>{card.kicker}</Text>
        <Text style={styles.title} accessibilityRole="header">
          {card.title}
        </Text>
        {card.points.map(([icon, name, text]) => (
          <View key={name} style={styles.point}>
            <View style={styles.pointIcon}>
              <Icon name={icon} size={22} color={colors.accent} />
            </View>
            <View style={{ flex: 1, gap: 3 }}>
              <Text style={styles.pointName}>{name}</Text>
              <Text style={styles.pointText}>{text}</Text>
            </View>
          </View>
        ))}
      </ScrollView>
      <View style={styles.actions}>
        {last ? (
          <>
            <Button
              label="Link to PC"
              icon="link"
              onPress={() => {
                onDone();
                onLinkPc();
              }}
            />
            <Button label="Start listening" kind="secondary" onPress={onDone} />
          </>
        ) : (
          <>
            <Button label="Next" onPress={() => setStep(step + 1)} />
            {step > 0 && <Button label="Back" kind="ghost" onPress={() => setStep(step - 1)} />}
          </>
        )}
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  page: { flex: 1, backgroundColor: colors.bg, paddingHorizontal: 20, paddingBottom: 16 },
  top: {
    height: 56,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  dots: { flexDirection: 'row', gap: 6 },
  dot: { width: 8, height: 8, borderRadius: 4, backgroundColor: colors.line },
  dotDone: { backgroundColor: colors.muted },
  dotOn: { width: 24, backgroundColor: colors.accent },
  body: { flexGrow: 1, justifyContent: 'center', gap: 16, paddingVertical: 24 },
  kicker: {
    color: colors.accent,
    fontFamily: fonts.bold,
    fontSize: 12,
    letterSpacing: 1.2,
    textTransform: 'uppercase',
  },
  title: { color: colors.text, fontFamily: fonts.heavy, fontSize: 28, lineHeight: 34 },
  point: {
    flexDirection: 'row',
    gap: 14,
    padding: 14,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.line,
    backgroundColor: colors.panel,
  },
  pointIcon: {
    width: 44,
    height: 44,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.accentSoft,
  },
  pointName: { color: colors.text, fontFamily: fonts.semibold, fontSize: 16 },
  pointText: { color: colors.muted, fontFamily: fonts.regular, fontSize: 14, lineHeight: 20 },
  actions: { gap: 10 },
});
