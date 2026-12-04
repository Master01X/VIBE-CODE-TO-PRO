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
}

export interface GitState {
  readonly initialized: boolean;
  readonly work: Files;
  readonly index: Files;
  readonly commits: readonly Commit[];
  readonly branches: Readonly<Record<string, string>>;
  /** The current branch (it may have no commits yet). */
  readonly head: string;
}

export type GitEvent =
  | { readonly type: 'status' }
  | { readonly type: 'log' }
  | { readonly type: 'diff'; readonly staged: boolean };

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

const untrackedFiles = (state: GitState) =>
  Object.keys(state.work)
    .filter((file) => !(file in state.index))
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
  extra: Partial<Pick<Commit, 'reverts'>> = {},
): Commit => {
  const at = new Date().toISOString();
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

const addCommit = (state: GitState, commit: Commit): GitState => ({
  ...state,
  commits: [...state.commits, commit],
  branches: { ...state.branches, [state.head]: commit.id },
});

const decorations = (state: GitState, id: string): string => {
  const names = Object.entries(state.branches)
    .filter(([, tip]) => tip === id)
    .map(([name]) => name)
    .sort((a, b) => (a === state.head ? -1 : b === state.head ? 1 : a.localeCompare(b)));
  if (!names.length) return '';
  return ` (${names.map((name) => (name === state.head ? `HEAD -> ${name}` : name)).join(', ')})`;
};

const logOrder = (state: GitState): Commit[] =>
  [...ancestors(state, headId(state))]
    .map((id) => commitById(state, id)!)
    .sort((a, b) => state.commits.indexOf(b) - state.commits.indexOf(a));

const status = (state: GitState): ConsoleLine[] => {
  const result: ConsoleLine[] = [out(`On branch ${state.head}`)];
  if (!headId(state)) result.push(out(''), out('No commits yet'));
  const staged = stagedChanges(state);
  const unstaged = unstagedChanges(state);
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
    state: {
      ...state,
      head: branch,
      index: {
        ...target,
        ...Object.fromEntries(stagedChanges(state).map((c) => [c.file, state.index[c.file]!])),
      },
      work: { ...target, ...untracked, ...dirtyWork },
    },
    ok: true,
    events: [],
    lines: [
      out(created ? `Switched to a new branch '${branch}'` : `Switched to branch '${branch}'`),
    ],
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
      info('  git revert <commit> · git merge <branch> · git restore [--staged] <file>'),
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
      const targets = all
        ? [...new Set([...Object.keys(state.work), ...Object.keys(state.index)])]
        : words;
      const index = { ...state.index };
      for (const file of targets) {
        if (!(file in state.work) && !(file in state.index))
          return error([fail(`fatal: pathspec '${file}' did not match any files`)]);
        if (file in state.work) index[file] = state.work[file]!;
        else delete index[file];
      }
      return done({ ...state, index });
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
      const commits = logOrder(state).slice(0, Number.isFinite(limit) ? limit : undefined);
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
            out('Author: You <you@example.com>'),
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
      return done(state, [
        { kind: 'info', text: `commit ${commit.id}${decorations(state, commit.id)}` },
        out('Author: You <you@example.com>'),
        out(''),
        out(`    ${commit.message}`),
        out(''),
        ...treeDiff(parent, commit.tree).lines,
      ]);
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
      return done({ ...state, branches: { ...state.branches, [name]: headId(state)! } });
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
        const withBranch = { ...state, branches: { ...state.branches, [name]: headId(state)! } };
        return checkout(withBranch, name, true);
      }
      if (name === state.head) return done(state, [out(`Already on '${name}'`)]);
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
      const ref = words[0];
      if (!ref) return error([fail('usage: git revert <commit>')]);
      const id = resolveRef(state, ref);
      const commit = commitById(state, id);
      if (!commit) return error([fail(`fatal: bad revision '${ref}'`)]);
      if (!isAncestor(state, commit.id, headId(state)))
        return error([fail(`error: commit ${shortId(commit.id)} is not on this branch.`)]);
      if (commit.parents.length > 1)
        return error([
          fail(`error: commit ${commit.id} is a merge but no -m option was given.`),
          fail('fatal: revert failed'),
        ]);
      if (!isClean(state))
        return error([
          fail('error: your local changes would be overwritten by revert.'),
          info('hint: commit your changes or stash them to proceed.'),
          fail('fatal: revert failed'),
        ]);
      const parentTree = commitById(state, commit.parents[0])?.tree ?? {};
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
      );
      return done(next, [
        out(`[${state.head} ${shortId(revert.id)}] ${message}`),
        out(summary(diff.files, diff.added, diff.removed)),
      ]);
    }

    case 'merge': {
      const name = words[0];
      if (!name) return error([fail('fatal: No remote for the current branch.')]);
      const theirs = resolveRef(state, name);
      if (!theirs) return error([fail(`merge: ${name} - not something we can merge`)]);
      const ours = headId(state);
      if (!isClean(state))
        return error([
          fail('error: Your local changes would be overwritten by merge.'),
          fail('Please commit your changes or stash them before you merge.'),
          fail('Aborting'),
        ]);
      if (ours && isAncestor(state, theirs, ours)) return done(state, [out('Already up to date.')]);
      const theirTree = commitById(state, theirs)!.tree;
      if (!ours || isAncestor(state, ours, theirs)) {
        const diff = treeDiff(headTree(state), theirTree);
        return done(
          {
            ...state,
            branches: { ...state.branches, [state.head]: theirs },
            index: theirTree,
            work: { ...untrackedWork(state), ...theirTree },
          },
          [
            out(`Updating ${shortId(ours ?? theirs)}..${shortId(theirs)}`),
            out('Fast-forward'),
            ...(diff.files ? [out(summary(diff.files, diff.added, diff.removed))] : []),
          ],
        );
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
      if (conflicts.length)
        return error([
          ...conflicts.map((file) => fail(`CONFLICT (content): Merge conflict in ${file}`)),
          fail('Automatic merge failed; fix conflicts and then commit the result.'),
          info(
            'The practice repo cancelled this merge so nothing is half-done. Conflicts are practised in a later lesson.',
          ),
        ]);
      const message = `Merge branch '${name}'${state.head === 'main' ? '' : ` into ${state.head}`}`;
      const commit = newCommit(state, message, merged, [ours, theirs]);
      const diff = treeDiff(ourTree, merged);
      return done(
        addCommit(
          { ...state, index: merged, work: { ...untrackedWork(state), ...merged } },
          commit,
        ),
        [
          out(`Merge made by the 'ort' strategy.`),
          out(summary(diff.files, diff.added, diff.removed)),
        ],
      );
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

    case 'push':
      return error([
        fail('fatal: No configured push destination.'),
        info('The practice repo has no remote. Pushing to GitHub is optional in this lesson.'),
      ]);
    case 'pull':
    case 'fetch':
      return error([fail('fatal: No remote repository specified.')]);
    case 'remote':
    case 'clone':
      return error([info('The practice repo is local only: it has no remote.')]);
    case 'stash':
      return error([
        info(
          'Stash is not in the practice repo yet. Commit your change, or git restore <file> to discard it.',
        ),
      ]);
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
  return {
    state: {
      ...state,
      branches: { ...state.branches, [state.head]: pending.target },
      index: tree,
      work: { ...tree, ...untracked },
    },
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
export const fileStatuses = (
  state: GitState,
): { file: string; status: 'untracked' | 'modified' | 'staged' | 'clean' }[] => {
  const staged = new Set(stagedChanges(state).map((change) => change.file));
  const unstaged = new Set(unstagedChanges(state).map((change) => change.file));
  return Object.keys(state.work)
    .sort()
    .map((file) => ({
      file,
      status:
        !state.initialized || !(file in state.index)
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
export const readGitState = (raw: string | undefined): GitState => {
  if (!raw) return initialGitState();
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
  return initialGitState();
};
