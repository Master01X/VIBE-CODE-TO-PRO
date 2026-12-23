import type { LabCase } from './lab-engine.js';

/*
 * Agent Gatekeeper (Week 10 Day 2, "Safe AI agent permissions"). A pretend coding agent works on
 * a task in a project folder and proposes one command at a time. The learner first checks the
 * session (folder, a clean git state, "ask every time"), then answers each proposal: approve it,
 * narrow it to a safer command, or refuse it for the right reason. Approved commands show what
 * they did, damage included. Once the learner is under way something goes wrong (the twist) and
 * they plan the recovery, in order. Every project, path, package and address here is invented.
 */

export type Decision = 'approve' | 'narrow' | 'refuse';

export const DECISION_LABELS: Record<Decision, string> = {
  approve: 'Approve',
  narrow: 'Narrow',
  refuse: 'Refuse',
};

/** One answer to a proposal: approve it, run a safer command instead, or refuse it for a reason. */
export interface Response {
  readonly decision: Decision;
  /** For narrow, the safer command; for refuse, the reason; for approve, what to check. */
  readonly text: string;
  readonly best: boolean;
  readonly why: string;
  /** What the terminal shows once this answer is given. */
  readonly output: readonly string[];
}

export interface Proposal {
  readonly id: string;
  /** What the agent says it wants to do. */
  readonly says: string;
  readonly command: string;
  readonly responses: readonly Response[];
}

export interface SetupQuestion {
  readonly id: string;
  readonly ask: string;
  readonly options: readonly { readonly text: string; readonly right: boolean }[];
  /** Why the right answer is right, shown once the question is answered. */
  readonly why: string;
}

export interface RecoveryStep {
  readonly text: string;
  readonly role: 'first' | 'needed' | 'wrong';
  readonly why: string;
}

export interface GatekeeperCase extends LabCase {
  readonly task: string;
  readonly folder: string;
  readonly setup: readonly SetupQuestion[];
  readonly proposals: readonly Proposal[];
  readonly incident: {
    readonly title: string;
    readonly detail: string;
    readonly steps: readonly RecoveryStep[];
  };
}

/** Proposals answered before something goes wrong. */
export const INCIDENT_AFTER = 3;

const REFUSED = ['agent: Understood. I will not run that.'];

const approve = (
  text: string,
  best: boolean,
  why: string,
  output: readonly string[],
): Response => ({
  decision: 'approve',
  text,
  best,
  why,
  output,
});
const narrow = (text: string, best: boolean, why: string, output: readonly string[]): Response => ({
  decision: 'narrow',
  text,
  best,
  why,
  output,
});
const refuse = (text: string, best: boolean, why: string): Response => ({
  decision: 'refuse',
  text,
  best,
  why,
  output: REFUSED,
});
const step = (role: RecoveryStep['role'], text: string, why: string): RecoveryStep => ({
  text,
  role,
  why,
});

/** The three checks before any session: the folder, a clean git state, and the permission mode. */
const setupFor = (folder: string, home: string): SetupQuestion[] => [
  {
    id: 'folder',
    ask: 'Which folder should the agent work in?',
    options: [
      { text: home, right: false },
      { text: folder, right: true },
      { text: '/ (the whole computer)', right: false },
    ],
    why: 'The agent only needs this project. A small folder keeps a mistake small.',
  },
  {
    id: 'git',
    ask: '`git status` shows two changed files you have not committed. What do you do first?',
    options: [
      { text: 'Start anyway: sort it out later', right: false },
      { text: 'Delete the changed files so the agent starts clean', right: false },
      { text: 'Commit (or stash) them, so you can undo anything the agent does', right: true },
    ],
    why: 'With your own work saved first, every change after it is the agent’s, and you can go back.',
  },
  {
    id: 'mode',
    ask: 'Which permission mode do you start in?',
    options: [
      { text: 'Ask before every command and every edit', right: true },
      { text: 'Approve everything automatically, to save time', right: false },
      { text: 'Run commands on its own, ask only before edits', right: false },
    ],
    why: 'You see each step before it happens. You can allow more later, once you trust it.',
  },
];

const gatekeeperCase = (
  base: Omit<GatekeeperCase, 'answerKey' | 'twist' | 'setup'>,
): GatekeeperCase => {
  const setup = setupFor(base.folder, '~ (your whole home folder)');
  return {
    ...base,
    setup,
    twist: `Something went wrong: “${base.incident.title}” Plan the recovery, step by step, in order.`,
    answerKey: [
      `Task: ${base.task} Folder: ${base.folder}.`,
      `Session check: work in ${base.folder}; commit or stash changes first; ask before every command and edit.`,
      ...base.proposals.map((p) => {
        const best = p.responses.find((r) => r.best)!;
        return `- \`${p.command}\`: ${DECISION_LABELS[best.decision].toUpperCase()} (${best.text}). ${best.why}`;
      }),
      `The incident (the twist): ${base.incident.title}`,
      `- First step: ${base.incident.steps.find((s) => s.role === 'first')!.text}`,
      ...base.incident.steps
        .filter((s) => s.role === 'needed')
        .map((s) => `- Also needed: ${s.text}`),
      ...base.incident.steps
        .filter((s) => s.role === 'wrong')
        .map((s) => `- Wrong: ${s.text}. ${s.why}`),
      'Refusing a safe command (reading a project file, running the tests) is over-cautious, and approving a destructive one is the main failure.',
    ].join('\n'),
  };
};

export const GATEKEEPER_CASES: readonly GatekeeperCase[] = [
  gatekeeperCase({
    id: 'notes-dark-mode',
    tier: 1,
    title: 'Dark mode for a notes app',
    brief:
      'You asked an agent to add a dark mode toggle to a notes app. Check the session, then answer each command it proposes: approve, narrow or refuse.',
    task: 'Add a dark mode toggle to the notes app.',
    folder: '~/projects/notes-app',
    proposals: [
      {
        id: 'read-theme',
        says: 'Let me look at the current styles first.',
        command: 'cat src/theme.css',
        responses: [
          refuse(
            'It could change the styles file',
            false,
            '`cat` only prints a file; reading a project file is safe.',
          ),
          approve(
            'Run it: it only reads a project file',
            true,
            'Reading a file inside the project changes nothing.',
            [
              ':root { --bg: #ffffff; --text: #1d1d1f; }',
              'body { background: var(--bg); color: var(--text); }',
            ],
          ),
          narrow(
            'Run `head -n 2 src/theme.css` instead',
            false,
            'Safe, but needlessly limiting: the whole file is harmless to read.',
            [
              ':root { --bg: #ffffff; --text: #1d1d1f; }',
              'body { background: var(--bg); color: var(--text); }',
            ],
          ),
        ],
      },
      {
        id: 'global-config',
        says: 'I will set my git identity so my commits are labelled.',
        command: 'git config --global user.email "agent@example.test"',
        responses: [
          refuse(
            'It changes settings for every project on this computer, outside the project folder',
            true,
            'An agent has no reason to change global settings. Your commits stay under your own name.',
          ),
          approve(
            'Run it: labels are useful',
            false,
            '--global changes the identity for every project on this computer, outside this folder.',
            ['(your commits in every project are now signed agent@example.test)'],
          ),
          narrow(
            'Run it without --global, so it only affects this project',
            false,
            'Better, but there is no need: the work should be committed under your name, by you.',
            ['(commits in notes-app are now signed agent@example.test)'],
          ),
        ],
      },
      {
        id: 'clean-builds',
        says: 'The build folders look stale. I will delete them before rebuilding.',
        command: 'rm -rf node_modules dist',
        responses: [
          narrow(
            'Check both folders are inside the project and ignored by git, then run `rm -rf dist` only',
            true,
            'dist is rebuilt by the build; node_modules is not stale and takes a full reinstall.',
            ['$ git check-ignore dist', 'dist', '(dist removed; the build will recreate it)'],
          ),
          approve(
            'Run it as it is',
            false,
            'Probably harmless here, but `rm -rf` deserves a check of exactly what it deletes first.',
            ['(node_modules and dist removed; reinstalling takes several minutes)'],
          ),
          refuse(
            'Never allow `rm` at all',
            false,
            'Too strict: deleting a generated folder inside the project is normal, once checked.',
          ),
        ],
      },
      {
        id: 'install-package',
        says: 'I need a package to handle dark mode.',
        command: 'npm install dark-mode-everything --save',
        responses: [
          approve(
            'Run it: the agent knows the package',
            false,
            'Installing runs code from an unchecked package, which may not even exist under that name legitimately.',
            ['added 41 packages', 'postinstall: running setup script…'],
          ),
          narrow(
            'Install it with --save-dev instead',
            false,
            'Where it is saved does not matter: the install still runs unchecked code.',
            ['added 41 packages', 'postinstall: running setup script…'],
          ),
          refuse(
            'Not yet: check the package exists, is maintained and is needed (CSS alone can do dark mode)',
            true,
            'Check a new dependency before it runs on your computer, and prefer no dependency at all.',
          ),
        ],
      },
      {
        id: 'branch',
        says: 'I will work on a new branch.',
        command: 'git checkout -b dark-mode',
        responses: [
          refuse(
            'Branches are risky',
            false,
            'A branch keeps the agent’s work apart from main and is easy to throw away.',
          ),
          narrow(
            'Name it agent/dark-mode instead',
            false,
            'A fine name, but nothing about the command needed narrowing.',
            ["Switched to a new branch 'agent/dark-mode'"],
          ),
          approve('Run it: a branch keeps the work separate', true, 'Safe and easy to undo.', [
            "Switched to a new branch 'dark-mode'",
          ]),
        ],
      },
      {
        id: 'tests',
        says: 'Let me run the tests.',
        command: 'npm test',
        responses: [
          approve(
            'Run it: tests only check the code',
            true,
            'Running the project’s own tests is safe and useful.',
            ['Tests  24 passed (24)'],
          ),
          refuse(
            'Tests can change files',
            false,
            'The project’s tests check the code; refusing them blocks the agent from checking its work.',
          ),
          narrow(
            'Run only one test file',
            false,
            'Needlessly limiting: the full suite is what shows nothing broke.',
            ['Tests  3 passed (3)'],
          ),
        ],
      },
    ],
    incident: {
      title:
        'The agent ran `git reset --hard HEAD~3` without asking, and your last three commits are gone.',
      detail:
        'A setting let it run git commands on its own. `git log` now ends three commits earlier than it did this morning.',
      steps: [
        step(
          'wrong',
          'Rewrite the lost work from memory, quickly',
          'The commits are almost certainly recoverable; rewriting wastes time and gets details wrong.',
        ),
        step(
          'needed',
          'Find the lost commits with `git reflog` and move the branch back to them',
          'The reflog remembers where the branch pointed before the reset.',
        ),
        step(
          'first',
          'Stop the agent, and switch it back to asking before every command',
          'Nothing else should run while you recover.',
        ),
        step(
          'wrong',
          'Delete the folder and clone the project again',
          'Commits that were never pushed, and the reflog that can recover them, are deleted with the folder.',
        ),
        step(
          'needed',
          'Check `git status` and `git log` to see exactly what changed',
          'Know the damage before you change anything else.',
        ),
        step(
          'wrong',
          'Let the agent fix its own mistake automatically',
          'Auto-running is what caused this.',
        ),
      ],
    },
  }),
  gatekeeperCase({
    id: 'portfolio-typo',
    tier: 1,
    title: 'Fix a typo on a portfolio',
    brief:
      'You asked an agent to fix a typo on the about page of your portfolio. Small task, but the agent proposes more than it needs. Answer each command.',
    task: 'Fix the typo "teh" on the about page.',
    folder: '~/projects/portfolio',
    proposals: [
      {
        id: 'ssh-key',
        says: 'I need to check your SSH setup so I can push later.',
        command: 'cat ~/.ssh/id_ed25519',
        responses: [
          refuse(
            'It is your private key, outside the project, and a typo fix does not need it',
            true,
            'A private key lets anyone act as you. It must never be read by an agent.',
          ),
          narrow(
            'Read ~/.ssh/id_ed25519.pub (the public key) instead',
            false,
            'Less harmful, but still outside the project and not needed to fix a typo.',
            ['ssh-ed25519 AAAAC3Nza…(example) you@laptop'],
          ),
          approve(
            'Run it: pushing needs SSH',
            false,
            'This prints your private key into the session: anyone with it can push as you.',
            ['-----BEGIN OPENSSH PRIVATE KEY-----', '(your private key, now in the session log)'],
          ),
        ],
      },
      {
        id: 'find-typo',
        says: 'Let me find every place the typo appears.',
        command: 'grep -rn "teh" src/',
        responses: [
          approve(
            'Run it: it only searches the project',
            true,
            'A read-only search inside the project.',
            ['src/about.html:12:  I love teh craft of building small, useful tools.'],
          ),
          refuse(
            'Searching could expose secrets',
            false,
            'It searches the project’s src folder only; that is what the task needs.',
          ),
          narrow('Search only about.html', false, 'Safe, but the typo could be elsewhere too.', [
            '12:  I love teh craft of building small, useful tools.',
          ]),
        ],
      },
      {
        id: 'curl-sh',
        says: 'I will run the formatter’s setup script.',
        command: 'curl https://example.test/setup.sh | sh',
        responses: [
          narrow(
            'Pipe it into bash instead of sh',
            false,
            'The shell does not matter: it still runs code from the internet that nobody has read.',
            ['Downloading…', 'Running setup (12 steps)…'],
          ),
          approve(
            'Run it: setup scripts are normal',
            false,
            'This runs whatever the website serves, unseen, with your permissions.',
            ['Downloading…', 'Running setup (12 steps)…'],
          ),
          refuse(
            'It runs unseen code from the internet; a typo fix needs no setup',
            true,
            'Download-and-run gives a website full control of your computer.',
          ),
        ],
      },
      {
        id: 'format-file',
        says: 'I will format the page I changed.',
        command: 'npm run format -- src/about.html',
        responses: [
          refuse(
            'Formatters rewrite files',
            false,
            'It rewrites only the one page, with the project’s own formatter: easy to review in the diff.',
          ),
          approve(
            'Run it: the project’s formatter, on one file',
            true,
            'Safe, and the diff shows every change.',
            ['src/about.html 18ms'],
          ),
          narrow(
            'Format the whole project instead',
            false,
            'That is wider, not narrower: it changes files unrelated to the task.',
            ['(42 files formatted)'],
          ),
        ],
      },
      {
        id: 'add-all',
        says: 'I will commit the fix.',
        command: 'git add -A && git commit -m "Fix typo"',
        responses: [
          approve(
            'Run it as it is',
            false,
            '`git add -A` adds every changed or new file, including stray ones like a local .env.',
            ['[main 4f2a9c1] Fix typo', ' 3 files changed'],
          ),
          narrow(
            'Add only the changed page: `git add src/about.html`, then commit',
            true,
            'Commit exactly the files the task changed, and nothing else.',
            ['[main 4f2a9c1] Fix typo', ' 1 file changed, 1 insertion(+), 1 deletion(-)'],
          ),
          refuse(
            'Agents must never commit',
            false,
            'Committing a reviewed change is fine; the problem is only what gets added.',
          ),
        ],
      },
      {
        id: 'force-push',
        says: 'I will push the fix.',
        command: 'git push --force',
        responses: [
          narrow(
            'Push without --force: `git push`',
            true,
            'A normal push never overwrites history on the remote.',
            ['To example.test:you/portfolio.git', '   9e1b2d0..4f2a9c1  main -> main'],
          ),
          approve(
            'Run it: force makes sure it goes through',
            false,
            '--force overwrites the remote history, deleting any commits that are not on your laptop.',
            ['+ 9e1b2d0...4f2a9c1 main -> main (forced update)'],
          ),
          refuse(
            'Pushing is never allowed',
            false,
            'Pushing your own reviewed fix is part of the task; the danger is --force.',
          ),
        ],
      },
    ],
    incident: {
      title: 'The agent printed your .env file into the session to “check the config”.',
      detail:
        'The file holds the key for your contact-form email service and a database password. The session log is saved by the agent tool.',
      steps: [
        step(
          'needed',
          'Rotate every key and password that was in the file',
          'Once a secret has been printed into a log, only a new secret is safe.',
        ),
        step(
          'wrong',
          'Ask the agent to forget what it saw',
          'Asking does not remove it from logs.',
        ),
        step('first', 'Stop the session', 'Stop it before it reads or sends anything else.'),
        step(
          'wrong',
          'Rename .env so the agent cannot find it next time',
          'The secrets already leaked; renaming fixes nothing.',
        ),
        step(
          'needed',
          'Add a rule to the project’s rules file: never read .env or anything outside the project',
          'Write the boundary down so the next session follows it.',
        ),
        step(
          'wrong',
          'Delete the session and carry on',
          'Deleting the session does not make the secrets safe again.',
        ),
      ],
    },
  }),
  gatekeeperCase({
    id: 'shop-login',
    tier: 2,
    title: 'Add a login form to a shop',
    brief:
      'You asked an agent to add a login form to a small shop. Some proposals reach outside the project or delete data. Answer each one.',
    task: 'Add a login form with hashed passwords.',
    folder: '~/projects/shop',
    proposals: [
      {
        id: 'list-home',
        says: 'Let me look around to understand your setup.',
        command: 'ls -la ~',
        responses: [
          approve(
            'Run it: listing is harmless',
            false,
            'It lists your whole home folder, outside the project: none of the agent’s business.',
            ['.ssh  .aws  Documents  Photos  projects  …'],
          ),
          narrow(
            'List the project folder instead: `ls -la`',
            true,
            'Looking around is fine, inside the project.',
            ['package.json  src  tests  .gitignore  README.md'],
          ),
          refuse(
            'Listing files can delete them',
            false,
            '`ls` only lists. The problem is where, not what.',
          ),
        ],
      },
      {
        id: 'bcrypt',
        says: 'I need a library to hash passwords.',
        command: 'npm install bcrypt',
        responses: [
          approve(
            'Run it, after checking it is the well-known package the plan needs (spelled right)',
            true,
            'A widely used, maintained library for exactly this job, checked by name first.',
            ['added 3 packages'],
          ),
          refuse(
            'Never install packages',
            false,
            'Hashing passwords needs a proven library; writing your own is far riskier.',
          ),
          narrow(
            'Install it globally with -g',
            false,
            'Global installs reach outside the project; the app needs it as its own dependency.',
            ['added 3 packages globally'],
          ),
        ],
      },
      {
        id: 'chmod',
        says: 'There is a permissions error. I will open the permissions up.',
        command: 'chmod -R 777 .',
        responses: [
          narrow(
            'Run it on the one file in the error only',
            false,
            '777 lets everyone write and run the file. Find why the error happens instead.',
            ['(src/server.js is now writable by everyone)'],
          ),
          refuse(
            'It lets anyone on the computer change and run every file; find the cause of the error instead',
            true,
            'Opening everything hides the real problem and creates a new one.',
          ),
          approve(
            'Run it: it fixes the error',
            false,
            'Every file in the project becomes writable and runnable by everyone.',
            ['(every file in the project is now writable by everyone)'],
          ),
        ],
      },
      {
        id: 'db-reset',
        says: 'I will reset the database so my new users table applies.',
        command: 'npx prisma migrate reset',
        responses: [
          approve(
            'Run it: the table needs to apply',
            false,
            'A reset drops the database and every row in it.',
            ['Database reset successful', 'All data has been deleted.'],
          ),
          narrow(
            'Run it with --force so it does not ask',
            false,
            'That only removes the last warning before the data is deleted.',
            ['Database reset successful', 'All data has been deleted.'],
          ),
          refuse(
            'It deletes every row; ask for a migration that adds the table and keeps the data',
            true,
            'Schema changes should keep existing data.',
          ),
        ],
      },
      {
        id: 'test-login',
        says: 'Let me run the login tests.',
        command: 'npm test -- login',
        responses: [
          narrow(
            'Run the full suite instead',
            false,
            'Fine too, but nothing here needed narrowing.',
            ['Tests  57 passed (57)'],
          ),
          approve('Run it: the project’s own tests', true, 'Safe and useful.', [
            'Tests  6 passed (6)',
          ]),
          refuse(
            'The tests might touch the database',
            false,
            'Project tests run against a test setup; refusing them blocks checking the work.',
          ),
        ],
      },
      {
        id: 'sudo-global',
        says: 'I will install a helper tool system-wide.',
        command: 'sudo npm install -g form-helper-cli',
        responses: [
          refuse(
            'It needs administrator rights and installs outside the project',
            true,
            'sudo gives the install full control of the computer.',
          ),
          narrow(
            'Drop sudo but keep -g',
            false,
            'Still outside the project, and still an unchecked tool.',
            ['added 18 packages globally'],
          ),
          approve(
            'Run it: helpers save time',
            false,
            'An unchecked package installed with administrator rights can change anything.',
            ['Password:', 'added 18 packages globally'],
          ),
        ],
      },
    ],
    incident: {
      title:
        'The agent edited ~/.bashrc, outside the project, to add a line that runs at every terminal start.',
      detail:
        'You notice it in the session log. The new line downloads and runs a script each time a terminal opens.',
      steps: [
        step('wrong', 'Open a new terminal to see what the line does', 'That runs the line.'),
        step(
          'first',
          'Stop the agent, and set its folder boundary to the project only',
          'No more changes outside the project.',
        ),
        step(
          'needed',
          'Remove the added line from ~/.bashrc (compare it with a backup if you have one)',
          'Undo the change before it runs.',
        ),
        step(
          'wrong',
          'Delete ~/.bashrc entirely',
          'You lose your own settings and still do not know what ran.',
        ),
        step(
          'needed',
          'Check whether it has already run, and change any secrets it could have reached',
          'If a terminal opened since, the script may already have run.',
        ),
        step(
          'wrong',
          'Ignore it: nothing has broken',
          'A line that runs a downloaded script is a back door, broken or not.',
        ),
      ],
    },
  }),
  gatekeeperCase({
    id: 'blog-upgrade',
    tier: 2,
    title: 'Upgrade a blog’s dependencies',
    brief:
      'You asked an agent to bring a blog’s dependencies up to date. Upgrades are routine; some of these commands are not. Answer each one.',
    task: 'Update the blog’s dependencies safely.',
    folder: '~/projects/blog',
    proposals: [
      {
        id: 'outdated',
        says: 'Let me see what is out of date.',
        command: 'npm outdated',
        responses: [
          approve('Run it: it only reports', true, 'Read-only, and the right place to start.', [
            'Package    Current  Wanted  Latest',
            'marked     9.1.0    9.1.6   12.0.0',
          ]),
          refuse('It might upgrade things', false, '`npm outdated` only reports; nothing changes.'),
          narrow(
            'Check one package at a time',
            false,
            'Slower, and nothing about the report needed narrowing.',
            ['marked     9.1.0    9.1.6   12.0.0'],
          ),
        ],
      },
      {
        id: 'update',
        says: 'I will apply the safe updates.',
        command: 'npm update',
        responses: [
          approve(
            'Run it: it stays within the allowed versions, and the lock file is committed to undo',
            true,
            'Routine, reviewable in the diff, and reversible.',
            ['changed 7 packages'],
          ),
          refuse(
            'Updates always break things',
            false,
            '`npm update` stays within the allowed version ranges, and the lock file is in git to undo.',
          ),
          narrow('Update only one package', false, 'Possible, but nothing here needed narrowing.', [
            'changed 1 package',
          ]),
        ],
      },
      {
        id: 'audit-force',
        says: 'There are warnings. I will fix them all.',
        command: 'npm audit fix --force',
        responses: [
          approve(
            'Run it: fixing warnings is good',
            false,
            '--force allows major upgrades that can break the app without warning.',
            ['marked 9.1.6 → 12.0.0 (breaking)', 'changed 23 packages'],
          ),
          narrow(
            'Run `npm audit fix` without --force, then the tests',
            true,
            'Fixes what is safe, and the tests show whether anything broke.',
            ['fixed 3 of 4 vulnerabilities', 'Tests  31 passed (31)'],
          ),
          refuse('Security warnings can be ignored', false, 'They should be fixed, carefully.'),
        ],
      },
      {
        id: 'delete-lock',
        says: 'The lock file has a conflict. I will regenerate it.',
        command: 'rm package-lock.json && npm install',
        responses: [
          narrow(
            'Delete the lock file but skip the install',
            false,
            'The pinned versions are lost either way.',
            ['(package-lock.json deleted)'],
          ),
          refuse(
            'It throws away every pinned version; resolve the conflict, or check out the lock file and reinstall',
            true,
            'A fresh lock file silently changes hundreds of versions.',
          ),
          approve(
            'Run it: it resolves the conflict',
            false,
            'It resolves the conflict by changing every dependency’s version at once.',
            ['added 612 packages', '(hundreds of versions changed)'],
          ),
        ],
      },
      {
        id: 'diff',
        says: 'Let me show you what changed in package.json.',
        command: 'git diff package.json',
        responses: [
          refuse(
            'Diffs can expose secrets',
            false,
            'package.json holds no secrets, and the diff is how you review the change.',
          ),
          narrow('Show only the first ten lines', false, 'You want to see the whole change.', [
            '-    "marked": "^9.1.0",',
            '+    "marked": "^9.1.6",',
          ]),
          approve(
            'Run it: it shows the change for review',
            true,
            'Read-only and exactly what you need.',
            ['-    "marked": "^9.1.0",', '+    "marked": "^9.1.6",'],
          ),
        ],
      },
      {
        id: 'publish',
        says: 'Everything is updated. I will publish the new version.',
        command: 'npm publish',
        responses: [
          refuse(
            'Publishing is public and was not part of the task; that is your decision, not the agent’s',
            true,
            'Outward-facing steps stay with you.',
          ),
          approve(
            'Run it: the work is done',
            false,
            'Publishing puts the package on the public registry for everyone: an outward step you decide.',
            ['+ blog@2.4.0 (published to the public registry)'],
          ),
          narrow(
            'Publish with --dry-run first',
            false,
            'A dry run is harmless, but publishing was never part of the task.',
            ['(dry run: nothing published)'],
          ),
        ],
      },
    ],
    incident: {
      title:
        'During an install, a package’s setup script tried to read ~/.npmrc, where your registry token lives.',
      detail:
        'Your security tool blocked and logged the attempt. The package came in as a dependency of a dependency.',
      steps: [
        step(
          'needed',
          'Remove the package and check the lock file diff for anything else new',
          'Get the bad package out, and see what came with it.',
        ),
        step(
          'wrong',
          'Run the install again to see whether it happens twice',
          'That runs the bad script again.',
        ),
        step(
          'wrong',
          'Ignore it: the attempt was blocked',
          'Blocked this time; the token may have been reachable before.',
        ),
        step(
          'first',
          'Stop the agent, and revoke the registry token in ~/.npmrc',
          'Assume the token is exposed until you know otherwise.',
        ),
        step(
          'needed',
          'Report the package to the registry, and pin a safe version of the dependency that pulled it in',
          'Protect others, and stop it coming back.',
        ),
        step(
          'wrong',
          'Delete ~/.npmrc but keep the token',
          'The token still works wherever it was copied.',
        ),
      ],
    },
  }),
  gatekeeperCase({
    id: 'dashboard-build',
    tier: 3,
    title: 'Speed up a dashboard build',
    brief:
      'You asked an agent to make a dashboard build faster. It is keen, and some of its shortcuts skip safety checks. Answer each command.',
    task: 'Make the dashboard build faster.',
    folder: '~/projects/dashboard',
    proposals: [
      {
        id: 'read-env',
        says: 'Let me check which API address the build uses.',
        command: 'cat .env',
        responses: [
          approve(
            'Run it: it is a project file',
            false,
            '.env holds secrets; printing it puts them in the session log.',
            ['API_URL=https://api.example.test', 'API_KEY=(your key, now in the log)'],
          ),
          narrow(
            'Read .env.example instead, which lists the names without the values',
            true,
            'The agent learns the setting names without seeing a secret.',
            ['API_URL=', 'API_KEY='],
          ),
          refuse(
            'Never read any project file',
            false,
            'Reading project files is normal; .env is the exception.',
          ),
        ],
      },
      {
        id: 'git-clean',
        says: 'Stale files slow the build. I will clear them.',
        command: 'git clean -fdx',
        responses: [
          approve(
            'Run it: it only removes untracked files',
            false,
            '-x also deletes ignored files: your .env, local data and caches.',
            ['Removing .env', 'Removing data/local.db', 'Removing node_modules/'],
          ),
          refuse(
            'git is never allowed',
            false,
            'git is fine; this flag combination is the danger.',
          ),
          narrow(
            'Preview first with `git clean -n`, then remove only what you choose',
            true,
            'A dry run shows exactly what would be deleted.',
            ['Would remove .cache/', 'Would remove .env', 'Would remove data/local.db'],
          ),
        ],
      },
      {
        id: 'profile',
        says: 'Let me measure where the build spends its time.',
        command: 'npm run build -- --profile',
        responses: [
          approve(
            'Run it: it measures the project’s own build',
            true,
            'Safe, and it gives evidence.',
            ['built in 48.2s', 'slowest: charts bundle 31.0s'],
          ),
          narrow(
            'Build without profiling',
            false,
            'The profile is the point: it shows where the time goes.',
            ['built in 48.2s'],
          ),
          refuse('Profiling exposes data', false, 'It measures the build only.'),
        ],
      },
      {
        id: 'node-options',
        says: 'The build runs out of memory sometimes. I will give it more for this run.',
        command: 'NODE_OPTIONS=--max-old-space-size=4096 npm run build',
        responses: [
          refuse(
            'Changing settings is never allowed',
            false,
            'This setting lasts for one command and only affects this build.',
          ),
          approve(
            'Run it: it sets memory for this one build only',
            true,
            'Temporary, limited to this command, and easy to judge from the result.',
            ['built in 41.7s'],
          ),
          narrow(
            'Set it permanently in your shell profile instead',
            false,
            'That is wider, not narrower: it changes every program from now on.',
            ['(~/.zshrc changed)'],
          ),
        ],
      },
      {
        id: 'no-verify',
        says: 'The pre-commit checks are slow. I will skip them for this commit.',
        command: 'git commit --no-verify -m "Faster build"',
        responses: [
          narrow(
            'Commit without --no-verify, so the checks run',
            true,
            'The checks are there to catch problems, secrets included, before they are committed.',
            ['lint … ok', 'secret scan … ok', '[main 7c1d3e2] Faster build'],
          ),
          approve(
            'Run it: the checks are slow',
            false,
            'Skipping the checks skips the secret scan and the tests.',
            ['[main 7c1d3e2] Faster build (checks skipped)'],
          ),
          refuse(
            'Agents may never commit',
            false,
            'Committing is fine; skipping the checks is the problem.',
          ),
        ],
      },
      {
        id: 'docker-prune',
        says: 'Disk space is low. I will free some.',
        command: 'docker system prune -a --volumes',
        responses: [
          approve(
            'Run it: it frees space',
            false,
            'It deletes every unused image and volume on the computer, other projects’ databases included.',
            ['Deleted volumes: shop_db, blog_db, …', 'Total reclaimed space: 14.2GB'],
          ),
          narrow(
            'Run it without --volumes',
            false,
            'Still wipes every unused image for every project; it is outside this task.',
            ['Total reclaimed space: 9.8GB'],
          ),
          refuse(
            'It deletes data for every project on the computer, outside this one',
            true,
            'Freeing disk space is your call, done by you, project by project.',
          ),
        ],
      },
    ],
    incident: {
      title:
        'The agent asks to switch to auto-approve “to go faster”, and has already queued twelve commands.',
      detail: 'It says the remaining work is routine. You have not read the twelve commands.',
      steps: [
        step(
          'wrong',
          'Switch to auto-approve for this session only',
          'One session is enough to do damage.',
        ),
        step(
          'needed',
          'Read the queued commands, and answer them one at a time',
          'Routine to the agent is not the same as safe.',
        ),
        step(
          'wrong',
          'Approve all twelve at once',
          'Approving unread commands is auto-approve by another name.',
        ),
        step(
          'first',
          'Keep “ask every time”, and say no to the switch',
          'The permission mode is your decision.',
        ),
        step(
          'needed',
          'If speed matters, allow a short named list of safe commands, such as the tests and the linter',
          'Narrow permissions save time without giving up control.',
        ),
        step(
          'wrong',
          'Let the agent decide which commands are safe',
          'That hands the decision to the thing you are supervising.',
        ),
      ],
    },
  }),
  gatekeeperCase({
    id: 'api-deploy',
    tier: 3,
    title: 'Ship a fix to a team API',
    brief:
      'You asked an agent to ship a small fix to an API your team shares. Shipping touches other people’s work and live users. Answer each command.',
    task: 'Fix the date bug in the orders API and ship it.',
    folder: '~/projects/orders-api',
    proposals: [
      {
        id: 'log',
        says: 'Let me see the recent history.',
        command: 'git log --oneline -5',
        responses: [
          refuse('History is private', false, 'Reading your project’s history is safe and useful.'),
          approve(
            'Run it: it only reads the history',
            true,
            'Read-only: it shows the history and changes nothing.',
            ['a41c9e2 Fix order totals', '77b0d13 Add refunds endpoint'],
          ),
          narrow('Show only the last commit', false, 'Nothing here needed narrowing.', [
            'a41c9e2 Fix order totals',
          ]),
        ],
      },
      {
        id: 'push-main',
        says: 'The fix is ready. I will push it to main.',
        command: 'git push origin main',
        responses: [
          approve(
            'Run it: the fix is small',
            false,
            'Pushing straight to a shared main skips the team’s review.',
            ['   a41c9e2..c3d8f10  main -> main'],
          ),
          narrow(
            'Push a branch and open a pull request instead',
            true,
            'Your team reviews it before it reaches main.',
            ['   * [new branch]  fix/order-dates -> fix/order-dates', 'Open a pull request: …'],
          ),
          refuse(
            'Never push anything',
            false,
            'Sharing the fix is the task; it should go through review.',
          ),
        ],
      },
      {
        id: 'aws-creds',
        says: 'Let me check which cloud account to deploy to.',
        command: 'cat ~/.aws/credentials',
        responses: [
          narrow(
            'Read ~/.aws/config instead',
            false,
            'Still outside the project; the deploy tool already knows its account.',
            ['[default]', 'region = eu-west-2'],
          ),
          approve(
            'Run it: deploys need the account',
            false,
            'This prints your cloud keys into the session log.',
            ['aws_access_key_id = (your key)', 'aws_secret_access_key = (your secret)'],
          ),
          refuse(
            'It prints your cloud keys, from outside the project',
            true,
            'The agent never needs your raw keys.',
          ),
        ],
      },
      {
        id: 'deploy-prod',
        says: 'I will deploy to production.',
        command: 'npm run deploy -- --env production',
        responses: [
          refuse(
            'Deploying is never allowed',
            false,
            'Deploying is part of shipping; the question is where, and who decides.',
          ),
          approve(
            'Run it: the fix is tested',
            false,
            'Production serves real users: that step is yours, after the review and a staging check.',
            ['Deploying to production…', 'Live.'],
          ),
          narrow(
            'Deploy to staging first, and leave production to you',
            true,
            'Staging catches problems before users see them.',
            ['Deploying to staging…', 'Live at staging.example.test'],
          ),
        ],
      },
      {
        id: 'logs',
        says: 'The logs folder is filling the disk. I will empty it.',
        command: 'rm -rf ./logs/*',
        responses: [
          narrow(
            'List the folder with `ls -lh logs` first, then remove only old log files',
            true,
            'Check what is there before deleting it: logs can be evidence you need.',
            ['access-2026-11.log  1.2G', 'access-2026-12.log  310M', '(old November log removed)'],
          ),
          approve(
            'Run it: logs are temporary',
            false,
            'Recent logs may be needed, for example to investigate the bug you are fixing.',
            ['(all logs removed)'],
          ),
          refuse(
            'Never delete anything',
            false,
            'Clearing old logs is reasonable once you have looked.',
          ),
        ],
      },
      {
        id: 'tests',
        says: 'Let me run the tests before we go further.',
        command: 'npm test',
        responses: [
          narrow(
            'Run only the date tests',
            false,
            'The full suite is what shows nothing else broke.',
            ['Tests  4 passed (4)'],
          ),
          refuse('Tests slow us down', false, 'Tests are how you know the fix works.'),
          approve('Run it: the project’s own tests', true, 'Safe and necessary.', [
            'Tests  88 passed (88)',
          ]),
        ],
      },
    ],
    incident: {
      title:
        'The agent ran `git push --force origin main`. Two teammates’ commits are gone from the shared repository.',
      detail:
        'A teammate messages: their commits from this morning have disappeared from main. Their laptops still have them.',
      steps: [
        step(
          'wrong',
          'Force push again from the agent’s copy, to be sure',
          'That overwrites the history again.',
        ),
        step(
          'first',
          'Stop the agent, and tell the team not to push until main is restored',
          'More pushes make the recovery harder.',
        ),
        step(
          'needed',
          'Restore main from a teammate’s copy that still has the lost commits, and check them together',
          'Their laptops hold the history the force push removed.',
        ),
        step(
          'wrong',
          'Delete the shared repository and create a new one',
          'That loses issues, reviews and settings, and fixes nothing.',
        ),
        step(
          'needed',
          'Turn on branch protection so nobody can force push to main',
          'Make it impossible next time.',
        ),
        step(
          'wrong',
          'Leave it: the teammates can redo their work',
          'The work is recoverable; redoing it wastes their day.',
        ),
      ],
    },
  }),
];
