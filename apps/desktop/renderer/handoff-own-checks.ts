import type { FlowCheck, FlowStage, FlowState, OwnFlow } from './own-flows.js';
import { canFinishLoop, pastLoops } from './build-loop-own-checks.js';
import { sensitiveReason } from './sensitive-text.js';

/**
 * The guided Own project flow of Handoff Notes (Week 6 Day 3): write the PROGRESS.md a fresh
 * session, or a teammate, can continue from without asking you anything. One stage per section
 * of the lesson's handoff note, plus Do not touch. Local and pure: no AI calls, and it never
 * blocks saving.
 *
 * Saved fields: `done`, `next`, `decisions`, `issues`, `doNotTouch` and `savedLocally` keep
 * their names from the earlier tool; `state` (the lesson's Current state) is new; `result` is
 * always `handoffResult(session)`.
 */

export const HANDOFF_STAGES: readonly FlowStage[] = [
  {
    id: 'done',
    label: 'Completed work',
    question: 'What is finished and checked?',
    help: 'One item per line: the feature or file, and how you know (a commit, a passing test, what the browser showed).',
  },
  {
    id: 'state',
    label: 'Current state',
    question: 'What is true right now?',
    help: 'What works, what does not, and what is changed but not committed. Say how you checked: the command or the screen.',
  },
  {
    id: 'decisions',
    label: 'Decisions',
    question: 'Which choices must the next session keep?',
    help: 'One per line, each with its reason: “One page only, because …”.',
  },
  {
    id: 'next',
    label: 'Next steps',
    question: 'What should the next session do first?',
    help: 'Two or three small steps in order, each starting with a verb. Put the check before the change.',
  },
  {
    id: 'issues',
    label: 'Known issues',
    question: 'What is broken, risky or put off?',
    help: 'One per line, with where it shows (file, screen or test). Write “None known” only if you checked.',
  },
  {
    id: 'protect',
    label: 'Do not touch',
    question: 'What must the next session leave alone?',
    help: 'The files or behaviour that work and are easy to break, and why.',
  },
];

/** The saved field each stage edits. */
export const HANDOFF_FIELDS: Readonly<Record<string, string>> = {
  done: 'done',
  state: 'state',
  decisions: 'decisions',
  next: 'next',
  issues: 'issues',
  protect: 'doNotTouch',
};

type Session = Readonly<Record<string, string | undefined>>;

const field = (session: Session, name: string): string => session[name]?.trim() ?? '';

/** One item per line, bullets and numbers removed, without blank lines. */
export const itemLines = (text: string): string[] =>
  text
    .split('\n')
    .map((line) => line.replace(/^\s*([-*•]|\d+[.)])\s*/, '').trim())
    .filter(Boolean);

const state = (value: string, ok: boolean): FlowState => (!value ? 'todo' : ok ? 'ok' : 'warn');

const quote = (value: string): string =>
  value.length > 60 ? `“${value.slice(0, 60)}…”` : `“${value}”`;

/** Words that say nothing a fresh session could act on. */
const GENERIC =
  /^(stuff|things|various( things)?|some (work|fixes|changes|stuff)|worked on (it|the app|stuff)|progress|everything|lots( of things)?|misc|tbd|see chat|as discussed|n\/?a)\.?$/i;
/** A file, a commit hash, a command, or a named feature with an observable result. */
const SPECIFIC =
  /[\w-]+\.\w{1,5}\b|\b[0-9a-f]{7,40}\b|(^|\s)\$ |\b(npm|pnpm|git|test|tests|button|page|screen|list|form|field|count|shows?|works?|passes|fails?)\b/i;
/** How the learner knows: a run, a test, the browser. */
const CHECKED =
  /(^|\n)\s*\$ |[✓✗]|\b(npm|pnpm|yarn|npx|node|pytest|vitest|jest|tests? (pass|fail)\w*|passing|failing|ran|run|opened|browser|console|localhost|checked|tried|saw|shows?|git status|git log|committed|uncommitted|not committed)\b/i;
const WORKS = /\b(works?|working|passes|passing|done|shows?|✓)\b/i;
const BROKEN =
  /\b(broken|fails?|failing|wrong|crash\w*|error|bug|does ?n[o’']t|not working|✗|expected .* got)\b/i;
/** Work not finished yet: an honest "what does not work", but not a known issue. */
const UNFINISHED = /\b(not (yet )?(started|built|done|finished|wired)|unfinished|half[- ]done)\b/i;
const REASON =
  /\b(because|so (that|it|the|we|i)|since|to (keep|avoid|stay|make|stop)|otherwise|instead of|why|as the)\b|[:—–]\s*\S|\(.+\)/i;
/** A first word that is a verb in the imperative, as in “Add …” or “Run …”. */
const IMPERATIVE =
  /^(\$ |git|npm|pnpm|npx|yarn|add|run|write|fix|commit|restore|revert|check|test|build|remove|rename|move|ask|open|read|update|replace|create|make|show|split|merge|review|try|start|finish|undo|delete|deploy|document|set|keep|change|refactor|verify|reproduce|compare|measure|stage|install|wire|hook|let|log|list|draft|plan|define|describe|pick|choose|confirm|clean|record|repeat|reread|rerun|re-run)\b/i;
const NOT_A_STEP =
  /^(continue|keep (going|improving|working)|finish (it|the app|everything|up)|more (features|stuff|work)|carry on|improve (it|the app|things)|same as before)\b/i;
const VAGUE_STEP = /\b(things|stuff|everything|it all|whatever|etc)\b/i;
const VERIFY_FIRST = /\b(test\w*|check\w*|verify|run|confirm|reproduce|npm test|try)\b/i;
const NONE_KNOWN = /^\s*(none( known)?|no (known )?(issues|bugs|problems))\b/i;
const WHERE =
  /[\w-]+\.\w{1,5}\b|\b(page|screen|button|form|list|test|tests|console|browser|line \d+|when|after|on (save|load|click)|at \d)/i;
const PROTECT_TARGET =
  /[\w-]+\.\w{1,5}\b|[\w-]+\/[\w./-]*|\b(tests?|function|component|check|schema|migration|file|folder|api|route|style|layout|behaviou?r)\b/i;

/** The flow: stages, and the checks for the rail, the notes and the side list. */
export const handoffFlow = (session: Session): OwnFlow => {
  const done = field(session, 'done');
  const current = field(session, 'state');
  const decisions = field(session, 'decisions');
  const next = field(session, 'next');
  const issues = field(session, 'issues');
  const protect = field(session, 'doNotTouch');
  const doneLines = itemLines(done);
  const decisionLines = itemLines(decisions);
  const nextLines = itemLines(next);
  const issueLines = itemLines(issues);
  const protectLines = itemLines(protect);
  const genericDone = doneLines.find((line) => GENERIC.test(line) || !SPECIFIC.test(line));
  const noReason = decisionLines.find((line) => !REASON.test(line));
  const notStep = nextLines.find(
    (line) => NOT_A_STEP.test(line) || VAGUE_STEP.test(line) || !IMPERATIVE.test(line),
  );
  const saysNone = issueLines.length > 0 && NONE_KNOWN.test(issueLines[0]!);
  const unplaced = saysNone ? undefined : issueLines.find((line) => !WHERE.test(line));
  const vagueProtect = protectLines.find(
    (line) => GENERIC.test(line) || !PROTECT_TARGET.test(line),
  );
  const all = [done, current, decisions, next, issues, protect];
  const unsafe = all.map((text) => (text ? sensitiveReason(text) : null)).find(Boolean) ?? null;

  const checks: FlowCheck[] = [
    {
      id: 'done-written',
      stage: 'done',
      label: 'Written',
      state: done ? 'ok' : 'todo',
      hint: 'Not written yet. List what is finished, or “Nothing finished yet” on day one.',
    },
    {
      id: 'done-specific',
      stage: 'done',
      label: 'Names the feature or file',
      state: state(done, !genericDone),
      hint: `${quote(genericDone ?? '')} could be any project. Name the feature or file, and how you know it works.`,
    },
    {
      id: 'state-written',
      stage: 'state',
      label: 'Written',
      state: current ? 'ok' : 'todo',
      hint: 'Not written yet. What works right now, and what does not?',
    },
    {
      id: 'state-checked',
      stage: 'state',
      label: 'Says how you know',
      state: state(current, CHECKED.test(current)),
      hint: 'Say how you checked: the command you ran (npm test, git status) or what the browser showed. A claim nobody checked does not belong here.',
    },
    {
      id: 'state-both',
      stage: 'state',
      label: 'What works and what does not',
      state: state(
        current,
        WORKS.test(current) &&
          (BROKEN.test(current) ||
            UNFINISHED.test(current) ||
            /\b(nothing|no) (is )?(broken|failing)|all (tests )?pass/i.test(current)),
      ),
      hint: 'Name what works and what does not. If nothing is broken, say so: “nothing known broken”.',
    },
    {
      id: 'decisions-written',
      stage: 'decisions',
      label: 'Written',
      state: decisions ? 'ok' : 'todo',
      hint: 'Not written yet. Which choices (scope, tools, data, layout) must stay?',
    },
    {
      id: 'decisions-why',
      stage: 'decisions',
      label: 'Each decision says why',
      state: state(decisions, !noReason),
      hint: `${quote(noReason ?? '')}: add the reason (“because …”), so a new session does not undo it.`,
    },
    {
      id: 'next-written',
      stage: 'next',
      label: 'Written',
      state: next ? 'ok' : 'todo',
      hint: 'Not written yet. What is the first thing the next session does?',
    },
    {
      id: 'next-concrete',
      stage: 'next',
      label: 'Small steps that start with a verb',
      state: state(next, !notStep),
      hint: `${quote(notStep ?? '')} is not a step yet. Start with a verb and name the thing: “Add a check for …”, “Run npm test”.`,
    },
    {
      id: 'next-few',
      stage: 'next',
      label: 'Three steps or fewer',
      state: state(next, nextLines.length <= 3),
      hint: `${nextLines.length} steps. A handoff names the next two or three; the rest is a plan, not a handoff.`,
    },
    {
      id: 'next-check',
      stage: 'next',
      label: 'A check before the change',
      state: state(next, VERIFY_FIRST.test(next)),
      hint: 'Say how the next session will know it worked: a check or test to write or run first.',
    },
    {
      id: 'issues-written',
      stage: 'issues',
      label: 'Written',
      state: issues ? 'ok' : 'todo',
      hint: 'Not written yet. Name known problems, or “None known” if you checked.',
    },
    {
      id: 'issues-where',
      stage: 'issues',
      label: 'Each issue says where',
      state: state(issues, !unplaced),
      hint: `${quote(unplaced ?? '')}: say where it shows: the file, screen, test, or when it happens.`,
    },
    {
      id: 'issues-honest',
      stage: 'issues',
      label: 'Matches the current state',
      state: state(issues, !(saysNone && BROKEN.test(current))),
      hint: 'Current state says something is broken or failing, but Known issues says none.',
    },
    {
      id: 'protect-written',
      stage: 'protect',
      label: 'Written',
      state: protect ? 'ok' : 'todo',
      hint: 'Not written yet. What works and is easy to break?',
    },
    {
      id: 'protect-named',
      stage: 'protect',
      label: 'Names the file or behaviour',
      state: state(protect, !vagueProtect),
      hint: `${quote(vagueProtect ?? '')}: name the file, test or behaviour, such as “src/booking.js slot check”.`,
    },
    {
      id: 'protect-safe',
      stage: 'protect',
      label: 'No keys or personal data',
      state: all.some(Boolean) ? (unsafe ? 'warn' : 'ok') : 'todo',
      hint: `Your note ${unsafe ?? 'holds something sensitive'}. A handoff gets pasted into chats: write where a secret lives, never the secret.`,
    },
  ];
  return { stages: HANDOFF_STAGES, checks };
};

const section = (heading: string, text: string): string => `## ${heading}\n${text || '—'}`;

/**
 * The opening message for the next session: it asks the AI to restate the note before it
 * changes anything, as the lesson does.
 */
/** The text as a sentence: a full stop added unless it already ends one. */
const sentence = (text: string): string => (/[.!?:]$/.test(text) ? text : `${text}.`);

export const handoffPrompt = (session: Session): string => {
  const first = itemLines(field(session, 'next'))[0];
  const protect = itemLines(field(session, 'doNotTouch')).map((item) => item.replace(/[.;]+$/, ''));
  return [
    'Here is my handoff note (PROGRESS.md). Before changing anything, restate the current state, the decisions and the first next step in your own words.',
    first ? sentence(`Then plan only this step: ${first}`) : 'Then ask me what to do first.',
    protect.length ? `Do not touch: ${protect.join('; ')}.` : '',
  ]
    .filter(Boolean)
    .join(' ');
};

/** What Handoff Notes exports: PROGRESS.md, then the message that starts the next session. */
export const handoffResult = (session: Session): string =>
  [
    '# PROGRESS.md',
    section('Completed work', field(session, 'done')),
    section('Current state', field(session, 'state')),
    section('Decisions', field(session, 'decisions')),
    section('Next steps', field(session, 'next')),
    section('Known issues', field(session, 'issues')),
    section('Do not touch', field(session, 'doNotTouch')),
    `Start the next session with:\n${handoffPrompt(session)}`,
  ].join('\n\n');

const firstLine = (text: string | undefined): string => (text ?? '').trim().split('\n')[0]!.trim();

/**
 * Completed work and Next steps drafted from the Build Loop Tracker: each finished loop's
 * commit message (or its slice), the current loop once its commit is done, and the Repeat
 * note's next slice. Empty strings when the loop log has nothing to offer.
 */
export const handoffFromLoop = (loop: Session): { done: string; next: string } => {
  const finished = pastLoops(loop).map(
    (record) => firstLine(record.fields['step-7']) || firstLine(record.fields['step-1']),
  );
  if (canFinishLoop(loop)) finished.push(firstLine(loop['step-7']));
  const nextSlice = firstLine(loop.note) || (canFinishLoop(loop) ? '' : firstLine(loop['step-1']));
  return {
    done: finished
      .filter(Boolean)
      .map((line) => `- ${line}`)
      .join('\n'),
    next: nextSlice
      ? `1. ${/^[a-z]/.test(nextSlice) ? nextSlice[0]!.toUpperCase() + nextSlice.slice(1) : nextSlice}`
      : '',
  };
};
