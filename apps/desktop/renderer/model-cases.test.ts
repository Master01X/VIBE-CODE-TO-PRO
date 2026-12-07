import { describe, expect, it } from 'vitest';
import { parseDataModel } from './PhaseThreeTools.js';
import { MODEL_CASES, MODEL_FLAWS, MODEL_OWN_FIELDS, NOUN_KINDS } from './model-cases.js';

/** The tool's own reading of a draft line: its fields, types and references. */
const fieldsOf = (line: string) => parseDataModel(line).entities[0]?.fields ?? [];

describe('Data Modeler practice cases', () => {
  it('has two cases per level with unique ids', () => {
    expect(MODEL_CASES.map((c) => c.tier)).toEqual([1, 1, 2, 2, 3, 3]);
    expect(new Set(MODEL_CASES.map((c) => c.id)).size).toBe(MODEL_CASES.length);
  });

  it.each(MODEL_CASES.map((c) => [c.id, c] as const))('%s is well formed', (_, item) => {
    const kinds = new Set(NOUN_KINDS.map((k) => k.id));
    const flaws = new Set(MODEL_FLAWS.map((f) => f.id));
    expect(item.stories.length).toBeGreaterThanOrEqual(3);

    expect(new Set(item.nouns.map((n) => n.id)).size).toBe(item.nouns.length);
    for (const noun of item.nouns) {
      expect(kinds.has(noun.kind), noun.id).toBe(true);
      expect(noun.why.length, noun.id).toBeGreaterThan(10);
    }
    expect(item.nouns.filter((n) => n.kind === 'entity').length).toBeGreaterThanOrEqual(3);
    expect(item.nouns.filter((n) => n.kind === 'field').length).toBeGreaterThanOrEqual(2);
    expect(item.nouns.filter((n) => n.kind === 'skip').length).toBeGreaterThanOrEqual(2);

    expect(new Set(item.draft.map((t) => t.id)).size).toBe(item.draft.length);
    for (const table of item.draft) {
      expect(flaws.has(table.flaw), table.id).toBe(true);
      expect(table.why.length, table.id).toBeGreaterThan(20);
    }
    expect(item.draft.some((t) => t.flaw === 'sound')).toBe(true);
    expect(new Set(item.draft.map((t) => t.flaw).filter((f) => f !== 'sound')).size).toBe(
      item.draft.filter((t) => t.flaw !== 'sound').length,
    );

    expect(new Set(item.twistOptions).size).toBe(item.twistOptions.length);
    expect(item.twistOptions[item.twistAnswer]).toBeDefined();
    expect(item.twistWhy.length).toBeGreaterThan(20);
  });

  it.each(MODEL_CASES.map((c) => [c.id, c] as const))(
    '%s: the tool reads the draft, and every flaw is true of its line',
    (_, item) => {
      // The whole draft parses; the only errors are the missing IDs.
      const parsed = parseDataModel(item.draft.map((t) => t.line).join('\n'));
      const noKeyLines = item.draft.flatMap((t, index) => (t.flaw === 'no-key' ? [index + 1] : []));
      expect(parsed.errors).toEqual(
        noKeyLines.map((line) => expect.stringMatching(new RegExp(`^Line ${line}: .*PRIMARY KEY`))),
      );
      const allFields = item.draft.flatMap((t) => fieldsOf(t.line).map((f) => f.name));

      for (const table of item.draft) {
        const fields = fieldsOf(table.line);
        const at = fields.find((f) => f.name === table.field);
        if (table.flaw === 'sound' || table.flaw === 'no-key') {
          expect(table.field, table.id).toBeUndefined();
          expect(fields.filter((f) => f.primaryKey).length, table.id).toBe(
            table.flaw === 'sound' ? 1 : 0,
          );
          continue;
        }
        expect(at, `${table.id} names a real field`).toBeDefined();
        expect(fields.filter((f) => f.primaryKey).length, table.id).toBe(1);
        switch (table.flaw) {
          case 'wrong-type':
            expect(at!.type, table.id).toBe('TEXT');
            expect(at!.name, table.id).toMatch(/_on$|_at$|date|retired|kicks_off/);
            break;
          case 'list-in-field':
            expect(at!.type, table.id).toBe('TEXT');
            expect(at!.name, table.id).toMatch(/s$/);
            break;
          case 'link-wrong-side':
            expect(at!.reference, table.id).not.toBeNull();
            break;
          case 'copied-data':
            // Either a copy of another table's field, or a figure worked out from other rows.
            expect(
              allFields.some((name) => name !== at!.name && at!.name.endsWith(`_${name}`)) ||
                /this_year|points|total|count/.test(at!.name),
              table.id,
            ).toBe(true);
            break;
          case 'not-needed':
            expect(at!.primaryKey || at!.reference !== null, table.id).toBe(false);
            break;
        }
      }
    },
  );

  it('moves the right answers around so there is no pattern to copy', () => {
    expect(new Set(MODEL_CASES.map((c) => c.twistAnswer)).size).toBeGreaterThanOrEqual(3);
    for (const item of MODEL_CASES) {
      const kinds = item.nouns.map((n) => n.kind);
      expect(kinds.join(), item.id).not.toBe([...kinds].sort().join());
      expect(kinds.join(), item.id).not.toBe([...kinds].sort().reverse().join());
      expect(item.draft[0]!.flaw === 'sound' && item.draft[1]!.flaw === 'sound').toBe(false);
    }
  });

  it('gets harder: level 3 drafts are longer, with more to sort', () => {
    for (const item of MODEL_CASES) {
      if (item.tier === 1) expect(item.draft.length).toBe(4);
      if (item.tier === 3) {
        expect(item.draft.length).toBe(6);
        expect(item.nouns.length).toBe(10);
      }
    }
  });

  it('fades hints: levels 1 and 2 point at real lines, level 3 has none', () => {
    for (const item of MODEL_CASES) {
      if (item.tier === 3) {
        expect(item.hints).toBeUndefined();
        continue;
      }
      const ids = new Set([...item.draft.map((t) => t.id), 'nouns']);
      expect(Object.keys(item.hints ?? {}).length).toBeGreaterThan(0);
      for (const id of Object.keys(item.hints ?? {})) expect(ids.has(id), id).toBe(true);
    }
  });

  it('gives the Scorer the stories, every ruling and the twist', () => {
    for (const item of MODEL_CASES) {
      for (const story of item.stories) expect(item.answerKey).toContain(story);
      for (const noun of item.nouns) expect(item.answerKey).toContain(`"${noun.text}" is`);
      for (const table of item.draft)
        expect(item.answerKey).toContain(`"${table.line}" is ${table.flaw}`);
      expect(item.answerKey).toContain(item.twistOptions[item.twistAnswer]!);
    }
  });

  it('keeps the learner’s own model apart from practice', () => {
    expect(MODEL_OWN_FIELDS).toEqual(['entities', 'result']);
  });
});
