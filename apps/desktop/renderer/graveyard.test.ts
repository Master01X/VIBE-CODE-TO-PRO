import { describe, expect, it } from 'vitest';
import {
  areaOf,
  currentStage,
  defaultTerms,
  graveyardStages,
  graveyardStatus,
  leftovers,
  parseScan,
  restoreTag,
  retirementPrompt,
  retirementRecord,
  searchCommand,
} from './graveyard.js';
import { emptyToolsData, parseToolsData, type GraveyardFeature } from './tool-storage.js';

const SCAN = [
  'src/app.ts:12:import { oldReminder } from "./old-reminder";',
  'src/app.ts:40:  oldReminder();',
  'db/migrations/003_old_reminder.sql:1:CREATE TABLE old_reminder (id INTEGER);',
  'README.md:8:Old reminder sends an email: daily.',
].join('\n');

const feature = (over: Partial<GraveyardFeature> = {}): GraveyardFeature => ({
  id: 'a',
  name: 'Old reminder',
  decision: 'delete',
  archivePath: '',
  checks: [],
  ...over,
});
const decided = feature({
  scan: SCAN,
  scanDone: true,
  reason: 'Nobody opens the emails.',
  mustKeep: 'The weekly summary.',
  restorePoint: 'before-removing-old-reminder',
});
const removed: GraveyardFeature = {
  ...decided,
  checks: ['references', 'styles-dependencies', 'data-secrets', 'verify'],
  finalScanDone: true,
  finalScan: '',
};

describe('finding a feature', () => {
  it('makes the names a feature usually has in code', () => {
    expect(defaultTerms('Old reminder')).toEqual([
      'old reminder',
      'old-reminder',
      'old_reminder',
      'oldreminder',
    ]);
    expect(defaultTerms('OldReminder')).toEqual(defaultTerms('Old reminder'));
    expect(defaultTerms('Wishlist')).toEqual(['wishlist']);
    expect(defaultTerms('???')).toEqual([]);
  });

  it('writes one safe search command, with the learner’s own names when given', () => {
    expect(searchCommand(feature())).toBe(
      'git grep -n -i -F -e "old reminder" -e "old-reminder" -e "old_reminder" -e "oldreminder"',
    );
    expect(searchCommand(feature({ terms: [' remindMe ', '', 'remindMe'] }))).toBe(
      'git grep -n -i -F -e "remindMe"',
    );
    const hostile = searchCommand(feature({ terms: ['a"; rm -rf `x` $(y) %PATH%', '"$'] }));
    expect(hostile).toBe('git grep -n -i -F -e "a; rm -rf x (y) PATH"');
    expect(searchCommand(feature({ name: '???' }))).toBe('');
    expect(restoreTag(feature({ name: 'Old “Reminder” v2' }))).toBe(
      'before-removing-old-reminder-v2',
    );
  });

  it('sorts files into areas', () => {
    const areas = {
      'src/a.test.ts': 'test',
      'tests/x.py': 'test',
      'db/schema.sql': 'data',
      'styles/main.css': 'style',
      'docs/guide.md': 'docs',
      'package.json': 'config',
      '.env.example': 'config',
      'vite.config.ts': 'config',
      'src\\pages\\Home.ts': 'screen',
      'src/Card.tsx': 'screen',
      'src/latest.ts': 'code',
    };
    expect(Object.fromEntries(Object.keys(areas).map((path) => [path, areaOf(path)]))).toEqual(
      areas,
    );
  });

  it('reads search results by file, riskiest first, and counts what it cannot read', () => {
    const scan = parseScan(`$ git grep -n x\n${SCAN}\n\nC:\\app\\x.ts:3:y`);
    expect(scan.files.map(({ path }) => path)).toEqual([
      'db/migrations/003_old_reminder.sql',
      'C:/app/x.ts',
      'src/app.ts',
      'README.md',
    ]);
    expect(
      scan.files.find(({ path }) => path === 'src/app.ts')?.lines.map(({ line }) => line),
    ).toEqual([12, 40]);
    expect(scan.files.at(-1)?.lines[0]?.text).toBe('Old reminder sends an email: daily.');
    expect(scan).toMatchObject({ mentions: 5, unread: 1 });
  });
});

describe('the stages', () => {
  it('moves from finding to retired, one stage at a time', () => {
    expect(currentStage(feature())).toBe('find');
    expect(graveyardStatus(feature())).toBe('planning');
    expect(currentStage(feature({ scanDone: true }))).toBe('decide');
    expect(currentStage(feature({ scanDone: true, scan: 'nonsense' }))).toBe('find');
    expect(currentStage(decided)).toBe('remove');
    expect(graveyardStatus(decided)).toBe('removing');
    expect(currentStage({ ...removed, finalScanDone: false })).toBe('verify');
    expect(graveyardStatus(removed)).toBe('retired');
  });

  it('asks for a way back, and for an archive place only when archiving', () => {
    const todo = (over: Partial<GraveyardFeature>) =>
      graveyardStages({ ...decided, ...over })[1]!.todo.join(' ');
    expect(todo({})).toBe('');
    expect(todo({ restorePoint: ' ' })).toContain('brings it back');
    expect(todo({ decision: 'archive' })).toContain('archive copy');
    expect(todo({ decision: 'archive', archivePath: '../archive' })).toBe('');
  });

  it('is not retired while a file still mentions it, unless that is on purpose', () => {
    const left = { ...removed, finalScan: 'README.md:8:Old reminder was removed' };
    expect(leftovers(left).map(({ path }) => path)).toEqual(['README.md']);
    expect(graveyardStatus(left)).toBe('removing');
    expect(graveyardStages(left)[3]!.todo[0]).toContain('1 file still mentions it');
    expect(graveyardStatus({ ...left, keptFiles: ['README.md'] })).toBe('retired');
  });

  it('only needs the search and a reason to keep a feature', () => {
    const keep = feature({ decision: 'keep', scanDone: true });
    expect(graveyardStages(keep)).toHaveLength(2);
    expect(graveyardStatus(keep)).toBe('planning');
    expect(graveyardStatus({ ...keep, reason: 'Support uses it.' })).toBe('kept');
  });

  it('loads older plans, and keeps a finished one finished', () => {
    const old = feature({ checks: removed.checks });
    const data = { ...emptyToolsData(), graveyard: [old] };
    expect(parseToolsData(data)?.graveyard).toEqual([old]);
    expect(graveyardStatus(old)).toBe('retired');
    expect(graveyardStatus(feature({ checks: ['references'] }))).toBe('planning');
    expect(parseToolsData({ ...data, graveyard: [removed] })).not.toBeNull();
    expect(parseToolsData({ ...data, graveyard: [{ ...old, keptFiles: [1] }] })).toBeNull();
  });
});

describe('what it writes', () => {
  it('asks the AI to plan first, with the files found and the way back', () => {
    const prompt = retirementPrompt(decided);
    expect(prompt).toContain('- src/app.ts (lines 12, 40)');
    expect(prompt).toContain('Must still work afterwards: The weekly summary.');
    expect(prompt).toContain('Restore point: before-removing-old-reminder');
    expect(prompt).toContain('Wait for my approval.');
    expect(prompt).toContain('Do not drop a database table');
    expect(prompt).toContain('no archive copy');
    expect(retirementPrompt({ ...decided, decision: 'archive', archivePath: '../old' })).toContain(
      'First copy its files to ../old',
    );
    expect(retirementPrompt({ ...decided, decision: 'keep' })).toBe('');
  });

  it('writes a record for the project notes', () => {
    expect(
      retirementRecord({
        ...removed,
        finalScan: 'README.md:3:Old reminder',
        keptFiles: ['README.md', 'gone.md'],
      }),
    ).toBe(
      [
        '## Old reminder',
        '',
        '- Decision: Deleted',
        '- Why: Nobody opens the emails.',
        '- Must still work: The weekly summary.',
        '- Bring it back from: before-removing-old-reminder',
        '- Still mentioned on purpose in: README.md',
        '',
      ].join('\n'),
    );
    expect(retirementRecord({ ...decided, decision: 'keep' })).toBe(
      '## Old reminder\n\n- Decision: Kept\n- Why: Nobody opens the emails.\n',
    );
  });
});
