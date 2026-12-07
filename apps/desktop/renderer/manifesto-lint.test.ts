import { describe, expect, it } from 'vitest';
import { COURSE_UNITS, type ManifestoDoc } from './manifesto-content.js';
import { coveredTopics, diffRules, diffWords, EMPTY_DOC, lintManifesto } from './manifesto-lint.js';

const rule = (id: string, text: string, check = 'I look at my commit log.') => ({
  id,
  text,
  check,
});

const strong: ManifestoDoc = {
  role: 'I decide what my budgeting app does. The AI types fast; I answer for what ships.',
  delegate: 'Form boilerplate and test scaffolds for the budget screens.',
  keep: 'Which numbers the app shows, and anything touching bank exports.',
  rules: [
    rule('r1', 'Before I accept a change, I read the diff and can explain each line.'),
    rule('r2', 'I paste no key or .env into a chat; if I do, I rotate the key that day.'),
    rule('r3', 'I commit a working state before every AI request.'),
    rule('r4', 'I look up every new package on npm and its repo before installing it.'),
    rule('r5', 'When a chat passes an hour, I start a new chat with a summary.'),
  ],
  wrong: 'I read the error, find the line, and ask about that line only.',
  promise: 'By the end of the course I can explain every line I ship.',
};

describe('manifesto margin notes', () => {
  it('leaves a specific, complete manifesto without notes', () => {
    expect(lintManifesto(strong)).toEqual([]);
    expect(coveredTopics(strong)).toEqual(['secrets', 'review', 'small', 'verify', 'context']);
  });

  it('flags vague, copied, generic, unchecked and repeated rules', () => {
    const notes = lintManifesto({
      ...strong,
      rules: [
        rule('r1', 'I will be careful with what the AI writes.'),
        rule('r2', 'I won’t accept code I can’t explain.'),
        rule('r3', 'I will always double-check the output.'),
        rule('r4', 'I commit a working state before every AI request.', ''),
        rule('r5', 'I commit a working state before every AI request!'),
        rule('r6', 'Commit often'),
      ],
    });
    const on = (id: string) => notes.filter((n) => n.target === `rule:${id}`).map((n) => n.kind);
    expect(on('r1')).toEqual(['vague']);
    expect(on('r2')).toEqual(['copied']);
    expect(on('r3')).toEqual(['generic']);
    expect(on('r4')).toEqual(['missing']);
    expect(on('r5')).toEqual(['shape']);
    expect(on('r6')).toEqual(['shape']);
    expect(notes.find((n) => n.target === 'rule:r1')!.text).toContain(
      '“be careful” can’t be checked',
    );
  });

  it('asks for missing parts, rules and essentials', () => {
    const notes = lintManifesto({
      ...EMPTY_DOC,
      role: 'I am the director of my projects and I decide what gets built by the AI and when it gets built, and what is in scope for the first version of the app I am making.',
      rules: [rule('r1', 'I write tests for the parts of the app that handle money and dates.')],
      promise: 'I will learn. I will ship.',
    });
    expect(
      notes.filter((n) => n.kind === 'missing' && n.target !== 'doc').map((n) => n.target),
    ).toEqual(['delegate', 'keep', 'wrong', 'rules']);
    expect(notes.find((n) => n.target === 'rules')!.text).toBe('1 of at least 5 rules written.');
    expect(notes.find((n) => n.target === 'promise')!.kind).toBe('shape');
    const asks = notes.filter((n) => n.target === 'doc').map((n) => n.text);
    expect(asks.some((t) => t.includes('secrets'))).toBe(true);
    expect(asks.some((t) => t.includes('context'))).toBe(true);
    expect(asks.some((t) => t.includes('checking what the AI claims'))).toBe(false);
  });

  it('flags a section copied from the lesson sample', () => {
    const notes = lintManifesto({
      ...strong,
      wrong: 'Errors are information, not failure. I ask for help.',
    });
    expect(notes).toEqual([
      {
        target: 'wrong',
        kind: 'copied',
        text: 'This is the lesson’s sample, word for word. Say it about your own work.',
      },
    ]);
  });
});

describe('then and now', () => {
  it('diffs words and matches rules by id', () => {
    expect(diffWords('I read the diff', 'I read every diff')).toEqual([
      { kind: 'same', text: 'I read ' },
      { kind: 'removed', text: 'the' },
      { kind: 'added', text: 'every' },
      { kind: 'same', text: ' diff' },
    ]);
    expect(diffWords('use the old words', 'say something new')).toEqual([
      { kind: 'removed', text: 'use the old words' },
      { kind: 'added', text: 'say something new' },
    ]);
    const changes = diffRules(
      [rule('r1', 'A rule'), rule('r2', 'Old rule'), rule('r3', 'Gone')],
      [rule('r1', 'A rule'), rule('r2', 'Sharper rule'), rule('r4', 'New')],
    );
    expect(changes.map((c) => c.kind)).toEqual(['kept', 'changed', 'added', 'removed']);
  });

  it('maps the twelve topics onto the 22-week course', () => {
    expect(COURSE_UNITS.map((u) => u.week)).toEqual([1, 3, 5, 7, 9, 11, 12, 13, 15, 17, 19, 21]);
  });
});
