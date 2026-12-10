import { describe, expect, it } from 'vitest';
import {
  LOOP_STEPS,
  buildLoopFlow,
  buildLoopResult,
  canFinishLoop,
  finishLoop,
  pastLoops,
  completedSteps,
  loopField,
} from './build-loop-own-checks.js';
import { stageState } from './own-flows.js';

const fakeKey = () => ['sk', 'live', 'a1b2c3d4e5f6g7h8'].join('-');

/** A loop written the way the lesson's Snack Shelf example runs it. */
const GOOD: Record<string, string> = {
  'step-1':
    'Show “No snacks on the shelf yet.” when the list is empty. Out of scope: categories and styling. Check: empty list shows the message; one snack shows the list.',
  'step-2':
    'Plan: change snackList.js only, 2 steps. I removed the variable renames and approved the rest. Verify with an empty list and one snack.',
  'step-3': 'Added the empty-list message in snackList.js.',
  'step-4':
    'Ran npm run dev and opened localhost:5173.\nEmpty list: expected the message, and it showed.\nOne snack: expected the list only, and saw “Apple slices” with no message.',
  'step-5': 'snackList.js only. Matches the plan; nothing else changed.',
  'step-6': 'Accept: both cases pass and the diff matches.',
  'step-7': 'Add empty-state message to the snack list',
  note: 'Next slice: sort snacks by name.',
  completed: '[0,1,2,3,4,5,6,7]',
};

const stateOf = (session: Record<string, string>, stage: string) =>
  stageState(buildLoopFlow(session).checks, stage);
const check = (session: Record<string, string>, id: string) =>
  buildLoopFlow(session).checks.find((item) => item.id === id);

describe('Build Loop Tracker own flow', () => {
  it('has one stage per loop step, in the lesson’s order', () => {
    expect(LOOP_STEPS.map((step) => step.label)).toEqual([
      'Pick a slice',
      'Plan',
      'Build',
      'Run it',
      'Review diff',
      'Fix or accept',
      'Commit',
      'Repeat',
    ]);
    expect(LOOP_STEPS.map((_, index) => loopField(index))).toEqual([
      'step-1',
      'step-2',
      'step-3',
      'step-4',
      'step-5',
      'step-6',
      'step-7',
      'note',
    ]);
  });

  it('marks every stage ready for a full, careful loop', () => {
    for (const step of LOOP_STEPS) expect(stateOf(GOOD, step.id), step.id).toBe('ok');
  });

  it('leaves an empty loop to do, with no warnings', () => {
    const flow = buildLoopFlow({});
    expect(flow.checks.every((item) => item.state === 'todo')).toBe(true);
  });

  it('flags a slice that is too big, has no check, or names nothing out of scope', () => {
    expect(check({ 'step-1': 'Rewrite the whole app.' }, 'slice-small')?.state).toBe('warn');
    expect(check({ 'step-1': 'Make the list better.' }, 'slice-acceptance')?.state).toBe('warn');
    expect(check({ 'step-1': 'Make the list better.' }, 'slice-scope')?.state).toBe('warn');
    expect(check(GOOD, 'slice-small')?.state).toBe('ok');
  });

  it('flags a plan with no decision or verification, and a build that grew', () => {
    expect(check({ 'step-2': 'The AI will do it.' }, 'plan-decision')?.state).toBe('warn');
    expect(check({ 'step-2': 'The AI will do it.' }, 'plan-verify')?.state).toBe('warn');
    expect(check({ 'step-2': 'The AI will do it.' }, 'plan-files')?.state).toBe('warn');
    expect(
      check({ 'step-3': 'Added the message and also renamed the helpers.' }, 'build-only')?.state,
    ).toBe('warn');
  });

  it('asks for expected versus actual and a second case when running it', () => {
    expect(check({ 'step-4': 'It works.' }, 'run-expected')?.state).toBe('warn');
    expect(check({ 'step-4': 'It works.' }, 'run-cases')?.state).toBe('warn');
    expect(check(GOOD, 'run-expected')?.state).toBe('ok');
    expect(check(GOOD, 'run-cases')?.state).toBe('ok');
  });

  it('asks the diff review to name files and say whether it matches', () => {
    expect(check({ 'step-5': 'Looked at it.' }, 'diff-files')?.state).toBe('warn');
    expect(check({ 'step-5': 'Looked at it.' }, 'diff-matches')?.state).toBe('warn');
  });

  it('asks feedback to be precise, but not an acceptance', () => {
    expect(check({ 'step-6': 'Hmm.' }, 'decide-decision')?.state).toBe('warn');
    const vague = { 'step-6': 'Send feedback: it is wrong.' };
    expect(check(vague, 'decide-precise')?.state).toBe('warn');
    const precise = {
      'step-6':
        'Feedback: expected the message in the list area; actual: it shows above the heading.',
    };
    expect(check(precise, 'decide-precise')?.state).toBe('ok');
    expect(check(GOOD, 'decide-precise')).toBeUndefined();
  });

  it('wants a clear checkpoint message', () => {
    for (const message of ['wip', 'Update', 'fix', 'x'.repeat(80)])
      expect(check({ 'step-7': message }, 'commit-message')?.state, message).toBe('warn');
    expect(check(GOOD, 'commit-message')?.state).toBe('ok');
  });

  it('flags keys and personal data on any stage', () => {
    expect(check({ 'step-4': `Expected a 200 with ${fakeKey()}` }, 'run-safe')?.state).toBe('warn');
    expect(check({ note: 'Ask ana@gmail.com next' }, 'repeat-safe')?.state).toBe('warn');
    expect(check({ note: 'Ask user@example.com next' }, 'repeat-safe')?.state).toBe('ok');
  });

  it('warns when a step is ticked before the ones before it', () => {
    const skipped = { ...GOOD, completed: '[0,1,2,6]' };
    expect(check(skipped, 'commit-done')?.state).toBe('warn');
    expect(check(skipped, 'build-done')?.state).toBe('ok');
    expect(check(skipped, 'run-done')?.state).toBe('todo');
  });

  it('reads the ticks defensively', () => {
    expect(completedSteps({ completed: '[3,1,1,99,-1,"x"]' })).toEqual([1, 3]);
    expect(completedSteps({ completed: 'not json' })).toEqual([]);
    expect(completedSteps({})).toEqual([]);
  });

  it('keeps the original export when no loop log is written, and adds the log after it', () => {
    expect(buildLoopResult({ completed: '[0,1]', note: 'First loop' })).toBe(
      [
        '[x] 1 Pick a slice',
        '[x] 2 Plan',
        '[ ] 3 Build',
        '[ ] 4 Run it',
        '[ ] 5 Review diff',
        '[ ] 6 Fix or accept',
        '[ ] 7 Commit',
        '[ ] 8 Repeat',
        '',
        'Notes: First loop',
      ].join('\n'),
    );
    expect(buildLoopResult({})).toContain('Notes: —');
    const result = buildLoopResult(GOOD);
    expect(result).toContain('\n\nLoop log:\nPick a slice: Show “No snacks');
    expect(result).toContain('Commit: Add empty-state message to the snack list');
    expect(result).not.toContain('Repeat: ');
  });

  it('asks the run step to name what was actually run', () => {
    const vague = { 'step-4': 'Expected the message; it showed. Tried an empty list too.' };
    expect(check(vague, 'run-command')?.state).toBe('warn');
    for (const ran of ['$ npm test', 'Ran pnpm dev, then the browser', 'Opened localhost:3000'])
      expect(check({ 'step-4': ran }, 'run-command')?.state, ran).toBe('ok');
  });

  it('holds the commit message to a professional standard', () => {
    expect(check({ 'step-7': 'Added the empty-state message' }, 'commit-imperative')?.state).toBe(
      'warn',
    );
    expect(check({ 'step-7': 'Fixing the snack list layout' }, 'commit-imperative')?.state).toBe(
      'warn',
    );
    expect(check(GOOD, 'commit-imperative')?.state).toBe('ok');
    const unrelated = { ...GOOD, 'step-7': 'Improve the login page colours' };
    expect(check(unrelated, 'commit-matches')?.state).toBe('warn');
    expect(check(GOOD, 'commit-matches')?.state).toBe('ok');
  });

  it('keeps a history: a committed loop is finished, saved and the stages clear', () => {
    expect(canFinishLoop({ ...GOOD, completed: '[0,1,2,3,4,5]' })).toBe(false);
    expect(canFinishLoop({ ...GOOD, 'step-7': ' ' })).toBe(false);
    expect(finishLoop({ ...GOOD, completed: '[0]' })).toBeNull();
    expect(canFinishLoop(GOOD)).toBe(true);

    const patch = finishLoop(GOOD)!;
    for (const field of ['step-1', 'step-4', 'step-7', 'note'])
      expect(patch[field], field).toBe('');
    expect(patch.completed).toBe('[]');
    const next = { ...GOOD, ...patch };
    expect(pastLoops(next)).toEqual([
      {
        fields: Object.fromEntries(Object.entries(GOOD).filter(([key]) => key !== 'completed')),
        done: 8,
      },
    ]);
    expect(patch.result).toBe(buildLoopResult(next));
    expect(patch.result).toContain(
      '\n\nEarlier loops:\n1. Add empty-state message to the snack list (8 of 8 steps)',
    );

    // A second loop adds to the history, oldest first.
    const second = {
      ...next,
      'step-1': 'Sort snacks by name.',
      'step-7': 'Sort snacks by name',
      completed: '[6]',
    };
    const after = { ...second, ...finishLoop(second)! };
    expect(pastLoops(after).map((loop) => loop.fields['step-7'])).toEqual([
      'Add empty-state message to the snack list',
      'Sort snacks by name',
    ]);
    expect(buildLoopResult(after)).toContain('2. Sort snacks by name (1 of 8 steps)');
  });

  it('reads a damaged history safely', () => {
    expect(pastLoops({ loops: 'nope' })).toEqual([]);
    expect(pastLoops({ loops: '{"a":1}' })).toEqual([]);
    expect(
      pastLoops({ loops: '[null, 3, {"fields": {"step-1": "x", "evil": "y"}, "done": 99}]' }),
    ).toEqual([{ fields: { 'step-1': 'x' }, done: 8 }]);
    expect(buildLoopResult({ loops: 'nope' })).not.toContain('Earlier loops');
  });
});
