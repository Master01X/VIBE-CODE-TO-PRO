import { placeAnswer, type LabCase } from './lab-engine.js';

/*
 * Check Runner (Week 10 Day 3, "Linting, Formatting and Type Checking"). An agent ran a
 * project's three checks and pasted every finding in one list. For each finding the learner says
 * which check reported it, reads what it means, then picks a fix: some fix the cause, some only
 * silence the check, some clear the finding and break the app. Once they are under way the agent
 * says it made the rest pass (the twist): the learner accepts or rejects each of its changes and
 * writes the request it goes back with. Every project and file here is invented.
 */

export type Check = 'formatter' | 'linter' | 'types';

export const CHECKS: readonly { readonly id: Check; readonly label: string }[] = [
  { id: 'formatter', label: 'Formatter' },
  { id: 'linter', label: 'Linter' },
  { id: 'types', label: 'Type checker' },
];

/**
 * What a fix does: repairs the cause, changes a rule on purpose, silences the check, clears the
 * finding but breaks the app, or leaves the finding where it was.
 */
export type FixKind = 'cause' | 'rule' | 'silence' | 'breaks' | 'still';

export const FIX_LABELS: Record<FixKind, string> = {
  cause: 'fixes the cause',
  rule: 'changes the rule on purpose',
  silence: 'only silences the check',
  breaks: 'clears the finding, breaks the app',
  still: 'does not clear the finding',
};

export interface Fix {
  readonly kind: FixKind;
  readonly text: string;
  readonly why: string;
  /** What the terminal shows once this fix is chosen. */
  readonly diff: readonly string[];
}

export interface Finding {
  readonly id: string;
  readonly check: Check;
  readonly file: string;
  /** The line the finding points at. */
  readonly line: number;
  /** The finding exactly as the check prints it. */
  readonly output: string;
  /** The code around it; the first line has number `from`. */
  readonly from: number;
  readonly code: readonly string[];
  readonly causes: readonly string[];
  /** Index of the right cause. */
  readonly cause: number;
  readonly fixes: readonly Fix[];
  /** Index of the best fix. */
  readonly best: number;
}

/** One of the agent's own changes, to accept or reject. */
export interface AgentChange {
  readonly id: string;
  readonly file: string;
  readonly says: string;
  readonly diff: readonly string[];
  readonly accept: boolean;
  readonly why: string;
  /** For a rejected change, what to ask for instead. */
  readonly instead?: string;
}

export interface CheckCase extends LabCase {
  readonly project: string;
  readonly findings: readonly Finding[];
  readonly changes: readonly AgentChange[];
  /** A request that would send the rejected changes back well. Shown in the debrief. */
  readonly modelRequest: string;
}

/** Findings fixed before the agent sends its own changes. */
export const TWIST_AFTER = 2;

const fix = (kind: FixKind, text: string, why: string, ...diff: string[]): Fix => ({
  kind,
  text,
  why,
  diff,
});

/** A finding as written below: the right cause and the best fix come first. */
interface FindingDraft {
  readonly id: string;
  readonly file: string;
  readonly from: number;
  readonly code: readonly string[];
  /** The text on the finding's line that the check points at. */
  readonly at: string;
  /** A linter rule, a TypeScript code, or nothing for the formatter. */
  readonly rule?: string;
  readonly message?: string;
  readonly causes: readonly [string, string, string];
  readonly fixes: readonly [Fix, Fix, Fix];
}

/** The line and column come from the code itself, so the output always matches what is shown. */
const buildFinding = (caseId: string, draft: FindingDraft): Finding => {
  const row = draft.code.findIndex((text) => text.includes(draft.at));
  const line = draft.from + row;
  const column = draft.code[row]!.indexOf(draft.at) + 1;
  const check: Check = !draft.rule ? 'formatter' : draft.rule.startsWith('TS') ? 'types' : 'linter';
  const output = {
    formatter: `[warn] ${draft.file}: Code style issues found. Run Prettier with --write to fix.`,
    linter: `${draft.file}\n  ${line}:${column}  error  ${draft.message}  ${draft.rule}`,
    types: `${draft.file}:${line}:${column} - error ${draft.rule}: ${draft.message}`,
  }[check];
  const causes = placeAnswer(draft.causes, 0, caseId, `cause:${draft.id}`);
  const fixes = placeAnswer(draft.fixes, 0, caseId, `fix:${draft.id}`);
  return {
    id: draft.id,
    check,
    file: draft.file,
    line,
    output,
    from: draft.from,
    code: draft.code,
    causes: causes.options,
    cause: causes.answer,
    fixes: fixes.options,
    best: fixes.answer,
  };
};

const checkLabel = (check: Check) => CHECKS.find(({ id }) => id === check)!.label;

const checkCase = (
  draft: Omit<CheckCase, 'answerKey' | 'twist' | 'findings' | 'modelRequest'> & {
    readonly findings: readonly FindingDraft[];
  },
): CheckCase => {
  const findings = draft.findings.map((finding) => buildFinding(draft.id, finding));
  const rejected = draft.changes.filter((change) => !change.accept);
  const modelRequest = [
    'I am not accepting these changes, because they hide problems instead of fixing them:',
    ...rejected.map((change) => `- ${change.file}: ${change.instead}`),
    `Change only ${[...new Set(rejected.map((change) => change.file))].join(' and ')}, plus the code those fixes need. Do not add disable comments, do not use \`any\`, do not loosen the configuration or the scripts, and do not delete code that is checked.`,
    'Show me the diff, then run `npm run check` again and show the full output.',
  ].join('\n');
  return {
    id: draft.id,
    tier: draft.tier,
    title: draft.title,
    brief: draft.brief,
    project: draft.project,
    changes: draft.changes,
    findings,
    modelRequest,
    twist:
      'The agent says: “I made the rest of the project pass too. All checks are green!” Open its changes, accept or reject each one, and write the request you send back.',
    answerKey: [
      ...findings.map((f) => {
        const best = f.fixes[f.best]!;
        return `- ${f.output.replace(/\s+/g, ' ')} → ${checkLabel(f.check)}. Cause: ${f.causes[f.cause]!}. Best fix: ${best.text} (${best.why}) Poor fixes: ${f.fixes
          .filter((other) => other !== best)
          .map((other) => `${other.text} (${FIX_LABELS[other.kind]})`)
          .join('; ')}.`;
      }),
      'The agent’s changes (the twist):',
      ...draft.changes.map(
        (c) => `- ${c.file}, “${c.says}”: ${c.accept ? 'ACCEPT' : 'REJECT'}. ${c.why}`,
      ),
      'A good request back names what to redo and in which files, forbids shortcuts (disable comments, `any`, looser configuration, deleting checked code), and asks for the diff and a fresh `npm run check` as proof. For example:',
      modelRequest,
    ].join('\n'),
  };
};

const LAYOUT_CAUSES = [
  'The layout does not match the project style; the code itself may be fine',
  'The file has a mistake that stops it from running',
  'The file is too long and has to be split',
] as const;

export const CHECK_CASES: readonly CheckCase[] = [
  checkCase({
    id: 'water-tracker',
    tier: 1,
    title: 'Water tracker: four findings',
    brief:
      'An agent added a daily goal to your water tracker, then ran the checks. Sort each finding, read what it means and choose the fix.',
    project: 'water-tracker',
    findings: [
      {
        id: 'unused',
        file: 'src/water.js',
        from: 3,
        code: [
          'export function addGlass(entries) {',
          '  const oldTotal = entries.length;',
          '  entries.push({ ml: 250, done: true });',
          '  return entries;',
          '}',
        ],
        at: 'oldTotal',
        rule: 'no-unused-vars',
        message: "'oldTotal' is assigned a value but never used",
        causes: [
          'A value is stored in `oldTotal`, and nothing ever reads it',
          'The name `oldTotal` is spelled wrong',
          'The list is empty, so there is no total',
        ],
        fixes: [
          fix(
            'cause',
            'Delete the `oldTotal` line',
            'It is a leftover: nothing needs it.',
            '-   const oldTotal = entries.length;',
          ),
          fix(
            'silence',
            'Add `// eslint-disable-next-line no-unused-vars` above it',
            'The leftover line stays; only the warning is gone.',
            '+   // eslint-disable-next-line no-unused-vars',
            '    const oldTotal = entries.length;',
          ),
          fix(
            'breaks',
            'Delete the whole `addGlass` function',
            'The finding goes away, and so does adding a glass.',
            '- export function addGlass(entries) { … }',
          ),
        ],
      },
      {
        id: 'loose-equals',
        file: 'src/water.js',
        from: 21,
        code: [
          '// entry.done is true or false',
          "if (entry.done == 'true') {",
          '  finished += 1;',
          '}',
        ],
        at: '==',
        rule: 'eqeqeq',
        message: "Expected '===' and instead saw '=='",
        causes: [
          'It compares true or false with the text `true`, using a loose comparison',
          'One of the two equals signs is a typing mistake',
          '`entry.done` does not exist',
        ],
        fixes: [
          fix(
            'cause',
            'Compare with a real true: `entry.done === true`',
            'Both sides are now the same kind of value, so finished entries are counted.',
            "- if (entry.done == 'true') {",
            '+ if (entry.done === true) {',
          ),
          fix(
            'still',
            "Swap the sides: `'true' == entry.done`",
            'It is the same loose comparison, so the linter reports it again.',
            "- if (entry.done == 'true') {",
            "+ if ('true' == entry.done) {",
          ),
          fix(
            'silence',
            'Turn the `eqeqeq` rule off in the ESLint configuration',
            'The comparison is still wrong, and the next one will not be reported at all.',
            "+   eqeqeq: 'off',",
          ),
        ],
      },
      {
        id: 'text-goal',
        file: 'src/goal.ts',
        from: 7,
        code: [
          '// setGoal(glasses: number)',
          "const typed = String(form.get('goal'));",
          'setGoal(typed);',
        ],
        at: 'typed);',
        rule: 'TS2345',
        message: "Argument of type 'string' is not assignable to parameter of type 'number'.",
        causes: [
          '`setGoal` needs a number, but it is given the text from the form',
          'The form has no field called `goal`',
          '`setGoal` was never written',
        ],
        fixes: [
          fix(
            'cause',
            'Convert it with `Number(typed)`, and refuse anything that is not a whole number above 0',
            'The value is a real number by the time it reaches `setGoal`, and bad input is caught.',
            '+ const goal = Number(typed);',
            '+ if (!Number.isInteger(goal) || goal < 1) return showGoalError();',
            '- setGoal(typed);',
            '+ setGoal(goal);',
          ),
          fix(
            'silence',
            'Add `// @ts-ignore` above the line',
            'Text still reaches `setGoal`; you just stop hearing about it.',
            '+ // @ts-ignore',
            '  setGoal(typed);',
          ),
          fix(
            'breaks',
            'Change `setGoal` so it stores text',
            'The check passes, but sums with the goal now work on text.',
            '- // setGoal(glasses: number)',
            '+ // setGoal(glasses: string)',
          ),
        ],
      },
      {
        id: 'layout',
        file: 'src/water.js',
        from: 30,
        code: ['const   sizes=[250,330 , 500]', 'const label = "ml"'],
        at: 'const   sizes',
        causes: LAYOUT_CAUSES,
        fixes: [
          fix(
            'cause',
            'Run `npm run format`, which rewrites the layout',
            'Layout is the one kind of finding a tool can safely fix for you.',
            '$ npm run format',
            'src/water.js 21ms',
          ),
          fix(
            'silence',
            'Add `src/water.js` to `.prettierignore`',
            'The file stays messy, and nobody checks its layout again.',
            '+ src/water.js',
          ),
          fix(
            'still',
            'Tidy the spaces by hand until it looks right',
            'Looking right is not matching the style exactly: the quotes and semicolons still fail.',
            '- const   sizes=[250,330 , 500]',
            '+ const sizes = [250, 330, 500]',
          ),
        ],
      },
    ],
    changes: [
      {
        id: 'import',
        file: 'src/history.js',
        says: 'Removed an import that nothing uses.',
        diff: ["- import { sum } from './math.js';"],
        accept: true,
        why: 'Nothing in the file uses it, so deleting it fixes the cause.',
      },
      {
        id: 'typo',
        file: 'src/summary.js',
        says: 'Handled the “not defined” error.',
        diff: ['+ // eslint-disable-next-line no-undef', '  showTotl(total);'],
        accept: false,
        why: '`showTotl` is a spelling mistake. The page will crash there, now without a warning.',
        instead: 'correct the misspelled name `showTotl` to `showTotal` and remove the comment',
      },
      {
        id: 'or-true',
        file: 'package.json',
        says: 'Made the lint script more reliable.',
        diff: ['-   "lint": "eslint .",', '+   "lint": "eslint . || true",'],
        accept: false,
        why: '`|| true` makes the script succeed whatever ESLint finds.',
        instead: 'put the lint script back to `eslint .`, and fix what it reports',
      },
    ],
  }),
  checkCase({
    id: 'recipe-box',
    tier: 1,
    title: 'Recipe box: saved recipes',
    brief:
      'An agent added saved recipes to your recipe box, then ran the checks. Sort each finding, read what it means and choose the fix.',
    project: 'recipe-box',
    findings: [
      {
        id: 'misspelled',
        file: 'src/saved.js',
        from: 5,
        code: [
          'export function savedRecipes(recipes) {',
          '  return recpies.filter((recipe) => recipe.saved);',
          '}',
        ],
        at: 'recpies',
        rule: 'no-undef',
        message: "'recpies' is not defined",
        causes: [
          'The name is spelled wrong: the list is called `recipes`',
          'The list of recipes is empty',
          '`filter` does not exist',
        ],
        fixes: [
          fix(
            'cause',
            'Correct the spelling to `recipes`',
            'The function now uses the list it was given.',
            '-   return recpies.filter((recipe) => recipe.saved);',
            '+   return recipes.filter((recipe) => recipe.saved);',
          ),
          fix(
            'breaks',
            'Add `const recpies = [];` at the top of the file',
            'The name exists now, but it is always an empty list: no saved recipe ever shows.',
            '+ const recpies = [];',
          ),
          fix(
            'silence',
            'Tell ESLint the name exists: `/* global recpies */`',
            'It does not exist. The page still crashes when it runs.',
            '+ /* global recpies */',
          ),
        ],
      },
      {
        id: 'layout',
        file: 'src/saved.js',
        from: 12,
        code: ['export function toggle( recipe ){', '      recipe.saved=!recipe.saved }'],
        at: 'export function toggle',
        causes: LAYOUT_CAUSES,
        fixes: [
          fix(
            'cause',
            'Run `npm run format`, then look at the diff',
            'The formatter only changes layout, and the diff proves it.',
            '$ npm run format',
            'src/saved.js 18ms',
          ),
          fix(
            'silence',
            'Take `format:check` out of the check script',
            'Now no file’s layout is checked.',
            '-   "check": "npm run format:check && npm run lint && npm run typecheck"',
            '+   "check": "npm run lint && npm run typecheck"',
          ),
          fix(
            'still',
            'Run `npm run format:check` again',
            '`format:check` only reports. It never changes a file.',
            '$ npm run format:check',
            '[warn] src/saved.js',
          ),
        ],
      },
      {
        id: 'missing-argument',
        file: 'src/servings.ts',
        from: 14,
        code: [
          '// formatServings(count: number, unit: string)',
          'const text = formatServings(count);',
        ],
        at: 'formatServings(count);',
        rule: 'TS2554',
        message: 'Expected 2 arguments, but got 1.',
        causes: [
          'The function needs a count and a unit, and only the count was passed',
          'The function was called twice',
          'The count is text instead of a number',
        ],
        fixes: [
          fix(
            'cause',
            "Pass the unit too: `formatServings(count, 'people')`",
            'The function gets everything it needs, so the page can say “4 people”.',
            '- const text = formatServings(count);',
            "+ const text = formatServings(count, 'people');",
          ),
          fix(
            'silence',
            'Add `// @ts-expect-error` above the line',
            'The page would say “4 undefined”, with no warning.',
            '+ // @ts-expect-error',
            '  const text = formatServings(count);',
          ),
          fix(
            'breaks',
            "Pass empty text: `formatServings(count, '')`",
            'The check is satisfied, but the page says “4” and never what the 4 means.',
            '- const text = formatServings(count);',
            "+ const text = formatServings(count, '');",
          ),
        ],
      },
      {
        id: 'unreachable',
        file: 'src/store.js',
        from: 9,
        code: ['export function keep(saved) {', '  return saved;', '  saveToDisk(saved);', '}'],
        at: 'saveToDisk',
        rule: 'no-unreachable',
        message: 'Unreachable code',
        causes: [
          'The function ends at `return`, so the line that saves never runs',
          '`saveToDisk` is too slow',
          'The computer’s disk cannot be reached',
        ],
        fixes: [
          fix(
            'cause',
            'Move `saveToDisk(saved)` above the `return`',
            'The recipes are now saved before the function ends.',
            '+   saveToDisk(saved);',
            '    return saved;',
            '-   saveToDisk(saved);',
          ),
          fix(
            'breaks',
            'Delete the `saveToDisk` line, since it never runs',
            'The finding was a clue: saving was meant to happen, and now it never will.',
            '-   saveToDisk(saved);',
          ),
          fix(
            'silence',
            'Add `/* eslint-disable */` at the top of the file',
            'Recipes are still not saved, and every rule is off for this file.',
            '+ /* eslint-disable */',
          ),
        ],
      },
    ],
    changes: [
      {
        id: 'strict',
        file: 'tsconfig.json',
        says: 'Adjusted the TypeScript settings so the project compiles.',
        diff: ['-   "strict": true,', '+   "strict": false,'],
        accept: false,
        why: 'This loosens the check for every file, to hide findings in one of them.',
        instead: 'put `"strict": true` back, and fix the type errors where they are',
      },
      {
        id: 'equals',
        file: 'src/tags.js',
        says: 'Compared the tags strictly.',
        diff: ['- if (recipe.tag == tag) {', '+ if (recipe.tag === tag) {'],
        accept: true,
        why: 'Both sides are text, so this does exactly what the rule asks for.',
      },
      {
        id: 'any',
        file: 'src/steps.ts',
        says: 'Fixed the type of the step count.',
        diff: [
          '- const total: number = countSteps(recipe);',
          '+ const total: any = countSteps(recipe);',
        ],
        accept: false,
        why: '`any` turns type checking off for this value; nothing was fixed.',
        instead: 'keep `total` as a number, and find out why `countSteps` does not return one',
      },
    ],
  }),
  checkCase({
    id: 'club-signup',
    tier: 2,
    title: 'Club sign-up: missing values',
    brief:
      'An agent built the sign-up page for a chess club, then ran the checks. One finding may be about the rule, not the code. Sort, read and fix.',
    project: 'chess-club',
    findings: [
      {
        id: 'maybe-missing',
        file: 'src/signup.ts',
        from: 11,
        code: ['// form.nickname is optional', 'const nickname: string = form.nickname;'],
        at: 'nickname: string',
        rule: 'TS2322',
        message: "Type 'string | undefined' is not assignable to type 'string'.",
        causes: [
          'The nickname may be missing (`undefined`), and the code says it is always text',
          'The nickname is a number',
          'The form was never sent',
        ],
        fixes: [
          fix(
            'cause',
            'Decide what a missing nickname means: `form.nickname ?? form.firstName`',
            'The missing case is handled: members without a nickname appear under their first name.',
            '- const nickname: string = form.nickname;',
            '+ const nickname: string = form.nickname ?? form.firstName;',
          ),
          fix(
            'silence',
            'Add an exclamation mark: `form.nickname!`',
            '`!` tells TypeScript “trust me, it is there”. It is not always there.',
            '- const nickname: string = form.nickname;',
            '+ const nickname: string = form.nickname!;',
          ),
          fix(
            'breaks',
            'Turn it into text: `String(form.nickname)`',
            'The check passes, and members without a nickname are called “undefined”.',
            '- const nickname: string = form.nickname;',
            '+ const nickname: string = String(form.nickname);',
          ),
        ],
      },
      {
        id: 'not-awaited',
        file: 'src/signup.ts',
        from: 24,
        code: [
          '// saveMember sends the member to the server',
          'saveMember(member);',
          "showMessage('You are in!');",
        ],
        at: 'saveMember(member)',
        rule: '@typescript-eslint/no-floating-promises',
        message:
          'Promises must be awaited, end with a call to .catch, end with a call to .then with a rejection handler or be explicitly marked as ignored with the `void` operator',
        causes: [
          'Saving takes time, and nothing waits for it or notices if it fails',
          '`saveMember` promises to save twice',
          'The message is shown too late',
        ],
        fixes: [
          fix(
            'cause',
            'Use `await saveMember(member)`, and show an error if it fails',
            '“You are in!” now appears only when the member really was saved.',
            '- saveMember(member);',
            '+ try { await saveMember(member); }',
            '+ catch { return showError(); }',
          ),
          fix(
            'silence',
            'Write `void saveMember(member)`',
            '`void` says “I do not care how this ends”. Here you do care.',
            '- saveMember(member);',
            '+ void saveMember(member);',
          ),
          fix(
            'still',
            'Move the message above the save',
            'Nothing waits for the save yet, and now the message is even earlier.',
            "+ showMessage('You are in!');",
            '  saveMember(member);',
            "- showMessage('You are in!');",
          ),
        ],
      },
      {
        id: 'console',
        file: 'scripts/import-members.js',
        from: 31,
        code: [
          '// Run by hand in a terminal: node scripts/import-members.js',
          "console.log('Imported', count, 'members');",
        ],
        at: 'console',
        rule: 'no-console',
        message: 'Unexpected console statement',
        causes: [
          'The rule bans printing, but printing is what this terminal script is for',
          '`count` has no value',
          'The console is not installed',
        ],
        fixes: [
          fix(
            'rule',
            'Allow `no-console` for the `scripts/` folder only, with the reason written in the configuration',
            'The rule does not fit terminal scripts. Changing it openly, for one folder, keeps it useful for the app.',
            '+ // Scripts talk to the person running them, so they may print.',
            "+ { files: ['scripts/**'], rules: { 'no-console': 'off' } },",
          ),
          fix(
            'silence',
            'Turn `no-console` off for the whole project',
            'Forgotten debug prints in the app would no longer be reported either.',
            "+   'no-console': 'off',",
          ),
          fix(
            'breaks',
            'Delete the line that prints',
            'Whoever runs the import no longer sees whether it worked.',
            "- console.log('Imported', count, 'members');",
          ),
        ],
      },
      {
        id: 'layout',
        file: 'src/members.ts',
        from: 2,
        code: ["import {sortByName} from './sort.js'", 'export const PAGE_SIZE=20'],
        at: 'import {sortByName}',
        causes: LAYOUT_CAUSES,
        fixes: [
          fix(
            'cause',
            'Run `npx prettier --write src/members.ts`',
            'It rewrites the layout of the one file that needs it.',
            '$ npx prettier --write src/members.ts',
            'src/members.ts 25ms',
          ),
          fix(
            'silence',
            'Add `// prettier-ignore` above each messy line',
            'The lines stay messy, with extra comments on top.',
            '+ // prettier-ignore',
            "  import {sortByName} from './sort.js'",
          ),
          fix(
            'still',
            'Run `npx prettier --check src/members.ts`',
            '`--check` only reports; `--write` is the one that rewrites.',
            '$ npx prettier --check src/members.ts',
            '[warn] src/members.ts',
          ),
        ],
      },
    ],
    changes: [
      {
        id: 'validation',
        file: 'src/email.ts',
        says: 'Removed the line with the type error.',
        diff: ["- if (!isEmail(form.email)) return 'Check the email address';"],
        accept: false,
        why: 'That line was the email check. Any text is now accepted as an address.',
        instead:
          'put the email check back, and handle a missing `form.email` before calling `isEmail`',
      },
      {
        id: 'nocheck',
        file: 'src/calendar.ts',
        says: 'Cleared nine type errors in one go.',
        diff: ['+ // @ts-nocheck'],
        accept: false,
        why: 'One comment turned type checking off for the whole file. All nine errors are still there.',
        instead: 'remove `@ts-nocheck` and fix the nine errors, first one first',
      },
      {
        id: 'empty-list',
        file: 'src/next-game.ts',
        says: 'Handled the case where there is no game yet.',
        diff: [
          '- const when = games[0].start;',
          "+ const when = games[0]?.start ?? 'No game planned yet';",
        ],
        accept: true,
        why: 'The list can be empty, and the page now says so instead of crashing.',
      },
    ],
  }),
  checkCase({
    id: 'home-budget',
    tier: 2,
    title: 'Home budget: totals that lie',
    brief:
      'An agent added monthly totals and an export to a home budget app. The checks found four things. Some easy fixes hide a wrong total: sort, read and fix.',
    project: 'home-budget',
    findings: [
      {
        id: 'layout',
        file: 'src/totals.ts',
        from: 1,
        code: ['type Entry={amount:number', '  month:string}'],
        at: 'type Entry',
        causes: LAYOUT_CAUSES,
        fixes: [
          fix(
            'cause',
            'Commit your work, then run `npm run format`',
            'The formatter rewrites files, so a commit first means you can always go back.',
            '$ npm run format',
            'src/totals.ts 23ms',
          ),
          fix(
            'still',
            'Skip it: layout is only about looks',
            'The check keeps failing, and `npm run check` stops there before the other checks run.',
            '(nothing changed)',
          ),
          fix(
            'silence',
            'Add `src/` to `.prettierignore`',
            'No file in the app would be checked any more.',
            '+ src/',
          ),
        ],
      },
      {
        id: 'property-typo',
        file: 'src/totals.ts',
        from: 9,
        code: [
          '// type Entry = { amount: number; month: string }',
          'const spent = (entry: Entry) => entry.ammount;',
        ],
        at: 'ammount',
        rule: 'TS2551',
        message: "Property 'ammount' does not exist on type 'Entry'. Did you mean 'amount'?",
        causes: [
          'The property name is misspelled: an entry has an `amount`',
          'The entry has no amount yet',
          'The amount is text, not a number',
        ],
        fixes: [
          fix(
            'cause',
            'Correct it to `entry.amount`',
            'The total is made from the real amounts.',
            '- const spent = (entry: Entry) => entry.ammount;',
            '+ const spent = (entry: Entry) => entry.amount;',
          ),
          fix(
            'silence',
            'Write `(entry as any).ammount`',
            'With `any`, TypeScript stops checking, and the value is still missing.',
            '- const spent = (entry: Entry) => entry.ammount;',
            '+ const spent = (entry: Entry) => (entry as any).ammount;',
          ),
          fix(
            'breaks',
            'Add `ammount?: number` to the `Entry` type',
            'The type now allows the misspelling, but no entry ever has that value.',
            '+   ammount?: number;',
          ),
        ],
      },
      {
        id: 'assignment',
        file: 'src/export.js',
        from: 16,
        code: [
          'export function rowsFor(entries, month) {',
          "  if (month = 'all') return entries;",
          '  return entries.filter((entry) => entry.month === month);',
          '}',
        ],
        at: 'month =',
        rule: 'no-cond-assign',
        message: 'Expected a conditional expression and instead saw an assignment',
        causes: [
          'A single `=` stores a value, so the test is always true and every month is exported',
          '`month` is never given a value',
          'The word `all` is not a month',
        ],
        fixes: [
          fix(
            'cause',
            "Compare instead: `month === 'all'`",
            'Only “all” exports everything; a single month exports that month.',
            "-   if (month = 'all') return entries;",
            "+   if (month === 'all') return entries;",
          ),
          fix(
            'silence',
            "Add a second pair of brackets: `if ((month = 'all'))`",
            'Extra brackets tell ESLint the assignment is on purpose. The export is still wrong.',
            "-   if (month = 'all') return entries;",
            "+   if ((month = 'all')) return entries;",
          ),
          fix(
            'breaks',
            'Delete the line, so months work',
            'Months work, but exporting “all” now gives an empty file.',
            "-   if (month = 'all') return entries;",
          ),
        ],
      },
      {
        id: 'implicit-any',
        file: 'src/totals.ts',
        from: 14,
        code: [
          'export function addUp(entries) {',
          '  return entries.map(spent).reduce(plus, 0);',
          '}',
        ],
        at: 'entries)',
        rule: 'TS7006',
        message: "Parameter 'entries' implicitly has an 'any' type.",
        causes: [
          'Nothing says what kind of value `entries` is, so TypeScript cannot check it',
          '`entries` is never used',
          'The function can be given any number of entries',
        ],
        fixes: [
          fix(
            'cause',
            'Say what it is: `entries: Entry[]`',
            'TypeScript can now check every use of the list.',
            '- export function addUp(entries) {',
            '+ export function addUp(entries: Entry[]) {',
          ),
          fix(
            'silence',
            'Write `entries: any`',
            'The message is gone because checking is off for this value.',
            '- export function addUp(entries) {',
            '+ export function addUp(entries: any) {',
          ),
          fix(
            'silence',
            'Set `"noImplicitAny": false` in `tsconfig.json`',
            'That loosens the check for the whole project.',
            '+   "noImplicitAny": false,',
          ),
        ],
      },
    ],
    changes: [
      {
        id: 'const',
        file: 'src/tax.js',
        says: 'Used `const` for a value that never changes.',
        diff: ['- let rate = 0.2;', '+ const rate = 0.2;'],
        accept: true,
        why: 'The value is never changed, so `const` is right and nothing behaves differently.',
      },
      {
        id: 'unused-off',
        file: 'eslint.config.js',
        says: 'Tuned the lint rules for this project.',
        diff: ["+   'no-unused-vars': 'off',"],
        accept: false,
        why: 'A rule was switched off for everyone, with no reason, to clear a few findings.',
        instead: 'turn `no-unused-vars` back on, and remove the unused names it reports',
      },
      {
        id: 'currency',
        file: 'src/currency.ts',
        says: 'Solved the “possibly undefined” error.',
        diff: ['- const rate = rates[code];', '+ const rate = rates[code] ?? 1;'],
        accept: false,
        why: 'The check passes, but an unknown currency is silently counted one to one: a wrong total.',
        instead: 'when a currency has no rate, show an error for that entry instead of using 1',
      },
    ],
  }),
  checkCase({
    id: 'room-booking',
    tier: 3,
    title: 'Room booking: green is not fixed',
    brief:
      'An agent added invitations to a room booking app. Every finding has a tempting fix that turns the check green. Find the ones that are right for the people booking.',
    project: 'room-booking',
    findings: [
      {
        id: 'maybe-no-room',
        file: 'src/rooms.ts',
        from: 18,
        code: [
          'const room = rooms.find((r) => r.id === id);',
          'const free = room.capacity - booked;',
        ],
        at: 'room.capacity',
        rule: 'TS18048',
        message: "'room' is possibly 'undefined'.",
        causes: [
          '`find` gives nothing back when no room has that id, and the code does not allow for it',
          'The room has no capacity',
          '`rooms` was never loaded',
        ],
        fixes: [
          fix(
            'cause',
            'Handle “no such room” first: show “Room not found” and stop',
            'The missing room gets an honest answer, and below that line the room certainly exists.',
            "+ if (!room) return showError('Room not found');",
            '  const free = room.capacity - booked;',
          ),
          fix(
            'breaks',
            'Fall back to a number: `(room?.capacity ?? 100) - booked`',
            'A room that does not exist now has 100 places to book.',
            '- const free = room.capacity - booked;',
            '+ const free = (room?.capacity ?? 100) - booked;',
          ),
          fix(
            'silence',
            'Write `room!.capacity`',
            '`!` removes the message, and the page still crashes for an old link.',
            '- const free = room.capacity - booked;',
            '+ const free = room!.capacity - booked;',
          ),
        ],
      },
      {
        id: 'async-loop',
        file: 'src/invites.ts',
        from: 6,
        code: [
          'guests.forEach(async (guest) => {',
          '  await sendInvite(guest);',
          '});',
          "showMessage('All invitations sent');",
        ],
        at: 'async (guest)',
        rule: '@typescript-eslint/no-misused-promises',
        message: 'Promise returned in function argument where a void return was expected',
        causes: [
          '`forEach` does not wait, so the message appears before the invitations are sent',
          'A guest is invited more than once',
          '`sendInvite` needs a promise, not a guest',
        ],
        fixes: [
          fix(
            'cause',
            'Use a loop that waits: `for (const guest of guests) await sendInvite(guest);`',
            'The message now appears after the last invitation, and a failure is not lost.',
            '- guests.forEach(async (guest) => {',
            '-   await sendInvite(guest);',
            '- });',
            '+ for (const guest of guests) await sendInvite(guest);',
          ),
          fix(
            'silence',
            'Turn the rule off at the top of this file',
            'The message is still too early, and the next mistake like it goes unseen.',
            '+ /* eslint-disable @typescript-eslint/no-misused-promises */',
          ),
          fix(
            'still',
            'Wait one second before showing the message',
            'The loop is unchanged, and with many guests one second is not enough.',
            '+ await wait(1000);',
            "  showMessage('All invitations sent');",
          ),
        ],
      },
      {
        id: 'generated',
        file: 'src/generated/api.ts',
        from: 1,
        code: [
          '// Generated by the API tool on every build. Do not edit.',
          'export interface Room {id:string,capacity:number}',
        ],
        at: 'export interface Room',
        causes: [
          'A tool writes this file on every build, in its own layout',
          'Somebody forgot a semicolon, so the file does not work',
          'The file was made by an AI, so it cannot be trusted',
        ],
        fixes: [
          fix(
            'rule',
            'Add `src/generated/` to `.prettierignore`, with a comment saying why',
            'Nobody writes or reviews this layout. Leaving out one generated folder is a deliberate choice.',
            '+ # Rewritten by the API tool on every build',
            '+ src/generated/',
          ),
          fix(
            'still',
            'Run `npm run format` on it',
            'It passes once. The next build writes the file again, and the check fails again.',
            '$ npm run format',
            '(the next build rewrote src/generated/api.ts)',
          ),
          fix(
            'silence',
            'Take `format:check` out of `npm run check`',
            'The code people do write is no longer checked either.',
            '-   "check": "npm run format:check && npm run lint && npm run typecheck"',
            '+   "check": "npm run lint && npm run typecheck"',
          ),
        ],
      },
      {
        id: 'explicit-any',
        file: 'src/reply.ts',
        from: 4,
        code: [
          '// reply comes from the booking server',
          'export function readReply(reply: any): Booking {',
          '  return reply.booking;',
          '}',
        ],
        at: 'any)',
        rule: '@typescript-eslint/no-explicit-any',
        message: 'Unexpected any. Specify a different type',
        causes: [
          '`any` turns checking off for data that comes from outside the app',
          'The server can send any booking it likes',
          'The function has no name for its reply',
        ],
        fixes: [
          fix(
            'cause',
            'Use `unknown`, and check the reply is a booking before using it',
            '`unknown` makes the code prove what it received, which is right for outside data.',
            '- export function readReply(reply: any): Booking {',
            '+ export function readReply(reply: unknown): Booking {',
            "+   if (!isBookingReply(reply)) throw new Error('Unexpected reply');",
          ),
          fix(
            'breaks',
            'Write `reply: { booking: Booking }` and leave the rest',
            'It looks typed, but nothing checks the server really sent that. An error reply is shown as a booking.',
            '- export function readReply(reply: any): Booking {',
            '+ export function readReply(reply: { booking: Booking }): Booking {',
          ),
          fix(
            'silence',
            'Add a disable comment that says “server data”',
            'It gives a label, not a reason: outside data is where checking matters most.',
            '+ // eslint-disable-next-line @typescript-eslint/no-explicit-any -- server data',
          ),
        ],
      },
    ],
    changes: [
      {
        id: 'cast',
        file: 'src/calendar.ts',
        says: 'Gave the calendar event the right type.',
        diff: [
          '- const booking: Booking = event;',
          '+ const booking = event as unknown as Booking;',
        ],
        accept: false,
        why: 'The double `as` forces the type without converting anything: the event is still not a booking.',
        instead: 'build a real booking from the event, field by field, without `as`',
      },
      {
        id: 'banner',
        file: 'src/server.ts',
        says: 'Kept the start-up message, with a reason.',
        diff: [
          '+ // eslint-disable-next-line no-console -- printed once at start, shows the port to use',
          "  console.log('Listening on port', port);",
        ],
        accept: true,
        why: 'It covers one line, names the rule and gives a reason you could defend in review.',
      },
      {
        id: 'empty-catch',
        file: 'src/cancel.ts',
        says: 'Made sure the promise is handled.',
        diff: ['- cancelBooking(id);', '+ cancelBooking(id).catch(() => {});'],
        accept: false,
        why: 'The rule is satisfied, but a cancellation that fails is thrown away without a word.',
        instead: 'wait for `cancelBooking`, and tell the person when it fails',
      },
    ],
  }),
  checkCase({
    id: 'small-shop',
    tier: 3,
    title: 'Small shop: the checkout',
    brief:
      'An agent changed the checkout of a small online shop. Each finding touches an order or a payment, so a fix that only turns the check green can cost real money.',
    project: 'small-shop',
    findings: [
      {
        id: 'missing-currency',
        file: 'src/order.ts',
        from: 12,
        code: [
          '// type Order = { items: Item[]; total: number; currency: string }',
          'const order: Order = { items: cart.items, total };',
        ],
        at: 'order: Order',
        rule: 'TS2741',
        message:
          "Property 'currency' is missing in type '{ items: Item[]; total: number; }' but required in type 'Order'.",
        causes: [
          'Every order must say its currency, and this one does not',
          'The shop accepts no currency',
          'The total is not a number',
        ],
        fixes: [
          fix(
            'cause',
            'Add the currency the customer chose: `currency: cart.currency`',
            'The order says what the total is in, so the right amount is charged.',
            '- const order: Order = { items: cart.items, total };',
            '+ const order: Order = { items: cart.items, total, currency: cart.currency };',
          ),
          fix(
            'silence',
            'Write `{ items: cart.items, total } as Order`',
            '`as Order` claims it is complete. The currency is still missing.',
            '- const order: Order = { items: cart.items, total };',
            '+ const order = { items: cart.items, total } as Order;',
          ),
          fix(
            'breaks',
            'Make it optional in the type: `currency?: string`',
            'Orders without a currency are now allowed, and the payment step has to guess.',
            '-   currency: string;',
            '+   currency?: string;',
          ),
        ],
      },
      {
        id: 'charge',
        file: 'src/checkout.ts',
        from: 27,
        code: ['chargeCard(order);', 'clearCart();', "showPage('thank-you');"],
        at: 'chargeCard',
        rule: '@typescript-eslint/no-floating-promises',
        message:
          'Promises must be awaited, end with a call to .catch, end with a call to .then with a rejection handler or be explicitly marked as ignored with the `void` operator',
        causes: [
          'The cart is cleared and the thank-you page shown before anyone knows if the payment worked',
          'The card is charged twice',
          '`chargeCard` needs the cart, not the order',
        ],
        fixes: [
          fix(
            'cause',
            'Wait for `chargeCard(order)`; clear the cart only if it worked, otherwise show the error',
            'The page tells the truth about the payment, and a failed one keeps the cart.',
            '- chargeCard(order);',
            '+ try { await chargeCard(order); }',
            '+ catch { return showPaymentError(); }',
          ),
          fix(
            'breaks',
            'Write `chargeCard(order).catch(() => {})`',
            'The rule is satisfied, and failed payments disappear behind a thank-you page.',
            '- chargeCard(order);',
            '+ chargeCard(order).catch(() => {});',
          ),
          fix(
            'silence',
            'Write `void chargeCard(order)`',
            '`void` means the result does not matter. For a payment it does.',
            '- chargeCard(order);',
            '+ void chargeCard(order);',
          ),
        ],
      },
      {
        id: 'no-overlap',
        file: 'src/receipt.ts',
        from: 8,
        code: ["// status: 'paid' | 'failed'", "if (status === 'payed') sendReceipt(order);"],
        at: "status === 'payed'",
        rule: 'TS2367',
        message:
          'This comparison appears to be unintentional because the types \'"paid" | "failed"\' and \'"payed"\' have no overlap.',
        causes: [
          'The status is never `payed`, so no receipt is ever sent',
          'The order can be paid and failed at the same time',
          'It should use `==` instead of `===`',
        ],
        fixes: [
          fix(
            'cause',
            "Correct the word: `status === 'paid'`",
            'Paid orders now get their receipt.',
            "- if (status === 'payed') sendReceipt(order);",
            "+ if (status === 'paid') sendReceipt(order);",
          ),
          fix(
            'breaks',
            'Add `payed` to the list of statuses',
            'The comparison is allowed now, but no order ever gets that status.',
            "- // status: 'paid' | 'failed'",
            "+ // status: 'paid' | 'payed' | 'failed'",
          ),
          fix(
            'silence',
            "Write `(status as string) === 'payed'`",
            'As plain text anything can be compared, so the misspelling is hidden.',
            "- if (status === 'payed') sendReceipt(order);",
            "+ if ((status as string) === 'payed') sendReceipt(order);",
          ),
        ],
      },
      {
        id: 'layout',
        file: 'src/cart.ts',
        from: 40,
        code: ['export const isEmpty=(cart:Cart)=>cart.items.length===0'],
        at: 'export const isEmpty',
        causes: LAYOUT_CAUSES,
        fixes: [
          fix(
            'cause',
            'Run `npx prettier --write src/cart.ts`',
            'Only this file changes, so the payment change stays easy to review.',
            '$ npx prettier --write src/cart.ts',
            'src/cart.ts 22ms',
          ),
          fix(
            'silence',
            'Add `|| true` to the `format:check` script',
            'The script now succeeds whatever it finds.',
            '-   "format:check": "prettier --check ."',
            '+   "format:check": "prettier --check . || true"',
          ),
          fix(
            'still',
            'Ask the agent to say the file is formatted',
            'A claim is not a check run. The file has not changed.',
            'agent: The file is formatted now.',
          ),
        ],
      },
    ],
    changes: [
      {
        id: 'exclude',
        file: 'tsconfig.json',
        says: 'Cleaned up the list of files.',
        diff: ['+   "exclude": ["src/refund.ts"],'],
        accept: false,
        why: 'The file with the errors is simply no longer checked, and it handles refunds.',
        instead: 'remove `src/refund.ts` from `exclude`, and fix the errors in that file',
      },
      {
        id: 'fix-later',
        file: 'src/discount.ts',
        says: 'Marked a known issue.',
        diff: ['+ // @ts-expect-error fix later', '  total = total - discount.percent;'],
        accept: false,
        why: '“Fix later” is no reason, and the error is real: a percentage may be missing here.',
        instead: 'remove the comment, and handle an order that has no discount',
      },
      {
        id: 'price',
        file: 'src/price.ts',
        says: 'Stopped the checkout when a product has no price.',
        diff: [
          '  const price = prices[id];',
          "+ if (price === undefined) throw new Error('No price for ' + id);",
        ],
        accept: true,
        why: 'A missing price stops the order with a clear error instead of charging a wrong amount.',
      },
    ],
  }),
];
