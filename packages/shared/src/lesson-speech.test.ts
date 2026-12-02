import { describe, expect, it } from 'vitest';
import { MAX_SPOKEN_SENTENCE_CHARS, sectionSpeech, speakableSentences } from './lesson-speech.js';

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

  it('reads list items as sentences and code line by line in words', () => {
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
      'Open the editor.',
      'Run the app.',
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

  it('reads tables row by row, with headers when there are more than two columns', () => {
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
    expect(cases).toContain('Total 150, Day Tuesday, Expected 139.50.');
  });

  it('keeps abbreviations, decimals and symbols readable', () => {
    expect(
      speakableSentences('Time', 'Spend ≈45 min, e.g. on tests. Costs rose 7% → plan ahead.'),
    ).toEqual([
      'Time.',
      'Spend about 45 min, e.g. on tests.',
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
      'Notes saved in folder.',
      'Visit example dot org slash habits slash today.',
    ]);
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
});
