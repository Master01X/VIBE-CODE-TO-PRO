/**
 * The Idea to Spec Pipeline's model: what the learner has written at each stage, the local checks
 * that act like a guide's margin notes (they point at what is missing or vague and never write
 * the answer), and the Pipeline sheet the tool saves to the Spec Pack.
 */

export type ProblemBasis = 'evidence' | 'assumption' | '';
export type UnknownKind = 'evidence' | 'assumption' | 'question';

export interface UnknownNote {
  readonly kind: UnknownKind;
  readonly text: string;
}

export interface IdeaSpec {
  readonly idea: string;
  readonly problem: string;
  readonly problemBasis: ProblemBasis;
  readonly audience: string;
  readonly contact: string;
  readonly coreFeature: string;
  readonly scopeIn: readonly string[];
  readonly scopeOut: readonly string[];
  readonly constraints: readonly string[];
  readonly successChecks: readonly string[];
  readonly unknowns: readonly UnknownNote[];
}

export type IdeaStageId = 'problem' | 'audience' | 'core' | 'scope' | 'success' | 'unknowns';

export const IDEA_STAGES: readonly { id: IdeaStageId; label: string; question: string }[] = [
  { id: 'problem', label: 'Problem', question: 'What is hard for someone today?' },
  { id: 'audience', label: 'Audience', question: 'Who exactly has this problem?' },
  { id: 'core', label: 'Core feature', question: 'What is the smallest useful action?' },
  { id: 'scope', label: 'Scope', question: 'What is in, what is out, what limits you?' },
  { id: 'success', label: 'Success', question: 'How will you know it worked?' },
  { id: 'unknowns', label: 'Unknowns', question: 'What do you know, guess, or still need to ask?' },
];

export const UNKNOWN_KINDS: readonly { id: UnknownKind; label: string }[] = [
  { id: 'evidence', label: 'Evidence' },
  { id: 'assumption', label: 'Assumption' },
  { id: 'question', label: 'Open question' },
];

/** Session fields that list items, saved as JSON arrays of strings. */
export const IDEA_LIST_FIELDS = ['scopeIn', 'scopeOut', 'constraints', 'successChecks'] as const;
export type IdeaListField = (typeof IDEA_LIST_FIELDS)[number];

/** Free-text fields of earlier builds, read once as list items and then cleared. */
export const IDEA_LEGACY_LIST_FIELDS: Partial<Record<IdeaListField, string>> = {
  scopeOut: 'scope',
  successChecks: 'success',
};

const MAX_ITEMS = 12;

const isStrings = (value: unknown): value is string[] =>
  Array.isArray(value) && value.every((item) => typeof item === 'string');

const isUnknownNotes = (value: unknown): value is UnknownNote[] =>
  Array.isArray(value) &&
  value.every(
    (item) =>
      typeof item === 'object' &&
      item !== null &&
      UNKNOWN_KINDS.some(({ id }) => id === (item as UnknownNote).kind) &&
      typeof (item as UnknownNote).text === 'string',
  );

const parseJson = <T>(raw: string | undefined, valid: (value: unknown) => value is T): T | null => {
  if (!raw?.trim().startsWith('[')) return null;
  try {
    const value: unknown = JSON.parse(raw);
    return valid(value) ? value : null;
  } catch {
    return null;
  }
};

const lines = (text: string | undefined): string[] =>
  (text ?? '')
    .split('\n')
    .map((line) => line.replace(/^\s*[-*•]\s*/, '').trim())
    .filter(Boolean);

const readList = (session: Readonly<Record<string, string>>, field: IdeaListField): string[] => {
  const saved = parseJson(session[field], isStrings);
  if (saved) return saved.slice(0, MAX_ITEMS);
  const legacy = IDEA_LEGACY_LIST_FIELDS[field];
  return legacy ? lines(session[legacy]).slice(0, MAX_ITEMS) : [];
};

export const readIdeaSpec = (session: Readonly<Record<string, string>> | undefined): IdeaSpec => {
  const s = session ?? {};
  const basis = s.problemBasis;
  return {
    idea: s.idea ?? '',
    problem: s.problem ?? '',
    problemBasis: basis === 'evidence' || basis === 'assumption' ? basis : '',
    audience: s.audience ?? '',
    contact: s.contact ?? '',
    coreFeature: s.coreFeature ?? '',
    scopeIn: readList(s, 'scopeIn'),
    scopeOut: readList(s, 'scopeOut'),
    constraints: readList(s, 'constraints'),
    successChecks: readList(s, 'successChecks'),
    unknowns: (parseJson(s.unknowns, isUnknownNotes) ?? []).slice(0, MAX_ITEMS * 2),
  };
};

export const IDEA_MAX_ITEMS = MAX_ITEMS;

// ---------------------------------------------------------------------------------------------
// Checks: what a guide would circle in the margin. Each says what is wrong, never what to write.

export type CheckState = 'ok' | 'warn' | 'todo';

export interface IdeaCheck {
  readonly id: string;
  readonly stage: IdeaStageId;
  readonly state: CheckState;
  /** What the check looks for. */
  readonly label: string;
  /** Shown while the check is not met: a nudge, not an answer. */
  readonly hint: string;
}

const words = (text: string): number => text.trim().split(/\s+/).filter(Boolean).length;

const find = (text: string, patterns: readonly RegExp[]): string | null => {
  for (const pattern of patterns) {
    const match = pattern.exec(text);
    if (match) return match[0].trim();
  }
  return null;
};

/** Audiences too broad to design for. */
const BROAD_AUDIENCE = [
  /\b(everyone|everybody|anyone|anybody)\b/i,
  /\ball (people|users|ages)\b/i,
  /^\s*(people|users|customers|the public|humans|students|businesses)\s*\.?\s*$/i,
];

/** Problems written as the product instead of the difficulty. */
const SOLUTION_SHAPED = [
  /\b(an?|the|my) (app|application|website|platform|tool|dashboard|bot)\b/i,
  /\b(build|create|develop|make) (an?|the)\b/i,
];

/** Success words that cannot be checked. */
const VAGUE_SUCCESS = [
  /\b(easy|easier|simple|intuitive|fun|nice|better|great|good|user[- ]friendly|seamless|love|like it|enjoy|happy)\b/i,
];

const MEASURABLE =
  /\d|\b(one|two|three|four|five|six|seven|eight|nine|ten|half|all|every|none|zero)\b/i;
const OBSERVABLE =
  /\b(can|could|completes?|finds?|adds?|sees?|marks?|identif(y|ies)|without help|under|within|less than|fewer than|at least|out of|per)\b/i;

const isMeasurable = (check: string): boolean =>
  MEASURABLE.test(check) && OBSERVABLE.test(check) && !find(check, VAGUE_SUCCESS);

/** A core feature that reads like a list of features. */
const looksLikeSeveral = (text: string): boolean =>
  text.split('\n').filter((line) => line.trim()).length > 1 ||
  /[,;]/.test(text) ||
  (text.match(/\band\b/gi)?.length ?? 0) >= 2 ||
  /\b(also|plus|as well as)\b/i.test(text);

/** The word that makes an audience too broad to design for, or null. */
export const broadAudienceWord = (audience: string): string | null =>
  find(audience, BROAD_AUDIENCE);

const check = (
  id: string,
  stage: IdeaStageId,
  state: CheckState,
  label: string,
  hint: string,
): IdeaCheck => ({ id, stage, state, label, hint });

export const ideaChecks = (spec: IdeaSpec): IdeaCheck[] => {
  const problem = spec.problem.trim();
  const audience = spec.audience.trim();
  const core = spec.coreFeature.trim();
  const solution = find(problem, SOLUTION_SHAPED);
  const broad = find(audience, BROAD_AUDIENCE);
  const vagueChecks = spec.successChecks.filter((item) => !isMeasurable(item));
  const assumptions = spec.unknowns.filter(
    (note) => note.kind === 'assumption' && note.text.trim(),
  );
  const questions = spec.unknowns.filter((note) => note.kind === 'question' && note.text.trim());

  return [
    check(
      'idea',
      'problem',
      spec.idea.trim() ? 'ok' : 'todo',
      'Rough idea written down',
      'Write your idea in one sentence, as rough as it is. Keep it so you can see how far you sharpened it.',
    ),
    check(
      'problem',
      'problem',
      !problem ? 'todo' : solution || words(problem) < 8 ? 'warn' : 'ok',
      'Problem describes a difficulty',
      solution
        ? `“${solution}” is your solution. Describe what is hard for the person today, without your app in it.`
        : 'Say what goes wrong for the person today, and when it happens, in a full sentence.',
    ),
    check(
      'basis',
      'problem',
      spec.problemBasis ? 'ok' : 'todo',
      'Problem marked as evidence or assumption',
      'Have you seen this problem happen, or do you believe it does? Mark which.',
    ),
    check(
      'audience',
      'audience',
      !audience ? 'todo' : broad || words(audience) < 3 ? 'warn' : 'ok',
      'Audience is a specific group',
      broad
        ? `“${broad}” is too broad to design for. Who has this problem most often, and in what situation?`
        : 'Add who they are and their situation, so you can picture one of them.',
    ),
    check(
      'contact',
      'audience',
      spec.contact.trim() ? 'ok' : 'todo',
      'One real person you could ask',
      'Name one person or role you could actually talk to about this problem this week.',
    ),
    check(
      'core',
      'core',
      !core ? 'todo' : looksLikeSeveral(core) ? 'warn' : 'ok',
      'Core feature is one action',
      'This reads like several features. Which single action, on its own, would already help?',
    ),
    check(
      'scope-in',
      'scope',
      spec.scopeIn.length ? 'ok' : 'todo',
      'Scope says what is in',
      'List what this first version includes. It should line up with your core feature.',
    ),
    check(
      'scope-out',
      'scope',
      spec.scopeOut.length >= 2 ? 'ok' : spec.scopeOut.length ? 'warn' : 'todo',
      'At least two things are out',
      'Name the tempting extras you will not build yet. Exclusions are decisions.',
    ),
    check(
      'constraints',
      'scope',
      spec.constraints.length ? 'ok' : 'todo',
      'At least one constraint',
      'What limits this version: time, skills, platform, budget or data?',
    ),
    check(
      'success',
      'success',
      !spec.successChecks.length ? 'todo' : vagueChecks.length ? 'warn' : 'ok',
      'Every success check can be measured',
      vagueChecks.length
        ? `${vagueChecks.length === 1 ? 'One check' : `${vagueChecks.length} checks`} cannot be measured yet. Who does what, how many, or how fast?`
        : 'Write a check you could watch happen: a person, an action and a number or time.',
    ),
    check(
      'assumption',
      'unknowns',
      assumptions.length ? 'ok' : 'todo',
      'Assumptions are labelled',
      'Which of your answers is a guess? Write at least one down as an assumption.',
    ),
    check(
      'question',
      'unknowns',
      questions.length ? 'ok' : 'todo',
      'Open questions are listed',
      'What do you still need to find out before building? Add at least one open question.',
    ),
  ];
};

export const stageState = (checks: readonly IdeaCheck[], stage: IdeaStageId): CheckState => {
  const own = checks.filter((item) => item.stage === stage);
  if (own.every((item) => item.state === 'ok')) return 'ok';
  if (own.every((item) => item.state === 'todo')) return 'todo';
  return 'warn';
};

/** Whether a success check reads as measurable; exported for the inline item marks. */
export const isMeasurableCheck = isMeasurable;

// ---------------------------------------------------------------------------------------------
// The Pipeline sheet the tool saves.

const listOr = (items: readonly string[], empty: string): string[] =>
  items.length ? items.map((item) => `- ${item}`) : [`- ${empty}`];

export const buildPipelineSheet = (projectName: string, spec: IdeaSpec): string => {
  const unknownSection = (kind: UnknownKind) =>
    spec.unknowns.filter((note) => note.kind === kind && note.text.trim()).map((note) => note.text);
  const checks = ideaChecks(spec);
  const done = checks.filter((item) => item.state === 'ok').length;
  const total = checks.length;
  return [
    `# Pipeline sheet: ${projectName.trim() || 'my project'}`,
    '',
    `Rough idea: ${spec.idea.trim() || 'not written yet'}`,
    '',
    '## Problem',
    spec.problem.trim() || 'Not written yet.',
    ...(spec.problemBasis
      ? [
          `(${spec.problemBasis === 'evidence' ? 'Evidence: seen it happen' : 'Assumption: not confirmed yet'})`,
        ]
      : []),
    '',
    '## Audience',
    spec.audience.trim() || 'Not written yet.',
    `One person to ask: ${spec.contact.trim() || 'not named yet'}`,
    '',
    '## Core feature',
    spec.coreFeature.trim() || 'Not written yet.',
    '',
    '## Scope',
    'In:',
    ...listOr(spec.scopeIn, 'nothing listed yet'),
    'Out:',
    ...listOr(spec.scopeOut, 'nothing listed yet'),
    'Constraints:',
    ...listOr(spec.constraints, 'none listed yet'),
    '',
    '## Success criteria',
    ...listOr(spec.successChecks, 'none written yet'),
    '',
    '## Evidence, assumptions and open questions',
    'Evidence:',
    ...listOr(unknownSection('evidence'), 'none'),
    'Assumptions:',
    ...listOr(unknownSection('assumption'), 'none'),
    'Open questions:',
    ...listOr(unknownSection('question'), 'none'),
    '',
    `Pipeline checks met: ${done} of ${total}`,
  ].join('\n');
};
