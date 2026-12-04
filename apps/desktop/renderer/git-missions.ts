import { isAncestor, PRACTICE_FILE, type Commit, type GitEvent, type GitState } from './git-sim.js';

export const EXPERIMENT_LINE = 'Experiment: try a small change.';

export interface GitMission {
  readonly title: string;
  readonly goal: string;
  readonly hint: string;
  readonly done: (state: GitState, events: readonly GitEvent[]) => boolean;
}

const tip = (state: GitState): string | undefined => state.branches[state.head];
const onBranch = (state: GitState): Commit[] => {
  const id = tip(state);
  return state.commits.filter((commit) => id && isAncestor(state, commit.id, id));
};
const firstCommit = (state: GitState) =>
  state.commits.find((commit) => commit.parents.length === 0);
const experimentCommit = (state: GitState) =>
  state.commits.find(
    (commit) =>
      commit.branch !== 'main' &&
      !commit.reverts &&
      commit.tree[PRACTICE_FILE] !== undefined &&
      commit.tree[PRACTICE_FILE] !== firstCommit(state)?.tree[PRACTICE_FILE],
  );
const revertOfExperiment = (state: GitState) => {
  const experiment = experimentCommit(state);
  return experiment && state.commits.find((commit) => commit.reverts === experiment.id);
};

/**
 * The missions follow the Git lesson (week 3, day 1): make a repository, stage and commit, work
 * on a branch, undo the experiment safely with revert, and finally bring the branch back to main.
 */
export const GIT_MISSIONS: readonly GitMission[] = [
  {
    title: 'Make it a repository',
    goal: 'Turn the git-practice folder into a Git repository.',
    hint: 'git init',
    done: (state) => state.initialized,
  },
  {
    title: 'Check the state',
    goal: `Ask Git what it sees. ${PRACTICE_FILE} should show as untracked.`,
    hint: 'git status',
    done: (_state, events) => events.some((event) => event.type === 'status'),
  },
  {
    title: 'Stage the file',
    goal: `Put ${PRACTICE_FILE} in the staging area, ready to commit.`,
    hint: `git add ${PRACTICE_FILE}`,
    done: (state) => state.index[PRACTICE_FILE] !== undefined,
  },
  {
    title: 'Make your first commit',
    goal: 'Save the staged file as your first commit, with a message that says what it is.',
    hint: 'git commit -m "Add practice notes"',
    done: (state) => state.commits.length > 0,
  },
  {
    title: 'Start a safe experiment',
    goal: 'Create a new branch for an experiment and switch to it.',
    hint: 'git switch -c safe-experiment',
    done: (state) => state.head !== 'main' && tip(state) !== undefined,
  },
  {
    title: 'Commit the experiment',
    goal: `On the branch, add the line “${EXPERIMENT_LINE}” to ${PRACTICE_FILE}, then stage and commit it.`,
    hint: `echo "${EXPERIMENT_LINE}" >> ${PRACTICE_FILE}  (or Edit), then git add and git commit -m "Add experiment note"`,
    done: (state) => experimentCommit(state) !== undefined,
  },
  {
    title: 'Read the history',
    goal: 'Look at the history and find the short hash of the experiment commit.',
    hint: 'git log --oneline',
    done: (_state, events) => events.some((event) => event.type === 'log'),
  },
  {
    title: 'Undo it safely',
    goal: 'Undo the experiment commit without erasing history.',
    hint: 'git revert <hash of the experiment commit>  (or git revert HEAD)',
    done: (state) => {
      const revert = revertOfExperiment(state);
      return (
        revert !== undefined &&
        onBranch(state).some((commit) => commit.id === revert.id) &&
        state.work[PRACTICE_FILE] === firstCommit(state)?.tree[PRACTICE_FILE]
      );
    },
  },
  {
    title: 'Bring it back to main',
    goal: 'Switch to main and merge your branch, so main has the whole history.',
    hint: 'git switch main, then git merge safe-experiment',
    done: (state) => {
      const revert = revertOfExperiment(state);
      return (
        state.head === 'main' && revert !== undefined && isAncestor(state, revert.id, tip(state))
      );
    },
  },
];

/** Advances the missions in order: one command can finish several. */
export const advanceGitMissions = (
  completed: number,
  state: GitState,
  events: readonly GitEvent[],
): number => {
  let next = completed;
  while (next < GIT_MISSIONS.length && GIT_MISSIONS[next]!.done(state, events)) next += 1;
  return next;
};
