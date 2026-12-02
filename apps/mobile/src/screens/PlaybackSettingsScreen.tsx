import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { Card, IconButton, SectionLabel, Segmented, Toggle } from '../components/ui';
import { SLEEP_OPTIONS, usePlayer, type SleepTimer } from '../audio/PlayerProvider';
import { useAppState } from '../state/AppState';
import { useNavigation } from '../navigation';
import { colors, fonts } from '../theme';

const sleepLabel = (timer: SleepTimer): string =>
  timer === 'off' ? 'Off' : timer === 'end' ? 'End' : `${timer}m`;

export const PlaybackSettingsScreen = ({ embedded }: { embedded?: boolean }) => {
  const app = useAppState();
  const player = usePlayer();
  const nav = useNavigation();
  const s = app.settings;

  return (
    <View style={{ flex: 1 }}>
      {!embedded && (
        <View style={styles.header}>
          <IconButton icon="chevronLeft" label="Back" onPress={nav.pop} />
          <Text style={styles.title}>Playback</Text>
        </View>
      )}
      <ScrollView contentContainerStyle={styles.page}>
        <SectionLabel>Listening</SectionLabel>
        <Card style={styles.card}>
          <Text style={styles.label}>Reading speed</Text>
          <Segmented
            label="Reading speed"
            options={[0.8, 1, 1.2, 1.5, 2] as const}
            value={s.speed as 0.8}
            mono
            format={(v) => `${v.toFixed(1)}×`}
            onChange={(speed) => app.updateSettings({ speed })}
          />
          <View style={styles.two}>
            <View style={{ flex: 1, gap: 6 }}>
              <Text style={styles.small}>Skip back</Text>
              <Segmented
                label="Skip back"
                options={[10, 15, 30] as const}
                value={s.skipBack}
                format={(v) => `${v}s`}
                onChange={(skipBack) => app.updateSettings({ skipBack })}
              />
            </View>
            <View style={{ flex: 1, gap: 6 }}>
              <Text style={styles.small}>Skip forward</Text>
              <Segmented
                label="Skip forward"
                options={[15, 30, 60] as const}
                value={s.skipForward}
                format={(v) => `${v}s`}
                onChange={(skipForward) => app.updateSettings({ skipForward })}
              />
            </View>
          </View>
        </Card>

        <SectionLabel>What plays</SectionLabel>
        <Card style={{ overflow: 'hidden' }}>
          <Toggle
            label="Auto-play next lesson"
            help="Keep going through the week like an album"
            on={s.autoplay}
            onChange={(autoplay) => app.updateSettings({ autoplay })}
          />
          <Toggle
            label="Worked solutions"
            help="Each practice read as a solved example"
            on={s.include.solution}
            onChange={(on) => app.setInclude('solution', on)}
          />
          <Toggle
            label="Quiz questions and answers"
            help="Question, thinking time, then the answer"
            on={s.include.quiz}
            onChange={(on) => app.setInclude('quiz', on)}
          />
          <Toggle
            label="Step intros"
            help="“Step 2 of 8” before each lesson step"
            on={s.intros}
            onChange={(intros) => app.updateSettings({ intros })}
          />
          <View style={styles.thinking}>
            <Text style={[styles.label, { flex: 1 }]}>Thinking time before quiz answers</Text>
            <View style={{ width: 150 }}>
              <Segmented
                label="Thinking time"
                options={[3, 5, 10] as const}
                value={s.thinkingSeconds}
                format={(v) => `${v}s`}
                onChange={(thinkingSeconds) => app.updateSettings({ thinkingSeconds })}
              />
            </View>
          </View>
        </Card>

        <SectionLabel>Sleep timer</SectionLabel>
        <Segmented
          label="Sleep timer"
          options={SLEEP_OPTIONS}
          value={player.sleep}
          format={sleepLabel}
          onChange={player.setSleep}
        />
        <Text style={styles.small}>
          Pauses after the time, or at the end of the lesson that is playing.
        </Text>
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
  title: { color: colors.text, fontFamily: fonts.heavy, fontSize: 18 },
  page: { padding: 16, gap: 12, paddingBottom: 30 },
  card: { padding: 14, gap: 12 },
  label: { color: colors.text, fontFamily: fonts.semibold, fontSize: 14 },
  small: { color: colors.muted, fontFamily: fonts.regular, fontSize: 12 },
  two: { flexDirection: 'row', gap: 10 },
  thinking: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    padding: 14,
    borderTopWidth: 1,
    borderTopColor: colors.lineSoft,
  },
});
