import { describe, expect, it } from 'vitest';
import {
  FLOW_CASES,
  FLOW_GAPS,
  applyFix,
  canWalk,
  describeFix,
  isDeadEnd,
  reachable,
  type FlowCase,
  type FlowStory,
} from './flow-cases.js';

const allStories = (item: FlowCase): FlowStory[] => [...item.stories, item.twistStory];

/** The facts on the map that make each ruling true. */
const diagnosis = (item: FlowCase, story: FlowStory): void => {
  const path = story.path;
  const known = path.filter((screen) => item.screens.includes(screen));
  const seen = reachable(item);
  switch (story.gap) {
    case 'supported':
      expect(canWalk(item, path), story.id).toBe(true);
      return;
    case 'missing-screen':
    case 'missing-state':
      expect(known.length, story.id).toBeLessThan(path.length);
      break;
    case 'unreachable':
      expect(
        path.some((screen) => item.screens.includes(screen) && !seen.has(screen)),
        story.id,
      ).toBe(true);
      break;
    case 'missing-link':
      expect(known.length, story.id).toBe(path.length);
      expect(
        path.every((screen) => seen.has(screen)),
        story.id,
      ).toBe(true);
      break;
    case 'dead-end':
      expect(path.some((screen) => item.screens.includes(screen) && isDeadEnd(item, screen))).toBe(
        true,
      );
      break;
  }
  expect(canWalk(item, path), `${story.id} must fail on the map as given`).toBe(false);
};

describe('Stories and Flow practice cases', () => {
  it('has two cases per level with unique ids', () => {
    expect(FLOW_CASES.map((c) => c.tier)).toEqual([1, 1, 2, 2, 3, 3]);
    expect(new Set(FLOW_CASES.map((c) => c.id)).size).toBe(FLOW_CASES.length);
  });

  it.each(FLOW_CASES.map((c) => [c.id, c] as const))(
    '%s: every ruling is true on the map',
    (_, item) => {
      expect(item.screens).toContain(item.start);
      for (const end of item.ends) expect(item.screens).toContain(end);
      const stories = allStories(item);
      expect(new Set(stories.map((s) => s.id)).size).toBe(stories.length);
      for (const story of stories) {
        expect(
          FLOW_GAPS.some((g) => g.id === story.gap),
          story.id,
        ).toBe(true);
        expect(story.why.length, story.id).toBeGreaterThan(10);
        diagnosis(item, story);
      }
      // A real walkthrough: some stories work, and at least four different gaps.
      expect(item.stories.some((s) => s.gap === 'supported')).toBe(true);
      expect(
        new Set(item.stories.map((s) => s.gap).filter((g) => g !== 'supported')).size,
      ).toBeGreaterThanOrEqual(4);
    },
  );

  it.each(FLOW_CASES.map((c) => [c.id, c] as const))(
    '%s: the right fix repairs the walk, the others do not',
    (_, item) => {
      for (const story of allStories(item)) {
        if (story.gap === 'supported') {
          expect(story.fixes, story.id).toBeUndefined();
          continue;
        }
        const fixes = story.fixes ?? [];
        expect(fixes.length, story.id).toBe(3);
        expect(story.fix, story.id).toBeDefined();
        expect(story.fixWhy?.length ?? 0, story.id).toBeGreaterThan(10);
        expect(new Set(fixes.map(describeFix)).size, story.id).toBe(3);
        expect(canWalk(applyFix(item, fixes[story.fix!]!), story.path), story.id).toBe(true);
        // Wrong fixes leave the story broken (for a dead end, a loop back can be walkable,
        // so the debrief explains those instead).
        if (story.gap !== 'dead-end')
          fixes.forEach((fix, index) => {
            if (index !== story.fix)
              expect(canWalk(applyFix(item, fix), story.path), `${story.id} option ${index}`).toBe(
                false,
              );
          });
      }
    },
  );

  it('moves the right fix around and teaches that a story may need no change', () => {
    const places = FLOW_CASES.flatMap((c) =>
      allStories(c).flatMap((s) => (s.fix === undefined ? [] : [s.fix])),
    );
    for (const place of [0, 1, 2]) expect(places).toContain(place);
    expect(FLOW_CASES.some((c) => c.twistStory.gap === 'supported')).toBe(true);
    // Marking a screen as an end is sometimes the right fix and sometimes a trap.
    const endFixes = FLOW_CASES.flatMap((c) =>
      allStories(c).flatMap((s) =>
        (s.fixes ?? []).map((fix, index) => ({
          right: index === s.fix,
          endOnly: fix.add.length === 0 && (fix.ends?.length ?? 0) > 0,
        })),
      ),
    ).filter((f) => f.endOnly);
    expect(endFixes.some((f) => f.right)).toBe(true);
    expect(endFixes.some((f) => !f.right)).toBe(true);
  });

  it('fades hints: levels 1 and 2 point at real stories, level 3 has none', () => {
    for (const item of FLOW_CASES) {
      if (item.tier === 3) {
        expect(item.hints).toBeUndefined();
        continue;
      }
      const ids = new Set(item.stories.map((s) => s.id));
      expect(Object.keys(item.hints ?? {}).length).toBeGreaterThan(0);
      for (const id of Object.keys(item.hints ?? {})) expect(ids.has(id), id).toBe(true);
    }
  });

  it('gives the Scorer the map, every ruling and every right fix', () => {
    for (const item of FLOW_CASES) {
      expect(item.answerKey).toContain(`Start: ${item.start}`);
      for (const story of allStories(item)) {
        expect(item.answerKey).toContain(`"${story.text}" is ${story.gap}`);
        if (story.fixes) expect(item.answerKey).toContain(describeFix(story.fixes[story.fix!]!));
      }
    }
  });
});
