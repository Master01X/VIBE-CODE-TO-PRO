import { describe, expect, it } from 'vitest';
import {
  advanceQueue,
  cardsFromLesson,
  cardsToAdd,
  checkRecall,
  createCard,
  deckStats,
  filterCards,
  gradeCard,
  gradeGap,
  NEW_CARDS_PER_SESSION,
  nextReviewLine,
  nextReviewText,
  studyQueue,
} from './flashcards.js';
import { emptyToolsData, parseToolsData, type Flashcard } from './tool-storage.js';

const NOW = new Date(2026, 11, 15, 21, 30);
const day = (days: number, hour = 0) => new Date(2026, 11, 15 + days, hour);
const card = (over: Partial<Flashcard> = {}): Flashcard => ({
  ...createCard('a', { front: 'What is an MVP?', back: 'The smallest version with real value' }),
  ...over,
});
const seen = (id: string, dueAt: Date, box = 1): Flashcard =>
  card({ id, box, dueAt: dueAt.toISOString(), lastReviewedAt: day(-3).toISOString() });

describe('the review schedule', () => {
  it('spaces a known card further apart each time, from the start of the day', () => {
    let current = card();
    const gaps: number[] = [];
    for (let index = 0; index < 8; index += 1) {
      current = gradeCard(current, 'good', NOW);
      const due = new Date(current.dueAt!);
      expect(due.getHours()).toBe(0);
      gaps.push(Math.round((due.getTime() - day(0).getTime()) / 86_400_000));
    }
    expect(gaps).toEqual([1, 3, 7, 14, 30, 60, 60, 60]);
    expect(current.reviewCount).toBe(8);
  });

  it('starts a forgotten card again and counts it only when it was known before', () => {
    const fresh = gradeCard(card(), 'again', NOW);
    expect(fresh).toMatchObject({ box: 0, lapses: 0, reviewCount: 0 });
    const known = gradeCard(gradeCard(card(), 'easy', NOW), 'again', NOW);
    expect(known).toMatchObject({ box: 0, lapses: 1, reviewCount: 1, dueAt: NOW.toISOString() });
  });

  it('keeps the gap for a hard card and says each gap in words', () => {
    const box3 = seen('a', day(0), 3);
    expect(gradeCard(box3, 'hard', NOW).box).toBe(3);
    expect(gradeGap(box3, 'again')).toBe('this session');
    expect(gradeGap(box3, 'hard')).toBe('in 7 days');
    expect(gradeGap(box3, 'good')).toBe('in 14 days');
    expect(gradeGap(card(), 'hard')).toBe('tomorrow');
  });

  it('studies overdue cards first, then a limited number of new ones', () => {
    const many = Array.from({ length: 20 }, (_, index) => card({ id: `n${index}` }));
    const queue = studyQueue(
      [...many, seen('late', day(-1)), seen('later', day(1)), seen('old', day(-2))],
      NOW,
    );
    expect(queue.slice(0, 3)).toEqual(['old', 'late', 'n0']);
    expect(queue).not.toContain('later');
    expect(queue).toHaveLength(2 + NEW_CARDS_PER_SESSION);
  });

  it('brings a forgotten card back at the end of the session', () => {
    expect(advanceQueue(['a', 'b', 'c'], 'again')).toEqual(['b', 'c', 'a']);
    expect(advanceQueue(['a', 'b', 'c'], 'good')).toEqual(['b', 'c']);
    expect(advanceQueue(['a'], 'again')).toEqual(['a']);
  });

  it('counts the deck and the week ahead', () => {
    const stats = deckStats(
      [
        card(),
        seen('b', day(0)),
        seen('c', day(1)),
        seen('d', day(1), 4),
        seen('e', day(7), 3),
        seen('f', day(8), 5),
      ],
      NOW,
    );
    expect(stats).toEqual({
      total: 6,
      due: 1,
      fresh: 1,
      learning: 2,
      solid: 3,
      week: [2, 0, 0, 0, 0, 0, 1],
    });
  });

  it('reads cards saved before the schedule existed as new', () => {
    const old = { id: 'x', front: 'Q', back: 'A', reviewCount: 4 };
    expect(parseToolsData({ ...emptyToolsData(), flashcards: [old] })?.flashcards).toEqual([old]);
    expect(studyQueue([old], NOW)).toEqual(['x']);
    expect(studyQueue([card({ dueAt: 'junk', lastReviewedAt: 'x' })], NOW)).toEqual(['a']);
    expect(parseToolsData({ ...emptyToolsData(), flashcards: [{ ...old, box: -1 }] })).toBeNull();
    expect(
      parseToolsData({ ...emptyToolsData(), flashcards: [gradeCard(card(), 'good', NOW)] }),
    ).not.toBeNull();
  });
});

describe('checkRecall', () => {
  const back = 'The smallest version of a product that delivers real value';

  it('accepts the same answer whatever the case, articles and punctuation', () => {
    expect(
      checkRecall('smallest version of product, that delivers REAL value!', back),
    ).toMatchObject({
      exact: true,
      missing: [],
      suggested: 'good',
    });
  });

  it('suggests a grade from the key words covered and names the missing ones', () => {
    const close = checkRecall('the smallest product version delivering value', back);
    expect(close).toMatchObject({ exact: false, missing: ['real'], suggested: 'good' });
    expect(checkRecall('smallest version, some value', back).suggested).toBe('hard');
    expect(checkRecall('a kind of database', back)).toMatchObject({
      covered: 0,
      suggested: 'again',
    });
    expect(checkRecall('', back).suggested).toBe('again');
    expect(checkRecall('', '???').exact).toBe(false);
  });

  it('warns when only one of them says "not"', () => {
    const result = checkRecall(
      'a 401 means you are not signed in',
      'A 401 means you are signed in',
    );
    expect(result).toMatchObject({ exact: false, reversed: true, suggested: 'hard' });
  });
});

describe('cards from a lesson', () => {
  const lesson = {
    id: 'week-1-day-2',
    week: 1,
    day: 2,
    sections: [
      {
        id: 's1',
        kind: 'lesson',
        title: 'Ideas',
        markdown:
          'Text\n\n| Not | this |\n|---|---|\n| a | b |\n\n## Key terms\n\n| Term | Meaning |\n|:---|---|\n| **Demo** | Looks like a [product](x) |\n| `a \\| b` | A pipe |\n| Empty | |\n\n## After\n\n| c | d |',
      },
    ],
    quizQuestions: [
      { id: 'q1', prompt: 'Why **test**?', modelAnswer: 'To find bugs' },
      { id: 'q2', prompt: 'Hidden?', modelAnswer: 'Secret answer' },
    ],
  } as unknown as Parameters<typeof cardsFromLesson>[0];

  it('reads only the key terms table', () => {
    expect(cardsFromLesson(lesson, undefined)).toEqual([
      {
        front: 'What does “Demo” mean?',
        back: 'Looks like a product',
        source: 'Week 1 · Day 2 · Key terms',
      },
      { front: 'What does “a | b” mean?', back: 'A pipe', source: 'Week 1 · Day 2 · Key terms' },
    ]);
  });

  it('reads key terms written as bullets', () => {
    const section = {
      id: 's',
      kind: 'lesson' as const,
      title: 'Key terms (add to your notes)',
      markdown:
        '- **Baseline:** the behavior before a change.\n- plain bullet\n- **Budget**: a limit.',
    };
    expect(
      cardsFromLesson({ ...lesson, sections: [section] }, undefined).map(({ front, back }) => [
        front,
        back,
      ]),
    ).toEqual([
      ['What does “Baseline” mean?', 'the behavior before a change.'],
      ['What does “Budget” mean?', 'a limit.'],
    ]);
  });

  it('never gives away a quiz answer the learner has not revealed', () => {
    const cards = cardsFromLesson(lesson, [
      { questionId: 'q1', answer: 'x', modelAnswerRevealed: true, selfAssessment: null },
      { questionId: 'q2', answer: 'my try', modelAnswerRevealed: false, selfAssessment: null },
    ]);
    expect(cards.at(-1)).toEqual({
      front: 'Why test?',
      back: 'To find bugs',
      source: 'Week 1 · Day 2 · Quiz',
    });
    expect(JSON.stringify(cards)).not.toContain('Secret answer');
  });

  it('skips cards already in the deck and repeats in the offer', () => {
    const offered = [
      { front: 'What is an MVP', back: 'x' },
      { front: 'New one', back: 'y' },
      { front: 'new one?', back: 'z' },
    ];
    expect(cardsToAdd(offered, [card()])).toEqual([{ front: 'New one', back: 'y' }]);
  });

  it('searches question, answer and source', () => {
    const deck = [card({ source: 'Week 9' }), card({ id: 'b', front: 'Other', back: 'thing' })];
    expect(filterCards(deck, 'week 9')).toHaveLength(1);
    expect(filterCards(deck, 'THING').map(({ id }) => id)).toEqual(['b']);
    expect(filterCards(deck, ' ')).toHaveLength(2);
  });
});

describe('words on a card', () => {
  it('drops the marks of emphasis but keeps a sum', () => {
    const markdown = '| Agent | A *coding* tool that does 2 * 3 * 4 |';
    const section = { id: 's', kind: 'lesson' as const, title: 'Key terms', markdown };
    expect(
      cardsFromLesson(
        { id: 'week-1-day-1', week: 1, day: 1, sections: [section], quizQuestions: [] },
        undefined,
      )[0]!.back,
    ).toBe('A coding tool that does 2 * 3 * 4');
  });

  it('names a missing word as the answer wrote it', () => {
    expect(checkRecall('a system', 'A system trained to predict').missing).toEqual([
      'trained',
      'predict',
    ]);
  });
});

describe('what the screen says about a card', () => {
  it('names the day a card comes back, by the calendar', () => {
    const text = (due: Date) => nextReviewText(seen('x', due), NOW);
    expect(text(day(-2))).toBe('today');
    expect(text(day(0, 23))).toBe('today');
    expect(text(day(1))).toBe('tomorrow');
    expect(text(day(40))).toBe('in 40 days');
  });

  it('names the first review still to come, however far away', () => {
    expect(nextReviewLine([card()], NOW)).toBeNull();
    expect(
      nextReviewLine([seen('b', day(30), 5), seen('a', day(14), 4), seen('due', day(-1))], NOW),
    ).toBe('The next review is in 14 days.');
  });

  it('filters by how well a card is known, together with the search', () => {
    const cards = [
      card({ id: 'new' }),
      seen('learning', day(1), 2),
      { ...seen('solid', day(9), 3), lapses: 1 },
    ];
    const ids = (...args: [string, Parameters<typeof filterCards>[2]?]) =>
      filterCards(cards, ...args).map(({ id }) => id);
    expect(ids('')).toEqual(['new', 'learning', 'solid']);
    expect(ids('', 'new')).toEqual(['new']);
    expect(ids('', 'learning')).toEqual(['learning']);
    expect(ids('', 'solid')).toEqual(['solid']);
    expect(ids('', 'forgotten')).toEqual(['solid']);
    expect(ids('nothing', 'solid')).toEqual([]);
  });
});
