import { describe, expect, it } from 'vitest';
import {
  HANDOFF_FIELDS,
  HANDOFF_STAGES,
  handoffFlow,
  handoffFromLoop,
  handoffPrompt,
  handoffResult,
  itemLines,
} from './handoff-own-checks.js';
import { stagesReady } from './own-flows.js';

const GOOD = {
  done: '- Add book form and list (7d0b1f5)\n- Click a book to toggle finished (a41c9e2)',
  state:
    'Adding and ticking books works (checked in the browser). The finished count is wrong after a second book. index.html is not committed.',
  decisions: '- One page, index.html only, because it stays readable in one file',
  next: '1. Write three checks for the finished count\n2. Fix the count in index.html\n3. Run the checks again',
  issues: '- Finished count shows 0 after adding a second book (index.html)',
  doNotTouch: '- The add-book form in index.html: it works and is committed',
};

const warns = (session: Record<string, string>) =>
  handoffFlow(session)
    .checks.filter((check) => check.state === 'warn')
    .map((check) => check.id);

describe('Handoff Notes own flow', () => {
  it('has six stages, each editing a saved field, Do not touch keeping its old name', () => {
    expect(HANDOFF_STAGES.map((stage) => stage.id)).toEqual([
      'done',
      'state',
      'decisions',
      'next',
      'issues',
      'protect',
    ]);
    for (const stage of HANDOFF_STAGES) expect(HANDOFF_FIELDS[stage.id]).toBeTruthy();
    expect(HANDOFF_FIELDS.protect).toBe('doNotTouch');
  });

  it('starts with every check to do and nothing flagged', () => {
    const flow = handoffFlow({});
    expect(flow.checks.every((check) => check.state === 'todo')).toBe(true);
    expect(stagesReady(flow)).toBe(0);
  });

  it('passes a complete, specific note on every stage', () => {
    expect(warns(GOOD)).toEqual([]);
    expect(stagesReady(handoffFlow(GOOD))).toBe(6);
  });

  it('flags generic completed work', () => {
    expect(warns({ ...GOOD, done: 'stuff' })).toContain('done-specific');
    expect(warns({ ...GOOD, done: 'various things' })).toContain('done-specific');
  });

  it('asks how the state was checked, and for what works and what does not', () => {
    expect(warns({ ...GOOD, state: 'All good I think.' })).toContain('state-checked');
    expect(warns({ ...GOOD, state: 'Ran npm test, the list works.' })).toContain('state-both');
    expect(warns({ ...GOOD, state: 'Ran npm test: the list works, nothing is broken.' })).toEqual(
      [],
    );
    // Unfinished work is an honest "what does not work yet".
    expect(
      warns({ ...GOOD, state: 'npm test: 12 passing. Search works; tag filter not started.' }),
    ).not.toContain('state-both');
  });

  it('asks for a reason with every decision', () => {
    expect(warns({ ...GOOD, decisions: '- One page only' })).toContain('decisions-why');
    expect(warns({ ...GOOD, decisions: '- One page only, so it stays simple' })).not.toContain(
      'decisions-why',
    );
  });

  it('wants a few concrete steps, starting with a verb, and a check first', () => {
    expect(warns({ ...GOOD, next: 'keep improving the app' })).toContain('next-concrete');
    expect(warns({ ...GOOD, next: 'Test things' })).toContain('next-concrete');
    expect(warns({ ...GOOD, next: 'The count bug' })).toContain('next-concrete');
    expect(warns({ ...GOOD, next: 'git restore src/tags.js\nnpm test' })).not.toContain(
      'next-concrete',
    );
    expect(warns({ ...GOOD, next: 'Add a\nAdd b\nAdd c\nAdd d' })).toContain('next-few');
    expect(warns({ ...GOOD, next: 'Fix the count in index.html' })).toContain('next-check');
  });

  it('wants issues placed, and honest against the current state', () => {
    expect(warns({ ...GOOD, issues: 'some edge cases' })).toContain('issues-where');
    expect(warns({ ...GOOD, issues: 'None known' })).toContain('issues-honest');
    expect(
      warns({ ...GOOD, state: 'Ran npm test: all pass, the list works.', issues: 'None known' }),
    ).toEqual([]);
  });

  it('wants Do not touch to name a file or behaviour', () => {
    expect(warns({ ...GOOD, doNotTouch: 'the important stuff' })).toContain('protect-named');
  });

  it('flags a secret or personal data in any section, built at run time', () => {
    const key = ['sk', 'live', 'a1b2c3d4e5f6g7h8'].join('-');
    expect(warns({ ...GOOD, state: `${GOOD.state} Key ${key}` })).toContain('protect-safe');
    expect(warns({ ...GOOD, issues: 'Login fails for maria@mail.test on the form' })).toContain(
      'protect-safe',
    );
  });

  it('reads lists with bullets or numbers as one item per line', () => {
    expect(itemLines('- a\n* b\n1. c\n2) d\n\n• e')).toEqual(['a', 'b', 'c', 'd', 'e']);
  });
});

describe('Handoff Notes export', () => {
  it('writes PROGRESS.md with every section, then the opening prompt', () => {
    const result = handoffResult(GOOD);
    expect(result.startsWith('# PROGRESS.md')).toBe(true);
    for (const heading of [
      'Completed work',
      'Current state',
      'Decisions',
      'Next steps',
      'Known issues',
      'Do not touch',
    ])
      expect(result).toContain(`## ${heading}\n`);
    expect(result).toContain(GOOD.decisions);
    expect(result).toContain(`Start the next session with:\n${handoffPrompt(GOOD)}`);
  });

  it('opens an old save that has no current state', () => {
    const old = { done: 'Form', next: 'Add tags', decisions: '', issues: '', doNotTouch: '' };
    expect(handoffResult(old)).toContain('## Current state\n—');
    expect(handoffResult(old)).toContain('## Completed work\nForm');
  });

  it('asks the next session to restate first, plan one step and leave files alone', () => {
    const prompt = handoffPrompt(GOOD);
    expect(prompt).toMatch(/^Here is my handoff note/);
    expect(prompt).toContain('restate');
    expect(prompt).toContain('Then plan only this step: Write three checks for the finished count');
    expect(prompt).toContain('Do not touch: The add-book form in index.html');
    expect(handoffPrompt({})).toContain('Then ask me what to do first.');
    expect(handoffPrompt({})).not.toContain('Do not touch');
    // Each part ends as a sentence, without doubling a full stop the learner already wrote.
    const punctuated = handoffPrompt({
      next: '1. Write a test for the tag filter first',
      doNotTouch: '- Leave src/storage.js alone.',
    });
    expect(punctuated).toContain('tag filter first. Do not touch: Leave src/storage.js alone.');
    expect(punctuated).not.toContain('..');
  });
});

describe('Handoff Notes from the Build Loop', () => {
  it('lists finished loops by commit message and takes Next from the Repeat note', () => {
    const loop = {
      loops: JSON.stringify([
        { fields: { 'step-1': 'Sort A to Z', 'step-7': 'Show snacks sorted A to Z' }, done: 8 },
        { fields: { 'step-1': 'Search box' }, done: 3 },
      ]),
      note: 'filter by category next',
    };
    expect(handoffFromLoop(loop)).toEqual({
      done: '- Show snacks sorted A to Z\n- Search box',
      next: '1. Filter by category next',
    });
  });

  it('counts the current loop once its commit is done, otherwise offers its slice as next', () => {
    const committed = { completed: '[6]', 'step-7': 'Add Pause button', 'step-1': 'Pause' };
    expect(handoffFromLoop(committed)).toEqual({ done: '- Add Pause button', next: '' });
    expect(handoffFromLoop({ 'step-1': 'Add a Pause button' })).toEqual({
      done: '',
      next: '1. Add a Pause button',
    });
  });

  it('gives nothing for an empty or damaged loop log', () => {
    expect(handoffFromLoop({})).toEqual({ done: '', next: '' });
    expect(handoffFromLoop({ loops: '{bad', completed: 'nope' })).toEqual({ done: '', next: '' });
  });
});
