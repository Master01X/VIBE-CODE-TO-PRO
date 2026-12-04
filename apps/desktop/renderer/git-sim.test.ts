import { describe, expect, it } from 'vitest';
import {
  answerReset,
  editFile,
  fileStatuses,
  initialGitState,
  PRACTICE_FILE,
  PRACTICE_TEXT,
  promptForGit,
  readGitState,
  runGitCommand,
  shortId,
  type GitState,
} from './git-sim.js';
import { advanceGitMissions, EXPERIMENT_LINE, GIT_MISSIONS } from './git-missions.js';

const run = (state: GitState, line: string) => runGitCommand(state, line);
const text = (result: ReturnType<typeof run>) => result.lines.map((line) => line.text).join('\n');
const runAll = (state: GitState, lines: string[]) =>
  lines.reduce((current, line) => run(current, line).state, state);

const committed = () =>
  runAll(initialGitState(), [
    'git init',
    `git add ${PRACTICE_FILE}`,
    'git commit -m "Add practice notes"',
  ]);

describe('practice git repository', () => {
  it('is not a repository until git init', () => {
    const start = initialGitState();
    expect(text(run(start, 'git status'))).toContain('fatal: not a git repository');
    expect(promptForGit(start)).toBe('you@vibely:~/git-practice$ ');
    const repo = run(start, 'git init');
    expect(text(repo)).toBe('Initialized empty Git repository in /home/you/git-practice/.git/');
    expect(promptForGit(repo.state)).toBe('you@vibely:~/git-practice (main)$ ');
  });

  it('shows untracked, staged and clean states like git status', () => {
    let state = run(initialGitState(), 'git init').state;
    expect(text(run(state, 'git status'))).toMatch(
      /No commits yet[\s\S]*Untracked files:[\s\S]*practice\.txt/,
    );
    state = run(state, 'git add practice.txt').state;
    expect(text(run(state, 'git status'))).toMatch(
      /Changes to be committed:[\s\S]*new file:\s+practice\.txt/,
    );
    expect(fileStatuses(state)).toEqual([{ file: PRACTICE_FILE, status: 'staged' }]);
    const commit = run(state, 'git commit -m "Add practice notes"');
    expect(text(commit)).toMatch(
      /^\[main \(root-commit\) [0-9a-f]{7}\] Add practice notes\n 1 file changed, 2 insertions\(\+\)$/,
    );
    expect(text(run(commit.state, 'git status'))).toContain(
      'nothing to commit, working tree clean',
    );
  });

  it('refuses an empty commit and a commit with nothing staged', () => {
    const state = committed();
    expect(text(run(state, 'git commit -m "again"'))).toContain(
      'nothing to commit, working tree clean',
    );
    const edited = run(state, `echo "more" >> ${PRACTICE_FILE}`).state;
    expect(text(run(edited, 'git commit -m "x"'))).toContain('no changes added to commit');
    const staged = run(edited, `git add ${PRACTICE_FILE}`).state;
    expect(text(run(staged, 'git commit'))).toContain(
      'Aborting commit due to empty commit message.',
    );
  });

  it('shows the unstaged and the staged diff', () => {
    let state = run(committed(), `echo "${EXPERIMENT_LINE}" >> ${PRACTICE_FILE}`).state;
    expect(text(run(state, 'git diff'))).toContain(`+${EXPERIMENT_LINE}`);
    expect(text(run(state, 'git diff --staged'))).toBe('');
    state = run(state, 'git add .').state;
    expect(text(run(state, 'git diff'))).toBe('');
    expect(run(state, 'git diff --staged').lines).toContainEqual({
      kind: 'add',
      text: `+${EXPERIMENT_LINE}`,
    });
  });

  it('branches, commits on the branch, and keeps main unchanged', () => {
    let state = run(committed(), 'git switch -c safe-experiment').state;
    expect(state.head).toBe('safe-experiment');
    state = runAll(state, [
      `echo "${EXPERIMENT_LINE}" >> ${PRACTICE_FILE}`,
      'git add .',
      'git commit -m "Add experiment note"',
    ]);
    expect(text(run(state, 'git branch'))).toBe('  main\n* safe-experiment');
    expect(text(run(state, 'git log --oneline'))).toMatch(
      /^[0-9a-f]{7} \(HEAD -> safe-experiment\) Add experiment note\n[0-9a-f]{7} \(main\) Add practice notes$/,
    );
    const main = run(state, 'git switch main').state;
    expect(main.work[PRACTICE_FILE]).toBe(PRACTICE_TEXT);
  });

  it('will not switch branches over uncommitted changes that would be lost', () => {
    let state = runAll(committed(), [
      'git branch other',
      `echo "x" >> ${PRACTICE_FILE}`,
      'git add .',
      'git commit -m "change"',
    ]);
    state = run(state, `echo "y" >> ${PRACTICE_FILE}`).state;
    const blocked = run(state, 'git switch other');
    expect(blocked.ok).toBe(false);
    expect(text(blocked)).toContain('would be overwritten by checkout');
  });

  it('reverts a commit with a new commit, keeping history', () => {
    let state = runAll(committed(), [
      'git switch -c safe-experiment',
      `echo "${EXPERIMENT_LINE}" >> ${PRACTICE_FILE}`,
      'git add .',
      'git commit -m "Add experiment note"',
    ]);
    const experiment = state.branches['safe-experiment']!;
    const reverted = run(state, `git revert ${shortId(experiment)}`);
    expect(text(reverted)).toContain('Revert "Add experiment note"');
    state = reverted.state;
    expect(state.work[PRACTICE_FILE]).toBe(PRACTICE_TEXT);
    expect(state.commits).toHaveLength(3);
    expect(text(run(state, 'git log --oneline -n 3')).split('\n')).toHaveLength(3);
  });

  it('merges: fast-forward when it can, a merge commit when both sides moved', () => {
    let state = runAll(committed(), [
      'git switch -c feature',
      'echo "a" > a.txt',
      'git add .',
      'git commit -m "Add a"',
      'git switch main',
    ]);
    const ff = run(state, 'git merge feature');
    expect(text(ff)).toContain('Fast-forward');
    expect(ff.state.branches.main).toBe(ff.state.branches.feature);

    state = runAll(committed(), [
      'git switch -c feature',
      'echo "a" > a.txt',
      'git add .',
      'git commit -m "Add a"',
      'git switch main',
      'echo "b" > b.txt',
      'git add .',
      'git commit -m "Add b"',
    ]);
    const merged = run(state, 'git merge feature');
    expect(text(merged)).toContain("Merge made by the 'ort' strategy.");
    expect(Object.keys(merged.state.work).sort()).toEqual(['a.txt', 'b.txt', PRACTICE_FILE]);
    expect(merged.state.commits.at(-1)!.parents).toHaveLength(2);
  });

  it('cancels a merge with a conflict instead of leaving it half-done', () => {
    const state = runAll(committed(), [
      'git switch -c feature',
      `echo "theirs" >> ${PRACTICE_FILE}`,
      'git commit -am "theirs"',
      'git switch main',
      `echo "ours" >> ${PRACTICE_FILE}`,
      'git commit -am "ours"',
    ]);
    const result = run(state, 'git merge feature');
    expect(result.ok).toBe(false);
    expect(text(result)).toContain(`CONFLICT (content): Merge conflict in ${PRACTICE_FILE}`);
    expect(result.state).toBe(state);
  });

  it('asks before git reset --hard, and only then drops work', () => {
    const state = runAll(committed(), [`echo "x" >> ${PRACTICE_FILE}`, 'git commit -am "second"']);
    const asked = run(state, 'git reset --hard HEAD~1');
    expect(asked.pending).toBeDefined();
    expect(answerReset(state, asked.pending!, 'n').state).toBe(state);
    const reset = answerReset(state, asked.pending!, 'yes');
    expect(reset.state.work[PRACTICE_FILE]).toBe(PRACTICE_TEXT);
    expect(text(reset)).toContain('HEAD is now at');
  });

  it('gives git’s real errors for things the practice repo has not got', () => {
    const state = committed();
    expect(text(run(state, 'git push'))).toContain('fatal: No configured push destination.');
    expect(text(run(state, 'git comit -m x'))).toBe(
      "git: 'comit' is not a git command. See 'git --help'.",
    );
    expect(text(run(state, 'git add nope.txt'))).toBe(
      "fatal: pathspec 'nope.txt' did not match any files",
    );
  });

  it('edits a file like an editor, and round-trips through saving', () => {
    const state = editFile(committed(), PRACTICE_FILE, 'changed');
    expect(state.work[PRACTICE_FILE]).toBe('changed\n');
    expect(fileStatuses(state)).toEqual([{ file: PRACTICE_FILE, status: 'modified' }]);
    expect(readGitState(JSON.stringify(state))).toEqual(state);
    expect(readGitState('{broken')).toEqual(initialGitState());
  });
});

describe('git missions', () => {
  const play = (lines: string[]) => {
    let state = initialGitState();
    let done = 0;
    for (const line of lines) {
      const result = run(state, line);
      state = result.state;
      done = advanceGitMissions(done, state, result.events);
    }
    return { done, state };
  };
  const lesson = [
    'git init',
    'git status',
    `git add ${PRACTICE_FILE}`,
    'git commit -m "Add practice notes"',
    'git switch -c safe-experiment',
    `echo "${EXPERIMENT_LINE}" >> ${PRACTICE_FILE}`,
    `git add ${PRACTICE_FILE}`,
    'git commit -m "Add experiment note"',
    'git log --oneline',
    'git revert HEAD',
    'git switch main',
    'git merge safe-experiment',
  ];

  it('completes all nine missions following the lesson', () => {
    expect(play(lesson).done).toBe(GIT_MISSIONS.length);
  });

  it('does not count reset --hard as a safe undo', () => {
    const { done } = play([...lesson.slice(0, 9), 'git reset --hard HEAD~1']);
    expect(done).toBe(7);
  });
});
