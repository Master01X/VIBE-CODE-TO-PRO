import { SpecPackContentSchema } from '@learn-to-vibe-code/shared';
import { describe, expect, it } from 'vitest';
import { plainEvidence, plainField, plainJson } from './lab-plain-text.js';
import { describeToolWork, labFor } from './spec-pack-labs.js';

const flags = [
  { id: 'r1', text: 'a one-page site', question: 'Which "stack", {plain}?' },
  { id: 'r3', text: 'a menu', question: 'Which hours?' },
];

describe('plainJson', () => {
  it('writes one line per entry, without quotes, brackets or ids', () => {
    expect(plainJson(JSON.stringify(flags))).toBe(
      '- a one-page site; question: Which "stack", {plain}?\n- a menu; question: Which hours?',
    );
  });

  it('keeps nested groups, numbers and ids when asked', () => {
    expect(plainJson('{"r1":{"id":"x","verdict":"fake","tries":2},"r2":"ok"}', true)).toBe(
      '- r1: id: x; verdict: fake; tries: 2\n- r2: ok',
    );
    expect(plainJson('["a","b"]')).toBe('- a\n- b');
  });
});

describe('plainField', () => {
  it('turns tool data into plain lines and leaves everything the learner typed', () => {
    expect(plainField('searches', '["TODO","port"]')).toBe('- TODO\n- port');
    expect(plainField('hints', '[]')).toBe('none');
    expect(plainField('note', ' [draft] hello ')).toBe('[draft] hello');
    expect(plainField('body', '{"guests":2}')).toBe('{"guests":2}');
    expect(plainField('trace', '{ "guests": 2 }')).toBe('{ "guests": 2 }');
  });
});

describe('plainEvidence', () => {
  const saved = `flags: ${JSON.stringify(flags, null, 1).replace(/\s+/g, ' ')}`;

  it('cleans a quote of saved tool data, also when it is cut off', () => {
    expect(plainEvidence(saved)).toBe(plainJson(JSON.stringify(flags)));
    expect(plainEvidence(saved.slice(0, saved.indexOf('a menu') + 4))).toBe(
      '- a one-page site; question: Which "stack", {plain}?\n- a me',
    );
    expect(plainEvidence('{ "id": "r3", "text": "a menu", "question": "Which hours?" }, {')).toBe(
      '- a menu; question: Which hours?',
    );
    expect(plainEvidence('"id": "r1", "text": "a menu" }, { "id": "r2", "text": "pink" }')).toBe(
      '- a menu\n- pink',
    );
  });

  it('leaves plain quotes and the learner’s own JSON alone', () => {
    for (const quote of [
      '- "a menu" → question: Which hours?',
      'rewrite: Make a site with [three] pages',
      'body: {"guests":2}',
      '{"guests":2}',
      '',
    ])
      expect(plainEvidence(quote)).toBe(quote);
  });
});

describe('what the Scorer reads', () => {
  const read = (toolId: 'assumption-hunter' | 'git-playground', session: Record<string, string>) =>
    describeToolWork(
      labFor(toolId)!,
      SpecPackContentSchema.parse({
        projectName: '',
        toolSessions: { [toolId]: session },
        outputs: {
          pipelineSheet: '',
          prd: '',
          storiesAndFlow: '',
          mvpList: '',
          schemaSql: '',
          architecture: '',
          wireframes: '',
          interview: '',
        },
      }),
      true,
    );

  it('is only the summary where that holds all the work', () => {
    const session = { flags: JSON.stringify(flags), result: 'Flagged in the AI reply: a menu' };
    expect(read('assumption-hunter', session)).toBe('Flagged in the AI reply: a menu');
  });

  it('is every field in plain words in the other labs', () => {
    const work = read('git-playground', {
      commands: '[{"command":"git add .","ok":true}]',
      result: 'Missions: 1 of 3 done.',
    });
    expect(work).toBe(
      'result:\nMissions: 1 of 3 done.\n\ncommands:\n- command: git add .; ok: true',
    );
  });
});
