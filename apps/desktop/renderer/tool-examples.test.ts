import { describe, expect, it } from 'vitest';
import { CARD_BACK_MAX, CARD_FRONT_MAX, cardsToAdd, studyQueue } from './flashcards.js';
import { graveyardStages, graveyardStatus, parseScan, removalVerdict } from './graveyard.js';
import { EXAMPLE_REMOVAL, SAMPLE_CARDS } from './tool-examples.js';

describe('the examples in the Tools menu', () => {
  it('has sample cards that can be studied at once', () => {
    expect(studyQueue(SAMPLE_CARDS, new Date())).toEqual(SAMPLE_CARDS.map(({ id }) => id));
    expect(cardsToAdd(SAMPLE_CARDS, [])).toHaveLength(SAMPLE_CARDS.length);
    for (const card of SAMPLE_CARDS) {
      expect(card.front.length).toBeLessThanOrEqual(CARD_FRONT_MAX);
      expect(card.back.length).toBeLessThanOrEqual(CARD_BACK_MAX);
    }
  });

  it('has a removal that is really finished, with every kept file explained by the search', () => {
    expect(graveyardStages(EXAMPLE_REMOVAL).every(({ ready }) => ready)).toBe(true);
    expect(graveyardStatus(EXAMPLE_REMOVAL)).toBe('retired');
    expect(removalVerdict(EXAMPLE_REMOVAL)).toEqual({
      clean: true,
      text: 'Clean, apart from 2 files you kept on purpose.',
    });
    const before = parseScan(EXAMPLE_REMOVAL.scan!);
    expect(before).toMatchObject({ mentions: 7, unread: 0 });
    expect(new Set(before.files.map(({ area }) => area)).size).toBeGreaterThan(4);
  });
});
