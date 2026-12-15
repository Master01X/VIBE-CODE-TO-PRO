import { memo } from 'react';
import { ScrollView, StyleSheet, Text, View, type TextStyle } from 'react-native';
import { inlineRuns, type SpeechBlock } from '@learn-to-vibe-code/shared';
import { colors, fonts, radius } from '../theme';

/** Lesson Markdown inside one text element: bold, italic and code keep their look. */
const Rich = ({ text, style }: { text: string; style?: TextStyle | undefined }) => (
  <Text style={style}>
    {inlineRuns(text).map((run, index) => (
      <Text key={index} style={run.style && runStyles[run.style]}>
        {run.text}
      </Text>
    ))}
  </Text>
);

/** One row of a table as a card: its first cell names it, the others follow with their column. */
const Row = ({
  cells,
  columns,
  body,
  ink,
}: {
  cells: readonly string[];
  columns: readonly string[];
  body: TextStyle;
  ink: string;
}) => {
  const numbered = /^(?:#|no\.?)$/i.test(columns[0] ?? '') && cells.length > 1;
  const first = numbered ? 1 : 0;
  const rest = cells
    .map((cell, column) => ({ cell, column }))
    .slice(first + 1)
    .filter(({ cell }) => cell !== '');
  return (
    <>
      <View style={styles.rowHead}>
        {numbered ? <Text style={[styles.rowNumber, { color: ink }]}>{cells[0]}</Text> : null}
        <Rich text={cells[first] ?? ''} style={{ ...body, ...styles.rowTitle }} />
      </View>
      {rest.map(({ cell, column }) => (
        <View key={column}>
          {rest.length > 1 && columns[column] ? (
            <Rich text={columns[column]} style={styles.rowLabel} />
          ) : null}
          <Rich text={cell} style={{ ...body, ...styles.rowText }} />
        </View>
      ))}
    </>
  );
};

/**
 * One paragraph, list item, table row or code block of a lesson. `now` is the sentence being
 * read, counted from the block's first one, or -1. Only blocks whose `now` changes draw again.
 */
export const LessonBlock = memo(
  ({
    index,
    block,
    columns,
    follows,
    size,
    ink,
    ground,
    now,
    onPlace,
  }: {
    index: number;
    block: SpeechBlock;
    columns: readonly string[];
    /** The block before is of the same kind, so they sit closer together. */
    follows: boolean;
    size: number;
    ink: string;
    ground: string;
    now: number;
    onPlace(index: number, y: number): void;
  }) => {
    const active = now >= 0;
    const body: TextStyle = {
      color: colors.text,
      fontFamily: fonts.regular,
      fontSize: size,
      lineHeight: Math.round(size * 1.55),
    };
    const text = block.t[0] ?? '';

    const content = () => {
      switch (block.k) {
        case 'h':
          return (
            <Rich
              text={text}
              style={{
                ...body,
                ...styles.heading,
                fontSize: size + 2,
                color: active ? ink : colors.text,
              }}
            />
          );
        case 'li':
          return (
            <View style={[styles.item, { marginLeft: (block.d ?? 0) * 20 }]}>
              <Text style={[body, styles.marker, { color: ink }]}>{block.m}</Text>
              <View style={[styles.itemText, active && { backgroundColor: ground }]}>
                <Rich text={text} style={body} />
              </View>
            </View>
          );
        case 'row':
          return (
            <View style={[styles.card, active && { borderColor: ink, backgroundColor: ground }]}>
              <Row cells={block.t} columns={columns} body={body} ink={ink} />
            </View>
          );
        case 'code':
        case 'example':
          return (
            <View style={[styles.code, active && { borderColor: ink }]}>
              <Text style={styles.codeLabel}>{block.k === 'code' ? 'Code' : 'Example'}</Text>
              {block.k === 'code' ? (
                <ScrollView horizontal showsHorizontalScrollIndicator={false}>
                  <Text
                    style={[styles.codeText, { fontSize: size - 3, lineHeight: (size - 3) * 1.6 }]}
                  >
                    {text}
                  </Text>
                </ScrollView>
              ) : (
                <Text style={[body, { fontSize: size - 1, lineHeight: (size - 1) * 1.5 }]}>
                  {text}
                </Text>
              )}
            </View>
          );
        default:
          return (
            <View style={block.k === 'quote' && [styles.quote, { borderLeftColor: ink }]}>
              <Text style={body}>
                {block.t.map((sentence, place) => {
                  const reading = active && (block.t.length === 1 || place === now);
                  return (
                    <Text key={place}>
                      <Rich
                        text={sentence}
                        style={reading ? { backgroundColor: ground, color: ink } : undefined}
                      />
                      {place < block.t.length - 1 ? ' ' : ''}
                    </Text>
                  );
                })}
              </Text>
            </View>
          );
      }
    };

    return (
      <View
        onLayout={(event) => onPlace(index, event.nativeEvent.layout.y)}
        style={{ marginTop: block.k === 'h' ? 26 : follows && block.k !== 'p' ? 8 : 16 }}
      >
        {content()}
      </View>
    );
  },
);
LessonBlock.displayName = 'LessonBlock';

const runStyles = StyleSheet.create({
  bold: { fontFamily: fonts.bold },
  italic: { fontStyle: 'italic' },
  code: { fontFamily: fonts.mono, backgroundColor: colors.panel2, color: colors.blue },
});

const styles = StyleSheet.create({
  heading: { fontFamily: fonts.bold },
  item: { flexDirection: 'row' },
  marker: { minWidth: 24, fontFamily: fonts.bold },
  itemText: { flex: 1, borderRadius: 6, paddingHorizontal: 4, marginHorizontal: -4 },
  card: {
    gap: 8,
    padding: 14,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.line,
    backgroundColor: colors.panel,
  },
  rowHead: { flexDirection: 'row', gap: 10, alignItems: 'baseline' },
  rowNumber: { fontFamily: fonts.mono, fontSize: 13 },
  rowTitle: { flexShrink: 1, fontFamily: fonts.bold },
  rowLabel: { color: colors.muted, fontFamily: fonts.semibold, fontSize: 12, marginBottom: 1 },
  rowText: { color: '#c9d0d9' },
  code: {
    gap: 8,
    padding: 14,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.line,
    backgroundColor: colors.bg2,
  },
  codeLabel: { color: colors.muted, fontFamily: fonts.semibold, fontSize: 11 },
  codeText: { color: colors.text, fontFamily: fonts.mono },
  quote: {
    paddingVertical: 10,
    paddingHorizontal: 14,
    borderLeftWidth: 3,
    borderRadius: radius.sm,
    backgroundColor: colors.panel,
  },
});
