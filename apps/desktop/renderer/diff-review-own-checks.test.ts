import { describe, expect, it } from 'vitest';
import { stagesReady, type OwnFlow } from './own-flows.js';
import {
  DIFF_DECISIONS,
  DIFF_REVIEW_FIELDS,
  DIFF_REVIEW_STAGES,
  MAX_REVIEW_LINES,
  diffFiles,
  diffReviewFlow,
  diffReviewResult,
  inScope,
  inspectDiff,
  plannedFiles,
  statusFiles,
} from './diff-review-own-checks.js';

const fakeKey = ['sk', 'live', 'a1b2c3d4e5f6g7h8'].join('-');

const state = (flow: OwnFlow, id: string) => {
  const found = flow.checks.find((check) => check.id === id);
  if (!found) throw new Error(`no check ${id}`);
  return found.state;
};
const hint = (flow: OwnFlow, id: string) => flow.checks.find((check) => check.id === id)!.hint;
const notOk = (flow: OwnFlow) =>
  flow.checks.filter((check) => check.state !== 'ok').map((check) => check.id);

const diff = [
  'diff --git a/src/list.js b/src/list.js',
  'index 3f2a1b0..9c4d2e1 100644',
  '--- a/src/list.js',
  '+++ b/src/list.js',
  '@@ -3,6 +3,7 @@ export function renderList(items) {',
  '   if (items.length === 0) return showEmpty();',
  '-  for (const item of items) addRow(item);',
  '+  for (const item of sortByName(items)) addRow(item);',
  'diff --git a/src/sort.js b/src/sort.js',
  'new file mode 100644',
  '--- /dev/null',
  '+++ b/src/sort.js',
  '@@ -0,0 +1,3 @@',
  '+export function sortByName(snacks) {',
  '+  return [...snacks].sort((a, b) => a.name.localeCompare(b.name));',
  '+}',
].join('\n');

const good = {
  scope: 'src/list.js, src/sort.js',
  status: ' M src/list.js\n?? src/sort.js',
  text: diff,
  notes: 'No concerns: the diff only adds the sort.',
  verdict: 'Approve',
  message: 'Sort the snack list A to Z',
};

describe('Diff Reviewer own flow', () => {
  it('has five stages, and the text stages edit the earlier fields', () => {
    expect(DIFF_REVIEW_STAGES.map((s) => s.id)).toEqual([
      'scope',
      'status',
      'diff',
      'notes',
      'decide',
    ]);
    expect(DIFF_REVIEW_FIELDS).toEqual({
      scope: 'scope',
      status: 'status',
      diff: 'text',
      notes: 'notes',
    });
    expect(DIFF_DECISIONS.map((d) => d.id)).toEqual(['Approve', 'Request changes', 'Reject']);
  });

  it('is all to do when empty', () => {
    const flow = diffReviewFlow({});
    expect(flow.checks.every((check) => check.state === 'todo')).toBe(true);
    expect(stagesReady(flow)).toBe(0);
  });

  it('is all met for a clean, approved review', () => {
    const flow = diffReviewFlow(good);
    expect(notOk(flow)).toEqual([]);
    expect(stagesReady(flow)).toBe(5);
  });

  it('wants file names in the scope', () => {
    const flow = diffReviewFlow({ scope: 'the list and sorting' });
    expect(state(flow, 'scope-files')).toBe('warn');
    expect(hint(flow, 'scope-files')).toContain('is not a file name');
  });

  it('flags status files outside the plan, secrets and leftovers', () => {
    const out = diffReviewFlow({ ...good, status: `${good.status}\n M src/styles.css` });
    expect(state(out, 'status-scope')).toBe('warn');
    expect(hint(out, 'status-scope')).toContain('src/styles.css');
    const secret = diffReviewFlow({ ...good, status: `${good.status}\n?? .env.local` });
    expect(state(secret, 'status-safe')).toBe('warn');
    expect(hint(secret, 'status-safe')).toContain('.env.local');
    const log = diffReviewFlow({ ...good, status: `${good.status}\n?? debug.log` });
    expect(state(log, 'status-safe')).toBe('warn');
    expect(hint(log, 'status-safe')).toContain('debug.log');
    expect(state(diffReviewFlow({ status: 'all good' }), 'status-written')).toBe('warn');
  });

  it('wants a real diff inside the plan, without secrets or debug code', () => {
    expect(state(diffReviewFlow({ text: 'I changed the list' }), 'diff-real')).toBe('warn');
    const outside = diffReviewFlow({ ...good, scope: 'src/list.js' });
    expect(state(outside, 'diff-scope')).toBe('warn');
    expect(hint(outside, 'diff-scope')).toContain('src/sort.js');
    const secret = diffReviewFlow({
      ...good,
      text: `${diff}\n+export const ADMIN_PASSWORD = 'clubnight-2026';`,
    });
    expect(state(secret, 'diff-secret')).toBe('warn');
    const key = diffReviewFlow({ ...good, text: `${diff}\n+const k = '${fakeKey}';` });
    expect(state(key, 'diff-secret')).toBe('warn');
    expect(hint(key, 'diff-secret')).not.toContain(fakeKey);
    const debug = diffReviewFlow({ ...good, text: `${diff}\n+  console.log('sorted', items);` });
    expect(state(debug, 'diff-debug')).toBe('warn');
    // A removed console.log is a good thing, not a leftover.
    expect(
      state(diffReviewFlow({ ...good, text: `${diff}\n-  console.log(items);` }), 'diff-debug'),
    ).toBe('ok');
  });

  it('asks whether a very large diff is one slice', () => {
    const big = `${diff}\n${Array.from({ length: MAX_REVIEW_LINES }, (_, i) => `+line ${i}`).join('\n')}`;
    expect(state(diffReviewFlow({ ...good, text: big }), 'diff-size')).toBe('warn');
  });

  it('wants notes that locate and explain, and that match the checks', () => {
    const vague = diffReviewFlow({ ...good, notes: 'Looks odd.' });
    expect(state(vague, 'notes-located')).toBe('warn');
    expect(state(vague, 'notes-why')).toBe('warn');
    const precise = diffReviewFlow({
      ...good,
      notes: 'list.js line 4: renamed items, which is outside the plan because nobody asked.',
    });
    expect(state(precise, 'notes-located')).toBe('ok');
    expect(state(precise, 'notes-why')).toBe('ok');
    const blind = diffReviewFlow({ ...good, status: `${good.status}\n?? .env` });
    expect(state(blind, 'notes-match')).toBe('warn');
  });

  it('does not let an approval ignore what the checks flag', () => {
    const flow = diffReviewFlow({
      ...good,
      text: `${diff}\n+  debugger;`,
      notes: 'sort.js line 2: fine because it sorts a copy.',
    });
    expect(state(flow, 'decide-consistent')).toBe('warn');
    expect(hint(flow, 'decide-consistent')).toContain('debug');
    const fix = diffReviewFlow({ ...good, verdict: 'Request changes', notes: '' });
    expect(state(fix, 'decide-consistent')).toBe('ok');
    expect(state(fix, 'decide-reason')).toBe('warn');
  });

  it('checks the commit message only when approving', () => {
    expect(state(diffReviewFlow({ ...good, message: 'Updated' }), 'decide-message')).toBe('warn');
    expect(
      state(
        diffReviewFlow({ ...good, message: 'Sorted the snack list A to Z' }),
        'decide-imperative',
      ),
    ).toBe('warn');
    expect(state(diffReviewFlow({ ...good, message: '' }), 'decide-message')).toBe('warn');
    const reject = diffReviewFlow({ ...good, verdict: 'Reject', message: '' });
    expect(state(reject, 'decide-message')).toBe('ok');
    expect(state(reject, 'decide-imperative')).toBe('ok');
  });

  it('warns about keys in notes or the message', () => {
    expect(state(diffReviewFlow({ ...good, notes: `key ${fakeKey}` }), 'decide-safe')).toBe('warn');
  });
});

describe('parsing', () => {
  it('reads short and long git status, renames included', () => {
    expect(
      statusFiles(' M src/a.js\nA  b.js\n?? notes/x.txt\nR  old.js -> new.js\nD  gone.js'),
    ).toEqual(['src/a.js', 'b.js', 'notes/x.txt', 'new.js', 'gone.js']);
    expect(
      statusFiles(
        'On branch main\nChanges not staged for commit:\n\tmodified:   src/a.js\n\tnew file:   b.js',
      ),
    ).toEqual(['src/a.js', 'b.js']);
  });

  it('reads the files of a diff and the planned files', () => {
    expect(diffFiles(diff)).toEqual(['src/list.js', 'src/sort.js']);
    expect(plannedFiles('- src/list.js\n- src/sort.js, docs/')).toEqual([
      'src/list.js',
      'src/sort.js',
      'docs/',
    ]);
    expect(inScope('src/list.js', ['list.js'])).toBe(true);
    expect(inScope('docs/a.md', ['docs/'])).toBe(true);
    expect(inScope('src/mylist.js', ['list.js'])).toBe(false);
  });

  it('counts changed lines without the file headers', () => {
    expect(inspectDiff(diff, []).changed).toBe(5);
    expect(inspectDiff(diff, []).outOfScope).toEqual([]);
  });
});

describe('Diff Reviewer result', () => {
  it('exports the decision, message, files, notes and anything flagged', () => {
    const result = diffReviewResult(good);
    expect(result).toContain('Review decision: Approve and commit (Approve)');
    expect(result).toContain('Commit message: Sort the snack list A to Z');
    expect(result).toContain('Planned files: src/list.js, src/sort.js');
    expect(result).toContain('Files in the diff: src/list.js, src/sort.js (5 changed lines)');
    expect(result).toContain('Review notes:\nNo concerns');
    expect(result).not.toContain('Checks to look at');
    const flagged = diffReviewResult({ ...good, status: `${good.status}\n?? .env` });
    expect(flagged).toContain('Checks to look at:\n- Only planned files changed: .env is not in');
    expect(flagged).toContain('\n- No secret or leftover files: .env looks like a secret file');
  });

  it('reads an earlier save with only scope, diff and decision', () => {
    const result = diffReviewResult({ scope: 'Home.tsx', text: diff, verdict: 'Request changes' });
    expect(result).toContain('Review decision: Fix forward (Request changes)');
    expect(result).not.toContain('Commit message');
    expect(diffReviewResult({})).toBe('Review decision: not made yet');
  });
});
