import type { FlowCheck, FlowStage, FlowState, OwnFlow } from './own-flows.js';
import { sensitiveReason } from './sensitive-text.js';

/**
 * The guided Own project flow of the Component Playground (Week 7 Day 1): plan one screen of
 * the learner's project the way the lesson's component-planning template does. Name the
 * screen and its regions, propose components, trace data in and events out, decide what each
 * state shows (and preview it at phone and desktop width), plan the form, and list what to read
 * in the project before editing. Local and pure: no AI calls, nothing is run, and it never
 * blocks saving.
 *
 * Saved fields: `name`, `state` and `viewport` keep their names and values from the earlier
 * tool (`Loaded`, `Loading`, `Error`, `Empty`; `390`, `1280`). New: `screen`, `regions`,
 * `components`, `trace`, `stateNotes`, `previewed` (JSON list such as `["Loaded@390"]`), `form`
 * and `confirm`. `result` is always `componentResult(session)`.
 */

export const COMPONENT_STAGES: readonly FlowStage[] = [
  {
    id: 'screen',
    label: 'Screen',
    question: 'Which screen of your project, and what is its job?',
    help: 'One screen, named as the user sees it, and what it lets them do: “Recipes: browse saved recipes and open one.”',
  },
  {
    id: 'regions',
    label: 'Regions',
    question: 'What visible regions does it have?',
    help: 'Four to six, one per line, each with its job: “Search box: narrows the list.”',
  },
  {
    id: 'components',
    label: 'Components',
    question: 'Which components would you build?',
    help: 'One per line, PascalCase, with its job: “RecipeCard: one recipe’s title and time (repeated).” Mark the repeated one.',
  },
  {
    id: 'trace',
    label: 'Data and events',
    question: 'What flows into each part, and what does it report?',
    help: 'For three components or more: data in, the event out, and what the user then sees. Label guesses “to confirm”.',
  },
  {
    id: 'states',
    label: 'States',
    question: 'What does your component show in each state?',
    help: 'One line each: “Loaded: …”, “Loading: …”, “Error: …”, “Empty: …”. Preview it at 390 and 1280 px.',
  },
  {
    id: 'form',
    label: 'Form',
    question: 'If the screen has a form: its fields, messages and safety?',
    help: 'Fields, one validation message and one success message in quotes, and how input is checked. Or “No form on this screen”.',
  },
  {
    id: 'confirm',
    label: 'Read first',
    question: 'What will you read in the project before editing?',
    help: 'Three things, such as package.json, the router setup, a similar screen, and what each will confirm.',
  },
];

/** The saved field each text stage edits. The States stage also edits `name`. */
export const COMPONENT_FIELDS: Readonly<Record<string, string>> = {
  screen: 'screen',
  regions: 'regions',
  components: 'components',
  trace: 'trace',
  states: 'stateNotes',
  form: 'form',
  confirm: 'confirm',
};

export const PREVIEW_STATES = ['Loaded', 'Loading', 'Error', 'Empty'] as const;
export type PreviewState = (typeof PREVIEW_STATES)[number];
export const PREVIEW_WIDTHS = ['390', '1280'] as const;
export type PreviewWidth = (typeof PREVIEW_WIDTHS)[number];

type Session = Readonly<Record<string, string | undefined>>;

const field = (session: Session, name: string): string => session[name]?.trim() ?? '';

/** One item per line, bullets and numbers removed, without blank lines. */
const lines = (text: string): string[] =>
  text
    .split('\n')
    .map((line) => line.replace(/^\s*([-*•]|\d+[.)])\s*/, '').trim())
    .filter(Boolean);

const state = (value: string, ok: boolean): FlowState => (!value ? 'todo' : ok ? 'ok' : 'warn');

const quote = (value: string): string =>
  value.length > 60 ? `“${value.slice(0, 60)}…”` : `“${value}”`;

/** The PascalCase name a component line starts with, or null. */
export const componentName = (line: string): string | null =>
  line.match(/^`?([A-Z][a-z0-9]+(?:[A-Z][a-z0-9]*)*)\b/)?.[1] ?? null;

/** The component names in the Components stage, in order, without repeats. */
export const componentNames = (session: Session): string[] => [
  ...new Set(
    lines(field(session, 'components'))
      .map(componentName)
      .filter((name): name is string => Boolean(name)),
  ),
];

/** The state/width pairs the learner has previewed. Bad data reads as none. */
export const previewedPairs = (session: Session): string[] => {
  try {
    const parsed: unknown = JSON.parse(session.previewed ?? '[]');
    return Array.isArray(parsed)
      ? parsed.filter((item): item is string => typeof item === 'string')
      : [];
  } catch {
    return [];
  }
};

/** `previewed` with this state and width added. */
export const markPreviewed = (
  session: Session,
  preview: PreviewState,
  width: PreviewWidth,
): string => JSON.stringify([...new Set([...previewedPairs(session), `${preview}@${width}`])]);

/** The learner's line for a state, without its “Error:” prefix, or ''. */
export const stateLine = (session: Session, preview: PreviewState): string => {
  const pattern = new RegExp(`^${preview}\\s*[:—–-]\\s*(.*)$`, 'i');
  for (const line of lines(field(session, 'stateNotes'))) {
    const match = line.match(pattern);
    if (match) return match[1]!.trim();
  }
  return '';
};

const JOB =
  /[:—–]\s*\S|\s-\s\S|\b(lets?|shows?|lists?|browse|adds?|choose|see|finds?|books?|edits?|creates?|search\w*|filters?|ticks?|tracks?|views?|manages?|pays?|signs?|logs?|reads?|opens?|compares?|picks?|reports?|saves?|sends?|narrows?|takes?|holds?|displays?|collects?|submits?|navigates?|goes|links?)\b/i;
const REPEATED =
  /\b(repeated|repeats|each|every|one per|per (item|row|card|book|recipe)|for every|list of|many times)\b|×|\bx\d+\b/i;
const DATA_IN = /\b(in:|props?|receives?|gets|given|takes|data|from the|passed)\b/i;
const EVENT_OUT =
  /\b(out:|events?|reports?|tells|emits?|signals?|calls|on[A-Z]\w+|clicks?|submits?|presses|chooses|changes)\b|\bon[A-Z]\w+/;
const RESULT =
  /\b(shows?|appears?|updates?|navigates?|opens?|see|sees|message|disappears?|filters?|clears?|moves?|lists?)\b/i;
const TO_CONFIRM = /\bto confirm\b|\(confirm\)|\bunconfirmed\b|\bguess\b/gi;
const VAGUE_ERROR =
  /^(error|an error( occurred)?|something went wrong|oops|failed|invalid|try again|error occurred)[.!]?$/i;
const LEAK =
  /\b(stack|exception|TypeError|ReferenceError|undefined|null pointer|status \d{3}|sql|traceback|bucket|AccessDenied|request (id )?[0-9A-F]{4,})\b|\w+\.(js|ts|tsx|jsx|py):\d+/i;
/** The message the user reads: the quoted part of the line, or the whole line. */
const shownMessage = (line: string): string => (line.match(/[“"]([^”"]+)[”"]/)?.[1] ?? line).trim();
const NO_FORM = /^\s*no form\b/i;
const QUOTED = /[“"‘'][^“”"‘']{3,}[”"’']/;
const SUCCESS =
  /\b(success\w*|saved|added|sent|booked|done|thanks|thank you|confirm\w*|created)\b/i;
const SAFE_INPUT =
  /\b(untrusted|validat\w*|check\w*|trim\w*|length|limit|max\w*|min\w*|required|allowed|only (digits|numbers|letters)|sanitis\w*|sanitiz\w*|server)\b/i;
const PROJECT_THING =
  /package\.json|\brout(er|es|ing)\b|\b(components?|pages?|app|src|features?)\/|\bfolders?\b|\bsimilar (screen|page|form|component)\b|\bexisting\b|\bpatterns?\b|\bconventions?\b|\.(tsx?|jsx?|vue|svelte)\b/i;
const CONFIRMS =
  /\b(confirm\w*|check\w*|verify|see (if|whether|how)|find out|learn|tells? me|shows? (me )?(how|which|what|where)|to (copy|follow|match|reuse))\b/i;

/** The flow: stages, and the checks for the rail, the notes and the side list. */
export const componentFlow = (session: Session): OwnFlow => {
  const screen = field(session, 'screen');
  const regions = field(session, 'regions');
  const components = field(session, 'components');
  const trace = field(session, 'trace');
  const notes = field(session, 'stateNotes');
  const name = field(session, 'name');
  const form = field(session, 'form');
  const confirm = field(session, 'confirm');
  const regionLines = lines(regions);
  const componentLines = lines(components);
  const names = componentNames(session);
  const unnamed = componentLines.find((line) => !componentName(line));
  const jobless = componentLines.find((line) => {
    const named = componentName(line);
    return named !== null && !JOB.test(line.slice(named.length));
  });
  const mentioned = names.filter((item) => new RegExp(`\\b${item}\\b`).test(trace));
  const missingState = PREVIEW_STATES.find((preview) => !stateLine(session, preview));
  const errorLine = stateLine(session, 'Error');
  const pairs = previewedPairs(session);
  const widthsSeen = PREVIEW_WIDTHS.filter((width) =>
    pairs.some((pair) => pair.endsWith(`@${width}`)),
  );
  const noForm = NO_FORM.test(form);
  const confirmLines = lines(confirm);
  const guesses =
    [components, trace, notes, form, confirm].join('\n').match(TO_CONFIRM)?.length ?? 0;
  const all = [screen, regions, components, trace, notes, name, form, confirm];
  const unsafe = all.map((text) => (text ? sensitiveReason(text) : null)).find(Boolean) ?? null;

  const checks: FlowCheck[] = [
    {
      id: 'screen-written',
      stage: 'screen',
      label: 'Written',
      state: screen ? 'ok' : 'todo',
      hint: 'Not written yet. Name one screen of your project.',
    },
    {
      id: 'screen-job',
      stage: 'screen',
      label: 'Says what the screen lets the user do',
      state: state(screen, JOB.test(screen)),
      hint: 'Add the job: what the user can do or see there, such as “browse saved recipes and open one”.',
    },
    {
      id: 'regions-written',
      stage: 'regions',
      label: 'Written',
      state: regions ? 'ok' : 'todo',
      hint: 'Not written yet. List the visible regions, top to bottom.',
    },
    {
      id: 'regions-count',
      stage: 'regions',
      label: 'Four to six regions',
      state: state(regions, regionLines.length >= 4 && regionLines.length <= 6),
      hint:
        regionLines.length < 4
          ? `${regionLines.length} so far. Look again: header, search or filters, list, form, empty or error message.`
          : `${regionLines.length} regions. Group them into the four to six big visible chunks; details come later.`,
    },
    {
      id: 'regions-job',
      stage: 'regions',
      label: 'Each region has a job',
      state: state(
        regions,
        regionLines.every((line) => JOB.test(line)),
      ),
      hint: `${quote(regionLines.find((line) => !JOB.test(line)) ?? '')}: add its job after a colon.`,
    },
    {
      id: 'components-written',
      stage: 'components',
      label: 'Written',
      state: components ? 'ok' : 'todo',
      hint: 'Not written yet. Propose your components, one per line.',
    },
    {
      id: 'components-named',
      stage: 'components',
      label: 'Named in PascalCase',
      state: state(components, !unnamed),
      hint: `${quote(unnamed ?? '')}: start the line with a PascalCase name, such as RecipeCard.`,
    },
    {
      id: 'components-job',
      stage: 'components',
      label: 'Each has one clear job',
      state: state(components, !unnamed && !jobless),
      hint: `${quote(jobless ?? unnamed ?? '')}: say its job after the name, such as “RecipeCard: one recipe’s title and time”.`,
    },
    {
      id: 'components-repeated',
      stage: 'components',
      label: 'At least one repeated component',
      state: state(components, REPEATED.test(components)),
      hint: 'Which part appears many times with different data (a card, a row)? Mark it “(repeated)”.',
    },
    {
      id: 'components-size',
      stage: 'components',
      label: 'Not overengineered',
      state: state(components, names.length >= 2 && names.length <= 10),
      hint:
        names.length > 10
          ? `${names.length} components for one screen. Fold the ones with no job of their own back in.`
          : 'One component is the whole screen. Split out the parts with a clear job.',
    },
    {
      id: 'trace-written',
      stage: 'trace',
      label: 'Written',
      state: trace ? 'ok' : 'todo',
      hint: 'Not written yet. For each component: data in, event out, what the user sees.',
    },
    {
      id: 'trace-three',
      stage: 'trace',
      label: 'Three components traced',
      state: state(
        trace,
        mentioned.length >= 3 || (names.length > 0 && mentioned.length === names.length),
      ),
      hint: `${mentioned.length} of your components named here. Trace at least three, by the names you gave them.`,
    },
    {
      id: 'trace-in',
      stage: 'trace',
      label: 'Data in',
      state: state(trace, DATA_IN.test(trace)),
      hint: 'Say what each part receives: “RecipeCard gets title and minutes”.',
    },
    {
      id: 'trace-out',
      stage: 'trace',
      label: 'Events out',
      state: state(trace, EVENT_OUT.test(trace)),
      hint: 'Say what each part reports when the user acts: “SearchBar reports the new text”.',
    },
    {
      id: 'trace-result',
      stage: 'trace',
      label: 'What the user then sees',
      state: state(trace, RESULT.test(trace)),
      hint: 'End each trace with the visible result: “the list shows only matches”.',
    },
    {
      id: 'states-name',
      stage: 'states',
      label: 'A component from your plan',
      state: !name
        ? 'todo'
        : componentName(name) === name && (!names.length || names.includes(name))
          ? 'ok'
          : 'warn',
      hint:
        componentName(name) !== name
          ? 'Use the component’s PascalCase name, such as RecipeCard.'
          : `${name} is not in your component list. Pick one of: ${names.join(', ')}.`,
    },
    {
      id: 'states-four',
      stage: 'states',
      label: 'Loaded, loading, error and empty',
      state: state(notes, !missingState),
      hint: `Add a line “${missingState ?? 'Loaded'}: …” saying what the user sees then.`,
    },
    {
      id: 'states-error',
      stage: 'states',
      label: 'A helpful, safe error',
      state: !errorLine
        ? notes
          ? 'warn'
          : 'todo'
        : VAGUE_ERROR.test(shownMessage(errorLine)) || LEAK.test(errorLine)
          ? 'warn'
          : 'ok',
      hint: LEAK.test(errorLine)
        ? 'The error shows internal details. Say in plain words what failed and what to do.'
        : 'Say what failed and what the user can do: “Could not load your recipes. Try again.”',
    },
    {
      id: 'states-widths',
      stage: 'states',
      label: 'Previewed at 390 and 1280 px',
      state: widthsSeen.length === 2 ? 'ok' : pairs.length ? 'warn' : 'todo',
      hint: `Preview it at ${PREVIEW_WIDTHS.filter((width) => !widthsSeen.includes(width)).join(' and ') || '390 and 1280'} px too.`,
    },
    {
      id: 'form-written',
      stage: 'form',
      label: 'Written',
      state: form ? 'ok' : 'todo',
      hint: 'Not written yet. Plan the form, or write “No form on this screen”.',
    },
    {
      id: 'form-messages',
      stage: 'form',
      label: 'A validation and a success message',
      state: state(form, noForm || (QUOTED.test(form) && SUCCESS.test(form))),
      hint: 'Quote one message for bad input and one for success, as the user will read them.',
    },
    {
      id: 'form-safe',
      stage: 'form',
      label: 'Input treated as untrusted',
      state: state(form, noForm || SAFE_INPUT.test(form)),
      hint: 'Say how input is checked: required fields, lengths, allowed values, and checked again on the server.',
    },
    {
      id: 'confirm-written',
      stage: 'confirm',
      label: 'Written',
      state: confirm ? 'ok' : 'todo',
      hint: 'Not written yet. What will you read before editing?',
    },
    {
      id: 'confirm-three',
      stage: 'confirm',
      label: 'Three things in the project',
      state: state(
        confirm,
        confirmLines.length >= 3 && confirmLines.every((line) => PROJECT_THING.test(line)),
      ),
      hint: `${quote(confirmLines.find((line) => !PROJECT_THING.test(line)) ?? `${confirmLines.length} so far`)}: name real places such as package.json, the router setup, the components folder or a similar screen.`,
    },
    {
      id: 'confirm-what',
      stage: 'confirm',
      label: 'Says what each will confirm',
      state: state(
        confirm,
        confirmLines.every((line) => CONFIRMS.test(line)),
      ),
      hint: `${quote(confirmLines.find((line) => !CONFIRMS.test(line)) ?? '')}: say what it will confirm, such as “check which router the project uses”.`,
    },
    {
      id: 'confirm-guesses',
      stage: 'confirm',
      label: 'Guesses labelled “to confirm”',
      state: !confirm ? 'todo' : guesses >= 2 ? 'ok' : 'warn',
      hint: `${guesses} labelled so far. Mark at least two implementation guesses in your plan “to confirm”, such as “search text kept in the page (to confirm)”.`,
    },
    {
      id: 'confirm-safe',
      stage: 'confirm',
      label: 'No keys or personal data',
      state: all.some(Boolean) ? (unsafe ? 'warn' : 'ok') : 'todo',
      hint: `Your plan ${unsafe ?? 'holds something sensitive'}. Use sample data; keys never go in front-end code.`,
    },
  ];
  return { stages: COMPONENT_STAGES, checks };
};

const section = (heading: string, text: string): string => (text ? `${heading}\n${text}` : '');

/** What the Component Playground exports: the plan, then the preview the learner checked. */
export const componentResult = (session: Session): string => {
  const pairs = previewedPairs(session);
  const name = field(session, 'name');
  return [
    `Component plan · ${field(session, 'screen').split('\n')[0] || 'screen not named yet'}`,
    section('Regions', field(session, 'regions')),
    section('Components', field(session, 'components')),
    section('Data and events', field(session, 'trace')),
    section(`States${name ? ` of ${name}` : ''}`, field(session, 'stateNotes')),
    section('Form', field(session, 'form')),
    section('Read before editing', field(session, 'confirm')),
    name || pairs.length
      ? `Preview: ${name || 'Untitled component'} · ${field(session, 'state') || 'Loaded'} · ${field(session, 'viewport') || '390'} px${pairs.length ? `\nPreviewed: ${pairs.join(', ')}` : ''}`
      : '',
  ]
    .filter(Boolean)
    .join('\n\n');
};
