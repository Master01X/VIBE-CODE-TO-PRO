/**
 * Turns lesson Markdown into sentences that read well aloud. Shared by the main process
 * (which voices them with the downloaded model) and the renderer (which falls back to the
 * system voice), so both read exactly the same words.
 */

export const MAX_SPOKEN_SENTENCE_CHARS = 360;
export const MAX_SPOKEN_SENTENCES = 400;
const MAX_SPOKEN_CODE_LINES = 24;
const LONG_CODE_NOTE = 'The rest of this code is on screen.';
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
/**
 * Pronunciation fixes: places where the voice stumbles on the lesson text as written. Each
 * entry was checked by transcribing the voice's output. Applied to spoken text only.
 */
export const SPOKEN_REWRITES: readonly (readonly [RegExp, string])[] = [
  // "You type "See you at"": the trailing "at" was swallowed ("see you, um").
  [/\btype ["“]?see you at["”]?/gi, 'type the words "see you at"'],
];

const applyRewrites = (text: string): string =>
  SPOKEN_REWRITES.reduce(
    (result, [pattern, replacement]) => result.replace(pattern, replacement),
    text,
  );

const speakInline = (text: string): string =>
  applyRewrites(text)
    .replace(/^\s*\[[ xX]\]\s+/, '')
    .replace(/!\[([^\]]*)\]\([^)]*\)/g, '$1')
    .replace(/\[([^\]]+)\]\([^)]*\)/g, '$1')
    .replace(/`([^`]+)`/g, (_match, code: string) =>
      code.length > LONG_INLINE_CODE_CHARS
        ? 'the code shown'
        : code.replace(/<\/?([a-z][\w-]*)[^>]*>/gi, '$1'),
    )
    .replace(/\bhttps?:\/\/([^\s,;)]+?)(?=[.:!?]?(?:\s|$)|[,;)])/g, speakUrl)
    .replace(/\[([^\]]+)\]/g, '$1')
    .replace(/<[^>]+>/g, '')
    .replace(/(\*\*|__)(.+?)\1/g, '$2')
    .replace(/(^|[\s(])[*_](\S.*?\S|\S)[*_](?=[\s).,;:!?]|$)/g, '$1$2')
    // Quote marks are not spoken, and the voice garbles words next to them.
    .replace(/["“”«»„]/g, '')
    .replace(/≈\s*/g, 'about ')
    .replace(/~(?=\d)/g, 'about ')
    .replace(/\s*(?:→|->|⇒)\s*/g, ', then ')
    .replace(/\s*[—–]\s*/g, ', ')
    .replace(/(\d)\s*%/g, '$1 percent')
    .replace(/&(?:amp;)?/g, ' and ')
    .replace(/[✓✔]/g, '')
    .replace(/[#*_|]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();

const ensureEnding = (text: string): string => (/[.!?:;]$/.test(text) ? text : `${text}.`);

/** Code read aloud: symbols become words, punctuation that is only structure is dropped. */
const speakCodeLine = (line: string): string =>
  line
    .replace(/^\s*(?:\/\/|#)\s?(.*)$/, 'Comment: $1')
    .replace(/<\/?([a-z][\w-]*)[^>]*>/gi, ' $1 ')
    .replace(/!==|!=/g, ' does not equal ')
    .replace(/===|==/g, ' equals ')
    .replace(/=>/g, ' arrow ')
    .replace(/<=/g, ' at most ')
    .replace(/>=/g, ' at least ')
    .replace(/&&/g, ' and ')
    .replace(/\|\|/g, ' or ')
    .replace(/\+\+/g, ' plus one ')
    .replace(/(\w)\s*\+=/g, '$1 increases by ')
    .replace(/\s=\s/g, ' is set to ')
    .replace(/\s%\s/g, ' modulo ')
    .replace(/\s\+\s/g, ' plus ')
    .replace(/\s-\s/g, ' minus ')
    .replace(/\s\*\s/g, ' times ')
    .replace(/\s\/\s/g, ' divided by ')
    .replace(/\s<\s/g, ' is less than ')
    .replace(/\s>\s/g, ' is greater than ')
    .replace(/(\w)\.(?=[A-Za-z_])/g, '$1 dot ')
    .replace(/([a-z])([A-Z])/g, '$1 $2')
    .replace(/[{}()[\];,`$\\"'“”‘’]/g, ' ')
    .replace(/_/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();

/** True when a fenced block is prose (an example prompt or message) rather than code. */
const isProseBlock = (language: string, body: string[]): boolean => {
  if (/^(?:text|txt|plain|prompt|markdown|md)?$/i.test(language) === false) return false;
  const text = body.join(' ');
  const symbols = (text.match(/[{}()[\];=<>]/g) ?? []).length;
  return symbols <= Math.max(1, text.length / 60);
};

/** Fenced block → spoken blocks: prose is read as written, code line by line in words. */
const speakFencedBlock = (language: string, body: string[]): string[] => {
  const lines = body.map((line) => line.trim()).filter((line) => line.length > 0);
  if (lines.length === 0) return [];
  if (isProseBlock(language, lines)) {
    const text = speakInline(lines.join(' '));
    return text ? [`Example text: ${ensureEnding(text)}`] : [];
  }
  // Announced as code, numbered line by line, so it never sounds like ordinary prose.
  const spoken = lines
    .slice(0, MAX_SPOKEN_CODE_LINES)
    .map(speakCodeLine)
    .filter((line) => /[A-Za-z0-9]/.test(line));
  if (spoken.length === 0) return [];
  const count = spoken.length === 1 ? '1 line' : `${spoken.length} lines`;
  return [
    `Code example, ${count}.`,
    ...spoken.map((line, index) => `Line ${index + 1}: ${ensureEnding(line)}`),
    lines.length > MAX_SPOKEN_CODE_LINES ? LONG_CODE_NOTE : 'End of code.',
  ];
};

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
    const fence = /^\s{0,3}(`{3,}|~{3,})\s*([\w+-]*)/.exec(line);
    if (fence) {
      flush();
      const marker = fence[1]!;
      const body: string[] = [];
      index += 1;
      while (index < lines.length && !lines[index]!.trimStart().startsWith(marker)) {
        body.push(lines[index]!);
        index += 1;
      }
      blocks.push(...speakFencedBlock(fence[2] ?? '', body));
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

const CODE_ON_SCREEN = 'The code is on your screen.';
const MIN_FIRST_PHRASE_WORDS = 2;

/**
 * What can be said so far of a reply that is still arriving. `from` is where the last call
 * stopped. The first phrase may end at a comma, so the voice starts early; after that, whole
 * sentences sound better. Code is never read aloud.
 */
export const replySpeech = (
  reply: string,
  from: number,
  finished: boolean,
): { readonly sentences: string[]; readonly next: number } => {
  const sentences: string[] = [];
  let next = from;
  const say = (end: number): void => {
    sentences.push(...speakableSentences('', reply.slice(next, end).trim().replace(/,$/, '')));
    next = end;
  };

  while (next < reply.length) {
    const rest = reply.slice(next);
    const fence = /^\s*(`{3,}|~{3,})/.exec(rest);
    if (fence) {
      const close = rest.indexOf(`\n${fence[1]!}`, fence[0].length);
      if (close < 0 && !finished) break;
      sentences.push(CODE_ON_SCREEN);
      next = close < 0 ? reply.length : next + close + 1 + fence[1]!.length;
      continue;
    }
    const opening = reply.slice(0, next).trim() === '';
    let end = -1;
    for (const match of rest.matchAll(/[.!?]["')\]*_]*(?=\s)|\n|[,;:](?=\s)/g)) {
      const stop = match.index + match[0].length;
      const phrase = rest.slice(0, stop).trim();
      if (!phrase) continue;
      if (/^[,;:]/.test(match[0])) {
        if (!opening || phrase.split(/\s+/).length < MIN_FIRST_PHRASE_WORDS) continue;
      } else if (match[0] !== '\n' && (/^\d+\.$/.test(phrase) || ABBREVIATIONS.test(phrase))) {
        continue;
      }
      end = stop;
      break;
    }
    if (end < 0) {
      if (finished) say(reply.length);
      break;
    }
    say(next + end);
  }
  return { sentences, next };
};

/** The lesson steps the player shows, in order ("What you'll learn today" is the Brief). */
export const lessonStepSections = <
  Section extends { readonly kind: string; readonly title: string },
>(
  sections: readonly Section[],
): Section[] => {
  const steps = sections.filter((section) => section.kind === 'lesson');
  const substantive = steps.filter(
    (section) => !/^what you'll (?:learn|do) today$/i.test(section.title),
  );
  return substantive.length > 0 ? substantive : steps;
};

/**
 * Sentences for one section as the reader speaks them. A lesson step starts with
 * "Step N of M." and ends by saying which step finished and what to press next.
 */
export const sectionSpeech = (
  sections: readonly {
    readonly id: string;
    readonly kind: string;
    readonly title: string;
    readonly markdown: string;
  }[],
  sectionId: string,
): string[] => {
  const section = sections.find((item) => item.id === sectionId);
  if (!section) return [];
  const body = speakableSentences(section.title, section.markdown);
  const steps = lessonStepSections(sections);
  const index = steps.findIndex((step) => step.id === sectionId);
  if (index < 0) return body;

  const number = index + 1;
  const title = ensureEnding(speakInline(section.title.replace(/^\d+\.\s*/, ''))).replace(
    /[.!?:;]$/,
    '',
  );
  const outro =
    number < steps.length
      ? `That's the end of step ${number}, ${title}. Press Next step to start step ${number + 1}.`
      : `That's the end of the last step, ${title}. Press Finish lesson when you're ready.`;
  return [`Step ${number} of ${steps.length}.`, ...body, ...limitLength(outro)];
};
