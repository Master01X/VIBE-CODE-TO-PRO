import { describe, expect, it } from 'vitest';
import { MAX_SPOKEN_SENTENCE_CHARS, speakableSentences } from './lesson-speech.js';

describe('speakableSentences', () => {
  it('reads the title, then prose without Markdown symbols', () => {
    expect(
      speakableSentences(
        '1. The big idea: it predicts, it doesn\'t "know"',
        'An AI coding tool is **very good** at predicting text. It uses `tokens`.',
      ),
    ).toEqual([
      'The big idea: it predicts, it doesn\'t "know".',
      'An AI coding tool is very good at predicting text.',
      'It uses tokens.',
    ]);
  });

  it('replaces code blocks with a short note and reads list items as sentences', () => {
    const sentences = speakableSentences(
      'Steps',
      ['- Open the editor', '- Run the app', '', '```js', 'console.log(1);', '```'].join('\n'),
    );
    expect(sentences).toEqual([
      'Steps.',
      'Open the editor.',
      'Run the app.',
      'There is a code example on screen.',
    ]);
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
});
