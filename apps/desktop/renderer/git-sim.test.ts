import { describe, expect, it } from 'vitest';
import {
  answerReset,
  editFile,
  fileStatuses,
  hasConflictMarkers,
  initialGitState,
  isAncestor,
  PRACTICE_FILE,
  PRACTICE_TEXT,
  promptForGit,
  readGitState,
  runGitCommand,
  seedRemote,
  shortId,
  teammatePush,
  type GitState,
} from './git-sim.js';
import { EXPERIMENT_LINE } from './git-cases.js';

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

  it('stops a merge on a conflict, shows markers, and finishes once resolved', () => {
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
    const merging = result.state;
    expect(merging.work[PRACTICE_FILE]).toBe(
      `${PRACTICE_TEXT}<<<<<<< HEAD\nours\n=======\ntheirs\n>>>>>>> feature\n`,
    );
    expect(text(run(merging, 'git status'))).toContain('both modified:  practice.txt');
    expect(text(run(merging, 'git switch feature'))).toContain('resolve your current index first');
    expect(text(run(merging, 'git commit -m "done"'))).toContain('unmerged files');
    expect(fileStatuses(merging)[0]!.status).toBe('conflict');

    const resolved = runAll(editFile(merging, PRACTICE_FILE, `${PRACTICE_TEXT}ours\ntheirs\n`), [
      `git add ${PRACTICE_FILE}`,
      'git commit',
    ]);
    expect(resolved.merging).toBeUndefined();
    const tip = resolved.commits.at(-1)!;
    expect(tip.parents).toHaveLength(2);
    expect(tip.message).toBe("Merge branch 'feature'");
    expect(hasConflictMarkers(tip.tree[PRACTICE_FILE])).toBe(false);
  });

  it('aborts a conflicted merge back to where it was', () => {
    const state = runAll(committed(), [
      'git switch -c feature',
      `echo "theirs" >> ${PRACTICE_FILE}`,
      'git commit -am "theirs"',
      'git switch main',
      `echo "ours" >> ${PRACTICE_FILE}`,
      'git commit -am "ours"',
    ]);
    const aborted = runAll(state, ['git merge feature', 'git merge --abort']);
    expect(aborted.merging).toBeUndefined();
    expect(aborted.work).toEqual(state.work);
    expect(aborted.branches).toEqual(state.branches);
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

describe('practice git: team work, recovery and hiding files', () => {
  const URL = 'git@github.com:team/shop.git';
  const cloned = () => seedRemote(committed(), URL);

  it('rejects a push when a teammate pushed first, and pull then push fixes it', () => {
    const state = teammatePush(
      runAll(cloned(), [`echo "mine" >> ${PRACTICE_FILE}`, 'git commit -am "Mine"']),
      'main',
      'Add contact page',
      { 'contact.html': '<h1>Contact</h1>\n' },
    );
    const rejected = run(state, 'git push');
    expect(rejected.ok).toBe(false);
    expect(text(rejected)).toContain('! [rejected]        main -> main (fetch first)');
    expect(rejected.events).toEqual([{ type: 'push-rejected', branch: 'main' }]);

    const pulled = run(state, 'git pull');
    expect(text(pulled)).toContain("Merge made by the 'ort' strategy.");
    expect(pulled.state.work['contact.html']).toBe('<h1>Contact</h1>\n');
    const pushed = run(pulled.state, 'git push');
    expect(pushed.ok).toBe(true);
    expect(pushed.state.remote!.branches.main).toBe(pulled.state.branches.main);
    expect(text(run(pushed.state, 'git status'))).toContain(
      "Your branch is up to date with 'origin/main'.",
    );
  });

  it('a force push overwrites the teammate’s commit on the server', () => {
    const state = teammatePush(
      runAll(cloned(), [`echo "mine" >> ${PRACTICE_FILE}`, 'git commit -am "Mine"']),
      'main',
      'Add contact page',
      { 'contact.html': 'x\n' },
    );
    const theirs = state.remote!.branches.main!;
    const forced = run(state, 'git push --force');
    expect(forced.events).toEqual([{ type: 'push', branch: 'main', forced: true }]);
    expect(isAncestor(forced.state, theirs, forced.state.remote!.branches.main)).toBe(false);
    expect(text(run(state, 'git push --force-with-lease'))).toContain('(stale info)');
  });

  it('needs -u the first time a new branch is pushed', () => {
    const state = run(cloned(), 'git switch -c feature').state;
    expect(text(run(state, 'git push'))).toContain('has no upstream branch');
    const pushed = run(state, 'git push -u origin feature');
    expect(text(pushed)).toContain('* [new branch]      feature -> feature');
    expect(pushed.state.tracking!.feature).toBe(state.branches.feature);
  });

  it('finds a commit lost by reset --hard in the reflog and brings it back on a branch', () => {
    const state = runAll(committed(), [
      `echo "checkout" >> ${PRACTICE_FILE}`,
      'git commit -am "Add checkout"',
    ]);
    const lost = state.branches.main!;
    const reset = answerReset(state, run(state, 'git reset --hard HEAD~1').pending!, 'y').state;
    expect(text(run(reset, 'git log --oneline'))).not.toContain('Add checkout');
    const reflog = run(reset, 'git reflog');
    expect(text(reflog)).toContain(`${shortId(lost)} HEAD@{1}: commit: Add checkout`);
    const saved = run(reset, `git branch rescue ${shortId(lost)}`).state;
    expect(saved.branches.rescue).toBe(lost);
    expect(run(reset, 'git branch rescue2 HEAD@{1}').state.branches.rescue2).toBe(lost);
    expect(run(reset, `git switch -c rescue3 ${shortId(lost)}`).state.head).toBe('rescue3');
    expect(text(run(reset, `git switch ${shortId(lost)}`))).toContain('a branch is expected');
  });

  it('stashes work in progress and brings it back', () => {
    const dirty = editFile(committed(), PRACTICE_FILE, 'half done');
    const stashed = run(dirty, 'git stash');
    expect(text(stashed)).toContain('Saved working directory and index state WIP on main');
    expect(stashed.state.work[PRACTICE_FILE]).toBe(PRACTICE_TEXT);
    expect(text(run(stashed.state, 'git stash list'))).toContain('stash@{0}: WIP on main');
    const popped = run(stashed.state, 'git stash pop');
    expect(popped.state.work[PRACTICE_FILE]).toBe('half done\n');
    expect(popped.state.stash).toEqual([]);
    expect(text(run(committed(), 'git stash'))).toBe('No local changes to save');
  });

  it('leaves files in .gitignore out of git add . and asks for -f to add them by name', () => {
    const state = runAll(committed(), ['echo "SECRET=1" > .env', 'echo ".env" > .gitignore']);
    expect(text(run(state, 'git status'))).not.toContain('.env\n');
    const added = run(state, 'git add .').state;
    expect(added.index['.env']).toBeUndefined();
    expect(added.index['.gitignore']).toBe('.env\n');
    expect(text(run(state, 'git add .env'))).toContain('ignored by one of your .gitignore files');
    expect(fileStatuses(state).find((entry) => entry.file === '.env')!.status).toBe('ignored');
    const untracked = run(
      runAll(state, ['git add -f .env', 'git commit -m "oops"']),
      'git rm --cached .env',
    ).state;
    expect(untracked.index['.env']).toBeUndefined();
    expect(untracked.work['.env']).toBe('SECRET=1\n');
  });

  it('undoes a merge with revert -m 1', () => {
    const merged = runAll(committed(), [
      'git switch -c feature',
      'echo "new" > feature.txt',
      'git add feature.txt',
      'git commit -m "Feature"',
      'git switch main',
      `echo "main" >> ${PRACTICE_FILE}`,
      'git commit -am "Main"',
      'git merge feature',
    ]);
    expect(text(run(merged, 'git revert HEAD'))).toContain('is a merge but no -m option was given');
    const reverted = run(merged, 'git revert -m 1 HEAD');
    expect(reverted.ok).toBe(true);
    expect(reverted.state.work['feature.txt']).toBeUndefined();
    expect(reverted.state.work[PRACTICE_FILE]).toContain('main');
  });
});
