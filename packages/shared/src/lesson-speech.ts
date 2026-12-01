/**
 * Turns lesson Markdown into sentences that read well aloud. Shared by the main process
 * (which voices them with the downloaded model) and the renderer (which falls back to the
 * system voice), so both read exactly the same words.
 */

export const MAX_SPOKEN_SENTENCE_CHARS = 360;
export const MAX_SPOKEN_SENTENCES = 400;
const CODE_BLOCK_NOTE = 'There is a code example on screen.';
const LONG_INLINE_CODE_CHARS = 40;

const ABBREVIATIONS = /\b(?:e\.g|i\.e|etc|vs|approx|Mr|Mrs|Ms|Dr|No|Fig)\.$/i;

const tableCells = (line: string): string[] =>
  line
    .trim()
    .replace(/^\||\|$/g, '')
    .split('|')
    .map((cell) => cell.trim());

const isTableDivider = (line: string): boolean =>
  /^\s*\|?\s*:?-{2,}:?\s*(\|\s*:?-{2,}:?\s*)*\|?\s*$/.test(line);

/** Reads a Markdown table as one sentence per row. */
const speakTable = (rows: string[]): string[] => {
  const [headerLine, ...rest] = rows;
  if (!headerLine) return [];
  const headers = tableCells(headerLine);
  const body = rest.filter((line) => !isTableDivider(line)).map(tableCells);
  return body.map((cells) => {
    if (cells.length === 2) return `${cells[0]}: ${cells[1]}.`;
    return `${cells
      .map((cell, index) => (headers[index] ? `${headers[index]} ${cell}` : cell))
      .join(', ')}.`;
  });
};

/** "https://example.org/a/b" reads as "example dot org slash a slash b". */
const speakUrl = (_match: string, address: string): string =>
  address.replace(/\/+$/, '').replace(/\//g, ' slash ').replace(/\./g, ' dot ');

/** Inline Markdown to plain words. */
const speakInline = (text: string): string =>
  text
    .replace(/^\s*\[[ xX]\]\s+/, '')
    .replace(/!\[([^\]]*)\]\([^)]*\)/g, '$1')
    .replace(/\[([^\]]+)\]\([^)]*\)/g, '$1')
    .replace(/`([^`]+)`/g, (_match, code: string) =>
      code.length > LONG_INLINE_CODE_CHARS ? 'the code shown' : code,
    )
    .replace(/\bhttps?:\/\/([^\s,;)]+?)(?=[.:!?]?(?:\s|$)|[,;)])/g, speakUrl)
    .replace(/\[([^\]]+)\]/g, '$1')
    .replace(/<[^>]+>/g, '')
    .replace(/(\*\*|__)(.+?)\1/g, '$2')
    .replace(/(^|[\s(])[*_](\S.*?\S|\S)[*_](?=[\s).,;:!?]|$)/g, '$1$2')
    .replace(/≈\s*/g, 'about ')
    .replace(/~(?=\d)/g, 'about ')
    .replace(/\s*(?:→|->|⇒)\s*/g, ', then ')
    .replace(/\s*[—–]\s*/g, ', ')
    .replace(/(\d)\s*%/g, '$1 percent')
    .replace(/&/g, ' and ')
    .replace(/[✓✔]/g, '')
    .replace(/[#*_|]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();

const ensureEnding = (text: string): string => (/[.!?:;]$/.test(text) ? text : `${text}.`);

/** Splits a paragraph into sentences without breaking abbreviations or decimals. */
const splitSentences = (paragraph: string): string[] => {
  const sentences: string[] = [];
  let start = 0;
  for (let index = 0; index < paragraph.length; index += 1) {
    const char = paragraph[index]!;
    if (!'.!?'.includes(char)) continue;
    const next = paragraph[index + 1];
    if (next !== undefined && next !== ' ') continue;
    const candidate = paragraph.slice(start, index + 1).trim();
    if (char === '.' && ABBREVIATIONS.test(candidate)) continue;
    if (candidate) sentences.push(candidate);
    start = index + 1;
  }
  const tail = paragraph.slice(start).trim();
  if (tail) sentences.push(tail);
  return sentences;
};

/** Keeps each sentence short enough for the voice model, splitting at commas if needed. */
const limitLength = (sentence: string): string[] => {
  if (sentence.length <= MAX_SPOKEN_SENTENCE_CHARS) return [sentence];
  const parts: string[] = [];
  let current = '';
  for (const piece of sentence.split(/(?<=[,;:])\s+|\s+/)) {
    const joined = current ? `${current} ${piece}` : piece;
    if (joined.length > MAX_SPOKEN_SENTENCE_CHARS && current) {
      parts.push(current);
      current = piece;
    } else {
      current = joined;
    }
  }
  if (current) parts.push(current);
  return parts.flatMap((part) =>
    part.length > MAX_SPOKEN_SENTENCE_CHARS
      ? (part.match(new RegExp(`.{1,${MAX_SPOKEN_SENTENCE_CHARS}}`, 'g')) ?? [])
      : [part],
  );
};

/**
 * The spoken sentences for one lesson section: its title first, then its body. Code blocks
 * become a short note, tables are read row by row, and list items become sentences.
 */
export const speakableSentences = (title: string, markdown: string): string[] => {
  const blocks: string[] = [];
  const spokenTitle = speakInline(title.replace(/^\d+\.\s*/, ''));
  if (spokenTitle) blocks.push(ensureEnding(spokenTitle));

  const lines = markdown.replace(/\r\n?/g, '\n').split('\n');
  let paragraph: string[] = [];
  const flush = (): void => {
    const text = speakInline(paragraph.join(' '));
    if (text) blocks.push(ensureEnding(text));
    paragraph = [];
  };

  for (let index = 0; index < lines.length; index += 1) {
    const line = lines[index]!;
    const fence = /^\s{0,3}(`{3,}|~{3,})/.exec(line);
    if (fence) {
      flush();
      const marker = fence[1]!;
      index += 1;
      while (index < lines.length && !lines[index]!.trimStart().startsWith(marker)) index += 1;
      blocks.push(CODE_BLOCK_NOTE);
      continue;
    }
    if (/^\s*\|/.test(line)) {
      flush();
      const rows: string[] = [];
      while (index < lines.length && /^\s*\|/.test(lines[index]!)) {
        rows.push(lines[index]!);
        index += 1;
      }
      index -= 1;
      blocks.push(...speakTable(rows).map(speakInline).map(ensureEnding));
      continue;
    }
    if (!line.trim() || /^\s*(?:-{3,}|\*{3,}|_{3,})\s*$/.test(line)) {
      flush();
      continue;
    }
    const heading = /^\s*#{1,6}\s+(.*)$/.exec(line);
    if (heading) {
      flush();
      const text = speakInline(heading[1]!);
      if (text) blocks.push(ensureEnding(text));
      continue;
    }
    const listItem = /^\s*(?:[-*+]|\d+[.)])\s+(.*)$/.exec(line);
    if (listItem) {
      flush();
      paragraph.push(listItem[1]!);
      flush();
      continue;
    }
    paragraph.push(line.replace(/^\s*>\s?/, ''));
  }
  flush();

  return blocks
    .flatMap(splitSentences)
    .flatMap(limitLength)
    .filter((sentence) => /[A-Za-z0-9]/.test(sentence))
    .slice(0, MAX_SPOKEN_SENTENCES);
};
