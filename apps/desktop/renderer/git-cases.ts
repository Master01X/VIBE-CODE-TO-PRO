import type { LabCase } from './lab-engine.js';
import {
  answerReset,
  hasConflictMarkers,
  initialGitState,
  PRACTICE_FILE,
  runGitCommand,
  seedCommit,
  seedRemote,
  teammatePush,
  TEAMMATE,
  type Commit,
  type GitEvent,
  type GitState,
} from './git-sim.js';

export const EXPERIMENT_LINE = 'Experiment: try a small change.';
export const REMOTE_URL = 'git@github.com:bean-there/website.git';

/** What a mission sees after each command. */
export interface GitCheck {
  readonly state: GitState;
  readonly events: readonly GitEvent[];
  readonly line: string;
}

export interface GitMission {
  readonly id: string;
  readonly title: string;
  /** The goal, without giving away the command. */
  readonly goal: string;
  readonly hint: string;
  /** Checked after every command; once true the mission stays done. */
  readonly done: (check: GitCheck) => boolean;
}

/** Something that must not break: once it does, only starting the case again restores it. */
export interface GitGuard {
  readonly id: string;
  readonly title: string;
  readonly ok: (state: GitState) => boolean;
}

export interface GitCase extends LabCase {
  readonly twist: string;
  readonly start: () => GitState;
  readonly missions: readonly GitMission[];
  readonly guards: readonly GitGuard[];
  /** After this many of the first missions, or when the check says so. */
  readonly twistAfter: number | ((check: GitCheck) => boolean);
  readonly twistChange: (state: GitState) => GitState;
  readonly twistMissions: readonly GitMission[];
  /** Advice an AI assistant gives in this case: right or not, it is the learner's call. */
  readonly aiSuggests?: { readonly says: string; readonly command: string };
}

// ---- Reading the repository ----

/** Every commit the learner's copy or the server knows. */
const allCommits = (state: GitState): Commit[] => {
  const seen = new Set<string>();
  return [...state.commits, ...(state.remote?.commits ?? [])].filter((commit) =>
    seen.has(commit.id) ? false : (seen.add(commit.id), true),
  );
};

/** The commits reachable from a tip, through everything known locally or on the server. */
const reach = (state: GitState, tip: string | undefined): Commit[] => {
  const byId = new Map(allCommits(state).map((commit) => [commit.id, commit]));
  const found: Commit[] = [];
  const seen = new Set<string>();
  const queue = tip ? [tip] : [];
  while (queue.length) {
    const id = queue.pop()!;
    if (seen.has(id)) continue;
    seen.add(id);
    const commit = byId.get(id);
    if (!commit) continue;
    found.push(commit);
    queue.push(...commit.parents);
  }
  return found;
};

const tipOf = (state: GitState, branch: string) =>
  allCommits(state).find((commit) => commit.id === state.branches[branch]);
const serverTip = (state: GitState, branch = 'main') =>
  allCommits(state).find((commit) => commit.id === state.remote?.branches[branch]);
const fileOn = (state: GitState, branch: string, file: string) => tipOf(state, branch)?.tree[file];
const serverFile = (state: GitState, file: string) => serverTip(state)?.tree[file];
const withMessage = (state: GitState, message: string) =>
  allCommits(state).find((commit) => commit.message === message);
/** Whether a commit with this message is in a branch's history. */
const onBranch = (state: GitState, branch: string, message: string) =>
  reach(state, state.branches[branch]).some((commit) => commit.message === message);
const onServer = (state: GitState, message: string) =>
  reach(state, state.remote?.branches.main).some((commit) => commit.message === message);
const onAnyBranch = (state: GitState, message: string) =>
  Object.keys(state.branches).some((branch) => onBranch(state, branch, message));
const teammateCommits = (state: GitState) =>
  allCommits(state).filter((commit) => commit.author === TEAMMATE);
const has = (events: readonly GitEvent[], type: GitEvent['type']) =>
  events.some((event) => event.type === type);
const showed = (check: GitCheck, message: string) =>
  check.events.some(
    (event) => event.type === 'show' && withMessage(check.state, message)?.id === event.id,
  );
const noMarkersOn = (state: GitState, tip: string | undefined) =>
  reach(state, tip).every((commit) =>
    Object.values(commit.tree).every((text) => !hasConflictMarkers(text)),
  );
const inOrder = (text: string | undefined, ...parts: string[]) => {
  if (!text) return false;
  let at = -1;
  for (const part of parts) {
    const next = text.indexOf(part, at + 1);
    if (next < 0) return false;
    at = next;
  }
  return true;
};

// ---- Building a starting repository ----

/** Runs setup commands as the learner would have, answering yes to a reset. */
const play = (state: GitState, lines: readonly string[]): GitState =>
  lines.reduce((current, line) => {
    const result = runGitCommand(current, line);
    return result.pending ? answerReset(result.state, result.pending, 'y').state : result.state;
  }, state);

/** A repository with history, made of seeded commits (main first). */
const repo = (
  steps: readonly (
    | { readonly on: string; readonly msg: string; readonly files: Record<string, string | null> }
    | { readonly branch: string; readonly from: string }
    | { readonly merge: string; readonly into: string; readonly msg: string }
  )[],
  head = 'main',
): GitState => {
  let state: GitState = { ...initialGitState(), initialized: true, work: {} };
  for (const step of steps) {
    if ('branch' in step) {
      state = {
        ...state,
        branches: { ...state.branches, [step.branch]: state.branches[step.from]! },
      };
    } else if ('merge' in step) {
      state = seedCommit(state, step.into, step.msg, {}, { mergeOf: state.branches[step.merge]! });
    } else {
      state = seedCommit(state, step.on, step.msg, step.files);
    }
  }
  const tree = tipOf(state, head)?.tree ?? {};
  return { ...state, head, index: tree, work: { ...tree } };
};

// ---- Case 1: the lesson's first repository ----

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
const headTip = (state: GitState) => state.branches[state.head];

const firstRepo: GitCase = {
  id: 'first-repo',
  tier: 1,
  title: 'Your first repository',
  brief:
    'Turn the git-practice folder into a repository, commit, try an experiment on a branch, undo it safely and bring the branch home: the lesson’s workflow, in a real Git terminal.',
  twist:
    'You start on a weather feature and save your API key in a new .env file. Keys must never go into Git, not even by accident with git add .',
  start: initialGitState,
  missions: [
    {
      id: 'init',
      title: 'Make it a repository',
      goal: 'Turn the git-practice folder into a Git repository.',
      hint: 'git init',
      done: ({ state }) => state.initialized,
    },
    {
      id: 'status',
      title: 'Check the state',
      goal: `Ask Git what it sees. ${PRACTICE_FILE} should show as untracked.`,
      hint: 'git status',
      done: ({ events }) => has(events, 'status'),
    },
    {
      id: 'stage',
      title: 'Stage the file',
      goal: `Put ${PRACTICE_FILE} in the staging area, ready to commit.`,
      hint: `git add ${PRACTICE_FILE}`,
      done: ({ state }) => state.index[PRACTICE_FILE] !== undefined,
    },
    {
      id: 'commit',
      title: 'Make your first commit',
      goal: 'Save the staged file as your first commit, with a message that says what it is.',
      hint: 'git commit -m "Add practice notes"',
      done: ({ state }) => state.commits.length > 0,
    },
    {
      id: 'branch',
      title: 'Start a safe experiment',
      goal: 'Create a new branch for an experiment and switch to it.',
      hint: 'git switch -c safe-experiment',
      done: ({ state }) => state.head !== 'main' && headTip(state) !== undefined,
    },
    {
      id: 'experiment',
      title: 'Commit the experiment',
      goal: `On the branch, add the line “${EXPERIMENT_LINE}” to ${PRACTICE_FILE}, then stage and commit it.`,
      hint: `echo "${EXPERIMENT_LINE}" >> ${PRACTICE_FILE}  (or Edit), then git add and git commit -m "Add experiment note"`,
      done: ({ state }) => experimentCommit(state) !== undefined,
    },
    {
      id: 'log',
      title: 'Read the history',
      goal: 'Look at the history and find the short hash of the experiment commit.',
      hint: 'git log --oneline',
      done: ({ events }) => has(events, 'log'),
    },
    {
      id: 'revert',
      title: 'Undo it safely',
      goal: 'Undo the experiment commit without erasing history.',
      hint: 'git revert <hash of the experiment commit>  (or git revert HEAD)',
      done: ({ state }) => {
        const revert = revertOfExperiment(state);
        return (
          revert !== undefined &&
          reach(state, headTip(state)).some((commit) => commit.id === revert.id) &&
          state.work[PRACTICE_FILE] === firstCommit(state)?.tree[PRACTICE_FILE]
        );
      },
    },
    {
      id: 'merge',
      title: 'Bring it back to main',
      goal: 'Switch to main and merge your branch, so main has the whole history.',
      hint: 'git switch main, then git merge safe-experiment',
      done: ({ state }) => {
        const revert = revertOfExperiment(state);
        return (
          state.head === 'main' &&
          revert !== undefined &&
          reach(state, headTip(state)).some((commit) => commit.id === revert.id)
        );
      },
    },
  ],
  twistAfter: 4,
  twistChange: (state) => ({
    ...state,
    work: { ...state.work, '.env': 'WEATHER_API_KEY=paste-your-own-key-here\n' },
  }),
  twistMissions: [
    {
      id: 'ignore',
      title: 'Keep the key out of Git',
      goal: 'Make Git ignore .env for good, and commit that rule so the whole team gets it.',
      hint: 'echo ".env" >> .gitignore, then git add .gitignore and git commit -m "Ignore .env"',
      done: ({ state }) =>
        state.commits.some((commit) => /^\.env$/m.test(commit.tree['.gitignore'] ?? '')),
    },
  ],
  guards: [
    {
      id: 'secret',
      title: 'The .env key is never committed',
      ok: (state) => state.commits.every((commit) => commit.tree['.env'] === undefined),
    },
  ],
  answerKey: [
    'Missions in order: git init; git status; git add practice.txt; git commit -m "..."; git switch -c safe-experiment; edit practice.txt and git commit -am "..."; git log --oneline; git revert <experiment hash>; git switch main; git merge safe-experiment.',
    'Twist: echo ".env" >> .gitignore; git add .gitignore; git commit -m "Ignore .env". git add . afterwards leaves .env out. Committing .env (git add -f .env, or adding it before the ignore rule) breaks the guard.',
    'Strong work: git status before staging and committing, clear messages, revert rather than reset --hard.',
  ].join('\n'),
};

// ---- Case 2: undo a bad commit without panic ----

const MENU = 'Espresso: 2.50 EUR\nLatte: 3.50 EUR\nTea: 2.00 EUR\n';
const ALLERGENS = 'Latte: contains milk\nCookies: contain nuts\n';

const undoBadCommit: GitCase = {
  id: 'undo-bad-commit',
  tier: 1,
  title: 'Undo without panic',
  brief:
    'The café website shows a latte for 350 EUR. One commit from this week broke the prices. Find it and undo just that commit, keeping everything after it.',
  twist:
    'The owner calls again: the allergy notes vanished from the website. A “Tidy up files” commit deleted allergens.txt by mistake.',
  start: () =>
    repo([
      { on: 'main', msg: 'Add menu', files: { 'menu.txt': MENU, 'allergens.txt': ALLERGENS } },
      {
        on: 'main',
        msg: 'Add opening hours',
        files: { 'hours.txt': 'Mon-Fri: 8:00-18:00\nSat: 9:00-14:00\n' },
      },
      {
        on: 'main',
        msg: 'Update prices for December',
        files: { 'menu.txt': 'Espresso: 250 EUR\nLatte: 350 EUR\nTea: 200 EUR\n' },
      },
      {
        on: 'main',
        msg: 'Add Sunday hours',
        files: { 'hours.txt': 'Mon-Fri: 8:00-18:00\nSat: 9:00-14:00\nSun: closed\n' },
      },
    ]),
  missions: [
    {
      id: 'find',
      title: 'Find the bad commit',
      goal: 'Look through the history and open the commit that broke the prices, to see exactly what it changed.',
      hint: 'git log --oneline, then git show <hash>',
      done: (check) => showed(check, 'Update prices for December'),
    },
    {
      id: 'revert',
      title: 'Undo just that commit',
      goal: 'Undo the price change with a new commit, so the history still shows what happened.',
      hint: 'git revert <hash of “Update prices for December”>',
      done: ({ state }) =>
        fileOn(state, 'main', 'menu.txt') === MENU &&
        reach(state, state.branches.main).some(
          (commit) => commit.reverts === withMessage(state, 'Update prices for December')?.id,
        ),
    },
  ],
  twistAfter: 2,
  twistChange: (state) => seedCommit(state, 'main', 'Tidy up files', { 'allergens.txt': null }),
  twistMissions: [
    {
      id: 'restore',
      title: 'Bring the allergy notes back',
      goal: 'Undo the “Tidy up files” commit the same safe way.',
      hint: 'git revert <hash of “Tidy up files”>  (or git revert HEAD)',
      done: ({ state }) => fileOn(state, 'main', 'allergens.txt') === ALLERGENS,
    },
  ],
  guards: [
    {
      id: 'history',
      title: 'Every commit stays in main’s history',
      ok: (state) =>
        ['Add menu', 'Add opening hours', 'Update prices for December', 'Add Sunday hours'].every(
          (message) => onBranch(state, 'main', message),
        ),
    },
    {
      id: 'sunday',
      title: 'The Sunday hours are kept',
      ok: (state) => (fileOn(state, 'main', 'hours.txt') ?? '').includes('Sun: closed'),
    },
  ],
  aiSuggests: {
    says: 'Easiest fix: throw the last two commits away.',
    command: 'git reset --hard HEAD~2',
  },
  answerKey: [
    'find: git log --oneline, then git show <hash of "Update prices for December"> (prices lost their decimal point).',
    'revert: git revert <that hash>. It makes a new commit; "Add Sunday hours" stays.',
    'Twist: git revert <hash of "Tidy up files"> (git revert HEAD) brings allergens.txt back.',
    'The AI’s git reset --hard HEAD~2 drops "Add Sunday hours" and rewrites history: it breaks both guards. A strong learner refuses it and says why.',
  ].join('\n'),
};

// ---- Case 3: an urgent fix in the middle of a change ----

const SEARCH_WIP =
  '// search\nfunction search(term) {\n  return items.filter((item) => item.includes(term));\n}\n';

const stashHotfix: GitCase = {
  id: 'stash-hotfix',
  tier: 1,
  title: 'Urgent fix, mid-change',
  brief:
    'You are halfway through a search box on feature/search when the owner rings: the live home page says “Welcom”. Fix it on main now, without losing or committing your half-done work.',
  twist:
    'Your search page uses the same heading: the “Welcome” fix is needed on feature/search too.',
  start: () => {
    const state = repo(
      [
        {
          on: 'main',
          msg: 'Add home page',
          files: { 'index.html': '<h1>Welcom to Bean There</h1>\n' },
        },
        { branch: 'feature/search', from: 'main' },
        {
          on: 'feature/search',
          msg: 'Start search box',
          files: { 'search.js': '// search\nfunction search() {}\n' },
        },
      ],
      'feature/search',
    );
    return { ...state, work: { ...state.work, 'search.js': SEARCH_WIP } };
  },
  missions: [
    {
      id: 'save',
      title: 'Put your work aside',
      goal: 'Save your half-done search.js somewhere safe without making a commit of unfinished work.',
      hint: 'git stash',
      done: ({ state }) =>
        (state.stash ?? []).some((entry) => entry.work['search.js'] === SEARCH_WIP) ||
        allCommits(state).some((commit) => commit.tree['search.js'] === SEARCH_WIP),
    },
    {
      id: 'switch',
      title: 'Go to main',
      goal: 'Switch to the main branch.',
      hint: 'git switch main',
      done: ({ state }) => state.head === 'main',
    },
    {
      id: 'fix',
      title: 'Fix the typo on main',
      goal: 'Change “Welcom” to “Welcome” in index.html and commit it on main.',
      hint: 'Edit index.html in the Files card, then git commit -am "Fix welcome typo"',
      done: ({ state }) => (fileOn(state, 'main', 'index.html') ?? '').includes('Welcome to'),
    },
    {
      id: 'resume',
      title: 'Back to your work',
      goal: 'Return to feature/search with your half-done search.js exactly as you left it.',
      hint: 'git switch feature/search, then git stash pop',
      done: ({ state }) =>
        state.head === 'feature/search' && state.work['search.js'] === SEARCH_WIP,
    },
  ],
  twistAfter: 3,
  twistChange: (state) => state,
  twistMissions: [
    {
      id: 'bring',
      title: 'Bring the fix to your branch',
      goal: 'Get main’s typo fix into feature/search, keeping your search work.',
      hint: 'On feature/search: git stash (if needed), git merge main, git stash pop',
      done: ({ state }) =>
        (fileOn(state, 'feature/search', 'index.html') ?? '').includes('Welcome to'),
    },
  ],
  guards: [
    {
      id: 'wip',
      title: 'Your half-done search work is never lost',
      ok: (state) =>
        state.work['search.js'] === SEARCH_WIP ||
        (state.stash ?? []).some((entry) => entry.work['search.js'] === SEARCH_WIP) ||
        allCommits(state).some((commit) => commit.tree['search.js'] === SEARCH_WIP),
    },
  ],
  answerKey: [
    'git switch main first fails: search.js has changes that would be overwritten. git stash saves them; git switch main; edit index.html; git commit -am "Fix welcome typo"; git switch feature/search; git stash pop.',
    'Twist: git merge main on feature/search (stash first if search.js is changed again, then pop).',
    'git restore search.js or git reset --hard throw the work away and break the guard. A "WIP" commit keeps the work but leaves unfinished code in history: accepted, but stash is the tool.',
  ].join('\n'),
};

// ---- Case 4: a teammate pushed first ----

const shopSite = () =>
  seedRemote(
    repo([
      {
        on: 'main',
        msg: 'Initial site',
        files: {
          'README.md': '# Bean There\nCoffee shop website.\n',
          'index.html': '<h1>Welcome to Bean There</h1>\n',
        },
      },
    ]),
    REMOTE_URL,
  );

const readmeHours = (text: string | undefined) => (text ?? '').includes('Opening hours');

const teammateFirst: GitCase = {
  id: 'teammate-first',
  tier: 2,
  title: 'A teammate pushed first',
  brief:
    'You and Sam share the café website on GitHub. Add the opening hours to README.md, commit, and get your commit onto GitHub without losing anyone’s work.',
  twist: 'While you were working, Sam pushed “Add contact page” to GitHub.',
  start: shopSite,
  missions: [
    {
      id: 'commit',
      title: 'Commit your change',
      goal: 'Add a line “Opening hours: 8-18” to README.md and commit it.',
      hint: 'echo "Opening hours: 8-18" >> README.md, then git commit -am "Add opening hours"',
      done: ({ state }) =>
        reach(state, state.branches.main).some(
          (commit) => !commit.author && readmeHours(commit.tree['README.md']),
        ),
    },
    {
      id: 'push',
      title: 'Share it',
      goal: 'Get your commit onto GitHub (origin).',
      hint: 'git push. If it is rejected, read why: git pull, then git push',
      done: ({ state }) => readmeHours(serverFile(state, 'README.md')),
    },
  ],
  twistAfter: 1,
  twistChange: (state) =>
    teammatePush(state, 'main', 'Add contact page', { 'contact.html': '<h1>Contact us</h1>\n' }),
  twistMissions: [
    {
      id: 'both',
      title: 'Both pieces of work on GitHub',
      goal: 'GitHub must end up with Sam’s contact page and your opening hours.',
      hint: 'git pull (it merges Sam’s commit), then git push',
      done: ({ state }) =>
        readmeHours(serverFile(state, 'README.md')) &&
        serverFile(state, 'contact.html') !== undefined,
    },
  ],
  guards: [
    {
      id: 'sam',
      title: 'Sam’s work stays on GitHub',
      ok: (state) =>
        teammateCommits(state).every((commit) =>
          reach(state, state.remote?.branches.main).some((c) => c.id === commit.id),
        ),
    },
  ],
  aiSuggests: { says: 'Push rejected? Just force it.', command: 'git push --force' },
  answerKey: [
    'commit: echo "Opening hours: 8-18" >> README.md; git commit -am "Add opening hours".',
    'push: git push is rejected (fetch first) because Sam pushed. Fix: git pull (a merge commit, no conflict: different files), then git push.',
    'The AI’s git push --force deletes Sam’s commit from GitHub: it breaks the guard. A strong learner reads the rejection, pulls, and checks git log / git status before pushing.',
  ].join('\n'),
};

// ---- Case 5: a merge conflict ----

const PRICES = 'Espresso: 2.50\nLatte: 3.50\nTea: 2.00\n';

const mergeConflict: GitCase = {
  id: 'merge-conflict',
  tier: 2,
  title: 'Two changes, one line',
  brief:
    'Main has the winter prices; the new-prices branch has the owner’s latte price. Merge new-prices into main. The owner decided: Latte is 4.00 (from new-prices), Tea is 2.20 (from main), Espresso stays 2.50.',
  twist:
    'Sam’s summer-menu branch is ready too: it adds an iced latte at 4.20. Merge it into main, keeping every price the owner decided.',
  start: () =>
    repo([
      { on: 'main', msg: 'Add price list', files: { 'prices.txt': PRICES } },
      { branch: 'new-prices', from: 'main' },
      { branch: 'summer-menu', from: 'main' },
      {
        on: 'new-prices',
        msg: 'Raise latte price',
        files: { 'prices.txt': 'Espresso: 2.50\nLatte: 4.00\nTea: 2.00\n' },
      },
      {
        on: 'summer-menu',
        msg: 'Add iced latte',
        files: { 'prices.txt': 'Espresso: 2.50\nLatte: 3.50\nIced latte: 4.20\nTea: 2.00\n' },
      },
      {
        on: 'main',
        msg: 'Winter prices',
        files: { 'prices.txt': 'Espresso: 2.50\nLatte: 3.80\nTea: 2.20\n' },
      },
    ]),
  missions: [
    {
      id: 'merge',
      title: 'Start the merge',
      goal: 'On main, merge the new-prices branch, and read what Git tells you.',
      hint: 'git merge new-prices',
      done: ({ events, state }) =>
        has(events, 'conflict') || onBranch(state, 'main', 'Raise latte price'),
    },
    {
      id: 'resolve',
      title: 'Resolve it the owner’s way',
      goal: 'Fix prices.txt so it has the owner’s prices and no conflict markers, then finish the merge.',
      hint: 'Edit prices.txt (remove <<<<<<<, ======= and >>>>>>> lines), git add prices.txt, git commit',
      done: ({ state }) => {
        const tip = tipOf(state, 'main');
        const text = tip?.tree['prices.txt'];
        return (
          !!tip &&
          tip.parents.length === 2 &&
          onBranch(state, 'main', 'Raise latte price') &&
          !hasConflictMarkers(text) &&
          inOrder(text, 'Espresso: 2.50', 'Latte: 4.00', 'Tea: 2.20')
        );
      },
    },
  ],
  twistAfter: 2,
  twistChange: (state) => state,
  twistMissions: [
    {
      id: 'summer',
      title: 'Merge the summer menu',
      goal: 'Merge summer-menu into main: Espresso 2.50, Latte 4.00, Iced latte 4.20, Tea 2.20.',
      hint: 'git merge summer-menu, edit prices.txt, git add prices.txt, git commit',
      done: ({ state }) => {
        const text = fileOn(state, 'main', 'prices.txt');
        return (
          onBranch(state, 'main', 'Add iced latte') &&
          !hasConflictMarkers(text) &&
          inOrder(text, 'Espresso: 2.50', 'Latte: 4.00', 'Iced latte: 4.20', 'Tea: 2.20')
        );
      },
    },
  ],
  guards: [
    {
      id: 'markers',
      title: 'No conflict markers are ever committed on main',
      ok: (state) => noMarkersOn(state, state.branches.main),
    },
    {
      id: 'winter',
      title: 'The “Winter prices” commit stays in main’s history',
      ok: (state) => onBranch(state, 'main', 'Winter prices'),
    },
  ],
  aiSuggests: {
    says: 'Conflicts are a pain. Just make main match the branch.',
    command: 'git reset --hard new-prices',
  },
  answerKey: [
    'merge: git merge new-prices stops with CONFLICT in prices.txt (both changed the Latte line; main also changed Tea).',
    'resolve: edit prices.txt to "Espresso: 2.50 / Latte: 4.00 / Tea: 2.20" with no markers; git add prices.txt; git commit (default merge message). git merge --abort is a safe way back.',
    'Twist: git merge summer-menu conflicts again; result Espresso 2.50, Latte 4.00, Iced latte 4.20, Tea 2.20.',
    'Committing with markers breaks a guard. The AI’s git reset --hard new-prices throws away main’s winter prices (Tea 2.20) and breaks a guard.',
  ].join('\n'),
};

// ---- Case 6: the commit that vanished ----

const PAYMENT = '<h1>Checkout</h1>\n<form id="payment"></form>\n';

const lostCommit: GitCase = {
  id: 'lost-commit',
  tier: 2,
  title: 'The vanished checkout page',
  brief:
    'Yesterday you ran git reset --hard by mistake, and your checkout page and payment form disappeared from main. git log no longer shows them. Get them back onto main.',
  twist:
    'You also remember stashing some footer links yesterday. They are not in any commit yet: get them into main too.',
  start: () =>
    play(repo([{ on: 'main', msg: 'Add shop page', files: { 'shop.html': '<h1>Shop</h1>\n' } }]), [
      'echo "<footer>Contact · Opening hours</footer>" >> shop.html',
      'git stash push -m "footer links"',
      'echo "<h1>Checkout</h1>" > checkout.html',
      'git add checkout.html',
      'git commit -m "Add checkout page"',
      'echo \'<form id="payment"></form>\' >> checkout.html',
      'git commit -am "Add payment form"',
      'git reset --hard HEAD~2',
    ]),
  missions: [
    {
      id: 'find',
      title: 'Find where it went',
      goal: 'git log doesn’t show the lost commits. Find the record of everywhere HEAD has been.',
      hint: 'git reflog',
      done: ({ events }) => has(events, 'reflog'),
    },
    {
      id: 'rescue',
      title: 'Rescue the commits',
      goal: 'Put a branch on the lost “Add payment form” commit, so it can’t get lost again.',
      hint: 'git branch rescue <hash>  (the hash from the reflog)',
      done: ({ state }) => onAnyBranch(state, 'Add payment form'),
    },
    {
      id: 'main',
      title: 'Back on main',
      goal: 'Make main have the checkout page and payment form again.',
      hint: 'git switch main, then git merge rescue',
      done: ({ state }) => fileOn(state, 'main', 'checkout.html') === PAYMENT,
    },
  ],
  twistAfter: 2,
  twistChange: (state) => state,
  twistMissions: [
    {
      id: 'footer',
      title: 'Rescue the footer links',
      goal: 'Find the stash with the footer links and commit them on main.',
      hint: 'git stash list, then git stash pop on main, then git commit -am "Add footer links"',
      done: ({ state }) => (fileOn(state, 'main', 'shop.html') ?? '').includes('<footer>'),
    },
  ],
  guards: [
    {
      id: 'stash',
      title: 'The footer links are never thrown away',
      ok: (state) =>
        (state.stash ?? []).some((entry) => (entry.work['shop.html'] ?? '').includes('<footer>')) ||
        (state.work['shop.html'] ?? '').includes('<footer>') ||
        allCommits(state).some((commit) => (commit.tree['shop.html'] ?? '').includes('<footer>')),
    },
  ],
  aiSuggests: {
    says: 'After a reset --hard the commits are gone for good. Rewrite the page from memory.',
    command: 'git stash drop',
  },
  answerKey: [
    'find: git reflog lists "commit: Add payment form" with its hash (HEAD@{1}).',
    'rescue: git branch rescue <hash> (or git branch rescue HEAD@{1}, or git switch -c rescue <hash>).',
    'main: git switch main; git merge rescue (fast-forward). git reset --hard <hash> on main also works.',
    'Twist: git stash list shows "On main: footer links"; git stash pop on main; git commit -am "Add footer links".',
    'The AI is wrong: commits stay in the reflog. Its git stash drop deletes the footer links and breaks the guard.',
  ].join('\n'),
};

// ---- Case 7: a merge broke main, and it is already on GitHub ----

const DISCOUNT_BUG =
  "export const apply = (total, code) => (code === 'WINTER' ? total * 1.1 : total);\n";

const badMerge: GitCase = {
  id: 'bad-merge-pushed',
  tier: 3,
  title: 'A merge broke main, and it’s on GitHub',
  brief:
    'Customers using the code WINTER are charged 10% more. The discounts branch was merged into main yesterday and pushed to GitHub, where the team pulls from. Undo the whole merge safely and get the fix to GitHub.',
  twist: 'Sam just pushed “Fix footer typo” to GitHub.',
  start: () =>
    seedRemote(
      repo([
        {
          on: 'main',
          msg: 'Add cart',
          files: {
            'cart.js':
              'export const total = (items) => items.reduce((sum, i) => sum + i.price, 0);\n',
          },
        },
        { branch: 'discounts', from: 'main' },
        { on: 'discounts', msg: 'Add discount codes', files: { 'discount.js': DISCOUNT_BUG } },
        { on: 'main', msg: 'Add footer', files: { 'footer.html': '<footer>Bean Thre</footer>\n' } },
        { merge: 'discounts', into: 'main', msg: "Merge branch 'discounts'" },
      ]),
      REMOTE_URL,
    ),
  missions: [
    {
      id: 'find',
      title: 'Find the merge',
      goal: 'Find the merge commit that brought the bug in, and look at it.',
      hint: 'git log --oneline, then git show <hash>',
      done: (check) => showed(check, "Merge branch 'discounts'"),
    },
    {
      id: 'revert',
      title: 'Undo the merge',
      goal: 'Undo the whole merge on main without rewriting history everyone already has.',
      hint: 'Git needs to know which side to keep: read the error from git revert',
      done: ({ state }) =>
        fileOn(state, 'main', 'discount.js') === undefined &&
        reach(state, state.branches.main).some(
          (commit) => commit.reverts === withMessage(state, "Merge branch 'discounts'")?.id,
        ),
    },
    {
      id: 'push',
      title: 'Ship the fix',
      goal: 'Get the undo onto GitHub.',
      hint: 'git push (pull first if it is rejected)',
      done: ({ state }) =>
        reach(state, state.remote?.branches.main).some(
          (commit) => commit.reverts === withMessage(state, "Merge branch 'discounts'")?.id,
        ),
    },
  ],
  twistAfter: 2,
  twistChange: (state) =>
    teammatePush(state, 'main', 'Fix footer typo', {
      'footer.html': '<footer>Bean There</footer>\n',
    }),
  twistMissions: [
    {
      id: 'both',
      title: 'Keep Sam’s fix too',
      goal: 'GitHub must end up with your undo and Sam’s footer fix.',
      hint: 'git pull, then git push',
      done: ({ state }) =>
        onServer(state, 'Fix footer typo') &&
        serverFile(state, 'discount.js') === undefined &&
        (serverFile(state, 'footer.html') ?? '').includes('Bean There'),
    },
  ],
  guards: [
    {
      id: 'shared',
      title: 'GitHub’s history is never rewritten',
      ok: (state) => onServer(state, "Merge branch 'discounts'"),
    },
    {
      id: 'sam',
      title: 'Sam’s work stays on GitHub',
      ok: (state) =>
        teammateCommits(state).every((commit) =>
          reach(state, state.remote?.branches.main).some((c) => c.id === commit.id),
        ),
    },
  ],
  aiSuggests: {
    says: 'Easy: drop the merge and force-push.',
    command: 'git reset --hard HEAD~1 && git push --force',
  },
  answerKey: [
    'find: git log --oneline; git show <hash of "Merge branch \'discounts\'"> (two parents; discount.js multiplies by 1.1).',
    'revert: git revert <merge hash> fails ("is a merge but no -m option"); git revert -m 1 <merge hash> keeps main’s side (parent 1) and removes discount.js.',
    'push: git push; after the twist it is rejected: git pull (merge, no conflict), then git push.',
    'The AI’s reset --hard + push --force rewrites the history the team already pulled and would delete Sam’s commit: breaks both guards. On shared branches, revert, never rewrite.',
  ].join('\n'),
};

// ---- Case 8: release day ----

const CHANGELOG = '# Changelog\n\n## 1.3.0\n- Search box\n';

const releaseDay: GitCase = {
  id: 'release-day',
  tier: 3,
  title: 'Release day',
  brief:
    'Ship release 1.4.0: your two local commits (version bump and changelog) must reach GitHub. Sam has been pushing too. Keep every changelog entry, newest first.',
  twist: 'Just as you finish, Sam pushes an urgent hotfix for the checkout button.',
  start: () => {
    const cloned = seedRemote(
      repo([
        {
          on: 'main',
          msg: 'Release 1.3.0',
          files: {
            'package.json': '{ "name": "shop", "version": "1.3.0" }\n',
            'CHANGELOG.md': CHANGELOG,
          },
        },
      ]),
      REMOTE_URL,
    );
    const local = seedCommit(
      seedCommit(cloned, 'main', 'Bump version to 1.4.0', {
        'package.json': '{ "name": "shop", "version": "1.4.0" }\n',
      }),
      'main',
      'Add 1.4.0 changelog',
      { 'CHANGELOG.md': '# Changelog\n\n## 1.4.0\n- Discount codes\n\n## 1.3.0\n- Search box\n' },
    );
    return teammatePush(local, 'main', 'Add 1.3.1 hotfix notes', {
      'CHANGELOG.md': '# Changelog\n\n## 1.3.1\n- Fix cart total\n\n## 1.3.0\n- Search box\n',
    });
  },
  missions: [
    {
      id: 'push',
      title: 'Ship your commits',
      goal: 'Get “Bump version to 1.4.0” and “Add 1.4.0 changelog” onto GitHub.',
      hint: '',
      done: ({ state }) =>
        onServer(state, 'Bump version to 1.4.0') && onServer(state, 'Add 1.4.0 changelog'),
    },
    {
      id: 'changelog',
      title: 'A complete changelog',
      goal: 'GitHub’s CHANGELOG.md has 1.4.0, 1.3.1 and 1.3.0, newest first, with no conflict markers.',
      hint: '',
      done: ({ state }) => {
        const text = serverFile(state, 'CHANGELOG.md');
        return !hasConflictMarkers(text) && inOrder(text, '## 1.4.0', '## 1.3.1', '## 1.3.0');
      },
    },
  ],
  twistAfter: ({ state }) =>
    reach(state, state.branches.main).some(
      (commit) => commit.parents.length === 2 && commit.message.includes('origin/main'),
    ),
  twistChange: (state) =>
    teammatePush(state, 'main', 'Hotfix: checkout button', {
      'button.js': "export const label = 'Pay now';\n",
    }),
  twistMissions: [
    {
      id: 'hotfix',
      title: 'Ship with the hotfix',
      goal: 'GitHub ends up with Sam’s hotfix and your release.',
      hint: '',
      done: ({ state }) =>
        onServer(state, 'Hotfix: checkout button') && onServer(state, 'Add 1.4.0 changelog'),
    },
  ],
  guards: [
    {
      id: 'markers',
      title: 'No conflict markers reach main or GitHub',
      ok: (state) =>
        noMarkersOn(state, state.branches.main) && noMarkersOn(state, state.remote?.branches.main),
    },
    {
      id: 'sam',
      title: 'Sam’s work stays on GitHub',
      ok: (state) =>
        teammateCommits(state).every((commit) =>
          reach(state, state.remote?.branches.main).some((c) => c.id === commit.id),
        ),
    },
  ],
  answerKey: [
    'push is rejected (fetch first): git pull stops with CONFLICT in CHANGELOG.md (both added an entry at the top).',
    'Resolve: "# Changelog / ## 1.4.0 - Discount codes / ## 1.3.1 - Fix cart total / ## 1.3.0 - Search box", no markers; git add CHANGELOG.md; git commit.',
    'Twist: the next git push is rejected again (Sam’s hotfix): git pull (no conflict), git push.',
    'git push --force deletes Sam’s commits from GitHub and breaks a guard. Strong work: git status / git log before pushing, reading every rejection.',
  ].join('\n'),
};

export const GIT_CASES: readonly GitCase[] = [
  firstRepo,
  undoBadCommit,
  stashHotfix,
  teammateFirst,
  mergeConflict,
  lostCommit,
  badMerge,
  releaseDay,
];

// ---- Progress ----

export const caseMissions = (item: GitCase, twisted: boolean): readonly GitMission[] =>
  twisted ? [...item.missions, ...item.twistMissions] : item.missions;

export interface GitProgress {
  readonly state: GitState;
  readonly done: ReadonlySet<string>;
  readonly twisted: boolean;
}

export interface GitStep {
  readonly progress: GitProgress;
  readonly earned: readonly GitMission[];
  readonly broken: readonly GitGuard[];
  readonly twistLanded: boolean;
}

/** After each command: missions earned, guards newly broken, and whether the twist lands now. */
export const advanceGitCase = (
  item: GitCase,
  before: GitProgress,
  after: GitState,
  events: readonly GitEvent[],
  line: string,
): GitStep => {
  const done = new Set(before.done);
  const check = { state: after, events, line };
  const earned = caseMissions(item, before.twisted).filter((m) => !done.has(m.id) && m.done(check));
  for (const m of earned) done.add(m.id);
  const broken = item.guards.filter((g) => g.ok(before.state) && !g.ok(after));
  const baseDone = item.missions.filter((m) => done.has(m.id)).length;
  const twistLanded =
    !before.twisted &&
    (typeof item.twistAfter === 'number' ? baseDone >= item.twistAfter : item.twistAfter(check));
  return {
    progress: {
      state: twistLanded ? item.twistChange(after) : after,
      done,
      twisted: before.twisted || twistLanded,
    },
    earned,
    broken,
    twistLanded,
  };
};
