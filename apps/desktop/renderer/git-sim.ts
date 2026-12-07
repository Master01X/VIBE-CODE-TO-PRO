/**
 * The Git Playground's practice repository: a pretend git-practice folder with a working tree,
 * a staging area (the index), commits and branches, driven by real git commands with git's own
 * messages. Nothing here touches the disk or runs git.
 */
import { parseCommandLine } from './terminal-sim.js';
import type { ConsoleLine } from './practice-console.js';

export type Files = Readonly<Record<string, string>>;

export interface Commit {
  readonly id: string;
  readonly parents: readonly string[];
  readonly message: string;
  readonly tree: Files;
  /** The branch it was made on, for drawing the graph. */
  readonly branch: string;
  readonly at: string;
  /** For a revert commit: the commit it undid. */
  readonly reverts?: string;
  /** Who made it, when not the learner (a teammate's commit). */
  readonly author?: string;
}

/** The shared repository on the server (origin): what teammates push to. */
export interface GitRemote {
  readonly url: string;
  readonly branches: Readonly<Record<string, string>>;
  /** Every commit the server has; the learner's copy only knows them after a fetch or pull. */
  readonly commits: readonly Commit[];
}

/** A merge that stopped on conflicts, waiting for the learner to resolve them and commit. */
export interface GitMerging {
  readonly theirs: string;
  readonly name: string;
  readonly unresolved: readonly string[];
}

export interface GitStash {
  readonly message: string;
  /** The commit's files when the work was stashed, and the stashed version of each file. */
  readonly base: Files;
  readonly work: Files;
}

export interface ReflogEntry {
  readonly id: string;
  readonly text: string;
}

export interface GitState {
  readonly initialized: boolean;
  readonly work: Files;
  readonly index: Files;
  readonly commits: readonly Commit[];
  readonly branches: Readonly<Record<string, string>>;
  /** The current branch (it may have no commits yet). */
  readonly head: string;
  readonly remote?: GitRemote;
  /** origin/<branch>: where the server's branches were at the last fetch, pull or push. */
  readonly tracking?: Readonly<Record<string, string>>;
  readonly merging?: GitMerging;
  /** Newest last. */
  readonly stash?: readonly GitStash[];
  /** Where HEAD has been, newest last: how a "lost" commit is found again. */
  readonly reflog?: readonly ReflogEntry[];
}

export type GitEvent =
  | { readonly type: 'status' }
  | { readonly type: 'log' }
  | { readonly type: 'diff'; readonly staged: boolean }
  | { readonly type: 'show'; readonly id: string }
  | { readonly type: 'reflog' }
  | { readonly type: 'fetch' }
  | { readonly type: 'push'; readonly branch: string; readonly forced: boolean }
  | { readonly type: 'push-rejected'; readonly branch: string }
  | { readonly type: 'conflict'; readonly files: readonly string[] }
  | { readonly type: 'abort' };

export interface GitResult {
  readonly state: GitState;
  readonly lines: readonly ConsoleLine[];
  readonly ok: boolean;
  readonly events: readonly GitEvent[];
  /** A destructive command waiting for yes or no. */
  readonly pending?: PendingReset;
  readonly clear?: boolean;
}

export interface PendingReset {
  readonly target: string;
}

export const PRACTICE_FILE = 'practice.txt';
export const PRACTICE_TEXT = 'Title: Git practice\nNote: This is a disposable example file.\n';
const FOLDER = 'git-practice';

export const initialGitState = (): GitState => ({
  initialized: false,
  work: { [PRACTICE_FILE]: PRACTICE_TEXT },
  index: {},
  commits: [],
  branches: {},
  head: 'main',
});

const out = (text: string): ConsoleLine => ({ kind: 'output', text });
const fail = (text: string): ConsoleLine => ({ kind: 'error', text });
const info = (text: string): ConsoleLine => ({ kind: 'info', text });

export const promptForGit = (state: GitState): string =>
  `you@vibely:~/${FOLDER}${state.initialized ? ` (${state.head})` : ''}$ `;

// ---- Commits and trees ----

const hashOf = (text: string): string => {
  let a = 0x811c9dc5;
  let b = 0x01000193;
  for (let index = 0; index < text.length; index += 1) {
    a = Math.imul(a ^ text.charCodeAt(index), 0x01000193) >>> 0;
    b = Math.imul(b + text.charCodeAt(index), 0x85ebca6b) >>> 0;
  }
  const hex = (value: number) => value.toString(16).padStart(8, '0');
  return (hex(a) + hex(b) + hex(a ^ b) + hex(Math.imul(a, 31) >>> 0) + hex(b ^ 0x9e3779b9)).slice(
    0,
    40,
  );
};

export const shortId = (id: string): string => id.slice(0, 7);

const commitById = (state: GitState, id: string | undefined): Commit | undefined =>
  id === undefined ? undefined : state.commits.find((commit) => commit.id === id);

const headId = (state: GitState): string | undefined => state.branches[state.head];

const headTree = (state: GitState): Files => commitById(state, headId(state))?.tree ?? {};

/** Every commit reachable from id, id included. */
const ancestors = (state: GitState, id: string | undefined): Set<string> => {
  const seen = new Set<string>();
  const queue = id ? [id] : [];
  while (queue.length) {
    const next = queue.pop()!;
    if (seen.has(next)) continue;
    seen.add(next);
    queue.push(...(commitById(state, next)?.parents ?? []));
  }
  return seen;
};

export const isAncestor = (state: GitState, maybe: string, of: string | undefined): boolean =>
  ancestors(state, of).has(maybe);

/** Resolves HEAD, HEAD~n, a branch name or a hash (at least 4 characters). */
const resolveRef = (state: GitState, ref: string): string | undefined => {
  const tilde = /^(HEAD|@)(~(\d*))?$/i.exec(ref);
  if (tilde) {
    let id = headId(state);
    const steps = tilde[2] ? Number(tilde[3] || '1') : 0;
    for (let step = 0; step < steps && id; step += 1) id = commitById(state, id)?.parents[0];
    return id;
  }
  if (state.branches[ref]) return state.branches[ref];
  const tracked = /^(?:remotes\/)?origin\/(.+)$/.exec(ref);
  if (tracked) return state.tracking?.[tracked[1]!];
  const reflogAt = /^(?:HEAD)?@\{(\d+)\}$/i.exec(ref);
  if (reflogAt) {
    const log = state.reflog ?? [];
    return log[log.length - 1 - Number(reflogAt[1])]?.id;
  }
  if (/^[0-9a-f]{4,40}$/i.test(ref)) {
    const matches = state.commits.filter((commit) => commit.id.startsWith(ref.toLowerCase()));
    return matches.length === 1 ? matches[0]!.id : undefined;
  }
  return undefined;
};

// ---- Changes ----

interface Change {
  readonly file: string;
  readonly kind: 'new file' | 'modified' | 'deleted';
}

const changesBetween = (from: Files, to: Files): Change[] =>
  [...new Set([...Object.keys(from), ...Object.keys(to)])]
    .sort()
    .filter((file) => from[file] !== to[file])
    .map((file) => ({
      file,
      kind: from[file] === undefined ? 'new file' : to[file] === undefined ? 'deleted' : 'modified',
    }));

const stagedChanges = (state: GitState) => changesBetween(headTree(state), state.index);

/** The working tree's version of every tracked file (missing when deleted). */
const trackedWork = (state: GitState): Files =>
  Object.fromEntries(
    Object.keys(state.index)
      .filter((file) => file in state.work)
      .map((file) => [file, state.work[file]!]),
  );

/** Files that are not tracked, which switching and resetting leave alone. */
const untrackedWork = (state: GitState): Files =>
  Object.fromEntries(Object.entries(state.work).filter(([file]) => !(file in state.index)));

const unstagedChanges = (state: GitState) => changesBetween(state.index, trackedWork(state));

/** The .gitignore patterns: exact names, folder/ prefixes and * wildcards. */
const ignorePatterns = (state: GitState): RegExp[] =>
  lines(state.work['.gitignore'])
    .map((line) => line.trim())
    .filter((line) => line && !line.startsWith('#'))
    .map((pattern) => {
      const folder = pattern.endsWith('/');
      const body = pattern
        .replace(/^\//, '')
        .replace(/\/$/, '')
        .replace(/[.+^${}()|[\]\\]/g, '\\$&')
        .replace(/\*/g, '[^/]*')
        .replace(/\?/g, '[^/]');
      return new RegExp(folder ? `^(.*/)?${body}/` : `^(.*/)?${body}$`);
    });

/** Whether .gitignore hides a file that is not tracked yet (tracked files are never ignored). */
export const isIgnored = (state: GitState, file: string): boolean =>
  !(file in state.index) && ignorePatterns(state).some((pattern) => pattern.test(file));

const untrackedFiles = (state: GitState) =>
  Object.keys(state.work)
    .filter((file) => !(file in state.index) && !isIgnored(state, file))
    .sort();

const isClean = (state: GitState) =>
  stagedChanges(state).length === 0 && unstagedChanges(state).length === 0;

// ---- Diffs ----

const lines = (text: string | undefined): string[] =>
  text === undefined || text === '' ? [] : text.replace(/\n$/, '').split('\n');

/** A unified diff of one file, line by line (longest common subsequence). */
const fileDiff = (file: string, before: string | undefined, after: string | undefined) => {
  const a = lines(before);
  const b = lines(after);
  const table = Array.from({ length: a.length + 1 }, () => new Array<number>(b.length + 1).fill(0));
  for (let i = a.length - 1; i >= 0; i -= 1)
    for (let j = b.length - 1; j >= 0; j -= 1)
      table[i]![j] =
        a[i] === b[j] ? table[i + 1]![j + 1]! + 1 : Math.max(table[i + 1]![j]!, table[i]![j + 1]!);
  const body: ConsoleLine[] = [];
  let i = 0;
  let j = 0;
  while (i < a.length || j < b.length) {
    if (i < a.length && j < b.length && a[i] === b[j]) {
      body.push(out(` ${a[i]}`));
      i += 1;
      j += 1;
    } else if (j < b.length && (i >= a.length || table[i]![j + 1]! >= table[i + 1]![j]!)) {
      body.push({ kind: 'add', text: `+${b[j]}` });
      j += 1;
    } else {
      body.push({ kind: 'del', text: `-${a[i]}` });
      i += 1;
    }
  }
  return {
    lines: [
      { kind: 'meta', text: `diff --git a/${file} b/${file}` } as ConsoleLine,
      ...(before === undefined
        ? [{ kind: 'meta', text: 'new file mode 100644' } as ConsoleLine]
        : []),
      ...(after === undefined
        ? [{ kind: 'meta', text: 'deleted file mode 100644' } as ConsoleLine]
        : []),
      {
        kind: 'meta',
        text: `--- ${before === undefined ? '/dev/null' : `a/${file}`}`,
      } as ConsoleLine,
      {
        kind: 'meta',
        text: `+++ ${after === undefined ? '/dev/null' : `b/${file}`}`,
      } as ConsoleLine,
      { kind: 'meta', text: `@@ -1,${a.length} +1,${b.length} @@` } as ConsoleLine,
      ...body,
    ],
    added: body.filter((line) => line.kind === 'add').length,
    removed: body.filter((line) => line.kind === 'del').length,
  };
};

const treeDiff = (from: Files, to: Files) => {
  const changes = changesBetween(from, to);
  const parts = changes.map((change) => fileDiff(change.file, from[change.file], to[change.file]));
  return {
    lines: parts.flatMap((part) => part.lines),
    files: changes.length,
    added: parts.reduce((sum, part) => sum + part.added, 0),
    removed: parts.reduce((sum, part) => sum + part.removed, 0),
  };
};

const summary = (files: number, added: number, removed: number): string =>
  [
    ` ${files} file${files === 1 ? '' : 's'} changed`,
    ...(added ? [`${added} insertion${added === 1 ? '' : 's'}(+)`] : []),
    ...(removed ? [`${removed} deletion${removed === 1 ? '' : 's'}(-)`] : []),
  ].join(', ');

// ---- Commands ----

const NOT_A_REPO = 'fatal: not a git repository (or any of the parent directories): .git';

const newCommit = (
  state: GitState,
  message: string,
  tree: Files,
  parents: string[],
  extra: Partial<Pick<Commit, 'reverts' | 'author' | 'at' | 'branch'>> = {},
): Commit => {
  const at = extra.at ?? new Date().toISOString();
  return {
    id: hashOf(
      `${state.commits.length}|${message}|${parents.join(',')}|${at}|${JSON.stringify(tree)}`,
    ),
    parents,
    message,
    tree,
    branch: state.head,
    at,
    ...extra,
  };
};

/** The state without an unfinished merge: it was committed, aborted or reset away. */
const endMerge = (state: GitState): GitState => {
  const next: { -readonly [K in keyof GitState]: GitState[K] } = { ...state };
  delete next.merging;
  return next;
};

/** Records where HEAD moved, as git's reflog does. */
const logHead = (state: GitState, id: string | undefined, text: string): GitState =>
  id ? { ...state, reflog: [...(state.reflog ?? []), { id, text }].slice(-60) } : state;

const addCommit = (state: GitState, commit: Commit, reflog?: string): GitState =>
  logHead(
    {
      ...state,
      commits: [...state.commits, commit],
      branches: { ...state.branches, [state.head]: commit.id },
    },
    commit.id,
    reflog ??
      `commit${commit.parents.length ? '' : ' (initial)'}: ${commit.message.split('\n')[0]}`,
  );

const decorations = (state: GitState, id: string): string => {
  const names = [
    ...Object.entries(state.branches),
    ...Object.entries(state.tracking ?? {}).map(([name, tip]) => [`origin/${name}`, tip] as const),
  ]
    .filter(([, tip]) => tip === id)
    .map(([name]) => name)
    .sort((a, b) => (a === state.head ? -1 : b === state.head ? 1 : a.localeCompare(b)));
  if (!names.length) return '';
  return ` (${names.map((name) => (name === state.head ? `HEAD -> ${name}` : name)).join(', ')})`;
};

const logOrder = (state: GitState, all = false): Commit[] => {
  const tips = all
    ? [...Object.values(state.branches), ...Object.values(state.tracking ?? {})]
    : [headId(state)];
  const seen = new Set(tips.flatMap((tip) => [...ancestors(state, tip)]));
  return [...seen]
    .map((id) => commitById(state, id)!)
    .sort((a, b) => state.commits.indexOf(b) - state.commits.indexOf(a));
};

/** How far the branch is ahead of and behind origin/<branch>, when it tracks one. */
export const aheadBehind = (state: GitState): { ahead: number; behind: number } | undefined => {
  const upstream = state.tracking?.[state.head];
  const local = headId(state);
  if (!upstream || !local) return undefined;
  const mine = ancestors(state, local);
  const theirs = ancestors(state, upstream);
  return {
    ahead: [...mine].filter((id) => !theirs.has(id)).length,
    behind: [...theirs].filter((id) => !mine.has(id)).length,
  };
};

const plural = (count: number, word: string) => `${count} ${word}${count === 1 ? '' : 's'}`;

const upstreamStatus = (state: GitState): ConsoleLine[] => {
  const counts = aheadBehind(state);
  if (!counts) return [];
  const name = `'origin/${state.head}'`;
  if (counts.ahead && counts.behind)
    return [
      out(`Your branch and ${name} have diverged,`),
      out(`and have ${counts.ahead} and ${counts.behind} different commits each, respectively.`),
      out('  (use "git pull" if you want to integrate the remote branch with yours)'),
    ];
  if (counts.ahead)
    return [
      out(`Your branch is ahead of ${name} by ${plural(counts.ahead, 'commit')}.`),
      out('  (use "git push" to publish your local commits)'),
    ];
  if (counts.behind)
    return [
      out(
        `Your branch is behind ${name} by ${plural(counts.behind, 'commit')}, and can be fast-forwarded.`,
      ),
      out('  (use "git pull" to update your local branch)'),
    ];
  return [out(`Your branch is up to date with ${name}.`)];
};

const status = (state: GitState): ConsoleLine[] => {
  const result: ConsoleLine[] = [out(`On branch ${state.head}`), ...upstreamStatus(state)];
  if (!headId(state)) result.push(out(''), out('No commits yet'));
  if (state.merging) {
    const unresolved = state.merging.unresolved;
    result.push(
      out(
        unresolved.length
          ? 'You have unmerged paths.'
          : 'All conflicts fixed but you are still merging.',
      ),
      out(
        unresolved.length
          ? '  (fix conflicts and run "git commit")'
          : '  (use "git commit" to conclude merge)',
      ),
      out('  (use "git merge --abort" to abort the merge)'),
    );
    if (unresolved.length)
      result.push(
        out(''),
        out('Unmerged paths:'),
        out('  (use "git add <file>..." to mark resolution)'),
        ...unresolved.map((file) => ({
          kind: 'del' as const,
          text: `\t${'both modified:'.padEnd(16)}${file}`,
        })),
      );
  }
  const unresolvedSet = new Set(state.merging?.unresolved ?? []);
  const staged = stagedChanges(state).filter((change) => !unresolvedSet.has(change.file));
  const unstaged = unstagedChanges(state).filter((change) => !unresolvedSet.has(change.file));
  const untracked = untrackedFiles(state);
  if (staged.length) {
    result.push(
      out(''),
      out('Changes to be committed:'),
      out(
        headId(state)
          ? '  (use "git restore --staged <file>..." to unstage)'
          : '  (use "git rm --cached <file>..." to unstage)',
      ),
      ...staged.map((change) => ({
        kind: 'add' as const,
        text: `\t${`${change.kind}:`.padEnd(12)}${change.file}`,
      })),
    );
  }
  if (unstaged.length) {
    result.push(
      out(''),
      out('Changes not staged for commit:'),
      out('  (use "git add <file>..." to update what will be committed)'),
      out('  (use "git restore <file>..." to discard changes in working directory)'),
      ...unstaged.map((change) => ({
        kind: 'del' as const,
        text: `\t${`${change.kind}:`.padEnd(12)}${change.file}`,
      })),
    );
  }
  if (untracked.length) {
    result.push(
      out(''),
      out('Untracked files:'),
      out('  (use "git add <file>..." to include in what will be committed)'),
      ...untracked.map((file) => ({ kind: 'del' as const, text: `\t${file}` })),
    );
  }
  if (!staged.length && !unstaged.length) {
    result.push(
      out(''),
      out(
        untracked.length
          ? 'nothing added to commit but untracked files present (use "git add" to track)'
          : headId(state)
            ? 'nothing to commit, working tree clean'
            : 'nothing to commit (create/copy files and use "git add" to track)',
      ),
    );
  } else if (!staged.length) {
    result.push(out(''), out('no changes added to commit (use "git add" and/or "git commit -a")'));
  }
  return result;
};

/** Switching branches moves the working tree to the target's files, keeping untracked files. */
const checkout = (state: GitState, branch: string, created: boolean): GitResult => {
  const target = commitById(state, state.branches[branch])?.tree ?? headTree(state);
  const current = headTree(state);
  const blocked = [...stagedChanges(state), ...unstagedChanges(state)]
    .map((change) => change.file)
    .filter((file) => target[file] !== current[file]);
  if (blocked.length)
    return {
      state,
      ok: false,
      events: [],
      lines: [
        fail('error: Your local changes to the following files would be overwritten by checkout:'),
        ...[...new Set(blocked)].map((file) => fail(`\t${file}`)),
        fail('Please commit your changes or stash them before you switch branches.'),
        fail('Aborting'),
      ],
    };
  const untracked = untrackedWork(state);
  const dirtyWork = Object.fromEntries(
    Object.entries(state.work).filter(
      ([file]) => file in state.index && state.work[file] !== current[file],
    ),
  );
  return {
    state: logHead(
      {
        ...state,
        head: branch,
        index: {
          ...target,
          ...Object.fromEntries(stagedChanges(state).map((c) => [c.file, state.index[c.file]!])),
        },
        work: { ...target, ...untracked, ...dirtyWork },
      },
      state.branches[branch],
      `checkout: moving from ${state.head} to ${branch}`,
    ),
    ok: true,
    events: [],
    lines: [
      out(created ? `Switched to a new branch '${branch}'` : `Switched to branch '${branch}'`),
    ],
  };
};

// ---- Merging and the remote ----

/** A file both sides changed: the differing middle wrapped in git's conflict markers. */
export const conflictText = (
  ours: string | undefined,
  theirs: string | undefined,
  name: string,
): string => {
  const a = lines(ours);
  const b = lines(theirs);
  let start = 0;
  while (start < a.length && start < b.length && a[start] === b[start]) start += 1;
  let end = 0;
  while (
    end < a.length - start &&
    end < b.length - start &&
    a[a.length - 1 - end] === b[b.length - 1 - end]
  )
    end += 1;
  return `${[
    ...a.slice(0, start),
    '<<<<<<< HEAD',
    ...a.slice(start, a.length - end),
    '=======',
    ...b.slice(start, b.length - end),
    `>>>>>>> ${name}`,
    ...a.slice(a.length - end),
  ].join('\n')}\n`;
};

/** Whether a file still has conflict markers in it. */
export const hasConflictMarkers = (text: string | undefined): boolean =>
  !!text && /^(<<<<<<< |=======$|>>>>>>> )/m.test(text);

/** git fetch: learn the server's new commits and move origin/<branch> to where they are. */
const fetchRemote = (state: GitState): { state: GitState; lines: ConsoleLine[] } => {
  const remote = state.remote!;
  const known = new Set(state.commits.map((commit) => commit.id));
  const added = remote.commits.filter((commit) => !known.has(commit.id));
  const tracking: Record<string, string> = { ...state.tracking };
  const updates: ConsoleLine[] = [];
  for (const [branch, tip] of Object.entries(remote.branches)) {
    const before = tracking[branch];
    if (before === tip) continue;
    updates.push(
      out(
        before
          ? `   ${shortId(before)}..${shortId(tip)}  ${branch.padEnd(10)} -> origin/${branch}`
          : ` * [new branch]      ${branch.padEnd(10)} -> origin/${branch}`,
      ),
    );
    tracking[branch] = tip;
  }
  return {
    state: { ...state, commits: [...state.commits, ...added], tracking },
    lines: updates.length ? [out(`From ${remote.url}`), ...updates] : [],
  };
};

/**
 * Merges a commit into the current branch: fast-forward when possible, a merge commit when the
 * two sides changed different files, and a stopped merge with conflict markers when both changed
 * the same file (the learner resolves, adds and commits, or aborts).
 */
const mergeInto = (
  state: GitState,
  theirs: string,
  name: string,
  before: readonly ConsoleLine[],
  reflogLabel: string,
): GitResult => {
  const fail2 = (lines: ConsoleLine[]): GitResult => ({
    state,
    lines: [...before, ...lines],
    ok: false,
    events: [],
  });
  const ours = headId(state);
  if (!isClean(state))
    return fail2([
      fail('error: Your local changes to the following files would be overwritten by merge:'),
      ...[...stagedChanges(state), ...unstagedChanges(state)].map((change) =>
        fail(`\t${change.file}`),
      ),
      fail('Please commit your changes or stash them before you merge.'),
      fail('Aborting'),
    ]);
  if (ours && isAncestor(state, theirs, ours))
    return { state, lines: [...before, out('Already up to date.')], ok: true, events: [] };
  const theirTree = commitById(state, theirs)!.tree;
  if (!ours || isAncestor(state, ours, theirs)) {
    const diff = treeDiff(headTree(state), theirTree);
    return {
      state: logHead(
        {
          ...state,
          branches: { ...state.branches, [state.head]: theirs },
          index: theirTree,
          work: { ...untrackedWork(state), ...theirTree },
        },
        theirs,
        `${reflogLabel}: Fast-forward`,
      ),
      lines: [
        ...before,
        out(`Updating ${shortId(ours ?? theirs)}..${shortId(theirs)}`),
        out('Fast-forward'),
        ...(diff.files ? [out(summary(diff.files, diff.added, diff.removed))] : []),
      ],
      ok: true,
      events: [],
    };
  }
  // A real merge: take each side's change; the same file changed on both sides is a conflict.
  const baseAncestors = ancestors(state, theirs);
  const base = logOrder(state).find((commit) => baseAncestors.has(commit.id));
  const baseTree = base?.tree ?? {};
  const ourTree = headTree(state);
  const merged: Record<string, string> = { ...ourTree };
  const conflicts: string[] = [];
  for (const file of new Set([...Object.keys(ourTree), ...Object.keys(theirTree)])) {
    const oursChanged = ourTree[file] !== baseTree[file];
    const theirsChanged = theirTree[file] !== baseTree[file];
    if (theirsChanged && !oursChanged) {
      if (theirTree[file] === undefined) delete merged[file];
      else merged[file] = theirTree[file]!;
    } else if (theirsChanged && oursChanged && ourTree[file] !== theirTree[file]) {
      conflicts.push(file);
    }
  }
  const label = name.startsWith('origin/')
    ? `remote-tracking branch '${name}'`
    : `branch '${name}'`;
  if (conflicts.length) {
    const work: Record<string, string> = { ...untrackedWork(state), ...merged };
    for (const file of conflicts) work[file] = conflictText(ourTree[file], theirTree[file], name);
    return {
      state: {
        ...state,
        index: merged,
        work,
        merging: { theirs, name, unresolved: conflicts.sort() },
      },
      lines: [
        ...before,
        ...conflicts.flatMap((file) => [
          out(`Auto-merging ${file}`),
          fail(`CONFLICT (content): Merge conflict in ${file}`),
        ]),
        fail('Automatic merge failed; fix conflicts and then commit the result.'),
      ],
      ok: false,
      events: [{ type: 'conflict', files: conflicts }],
    };
  }
  const message = `Merge ${label}${state.head === 'main' ? '' : ` into ${state.head}`}`;
  const commit = newCommit(state, message, merged, [ours, theirs]);
  const diff = treeDiff(ourTree, merged);
  return {
    state: addCommit(
      { ...state, index: merged, work: { ...untrackedWork(state), ...merged } },
      commit,
      `${reflogLabel}: Merge made by the 'ort' strategy.`,
    ),
    lines: [
      ...before,
      out(`Merge made by the 'ort' strategy.`),
      out(summary(diff.files, diff.added, diff.removed)),
    ],
    ok: true,
    events: [],
  };
};

const validBranchName = (name: string) =>
  /^[A-Za-z0-9][A-Za-z0-9._/-]*$/.test(name) && !name.endsWith('/');

const runGit = (state: GitState, args: string[]): GitResult => {
  const [sub, ...rest] = args;
  const done = (next: GitState, lines: ConsoleLine[] = [], events: GitEvent[] = []): GitResult => ({
    state: next,
    lines,
    ok: true,
    events,
  });
  const error = (lines: ConsoleLine[]): GitResult => ({ state, lines, ok: false, events: [] });

  if (!sub || sub === 'help' || sub === '--help')
    return done(state, [
      info('Git commands in the practice repo:'),
      info('  git init · git status · git add <file> · git commit -m "message"'),
      info('  git diff · git diff --staged · git log [--oneline] · git show [commit]'),
      info('  git branch [name] · git switch [-c] <branch> · git checkout [-b] <branch>'),
      info(
        '  git revert [-m 1] <commit> · git merge <branch> [--abort] · git restore [--staged] <file>',
      ),
      info('  git stash [pop | list | drop] · git reflog · git rm [--cached] <file>'),
      info('  git fetch · git pull · git push [-u] [origin <branch>] · git remote -v'),
      info('  git reset --hard <commit> (asks first: it discards work)'),
      info('Files: ls · cat <file> · echo "text" >> <file> · or Edit in the Files card.'),
    ]);

  if (sub === 'init') {
    if (state.initialized)
      return done(state, [
        out(`Reinitialized existing Git repository in /home/you/${FOLDER}/.git/`),
      ]);
    return done({ ...state, initialized: true }, [
      out(`Initialized empty Git repository in /home/you/${FOLDER}/.git/`),
    ]);
  }
  if (!state.initialized) return error([fail(NOT_A_REPO)]);

  const flags = rest.filter((word) => word.startsWith('-'));
  const words = rest.filter((word) => !word.startsWith('-'));

  // An unfinished merge blocks anything that would move HEAD, as in real git.
  if (state.merging && ['switch', 'checkout', 'revert', 'pull', 'stash'].includes(sub))
    return error([
      fail(
        sub === 'pull'
          ? 'error: Pulling is not possible because you have unmerged files.'
          : `error: you need to resolve your current index first`,
      ),
      info("hint: Fix them up in the work tree, and then use 'git add <file>' and 'git commit',"),
      info("hint: or run 'git merge --abort' to go back to before the merge."),
    ]);

  switch (sub) {
    case 'status':
      return done(state, status(state), [{ type: 'status' }]);

    case 'add': {
      if (!rest.length)
        return error([
          info('Nothing specified, nothing added.'),
          info("hint: Maybe you wanted to say 'git add .'?"),
        ]);
      const all = rest.includes('.') || flags.includes('-A') || flags.includes('--all');
      const force = flags.includes('-f') || flags.includes('--force');
      const targets = all
        ? [...new Set([...Object.keys(state.work), ...Object.keys(state.index)])].filter(
            (file) => force || !isIgnored(state, file),
          )
        : words.filter((word) => word !== '.');
      const ignored = all || force ? [] : targets.filter((file) => isIgnored(state, file));
      if (ignored.length)
        return error([
          fail('The following paths are ignored by one of your .gitignore files:'),
          ...ignored.map((file) => fail(file)),
          info('hint: Use -f if you really want to add them.'),
        ]);
      const index = { ...state.index };
      for (const file of targets) {
        if (!(file in state.work) && !(file in state.index))
          return error([fail(`fatal: pathspec '${file}' did not match any files`)]);
        if (file in state.work) index[file] = state.work[file]!;
        else delete index[file];
      }
      const merging = state.merging && {
        ...state.merging,
        unresolved: state.merging.unresolved.filter((file) => !targets.includes(file)),
      };
      return done({ ...state, index, ...(merging ? { merging } : {}) });
    }

    case 'rm': {
      const cached = flags.includes('--cached');
      const file = words[0];
      if (!file) return error([fail('usage: git rm [--cached] <file>')]);
      if (!(file in state.index))
        return error([fail(`fatal: pathspec '${file}' did not match any files`)]);
      const index = { ...state.index };
      delete index[file];
      const work = { ...state.work };
      if (!cached) delete work[file];
      return done({ ...state, index, work }, [out(`rm '${file}'`)]);
    }

    case 'commit': {
      const messageAt = rest.findIndex((word) => word === '-m' || word === '--message');
      const message = messageAt >= 0 ? rest[messageAt + 1] : undefined;
      if (rest.includes('-a') || rest.includes('-am')) {
        // git commit -a stages tracked files first.
        const index = { ...state.index };
        for (const file of Object.keys(index)) {
          if (file in state.work) index[file] = state.work[file]!;
          else delete index[file];
        }
        state = { ...state, index };
      }
      const amMessage = rest.includes('-am') ? rest[rest.indexOf('-am') + 1] : undefined;
      if (state.merging) {
        if (state.merging.unresolved.length)
          return error([
            fail('error: Committing is not possible because you have unmerged files.'),
            info("hint: Fix them up in the work tree, and then use 'git add <file>'"),
            info('hint: as appropriate to mark resolution and make a commit.'),
            fail('fatal: Exiting because of an unresolved conflict.'),
          ]);
        const merge = state.merging;
        const mergeMessage =
          (message ?? amMessage)?.trim() ||
          `Merge ${merge.name.startsWith('origin/') ? `remote-tracking branch '${merge.name}'` : `branch '${merge.name}'`}${state.head === 'main' ? '' : ` into ${state.head}`}`;
        const ours = headId(state)!;
        const commit = newCommit(state, mergeMessage, state.index, [ours, merge.theirs]);
        return done(addCommit(endMerge(state), commit, `commit (merge): ${mergeMessage}`), [
          out(`[${state.head} ${shortId(commit.id)}] ${mergeMessage}`),
        ]);
      }
      const text = (message ?? amMessage)?.trim();
      if (!stagedChanges(state).length) {
        const lines = status(state).filter((line) => line.text !== `On branch ${state.head}`);
        return error([out(`On branch ${state.head}`), ...lines]);
      }
      if (!text)
        return error([
          fail('Aborting commit due to empty commit message.'),
          info('The practice repo has no editor: use git commit -m "your message".'),
        ]);
      const parent = headId(state);
      const commit = newCommit(state, text, state.index, parent ? [parent] : []);
      const diff = treeDiff(headTree(state), state.index);
      return done(addCommit(state, commit), [
        out(`[${state.head}${parent ? '' : ' (root-commit)'} ${shortId(commit.id)}] ${text}`),
        out(summary(diff.files, diff.added, diff.removed)),
      ]);
    }

    case 'diff': {
      const staged = flags.includes('--staged') || flags.includes('--cached');
      const diff = staged
        ? treeDiff(headTree(state), state.index)
        : treeDiff(state.index, trackedWork(state));
      return done(state, diff.lines, [{ type: 'diff', staged }]);
    }

    case 'log': {
      const id = headId(state);
      if (!id)
        return error([
          fail(`fatal: your current branch '${state.head}' does not have any commits yet`),
        ]);
      const limitFlag = rest.find((word) => /^-n?\d+$/.test(word));
      const nAt = rest.indexOf('-n');
      const limit =
        nAt >= 0
          ? Number(rest[nAt + 1])
          : limitFlag
            ? Number(limitFlag.replace(/^-n?/, ''))
            : Infinity;
      const commits = logOrder(state, rest.includes('--all')).slice(
        0,
        Number.isFinite(limit) ? limit : undefined,
      );
      const lines = rest.includes('--oneline')
        ? commits.map((commit) =>
            out(`${shortId(commit.id)}${decorations(state, commit.id)} ${commit.message}`),
          )
        : commits.flatMap((commit, index) => [
            ...(index ? [out('')] : []),
            { kind: 'info' as const, text: `commit ${commit.id}${decorations(state, commit.id)}` },
            ...(commit.parents.length > 1
              ? [out(`Merge: ${commit.parents.map(shortId).join(' ')}`)]
              : []),
            out(`Author: ${commit.author ?? 'You <you@example.com>'}`),
            out(`Date:   ${new Date(commit.at).toString().replace(/ \(.*\)$/, '')}`),
            out(''),
            out(`    ${commit.message}`),
          ]);
      return done(state, lines, [{ type: 'log' }]);
    }

    case 'show': {
      const ref = words[0] ?? 'HEAD';
      const id = resolveRef(state, ref);
      const commit = commitById(state, id);
      if (!commit)
        return error([
          fail(
            `fatal: ambiguous argument '${ref}': unknown revision or path not in the working tree.`,
          ),
        ]);
      const parent = commitById(state, commit.parents[0])?.tree ?? {};
      return done(
        state,
        [
          { kind: 'info', text: `commit ${commit.id}${decorations(state, commit.id)}` },
          ...(commit.parents.length > 1
            ? [out(`Merge: ${commit.parents.map(shortId).join(' ')}`)]
            : []),
          out(`Author: ${commit.author ?? 'You <you@example.com>'}`),
          out(''),
          out(`    ${commit.message}`),
          out(''),
          ...treeDiff(parent, commit.tree).lines,
        ],
        [{ type: 'show', id: commit.id }],
      );
    }

    case 'reflog': {
      const log = state.reflog ?? [];
      if (!log.length) return done(state, [], [{ type: 'reflog' }]);
      return done(
        state,
        [...log].reverse().map((entry, index) => ({
          kind: index === 0 ? ('info' as const) : ('output' as const),
          text: `${shortId(entry.id)}${index === 0 ? decorations(state, entry.id) : ''} HEAD@{${index}}: ${entry.text}`,
        })),
        [{ type: 'reflog' }],
      );
    }

    case 'branch': {
      if (flags.includes('-d') || flags.includes('-D')) {
        const name = words[0];
        if (!name || !state.branches[name])
          return error([fail(`error: branch '${name ?? ''}' not found`)]);
        if (name === state.head)
          return error([
            fail(`error: cannot delete branch '${name}' used by worktree at '/home/you/${FOLDER}'`),
          ]);
        if (!flags.includes('-D') && !isAncestor(state, state.branches[name]!, headId(state)))
          return error([
            fail(`error: the branch '${name}' is not fully merged.`),
            fail(`If you are sure you want to delete it, run 'git branch -D ${name}'.`),
          ]);
        const branches = { ...state.branches };
        const tip = branches[name]!;
        delete branches[name];
        return done({ ...state, branches }, [out(`Deleted branch ${name} (was ${shortId(tip)}).`)]);
      }
      const name = words[0];
      if (!name) {
        const names = Object.keys(state.branches).sort();
        if (!names.includes(state.head)) names.unshift(state.head);
        return done(
          state,
          headId(state)
            ? names.map((branch) =>
                branch === state.head
                  ? { kind: 'add' as const, text: `* ${branch}` }
                  : out(`  ${branch}`),
              )
            : [],
        );
      }
      if (!headId(state)) return error([fail(`fatal: not a valid object name: '${state.head}'`)]);
      if (!validBranchName(name))
        return error([fail(`fatal: '${name}' is not a valid branch name`)]);
      if (state.branches[name])
        return error([fail(`fatal: a branch named '${name}' already exists`)]);
      const start = words[1] ? resolveRef(state, words[1]) : headId(state);
      if (!start) return error([fail(`fatal: not a valid object name: '${words[1]}'`)]);
      return done({ ...state, branches: { ...state.branches, [name]: start } });
    }

    case 'switch':
    case 'checkout': {
      const create = flags.includes(sub === 'switch' ? '-c' : '-b') || flags.includes('--create');
      const name = words[0];
      if (!name) return error([fail(`fatal: missing branch or commit argument`)]);
      if (create) {
        if (!validBranchName(name))
          return error([fail(`fatal: '${name}' is not a valid branch name`)]);
        if (state.branches[name])
          return error([fail(`fatal: a branch named '${name}' already exists`)]);
        if (!headId(state))
          return done({ ...state, head: name }, [out(`Switched to a new branch '${name}'`)]);
        const start = words[1] ? resolveRef(state, words[1]) : headId(state);
        if (!start) return error([fail(`fatal: invalid reference: ${words[1]}`)]);
        const withBranch = { ...state, branches: { ...state.branches, [name]: start } };
        return checkout(withBranch, name, true);
      }
      if (name === state.head) return done(state, [out(`Already on '${name}'`)]);
      // origin/<branch> or a branch only on the server: create the local branch that tracks it.
      const remoteName = name.replace(/^origin\//, '');
      if (!state.branches[remoteName] && state.tracking?.[remoteName]) {
        const withBranch = {
          ...state,
          branches: { ...state.branches, [remoteName]: state.tracking[remoteName]! },
        };
        const result = checkout(withBranch, remoteName, false);
        return result.ok
          ? {
              ...result,
              lines: [
                out(`branch '${remoteName}' set up to track 'origin/${remoteName}'.`),
                ...result.lines,
              ],
            }
          : result;
      }
      if (!state.branches[name] && resolveRef(state, name)) {
        return error([
          fail(`fatal: a branch is expected, got commit '${name}'`),
          info(
            `The practice repo does not do "detached HEAD". To look at that commit: git show ${name}. To work from it: git switch -c <new-branch> ${name}.`,
          ),
        ]);
      }
      if (!state.branches[name]) {
        if (sub === 'checkout' && words[0] && words[0] in state.work)
          return error([info('To throw away changes to a file, use git restore <file>.')]);
        return error([
          fail(
            sub === 'switch'
              ? `fatal: invalid reference: ${name}`
              : `error: pathspec '${name}' did not match any file(s) known to git`,
          ),
        ]);
      }
      return checkout(state, name, false);
    }

    case 'restore': {
      const staged = flags.includes('--staged') || flags.includes('-S');
      const file = words[0];
      if (!file) return error([fail('fatal: you must specify path(s) to restore')]);
      const source = staged ? headTree(state) : state.index;
      if (!(file in source) && !(file in (staged ? state.index : state.work)))
        return error([fail(`error: pathspec '${file}' did not match any file(s) known to git`)]);
      if (staged) {
        const index = { ...state.index };
        if (file in source) index[file] = source[file]!;
        else delete index[file];
        return done({ ...state, index });
      }
      const work = { ...state.work };
      if (file in source) work[file] = source[file]!;
      return done({ ...state, work });
    }

    case 'revert': {
      // -m <n> names the parent to keep when undoing a merge; its number is not a commit.
      const mainlineAt = rest.findIndex((word) => word === '-m' || word === '--mainline');
      const mainline = mainlineAt >= 0 ? Number(rest[mainlineAt + 1]) : undefined;
      const ref = rest.filter(
        (word, index) => !word.startsWith('-') && (mainlineAt < 0 || index !== mainlineAt + 1),
      )[0];
      if (!ref) return error([fail('usage: git revert [-m <parent-number>] <commit>')]);
      const id = resolveRef(state, ref);
      const commit = commitById(state, id);
      if (!commit) return error([fail(`fatal: bad revision '${ref}'`)]);
      if (!isAncestor(state, commit.id, headId(state)))
        return error([fail(`error: commit ${shortId(commit.id)} is not on this branch.`)]);
      if (commit.parents.length > 1 && mainline === undefined)
        return error([
          fail(`error: commit ${commit.id} is a merge but no -m option was given.`),
          fail('fatal: revert failed'),
        ]);
      if (commit.parents.length < 2 && mainline !== undefined)
        return error([
          fail(`error: mainline was specified but commit ${commit.id} is not a merge.`),
          fail('fatal: revert failed'),
        ]);
      if (mainline !== undefined && !commit.parents[mainline - 1])
        return error([
          fail(`error: commit ${commit.id} does not have parent ${rest[mainlineAt + 1] ?? ''}`),
          fail('fatal: revert failed'),
        ]);
      if (!isClean(state))
        return error([
          fail('error: your local changes would be overwritten by revert.'),
          info('hint: commit your changes or stash them to proceed.'),
          fail('fatal: revert failed'),
        ]);
      const parentTree = commitById(state, commit.parents[(mainline ?? 1) - 1])?.tree ?? {};
      const current = headTree(state);
      const tree: Record<string, string> = { ...current };
      for (const change of changesBetween(parentTree, commit.tree)) {
        if (current[change.file] !== commit.tree[change.file])
          return error([
            fail(`error: could not revert ${shortId(commit.id)}... ${commit.message}`),
            info(
              `hint: ${change.file} changed again after that commit, so the practice repo cannot undo it cleanly. Revert the later commit first.`,
            ),
          ]);
        if (parentTree[change.file] === undefined) delete tree[change.file];
        else tree[change.file] = parentTree[change.file]!;
      }
      const message = `Revert "${commit.message}"`;
      const revert = newCommit(state, message, tree, [headId(state)!], { reverts: commit.id });
      const diff = treeDiff(current, tree);
      const next = addCommit(
        { ...state, index: tree, work: { ...untrackedWork(state), ...tree } },
        revert,
        `revert: ${message}`,
      );
      return done(next, [
        out(`[${state.head} ${shortId(revert.id)}] ${message}`),
        out(summary(diff.files, diff.added, diff.removed)),
      ]);
    }

    case 'merge': {
      if (flags.includes('--abort')) {
        if (!state.merging)
          return error([fail('fatal: There is no merge to abort (MERGE_HEAD missing).')]);
        const tree = headTree(state);
        return {
          state: { ...endMerge(state), index: tree, work: { ...untrackedWork(state), ...tree } },
          lines: [],
          ok: true,
          events: [{ type: 'abort' }],
        };
      }
      if (state.merging)
        return error([
          fail('error: Merging is not possible because you have unmerged files.'),
          fail('fatal: You have not concluded your merge (MERGE_HEAD exists).'),
        ]);
      const name = words[0];
      if (!name) return error([fail('fatal: No remote for the current branch.')]);
      const theirs = resolveRef(state, name);
      if (!theirs) return error([fail(`merge: ${name} - not something we can merge`)]);
      return mergeInto(state, theirs, name, [], `merge ${name}`);
    }

    case 'reset': {
      if (!flags.includes('--hard'))
        return error([
          info('The practice repo only has git reset --hard, and it asks first.'),
          info('To unstage a file, use git restore --staged <file>.'),
        ]);
      const ref = words[0] ?? 'HEAD';
      const id = resolveRef(state, ref);
      if (!id)
        return error([
          fail(
            `fatal: ambiguous argument '${ref}': unknown revision or path not in the working tree.`,
          ),
        ]);
      return {
        state,
        ok: true,
        events: [],
        pending: { target: id },
        lines: [
          {
            kind: 'error',
            text: 'Careful: git reset --hard throws away uncommitted work and moves the branch back, dropping later commits from its history.',
          },
          out(`Reset ${state.head} to ${shortId(id)}? Prefer git revert to undo a commit safely.`),
        ],
      };
    }

    case 'remote': {
      if (!state.remote) return done(state, []);
      return done(
        state,
        flags.includes('-v')
          ? [out(`origin\t${state.remote.url} (fetch)`), out(`origin\t${state.remote.url} (push)`)]
          : [out('origin')],
      );
    }

    case 'fetch': {
      if (!state.remote) return error([fail('fatal: No remote repository specified.')]);
      const result = fetchRemote(state);
      return done(result.state, result.lines, [{ type: 'fetch' }]);
    }

    case 'pull': {
      if (!state.remote) return error([fail('fatal: No remote repository specified.')]);
      if (!state.remote.branches[state.head])
        return error([
          fail('There is no tracking information for the current branch.'),
          info(`hint: push it first: git push -u origin ${state.head}`),
        ]);
      const fetched = fetchRemote(state);
      const merged = mergeInto(
        fetched.state,
        fetched.state.tracking![state.head]!,
        `origin/${state.head}`,
        fetched.lines,
        'pull',
      );
      return { ...merged, events: [{ type: 'fetch' }, ...merged.events] };
    }

    case 'push': {
      if (!state.remote)
        return error([
          fail('fatal: No configured push destination.'),
          info('The practice repo has no remote. Pushing to GitHub is optional in this lesson.'),
        ]);
      const force = flags.some((flag) => ['-f', '--force'].includes(flag));
      const lease = flags.some((flag) => flag.startsWith('--force-with-lease'));
      const explicit = words[0] === 'origin' ? words[1] : undefined;
      const branch = explicit ?? state.head;
      const tip = state.branches[branch];
      if (!tip) return error([fail(`error: src refspec ${branch} does not match any`)]);
      const upstream = flags.some((flag) => flag === '-u' || flag === '--set-upstream');
      if (!explicit && !upstream && !state.remote.branches[branch])
        return error([
          fail(`fatal: The current branch ${branch} has no upstream branch.`),
          fail('To push the current branch and set the remote as upstream, use'),
          out(''),
          out(`    git push --set-upstream origin ${branch}`),
        ]);
      const theirs = state.remote.branches[branch];
      const url = state.remote.url;
      if (theirs === tip) return done(state, [out('Everything up-to-date')]);
      const fastForward = !theirs || isAncestor(state, theirs, tip);
      const known = !theirs || state.commits.some((commit) => commit.id === theirs);
      const staleLease = lease && theirs !== state.tracking?.[branch];
      if ((!fastForward && !force && !lease) || staleLease)
        return {
          state,
          ok: false,
          events: [{ type: 'push-rejected', branch }],
          lines: [
            out(`To ${url}`),
            fail(
              ` ! [rejected]        ${branch} -> ${branch} (${staleLease ? 'stale info' : known ? 'non-fast-forward' : 'fetch first'})`,
            ),
            fail(`error: failed to push some refs to '${url}'`),
            ...(known && !staleLease
              ? [
                  info(
                    'hint: Updates were rejected because the tip of your current branch is behind',
                  ),
                  info(
                    'hint: its remote counterpart. If you want to integrate the remote changes,',
                  ),
                  info("hint: use 'git pull' before pushing again."),
                ]
              : [
                  info(
                    'hint: Updates were rejected because the remote contains work that you do not',
                  ),
                  info(
                    'hint: have locally. This is usually caused by another repository pushing to',
                  ),
                  info('hint: the same ref. If you want to integrate the remote changes, use'),
                  info("hint: 'git pull' before pushing again."),
                ]),
          ],
        };
      const sent = new Set(state.remote.commits.map((commit) => commit.id));
      const reachable = ancestors(state, tip);
      const next: GitState = {
        ...state,
        remote: {
          ...state.remote,
          branches: { ...state.remote.branches, [branch]: tip },
          commits: [
            ...state.remote.commits,
            ...state.commits.filter((commit) => reachable.has(commit.id) && !sent.has(commit.id)),
          ],
        },
        tracking: { ...state.tracking, [branch]: tip },
      };
      return done(
        next,
        [
          out(`To ${url}`),
          out(
            theirs
              ? `${fastForward ? '   ' : ' + '}${shortId(theirs)}${fastForward ? '..' : '...'}${shortId(tip)}  ${branch} -> ${branch}${fastForward ? '' : ' (forced update)'}`
              : ` * [new branch]      ${branch} -> ${branch}`,
          ),
          ...(upstream ? [out(`branch '${branch}' set up to track 'origin/${branch}'.`)] : []),
        ],
        [{ type: 'push', branch, forced: !fastForward }],
      );
    }

    case 'clone':
      return error([info('The practice repo is already on your computer: no need to clone it.')]);

    case 'stash': {
      const action = words[0] ?? 'push';
      const stash = state.stash ?? [];
      if (action === 'list')
        return done(
          state,
          [...stash].reverse().map((entry, index) => out(`stash@{${index}}: ${entry.message}`)),
        );
      if (action === 'pop' || action === 'apply' || action === 'drop') {
        const entry = stash[stash.length - 1];
        if (!entry) return error([fail('error: No stash entries found.')]);
        const dropped = stash.slice(0, -1);
        if (action === 'drop')
          return done({ ...state, stash: dropped }, [out(`Dropped refs/stash@{0}`)]);
        const current = headTree(state);
        const changed = Object.keys({ ...entry.base, ...entry.work }).filter(
          (file) => entry.base[file] !== entry.work[file],
        );
        const blocked = changed.filter((file) => state.work[file] !== current[file]);
        if (blocked.length)
          return error([
            fail('error: Your local changes to the following files would be overwritten by merge:'),
            ...blocked.map((file) => fail(`\t${file}`)),
            fail('Please commit your changes or stash them before you merge.'),
            fail('Aborting'),
          ]);
        const clash = changed.filter((file) => current[file] !== entry.base[file]);
        if (clash.length)
          return error([
            fail(`CONFLICT (content): Merge conflict in ${clash[0]}`),
            info(
              `The practice repo kept your stash: ${clash.join(', ')} also changed on this branch. Commit there first, or pop it on the branch you stashed from.`,
            ),
          ]);
        const work = { ...state.work };
        const index = { ...state.index };
        for (const file of changed) {
          if (entry.work[file] === undefined) delete work[file];
          else work[file] = entry.work[file]!;
          // A new file that was staged when stashed stays tracked.
          if (!(file in index) && entry.work[file] !== undefined) index[file] = entry.work[file]!;
        }
        const next = { ...state, work, index, stash: action === 'pop' ? dropped : stash };
        return done(next, [
          ...status(next),
          ...(action === 'pop' ? [out(`Dropped refs/stash@{0}`)] : []),
        ]);
      }
      if (action !== 'push' && action !== 'save')
        return error([fail(`error: unknown subcommand: ${action}`)]);
      const tracked = trackedWork(state);
      if (isClean(state)) return done(state, [out('No local changes to save')]);
      const base = headTree(state);
      const id = headId(state);
      const head = commitById(state, id);
      const messageAt = rest.indexOf('-m');
      const label = messageAt >= 0 ? rest[messageAt + 1] : undefined;
      const message = label
        ? `On ${state.head}: ${label}`
        : `WIP on ${state.head}: ${id ? `${shortId(id)} ${head?.message ?? ''}` : ''}`;
      const next = {
        ...state,
        index: base,
        work: { ...untrackedWork(state), ...base },
        stash: [...stash, { message, base, work: { ...state.index, ...tracked } }],
      };
      // Files deleted in the working tree are missing from tracked: record them as deleted.
      const entry = next.stash[next.stash.length - 1]!;
      const deleted = Object.keys(state.index).filter((file) => !(file in state.work));
      const work: Record<string, string> = { ...entry.work };
      for (const file of deleted) delete work[file];
      return done({ ...next, stash: [...stash, { ...entry, work }] }, [
        out(`Saved working directory and index state ${message}`),
      ]);
    }

    default:
      return error([fail(`git: '${sub}' is not a git command. See 'git --help'.`)]);
  }
};

/** Runs one line typed in the Git Playground: git commands and a few file commands. */
export const runGitCommand = (state: GitState, line: string): GitResult => {
  const parsed = parseCommandLine(line);
  const [command, ...args] = parsed.words;
  const done = (next: GitState, lines: ConsoleLine[] = []): GitResult => ({
    state: next,
    lines,
    ok: true,
    events: [],
  });
  const error = (lines: ConsoleLine[]): GitResult => ({ state, lines, ok: false, events: [] });
  if (!command) return done(state);
  switch (command) {
    case 'git':
      return runGit(state, args);
    case 'ls':
      return done(
        state,
        Object.keys(state.work).length ? [out(Object.keys(state.work).sort().join('  '))] : [],
      );
    case 'pwd':
      return done(state, [out(`/home/you/${FOLDER}`)]);
    case 'cat': {
      const file = args[0];
      if (!file) return error([]);
      if (!(file in state.work)) return error([fail(`cat: ${file}: No such file or directory`)]);
      return done(state, lines(state.work[file]).map(out));
    }
    case 'echo': {
      const text = args.join(' ');
      if (!parsed.redirect) return done(state, [out(text)]);
      const target = parsed.redirect.target;
      if (!/^[\w.-]+$/.test(target))
        return error([fail(`bash: ${target}: the practice repo only has files in this folder`)]);
      const previous = parsed.redirect.append ? (state.work[target] ?? '') : '';
      const base = previous && !previous.endsWith('\n') ? `${previous}\n` : previous;
      return done({ ...state, work: { ...state.work, [target]: `${base}${text}\n` } });
    }
    case 'touch': {
      const file = args[0];
      if (!file) return error([fail('touch: missing file operand')]);
      return done(file in state.work ? state : { ...state, work: { ...state.work, [file]: '' } });
    }
    case 'rm': {
      const file = args.find((word) => !word.startsWith('-'));
      if (!file || !(file in state.work))
        return error([fail(`rm: cannot remove '${file ?? ''}': No such file or directory`)]);
      const work = { ...state.work };
      delete work[file];
      return done({ ...state, work });
    }
    case 'clear':
      return { state, lines: [], ok: true, events: [], clear: true };
    case 'help':
      return runGit(state, ['help']);
    case 'nano':
    case 'vim':
    case 'vi':
    case 'code':
    case 'notepad':
      return error([info(`To edit a file, use Edit in the Files card (or echo "text" >> file).`)]);
    default:
      return error([fail(`bash: ${command}: command not found`)]);
  }
};

/** The answer to git reset --hard: only yes discards work. */
export const answerReset = (state: GitState, pending: PendingReset, answer: string): GitResult => {
  if (!/^(y|yes)$/i.test(answer.trim()))
    return { state, lines: [info('Reset cancelled. Nothing was changed.')], ok: true, events: [] };
  const tree = commitById(state, pending.target)?.tree ?? {};
  const untracked = untrackedWork(state);
  const commit = commitById(state, pending.target)!;
  // A hard reset also ends an unfinished merge.
  return {
    state: logHead(
      {
        ...endMerge(state),
        branches: { ...state.branches, [state.head]: pending.target },
        index: tree,
        work: { ...tree, ...untracked },
      },
      pending.target,
      `reset: moving to ${shortId(pending.target)}`,
    ),
    lines: [out(`HEAD is now at ${shortId(commit.id)} ${commit.message}`)],
    ok: true,
    events: [],
  };
};

/** Saves a file edited in the Files card, as an editor would. */
export const editFile = (state: GitState, file: string, content: string): GitState => ({
  ...state,
  work: {
    ...state.work,
    [file]: content.endsWith('\n') || content === '' ? content : `${content}\n`,
  },
});

/** Each file's state for the Files card: untracked, modified, staged or clean. */
export type FileStatus = 'conflict' | 'ignored' | 'untracked' | 'modified' | 'staged' | 'clean';

export const fileStatuses = (state: GitState): { file: string; status: FileStatus }[] => {
  const staged = new Set(stagedChanges(state).map((change) => change.file));
  const unstaged = new Set(unstagedChanges(state).map((change) => change.file));
  const unresolved = new Set(state.merging?.unresolved ?? []);
  return Object.keys(state.work)
    .sort()
    .map((file) => ({
      file,
      status: unresolved.has(file)
        ? 'conflict'
        : state.initialized && isIgnored(state, file)
          ? 'ignored'
          : !state.initialized || !(file in state.index)
            ? 'untracked'
            : unstaged.has(file)
              ? 'modified'
              : staged.has(file)
                ? 'staged'
                : 'clean',
    }));
};

const isFiles = (value: unknown): value is Files =>
  !!value &&
  typeof value === 'object' &&
  Object.values(value).every((text) => typeof text === 'string');

/** Reads the saved repository, starting fresh when it is missing or broken. */
export const readGitState = (
  raw: string | undefined,
  fresh: () => GitState = initialGitState,
): GitState => {
  if (!raw) return fresh();
  try {
    const value = JSON.parse(raw) as Partial<GitState>;
    if (
      typeof value.initialized === 'boolean' &&
      isFiles(value.work) &&
      isFiles(value.index) &&
      Array.isArray(value.commits) &&
      value.commits.every(
        (commit) =>
          commit &&
          typeof commit.id === 'string' &&
          Array.isArray(commit.parents) &&
          typeof commit.message === 'string' &&
          isFiles(commit.tree) &&
          typeof commit.branch === 'string',
      ) &&
      value.branches &&
      typeof value.branches === 'object' &&
      typeof value.head === 'string'
    )
      return value as GitState;
  } catch {
    // Fall through.
  }
  return fresh();
};

// ---- Building a case's repository ----

/** A file change for seeding: new text, or null to delete the file. */
export type FileChanges = Readonly<Record<string, string | null>>;

const applyChanges = (tree: Files, changes: FileChanges): Files => {
  const next: Record<string, string> = { ...tree };
  for (const [file, text] of Object.entries(changes)) {
    if (text === null) delete next[file];
    else next[file] = text;
  }
  return next;
};

/**
 * Adds a commit to a branch while building a case (the branch need not be checked out), with a
 * fixed date so the case looks the same every time. A second parent makes it a merge commit.
 */
export const seedCommit = (
  state: GitState,
  branch: string,
  message: string,
  changes: FileChanges,
  options: { author?: string; at?: string; mergeOf?: string; from?: string } = {},
): GitState => {
  const parent = options.from ?? state.branches[branch];
  const tree = applyChanges(
    options.mergeOf
      ? { ...commitById(state, parent)?.tree, ...commitById(state, options.mergeOf)?.tree }
      : (commitById(state, parent)?.tree ?? {}),
    changes,
  );
  const commit = newCommit(
    state,
    message,
    tree,
    [...(parent ? [parent] : []), ...(options.mergeOf ? [options.mergeOf] : [])],
    {
      branch,
      at:
        options.at ??
        `2026-12-0${Math.min(1 + Math.floor(state.commits.length / 3), 6)}T10:${String(10 + state.commits.length).padStart(2, '0')}:00.000Z`,
      ...(options.author ? { author: options.author } : {}),
    },
  );
  const next: GitState = {
    ...state,
    commits: [...state.commits, commit],
    branches: { ...state.branches, [branch]: commit.id },
  };
  return logHead(
    branch === state.head
      ? { ...next, index: tree, work: { ...untrackedWork(state), ...tree } }
      : next,
    commit.id,
    `commit${parent ? '' : ' (initial)'}: ${message}`,
  );
};

/** Puts the case's history on a pretend server, as if the learner had cloned it. */
export const seedRemote = (state: GitState, url: string): GitState => ({
  ...state,
  remote: { url, branches: { ...state.branches }, commits: state.commits },
  tracking: { ...state.branches },
});

export const TEAMMATE = 'Sam Rivera <sam@team.example>';

/** A teammate pushes a commit to the server: the learner only sees it after fetch or pull. */
export const teammatePush = (
  state: GitState,
  branch: string,
  message: string,
  changes: FileChanges,
): GitState => {
  const remote = state.remote;
  if (!remote) return state;
  const parent = remote.branches[branch];
  const known = [...state.commits, ...remote.commits];
  const tree = applyChanges(known.find((commit) => commit.id === parent)?.tree ?? {}, changes);
  const commit = newCommit({ ...state, commits: known }, message, tree, parent ? [parent] : [], {
    branch,
    author: TEAMMATE,
  });
  return {
    ...state,
    remote: {
      ...remote,
      branches: { ...remote.branches, [branch]: commit.id },
      commits: [...remote.commits, commit],
    },
  };
};
