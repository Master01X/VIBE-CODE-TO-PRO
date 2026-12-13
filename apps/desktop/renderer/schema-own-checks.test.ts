import { describe, expect, it } from 'vitest';
import { parseDataModel } from './data-model.js';
import { stagesReady } from './own-flows.js';
import {
  REVIEW_ITEMS,
  SCHEMA_FIELDS,
  SCHEMA_STAGES,
  migrationRisks,
  parseSeed,
  reviewTicks,
  schemaFlow,
  schemaResult,
  seedProblem,
  sqlStatements,
  toggleReview,
} from './schema-own-checks.js';

const TABLES = [
  'members: member_id INTEGER PRIMARY KEY, display_name TEXT NOT NULL, joined_on DATE',
  'tools: tool_id INTEGER PRIMARY KEY, owner_member_id INTEGER NOT NULL REFERENCES members(member_id), tool_name TEXT NOT NULL, condition TEXT, status TEXT NOT NULL',
  'loans: loan_id INTEGER PRIMARY KEY, tool_id INTEGER NOT NULL REFERENCES tools(tool_id), borrower_member_id INTEGER NOT NULL REFERENCES members(member_id), borrowed_on DATE NOT NULL, due_on DATE NOT NULL, returned_on DATE',
].join('\n');

/** The lesson’s worked example: ToolSwap adds tools.category. */
const GOOD = {
  need: 'Members can browse tools by category, such as Power Tools or Ladders.\nStaff can see which loans are overdue.',
  tables: TABLES,
  queryQuestion: 'Which loans are overdue on 2026-09-20?',
  queryFields: 'loans.returned_on, loans.due_on, tools.tool_name, members.display_name',
  queryExpected: 'Loan 5001 (the step ladder) only: not returned, and due before the 20th.',
  sql: [
    "ALTER TABLE tools ADD COLUMN category TEXT NOT NULL DEFAULT 'Uncategorized';",
    "UPDATE tools SET category = 'Power Tools' WHERE tool_id = 101;",
    "UPDATE tools SET category = 'Ladders' WHERE tool_id = 102;",
    'CREATE INDEX idx_tools_category ON tools(category);',
  ].join('\n'),
  downSql: 'DROP INDEX idx_tools_category;\nALTER TABLE tools DROP COLUMN category;',
  migrationWhy: 'Members asked to browse tools by category; the tool list filters on it.',
  impact:
    'Existing tool rows get “Uncategorized” until someone sets a category. Nothing is removed. Back up toolswap.db first and try it on a copy with the seed rows.',
  seed: [
    'members: member_id=1, display_name=Alex Example, joined_on=2026-09-01',
    'members: member_id=2, display_name=Sam Sample, joined_on=2026-09-03',
    'tools: tool_id=101, owner_member_id=1, tool_name=Cordless drill, condition=good, status=available, category=Power Tools',
    'tools: tool_id=102, owner_member_id=2, tool_name=Step ladder, condition=fair, status=loaned, category=Ladders',
    'loans: loan_id=5001, tool_id=102, borrower_member_id=1, borrowed_on=2026-09-10, due_on=2026-09-17, returned_on=',
    'loans: loan_id=5002, tool_id=101, borrower_member_id=2, borrowed_on=2026-09-01, due_on=2026-09-08, returned_on=2026-09-07',
  ].join('\n'),
  checks: JSON.stringify(REVIEW_ITEMS.map((item) => item.id)),
  privacy:
    'Never store home addresses, phone numbers or payment details in practice.\nUse invented names such as Alex Example, and placeholders such as <MEMBER_EMAIL>.',
};

const warns = (session: Record<string, string>) =>
  schemaFlow(session)
    .checks.filter((check) => check.state === 'warn')
    .map((check) => check.id);

const OLD = {
  sql: 'ALTER TABLE habits ADD COLUMN reminder_at time;',
  checks: '["up","backup"]',
  result: 'Local migration plan · not executed',
};

describe('Schema and Migration Lab own flow', () => {
  it('has eight stages; every stage but the final check edits a saved field', () => {
    expect(SCHEMA_STAGES.map((stage) => stage.id)).toEqual([
      'need',
      'tables',
      'query',
      'migration',
      'seed',
      'review',
      'privacy',
      'confirm',
    ]);
    for (const stage of SCHEMA_STAGES.slice(0, -1)) expect(SCHEMA_FIELDS[stage.id]).toBeTruthy();
    expect(SCHEMA_FIELDS.migration).toBe('sql');
    expect(SCHEMA_FIELDS.review).toBe('checks');
  });

  it('starts with every check to do', () => {
    const flow = schemaFlow({});
    expect(flow.checks.every((check) => check.state === 'todo')).toBe(true);
    expect(stagesReady(flow)).toBe(0);
  });

  it('readies every stage for the lesson’s careful plan', () => {
    expect(warns(GOOD)).toEqual([]);
    expect(stagesReady(schemaFlow(GOOD))).toBe(8);
  });

  it('opens an old save (sql and checks only) without warnings', () => {
    expect(warns(OLD)).toEqual([]);
  });

  it('wants a need that says who must see or do what', () => {
    expect(warns({ ...GOOD, need: 'A category column on tools.' })).toContain('need-user');
  });

  it('wants three linked tables that read cleanly', () => {
    const broken = 'members: member_id INTEGER PRIMARY KEY\ntools: tool_id NUMBER PRIMARY KEY';
    expect(warns({ ...GOOD, tables: broken })).toContain('tables-parse');
    const hint = schemaFlow({ tables: broken }).checks.find((c) => c.id === 'tables-parse')!.hint;
    expect(hint).toContain('NUMBER');
    expect(warns({ ...GOOD, tables: TABLES.split('\n').slice(0, 2).join('\n') })).toContain(
      'tables-three',
    );
    const unlinked = [
      'members: member_id INTEGER PRIMARY KEY',
      'tools: tool_id INTEGER PRIMARY KEY',
      'loans: loan_id INTEGER PRIMARY KEY',
    ].join('\n');
    expect(warns({ ...GOOD, tables: unlinked })).toContain('tables-link');
  });

  it('wants a question and real table.column pairs, including new columns', () => {
    expect(warns({ ...GOOD, queryQuestion: 'overdue stuff' })).toContain('query-written');
    expect(warns({ ...GOOD, queryFields: 'loans.returned_at' })).toContain('query-fields');
    expect(warns({ ...GOOD, queryFields: 'the loans table' })).toContain('query-fields');
    // tools.category only exists after the migration, and that is fine.
    expect(warns({ ...GOOD, queryFields: 'tools.category, tools.tool_name' })).not.toContain(
      'query-fields',
    );
  });

  it('wants statements it can read, aimed at real tables and columns', () => {
    expect(warns({ ...GOOD, sql: 'Just change the schema to add categories.' })).toContain(
      'migration-understood',
    );
    expect(warns({ ...GOOD, sql: 'ALTER TABLE gadgets ADD COLUMN category TEXT;' })).toContain(
      'migration-targets',
    );
    expect(warns({ ...GOOD, sql: 'ALTER TABLE tools DROP COLUMN colour;' })).toContain(
      'migration-targets',
    );
  });

  it('wants a default on a new required column', () => {
    expect(warns({ ...GOOD, sql: 'ALTER TABLE tools ADD COLUMN category TEXT NOT NULL;' })).toEqual(
      ['migration-not-null'],
    );
  });

  it('wants a backup and a down step before anything destructive', () => {
    const sql = `${GOOD.sql}\nALTER TABLE members DROP COLUMN joined_on;`;
    const noBackup = 'Existing tool rows get “Uncategorized” until someone sets one.';
    expect(warns({ ...GOOD, sql, impact: noBackup })).toEqual(
      expect.arrayContaining(['migration-destructive', 'migration-backup']),
    );
    expect(warns({ ...GOOD, sql })).not.toContain('migration-destructive');
    const overwrite = "UPDATE tools SET status = 'available';";
    expect(warns({ ...GOOD, sql: overwrite, impact: noBackup })).toContain('migration-destructive');
  });

  it('wants a down step that undoes every addition', () => {
    expect(warns({ ...GOOD, downSql: 'DROP INDEX idx_tools_category;' })).toContain(
      'migration-reverses',
    );
    expect(warns({ ...GOOD, downSql: 'ALTER TABLE tools DROP COLUMN category;' })).toContain(
      'migration-reverses',
    );
  });

  it('wants a reason, the effect on existing rows, and a backup', () => {
    expect(warns({ ...GOOD, migrationWhy: 'Needed.' })).toContain('migration-why');
    expect(warns({ ...GOOD, impact: 'Looks fine to me.' })).toEqual(
      expect.arrayContaining(['migration-impact', 'migration-backup']),
    );
  });

  it('wants seed rows that read, fit the tables, keep their keys and links', () => {
    expect(warns({ ...GOOD, seed: `${GOOD.seed}\njust some rows` })).toContain('seed-parse');
    expect(warns({ ...GOOD, seed: `${GOOD.seed}\ngadgets: gadget_id=1` })).toContain('seed-tables');
    expect(
      warns({ ...GOOD, seed: `${GOOD.seed}\ntools: tool_id=103, owner_member_id=1, colour=red` }),
    ).toContain('seed-tables');
    const duplicate = `${GOOD.seed}\nloans: loan_id=5001, tool_id=101, borrower_member_id=2, borrowed_on=2026-09-12, due_on=2026-09-19`;
    expect(warns({ ...GOOD, seed: duplicate })).toContain('seed-unique');
    const dangling = `${GOOD.seed}\nloans: loan_id=5003, tool_id=999, borrower_member_id=2, borrowed_on=2026-09-12, due_on=2026-09-19`;
    expect(warns({ ...GOOD, seed: dangling })).toContain('seed-links');
  });

  it('wants invented rows, two per table, covering the query', () => {
    const real = `${GOOD.seed}\nmembers: member_id=3, display_name=Dana Whitfield, 07700 900461`;
    expect(warns({ ...GOOD, seed: real })).toEqual(
      expect.arrayContaining(['seed-fake', 'confirm-safe']),
    );
    const oneLoan = GOOD.seed.split('\n').slice(0, 5).join('\n');
    expect(warns({ ...GOOD, seed: oneLoan })).toContain('seed-two');
    const noLoans = GOOD.seed.split('\n').slice(0, 4).join('\n');
    expect(warns({ ...GOOD, seed: noLoans })).toContain('seed-covers');
  });

  it('checks every tick against the plan, and wants all six', () => {
    expect(warns({ ...GOOD, downSql: '', checks: JSON.stringify(['up', 'down']) })).toEqual(
      expect.arrayContaining(['review-true', 'review-all']),
    );
    const hint = schemaFlow({ ...GOOD, downSql: '', checks: '["down"]' }).checks.find(
      (c) => c.id === 'review-true',
    )!.hint;
    expect(hint).toContain('Down migration written');
    expect(warns({ ...GOOD, checks: '["up","down","seed","backup"]' })).toEqual(['review-all']);
  });

  it('wants the data to leave out and how to redact it', () => {
    expect(warns({ ...GOOD, privacy: 'Be careful.' })).toEqual(
      expect.arrayContaining(['privacy-what', 'privacy-how']),
    );
  });

  it('flags a key anywhere, built at run time', () => {
    const key = ['sk', 'live', 'a1b2c3d4e5f6g7h8'].join('-');
    expect(warns({ ...GOOD, impact: `${GOOD.impact} The database key is ${key}.` })).toContain(
      'confirm-safe',
    );
  });
});

describe('Schema and Migration Lab helpers', () => {
  const model = parseDataModel(TABLES);

  it('reads the review ticks, and damaged data as none', () => {
    expect(reviewTicks({ checks: '{bad' })).toEqual([]);
    expect(reviewTicks({ checks: '{"up":true}' })).toEqual([]);
    expect(reviewTicks({ checks: '[1,"up"]' })).toEqual(['up']);
    const on = toggleReview({ checks: '["up"]' }, 'sample', true);
    expect(reviewTicks({ checks: on })).toEqual(['up', 'sample']);
    expect(reviewTicks({ checks: toggleReview({ checks: on }, 'up', false) })).toEqual(['sample']);
  });

  it('splits SQL into statements without comments', () => {
    expect(
      sqlStatements('-- add it\nALTER TABLE t\n  ADD COLUMN c TEXT;\n\nDROP INDEX i;'),
    ).toEqual(['ALTER TABLE t ADD COLUMN c TEXT', 'DROP INDEX i']);
  });

  it('parses seed rows with commas in values, quotes and empty values', () => {
    const rows = parseSeed(
      "- loans: loan_id=1, returned_on=\nmembers: member_id=2, display_name='Sam, the tester'\nnot a row",
    );
    expect(rows.map((row) => row.table)).toEqual(['loans', 'members', '']);
    expect(rows[0]!.values).toEqual({ loan_id: '1', returned_on: '' });
    expect(rows[1]!.values.display_name).toBe('Sam, the tester');
    expect(rows[2]!.error).toBeTruthy();
  });

  it('finds duplicate keys, missing link targets, unknown tables and columns', () => {
    const rows = parseSeed(
      [
        'members: member_id=1, display_name=Alex Example',
        'members: member_id=1, display_name=Sam Sample',
        'tools: tool_id=101, owner_member_id=7, tool_name=Drill, status=available',
        'gadgets: gadget_id=1',
        'tools: tool_id=102, colour=red',
        'tools: tool_id=103, owner_member_id=1, tool_name=Saw, status=available',
      ].join('\n'),
    );
    expect(seedProblem(model, rows, 0)).toBeNull();
    expect(seedProblem(model, rows, 1)).toContain('already has member_id=1');
    expect(seedProblem(model, rows, 2)).toContain('owner_member_id=7');
    expect(seedProblem(model, rows, 3)).toContain('gadgets');
    expect(seedProblem(model, rows, 4)).toContain('colour');
    expect(seedProblem(model, rows, 5)).toBeNull();
  });

  it('names what a migration puts at risk, statement by statement', () => {
    const risks = migrationRisks(
      [
        'ALTER TABLE tools ADD COLUMN category TEXT NOT NULL;',
        'CREATE INDEX idx_c ON tools(category);',
        "UPDATE tools SET status = 'available';",
        "UPDATE tools SET status = 'available' WHERE tool_id = 101;",
        'DELETE FROM loans WHERE returned_on IS NOT NULL;',
        'ALTER TABLE members DROP COLUMN joined_on;',
        'DROP TABLE gadgets;',
        'ALTER TABLE members RENAME COLUMN display_name TO name;',
      ].join('\n'),
      model,
    );
    expect(risks.map((r) => [r.kind, r.line.split(' ').slice(0, 2).join(' ')])).toEqual([
      ['breaks-rows', 'ALTER TABLE'],
      ['loses-data', 'UPDATE tools'],
      ['loses-data', 'DELETE FROM'],
      ['loses-data', 'ALTER TABLE'],
      ['unknown-target', 'DROP TABLE'],
    ]);
  });

  it('flags a table rebuilt with a column left out or narrowed, not a new table', () => {
    const rebuilt = migrationRisks(
      'DROP TABLE members;\nCREATE TABLE members (member_id INTEGER PRIMARY KEY, display_name TEXT NOT NULL);',
      model,
    );
    expect(rebuilt.map((r) => r.kind)).toEqual(['loses-data', 'loses-data']);
    const narrowed = migrationRisks(
      'CREATE TABLE members (member_id INTEGER PRIMARY KEY, display_name TEXT, joined_on INTEGER);',
      model,
    );
    expect(narrowed.map((r) => r.kind)).toEqual(['loses-data']);
    expect(
      migrationRisks(
        'CREATE TABLE ratings (rating_id INTEGER PRIMARY KEY, loan_id INTEGER NOT NULL REFERENCES loans(loan_id));\nCREATE INDEX idx_r ON ratings(loan_id);',
        model,
      ),
    ).toEqual([]);
  });
});

describe('Schema and Migration Lab export', () => {
  it('exports an old save exactly as the earlier tool did', () => {
    expect(schemaResult(OLD)).toBe(
      [
        'Local migration plan · not executed',
        'ALTER TABLE habits ADD COLUMN reminder_at time;',
        '[x] Up migration written',
        '[ ] Down migration written',
        '[ ] Seed data updated',
        '[x] Backup taken first',
      ].join('\n'),
    );
    expect(schemaResult({})).toBe(
      [
        'Local migration plan · not executed',
        'No migration draft yet.',
        '[ ] Up migration written',
        '[ ] Down migration written',
        '[ ] Seed data updated',
        '[ ] Backup taken first',
      ].join('\n'),
    );
    expect(schemaResult({ sql: 'x', checks: '{bad' })).toContain('[ ] Up migration written');
  });

  it('exports the plan by section once a new field is written', () => {
    const result = schemaResult(GOOD);
    expect(result).toMatch(/^Migration plan · not executed · Members can browse tools/);
    for (const heading of [
      'Product need',
      'Tables',
      'Query intent',
      'Up migration',
      'Down migration',
      'Why',
      'Existing data',
      'Seed data',
      'Safety checks',
      'Privacy',
    ])
      expect(result).toContain(`\n\n${heading}\n`);
    expect(result).toContain('Question: Which loans are overdue on 2026-09-20?');
    expect(result).toContain('[x] Tried on invented sample data only');
    expect(schemaResult({ need: 'Members can rate books.' })).toContain(
      '[ ] Every line inspected before anything runs',
    );
  });
});
