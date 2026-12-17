import { describe, expect, it } from 'vitest';
import {
  RELEASE_SUMMARY_LIMITS,
  ReleaseSummarySchema,
  summarizeReleaseNotes,
} from './release-notes.js';

const NOTES = `## Vibely 0.9.0

### New

- **Transitions**, a new shelf in Resources: 39 movements. Point at a card to watch it.
- **A clearer Resources screen.** It starts with "What do you need?".

### Fixed

- **Weekly tests** marked the right answer as wrong, so they could hardly be passed. Try again.
- Popups open in the right place at every [text size](https://example.com).

Your lessons, scores and progress are unchanged.

### Phone app

- Vibely Listen 0.3.1 is attached.

Update from 0.6.0 or later: press **Restart and install**.
`;

describe('release note summary', () => {
  it('keeps each section with the first sentence of its points, as plain text', () => {
    expect(summarizeReleaseNotes(NOTES)).toEqual([
      {
        title: 'New',
        items: [
          'Transitions, a new shelf in Resources: 39 movements.',
          'A clearer Resources screen.',
        ],
      },
      {
        title: 'Fixed',
        items: [
          'Weekly tests marked the right answer as wrong, so they could hardly be passed.',
          'Popups open in the right place at every text size.',
        ],
      },
    ]);
  });

  it('stays short and safe whatever the notes contain', () => {
    const long = `### New\n${Array.from({ length: 9 }, (_, index) => `- <b>Point ${index}</b> ${'word '.repeat(80)}`).join('\n')}`;
    const many = Array.from({ length: 7 }, (_, index) => `### Part ${index}\n- One.`).join('\n');
    const [section] = summarizeReleaseNotes(long);

    expect(section!.items).toHaveLength(RELEASE_SUMMARY_LIMITS.itemsPerSection);
    expect(section!.items[0]).toMatch(/^Point 0 word .*…$/);
    expect(section!.items[0]!.length).toBeLessThanOrEqual(RELEASE_SUMMARY_LIMITS.itemLength);
    expect(summarizeReleaseNotes(many)).toHaveLength(RELEASE_SUMMARY_LIMITS.sections);
    expect(ReleaseSummarySchema.safeParse(summarizeReleaseNotes(long + many)).success).toBe(true);
    expect(summarizeReleaseNotes('- Plain point without a heading.')).toEqual([
      { title: 'What changed', items: ['Plain point without a heading.'] },
    ]);
    expect(
      summarizeReleaseNotes(
        '## Vibely Listen 0.3.1 (Android)\n\n- Weeks say "1 lesson".\n\nInstall: open Settings.',
      ),
    ).toEqual([{ title: 'What changed', items: ['Weeks say "1 lesson".'] }]);
    expect(summarizeReleaseNotes(null)).toEqual([]);
    expect(summarizeReleaseNotes('Just a paragraph.')).toEqual([]);
  });
});
