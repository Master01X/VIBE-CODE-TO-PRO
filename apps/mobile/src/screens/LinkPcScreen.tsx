import { CameraView, useCameraPermissions } from 'expo-camera';
import * as Haptics from 'expo-haptics';
import { useRef, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { decodeCompanionLink } from '@learn-to-vibe-code/shared';
import { course } from '../course';
import { Button, Card, IconButton } from '../components/ui';
import { Icon } from '../components/Icon';
import { useAppState } from '../state/AppState';
import { useNavigation } from '../navigation';
import { colors, fonts, radius } from '../theme';

const REASON: Record<'not_vibely' | 'invalid' | 'course_mismatch', string> = {
  not_vibely: 'That is not a Vibely code. On the PC, open Settings › Phone app.',
  invalid: 'The code could not be read. Hold the phone steady and try again.',
  course_mismatch: 'The PC has a different course version. Update Vibely on the PC or this app.',
};

export const LinkPcScreen = () => {
  const app = useAppState();
  const nav = useNavigation();
  const [permission, requestPermission] = useCameraPermissions();
  const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(null);
  const handled = useRef(false);

  const onScan = ({ data }: { data: string }) => {
    if (handled.current) return;
    const result = decodeCompanionLink(data, course.lessonIds);
    if (result.ok) {
      handled.current = true;
      app.linkPc(result.progress);
      void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      setMessage({
        ok: true,
        text: `Linked. ${result.progress.passedLessonIds.length} of ${course.lessonIds.length} lessons passed on the PC.`,
      });
      setTimeout(nav.pop, 1400);
    } else {
      setMessage({ ok: false, text: REASON[result.reason] });
    }
  };

  return (
    <View style={styles.page}>
      <View style={styles.header}>
        <IconButton icon="close" label="Close" onPress={nav.pop} />
        <Text style={styles.title}>Link to PC</Text>
      </View>
      <Text style={styles.lead}>
        On your PC, open Vibely ›{' '}
        <Text style={{ fontFamily: fonts.bold, color: colors.text }}>Settings › Phone app</Text> and
        point the camera at the code.
      </Text>

      <View style={styles.viewfinder}>
        {permission?.granted ? (
          <CameraView
            style={StyleSheet.absoluteFill}
            facing="back"
            barcodeScannerSettings={{ barcodeTypes: ['qr'] }}
            onBarcodeScanned={onScan}
          />
        ) : (
          <View style={styles.permission}>
            <Icon name="link" size={32} color={colors.accent} />
            <Text style={styles.permissionText}>
              The camera is only used to read the code on your PC screen.
            </Text>
            <Button label="Allow camera" onPress={() => void requestPermission()} />
          </View>
        )}
        {(['tl', 'tr', 'bl', 'br'] as const).map((corner) => (
          <View key={corner} style={[styles.corner, styles[corner]]} />
        ))}
      </View>

      {message ? (
        <View
          style={[styles.message, message.ok ? styles.ok : styles.bad]}
          accessibilityLiveRegion="polite"
        >
          <Text style={[styles.messageText, { color: message.ok ? '#b9f0cf' : colors.red }]}>
            {message.text}
          </Text>
        </View>
      ) : null}

      <Card style={styles.card}>
        <Text style={styles.cardTitle}>The code copies only</Text>
        <View style={styles.item}>
          <Icon name="check" size={16} color={colors.green} strokeWidth={2.6} />
          <Text style={styles.itemText}>Which lessons you passed</Text>
        </View>
        <View style={styles.item}>
          <Icon name="check" size={16} color={colors.green} strokeWidth={2.6} />
          <Text style={styles.itemText}>The lesson you are on now</Text>
        </View>
        <View style={styles.item}>
          <Icon name="close" size={16} color={colors.muted} strokeWidth={2.4} />
          <Text style={styles.itemText}>No answers, notes, keys or account</Text>
        </View>
        <Text style={styles.help}>
          No internet and no server: the code is read straight from your screen. Scan again any time
          to update.
        </Text>
      </Card>
    </View>
  );
};

const C = 40;
const styles = StyleSheet.create({
  page: { flex: 1, backgroundColor: colors.bg2, padding: 16, gap: 14 },
  header: { flexDirection: 'row', alignItems: 'center', gap: 4, marginLeft: -8 },
  title: { color: colors.text, fontFamily: fonts.heavy, fontSize: 18 },
  lead: { color: '#c9d1db', fontFamily: fonts.regular, fontSize: 14, lineHeight: 21 },
  viewfinder: {
    alignSelf: 'center',
    width: 260,
    height: 260,
    borderRadius: radius.xl,
    overflow: 'hidden',
    backgroundColor: '#141820',
  },
  permission: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 12, padding: 20 },
  permissionText: {
    color: colors.muted,
    fontFamily: fonts.regular,
    fontSize: 13,
    textAlign: 'center',
    lineHeight: 19,
  },
  corner: { position: 'absolute', width: C, height: C, borderColor: colors.accent },
  tl: { left: 0, top: 0, borderLeftWidth: 4, borderTopWidth: 4, borderTopLeftRadius: radius.xl },
  tr: { right: 0, top: 0, borderRightWidth: 4, borderTopWidth: 4, borderTopRightRadius: radius.xl },
  bl: {
    left: 0,
    bottom: 0,
    borderLeftWidth: 4,
    borderBottomWidth: 4,
    borderBottomLeftRadius: radius.xl,
  },
  br: {
    right: 0,
    bottom: 0,
    borderRightWidth: 4,
    borderBottomWidth: 4,
    borderBottomRightRadius: radius.xl,
  },
  message: { padding: 12, borderRadius: radius.md, borderWidth: 1 },
  ok: { backgroundColor: colors.greenSoft, borderColor: colors.greenLine },
  bad: { backgroundColor: '#2a1314', borderColor: '#5c2a2c' },
  messageText: { fontFamily: fonts.semibold, fontSize: 13 },
  card: { padding: 14, gap: 10 },
  cardTitle: { color: colors.text, fontFamily: fonts.bold, fontSize: 13 },
  item: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  itemText: { color: '#c9d1db', fontFamily: fonts.regular, fontSize: 13 },
  help: { color: colors.muted, fontFamily: fonts.regular, fontSize: 12, lineHeight: 17 },
});
