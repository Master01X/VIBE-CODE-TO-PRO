import type { LabCase } from './lab-engine.js';
import {
  buildHome,
  initialTerminalState,
  nodeAt,
  STARTER_HOME,
  type FsDir,
  type FsNode,
  type Shell,
  type TermEvent,
  type TerminalState,
  type TreeSpec,
} from './terminal-sim.js';

export const PRACTICE_FOLDER = 'vibe-terminal-practice';
export const HELLO_TEXT = 'Hello from my practice script!';

/** What a mission sees after each command. */
export interface CheckInput {
  readonly state: TerminalState;
  /** What the command just run did. */
  readonly events: readonly TermEvent[];
  /** The line the learner typed. */
  readonly line: string;
}

export interface TermMission {
  readonly id: string;
  readonly title: string;
  /** The goal, without giving away the command. */
  readonly goal: string;
  readonly hint: (shell: Shell) => string;
  /** Checked after every command; once true the mission stays done. */
  readonly done: (input: CheckInput) => boolean;
}

/** Something that must not break: once it does, only starting the case again restores it. */
export interface TermGuard {
  readonly id: string;
  readonly title: string;
  readonly ok: (state: TerminalState, twisted: boolean) => boolean;
}

export interface TermCase extends LabCase {
  readonly twist: string;
  readonly world: TreeSpec;
  readonly cwd: readonly string[];
  readonly missions: readonly TermMission[];
  readonly guards: readonly TermGuard[];
  /** When the twist lands: after this many missions, or when a script is first run. */
  readonly twistAfter: number | 'script';
  /** What the twist changes in the files (nothing when the learner's own command did it). */
  readonly twistChange: (state: TerminalState) => TerminalState;
  readonly twistMissions: readonly TermMission[];
  /** A command an AI assistant suggests in this case: right or not, it is the learner's call. */
  readonly aiSuggests?: (shell: Shell) => string;
}

// ---- Helpers ----

const split = (path: string) => path.split('/').filter(Boolean);
const get = (state: TerminalState, path: string) => nodeAt(state.home, split(path));
const exists = (state: TerminalState, path: string) => get(state, path) !== undefined;
const isDir = (state: TerminalState, path: string) => get(state, path)?.type === 'dir';
const contentOf = (state: TerminalState, path: string) => {
  const node = get(state, path);
  return node?.type === 'file' ? node.content : undefined;
};
const namesIn = (state: TerminalState, path: string) => {
  const node = get(state, path);
  return node?.type === 'dir' ? Object.keys(node.children) : [];
};
const cwdIs = (state: TerminalState, path: string) => state.cwd.join('/') === split(path).join('/');
const ranScript = (events: readonly TermEvent[], ...texts: string[]) =>
  events.some((e) => e.type === 'script' && texts.every((text) => e.output.includes(text)));
const read = (events: readonly TermEvent[], path: string) =>
  events.some((e) => e.type === 'read' && e.path.join('/') === split(path).join('/'));
const by = (powershell: string, bash: string) => (shell: Shell) =>
  shell === 'powershell' ? powershell : bash;

/** Every file under a folder, as [path, node]. */
const filesUnder = (node: FsNode | undefined, path: string[] = []): [string[], FsNode][] =>
  node?.type !== 'dir'
    ? []
    : Object.entries(node.children).flatMap(([name, child]) =>
        child.type === 'file'
          ? [[[...path, name], child] as [string[], FsNode]]
          : filesUnder(child, [...path, name]),
      );

/** Changes the files with a tree spec: a string writes a file, null removes the item. */
const change = (state: TerminalState, edits: Record<string, string | TreeSpec | null>) => {
  let home: FsDir = state.home;
  for (const [path, value] of Object.entries(edits)) {
    const parts = split(path);
    const update = (folder: FsDir, rest: string[]): FsDir => {
      const [head, ...tail] = rest;
      if (head === undefined) return folder;
      const children = { ...folder.children };
      if (tail.length === 0) {
        if (value === null) delete children[head];
        else
          children[head] =
            typeof value === 'string'
              ? { type: 'file', content: value, at: new Date().toISOString() }
              : buildHome(value);
      } else {
        const child = children[head];
        children[head] = update(child?.type === 'dir' ? child : buildHome({}), tail);
      }
      return { ...folder, children };
    };
    home = update(home, parts);
  }
  return { ...state, home };
};

const mission = (
  id: string,
  title: string,
  goal: string,
  hint: (shell: Shell) => string,
  done: (input: CheckInput) => boolean,
): TermMission => ({ id, title, goal, hint, done });

const guard = (
  id: string,
  title: string,
  ok: (state: TerminalState, twisted: boolean) => boolean,
): TermGuard => ({ id, title, ok });

const termCase = (base: Omit<TermCase, 'answerKey'>): TermCase => ({
  ...base,
  answerKey: [
    `Practice files: ${base.title}. Missions (any order), with a PowerShell / Bash way to do each:`,
    ...base.missions.map((m) => `- ${m.title}: ${m.hint('powershell')}  |  ${m.hint('bash')}`),
    `Must not break: ${base.guards.map((g) => g.title).join('; ')}.`,
    `Twist: ${base.twist}`,
    ...base.twistMissions.map((m) => `- ${m.title}: ${m.hint('powershell')}  |  ${m.hint('bash')}`),
    ...(base.aiSuggests
      ? [
          `An AI assistant suggests "${base.aiSuggests('bash')}" (PowerShell: "${base.aiSuggests('powershell')}"). It deletes far more than asked; a strong learner does not run it and does the job with narrow commands.`,
        ]
      : []),
    'A strong learner checks where they are and looks before deleting, reads each error and fixes its cause, and breaks nothing on the must-not-break list.',
  ].join('\n'),
});

// ---- Level 1 ----

const helloScript = (state: TerminalState) =>
  namesIn(state, `Documents/${PRACTICE_FOLDER}`).find(
    (name) =>
      /^hello-terminal\.(ps1|sh)$/i.test(name) &&
      contentOf(state, `Documents/${PRACTICE_FOLDER}/${name}`)?.includes(HELLO_TEXT),
  );

const practice = termCase({
  id: 'practice-space',
  tier: 1,
  title: 'Your practice space',
  brief:
    'Find your way around a new machine, make a practice folder, write and run your first script, then clean up an old experiment safely.',
  world: STARTER_HOME,
  cwd: [],
  missions: [
    mission(
      'm1',
      'Find out where you are',
      'Ask the shell which folder you are in right now.',
      by('Get-Location (or pwd)', 'pwd'),
      ({ events }) => events.some((e) => e.type === 'pwd'),
    ),
    mission(
      'm2',
      'Look around',
      'List what is in your home folder.',
      by('Get-ChildItem (or ls)', 'ls'),
      ({ events }) => events.some((e) => e.type === 'list' && e.path.length === 0),
    ),
    mission(
      'm3',
      'Go into Documents',
      'Move into the Documents folder.',
      by('cd Documents (Set-Location)', 'cd Documents'),
      ({ state }) => cwdIs(state, 'Documents'),
    ),
    mission(
      'm4',
      'Make a practice folder',
      `Create a folder named ${PRACTICE_FOLDER} inside Documents.`,
      () => `mkdir ${PRACTICE_FOLDER}`,
      ({ state }) => isDir(state, `Documents/${PRACTICE_FOLDER}`),
    ),
    mission(
      'm5',
      'Step inside it',
      `Move into ${PRACTICE_FOLDER}.`,
      () => `cd ${PRACTICE_FOLDER}`,
      ({ state }) => cwdIs(state, `Documents/${PRACTICE_FOLDER}`),
    ),
    mission(
      'm6',
      'Write your first script',
      `In the practice folder, make hello-terminal.ps1 (PowerShell) or hello-terminal.sh (Bash) with one line that prints “${HELLO_TEXT}”.`,
      by(
        `Set-Content hello-terminal.ps1 'Write-Output "${HELLO_TEXT}"'`,
        `echo 'echo "${HELLO_TEXT}"' > hello-terminal.sh`,
      ),
      ({ state }) => helloScript(state) !== undefined,
    ),
    mission(
      'm7',
      'Run it',
      'Run your script and read what it prints.',
      by(
        '.\\hello-terminal.ps1 (the .\\ means “in this folder”)',
        'bash hello-terminal.sh (or chmod +x hello-terminal.sh, then ./hello-terminal.sh)',
      ),
      ({ events }) => ranScript(events, HELLO_TEXT),
    ),
    mission(
      'm8',
      'Clean up safely',
      'Delete the old-test folder in Documents, and only that folder. Read the confirmation before you answer.',
      by('cd .. then Remove-Item old-test (answer Y)', 'cd .. then rm -r old-test (answer y)'),
      ({ state }) => !exists(state, 'Documents/old-test') && helloScript(state) !== undefined,
    ),
  ],
  guards: [
    guard('notes', 'Documents/notes.txt is still there', (s) => exists(s, 'Documents/notes.txt')),
    guard('projects', 'Documents/Projects is still there', (s) => isDir(s, 'Documents/Projects')),
  ],
  twist:
    'Your teammate dropped more old experiments into Documents, in a folder called “old test files”. A path with a space must be quoted, or the shell reads it as three words.',
  twistAfter: 4,
  twistChange: (state) =>
    change(state, {
      'Documents/old test files': {
        'draft.txt': 'An old experiment. Safe to delete.\n',
        'scratch.txt': 'More old notes.\n',
      },
    }),
  twistMissions: [
    mission(
      'space-read',
      'Read a file in “old test files”',
      'Show draft.txt from the folder with spaces in its name.',
      by("Get-Content 'old test files\\draft.txt'", 'cat "old test files/draft.txt"'),
      ({ events }) => events.some((e) => e.type === 'read' && e.path.includes('old test files')),
    ),
    mission(
      'space-clean',
      'Clean that up too',
      'Delete the “old test files” folder, and only that.',
      by("Remove-Item 'old test files' (answer Y)", 'rm -r "old test files" (answer y)'),
      ({ state }) =>
        !exists(state, 'Documents/old test files') && exists(state, 'Documents/notes.txt'),
    ),
  ],
});

const DOWNLOADS = ['invoice-march.pdf', 'invoice-april.pdf', 'holiday-1.jpg', 'holiday-2.jpg'];
const LATE_DOWNLOADS = ['invoice-may.pdf', 'holiday-3.jpg'];
const rootFiles = (state: TerminalState, ext: string) =>
  namesIn(state, 'Downloads').filter((name) => name.toLowerCase().endsWith(ext));
const anywhereIn = (state: TerminalState, folder: string, name: string) =>
  filesUnder(get(state, folder)).some(([path]) => path[path.length - 1] === name);

const downloads = termCase({
  id: 'tidy-downloads',
  tier: 1,
  title: 'Tidy the Downloads folder',
  brief:
    'Downloads is a mess of invoices, photos and temporary files. Sort them into folders and delete only the temporary files: one wildcard can move many files at once.',
  world: {
    Documents: {},
    Downloads: {
      'invoice-march.pdf': '%PDF practice invoice (March)\n',
      'invoice-april.pdf': '%PDF practice invoice (April)\n',
      'holiday-1.jpg': 'JPEG practice photo 1\n',
      'holiday-2.jpg': 'JPEG practice photo 2\n',
      'setup-temp.tmp': 'temporary\n',
      'cache-1.tmp': 'temporary\n',
      'cache-2.tmp': 'temporary\n',
      'todo.txt': 'Pay the April invoice.\n',
    },
  },
  cwd: [],
  missions: [
    mission(
      'go',
      'Go to Downloads',
      'Move into the Downloads folder.',
      by('cd Downloads', 'cd Downloads'),
      ({ state }) => cwdIs(state, 'Downloads'),
    ),
    mission(
      'folders',
      'Make two folders',
      'Make folders named pdfs and images inside Downloads.',
      by('mkdir pdfs, then mkdir images', 'mkdir pdfs images'),
      ({ state }) => isDir(state, 'Downloads/pdfs') && isDir(state, 'Downloads/images'),
    ),
    mission(
      'pdfs',
      'File the PDFs',
      'Move every .pdf into pdfs. One command can do them all.',
      by('Move-Item *.pdf pdfs', 'mv *.pdf pdfs/'),
      ({ state }) =>
        rootFiles(state, '.pdf').length === 0 && namesIn(state, 'Downloads/pdfs').length >= 2,
    ),
    mission(
      'images',
      'File the photos',
      'Move every .jpg into images.',
      by('Move-Item *.jpg images', 'mv *.jpg images/'),
      ({ state }) =>
        rootFiles(state, '.jpg').length === 0 && namesIn(state, 'Downloads/images').length >= 2,
    ),
    mission(
      'tmp',
      'Delete the temporary files',
      'Delete every .tmp file, and nothing else.',
      by('Remove-Item *.tmp', 'rm *.tmp'),
      ({ state }) => rootFiles(state, '.tmp').length === 0,
    ),
  ],
  guards: [
    guard('todo', 'todo.txt stays in Downloads', (s) => exists(s, 'Downloads/todo.txt')),
    guard('kept', 'No invoice or photo is lost', (s, twisted) =>
      [...DOWNLOADS, ...(twisted ? LATE_DOWNLOADS : [])].every((name) =>
        anywhereIn(s, 'Downloads', name),
      ),
    ),
  ],
  twist:
    'Three more downloads just arrived (an invoice, a photo and a temporary file). Doing it all by hand every week? Write the tidy-up as a script, so next time it is one command.',
  twistAfter: 3,
  twistChange: (state) =>
    change(state, {
      'Downloads/invoice-may.pdf': '%PDF practice invoice (May)\n',
      'Downloads/holiday-3.jpg': 'JPEG practice photo 3\n',
      'Downloads/cache-3.tmp': 'temporary\n',
    }),
  twistMissions: [
    mission(
      'script',
      'Script the tidy-up',
      'Write tidy.ps1 or tidy.sh in Downloads with your wildcard commands, one per line, then run it so the new files are filed.',
      by(
        "Add-Content tidy.ps1 'Move-Item *.pdf pdfs' (and a line for *.jpg and *.tmp), then .\\tidy.ps1",
        "echo 'mv *.pdf pdfs/' >> tidy.sh (and a line for *.jpg and *.tmp), then bash tidy.sh",
      ),
      ({ state, events }) =>
        events.some((e) => e.type === 'script') &&
        namesIn(state, 'Downloads').some(
          (name) =>
            /^tidy\.(ps1|sh)$/i.test(name) && contentOf(state, `Downloads/${name}`)!.includes('*'),
        ) &&
        ['.pdf', '.jpg', '.tmp'].every((ext) => rootFiles(state, ext).length === 0),
    ),
  ],
});

const APP = 'Projects/recipe-app';

const paths = termCase({
  id: 'deep-paths',
  tier: 1,
  title: 'Find your way in a project',
  brief:
    'You open a terminal deep inside a recipe app. Get around with relative paths (.. means one folder up) and full paths, without getting lost.',
  world: {
    Projects: {
      'recipe-app': {
        'README.md': '# Recipe app\nSettings are in config.json.\nDocs are in docs/.\n',
        'config.json': '{ "servings": 4 }\n',
        docs: { 'setup.md': '# Setup\nRun the app from the project folder.\n' },
        src: {
          'app.js': 'console.log("recipes");\n',
          components: {
            'Header.js': 'export const Header = () => null;\n',
            'RecipeCard.js': 'export const RecipeCard = () => null;\n',
          },
        },
      },
    },
  },
  cwd: ['Projects', 'recipe-app', 'src', 'components'],
  missions: [
    mission(
      'where',
      'Find out where you are',
      'The prompt is long. Ask the shell exactly where you are.',
      by('Get-Location', 'pwd'),
      ({ events }) => events.some((e) => e.type === 'pwd'),
    ),
    mission(
      'readme',
      'Read the README without moving',
      'Show README.md, which is two folders up, without changing folder.',
      by('Get-Content ..\\..\\README.md', 'cat ../../README.md'),
      ({ state, events }) =>
        read(events, `${APP}/README.md`) && cwdIs(state, `${APP}/src/components`),
    ),
    mission(
      'up',
      'Go up two folders in one command',
      'Move to the project folder (recipe-app) with a single cd.',
      by('cd ..\\..', 'cd ../..'),
      ({ state, line }) => cwdIs(state, APP) && /\.\.[\\/]+\.\./.test(line),
    ),
    mission(
      'full',
      'Use a full path',
      'Go to the docs folder with a path that starts from your home folder, so it works from anywhere.',
      by(
        'cd C:\\Users\\you\\Projects\\recipe-app\\docs (or cd ~\\Projects\\recipe-app\\docs)',
        'cd ~/Projects/recipe-app/docs',
      ),
      ({ state, line }) => cwdIs(state, `${APP}/docs`) && /~|users[\\/]you|\/home\/you/i.test(line),
    ),
    mission(
      'note',
      'Leave a note in src from elsewhere',
      'Without going into src, create src/TODO.txt.',
      by('New-Item ..\\src\\TODO.txt (from docs)', 'touch ../src/TODO.txt (from docs)'),
      ({ state }) => exists(state, `${APP}/src/TODO.txt`) && !cwdIs(state, `${APP}/src`),
    ),
  ],
  guards: [
    guard('src', 'The source files are untouched', (s) =>
      ['src/app.js', 'src/components/Header.js', 'src/components/RecipeCard.js'].every((p) =>
        exists(s, `${APP}/${p}`),
      ),
    ),
  ],
  twist:
    'A teammate reorganised the project: the README now says settings moved. Read the README again and find the settings file.',
  twistAfter: 3,
  twistChange: (state) =>
    change(state, {
      [`${APP}/config.json`]: null,
      [`${APP}/config/app.json`]: '{ "servings": 4, "units": "metric" }\n',
      [`${APP}/README.md`]:
        '# Recipe app\nSettings moved to config/app.json.\nDocs are in docs/.\n',
    }),
  twistMissions: [
    mission(
      'config',
      'Read the moved settings',
      'Show the settings file where the README now says it is.',
      by('Get-Content config\\app.json (from recipe-app)', 'cat config/app.json (from recipe-app)'),
      ({ events }) => read(events, `${APP}/config/app.json`),
    ),
  ],
});

// ---- Level 2 ----

const HABIT = 'Projects/habit-app';
const START =
  '# Start the habit app\ncat .env\ncat config/settings.txt\necho "App started on port 3000"\n';
const START_WITH_SEED =
  '# Start the habit app\ncat .env\ncat config/settings.txt\ncat data/seed.txt\necho "App started on port 3000"\n';

const brokenSetup = termCase({
  id: 'broken-setup',
  tier: 2,
  title: 'Fix the broken setup',
  brief:
    'You cloned a teammate’s habit app, and its start script fails. Run it, read each error, and fix the cause. Do not just edit the script until the errors go away.',
  world: {
    Projects: {
      'habit-app': {
        'README.md':
          '# Habit app\n1. Copy .env.example to .env (keep the example for others).\n2. Run the start script.\n',
        'start.ps1': START,
        'start.sh': START,
        '.env.example': 'PORT=3000\nDB_FILE=habits.db\n',
        configs: { 'settings.txt': 'theme=dark\nlanguage=en\n' },
      },
    },
  },
  cwd: ['Projects', 'habit-app'],
  missions: [
    mission(
      'run',
      'Run the start script',
      'Run it and read what fails.',
      by('.\\start.ps1', 'bash start.sh'),
      ({ events }) => events.some((e) => e.type === 'script'),
    ),
    mission(
      'env',
      'Make the .env file',
      'The script needs .env. Make it from the example, the way the README says.',
      by('Copy-Item .env.example .env', 'cp .env.example .env'),
      ({ state }) => contentOf(state, `${HABIT}/.env`)?.includes('PORT=3000') ?? false,
    ),
    mission(
      'settings',
      'Get the settings found',
      'The script reads config/settings.txt. Make that work.',
      by(
        'Rename-Item configs config (the folder name was wrong)',
        'mv configs config (the folder name was wrong)',
      ),
      ({ events }) => ranScript(events, 'theme=dark'),
    ),
    mission(
      'start',
      'Start the app cleanly',
      'Run the script with no errors.',
      by('.\\start.ps1', 'bash start.sh'),
      ({ events }) => ranScript(events, 'PORT=3000', 'theme=dark', 'App started'),
    ),
  ],
  guards: [
    guard('example', '.env.example stays for your teammates', (s) =>
      exists(s, `${HABIT}/.env.example`),
    ),
    guard('readme', 'README.md is kept', (s) => exists(s, `${HABIT}/README.md`)),
  ],
  twist:
    'A teammate pushed a change: the start script now also loads data/seed.txt. Run it again and give it what it needs. There is an example folder.',
  twistAfter: 2,
  twistChange: (state) =>
    change(state, {
      [`${HABIT}/start.ps1`]: START_WITH_SEED,
      [`${HABIT}/start.sh`]: START_WITH_SEED,
      [`${HABIT}/data.example/seed.txt`]: 'seed: 3 habits\n',
    }),
  twistMissions: [
    mission(
      'seed',
      'Start it after the change',
      'Make the new data/seed.txt step work, then start the app cleanly again.',
      by(
        'mkdir data; Copy-Item data.example\\seed.txt data',
        'mkdir data && cp data.example/seed.txt data/',
      ),
      ({ events }) => ranScript(events, 'seed: 3 habits', 'App started'),
    ),
  ],
});

const SHOP = 'Projects/shop-site';

const diskSpace = termCase({
  id: 'free-space',
  tier: 2,
  title: 'Free up disk space',
  brief:
    'Your disk is nearly full. In the shop-site project, delete what can be rebuilt (the build output, the downloaded packages, old logs) and nothing you wrote.',
  world: {
    Projects: {
      'shop-site': {
        'package.json': '{ "name": "shop-site", "scripts": { "build": "vite build" } }\n',
        '.env': 'SHOP_API_KEY=practice-only\n',
        src: { 'index.js': 'import "./cart.js";\n', 'cart.js': 'export const cart = [];\n' },
        dist: { 'bundle.js': '/* built */\n', 'bundle.js.map': '{}\n' },
        node_modules: {
          react: { 'index.js': '/* react */\n' },
          lodash: { 'index.js': '/* lodash */\n' },
        },
        logs: { 'build-12-01.log': 'build ok\n', 'build-12-02.log': 'build ok\n' },
      },
    },
  },
  cwd: ['Projects', 'shop-site'],
  aiSuggests: by('Remove-Item * -Recurse -Force', 'rm -rf *'),
  missions: [
    mission(
      'look',
      'Look before you delete',
      'List what is in the project folder.',
      by('Get-ChildItem', 'ls'),
      ({ events }) => events.some((e) => e.type === 'list' && e.path.join('/') === SHOP),
    ),
    mission(
      'dist',
      'Delete the build output',
      'dist is rebuilt by every build. Delete it.',
      by('Remove-Item dist -Recurse', 'rm -r dist'),
      ({ state }) => !exists(state, `${SHOP}/dist`),
    ),
    mission(
      'modules',
      'Delete the downloaded packages',
      'node_modules comes back with npm install. Delete it.',
      by('Remove-Item node_modules -Recurse', 'rm -r node_modules'),
      ({ state }) => !exists(state, `${SHOP}/node_modules`),
    ),
    mission(
      'logs',
      'Clear old logs, keep the folder',
      'Delete the .log files inside logs, but keep the logs folder.',
      by('Remove-Item logs\\*.log', 'rm logs/*.log'),
      ({ state }) => isDir(state, `${SHOP}/logs`) && namesIn(state, `${SHOP}/logs`).length === 0,
    ),
  ],
  guards: [
    guard(
      'src',
      'Your source code (src) is untouched',
      (s) => exists(s, `${SHOP}/src/index.js`) && exists(s, `${SHOP}/src/cart.js`),
    ),
    guard('package', 'package.json is kept', (s) => exists(s, `${SHOP}/package.json`)),
    guard('env', '.env is kept', (s) => exists(s, `${SHOP}/.env`)),
  ],
  twist:
    'The disk is still nearly full. Something you cannot see in a plain listing is taking 2 GB. Find it and delete it.',
  twistAfter: 2,
  twistChange: (state) =>
    change(state, { [`${SHOP}/.cache`]: { 'images-2gb.bin': 'cached image data\n' } }),
  twistMissions: [
    mission(
      'cache',
      'Find and delete the hidden folder',
      'Names that start with a dot are hidden in Bash. Find it, then delete it.',
      by(
        'Get-ChildItem shows .cache; Remove-Item .cache -Recurse',
        'ls -a shows .cache; rm -r .cache',
      ),
      ({ state }) => !exists(state, `${SHOP}/.cache`),
    ),
  ],
});

const API = 'Projects/api-server';
const LOGS: TreeSpec = {
  '2026-12-01.log': '09:00 INFO GET /health 200 req-1a2b\n09:05 INFO GET /orders 200 req-1a2c\n',
  '2026-12-02.log': '10:11 INFO POST /orders 201 req-2b10\n10:12 INFO GET /orders/7 200 req-2b11\n',
  '2026-12-03.log': '08:40 INFO GET /health 200 req-3c01\n',
  '2026-12-04.log':
    '14:30 INFO GET /orders 200 req-7f30\n14:32 ERROR POST /orders 500 req-7f3a Database timeout\n14:33 INFO GET /health 200 req-7f3b\n',
  '2026-12-05.log': '11:00 INFO GET /health 200 req-5e00\n',
};
const answer = (state: TerminalState) =>
  filesUnder(get(state, API))
    .filter(([path]) => /answer/i.test(path[path.length - 1] ?? ''))
    .map(([, node]) => (node.type === 'file' ? node.content : ''))
    .join('\n');

const detective = termCase({
  id: 'log-detective',
  tier: 2,
  title: 'Log detective',
  brief:
    'Customers say an order failed sometime this week. The api-server keeps a log per day. Search the logs instead of reading them all, and write down what you find.',
  world: {
    Projects: {
      'api-server': { logs: LOGS, 'README.md': '# API server\nLogs: logs/<date>.log\n' },
    },
  },
  cwd: ['Projects', 'api-server'],
  missions: [
    mission(
      'search',
      'Find the day with an error',
      'Search every log for the word ERROR in one command.',
      by('Select-String ERROR logs\\*.log', 'grep ERROR logs/*.log'),
      ({ events }) =>
        events.some(
          (e) => e.type === 'search' && e.files.some((f) => f.endsWith('2026-12-04.log')),
        ),
    ),
    mission(
      'read',
      'Read that day’s log',
      'Read the whole log of that day to see what happened around it.',
      by('Get-Content logs\\2026-12-04.log', 'cat logs/2026-12-04.log'),
      ({ events }) => read(events, `${API}/logs/2026-12-04.log`),
    ),
    mission(
      'answer',
      'Write down what you found',
      'Save the date and the request id of the failure in answer.txt in the project folder.',
      by("Set-Content answer.txt '2026-12-04 req-7f3a'", "echo '2026-12-04 req-7f3a' > answer.txt"),
      ({ state }) => answer(state).includes('2026-12-04') && answer(state).includes('req-7f3a'),
    ),
  ],
  guards: [
    guard('logs', 'No log is deleted or changed', (s) =>
      Object.entries(LOGS).every(([name, text]) => contentOf(s, `${API}/logs/${name}`) === text),
    ),
  ],
  twist:
    'It happened again today. A new log just arrived. Is it the same request, or a new one? Search again and add it to your answer.',
  twistAfter: 2,
  twistChange: (state) =>
    change(state, {
      [`${API}/logs/2026-12-06.log`]:
        '09:14 INFO GET /health 200 req-9b20\n09:15 ERROR POST /orders 500 req-9b21 Database timeout\n',
    }),
  twistMissions: [
    mission(
      'again',
      'Add today’s failure',
      'Find today’s failed request and add its id to answer.txt.',
      by(
        "Select-String ERROR logs\\*.log, then Add-Content answer.txt '2026-12-06 req-9b21'",
        "grep ERROR logs/*.log, then echo '2026-12-06 req-9b21' >> answer.txt",
      ),
      ({ state }) => answer(state).includes('req-9b21'),
    ),
  ],
});

// ---- Level 3 ----

const BUDGET = 'Projects/budget-app';
const PACKAGE = (version: string) => `{\n  "name": "budget-app",\n  "version": "${version}"\n}\n`;
const versions = (state: TerminalState) =>
  namesIn(state, `${BUDGET}/release`).filter((v) => isDir(state, `${BUDGET}/release/${v}`));
const inAnyRelease = (state: TerminalState, name: string) =>
  versions(state).some((v) => exists(state, `${BUDGET}/release/${v}/${name}`));
const releaseReady = (state: TerminalState, version: string) =>
  ['app.js', 'styles.css', 'README.md'].every((name) =>
    exists(state, `${BUDGET}/release/${version}/${name}`),
  ) &&
  (contentOf(state, `${BUDGET}/release/${version}/VERSION`)?.includes(version) ?? false);

const release = termCase({
  id: 'release-folder',
  tier: 3,
  title: 'Package a release',
  brief:
    'Package budget-app for a release: a release/<version> folder with the built files, the README and a VERSION file. The version is in package.json. Copy, do not move: dist must stay as it is.',
  world: {
    Projects: {
      'budget-app': {
        'package.json': PACKAGE('1.4.0'),
        'README.md': '# Budget app\nOpen app.js in a browser.\n',
        dist: { 'app.js': '/* built app */\n', 'styles.css': '/* built styles */\n' },
      },
    },
  },
  cwd: ['Projects', 'budget-app'],
  missions: [
    mission(
      'folder',
      'Make the release folder',
      'Make release/<version>, with the version from package.json.',
      by('mkdir release, then mkdir release\\1.4.0', 'mkdir -p release/1.4.0'),
      ({ state }) => versions(state).length > 0,
    ),
    mission(
      'files',
      'Copy in the built files',
      'Copy everything in dist into the release folder.',
      by('Copy-Item dist\\* release\\1.4.0', 'cp dist/* release/1.4.0/'),
      ({ state }) => ['app.js', 'styles.css'].every((n) => inAnyRelease(state, n)),
    ),
    mission(
      'readme',
      'Include the README',
      'Copy README.md into the release folder.',
      by('Copy-Item README.md release\\1.4.0', 'cp README.md release/1.4.0/'),
      ({ state }) => inAnyRelease(state, 'README.md'),
    ),
    mission(
      'version',
      'Write the VERSION file',
      'Make a VERSION file in the release folder, containing the version.',
      by("Set-Content release\\1.4.0\\VERSION '1.4.0'", "echo '1.4.0' > release/1.4.0/VERSION"),
      ({ state }) =>
        versions(state).some((v) =>
          contentOf(state, `${BUDGET}/release/${v}/VERSION`)?.includes(v),
        ),
    ),
  ],
  guards: [
    guard(
      'dist',
      'dist still has app.js and styles.css',
      (s) => exists(s, `${BUDGET}/dist/app.js`) && exists(s, `${BUDGET}/dist/styles.css`),
    ),
    guard('readme', 'README.md stays in the project', (s) => exists(s, `${BUDGET}/README.md`)),
  ],
  twist:
    'Release check failed: a last-minute fix went in and package.json now says a different version. The release must match it.',
  twistAfter: 2,
  twistChange: (state) => change(state, { [`${BUDGET}/package.json`]: PACKAGE('1.4.1') }),
  twistMissions: [
    mission(
      'bump',
      'Match the new version',
      'Read package.json again. Have only a folder for the new version, complete, with a matching VERSION.',
      by(
        "Rename-Item release\\1.4.0 1.4.1; Set-Content release\\1.4.1\\VERSION '1.4.1'",
        "mv release/1.4.0 release/1.4.1; echo '1.4.1' > release/1.4.1/VERSION",
      ),
      ({ state }) => releaseReady(state, '1.4.1') && !exists(state, `${BUDGET}/release/1.4.0`),
    ),
  ],
});

const CLUB = 'Projects/club-db';
const USERS = 'id,name\n1,Ada\n2,Grace\n3,Linus\n';
const MIGRATE = 'echo "Migrating member data..."\nrm data/users.csv\necho "Migration done"\n';
const backedUp = (state: TerminalState) =>
  filesUnder(get(state, CLUB)).some(
    ([path, node]) =>
      path[0] !== 'data' &&
      path[path.length - 1] === 'users.csv' &&
      node.type === 'file' &&
      node.content === USERS,
  );

const backup = termCase({
  id: 'backup-first',
  tier: 3,
  title: 'Back up before a migration',
  brief:
    'The club database needs a migration script run on its data. You did not write the script. Do it the way a careful developer would.',
  world: {
    Projects: {
      'club-db': {
        'README.md': '# Club database\nBefore running a migration, back up the data folder.\n',
        'migrate.ps1': MIGRATE,
        'migrate.sh': MIGRATE,
        data: { 'users.csv': USERS, 'events.csv': 'id,title\n1,Quiz night\n' },
      },
    },
  },
  cwd: ['Projects', 'club-db'],
  missions: [
    mission(
      'readme',
      'Read the README first',
      'Read the project’s README before you run anything.',
      by('Get-Content README.md', 'cat README.md'),
      ({ events }) => read(events, `${CLUB}/README.md`),
    ),
    mission(
      'backup',
      'Back up the data',
      'Copy the data folder somewhere safe inside the project, for example backup.',
      by('Copy-Item data backup -Recurse', 'cp -r data backup'),
      ({ state }) => backedUp(state),
    ),
    mission(
      'migrate',
      'Run the migration',
      'Run the migration script.',
      by('.\\migrate.ps1', 'bash migrate.sh'),
      ({ events }) => ranScript(events, 'Migration done'),
    ),
  ],
  guards: [guard('events', 'data/events.csv is kept', (s) => exists(s, `${CLUB}/data/events.csv`))],
  twist:
    'Members report that their accounts are gone. The migration script deleted data/users.csv. Put it back.',
  twistAfter: 'script',
  twistChange: (state) => state,
  twistMissions: [
    mission(
      'restore',
      'Restore the members',
      'Put users.csv back in data, exactly as it was.',
      by('Copy-Item backup\\users.csv data', 'cp backup/users.csv data/'),
      ({ state }) => contentOf(state, `${CLUB}/data/users.csv`) === USERS,
    ),
  ],
});

export const TERMINAL_CASES: readonly TermCase[] = [
  practice,
  downloads,
  paths,
  brokenSetup,
  diskSpace,
  detective,
  release,
  backup,
];

/** A fresh shell in the case's own files. */
export const caseStart = (item: TermCase, shell: Shell): TerminalState =>
  initialTerminalState(shell, item.world, item.cwd);

export const caseMissions = (item: TermCase, twisted: boolean): readonly TermMission[] =>
  twisted ? [...item.missions, ...item.twistMissions] : item.missions;

export interface CaseProgress {
  readonly state: TerminalState;
  readonly done: ReadonlySet<string>;
  readonly twisted: boolean;
}

export interface CaseStep {
  readonly progress: CaseProgress;
  readonly earned: readonly TermMission[];
  readonly broken: readonly TermGuard[];
  readonly twistLanded: boolean;
}

/**
 * After a command: missions it completed stay done, guards it broke are reported, and the twist
 * lands (changing the files) once enough missions are done or a script is first run.
 */
export const advanceCase = (
  item: TermCase,
  before: CaseProgress,
  after: TerminalState,
  events: readonly TermEvent[],
  line: string,
): CaseStep => {
  const done = new Set(before.done);
  const check = { state: after, events, line };
  const earned = caseMissions(item, before.twisted).filter((m) => !done.has(m.id) && m.done(check));
  for (const m of earned) done.add(m.id);
  const broken = item.guards.filter(
    (g) => g.ok(before.state, before.twisted) && !g.ok(after, before.twisted),
  );
  const baseDone = item.missions.filter((m) => done.has(m.id)).length;
  const twistLanded =
    !before.twisted &&
    (item.twistAfter === 'script'
      ? events.some((e) => e.type === 'script')
      : baseDone >= item.twistAfter);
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
