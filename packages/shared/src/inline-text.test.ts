import { describe, expect, it } from 'vitest';
import { inlineRuns } from './inline-text.js';

describe('inlineRuns', () => {
  it('splits bold, italic, code and links, and keeps sums and names as text', () => {
    expect(
      inlineRuns('Use **bold**, *soft* and `a * b` in [docs](x). 2 * 3, my_file_name'),
    ).toEqual([
      { text: 'Use ' },
      { text: 'bold', style: 'bold' },
      { text: ', ' },
      { text: 'soft', style: 'italic' },
      { text: ' and ' },
      { text: 'a * b', style: 'code' },
      { text: ' in ' },
      { text: 'docs' },
      { text: '. 2 * 3, my_file_name' },
    ]);
  });

  it('drops a bold mark that lost its other half', () => {
    expect(inlineRuns('**One.')).toEqual([{ text: 'One.' }]);
  });
});
