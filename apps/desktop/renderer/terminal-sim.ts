/**
 * The Terminal Sandbox's practice shell: a pretend home folder and the everyday commands of
 * PowerShell and Bash, with their real names, output and error messages. Nothing here touches
 * the disk or runs a process; every command only changes this in-memory state.
 */

export type Shell = 'powershell' | 'bash';

export interface FsFile {
  readonly type: 'file';
  readonly content: string;
  readonly at: string;
  readonly exec?: boolean;
}

export interface FsDir {
  readonly type: 'dir';
  readonly children: Readonly<Record<string, FsNode>>;
  readonly at: string;
}

export type FsNode = FsFile | FsDir;

/** The working folder is a path below the home folder: [] is home, ['Documents'] is inside it. */
export interface TerminalState {
  readonly shell: Shell;
  readonly home: FsDir;
  readonly cwd: readonly string[];
}

export type LineKind = 'input' | 'output' | 'error' | 'info' | 'success';

export interface TermLine {
  readonly kind: LineKind;
  readonly text: string;
}

/** What a command did, for the missions to check. */
export type TermEvent =
  | { readonly type: 'pwd' }
  | { readonly type: 'list'; readonly path: readonly string[] }
  | { readonly type: 'read'; readonly path: readonly string[] }
  | { readonly type: 'script'; readonly path: readonly string[]; readonly output: string }
  | { readonly type: 'search'; readonly pattern: string; readonly files: readonly string[] };

/** A recursive delete waiting for the learner's yes or no. */
export interface PendingDelete {
  readonly path: readonly string[];
}

export interface RunResult {
  readonly state: TerminalState;
  readonly lines: readonly TermLine[];
  readonly ok: boolean;
  readonly events: readonly TermEvent[];
  readonly pending?: PendingDelete;
  readonly clear?: boolean;
}

const USER = 'you';
const PS_HOME = `C:\\Users\\${USER}`;
const BASH_HOME = `/home/${USER}`;
const SCRIPT_DEPTH_LIMIT = 1;

const now = (): string => new Date().toISOString();

const file = (content: string, at: string): FsFile => ({ type: 'file', content, at });
const dir = (children: Record<string, FsNode>, at: string): FsDir => ({
  type: 'dir',
  children,
  at,
});

/** A folder written as nested objects: a string is a file's content, an object a folder. */
export interface TreeSpec {
  readonly [name: string]: string | TreeSpec;
}

export const buildHome = (tree: TreeSpec, at: string = now()): FsDir =>
  dir(
    Object.fromEntries(
      Object.entries(tree).map(([name, value]) => [
        name,
        typeof value === 'string' ? file(value, at) : buildHome(value, at),
      ]),
    ),
    at,
  );

/** The first practice world: what a new learner's machine roughly looks like. */
export const STARTER_HOME: TreeSpec = {
  Desktop: {},
  Documents: {
    'notes.txt': 'Ideas for my first app:\n- a habit tracker\n',
    'old-test': {
      'draft.txt': 'An old experiment. Safe to delete.\n',
      'scratch.txt': 'More old notes.\n',
    },
    Projects: {},
  },
  Downloads: {},
};

/** A fresh shell over a home folder (the starter world unless a case brings its own). */
export const initialTerminalState = (
  shell: Shell = 'powershell',
  tree: TreeSpec = STARTER_HOME,
  cwd: readonly string[] = [],
): TerminalState => ({ shell, cwd, home: buildHome(tree) });

// ---- Paths ----

const caseless = (shell: Shell): boolean => shell === 'powershell';

const findName = (folder: FsDir, name: string, shell: Shell): string | undefined => {
  if (name in folder.children) return name;
  if (!caseless(shell)) return undefined;
  const lower = name.toLowerCase();
  return Object.keys(folder.children).find((key) => key.toLowerCase() === lower);
};

export const nodeAt = (home: FsDir, path: readonly string[]): FsNode | undefined => {
  let node: FsNode = home;
  for (const part of path) {
    if (node.type !== 'dir') return undefined;
    const next: FsNode | undefined = node.children[part];
    if (!next) return undefined;
    node = next;
  }
  return node;
};

/** The display path of a folder or file, in the shell's own style. */
export const displayPath = (shell: Shell, path: readonly string[]): string =>
  shell === 'powershell' ? [PS_HOME, ...path].join('\\') : [BASH_HOME, ...path].join('/');

export const promptFor = (state: TerminalState): string =>
  state.shell === 'powershell'
    ? `PS ${displayPath('powershell', state.cwd)}> `
    : `${USER}@vibely:${state.cwd.length ? `~/${state.cwd.join('/')}` : '~'}$ `;

type Resolved = { readonly kind: 'ok'; readonly path: string[] } | { readonly kind: 'outside' };

/**
 * Resolves a typed path against the working folder, matching existing names the way the shell
 * does (any case in PowerShell). Paths that leave the home folder are refused.
 */
const resolvePath = (state: TerminalState, raw: string): Resolved => {
  const { shell } = state;
  let text = raw.trim();
  let base: string[] = [...state.cwd];
  const psHome = /^c:[\\/]users[\\/]you(?=$|[\\/])/i;
  if (text === '~' || text.startsWith('~/') || text.startsWith('~\\')) {
    base = [];
    text = text.slice(1);
  } else if (shell === 'powershell' && psHome.test(text)) {
    base = [];
    text = text.replace(psHome, '');
  } else if (shell === 'bash' && (text === BASH_HOME || text.startsWith(`${BASH_HOME}/`))) {
    base = [];
    text = text.slice(BASH_HOME.length);
  } else if (/^([a-z]:)?[\\/]/i.test(text)) {
    return { kind: 'outside' };
  }
  const parts = text.split(shell === 'powershell' ? /[\\/]+/ : /\/+/).filter(Boolean);
  const path = base;
  for (const part of parts) {
    if (part === '.') continue;
    if (part === '..') {
      if (path.length === 0) return { kind: 'outside' };
      path.pop();
      continue;
    }
    const parent = nodeAt(state.home, path);
    const existing = parent?.type === 'dir' ? findName(parent, part, shell) : undefined;
    path.push(existing ?? part);
  }
  return { kind: 'ok', path };
};

// ---- Updating the tree (immutably) ----

const updateAt = (
  folder: FsDir,
  path: readonly string[],
  change: (parent: FsDir, name: string) => FsDir,
): FsDir => {
  const [head, ...rest] = path;
  if (head === undefined) return folder;
  if (rest.length === 0) return change(folder, head);
  const child = folder.children[head];
  if (!child || child.type !== 'dir') return folder;
  return { ...folder, children: { ...folder.children, [head]: updateAt(child, rest, change) } };
};

const putNode = (home: FsDir, path: readonly string[], node: FsNode): FsDir =>
  updateAt(home, path, (parent, name) => ({
    ...parent,
    children: { ...parent.children, [name]: node },
  }));

const removeNode = (home: FsDir, path: readonly string[]): FsDir =>
  updateAt(home, path, (parent, name) => {
    const children = { ...parent.children };
    delete children[name];
    return { ...parent, children };
  });

const isInside = (path: readonly string[], folder: readonly string[]): boolean =>
  folder.length <= path.length && folder.every((part, index) => path[index] === part);

// ---- Parsing a command line ----

interface Parsed {
  readonly words: string[];
  readonly redirect?: { readonly append: boolean; readonly target: string };
}

/** Splits a command line into words, honouring quotes and a trailing > or >> redirect. */
export const parseCommandLine = (line: string): Parsed => {
  const words: string[] = [];
  let redirect: Parsed['redirect'];
  let current = '';
  let quote: '"' | "'" | null = null;
  let started = false;
  let pendingRedirect: boolean | null = null;
  const push = () => {
    if (!started) return;
    if (pendingRedirect !== null) {
      redirect = { append: pendingRedirect, target: current };
      pendingRedirect = null;
    } else {
      words.push(current);
    }
    current = '';
    started = false;
  };
  for (let index = 0; index < line.length; index += 1) {
    const char = line[index]!;
    if (quote) {
      if (char === quote) quote = null;
      else current += char;
      continue;
    }
    if (char === '"' || char === "'") {
      quote = char;
      started = true;
      continue;
    }
    if (char === '>') {
      push();
      const append = line[index + 1] === '>';
      if (append) index += 1;
      pendingRedirect = append;
      continue;
    }
    if (/\s/.test(char)) {
      push();
      continue;
    }
    current += char;
    started = true;
  }
  push();
  return redirect ? { words, redirect } : { words };
};

// ---- Commands ----

type Canonical =
  | 'pwd'
  | 'ls'
  | 'cd'
  | 'mkdir'
  | 'new-item'
  | 'touch'
  | 'cat'
  | 'echo'
  | 'set-content'
  | 'add-content'
  | 'rm'
  | 'rmdir'
  | 'cp'
  | 'mv'
  | 'rename'
  | 'chmod'
  | 'clear'
  | 'history'
  | 'grep'
  | 'help';

const POWERSHELL_COMMANDS: Record<string, Canonical> = {
  'get-location': 'pwd',
  pwd: 'pwd',
  gl: 'pwd',
  'get-childitem': 'ls',
  ls: 'ls',
  dir: 'ls',
  gci: 'ls',
  'set-location': 'cd',
  cd: 'cd',
  chdir: 'cd',
  sl: 'cd',
  mkdir: 'mkdir',
  md: 'mkdir',
  'new-item': 'new-item',
  ni: 'new-item',
  'get-content': 'cat',
  cat: 'cat',
  type: 'cat',
  gc: 'cat',
  'write-output': 'echo',
  echo: 'echo',
  write: 'echo',
  'set-content': 'set-content',
  'add-content': 'add-content',
  'remove-item': 'rm',
  rm: 'rm',
  del: 'rm',
  erase: 'rm',
  ri: 'rm',
  rmdir: 'rm',
  rd: 'rm',
  'copy-item': 'cp',
  cp: 'cp',
  copy: 'cp',
  cpi: 'cp',
  'move-item': 'mv',
  mv: 'mv',
  move: 'mv',
  mi: 'mv',
  'rename-item': 'rename',
  ren: 'rename',
  rni: 'rename',
  'clear-host': 'clear',
  cls: 'clear',
  clear: 'clear',
  'get-history': 'history',
  history: 'history',
  h: 'history',
  help: 'help',
  'get-help': 'help',
  'select-string': 'grep',
  sls: 'grep',
};

const BASH_COMMANDS: Record<string, Canonical> = {
  pwd: 'pwd',
  ls: 'ls',
  cd: 'cd',
  mkdir: 'mkdir',
  touch: 'touch',
  cat: 'cat',
  echo: 'echo',
  rm: 'rm',
  rmdir: 'rmdir',
  cp: 'cp',
  mv: 'mv',
  chmod: 'chmod',
  clear: 'clear',
  history: 'history',
  grep: 'grep',
  help: 'help',
};

/** Real programs the practice shell does not have: a pointer instead of a confusing error. */
const ELSEWHERE: Record<string, string> = {
  git: 'Git is practised in the Git Playground. This practice shell only has file and folder commands.',
  node: 'node runs in your real terminal. This practice shell only has file and folder commands.',
  npm: 'npm runs in your real terminal. This practice shell only has file and folder commands.',
  npx: 'npx runs in your real terminal. This practice shell only has file and folder commands.',
  code: 'Your editor opens from your real terminal. This practice shell only has file and folder commands.',
  sudo: 'sudo runs a command as administrator. You never need it for this course, and the practice shell does not have it.',
};

interface Context {
  readonly history: readonly string[];
  readonly depth: number;
}

interface Outcome {
  state: TerminalState;
  lines: TermLine[];
  ok: boolean;
  events: TermEvent[];
  pending?: PendingDelete;
  clear?: boolean;
}

const out = (text: string): TermLine => ({ kind: 'output', text });
const fail = (text: string): TermLine => ({ kind: 'error', text });
const info = (text: string): TermLine => ({ kind: 'info', text });

/** A PowerShell error in its real shape: the message, then where it happened. */
const psError = (command: string, message: string, line: string): TermLine[] => [
  fail(`${command} : ${message}`),
  fail(`At line:1 char:1`),
  fail(`+ ${line}`),
];

const notRecognized = (state: TerminalState, name: string, line: string): TermLine[] =>
  state.shell === 'powershell'
    ? psError(
        name,
        `The term '${name}' is not recognized as the name of a cmdlet, function, script file, or operable program. Check the spelling of the name, or if a path was included, verify that the path is correct and try again.`,
        line,
      )
    : [fail(`bash: ${name}: command not found`)];

const pad = (value: string, width: number, left = false): string =>
  left ? value.padStart(width) : value.padEnd(width);

const psDate = (iso: string): string => {
  const date = new Date(iso);
  const two = (value: number) => String(value).padStart(2, '0');
  const hours = date.getHours();
  return `${two(date.getMonth() + 1)}/${two(date.getDate())}/${date.getFullYear()}  ${pad(
    String(hours % 12 || 12),
    2,
    true,
  )}:${two(date.getMinutes())} ${hours < 12 ? 'AM' : 'PM'}`;
};

const psTable = (state: TerminalState, folder: readonly string[], names: string[]): TermLine[] => {
  const parent = nodeAt(state.home, folder);
  if (parent?.type !== 'dir' || names.length === 0) return [];
  const rows = names.map((name) => {
    const node = parent.children[name]!;
    const mode = node.type === 'dir' ? 'd-----' : '-a----';
    const length =
      node.type === 'file' ? String(new TextEncoder().encode(node.content).length) : '';
    return out(`${pad(mode, 8)}${pad(psDate(node.at), 21)}${pad(length, 8, true)} ${name}`);
  });
  return [
    out(''),
    out(`    Directory: ${displayPath('powershell', folder)}`),
    out(''),
    out(`${pad('Mode', 8)}${pad('LastWriteTime', 21)}${pad('Length', 8, true)} Name`),
    out(`${pad('----', 8)}${pad('-------------', 21)}${pad('------', 8, true)} ----`),
    ...rows,
    out(''),
  ];
};

const sortedNames = (folder: FsDir): string[] =>
  Object.entries(folder.children)
    .sort(([nameA, a], [nameB, b]) =>
      a.type === b.type ? nameA.localeCompare(nameB) : a.type === 'dir' ? -1 : 1,
    )
    .map(([name]) => name);

const flagsAndArgs = (words: readonly string[], shell: Shell) => {
  const flags = new Set<string>();
  const named = new Map<string, string>();
  const args: string[] = [];
  for (let index = 0; index < words.length; index += 1) {
    const word = words[index]!;
    if (shell === 'powershell' && /^-[a-z]/i.test(word)) {
      const name = word.slice(1).toLowerCase();
      const takesValue = [
        'itemtype',
        'type',
        'path',
        'name',
        'value',
        'destination',
        'newname',
        'pattern',
      ];
      if (takesValue.includes(name) && index + 1 < words.length) {
        named.set(name === 'type' ? 'itemtype' : name, words[index + 1]!);
        index += 1;
      } else {
        flags.add(name);
      }
    } else if (shell === 'bash' && /^-[a-z]+$/i.test(word)) {
      for (const letter of word.slice(1)) flags.add(letter.toLowerCase());
    } else if (shell === 'bash' && /^\+x$/.test(word)) {
      flags.add('+x');
    } else {
      args.push(word);
    }
  }
  return { flags, named, args };
};

const nameOf = (path: readonly string[]): string => path[path.length - 1] ?? '~';

const outsideError = (state: TerminalState, command: string, raw: string, line: string) =>
  state.shell === 'powershell'
    ? psError(
        command,
        `Cannot find path '${raw}'. The practice shell stays inside your home folder (${PS_HOME}).`,
        line,
      )
    : [fail(`bash: ${command}: ${raw}: the practice shell stays inside your home folder (~)`)];

const missingError = (state: TerminalState, command: string, raw: string, line: string) => {
  const resolved = resolvePath(state, raw);
  const shown = resolved.kind === 'ok' ? displayPath(state.shell, resolved.path) : raw;
  return state.shell === 'powershell'
    ? psError(command, `Cannot find path '${shown}' because it does not exist.`, line)
    : [fail(`${command}: cannot access '${raw}': No such file or directory`)];
};

const writeFile = (
  state: TerminalState,
  raw: string,
  content: string,
  append: boolean,
  command: string,
  line: string,
): Outcome => {
  const resolved = resolvePath(state, raw);
  if (resolved.kind === 'outside')
    return { state, lines: outsideError(state, command, raw, line), ok: false, events: [] };
  const parent = nodeAt(state.home, resolved.path.slice(0, -1));
  if (parent?.type !== 'dir')
    return { state, lines: missingError(state, command, raw, line), ok: false, events: [] };
  const existing = nodeAt(state.home, resolved.path);
  if (existing?.type === 'dir') {
    return {
      state,
      lines:
        state.shell === 'powershell'
          ? psError(
              command,
              `Access to the path '${displayPath('powershell', resolved.path)}' is denied.`,
              line,
            )
          : [fail(`bash: ${raw}: Is a directory`)],
      ok: false,
      events: [],
    };
  }
  const previous = existing?.type === 'file' ? existing.content : '';
  const node: FsFile = {
    type: 'file',
    content: append ? previous + content : content,
    at: now(),
    ...(existing?.type === 'file' && existing.exec ? { exec: true } : {}),
  };
  return {
    state: { ...state, home: putNode(state.home, resolved.path, node) },
    lines: [],
    ok: true,
    events: [],
  };
};

const scriptPath = (state: TerminalState, word: string): string | null => {
  if (state.shell === 'powershell') {
    const match = /^(?:&\s*)?\.[\\/](.+)$/.exec(word);
    return match ? match[1]! : null;
  }
  const match = /^\.\/(.+)$/.exec(word);
  return match ? match[1]! : null;
};

const runLine = (state: TerminalState, line: string, context: Context): Outcome => {
  const parsed = parseCommandLine(line);
  let words = parsed.words;
  if (words[0] === '&') words = words.slice(1);
  const [first, ...rest] = words;
  if (!first) return { state, lines: [], ok: true, events: [] };
  const { shell } = state;

  // Running a script: .\hello.ps1 in PowerShell, ./hello.sh or bash hello.sh in Bash.
  const direct = scriptPath(state, first);
  const viaInterpreter =
    shell === 'bash' && (first === 'bash' || first === 'sh') ? rest[0] : undefined;
  if (direct !== null || viaInterpreter !== undefined) {
    return runScript(state, direct ?? viaInterpreter!, direct !== null, line, context);
  }

  const table = shell === 'powershell' ? POWERSHELL_COMMANDS : BASH_COMMANDS;
  const key = shell === 'powershell' ? first.toLowerCase() : first;
  const canonical = table[key];
  if (!canonical) {
    const lower = first.toLowerCase();
    const pointer = ELSEWHERE[lower];
    if (pointer) return { state, lines: [info(pointer)], ok: false, events: [] };
    // A script in the current folder typed without .\ : PowerShell explains, like the real one.
    const here = nodeAt(state.home, state.cwd);
    const local = here?.type === 'dir' ? findName(here, first, shell) : undefined;
    if (local && shell === 'powershell' && /\.ps1$/i.test(first)) {
      return {
        state,
        lines: [
          ...notRecognized(state, first, line),
          info(
            `Suggestion [3,General]: The command ${first} was not found, but does exist in the current location. PowerShell does not load commands from the current location by default. If you trust this command, instead type: ".\\${local}".`,
          ),
        ],
        ok: false,
        events: [],
      };
    }
    return { state, lines: notRecognized(state, first, line), ok: false, events: [] };
  }

  const { flags, named, args } = flagsAndArgs(rest, shell);
  const command = shell === 'powershell' ? psName(canonical, first) : first;
  const many = expandTargets(state, canonical, named, args);
  if (many) return runEach(state, canonical, many, { flags, named, args, line, command, context });
  const result = runCommand(state, canonical, { flags, named, args, line, command, context });

  if (parsed.redirect && result.ok && canonical === 'echo') {
    const text = result.lines.map((entry) => entry.text).join('\n');
    const written = writeFile(
      result.state,
      parsed.redirect.target,
      `${text}\n`,
      parsed.redirect.append,
      shell === 'powershell' ? 'Out-File' : 'bash',
      line,
    );
    return { ...written, events: result.events };
  }
  return result;
};

const PS_CMDLETS: Partial<Record<Canonical, string>> = {
  pwd: 'Get-Location',
  ls: 'Get-ChildItem',
  cd: 'Set-Location',
  mkdir: 'New-Item',
  'new-item': 'New-Item',
  cat: 'Get-Content',
  echo: 'Write-Output',
  'set-content': 'Set-Content',
  'add-content': 'Add-Content',
  rm: 'Remove-Item',
  cp: 'Copy-Item',
  mv: 'Move-Item',
  rename: 'Rename-Item',
  grep: 'Select-String',
};

/** PowerShell names the cmdlet in its errors (cd : … for the alias, as the real one does). */
const psName = (canonical: Canonical, typed: string): string =>
  typed.includes('-') ? (PS_CMDLETS[canonical] ?? typed) : typed;

interface CommandInput {
  readonly flags: Set<string>;
  readonly named: Map<string, string>;
  readonly args: string[];
  readonly line: string;
  readonly command: string;
  readonly context: Context;
}

const HELP: Record<Shell, string[]> = {
  powershell: [
    'Practice shell commands (PowerShell):',
    '  Get-Location (pwd)           show where you are',
    '  Get-ChildItem (ls, dir)      list what is in this folder',
    '  Set-Location (cd) <folder>   move into a folder; cd .. goes up one; cd ~ goes home',
    '  New-Item <name> [-ItemType Directory]   make a file or a folder (mkdir <folder> too)',
    '  Get-Content (cat) <file>     show what is in a file',
    '  Write-Output (echo) "text"   print text; add > file.txt to save it to a file',
    '  Set-Content <file> "text"    write text into a file',
    '  Copy-Item, Move-Item, Rename-Item, Remove-Item (rm)',
    '  Select-String "text" <files> search files for text (*.log means every .log file)',
    '  .\\script.ps1                run a script in this folder',
    '  cls, Get-History',
  ],
  bash: [
    'Practice shell commands (Bash):',
    '  pwd                show where you are',
    '  ls                 list what is in this folder',
    '  cd <folder>        move into a folder; cd .. goes up one; cd ~ goes home',
    '  mkdir <folder>     make a folder',
    '  touch <file>       make an empty file',
    '  cat <file>         show what is in a file',
    '  echo "text"        print text; add > file.txt to save it to a file',
    '  grep "text" <files>  search files for text (-i any case, -r inside folders)',
    '  ls -a              also show hidden files (names starting with a dot)',
    '  cp, mv, rm, rmdir, chmod +x <file>   (*.txt means every .txt file)',
    '  bash script.sh     run a script (or ./script.sh after chmod +x)',
    '  clear, history',
  ],
};

const runCommand = (state: TerminalState, canonical: Canonical, input: CommandInput): Outcome => {
  const { flags, named, args, line, command, context } = input;
  const { shell } = state;
  const done = (
    next: TerminalState,
    lines: TermLine[] = [],
    events: TermEvent[] = [],
  ): Outcome => ({
    state: next,
    lines,
    ok: true,
    events,
  });
  const error = (lines: TermLine[]): Outcome => ({ state, lines, ok: false, events: [] });
  const target = named.get('path') ?? args[0];

  switch (canonical) {
    case 'pwd':
      return done(
        state,
        shell === 'powershell'
          ? [out(''), out('Path'), out('----'), out(displayPath(shell, state.cwd)), out('')]
          : [out(displayPath(shell, state.cwd))],
        [{ type: 'pwd' }],
      );

    case 'ls': {
      const resolved = target
        ? resolvePath(state, target)
        : { kind: 'ok' as const, path: [...state.cwd] };
      if (resolved.kind === 'outside') return error(outsideError(state, command, target!, line));
      const node = nodeAt(state.home, resolved.path);
      if (!node) return error(missingError(state, command, target!, line));
      if (node.type === 'file') {
        const lines =
          shell === 'powershell'
            ? psTable(state, resolved.path.slice(0, -1), [nameOf(resolved.path)])
            : [out(target!)];
        return done(state, lines, [{ type: 'list', path: resolved.path }]);
      }
      // Bash hides names that start with a dot (.env, .cache) unless you ask with -a.
      const names = sortedNames(node).filter(
        (name) => shell === 'powershell' || flags.has('a') || !name.startsWith('.'),
      );
      const lines =
        shell === 'powershell'
          ? psTable(state, resolved.path, names)
          : names.length
            ? [out(names.join('  '))]
            : [];
      return done(state, lines, [{ type: 'list', path: resolved.path }]);
    }

    case 'cd': {
      if (!target) return done({ ...state, cwd: shell === 'bash' ? [] : state.cwd });
      const resolved = resolvePath(state, target);
      if (resolved.kind === 'outside') return error(outsideError(state, command, target, line));
      const node = nodeAt(state.home, resolved.path);
      if (!node)
        return error(
          shell === 'powershell'
            ? missingError(state, command, target, line)
            : [fail(`bash: cd: ${target}: No such file or directory`)],
        );
      if (node.type === 'file')
        return error(
          shell === 'powershell'
            ? missingError(state, command, target, line)
            : [fail(`bash: cd: ${target}: Not a directory`)],
        );
      return done({ ...state, cwd: resolved.path });
    }

    case 'mkdir':
    case 'new-item':
    case 'touch': {
      const isDir =
        canonical === 'mkdir' || (named.get('itemtype') ?? '').toLowerCase() === 'directory';
      const nameArg = named.get('name');
      const raw =
        nameArg && target && target !== nameArg ? `${target}/${nameArg}` : (nameArg ?? target);
      if (!raw)
        return error(
          shell === 'powershell'
            ? psError(
                command,
                'Supply a name for the new item, for example: New-Item notes.txt',
                line,
              )
            : [fail(`${command}: missing operand`)],
        );
      const resolved = resolvePath(state, raw);
      if (resolved.kind === 'outside') return error(outsideError(state, command, raw, line));
      const parentPath = resolved.path.slice(0, -1);
      const parent = nodeAt(state.home, parentPath);
      if (parent?.type !== 'dir') {
        if (canonical === 'mkdir' && shell === 'bash' && flags.has('p')) {
          // mkdir -p makes the missing folders on the way.
          let home = state.home;
          for (let index = 1; index <= resolved.path.length; index += 1) {
            const step = resolved.path.slice(0, index);
            if (!nodeAt(home, step)) home = putNode(home, step, dir({}, now()));
          }
          return done({ ...state, home });
        }
        return error(
          shell === 'powershell'
            ? psError(
                command,
                `Could not find a part of the path '${displayPath(shell, resolved.path)}'.`,
                line,
              )
            : [fail(`${command}: cannot create '${raw}': No such file or directory`)],
        );
      }
      const existing = nodeAt(state.home, resolved.path);
      if (canonical === 'touch') {
        if (existing)
          return done({
            ...state,
            home: putNode(state.home, resolved.path, { ...existing, at: now() }),
          });
        return done({ ...state, home: putNode(state.home, resolved.path, file('', now())) });
      }
      if (existing) {
        if (shell === 'bash' && flags.has('p') && existing.type === 'dir') return done(state);
        return error(
          shell === 'powershell'
            ? psError(
                command,
                `An item with the specified name ${displayPath(shell, resolved.path)} already exists.`,
                line,
              )
            : [fail(`mkdir: cannot create directory '${raw}': File exists`)],
        );
      }
      const value = named.get('value');
      const node: FsNode = isDir ? dir({}, now()) : file(value ?? '', now());
      const next = { ...state, home: putNode(state.home, resolved.path, node) };
      return done(
        next,
        shell === 'powershell' ? psTable(next, parentPath, [nameOf(resolved.path)]) : [],
      );
    }

    case 'cat': {
      if (!target)
        return error(
          shell === 'powershell'
            ? psError(
                command,
                'Supply the path of the file to read, for example: Get-Content notes.txt',
                line,
              )
            : [],
        );
      const resolved = resolvePath(state, target);
      if (resolved.kind === 'outside') return error(outsideError(state, command, target, line));
      const node = nodeAt(state.home, resolved.path);
      if (!node) return error(missingError(state, command, target, line));
      if (node.type === 'dir')
        return error(
          shell === 'powershell'
            ? psError(
                command,
                `Unable to get content because it is a directory: '${displayPath(shell, resolved.path)}'.`,
                line,
              )
            : [fail(`cat: ${target}: Is a directory`)],
        );
      const text = node.content.endsWith('\n') ? node.content.slice(0, -1) : node.content;
      return done(state, text ? text.split('\n').map(out) : [], [
        { type: 'read', path: resolved.path },
      ]);
    }

    case 'echo':
      return done(state, shell === 'powershell' ? args.map(out) : [out(args.join(' '))]);

    case 'set-content':
    case 'add-content': {
      const value = named.get('value') ?? (named.has('path') ? args[0] : args[1]);
      if (!target || value === undefined)
        return error(
          psError(
            command,
            `Supply a file and the text, for example: ${command} notes.txt "Hello"`,
            line,
          ),
        );
      return writeFile(state, target, `${value}\n`, canonical === 'add-content', command, line);
    }

    case 'rm':
    case 'rmdir': {
      if (!target)
        return error(
          shell === 'powershell'
            ? psError(command, 'Supply the path of the item to remove.', line)
            : [fail(`${command}: missing operand`)],
        );
      const resolved = resolvePath(state, target);
      if (resolved.kind === 'outside') return error(outsideError(state, command, target, line));
      const node = nodeAt(state.home, resolved.path);
      if (!node) {
        if (shell === 'bash' && flags.has('f')) return done(state);
        return error(
          shell === 'powershell'
            ? missingError(state, command, target, line)
            : [fail(`${command}: cannot remove '${target}': No such file or directory`)],
        );
      }
      if (isInside(state.cwd, resolved.path))
        return error(
          shell === 'powershell'
            ? psError(
                command,
                `Cannot remove the item at '${displayPath(shell, resolved.path)}' because it is in use (you are inside it). Move out of it first.`,
                line,
              )
            : [
                fail(
                  `${command}: refusing to remove '${target}': you are inside it. Move out of it first.`,
                ),
              ],
        );
      if (node.type === 'file') {
        if (canonical === 'rmdir')
          return error([fail(`rmdir: failed to remove '${target}': Not a directory`)]);
        return done({ ...state, home: removeNode(state.home, resolved.path) });
      }
      const empty = Object.keys(node.children).length === 0;
      if (shell === 'bash' && canonical === 'rm' && !flags.has('r'))
        return error([fail(`rm: cannot remove '${target}': Is a directory`)]);
      if (shell === 'bash' && canonical === 'rmdir' && !empty)
        return error([fail(`rmdir: failed to remove '${target}': Directory not empty`)]);
      if (empty) return done({ ...state, home: removeNode(state.home, resolved.path) });
      if (context.depth > 0)
        return error([
          fail(`${command}: the practice shell does not delete folders from a script.`),
        ]);
      const recurse = flags.has('recurse') || flags.has('r');
      // Forced and recursive, as in the real shells: gone at once, with no question. That is
      // what makes rm -rf (Remove-Item -Recurse -Force) dangerous.
      if (recurse && flags.has(shell === 'bash' ? 'f' : 'force'))
        return done({ ...state, home: removeNode(state.home, resolved.path) });
      // Otherwise deleting a folder with things in it asks first.
      const where = displayPath(shell, resolved.path);
      return {
        state,
        ok: true,
        events: [],
        pending: { path: resolved.path },
        lines:
          shell === 'powershell'
            ? [
                out(''),
                out('Confirm'),
                out(
                  recurse
                    ? `Remove '${where}' and everything inside it? The practice shell asks before every folder delete.`
                    : `The item at ${where} has children and the Recurse parameter was not specified. If you continue, all children will be removed with the item. Are you sure you want to continue?`,
                ),
              ]
            : [
                out(
                  `rm: remove directory '${target}' and everything in it? (the practice shell asks first)`,
                ),
              ],
      };
    }

    case 'cp':
    case 'mv':
    case 'rename': {
      const source = target;
      const destination =
        named.get('destination') ?? named.get('newname') ?? (named.has('path') ? args[0] : args[1]);
      if (!source || !destination)
        return error(
          shell === 'powershell'
            ? psError(command, 'Supply what to copy or move, and where to.', line)
            : [fail(`${command}: missing destination file operand after '${source ?? ''}'`)],
        );
      const from = resolvePath(state, source);
      if (from.kind === 'outside') return error(outsideError(state, command, source, line));
      const node = nodeAt(state.home, from.path);
      if (!node) return error(missingError(state, command, source, line));
      if (canonical === 'cp' && node.type === 'dir' && shell === 'bash' && !flags.has('r'))
        return error([fail(`cp: -r not specified; omitting directory '${source}'`)]);
      const toRaw =
        canonical === 'rename' ? [...from.path.slice(0, -1), destination].join('/') : destination;
      const to =
        canonical === 'rename'
          ? { kind: 'ok' as const, path: [...from.path.slice(0, -1), destination] }
          : resolvePath(state, toRaw);
      if (to.kind === 'outside') return error(outsideError(state, command, destination, line));
      const toNode = nodeAt(state.home, to.path);
      const finalPath = toNode?.type === 'dir' ? [...to.path, nameOf(from.path)] : to.path;
      const parent = nodeAt(state.home, finalPath.slice(0, -1));
      if (parent?.type !== 'dir') return error(missingError(state, command, destination, line));
      if (canonical !== 'cp' && isInside(state.cwd, from.path))
        return error(
          shell === 'powershell'
            ? psError(command, 'Cannot move the folder you are in. Move out of it first.', line)
            : [fail(`${command}: cannot move '${source}': you are inside it`)],
        );
      if (isInside(finalPath, from.path))
        return error([fail(`${command}: cannot put '${source}' inside itself`)]);
      let home = state.home;
      if (canonical !== 'cp') home = removeNode(home, from.path);
      home = putNode(home, finalPath, node);
      return done({ ...state, home });
    }

    case 'chmod': {
      if (!flags.has('+x') || !target)
        return error([fail('chmod: in the practice shell, use chmod +x <file>')]);
      const resolved = resolvePath(state, target);
      if (resolved.kind === 'outside') return error(outsideError(state, command, target, line));
      const node = nodeAt(state.home, resolved.path);
      if (node?.type !== 'file')
        return error([fail(`chmod: cannot access '${target}': No such file or directory`)]);
      return done({ ...state, home: putNode(state.home, resolved.path, { ...node, exec: true }) });
    }

    case 'clear':
      return { state, lines: [], ok: true, events: [], clear: true };

    case 'history':
      return done(
        state,
        context.history.map((entry, index) =>
          out(
            shell === 'powershell'
              ? `${pad(String(index + 1), 4, true)} ${entry}`
              : `${pad(String(index + 1), 5, true)}  ${entry}`,
          ),
        ),
      );

    case 'help':
      return done(state, HELP[shell].map(info));

    case 'grep':
      return search(state, input);
  }
};

/** grep in Bash and Select-String in PowerShell: lines of the given files that match. */
const search = (state: TerminalState, input: CommandInput): Outcome => {
  const { flags, named, args, line, command } = input;
  const { shell } = state;
  const pattern = named.get('pattern') ?? args[0];
  const paths = named.has('path')
    ? [named.get('path')!, ...(named.has('pattern') ? args : args.slice(1))]
    : args.slice(1);
  const error = (lines: TermLine[]): Outcome => ({ state, lines, ok: false, events: [] });
  if (!pattern || paths.length === 0)
    return error(
      shell === 'powershell'
        ? psError(
            command,
            'Supply the text to find and the files to search: Select-String "text" *.log',
            line,
          )
        : [fail('Usage: grep [-i] [-n] [-r] "text" <files>')],
    );
  const ignoreCase = shell === 'powershell' ? !flags.has('casesensitive') : flags.has('i');
  let test: RegExp;
  try {
    test = new RegExp(pattern, ignoreCase ? 'i' : '');
  } catch {
    test = new RegExp(pattern.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), ignoreCase ? 'i' : '');
  }
  const files: { label: string; path: string[]; content: string }[] = [];
  const lines: TermLine[] = [];
  let ok = true;
  const collect = (path: string[], label: string) => {
    const node = nodeAt(state.home, path);
    if (node?.type === 'file') files.push({ label, path, content: node.content });
    else if (node?.type === 'dir') {
      if (shell === 'bash' && !flags.has('r')) {
        lines.push(fail(`grep: ${label}: Is a directory`));
        ok = false;
        return;
      }
      for (const name of sortedNames(node))
        collect([...path, name], `${label}${shell === 'powershell' ? '\\' : '/'}${name}`);
    }
  };
  for (const raw of paths.flatMap((word) => expandWord(state, word))) {
    const resolved = resolvePath(state, raw);
    if (resolved.kind === 'outside') return error(outsideError(state, command, raw, line));
    if (!nodeAt(state.home, resolved.path)) {
      lines.push(
        ...(shell === 'powershell'
          ? missingError(state, command, raw, line)
          : [fail(`grep: ${raw}: No such file or directory`)]),
      );
      ok = false;
      continue;
    }
    collect(resolved.path, raw);
  }
  const many = files.length > 1 || flags.has('r');
  for (const { label, content } of files)
    content.split('\n').forEach((text, index) => {
      if (!text || !test.test(text)) return;
      const number = String(index + 1);
      lines.push(
        out(
          shell === 'powershell'
            ? `${label}:${number}:${text}`
            : `${many ? `${label}:` : ''}${flags.has('n') ? `${number}:` : ''}${text}`,
        ),
      );
    });
  return {
    state,
    lines,
    ok,
    events: [
      {
        type: 'search',
        pattern,
        files: files
          .filter((f) => f.content.split('\n').some((t) => t && test.test(t)))
          .map((f) => f.path.join('/')),
      },
    ],
  };
};

const runScript = (
  state: TerminalState,
  raw: string,
  direct: boolean,
  line: string,
  context: Context,
): Outcome => {
  const { shell } = state;
  const resolved = resolvePath(state, raw);
  if (resolved.kind === 'outside')
    return { state, lines: outsideError(state, raw, raw, line), ok: false, events: [] };
  const node = nodeAt(state.home, resolved.path);
  if (!node || node.type !== 'file') {
    return {
      state,
      lines:
        shell === 'powershell'
          ? notRecognized(state, line.trim().replace(/^&\s*/, ''), line)
          : [
              fail(
                direct
                  ? `bash: ${line.trim()}: No such file or directory`
                  : `bash: ${raw}: No such file or directory`,
              ),
            ],
      ok: false,
      events: [],
    };
  }
  if (shell === 'bash' && direct && !node.exec)
    return { state, lines: [fail(`bash: ./${raw}: Permission denied`)], ok: false, events: [] };
  if (context.depth >= SCRIPT_DEPTH_LIMIT)
    return {
      state,
      lines: [fail('The practice shell runs one script at a time.')],
      ok: false,
      events: [],
    };
  let current = state;
  const lines: TermLine[] = [];
  const events: TermEvent[] = [];
  let ok = true;
  for (const scriptLine of node.content.split('\n')) {
    if (!scriptLine.trim() || scriptLine.trim().startsWith('#')) continue;
    const result = runLine(current, scriptLine, { ...context, depth: context.depth + 1 });
    current = result.state;
    lines.push(...result.lines);
    events.push(...result.events);
    if (!result.ok) ok = false;
  }
  const output = lines
    .filter((entry) => entry.kind === 'output')
    .map((entry) => entry.text)
    .join('\n');
  return {
    state: current,
    lines,
    ok,
    events: [...events, { type: 'script', path: resolved.path, output }],
  };
};

// ---- Wildcards and several targets ----

const ONE_TARGET_EACH: readonly Canonical[] = ['ls', 'rm', 'rmdir', 'cat'];
const SOURCES_THEN_DESTINATION: readonly Canonical[] = ['cp', 'mv'];
const hasWildcard = (word: string) => /[*?]/.test(word);

/** The names a wildcard such as *.log or report-?.txt matches, in the folder it points into. */
const expandWildcard = (state: TerminalState, raw: string): string[] => {
  const { shell } = state;
  const cut = Math.max(raw.lastIndexOf('/'), shell === 'powershell' ? raw.lastIndexOf('\\') : -1);
  const folderText = cut >= 0 ? raw.slice(0, cut) : '';
  const pattern = cut >= 0 ? raw.slice(cut + 1) : raw;
  if (hasWildcard(folderText)) return [];
  const resolved = folderText
    ? resolvePath(state, folderText)
    : { kind: 'ok' as const, path: [...state.cwd] };
  if (resolved.kind !== 'ok') return [];
  const folder = nodeAt(state.home, resolved.path);
  if (folder?.type !== 'dir') return [];
  const test = new RegExp(
    `^${pattern
      .split('')
      .map((char) =>
        char === '*' ? '.*' : char === '?' ? '.' : char.replace(/[.+^${}()|[\]\\]/g, '\\$&'),
      )
      .join('')}$`,
    shell === 'powershell' ? 'i' : '',
  );
  return sortedNames(folder)
    .filter((name) => test.test(name) && (pattern.startsWith('.') || !name.startsWith('.')))
    .map((name) => (cut >= 0 ? `${raw.slice(0, cut + 1)}${name}` : name));
};

/**
 * A typed word as the command receives it: a wildcard becomes the names it matches. Bash passes
 * an unmatched pattern on as it is (and the command then fails on it); PowerShell matches nothing.
 */
const expandWord = (state: TerminalState, raw: string): string[] => {
  if (!hasWildcard(raw)) return [raw];
  const matches = expandWildcard(state, raw);
  return matches.length > 0 || state.shell === 'powershell' ? matches : [raw];
};

interface Expanded {
  readonly targets: readonly string[];
  readonly destination?: string;
}

/**
 * Expands wildcards, and splits a command given several files (rm a.txt b.txt) into one run per
 * file. Returns null when the command has one plain target, so it runs as typed.
 */
const expandTargets = (
  state: TerminalState,
  canonical: Canonical,
  named: Map<string, string>,
  args: readonly string[],
): Expanded | null => {
  const single = ONE_TARGET_EACH.includes(canonical);
  const pair = SOURCES_THEN_DESTINATION.includes(canonical);
  if (!single && !pair) return null;
  const fromNamed = named.get('path');
  const destination = pair ? (named.get('destination') ?? args[args.length - 1]) : undefined;
  const raws = fromNamed
    ? [fromNamed]
    : pair
      ? named.has('destination')
        ? [...args]
        : args.slice(0, -1)
      : [...args];
  if (raws.length === 0) return null;
  if (raws.length === 1 && !hasWildcard(raws[0]!)) return null;
  const targets = raws.flatMap((raw) => expandWord(state, raw));
  return destination === undefined ? { targets } : { targets, destination };
};

/** Runs a command once per target, in order, stopping at a folder delete that asks first. */
const runEach = (
  state: TerminalState,
  canonical: Canonical,
  { targets, destination }: Expanded,
  input: CommandInput,
): Outcome => {
  let current = state;
  const lines: TermLine[] = [];
  const events: TermEvent[] = [];
  let ok = true;
  const named = new Map(input.named);
  named.delete('path');
  named.delete('destination');
  for (const [index, target] of targets.entries()) {
    const args = destination === undefined ? [target] : [target, destination];
    const result = runCommand(current, canonical, { ...input, named, args });
    current = result.state;
    lines.push(...result.lines);
    events.push(...result.events);
    if (!result.ok) ok = false;
    if (result.pending) {
      const left = targets.length - index - 1;
      if (left > 0)
        lines.push(
          info(
            `(${left} more item${left === 1 ? '' : 's'} not touched yet: run the command again after you answer.)`,
          ),
        );
      return { state: current, lines, ok, events, pending: result.pending };
    }
  }
  return { state: current, lines, ok, events };
};

/** Runs one line the learner typed. */
export const runTerminalCommand = (
  state: TerminalState,
  line: string,
  history: readonly string[] = [],
): RunResult => runLine(state, line, { history, depth: 0 });

/** The learner's answer to a pending folder delete. Anything but yes cancels it. */
export const answerDelete = (
  state: TerminalState,
  pending: PendingDelete,
  answer: string,
): RunResult => {
  const yes = /^(y|yes|a)$/i.test(answer.trim());
  if (!yes)
    return {
      state,
      lines: [info(state.shell === 'powershell' ? 'Nothing was removed.' : 'rm: not removed')],
      ok: true,
      events: [],
    };
  return {
    state: { ...state, home: removeNode(state.home, pending.path) },
    lines: [],
    ok: true,
    events: [],
  };
};

/** Completes the last word of a command line from the names in the folder it points into. */
export const completeCommandLine = (state: TerminalState, line: string): string => {
  const match = /^(.*?)([^\s"']*)$/.exec(line);
  if (!match) return line;
  const [, before = '', word = ''] = match;
  if (!before.trim()) return line; // Completing command names is not supported.
  const separator = state.shell === 'powershell' ? /[\\/]/ : /\//;
  const parts = word.split(separator);
  const prefix = parts.pop() ?? '';
  const folderText = parts.join(state.shell === 'powershell' ? '\\' : '/');
  const resolved = folderText
    ? resolvePath(state, folderText)
    : { kind: 'ok' as const, path: [...state.cwd] };
  if (resolved.kind !== 'ok') return line;
  const folder = nodeAt(state.home, resolved.path);
  if (folder?.type !== 'dir') return line;
  const lower = prefix.toLowerCase();
  const matches = Object.keys(folder.children).filter((name) =>
    caseless(state.shell) ? name.toLowerCase().startsWith(lower) : name.startsWith(prefix),
  );
  if (matches.length !== 1) return line;
  const name = matches[0]!;
  const sep = state.shell === 'powershell' ? '\\' : '/';
  const isDir = folder.children[name]!.type === 'dir';
  const lead = folderText ? `${folderText}${sep}` : state.shell === 'powershell' ? '.\\' : '';
  const quoted = /\s/.test(name) ? `'${lead}${name}'` : `${lead}${name}`;
  return `${before}${quoted}${isDir && state.shell === 'bash' ? '/' : ''}`;
};

// ---- Saving ----

const isNode = (value: unknown): value is FsNode => {
  if (!value || typeof value !== 'object') return false;
  const node = value as Record<string, unknown>;
  if (typeof node.at !== 'string') return false;
  if (node.type === 'file') return typeof node.content === 'string';
  if (node.type === 'dir' && node.children && typeof node.children === 'object')
    return Object.values(node.children as Record<string, unknown>).every(isNode);
  return false;
};

/** Reads the saved shell state, falling back to a fresh home folder when it is missing or bad. */
export const readTerminalState = (
  shellRaw: string | undefined,
  homeRaw: string | undefined,
  cwdRaw: string | undefined,
  fresh: (shell: Shell) => TerminalState = initialTerminalState,
): TerminalState => {
  const shell: Shell = shellRaw === 'bash' ? 'bash' : 'powershell';
  try {
    const home: unknown = homeRaw ? JSON.parse(homeRaw) : null;
    const cwd: unknown = cwdRaw ? JSON.parse(cwdRaw) : [];
    if (
      isNode(home) &&
      home.type === 'dir' &&
      Array.isArray(cwd) &&
      cwd.every((part) => typeof part === 'string') &&
      nodeAt(home, cwd as string[])?.type === 'dir'
    ) {
      return { shell, home, cwd: cwd as string[] };
    }
  } catch {
    // Fall through to a fresh home folder.
  }
  return fresh(shell);
};
