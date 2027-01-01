import { describe, expect, it } from 'vitest';
import {
  MAX_SPOKEN_SENTENCE_CHARS,
  sectionSpeech,
  speakableSentences,
  speechSection,
} from './lesson-speech.js';

describe('speakableSentences', () => {
  it('reads the title, then prose without Markdown symbols', () => {
    expect(
      speakableSentences(
        '1. The big idea: it predicts, it doesn\'t "know"',
        'An AI coding tool is **very good** at predicting text. It uses `tokens`.',
      ),
    ).toEqual([
      "The big idea: it predicts, it doesn't know.",
      'An AI coding tool is very good at predicting text.',
      'It uses tokens.',
    ]);
  });

  it('reads short list items together and code line by line in words', () => {
    const sentences = speakableSentences(
      'Steps',
      [
        '- Open the editor',
        '- Run the app',
        '',
        '```js',
        'function isEven(n) {',
        '  return n % 2 === 0;',
        '}',
        '```',
      ].join('\n'),
    );
    expect(sentences).toEqual([
      'Steps.',
      'Open the editor and run the app.',
      'Code example, 2 lines.',
      'Line 1: function is Even n.',
      'Line 2: return n modulo 2 equals 0.',
      'End of code.',
    ]);
  });

  it('reads an example prompt in a plain code block exactly as written', () => {
    expect(
      speakableSentences(
        'Try it',
        [
          'If you type:',
          '',
          '```',
          'Write a function that checks whether a number is even.',
          '```',
        ].join('\n'),
      ),
    ).toEqual([
      'Try it.',
      'If you type:',
      'Example text: Write a function that checks whether a number is even.',
    ]);
  });

  it('keeps HTML tag names written as inline code, and notes very long code', () => {
    expect(speakableSentences('Tags', 'Use the `<button>` element.')).toEqual([
      'Tags.',
      'Use the button element.',
    ]);
    const long = ['```js', ...Array.from({ length: 30 }, (_, i) => `step${i}();`), '```'].join(
      '\n',
    );
    const sentences = speakableSentences('Long code', long);
    expect(sentences.at(-1)).toBe('The rest of this code is on screen.');
    expect(sentences[1]).toBe('Code example, 24 lines.');
    expect(sentences).toHaveLength(1 + 1 + 24 + 1);
  });

  it('reads tables row by row, naming the columns when there are more than two', () => {
    const sentences = speakableSentences(
      'Key terms',
      ['| Term | Meaning |', '|---|---|', '| LLM | Large language model |'].join('\n'),
    );
    expect(sentences).toEqual(['Key terms.', 'LLM: Large language model.']);

    const cases = speakableSentences(
      'Cases',
      ['| Total | Day | Expected |', '| --- | --- | --- |', '| 150 | Tuesday | 139.50 |'].join(
        '\n',
      ),
    );
    expect(cases.slice(1)).toEqual(['Total: 150.', 'Day: Tuesday.', 'Expected: 139.50.']);

    const wide = speakableSentences(
      'Tools',
      [
        '| # | Tool | Category | Used for | Note |',
        '|---|---|---|---|---|',
        '| 1 | Git | Version control | Tracking changes | Distributed |',
        '| 2 | Vite | Build tool | Running the app | Fast feedback |',
      ].join('\n'),
    );
    expect(wide).toEqual([
      'Tools.',
      'A table with 2 rows.',
      'Each row gives tool, category, used for and note.',
      'Number 1.',
      'Tool: Git.',
      'Category: Version control.',
      'Used for: Tracking changes.',
      'Note: Distributed.',
      'Number 2.',
      'Tool: Vite.',
      'Category: Build tool.',
      'Used for: Running the app.',
      'Note: Fast feedback.',
    ]);
  });

  it('keeps abbreviations, decimals and symbols readable', () => {
    expect(
      speakableSentences('Time', 'Spend ≈45 min, e.g. on tests. Costs rose 7% → plan ahead.'),
    ).toEqual([
      'Time.',
      'Spend about 45 minutes, for example on tests.',
      'Costs rose 7 percent, then plan ahead.',
    ]);
  });

  it('drops task checkboxes and placeholder brackets, and reads web addresses', () => {
    expect(
      speakableSentences(
        'Done when',
        ['- [ ] Notes saved in [folder].', '- [x] Visit https://example.org/habits/today.'].join(
          '\n',
        ),
      ),
    ).toEqual([
      'Done when.',
      'First: Notes saved in folder.',
      'Second: Visit example dot org slash habits slash today.',
    ]);
  });

  it('says how long a list or table is and where the listener is in it', () => {
    expect(
      speakableSentences(
        '',
        [
          'Remember:',
          '- The page shows things.',
          '  - This is a detail.',
          '- The server decides.',
          '- The database keeps it.',
          '',
          '1. Open the project folder.',
          '2. Step 2: read it',
          '3. Run the app again.',
        ].join('\n'),
      ),
    ).toEqual([
      'Remember:',
      '3 points.',
      'First: The page shows things.',
      'This is a detail.',
      'Second: The server decides.',
      'And last: The database keeps it.',
      '3 numbered points.',
      'Number 1: Open the project folder.',
      'Step 2: read it.',
      'Number 3: Run the app again.',
    ]);
    expect(
      speakableSentences(
        '',
        '| # | Guess | Right? | Note |\n|---|---|---|---|\n| 1 | Daily | No | |\n| 2 | Dark | ✅ | |',
      ),
    ).toEqual([
      'A table with 2 rows.',
      'Each row gives guess and right.',
      'Number 1.',
      'Guess: Daily.',
      'Right: No.',
      'Number 2.',
      'Guess: Dark.',
      'Right: yes.',
    ]);
  });

  it('reads numbered and unnumbered lists with their position intact', () => {
    expect(
      speakableSentences(
        '',
        [
          '1. Open the project.',
          '2. Run the app.',
          '',
          '- Review the change carefully.',
          '- Test it before sharing.',
        ].join('\n'),
      ),
    ).toEqual([
      'Number 1: Open the project.',
      'Number 2: Run the app.',
      'First: Review the change carefully.',
      'Second: Test it before sharing.',
    ]);
  });

  it('says short forms as words', () => {
    expect(speakableSentences('', 'Chat vs agent vs. both, i.e. 1–3 tools, etc.')).toEqual([
      'Chat versus agent versus both, that is 1 to 3 tools, and so on.',
    ]);
  });

  it('tells the screen which sentences each paragraph, item, row and code block covers', () => {
    const { sentences, blocks } = speechSection(
      '1. Title',
      'One **bold**. Two.\n\n- [ ] Do this thing now.\n- [ ] Do that thing now.\n\n| A | B |\n|--|--|\n| x | y |\n\n```js\nlet a;\n```',
    );
    expect(blocks.map(({ k, t, m }) => [k, t, m])).toEqual([
      ['p', ['One **bold**.', 'Two.'], undefined],
      ['li', ['Do this thing now.'], '☐'],
      ['li', ['Do that thing now.'], '☐'],
      ['row', ['x', 'y'], undefined],
      ['code', ['let a;'], undefined],
    ]);
    expect(blocks[3]!.h).toEqual(['A', 'B']);
    expect(blocks.map(({ s, n }) => sentences.slice(s, s + n)[0])).toEqual([
      'One bold.',
      'First: Do this thing now.',
      'Second: Do that thing now.',
      'x: y.',
      'Code example, 1 line.',
    ]);
    expect(blocks.reduce((sum, { n }) => sum + n, 1)).toBe(sentences.length);
  });

  it('never returns a sentence longer than the model limit', () => {
    const long = Array.from({ length: 120 }, (_, index) => `word${index}`).join(', ');
    const sentences = speakableSentences('Long', long);
    expect(sentences.length).toBeGreaterThan(2);
    expect(sentences.every((sentence) => sentence.length <= MAX_SPOKEN_SENTENCE_CHARS)).toBe(true);
  });

  it('introduces each lesson step and says what to press next at the end', () => {
    const sections = [
      { id: 'learn', kind: 'lesson', title: "What you'll learn today", markdown: '- Tokens' },
      { id: 'one', kind: 'lesson', title: '1. The big idea', markdown: 'It predicts.' },
      { id: 'two', kind: 'lesson', title: '2. Tokens', markdown: 'Chunks of text.' },
      { id: 'practice', kind: 'practice', title: 'Practice', markdown: 'Try it.' },
    ];
    expect(sectionSpeech(sections, 'one')).toEqual([
      'Step 1 of 2.',
      'The big idea.',
      'It predicts.',
      "That's the end of step 1, The big idea. Press Next step to start step 2.",
    ]);
    expect(sectionSpeech(sections, 'one', { stepOutroMode: 'ask' }).at(-1)).toBe(
      "That's the end of step 1, The big idea. Would you like to move on to the next step of the lesson, or should I read this step again?",
    );
    expect(sectionSpeech(sections, 'one', { stepOutroMode: 'automatic' }).at(-1)).toBe(
      "That's the end of step 1, The big idea. Moving to the next step now.",
    );
    expect(sectionSpeech(sections, 'one', { stepOutroMode: 'manual' })).toEqual([
      'Step 1 of 2.',
      'The big idea.',
      'It predicts.',
      "That's the end of step 1, The big idea. Press Next step to start step 2.",
    ]);
    expect(sectionSpeech(sections, 'two').at(-1)).toBe(
      "That's the end of the last step, Tokens. Press Finish lesson when you're ready.",
    );
    expect(sectionSpeech(sections, 'practice')).toEqual(['Practice.', 'Try it.']);
    expect(sectionSpeech(sections, 'missing')).toEqual([]);
  });

  it('applies pronunciation fixes to the spoken text', () => {
    expect(
      speakableSentences('Autocomplete', 'You type "See you at", and it suggests "6" or "the".'),
    ).toEqual(['Autocomplete.', 'You type the words see you at, and it suggests 6 or the.']);
  });

  it('keeps quoted and bracketed words while reading parentheticals as a brief aside', () => {
    expect(
      speakableSentences(
        'Read this',
        'The message says, “Access denied.” Use [your project folder] (not the downloads folder).',
      ),
    ).toEqual([
      'Read this.',
      'The message says, Access denied.',
      'Use your project folder, not the downloads folder.',
    ]);
  });

  it('speaks short inline code as words and operators, not raw punctuation', () => {
    expect(speakableSentences('', 'Check `user.name` and `count >= 3`.')).toEqual([
      'Check user dot name and count at least 3.',
    ]);
  });
});
