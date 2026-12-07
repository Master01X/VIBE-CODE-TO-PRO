import { describe, expect, it } from 'vitest';
import { keepsField, labFor } from './spec-pack-labs.js';
import {
  BLOCK_KINDS,
  SCREEN_KINDS,
  WIREFRAME_CASES,
  WIREFRAME_OWN_FIELDS,
  screenTitle,
} from './wireframe-cases.js';

const STATE_WORDS = /^(empty|error|full|confirmation)\b/;
/** Words that mark a visual design decision rather than structure. */
const VISUAL =
  /\d+px|#[0-9A-F]{3,6}\b|exact|texture|gradient|pattern|illustration|serif|Poppins|background/i;

describe('Wireframe Board practice cases', () => {
  it('has two cases per level with unique ids', () => {
    expect(WIREFRAME_CASES.map((c) => c.tier)).toEqual([1, 1, 2, 2, 3, 3]);
    expect(new Set(WIREFRAME_CASES.map((c) => c.id)).size).toBe(WIREFRAME_CASES.length);
  });

  it.each(WIREFRAME_CASES.map((c) => [c.id, c] as const))('%s is well formed', (_, item) => {
    const screenKinds = new Set(SCREEN_KINDS.map((k) => k.id));
    const blockKinds = new Set(BLOCK_KINDS.map((k) => k.id));
    expect(item.stories.length).toBeGreaterThanOrEqual(3);
    expect(item.mvpExcludes.length).toBeGreaterThan(10);

    expect(new Set(item.screens.map((s) => s.id)).size).toBe(item.screens.length);
    expect(new Set(item.screens.map(screenTitle)).size).toBe(item.screens.length);
    for (const screen of item.screens) {
      expect(screenKinds.has(screen.kind), screen.id).toBe(true);
      expect(screen.why.length, screen.id).toBeGreaterThan(10);
    }
    const needed = item.screens.filter((s) => s.kind === 'needed');
    // Every flow needs at least one non-default state (empty, error, full or confirmation),
    // and at least two screens are out of scope.
    expect(
      needed.some((s) => STATE_WORDS.test(s.state)),
      item.id,
    ).toBe(true);
    expect(item.screens.filter((s) => s.kind === 'out').length).toBeGreaterThanOrEqual(2);
    // An out-of-scope screen is never a state of a needed screen.
    for (const out of item.screens.filter((s) => s.kind === 'out'))
      expect(
        needed.some((s) => s.name === out.name),
        out.id,
      ).toBe(false);

    // The sketched screen is a needed one.
    const sketched = item.screens.find((s) => s.id === item.sketch.screenId);
    expect(sketched?.kind).toBe('needed');
    const blocks = item.sketch.blocks;
    expect(new Set(blocks.map((b) => b.id)).size).toBe(blocks.length);
    for (const block of blocks) {
      expect(blockKinds.has(block.kind), block.id).toBe(true);
      expect(block.why.length, block.id).toBeGreaterThan(8);
    }
    for (const kind of blockKinds)
      expect(
        blocks.some((b) => b.kind === kind),
        `${item.id} ${kind}`,
      ).toBe(true);
    // At least half the screen is real, and it has the button that moves the goal on.
    expect(blocks.filter((b) => b.kind === 'belongs').length * 2).toBeGreaterThanOrEqual(
      blocks.length,
    );
    expect(blocks.some((b) => b.kind === 'belongs' && /button/i.test(b.text))).toBe(true);

    expect(new Set(item.twistOptions).size).toBe(item.twistOptions.length);
    expect(item.twistOptions[item.twistAnswer]).toBeDefined();
    expect(item.twistWhy.length).toBeGreaterThan(20);
    // Every option names a screen from this case first; the right one names a needed screen.
    const names = new Set(item.screens.map((s) => s.name));
    for (const option of item.twistOptions)
      expect(
        [...names].some((name) => option.startsWith(`${name}:`)),
        option,
      ).toBe(true);
    const ruling = item.twistOptions[item.twistAnswer]!;
    expect(
      needed.some((s) => ruling.startsWith(`${s.name}:`)),
      ruling,
    ).toBe(true);
  });

  it('styling blocks are visual decisions, out-of-scope blocks match what the MVP leaves out', () => {
    for (const item of WIREFRAME_CASES)
      for (const block of item.sketch.blocks) {
        // Both ways: a block that reads as visual design is styling, and only those are.
        expect(VISUAL.test(block.text), `${item.id} ${block.id}`).toBe(block.kind === 'styling');
        if (block.kind === 'out')
          expect(block.why, block.id).toMatch(/left out|No story|pay at the bar/i);
      }
  });

  it('gets harder: more screens and more blocks at each level', () => {
    for (const item of WIREFRAME_CASES) {
      expect(item.screens, item.id).toHaveLength(item.tier + 4);
      expect(item.sketch.blocks, item.id).toHaveLength(item.tier * 2 + 4);
    }
  });

  it('moves the right answers around so there is no pattern to copy', () => {
    expect(new Set(WIREFRAME_CASES.map((c) => c.twistAnswer)).size).toBeGreaterThanOrEqual(3);
    for (const item of WIREFRAME_CASES) {
      const screens = item.screens.map((s) => s.kind);
      expect(screens.join(), item.id).not.toBe([...screens].sort().join());
      const blocks = item.sketch.blocks.map((b) => b.kind);
      expect(blocks.join(), item.id).not.toBe([...blocks].sort().join());
    }
  });

  it('fades hints: levels 1 and 2 point at real rows, level 3 has none', () => {
    for (const item of WIREFRAME_CASES) {
      if (item.tier === 3) {
        expect(item.hints).toBeUndefined();
        continue;
      }
      const keys = new Set([
        'screens',
        'blocks',
        ...item.screens.map((s) => s.id),
        ...item.sketch.blocks.map((b) => b.id),
      ]);
      expect(Object.keys(item.hints ?? {}).length).toBeGreaterThan(0);
      for (const key of Object.keys(item.hints ?? {})) expect(keys.has(key), key).toBe(true);
    }
  });

  it('gives the Scorer every screen, every block and the twist', () => {
    for (const item of WIREFRAME_CASES) {
      for (const screen of item.screens)
        expect(item.answerKey).toContain(`Screen ${screenTitle(screen)} is`);
      for (const block of item.sketch.blocks)
        expect(item.answerKey).toContain(`Block "${block.text}" is`);
      expect(item.answerKey).toContain(item.twistOptions[item.twistAnswer]!);
    }
  });

  it('keeps the learner’s own board, including every screen’s blocks, apart from practice', () => {
    const lab = { ...labFor('wireframe-board')!, keepFields: WIREFRAME_OWN_FIELDS };
    for (const field of ['screens', 'activeScreen', 'result', 'blocks-Home', 'blocks-Habit list'])
      expect(keepsField(lab, field), field).toBe(true);
    for (const field of ['practiceScreens', 'practiceBlocks', 'labCase'])
      expect(keepsField(lab, field), field).toBe(false);
  });
});
