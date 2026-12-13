import { describe, expect, it } from 'vitest';
import { SpecPackContentSchema, type SpecPackContent } from '@learn-to-vibe-code/shared';
import { buildSpecPackExport, fileSlug, seedSql } from './spec-pack-export.js';

const pack = (
  toolSessions: SpecPackContent['toolSessions'] = {},
  outputs: Partial<SpecPackContent['outputs']> = {},
): SpecPackContent =>
  SpecPackContentSchema.parse({
    projectName: 'Focus Garden',
    toolSessions,
    outputs: {
      pipelineSheet: '',
      prd: '',
      storiesAndFlow: '',
      mvpList: '',
      schemaSql: '',
      architecture: '',
      wireframes: '',
      interview: '',
      ...outputs,
    },
  });

const NOW = new Date('2026-12-14T10:00:00Z');
const paths = (content: SpecPackContent) =>
  buildSpecPackExport(content, NOW).files.map((f) => f.path);
const text = (content: SpecPackContent, path: string) =>
  buildSpecPackExport(content, NOW).files.find((f) => f.path === path)?.text;

describe('buildSpecPackExport', () => {
  it('exports nothing when the learner has made nothing to take out', () => {
    expect(buildSpecPackExport(pack(), NOW)).toEqual({ files: [], secretWarnings: [] });
  });

  it('leaves practice work, scores and tool results out', () => {
    const content = pack({
      'assumption-hunter': { result: 'Four assumptions identified.', selected: '["a"]' },
      'hallucination-spotter': { result: 'Flagged 3 claims.' },
      'terminal-sandbox': { result: 'ls ran', history: '["ls"]' },
      'prompt-gauntlet': { 'prompt-1': 'make app', 'prompt-2': 'vague', result: 'L1 to L5' },
      'manifesto-editor': { reflections: '{"w1":"thoughts"}' },
      'debug-lab': { result: 'Fixed it', attempts: '[{"score":80}]' },
    });
    expect(paths(content)).toEqual([]);
  });

  it('writes the manifesto with its rules and checks, in the editor’s order', () => {
    const doc = {
      role: 'I direct the AI.',
      delegate: 'Boilerplate and first drafts.',
      keep: '',
      rules: [
        { id: 'r1', text: 'Read every diff.', check: 'I can explain each line.' },
        { id: 'r2', text: '', check: '' },
        { id: 'r3', text: 'Never paste secrets.', check: '' },
      ],
      wrong: 'Stop and restate the goal.',
      promise: '',
    };
    const manifesto = text(
      pack({ 'manifesto-editor': { doc: JSON.stringify(doc) } }),
      'MANIFESTO.md',
    );
    expect(manifesto).toBe(
      [
        '# How I’ll work with AI',
        '## My role\n\nI direct the AI.',
        '## What I’ll hand to the AI\n\nBoilerplate and first drafts.',
        '## My rules\n\n1. Read every diff.\n   How I’ll know: I can explain each line.\n2. Never paste secrets.',
        '## When things go wrong\n\nStop and restate the goal.',
      ].join('\n\n') + '\n',
    );
  });

  it('keeps a manifesto written in the earlier single-field editor', () => {
    expect(
      text(pack({ 'manifesto-editor': { manifesto: 'I stay in charge.' } }), 'MANIFESTO.md'),
    ).toBe('# How I’ll work with AI\n\nI stay in charge.\n');
  });

  it('turns saved prompts into one file each, with safe and unique names', () => {
    const saved = JSON.stringify([
      { title: 'Bug report: notes', body: 'Symptom: [what goes wrong]' },
      { title: 'Bug report: notes!', body: 'Second version' },
      { title: 'CON', body: 'Reserved name' },
      { title: '', body: 'No title' },
      { title: 'Empty', body: '   ' },
    ]);
    const content = pack({ 'prompt-library': { saved } });
    expect(paths(content)).toEqual([
      'README.md',
      'prompts/bug-report-notes.md',
      'prompts/bug-report-notes-2.md',
      'prompts/con-prompt.md',
      'prompts/prompt.md',
    ]);
    expect(text(content, 'prompts/bug-report-notes.md')).toBe(
      '# Bug report: notes\n\nSymptom: [what goes wrong]\n',
    );
  });

  it('puts the planning documents in docs/ and the data model in db/schema.sql', () => {
    const content = pack(
      {},
      {
        prd: '# One-page PRD\n\nProblem: habits slip.',
        mvpList: 'Keep: streaks',
        schemaSql: 'CREATE TABLE habits (id INTEGER PRIMARY KEY);',
      },
    );
    expect(paths(content)).toEqual(['README.md', 'docs/PRD.md', 'docs/MVP.md', 'db/schema.sql']);
    expect(text(content, 'docs/PRD.md')).toBe('# One-page PRD\n\nProblem: habits slip.\n');
    expect(text(content, 'docs/MVP.md')).toBe('# Prioritized MVP list\n\nKeep: streaks\n');
    expect(text(content, 'db/schema.sql')).toBe('CREATE TABLE habits (id INTEGER PRIMARY KEY);\n');
  });

  it('writes build plans without simulated runs, and real-world checklists', () => {
    const content = pack({
      'api-builder': {
        method: 'post',
        route: '/habits',
        purpose: 'Creates a habit.',
        successBody: '{ "id": 1 }',
        runs: '[{"method":"POST","path":"/habits","status":201}]',
      },
      'auth-flow-simulator': { provider: 'Hosted auth', accessRuns: '[{"user":"Maya"}]' },
      'payment-sandbox': { product: 'Pro plan', paymentRuns: '[{}]' },
    });
    const api = text(content, 'docs/plans/API.md')!;
    expect(api).toContain('# API plan: POST /habits');
    expect(api).toContain('```json\n{ "id": 1 }\n```');
    expect(api).not.toContain('201');
    const auth = text(content, 'docs/plans/AUTH.md')!;
    expect(auth).toContain('- [ ] User A cannot read User B’s data');
    expect(auth).not.toContain('Maya');
    expect(auth).not.toMatch(/simulation/i);
    const payments = text(content, 'docs/plans/PAYMENTS.md')!;
    expect(payments).toContain('- [ ] Use test mode before any real launch');
    expect(payments).not.toContain('in practice');
  });

  it('exports the migration, its undo, seed rows as SQL and the tests checklist', () => {
    const content = pack({
      'schema-migration-lab': {
        need: 'Track loans.',
        sql: 'ALTER TABLE tools ADD COLUMN lent_to TEXT;',
        downSql: 'ALTER TABLE tools DROP COLUMN lent_to;',
        seed: "tools: tool_id=101, tool_name=O'Brien drill, lent_to=",
      },
      'test-writer': {
        feature: 'Lend a tool',
        tests: JSON.stringify([
          { text: 'Lending marks the tool as out', kind: 'normal', done: true },
          { text: 'Lending an already lent tool fails', kind: 'failure', done: false },
        ]),
      },
    });
    expect(text(content, 'db/migration-up.sql')).toBe(
      'ALTER TABLE tools ADD COLUMN lent_to TEXT;\n',
    );
    expect(text(content, 'db/migration-down.sql')).toBe('ALTER TABLE tools DROP COLUMN lent_to;\n');
    expect(text(content, 'db/seed.sql')).toContain(
      "INSERT INTO tools (tool_id, tool_name, lent_to) VALUES (101, 'O''Brien drill', NULL);",
    );
    expect(text(content, 'docs/plans/DATABASE.md')).toContain('- [ ] Take a backup first');
    const tests = text(content, 'docs/plans/TESTS.md')!;
    expect(tests).toContain('# Tests: Lend a tool');
    expect(tests).toContain('## Failure case\n\n- [ ] Lending an already lent tool fails');
    expect(text(content, 'prompts/tests-first.md')).toContain('1. Lending marks the tool as out');
  });

  it('adds PROGRESS.md and the next-session prompt from Handoff Notes', () => {
    const content = pack({
      'handoff-notes': { done: '- Added lending', next: '1. Add returns', doNotTouch: 'auth.ts' },
    });
    expect(text(content, 'PROGRESS.md')).toContain('## Next steps\n\n1. Add returns');
    expect(text(content, 'prompts/start-next-session.md')).toContain('Do not touch: auth.ts.');
  });

  it('lists every file in the README with what it is for, rules file first', () => {
    const content = pack(
      { 'rules-file-editor': { text: '# AGENTS.md\n\n- Keep changes small.' } },
      { prd: 'Problem: habits slip.' },
    );
    const { files } = buildSpecPackExport(content, NOW);
    expect(files.map((f) => f.path)).toEqual(['README.md', 'AGENTS.md', 'docs/PRD.md']);
    const readme = files[0]!.text;
    expect(readme).toContain('# Focus Garden: Spec Pack');
    expect(readme).toContain('Exported from Vibely on 2026-12-14.');
    expect(readme).toContain('- `AGENTS.md`: Your rules file.');
    expect(readme).toContain('- `docs/PRD.md`: A planning document');
    expect(files[1]!.text).toBe('# AGENTS.md\n\n- Keep changes small.\n');
  });

  it('flags files that look like they hold a secret', () => {
    const key = ['sk', 'ant', 'api03', 'Zq8x2Lm4Np7Rt1Vw5Yb9Cd3Fg6Hj0Kl2Mn5Pq8Rs1Tu4Vx7Wz'].join(
      '-',
    );
    const content = pack({ 'api-builder': { method: 'GET', route: '/a', envVars: `KEY=${key}` } });
    expect(buildSpecPackExport(content, NOW).secretWarnings).toEqual(['docs/plans/API.md']);
  });
});

describe('fileSlug and seedSql', () => {
  it('makes safe file names', () => {
    expect(fileSlug('  Fix: the Login bug!  ')).toBe('fix-the-login-bug');
    expect(fileSlug('Café ✨')).toBe('cafe');
    expect(fileSlug('***')).toBe('prompt');
    expect(fileSlug('aux')).toBe('aux-prompt');
    expect(fileSlug('x'.repeat(100))).toHaveLength(60);
  });

  it('notes seed lines it cannot read instead of guessing', () => {
    expect(seedSql('not a row\nhabits: id=1, done=true')).toBe(
      [
        '-- Sample rows (invented data). Run after the migration.',
        '-- Line 1 skipped: needs a table name, then “:”',
        'INSERT INTO habits (id, done) VALUES (1, TRUE);',
        '',
      ].join('\n'),
    );
    expect(seedSql('')).toBe('');
  });
});
