import { describe, expect, it } from 'vitest';
import { GAUNTLET_CASES, GAUNTLET_OWN_FIELDS, type GauntletLevel } from './gauntlet-cases.js';
import { checkGauntlet, checkLevel, promptField } from './gauntlet-own-checks.js';

/** The lesson's five prompts for one feature (Week 5 Day 6, section 3). */
const LESSON: Record<GauntletLevel, string> = {
  1: 'Add a streak badge to the habits.',
  2: 'In my habit tracker app, add a daily streak badge to each habit showing consecutive days completed.',
  3: 'In my Focus Garden habit tracker (plain HTML/CSS/JS: index.html, styles.css, app.js, state in localStorage key focusGardenState), add a daily streak badge to each habit card showing consecutive days completed. Keep changes small, do not add libraries, and follow the existing .card UI pattern.',
  4: 'In Focus Garden (plain HTML/CSS/JS: index.html, styles.css, app.js; state in localStorage key focusGardenState), add a daily streak badge to each habit .card. Definition: a habit’s streak is the number of consecutive days ending today that the habit was marked complete; if not completed today show Start your streak. Constraints: no libraries, keep existing naming style. Acceptance: badge appears on every habit card, updates after toggling completion, persists after reload.',
  5: 'You are helping with Focus Garden (plain HTML/CSS/JS only; files: index.html, styles.css, app.js; state stored in localStorage as focusGardenState). Add a daily streak badge to each habit .card. Requirements: streak = number of consecutive calendar days ending today; reuse existing CSS classes; no new libraries. Acceptance criteria: correct badge text, updates on toggle, persists after reload. Response format: (a) brief plan, (b) code changes by file, (c) assumptions/edge cases, (d) how I can verify. Do not invent files. I will review and test before accepting.',
};

const session = (prompts: Record<GauntletLevel, string>) =>
  Object.fromEntries(
    Object.entries(prompts).map(([level, text]) => [
      promptField(Number(level) as GauntletLevel),
      text,
    ]),
  );

/** A case prompt in full: "The L3 prompt, plus: …" becomes the L3 prompt followed by the rest. */
const casePrompts = (item: (typeof GAUNTLET_CASES)[number]): Record<GauntletLevel, string> => {
  const byLevel = new Map(item.prompts.map((p) => [p.level, p.text]));
  const full = (level: GauntletLevel): string => {
    const text = byLevel.get(level)!;
    const ref = text.match(/^(?:The|Everything in the) L(\d) prompt, plus:?\s*/);
    return ref ? `${full(Number(ref[1]) as GauntletLevel)} ${text.slice(ref[0].length)}` : text;
  };
  return { 1: full(1), 2: full(2), 3: full(3), 4: full(4), 5: full(5) };
};

const fakeKey = ['sk', 'live', 'a1b2c3d4e5f6g7h8'].join('-');

describe('own Prompt Gauntlet checks', () => {
  it('saves into the tool’s own fields', () => {
    for (const level of [1, 2, 3, 4, 5] as const)
      expect(GAUNTLET_OWN_FIELDS).toContain(promptField(level));
  });

  it('passes the lesson’s five prompts, each at its own level', () => {
    const result = checkGauntlet(session(LESSON));
    for (const check of result.levels) expect(check.reasons, `L${check.level}`).toEqual([]);
    expect(result.good).toBe(5);
    expect(result.unsafe).toBe(false);
  });

  it('agrees with every practice case: each prompt fits its level, and is short of the next', () => {
    for (const item of GAUNTLET_CASES) {
      const prompts = casePrompts(item);
      const result = checkGauntlet(session(prompts));
      for (const check of result.levels)
        expect(check.reasons, `${item.id} L${check.level}`).toEqual([]);
      for (const level of [1, 2, 3, 4] as const) {
        const next = (level + 1) as GauntletLevel;
        expect(
          checkLevel(next, prompts[level], prompts[2]).status,
          `${item.id} L${level} checked as L${next}`,
        ).toBe('needs-work');
      }
    }
  });

  it('names what a level is missing, in the lesson’s order', () => {
    const check = checkLevel(5, LESSON[3], LESSON[2]);
    expect(check.reasons).toEqual([
      'Add the rule and the checks: what it means, and what you would see when it works.',
      'Ask for a reply format, such as a short plan and the changes by file.',
      'Ask it to list its assumptions and edge cases.',
      'Say you will review and test it before you accept it.',
    ]);
    expect(check.signals.find((s) => s.id === 'context')!.present).toBe(true);
  });

  it('flags a level that already has the next level’s parts', () => {
    const check = checkLevel(2, LESSON[3]);
    expect(check.status).toBe('needs-work');
    expect(check.reasons.join(' ')).toMatch(/already has what L3 Scoped adds/);
  });

  it('asks whether a later level is the same feature as L2', () => {
    const other =
      'In Focus Garden (plain JS; app.js), add a dark mode toggle to the settings page. Do not add libraries.';
    expect(checkLevel(3, other, LESSON[2]).reasons).toContain(
      'This shares little with your L2 prompt. Is it the same feature?',
    );
    expect(checkLevel(3, LESSON[3], LESSON[2]).reasons).toEqual([]);
  });

  it('guards secrets but not placeholders, and leaves empty levels empty', () => {
    const unsafe = checkLevel(3, `${LESSON[3]} Use the key ${fakeKey}.`, LESSON[2]);
    expect(unsafe.status).toBe('unsafe');
    expect(unsafe.reasons[0]).toMatch(/placeholder/);
    expect(checkLevel(3, `${LESSON[3]} Use the key <API_KEY>.`, LESSON[2]).status).toBe('good');
    expect(checkGauntlet({}).levels.map((c) => c.status)).toEqual(Array(5).fill('empty'));
    expect(checkGauntlet({}).good).toBe(0);
  });
});
