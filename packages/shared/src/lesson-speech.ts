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

const ABBREVIATIONS = /\b(?:e\.g|i\.e|etc|vs|approx|Mr|Mrs|Ms|Dr|Fig)\.$/i;

/** Short forms a listener should hear as full words. */
const SHORT_FORMS: readonly (readonly [RegExp, string])[] = [
  [/\bvs\b\.?/gi, 'versus'],
  [/\be\.g\.?(?=\W|$)/gi, 'for example'],
  [/\bi\.e\.?(?=\W|$)/gi, 'that is'],
  [/\betc\.(?=\s*$|\s+[A-Z])/g, 'and so on.'],
  [/\betc\b\.?/g, 'and so on'],
  [/\bapprox\b\.?/gi, 'about'],
  [/\b1 min\b\.?/g, '1 minute'],
  [/(\d)\s?mins?\b/g, '$1 minutes'],
  [/\b1 hr\b\.?/g, '1 hour'],
  [/(\d)\s?hrs?\b/g, '$1 hours'],
];

const tableCells = (line: string): string[] =>
  line
    .trim()
    .replace(/^\||\|$/g, '')
    .split('|')
    .map((cell) => cell.trim());

const isTableDivider = (line: string): boolean =>
  /^\s*\|?\s*:?-{2,}:?\s*(\|\s*:?-{2,}:?\s*)*\|?\s*$/.test(line);

const LIST_ITEM = /^(\s*)([-*+]|\d+[.)])\s+(.*)$/;

const hasWords = (text: string): boolean => /[A-Za-z0-9]/.test(text);

/** A tick or a cross alone in a table cell is an answer. */
const speakCell = (cell: string): string =>
  /^[✓✔✅]$/u.test(cell) ? 'yes' : /^[✗✘❌]$/u.test(cell) ? 'no' : speakInline(cell);

const joinNames = (names: readonly string[]): string =>
  names.length < 2 ? (names[0] ?? '') : `${names.slice(0, -1).join(', ')} and ${names.at(-1)}`;

/** "Plain-language job" → "plain-language job", but "API" and "JavaScript" stay as they are. */
const lowerFirst = (text: string): string =>
  /^[A-Z][a-z]*(?:[\s,;:.'’-]|$)/.test(text) ? text[0]!.toLowerCase() + text.slice(1) : text;

/**
 * A table for the ear: how many rows there are and what each one tells, then every row on its
 * own. Two columns read as "name: meaning"; wider rows name each column before its value.
 */
const speakTable = (headerLine: string, rows: readonly string[][]): [string, string[]] => {
  const headers = tableCells(headerLine).map(speakInline);
  const numbered = /^(?:#|no\.?)$/i.test(tableCells(headerLine)[0]!) && headers.length > 1;
  const first = numbered ? 1 : 0;
  const filled = headers.map((_, column) =>
    rows.some((cells) => hasWords(speakCell(cells[column] ?? ''))),
  );
  const names = headers.filter((header, column) => column >= first && filled[column] && header);
  const opening =
    rows.length < 2
      ? ''
      : `A table with ${rows.length} rows.${names.length > 1 ? ` Each row gives ${joinNames(names.map((name) => lowerFirst(name.replace(/[?!:]$/, ''))))}.` : ''}`;
  const wide = headers.length > 2;
  const spoken = rows.map((cells, index) => {
    const values = cells
      .map((cell, column) => ({ header: headers[column] ?? '', text: speakCell(cell), column }))
      .filter(({ text, column }) => column >= first && hasWords(text));
    const label = numbered ? speakCell(cells[0]!) || `${index + 1}` : `${index + 1}`;
    if (!wide) {
      const text = values.map((value) => value.text.replace(/[.:]$/, '')).join(': ');
      return ensureEnding(numbered ? `Number ${label}: ${text}` : text);
    }
    return [
      ...(numbered ? [ensureEnding(`Number ${label}`)] : []),
      ...values.map(({ header, text, column }) => {
        const rawLabel = header || `Column ${column + 1}`;
        const cellLabel = rawLabel.replace(/[?!:]$/, '');
        return ensureEnding(`${cellLabel}: ${text}`);
      }),
    ].join(' ');
  });
  return [opening, spoken];
};

/** "https://example.org/a/b" reads as "example dot org slash a slash b". */
const speakUrl = (_match: string, address: string): string =>
  address.replace(/\/+$/, '').replace(/\//g, ' slash ').replace(/\./g, ' dot ');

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

/** Inline code reads as words and operators, not punctuation; Markdown formatting stays silent. */
const speakInline = (text: string): string =>
  applyRewrites(text)
    .replace(/^\s*\[[ xX]\]\s+/, '')
    .replace(/!\[([^\]]*)\]\([^)]*\)/g, '$1')
    .replace(/\[([^\]]+)\]\([^)]*\)/g, '$1')
    .replace(/`([^`]+)`/g, (_match, code: string) =>
      code.length > LONG_INLINE_CODE_CHARS ? 'the code shown' : speakCodeLine(code),
    )
    .replace(/\bhttps?:\/\/([^\s,;)]+?)(?=[.:!?]?(?:\s|$)|[,;)])/g, speakUrl)
    .replace(/\[([^\]]+)\]/g, '$1')
    .replace(/\(([^()]*)\)/g, (_match, aside: string) => `, ${aside.trim()},`)
    .replace(/^,\s*/, '')
    .replace(/,\s*([.!?;:])/g, '$1')
    .replace(/<[^>]+>/g, '')
    .replace(/(\*\*|__)(.+?)\1/g, '$2')
    .replace(/(^|[\s(])[*_](\S.*?\S|\S)[*_](?=[\s).,;:!?]|$)/g, '$1$2')
    // Quote marks are not spoken, and the voice garbles words next to them.
    .replace(/["“”«»„]/g, '')
    .replace(/≈\s*/g, 'about ')
    .replace(/~(?=\d)/g, 'about ')
    .replace(/\s*(?:→|->|⇒)\s*/g, ', then ')
    .replace(/(\d)\s?–\s?(?=\d)/g, '$1 to ')
    .replace(/\s*[—–]\s*/g, ', ')
    .replace(/#(?=\d)/g, 'number ')
    .replace(/\band\/or\b/gi, 'and or')
    .replace(/(\d)\s*%/g, '$1 percent')
    .replace(/^.*$/s, (plain) =>
      SHORT_FORMS.reduce((result, [short, full]) => result.replace(short, full), plain),
    )
    .replace(/&(?:amp;)?/g, ' and ')
    .replace(/[✓✔]/g, '')
    .replace(/[#*_|]/g, ' ')
    .replace(/\s+/g, ' ')
    .replace(/\s+,/g, ',')
    .replace(/,\s*$/, '')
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
    // A line that stands on its own (a new sentence, a list item) is not run into the next.
    const text = speakInline(
      lines
        .map((line, index) => {
          const next = lines[index + 1];
          const own = LIST_ITEM.exec(line)?.[3] ?? line;
          return next && (LIST_ITEM.test(next) || /^[A-Z[<"]/.test(next)) ? ensureEnding(own) : own;
        })
        .join(' '),
    );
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

const ORDINALS = [
  'First',
  'Second',
  'Third',
  'Fourth',
  'Fifth',
  'Sixth',
  'Seventh',
  'Eighth',
  'Ninth',
  'Tenth',
] as const;

/** Already says where it belongs ("Step 2: …"), so it needs no number of its own. */
const SELF_NUMBERED = /^(?:step|day|week|task|part|phase|question|number|first|second|then)\b/i;
const SHORT_ITEM_WORDS = 3;
const MAX_JOINED_ITEMS = 8;

interface ListItem {
  readonly depth: number;
  readonly ordered: boolean;
  readonly marker: string;
  readonly checkbox: boolean;
  text: string;
}

/**
 * A list for the ear: how many points are coming, then each one with its place, so a listener
 * can follow without seeing it. Short names are read as one sentence. Returns the opening and
 * the spoken text per item; a joined list has its whole text on the first item.
 */
const speakList = (items: readonly ListItem[]): { opening: string; spoken: string[] } => {
  const spoken = items.map((item) => speakInline(item.text));
  const top = items.filter((item) => item.depth === 0);
  if (top.length < 2) return { opening: '', spoken: spoken.map(ensureEnding) };
  const ordered = top[0]!.ordered;
  const checklist = top.every((item) => item.checkbox);
  const short =
    !ordered &&
    !checklist &&
    top.length === items.length &&
    items.length <= MAX_JOINED_ITEMS &&
    spoken.every(
      (text) => text.split(' ').length <= SHORT_ITEM_WORDS && !/[.!?:;,]|\band\b/.test(text),
    );
  if (short) {
    return {
      opening: '',
      spoken: spoken.map((_, index) =>
        index === 0
          ? `${joinNames(spoken.map((text, place) => (place === 0 ? text : lowerFirst(text))))}.`
          : '',
      ),
    };
  }
  const opening =
    top.length < 3
      ? ''
      : checklist
        ? `A checklist with ${top.length} items.`
        : `${top.length} ${ordered ? 'numbered points' : 'points'}.`;
  let place = 0;
  return {
    opening,
    spoken: spoken.map((text, index) => {
      const item = items[index]!;
      if (item.depth > 0 || !hasWords(text)) return ensureEnding(text);
      place += 1;
      if (SELF_NUMBERED.test(text)) return ensureEnding(text);
      if (ordered) return ensureEnding(`Number ${parseInt(item.marker, 10)}: ${text}`);
      if (place === top.length && top.length > 2) return ensureEnding(`And last: ${text}`);
      return ensureEnding(`${ORDINALS[place - 1] ?? `Number ${place}`}: ${text}`);
    }),
  };
};

/**
 * One piece of a section as a screen shows it, with the spoken sentences it covers: `s` is the
 * first one, `n` how many. Text keeps its inline Markdown (**bold**, `code`).
 */
export interface SpeechBlock {
  readonly k: 'h' | 'p' | 'quote' | 'li' | 'code' | 'example' | 'row';
  /** The sentences of a paragraph, the cells of a table row, or a single text. */
  readonly t: readonly string[];
  readonly s: number;
  readonly n: number;
  /** List marker: "1.", "•" or "☐". */
  readonly m?: string;
  /** Nesting depth of a list item, when not 0. */
  readonly d?: number;
  /** Column names of a table, on its first row only. */
  readonly h?: readonly string[];
}

/**
 * One lesson section as a listener hears it and as a reader sees it. The title comes first in
 * `sentences` and has no block. Code is read line by line; tables and lists say how long they
 * are and where the reader is.
 */
export const speechSection = (
  title: string,
  markdown: string,
): { readonly sentences: string[]; readonly blocks: SpeechBlock[] } => {
  const sentences: string[] = [];
  const blocks: SpeechBlock[] = [];
  /** Adds spoken text and returns the range of sentences it became. */
  const say = (...texts: string[]): { s: number; n: number } => {
    const s = sentences.length;
    sentences.push(
      ...texts
        .flatMap(splitSentences)
        .flatMap(limitLength)
        .filter(hasWords)
        .slice(0, MAX_SPOKEN_SENTENCES - s),
    );
    return { s, n: sentences.length - s };
  };
  const spokenTitle = speakInline(title.replace(/^\d+\.\s*/, ''));
  if (spokenTitle) say(ensureEnding(spokenTitle));

  const lines = markdown.replace(/\r\n?/g, '\n').split('\n');
  let paragraph: string[] = [];
  let quoted = false;
  const flush = (): void => {
    const shown = paragraph.join(' ').replace(/\s+/g, ' ').trim();
    const text = speakInline(shown);
    if (text) {
      const range = say(ensureEnding(text));
      const parts = splitSentences(shown);
      blocks.push({
        k: quoted ? 'quote' : 'p',
        // Sentence by sentence when the screen and the voice agree on where they end.
        t: parts.length === range.n ? parts : [shown],
        ...range,
      });
    }
    paragraph = [];
    quoted = false;
  };

  for (let index = 0; index < lines.length; index += 1) {
    const line = lines[index]!;
    const fence = /^\s*(`{3,}|~{3,})\s*([\w+-]*)/.exec(line);
    if (fence) {
      flush();
      const marker = fence[1]!;
      const body: string[] = [];
      index += 1;
      while (index < lines.length && !lines[index]!.trimStart().startsWith(marker)) {
        body.push(lines[index]!);
        index += 1;
      }
      const spoken = speakFencedBlock(fence[2] ?? '', body);
      const shown = body.join('\n').replace(/^\n+|\s+$/g, '');
      if (shown) {
        const example = spoken[0]?.startsWith('Example text') ?? false;
        blocks.push({ k: example ? 'example' : 'code', t: [shown], ...say(...spoken) });
      }
      continue;
    }
    if (/^\s*\|/.test(line)) {
      flush();
      const table: string[] = [];
      while (index < lines.length && /^\s*\|/.test(lines[index]!)) {
        table.push(lines[index]!);
        index += 1;
      }
      index -= 1;
      const rows = table
        .slice(1)
        .filter((row) => !isTableDivider(row))
        .map(tableCells);
      const [opening, spoken] = speakTable(table[0]!, rows);
      rows.forEach((cells, row) => {
        const range = say(...(row === 0 && opening ? [opening] : []), spoken[row]!);
        blocks.push({
          k: 'row',
          t: cells,
          ...range,
          ...(row === 0 ? { h: tableCells(table[0]!) } : {}),
        });
      });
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
      if (text) blocks.push({ k: 'h', t: [heading[1]!], ...say(ensureEnding(text)) });
      continue;
    }
    if (LIST_ITEM.test(line)) {
      flush();
      const items: ListItem[] = [];
      const base = LIST_ITEM.exec(line)![1]!.length;
      const ordered = /\d/.test(LIST_ITEM.exec(line)![2]!);
      for (; index < lines.length; index += 1) {
        const here = lines[index]!;
        const item = LIST_ITEM.exec(here);
        if (item) {
          const indent = item[1]!.length;
          const numbered = /\d/.test(item[2]!);
          // A different kind of list at the same level starts a new one.
          if (indent <= base && numbered !== ordered) break;
          const box = /^\[[ xX]\]\s+/.exec(item[3]!);
          items.push({
            depth: indent <= base ? 0 : indent - base > 4 ? 2 : 1,
            ordered: numbered,
            marker: item[2]!,
            checkbox: box !== null,
            text: item[3]!.slice(box?.[0].length ?? 0),
          });
          continue;
        }
        const next = here.trim() ? null : LIST_ITEM.exec(lines[index + 1] ?? '');
        if (next) continue;
        // An indented line carries on the item above it.
        if (
          /^\s{2,}\S/.test(here) &&
          lines[index - 1]!.trim() &&
          !/^\s*(?:`{3}|~{3}|\|)/.test(here)
        ) {
          items.at(-1)!.text += ` ${here.trim()}`;
          continue;
        }
        break;
      }
      index -= 1;
      const { opening, spoken } = speakList(items);
      items.forEach((item, place) => {
        const range = say(...(place === 0 && opening ? [opening] : []), spoken[place]!);
        const before = blocks.at(-1);
        blocks.push({
          k: 'li',
          t: [item.text],
          // Short names are read as one sentence: every item belongs to it.
          ...(range.n === 0 && place > 0 && before ? { s: before.s, n: before.n } : range),
          m: item.checkbox ? '☐' : item.ordered ? item.marker.replace(')', '.') : '•',
          ...(item.depth > 0 ? { d: item.depth } : {}),
        });
      });
      continue;
    }
    quoted ||= /^\s*>/.test(line);
    paragraph.push(line.replace(/^\s*>\s?/, ''));
  }
  flush();
  return { sentences, blocks };
};

/** The spoken sentences for one lesson section: its title first, then its body. */
export const speakableSentences = (title: string, markdown: string): string[] =>
  speechSection(title, markdown).sentences;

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
 * "Step N of M." and ends with guidance for the selected advance mode.
 */
export const sectionSpeech = (
  sections: readonly {
    readonly id: string;
    readonly kind: string;
    readonly title: string;
    readonly markdown: string;
  }[],
  sectionId: string,
  options: { readonly stepOutroMode?: 'manual' | 'ask' | 'automatic' } = {},
): string[] => {
  const section = sections.find((item) => item.id === sectionId);
  if (!section) return [];
  const body = speakableSentences(section.title, section.markdown);
  const steps = lessonStepSections(sections);
  const index = steps.findIndex((step) => step.id === sectionId);
  if (index < 0) return body;

  const number = index + 1;
  const spokenStep = [`Step ${number} of ${steps.length}.`, ...body];

  const title = ensureEnding(speakInline(section.title.replace(/^\d+\.\s*/, ''))).replace(
    /[.!?:;]$/,
    '',
  );
  const stepOutroMode = options.stepOutroMode ?? 'manual';
  const outro =
    number < steps.length
      ? stepOutroMode === 'ask'
        ? `That's the end of step ${number}, ${title}. Would you like to move on to the next step of the lesson, or should I read this step again?`
        : stepOutroMode === 'automatic'
          ? `That's the end of step ${number}, ${title}. Moving to the next step now.`
          : `That's the end of step ${number}, ${title}. Press Next step to start step ${number + 1}.`
      : `That's the end of the last step, ${title}. Press Finish lesson when you're ready.`;
  return [...spokenStep, ...limitLength(outro)];
};
