import { describe, expect, it } from 'vitest';
import { parseDataModel } from './data-model.js';
import {
  IMPACT_VERDICTS,
  MIGRATION_DECISIONS,
  SCHEMA_CASES,
  SEED_VERDICTS,
  type SchemaCase,
} from './schema-cases.js';
import {
  migrationRisks,
  parseSeed,
  schemaFlow,
  seedProblem,
  sqlStatements,
} from './schema-own-checks.js';
import { sensitiveReason } from './sensitive-text.js';

/** The seed rows of a case, parsed as the own flow parses them, with their case row. */
const seedOf = (item: SchemaCase) => {
  const rows = parseSeed(item.seed.map((row) => `${row.table}: ${row.values}`).join('\n'));
  return item.seed.map((row, index) => ({ ...row, parsed: rows[index]!, index, rows }));
};

type Loaded = { readonly id: string; readonly table: string; readonly v: Record<string, string> };

/** Each case’s query, written out here so the answer is recomputed from the seed rows. */
const QUERIES: Record<
  string,
  { readonly table: string; readonly match: (row: Loaded, all: readonly Loaded[]) => boolean }
> = {
  'toolswap-category': {
    table: 'loans',
    match: (row) => row.v.returned_on === '' && row.v.due_on! < '2026-09-20',
  },
  'shelf-talk-ratings': {
    table: 'books',
    match: (row, all) =>
      !all.some((other) => other.table === 'finished' && other.v.book_id === row.v.book_id),
  },
  'crumb-pickup-times': {
    table: 'orders',
    match: (row) => row.v.pickup_on === '2026-11-14' && row.v.status !== 'collected',
  },
  'tutor-time-online': {
    table: 'sessions',
    match: (row) =>
      row.v.room === 'Online' &&
      row.v.starts_at! >= '2026-11-23' &&
      row.v.starts_at! < '2026-11-30',
  },
  'green-patch-weeding': {
    table: 'plots',
    match: (row, all) =>
      !all.some(
        (other) =>
          other.table === 'allocations' &&
          other.v.plot_id === row.v.plot_id &&
          other.v.starts_on! <= '2026-10-01' &&
          (other.v.ends_on === '' || other.v.ends_on! >= '2026-10-01'),
      ),
  },
  'rota-run-roles': {
    table: 'shifts',
    match: (row, all) =>
      row.v.shift_date === '2026-12-19' &&
      !all.some(
        (signup) =>
          signup.table === 'signups' &&
          signup.v.shift_id === row.v.shift_id &&
          all.some(
            (person) =>
              person.table === 'volunteers' &&
              person.v.volunteer_id === signup.v.volunteer_id &&
              person.v.can_drive === 'true',
          ),
      ),
  },
};

describe('Schema and Migration Lab practice cases', () => {
  it('has six cases over three levels with unique ids', () => {
    expect(SCHEMA_CASES.map((c) => c.tier)).toEqual([1, 1, 2, 2, 3, 3]);
    expect(new Set(SCHEMA_CASES.map((c) => c.id)).size).toBe(6);
  });

  it('uses every verdict and every decision somewhere', () => {
    const impact = new Set(SCHEMA_CASES.flatMap((c) => c.impact.map((r) => r.verdict)));
    const seed = new Set(SCHEMA_CASES.flatMap((c) => c.seed.map((r) => r.verdict)));
    const decisions = new Set(SCHEMA_CASES.map((c) => c.decision));
    expect([...impact].sort()).toEqual(IMPACT_VERDICTS.map((v) => v.id).sort());
    expect([...seed].sort()).toEqual(SEED_VERDICTS.map((v) => v.id).sort());
    expect([...decisions].sort()).toEqual(MIGRATION_DECISIONS.map((d) => d.id).sort());
  });

  it('has a query for every case', () => {
    expect(Object.keys(QUERIES).sort()).toEqual(SCHEMA_CASES.map((c) => c.id).sort());
  });

  describe.each(SCHEMA_CASES.map((c) => [c.id, c] as const))('%s', (_, item) => {
    const model = parseDataModel(item.tables.join('\n'));

    it('has unique row ids and in-range answers', () => {
      const ids = [...item.impact.map((r) => r.id), ...item.seed.map((r) => r.id)];
      expect(new Set(ids).size).toBe(ids.length);
      expect(item.queryOptions).toHaveLength(4);
      expect(item.twistOptions).toHaveLength(4);
      expect(item.queryOptions[item.queryAnswer]).toBeTruthy();
      expect(item.twistOptions[item.twistAnswer]).toBeTruthy();
      for (const id of item.queryRows) expect(ids).toContain(id);
    });

    it('has tables that the Data Modeler reads with no errors', () => {
      expect(model.errors).toEqual([]);
      expect(model.entities.length).toBeGreaterThanOrEqual(3);
    });

    it('marks a seed row “Breaks a key” exactly when the own-flow checker refuses it', () => {
      for (const row of seedOf(item)) {
        expect(row.parsed.error, row.id).toBeNull();
        expect(seedProblem(model, row.rows, row.index) !== null, row.id).toBe(
          row.verdict === 'breaks-key',
        );
      }
    });

    it('agrees with migrationRisks on every SQL line of the plan', () => {
      const up = item.migration.up.map((line) => sqlStatements(line)[0]!);
      const risks = migrationRisks(item.migration.up.join('\n'), model);
      expect(risks.filter((r) => r.kind === 'unknown-target')).toEqual([]);
      for (const statement of up)
        expect(
          item.impact.some((row) => sqlStatements(row.text)[0] === statement),
          statement,
        ).toBe(true);
      for (const row of item.impact) {
        const statements = sqlStatements(row.text);
        if (statements.length !== 1 || !up.includes(statements[0]!)) continue;
        const kinds = risks.filter((r) => r.line === statements[0]).map((r) => r.kind);
        if (row.verdict === 'loses-data' || row.verdict === 'breaks-rows')
          expect(kinds, row.id).toContain(row.verdict);
        if (row.verdict === 'safe') expect(kinds, row.id).toEqual([]);
      }
    });

    it('writes up and down migrations the own flow can read', () => {
      for (const sql of [item.migration.up.join('\n'), item.migration.down.join('\n')]) {
        const check = schemaFlow({ sql }).checks.find((c) => c.id === 'migration-understood')!;
        expect(check.state, sql).toBe('ok');
      }
    });

    it('decides to apply only when every line is safe', () => {
      const allSafe = item.impact.every((row) => row.verdict === 'safe');
      expect(item.decision === 'apply').toBe(allSafe);
    });

    it('answers its query from the seed rows that would load', () => {
      const query = QUERIES[item.id]!;
      const loaded: Loaded[] = seedOf(item)
        .filter((row) => row.verdict !== 'breaks-key')
        .map((row) => ({ id: row.id, table: row.table, v: { ...row.parsed.values } }));
      const answer = loaded
        .filter((row) => row.table === query.table && query.match(row, loaded))
        .map((row) => row.id);
      expect(answer).toEqual([...item.queryRows]);
      // The right option names each answer row by its primary key.
      const right = item.queryOptions[item.queryAnswer]!;
      for (const id of item.queryRows) {
        const row = loaded.find((r) => r.id === id)!;
        const key = model.entities
          .find((e) => e.name === row.table)!
          .fields.find((f) => f.primaryKey)!.name;
        expect(right, id).toMatch(new RegExp(`\\b${row.v[key]}\\b`));
      }
    });

    it('keeps real-looking personal data in the “Real personal data” rows only', () => {
      for (const row of item.seed)
        expect(sensitiveReason(row.values) !== null, row.id).toBe(row.verdict === 'real-data');
      const rest = [
        item.title,
        item.project,
        item.need,
        item.twist,
        item.queryQuestion,
        item.queryWhy,
        item.decisionWhy,
        item.twistWhy,
        ...item.tables,
        ...item.migration.up,
        ...item.migration.down,
        ...item.impact.flatMap((r) => [r.text, r.why]),
        ...item.seed.map((r) => r.why),
        ...item.queryOptions,
        ...item.twistOptions,
        ...Object.values(item.hints ?? {}),
      ];
      for (const text of rest) expect(sensitiveReason(text), text).toBeNull();
    });

    it('keeps every answer in its grading key', () => {
      for (const row of item.impact) expect(item.answerKey).toContain(row.text);
      for (const row of item.seed) expect(item.answerKey).toContain(row.values);
      expect(item.answerKey).toContain(item.queryOptions[item.queryAnswer]);
      expect(item.answerKey).toContain(item.twistOptions[item.twistAnswer]);
      expect(item.answerKey).toContain(
        MIGRATION_DECISIONS.find((d) => d.id === item.decision)!.label,
      );
    });

    it('gives hints only for steps and rows that exist', () => {
      const keys = new Set([
        'impact',
        'seed',
        'query',
        'decision',
        'twist',
        ...item.impact.map((r) => r.id),
        ...item.seed.map((r) => r.id),
      ]);
      for (const key of Object.keys(item.hints ?? {})) expect(keys.has(key), key).toBe(true);
    });
  });
});
