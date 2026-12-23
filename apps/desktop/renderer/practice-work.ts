import type { SpecPackToolId } from '@learn-to-vibe-code/shared';
import { ANATOMY_CASES, FRAGMENT_KINDS, PROMPT_PARTS } from './anatomy-cases.js';
import {
  API_CASES,
  REQUEST_VERDICTS,
  RESPONSE_VERDICTS,
  VALIDATION_VERDICTS,
} from './api-cases.js';
import { ACCESS_OUTCOMES, AUTH_CASES, FIELD_VERDICTS, FLOW_VERDICTS } from './auth-cases.js';
import {
  BUILD_LOOP_CASES,
  EVIDENCE_VERDICTS,
  LOOP_MOVES,
  PLAN_VERDICTS as LOOP_PLAN_VERDICTS,
} from './build-loop-cases.js';
import { BUG_HUNT_CASES } from './bug-hunt-cases.js';
import {
  CHOICE_VERDICTS,
  CHOOSER_CASES,
  CHOOSER_CATEGORIES,
  NOTE_LABELS,
} from './chooser-cases.js';
import { CODE_READER_CASES, type CodeReaderCase } from './code-reader-cases.js';
import {
  COMPONENT_CASES,
  FEEDBACK_VERDICTS,
  SPLIT_VERDICTS,
  TRACE_VERDICTS,
} from './component-cases.js';
import {
  DIFF_REVIEW_CASES,
  FILE_VERDICTS,
  HUNK_VERDICTS,
  REVIEW_DECISIONS,
} from './diff-review-cases.js';
import { FLOW_CASES, FLOW_GAPS, describeFix } from './flow-cases.js';
import { GAUNTLET_CASES, GAUNTLET_LEVELS, OUTPUT_ISSUES } from './gauntlet-cases.js';
import {
  FACT_SECTIONS,
  HANDOFF_CASES,
  NOTE_LINE_VERDICTS,
  SESSION_DECISIONS,
} from './handoff-cases.js';
import { IDEA_CASES, STATEMENT_KINDS } from './idea-cases.js';
import { currentCase, type LabCase } from './lab-engine.js';
import { LIBRARY_CASES, SLOT_VERDICTS, TEMPLATE_TYPES } from './library-cases.js';
import { MODEL_CASES, MODEL_FLAWS, NOUN_KINDS } from './model-cases.js';
import { MVP_BUCKETS, MVP_CASES } from './mvp-cases.js';
import { PAYMENT_CASES, PAYMENT_OUTCOMES, PLAN_VERDICTS } from './payment-cases.js';
import { PRD_CASES, PRD_FLAWS } from './prd-cases.js';
import { RULES_CASES, RULE_SECTIONS, RULE_VERDICTS, missingSections } from './rules-cases.js';
import {
  IMPACT_VERDICTS,
  MIGRATION_DECISIONS,
  SCHEMA_CASES,
  SEED_VERDICTS,
} from './schema-cases.js';
import { STACK_CASES, STACK_LAYERS } from './stack-cases.js';
import {
  RUN_VERDICTS,
  TEST_DECISIONS,
  TEST_VERDICTS,
  TEST_WRITER_CASES,
} from './test-writer-cases.js';
import { BLOCK_KINDS, SCREEN_KINDS, WIREFRAME_CASES } from './wireframe-cases.js';

/**
 * The questions of a practice case, in words. The practice labs save short codes (`"p1": "keep"`,
 * `practiceTwist: 2`), which mean nothing to a reader who does not have the case. This table says
 * which question each code answers, so the Scorer and the Guide read the question and the answer
 * itself, and the lab page knows what is still unanswered.
 */

type Session = Readonly<Record<string, string>> | undefined;
interface Option {
  readonly id: string | number;
  readonly label: string;
}

export interface PracticeQuestion {
  /** The step of the lab, such as “Plan”. */
  readonly part: string;
  /** The session field that holds the answer. */
  readonly field: string;
  /** Its key inside the field, when the field holds one answer for each row. */
  readonly row?: string;
  /** `one` answer, or a list: every `set` member in any order, or an exact `order`. */
  readonly shape: 'one' | 'set' | 'order';
  readonly ask: string;
  readonly options: readonly { readonly id: string; readonly label: string }[];
  readonly right: readonly string[];
}

const text = (options: readonly Option[]) =>
  options.map(({ id, label }) => ({ id: String(id), label }));

/** One answer for each row of a list: a JSON object of row id → option id. */
const rows = <T extends { readonly id: string }>(
  part: string,
  field: string,
  list: readonly T[],
  options: readonly Option[],
  ask: (row: T) => string,
  right: (row: T) => string | number,
): PracticeQuestion[] =>
  list.map((row) => ({
    part,
    field,
    row: row.id,
    shape: 'one',
    ask: ask(row),
    options: text(options),
    right: [String(right(row))],
  }));

/** One option by its place in the list. */
const pick = (
  part: string,
  field: string,
  ask: string,
  options: readonly string[],
  right: number,
): PracticeQuestion => ({
  part,
  field,
  shape: 'one',
  ask,
  options: options.map((label, index) => ({ id: String(index), label })),
  right: [String(right)],
});

/** One option by its id. */
const choose = (
  part: string,
  field: string,
  ask: string,
  options: readonly Option[],
  right: string,
): PracticeQuestion => ({ part, field, shape: 'one', ask, options: text(options), right: [right] });

const twist = (item: {
  readonly twist: string;
  readonly twistOptions: readonly string[];
  readonly twistAnswer: number;
}) => pick('Twist', 'practiceTwist', item.twist, item.twistOptions, item.twistAnswer);

const lab =
  <T extends LabCase>(cases: readonly T[], questions: (item: T) => PracticeQuestion[]) =>
  (session: Session): PracticeQuestion[] =>
    questions(currentCase(cases, session)!);

const PRACTICE: Partial<Record<SpecPackToolId, (session: Session) => PracticeQuestion[]>> = {
  'idea-to-spec': lab(IDEA_CASES, (c) => [
    ...rows(
      'Statements',
      'practiceRulings',
      c.statements,
      STATEMENT_KINDS,
      (r) => r.text,
      (r) => r.kind,
    ),
    choose(
      'First version',
      'practiceCore',
      'What is the smallest useful first version?',
      c.cores.map((core) => ({ id: core, label: core })),
      c.cores[c.core]!,
    ),
    ...rows(
      'Twist',
      'practiceTwistRulings',
      c.twistStatements,
      STATEMENT_KINDS,
      (r) => r.text,
      (r) => r.kind,
    ),
  ]),
  'prd-builder': lab(PRD_CASES, (c) => [
    ...rows(
      'Draft review',
      'practiceFlags',
      c.draft,
      PRD_FLAWS,
      (r) => `${r.section}: ${r.text}`,
      (r) => r.flaw,
    ),
    {
      part: 'Triage',
      field: 'practiceKeep',
      shape: 'set',
      ask: 'Which items does the first version need?',
      options: c.triage.map(({ id, text: label }) => ({ id, label })),
      right: c.triage.filter(({ need }) => need).map(({ id }) => id),
    },
    twist(c),
  ]),
  'user-stories-flow': lab(FLOW_CASES, (c) => {
    const fixes = (story: (typeof c.stories)[number], part: string, field: string, row?: string) =>
      story.gap === 'supported' || !story.fixes
        ? []
        : [
            {
              ...pick(
                part,
                field,
                `How do you repair the map for “${story.text}”?`,
                story.fixes.map(describeFix),
                story.fix!,
              ),
              ...(row ? { row } : {}),
            },
          ];
    return [
      ...rows(
        'Stories',
        'practiceGaps',
        c.stories,
        FLOW_GAPS,
        (r) => r.text,
        (r) => r.gap,
      ),
      ...c.stories.flatMap((story) => fixes(story, 'Map repairs', 'practiceFixes', story.id)),
      choose('Twist', 'practiceTwistGap', c.twistStory.text, FLOW_GAPS, c.twistStory.gap),
      ...fixes(c.twistStory, 'Twist', 'practiceTwistFix'),
    ];
  }),
  'mvp-cutter': lab(MVP_CASES, (c) => [
    pick(
      'Key assumption',
      'practiceAssumption',
      'Which belief must the first version test?',
      c.assumptions,
      c.assumptionAnswer,
    ),
    ...rows(
      'Wishlist',
      'practiceBuckets',
      c.features,
      MVP_BUCKETS,
      (r) => r.text,
      (r) => r.bucket,
    ),
    twist(c),
  ]),
  'data-modeler': lab(MODEL_CASES, (c) => [
    ...rows(
      'Nouns',
      'practiceNouns',
      c.nouns,
      NOUN_KINDS,
      (r) => r.text,
      (r) => r.kind,
    ),
    ...rows(
      'Draft model',
      'practiceFlaws',
      c.draft,
      MODEL_FLAWS,
      (r) => r.line,
      (r) => r.flaw,
    ),
    twist(c),
  ]),
  'wireframe-board': lab(WIREFRAME_CASES, (c) => [
    ...rows(
      'Screens',
      'practiceScreens',
      c.screens,
      SCREEN_KINDS,
      (r) => `${r.name} (${r.state})`,
      (r) => r.kind,
    ),
    ...rows(
      'Sketch',
      'practiceBlocks',
      c.sketch.blocks,
      BLOCK_KINDS,
      (r) => r.text,
      (r) => r.kind,
    ),
    twist(c),
  ]),
  'stack-explorer': lab(STACK_CASES, (c) => [
    ...rows(
      'Jobs',
      'practiceJobs',
      c.jobs,
      STACK_LAYERS,
      (r) => r.text,
      (r) => r.layer,
    ),
    {
      part: 'Request trace',
      field: 'practiceOrder',
      shape: 'order',
      ask: `In which order does this happen: ${c.action}`,
      options: c.flow.map(({ id, text: label }) => ({ id, label })),
      right: c.flow.map(({ id }) => id),
    },
    twist(c),
  ]),
  'stack-chooser': lab(CHOOSER_CASES, (c) => [
    ...rows(
      'Client notes',
      'practiceNotes',
      c.notes,
      NOTE_LABELS,
      (r) => r.text,
      (r) => r.label,
    ),
    ...rows(
      'Draft stack',
      'practiceVerdicts',
      c.draft.map((line) => ({ ...line, id: line.category })),
      CHOICE_VERDICTS,
      (r) =>
        `${CHOOSER_CATEGORIES.find(({ id }) => id === r.category)!.label}: ${r.choice}. ${r.reason}`,
      (r) => r.verdict,
    ),
    twist(c),
  ]),
  'prompt-anatomy': lab(ANATOMY_CASES, (c) => [
    ...rows(
      'Prompt sentences',
      'practiceFragments',
      c.fragments,
      FRAGMENT_KINDS,
      (r) => r.text,
      (r) => r.kind,
    ),
    ...c.fixes.map((fix) => ({
      ...pick(
        'Prompt repairs',
        'practiceFixes',
        `${PROMPT_PARTS.find(({ id }) => id === fix.part)!.label}: ${fix.fragmentId ? 'which rewrite is best?' : 'it is missing; what do you add?'}`,
        fix.options,
        fix.answer,
      ),
      row: fix.id,
    })),
    twist(c),
  ]),
  'prompt-gauntlet': lab(GAUNTLET_CASES, (c) => [
    ...rows(
      'Prompt levels',
      'practiceLevels',
      c.prompts,
      GAUNTLET_LEVELS,
      (r) => r.text,
      (r) => r.level,
    ),
    ...rows(
      'Outputs',
      'practiceOutputs',
      c.outputs,
      OUTPUT_ISSUES,
      (r) => r.text,
      (r) => r.issue,
    ),
    twist(c),
  ]),
  'prompt-library': lab(LIBRARY_CASES, (c) => [
    ...rows(
      'Templates',
      'practiceTemplates',
      c.requests,
      TEMPLATE_TYPES,
      (r) => r.text,
      (r) => r.template,
    ),
    ...rows(
      'Filled slots',
      'practiceSlots',
      c.filled.slots,
      SLOT_VERDICTS,
      (r) => `${r.slot}: ${r.text}`,
      (r) => r.verdict,
    ),
    twist(c),
  ]),
  'rules-file-editor': lab(RULES_CASES, (c) => [
    ...rows(
      'Rules',
      'practiceRules',
      c.rules,
      RULE_VERDICTS,
      (r) => r.text,
      (r) => r.verdict,
    ),
    {
      part: 'Missing sections',
      field: 'practiceSections',
      shape: 'set',
      ask: 'Which sections is the rules file missing?',
      options: text(RULE_SECTIONS),
      right: missingSections(c),
    },
    twist(c),
  ]),
  'build-loop-tracker': lab(BUILD_LOOP_CASES, (c) => [
    ...rows(
      'Plan',
      'practicePlan',
      c.plan,
      LOOP_PLAN_VERDICTS,
      (r) => r.text,
      (r) => r.verdict,
    ),
    ...rows(
      'Evidence',
      'practiceEvidence',
      c.evidence,
      EVIDENCE_VERDICTS,
      (r) => r.text,
      (r) => r.verdict,
    ),
    choose('Evidence', 'practiceMove', 'What is your next move?', LOOP_MOVES, c.move),
    twist(c),
  ]),
  'diff-reviewer': lab(DIFF_REVIEW_CASES, (c) => [
    ...rows(
      'Git status',
      'practiceStatus',
      c.status,
      FILE_VERDICTS,
      (r) => r.line.trim(),
      (r) => r.verdict,
    ),
    ...rows(
      'Diff',
      'practiceHunks',
      c.hunks,
      HUNK_VERDICTS,
      (r) => `${r.file}: ${r.lines.join(' | ')}`,
      (r) => r.verdict,
    ),
    choose(
      'Diff',
      'practiceDecision',
      'What happens to this change?',
      REVIEW_DECISIONS,
      c.decision,
    ),
    pick(
      'Commit message',
      'practiceMessage',
      'Which commit message fits?',
      c.messages,
      c.messageAnswer,
    ),
    twist(c),
  ]),
  'handoff-notes': lab(HANDOFF_CASES, (c) => [
    ...rows(
      'Facts',
      'practiceFacts',
      c.facts,
      FACT_SECTIONS,
      (r) => r.text,
      (r) => r.section,
    ),
    ...rows(
      'Draft note',
      'practiceDraft',
      c.draft,
      NOTE_LINE_VERDICTS,
      (r) => r.line,
      (r) => r.verdict,
    ),
    choose(
      'Draft note',
      'practiceDecision',
      'How does the next session start?',
      SESSION_DECISIONS,
      c.decision,
    ),
    pick(
      'Next message',
      'practiceMessage',
      'Which message do you send next?',
      c.messages,
      c.messageAnswer,
    ),
    twist(c),
  ]),
  'test-writer': lab(TEST_WRITER_CASES, (c) => [
    ...rows(
      'Checks',
      'practiceTests',
      c.tests,
      TEST_VERDICTS,
      (r) => r.text,
      (r) => r.verdict,
    ),
    pick('Gap', 'practiceGap', 'Which check is missing?', c.gaps, c.gapAnswer),
    ...rows(
      'Test run',
      'practiceRun',
      c.run,
      RUN_VERDICTS,
      (r) => [r.line, ...(r.detail ?? [])].join(' | '),
      (r) => r.verdict,
    ),
    choose('Test run', 'practiceDecision', 'What do you do next?', TEST_DECISIONS, c.decision),
    twist(c),
  ]),
  'component-playground': lab(COMPONENT_CASES, (c) => [
    ...rows(
      'Component split',
      'practiceSplit',
      c.split,
      SPLIT_VERDICTS,
      (r) => r.text,
      (r) => r.verdict,
    ),
    ...rows(
      'Data and events',
      'practiceTrace',
      c.trace,
      TRACE_VERDICTS,
      (r) => r.text,
      (r) => r.verdict,
    ),
    pick('Owner', 'practiceOwner', c.ownerQuestion, c.owners, c.ownerAnswer),
    ...rows(
      'Feedback states',
      'practiceFeedback',
      c.feedback,
      FEEDBACK_VERDICTS,
      (r) => `${r.state}: ${r.text}`,
      (r) => r.verdict,
    ),
    twist(c),
  ]),
  'api-builder': lab(API_CASES, (c) => [
    pick(
      'Endpoint',
      'practiceEndpoint',
      'Which endpoint fits the feature?',
      c.endpoints,
      c.endpointAnswer,
    ),
    ...rows(
      'Validation',
      'practiceValidation',
      c.validation,
      VALIDATION_VERDICTS,
      (r) => r.text,
      (r) => r.verdict,
    ),
    ...rows(
      'Request statuses',
      'practiceRequests',
      c.requests,
      REQUEST_VERDICTS,
      (r) => `${r.method} ${r.path} ${r.body || '(no body)'}`,
      (r) => r.verdict,
    ),
    ...rows(
      'Responses',
      'practiceResponses',
      c.responses,
      RESPONSE_VERDICTS,
      (r) => `${r.label}: ${r.text}`,
      (r) => r.verdict,
    ),
    twist(c),
  ]),
  'auth-flow-simulator': lab(AUTH_CASES, (c) => [
    ...rows(
      'Fields',
      'practiceFields',
      c.fields,
      FIELD_VERDICTS,
      (r) => r.text,
      (r) => r.verdict,
    ),
    ...rows(
      'Flows',
      'practiceFlow',
      c.flow,
      FLOW_VERDICTS,
      (r) => `${r.flow}: ${r.text}`,
      (r) => r.verdict,
    ),
    ...rows(
      'Requests',
      'practiceAccess',
      c.access,
      ACCESS_OUTCOMES,
      (r) => `${r.who} (session: ${r.session}) asks for ${r.resource}, owned by ${r.owner}`,
      (r) => r.verdict,
    ),
    pick('Kind', 'practiceKind', c.kindQuestion, c.kindOptions, c.kindAnswer),
    twist(c),
  ]),
  'schema-migration-lab': lab(SCHEMA_CASES, (c) => [
    ...rows(
      'Migration lines',
      'practiceImpact',
      c.impact,
      IMPACT_VERDICTS,
      (r) => r.text,
      (r) => r.verdict,
    ),
    ...rows(
      'Seed rows',
      'practiceSeed',
      c.seed,
      SEED_VERDICTS,
      (r) => `${r.table}: ${r.values}`,
      (r) => r.verdict,
    ),
    pick('Query', 'practiceQuery', c.queryQuestion, c.queryOptions, c.queryAnswer),
    choose(
      'Decision',
      'practiceDecision',
      'What happens to this migration?',
      MIGRATION_DECISIONS,
      c.decision,
    ),
    twist(c),
  ]),
  'payment-sandbox': lab(PAYMENT_CASES, (c) => [
    ...rows(
      'Plan',
      'practicePlan',
      c.plan,
      PLAN_VERDICTS,
      (r) => r.text,
      (r) => r.verdict,
    ),
    ...rows(
      'Events',
      'practiceEvents',
      c.events,
      PAYMENT_OUTCOMES,
      (r) =>
        `${r.type} ${r.eventId} for ${r.order}, from ${r.source}, ${r.signed ? 'signed' : 'not signed'}`,
      (r) => r.verdict,
    ),
    pick('Question', 'practiceChoice', c.choiceQuestion, c.choiceOptions, c.choiceAnswer),
    twist(c),
  ]),
};

const parse = (raw: string | undefined): unknown => {
  try {
    return JSON.parse(raw || 'null');
  } catch {
    return null;
  }
};

/** The chosen option ids; empty while the question is unanswered. */
const chosenIds = (session: Session, question: PracticeQuestion): string[] => {
  const raw = session?.[question.field];
  const known = (value: unknown) =>
    question.options.some(({ id }) => id === String(value)) ? [String(value)] : [];
  if (question.shape !== 'one') {
    const list = parse(raw);
    const ids = Array.isArray(list) ? list.flatMap(known) : [];
    return question.shape === 'order' && ids.length < question.right.length ? [] : ids;
  }
  if (!question.row) return raw ? known(raw) : [];
  const saved = parse(raw);
  return saved && typeof saved === 'object'
    ? known((saved as Record<string, unknown>)[question.row])
    : [];
};

const isRight = ({ shape, right }: PracticeQuestion, ids: readonly string[]) =>
  ids.length === right.length &&
  right.every((id, index) => (shape === 'order' ? ids[index] === id : ids.includes(id)));

/** Every question of the practice case in play, or undefined for a lab without this table. */
export const practiceQuestions = (toolId: SpecPackToolId, session: Session) =>
  PRACTICE[toolId]?.(session);

/** What is still unanswered, by step, such as “Plan (2 left)”. */
export const practiceUnfinished = (toolId: SpecPackToolId, session: Session): string[] => {
  const left = new Map<string, number>();
  for (const question of practiceQuestions(toolId, session) ?? [])
    if (!chosenIds(session, question).length)
      left.set(question.part, (left.get(question.part) ?? 0) + 1);
  return [...left].map(([part, count]) => `${part} (${count} left)`);
};

/** How the learner got there: tries and hints. */
const effort = (session: Session): string[] => {
  const tries = parse(session?.practiceStepTries);
  return [
    // Its other lines count what is right so far, which the marks above already say.
    ...(session?.practiceResult ?? '').split('\n').filter((line) => /^(Attempts|Hints)/.test(line)),
    ...(tries && typeof tries === 'object'
      ? [
          `Tries for each step: ${Object.entries(tries)
            .map(([step, count]) => `${step} ${String(count)}`)
            .join(', ')}`,
        ]
      : []),
  ];
};

/**
 * The practice case as questions and answers in words. `marks` adds right or wrong, for the Scorer
 * only: the Guide must not learn from it which answer to hint at.
 */
export const describePractice = (
  toolId: SpecPackToolId,
  session: Session,
  marks: boolean,
): string | undefined => {
  const questions = practiceQuestions(toolId, session);
  if (!questions) return undefined;
  if (!questions.some((question) => chosenIds(session, question).length)) return '';
  const lines: string[] = [];
  let part = '';
  for (const question of questions) {
    if (question.part !== part) lines.push(`${(part = question.part)}:`);
    const ids = chosenIds(session, question);
    const answer = ids
      .map((id) => question.options.find((option) => option.id === id)!.label)
      .join(question.shape === 'order' ? ' → ' : '; ');
    lines.push(
      `- Question: ${question.ask}\n  Learner's answer: ${answer || 'not answered'}${
        marks && ids.length ? ` (${isRight(question, ids) ? 'right' : 'wrong'})` : ''
      }`,
    );
  }
  return [...lines, ...effort(session)].join('\n');
};

const DRILLS: Partial<Record<SpecPackToolId, readonly CodeReaderCase[]>> = {
  'code-reader': CODE_READER_CASES,
  'bug-hunt': BUG_HUNT_CASES,
};

/** A drill as questions and answers: each round was marked when it was answered. */
export const describeDrill = (toolId: SpecPackToolId, session: Session): string | undefined => {
  const cases = DRILLS[toolId];
  if (!cases) return undefined;
  const saved = parse(session?.answers);
  const answers = Array.isArray(saved)
    ? (saved as { id?: string; answer?: string; right?: boolean; hint?: boolean }[])
    : [];
  if (!answers.length) return '';
  return [
    ...currentCase(cases, session)!.snippets.flatMap((snippet) => [
      `${snippet.title}:`,
      ...snippet.rounds.map((round) => {
        const given = answers.find((answer) => answer?.id === round.id);
        return `- Question (${round.id}): ${round.prompt}\n  Learner's answer: ${
          given
            ? `${given.answer} (${given.right ? 'right' : 'wrong'}${given.hint ? ', with a hint' : ''})`
            : 'not answered'
        }`;
      }),
    ]),
    session?.result ?? '',
  ]
    .join('\n')
    .trim();
};
