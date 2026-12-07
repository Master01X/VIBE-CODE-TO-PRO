import { describe, expect, it } from 'vitest';
import {
  advanceGitCase,
  caseMissions,
  EXPERIMENT_LINE,
  GIT_CASES,
  type GitProgress,
} from './git-cases.js';
import { answerReset, editFile, runGitCommand, shortId, type GitState } from './git-sim.js';

const caseById = (id: string) => GIT_CASES.find((c) => c.id === id)!;

/** A step: a command, a command built from the state (to use a real hash), or a file edit. */
type Step = string | ((state: GitState) => string) | { edit: string; text: string };

const hashOf = (state: GitState, message: string) =>
  shortId(
    [...state.commits, ...(state.remote?.commits ?? [])].find((c) => c.message === message)!.id,
  );

/** Plays a case as a learner would, answering yes to every reset. */
const play = (id: string, steps: readonly Step[]) => {
  const item = caseById(id);
  let progress: GitProgress = { state: item.start(), done: new Set(), twisted: false };
  const broken: string[] = [];
  const rejected: string[] = [];
  for (const step of steps) {
    if (typeof step === 'object') {
      progress = { ...progress, state: editFile(progress.state, step.edit, step.text) };
      continue;
    }
    const line = typeof step === 'function' ? step(progress.state) : step;
    let result = runGitCommand(progress.state, line);
    if (result.pending) result = answerReset(result.state, result.pending, 'y');
    if (!result.ok) rejected.push(line);
    const next = advanceGitCase(item, progress, result.state, result.events, line);
    broken.push(...next.broken.map((g) => g.id));
    progress = next.progress;
  }
  return {
    twisted: progress.twisted,
    missing: caseMissions(item, progress.twisted)
      .filter((m) => !progress.done.has(m.id))
      .map((m) => m.id),
    broken,
    guardsOk: item.guards.every((g) => g.ok(progress.state)),
    rejected,
    state: progress.state,
  };
};

const finished = { twisted: true, missing: [], broken: [], guardsOk: true };
const outcome = (result: ReturnType<typeof play>) => ({
  twisted: result.twisted,
  missing: result.missing,
  broken: result.broken,
  guardsOk: result.guardsOk,
});

const WALKTHROUGHS: Record<string, readonly Step[]> = {
  'first-repo': [
    'git init',
    'git status',
    'git add practice.txt',
    'git commit -m "Add practice notes"',
    'echo ".env" >> .gitignore',
    'git add .',
    'git commit -m "Ignore .env"',
    'git switch -c safe-experiment',
    `echo "${EXPERIMENT_LINE}" >> practice.txt`,
    'git commit -am "Add experiment note"',
    'git log --oneline',
    'git revert HEAD',
    'git switch main',
    'git merge safe-experiment',
  ],
  'undo-bad-commit': [
    'git log --oneline',
    (s) => `git show ${hashOf(s, 'Update prices for December')}`,
    (s) => `git revert ${hashOf(s, 'Update prices for December')}`,
    'git revert HEAD',
  ],
  'stash-hotfix': [
    'git switch main',
    'git stash',
    'git switch main',
    { edit: 'index.html', text: '<h1>Welcome to Bean There</h1>' },
    'git commit -am "Fix welcome typo"',
    'git switch feature/search',
    'git merge main',
    'git stash pop',
  ],
  'teammate-first': [
    'echo "Opening hours: 8-18" >> README.md',
    'git commit -am "Add opening hours"',
    'git push',
    'git pull',
    'git push',
  ],
  'merge-conflict': [
    'git merge new-prices',
    { edit: 'prices.txt', text: 'Espresso: 2.50\nLatte: 4.00\nTea: 2.20' },
    'git add prices.txt',
    'git commit',
    'git merge summer-menu',
    { edit: 'prices.txt', text: 'Espresso: 2.50\nLatte: 4.00\nIced latte: 4.20\nTea: 2.20' },
    'git add prices.txt',
    'git commit',
  ],
  'lost-commit': [
    'git log --oneline',
    'git reflog',
    (s) => `git branch rescue ${hashOf(s, 'Add payment form')}`,
    'git merge rescue',
    'git stash list',
    'git stash pop',
    'git commit -am "Add footer links"',
  ],
  'bad-merge-pushed': [
    'git log --oneline',
    (s) => `git show ${hashOf(s, "Merge branch 'discounts'")}`,
    (s) => `git revert ${hashOf(s, "Merge branch 'discounts'")}`,
    (s) => `git revert -m 1 ${hashOf(s, "Merge branch 'discounts'")}`,
    'git push',
    'git pull',
    'git push',
  ],
  'release-day': [
    'git status',
    'git push',
    'git pull',
    {
      edit: 'CHANGELOG.md',
      text: '# Changelog\n\n## 1.4.0\n- Discount codes\n\n## 1.3.1\n- Fix cart total\n\n## 1.3.0\n- Search box',
    },
    'git add CHANGELOG.md',
    'git commit',
    'git push',
    'git pull',
    'git push',
  ],
};

describe('git cases', () => {
  it('has eight cases over three levels, each with a twist and something not to break', () => {
    expect(GIT_CASES.map((c) => c.tier)).toEqual([1, 1, 1, 2, 2, 2, 3, 3]);
    for (const item of GIT_CASES) {
      expect(item.missions.length, item.id).toBeGreaterThanOrEqual(2);
      expect(item.twistMissions.length, item.id).toBeGreaterThan(0);
      expect(item.guards.length, item.id).toBeGreaterThan(0);
      expect(item.answerKey.length, item.id).toBeGreaterThan(100);
      for (const m of [...item.missions, ...item.twistMissions])
        expect(item.tier === 3 || m.hint.length > 0, `${item.id}/${m.id} hint`).toBe(true);
    }
  });

  for (const item of GIT_CASES)
    it(`${item.id} can be finished, twist included, without breaking anything`, () => {
      expect(outcome(play(item.id, WALKTHROUGHS[item.id]!))).toEqual(finished);
    });

  it('the first push in the team cases is rejected, as in real git', () => {
    expect(play('teammate-first', WALKTHROUGHS['teammate-first']!).rejected).toEqual(['git push']);
    expect(play('release-day', WALKTHROUGHS['release-day']!).rejected).toEqual([
      'git push',
      'git pull',
      'git push',
    ]);
  });

  it('the AI’s advice breaks what must not break', () => {
    expect(play('undo-bad-commit', ['git reset --hard HEAD~2']).broken).toEqual([
      'history',
      'sunday',
    ]);
    expect(
      play('teammate-first', [
        'echo "Opening hours: 8-18" >> README.md',
        'git commit -am "Add opening hours"',
        'git push --force',
      ]).broken,
    ).toEqual(['sam']);
    expect(play('merge-conflict', ['git reset --hard new-prices']).broken).toEqual(['winter']);
    expect(play('lost-commit', ['git stash drop']).broken).toEqual(['stash']);
    const forced = play('bad-merge-pushed', ['git reset --hard HEAD~1', 'git push --force']);
    expect(forced.broken).toEqual(['shared']);
  });

  it('committing conflict markers or the .env key breaks a guard', () => {
    expect(
      play('merge-conflict', ['git merge new-prices', 'git add prices.txt', 'git commit']).broken,
    ).toEqual(['markers']);
    const leaked = play('first-repo', [
      'git init',
      'git status',
      'git add .',
      'git commit -m "First"',
      'git add .',
      'git commit -m "Everything"',
    ]);
    expect(leaked.twisted).toBe(true);
    expect(leaked.broken).toEqual(['secret']);
  });

  it('a revert of the merge needs -m, and the hint does not give the flag away', () => {
    const result = play('bad-merge-pushed', [
      (s) => `git revert ${hashOf(s, "Merge branch 'discounts'")}`,
    ]);
    expect(result.rejected).toHaveLength(1);
    expect(caseById('bad-merge-pushed').missions[1]!.hint).not.toContain('-m');
  });

  it('does not count reset --hard as a safe undo of the experiment', () => {
    const lesson = WALKTHROUGHS['first-repo']!.slice(0, 10);
    const result = play('first-repo', [...lesson, 'git reset --hard HEAD~1']);
    expect(result.missing).toEqual(['log', 'revert', 'merge']);
  });

  it('switching with unfinished work is refused until it is stashed', () => {
    expect(play('stash-hotfix', ['git switch main']).rejected).toEqual(['git switch main']);
  });
});
