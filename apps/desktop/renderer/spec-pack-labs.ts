import {
  PASS_MARK,
  SPEC_PACK_TOOLS,
  type PublicRubric,
  type ScorerSubmitResponse,
  type SpecPackContent,
  type SpecPackToolId,
  type TutorLessonContext,
} from '@learn-to-vibe-code/shared';
import { SPEC_PACK_TOOL_LESSONS } from './course-resource-unlocks.js';
import { ASSUMPTION_CASES } from './assumption-cases.js';
import { SPOT_CASES } from './hallucination-cases.js';
import { assumptionUnfinished, hallucinationUnfinished } from './lab-unfinished.js';
import { describeDrill, describePractice, practiceUnfinished } from './practice-work.js';
import { BUILD_STAGE_LABS } from './spec-pack-labs-build.js';
import { PLAN_STAGE_LABS } from './spec-pack-labs-plan.js';
import { PRACTICE_STAGE_LABS } from './spec-pack-labs-practice.js';
import { REVIEW_STAGE_LABS } from './spec-pack-labs-review.js';
import { plainField } from './lab-plain-text.js';
import type { PromptingToolTabId } from './ui-memory.js';
import type { LabCase, LabFormat } from './lab-engine.js';

/**
 * A Spec Pack lab: one tool as practice in three steps. 1 Learn (brief), 2 Workspace (the
 * tool itself, with the Guide coaching from the side pane), 3 Review and score (the Scorer
 * grades the work done in the tool against the lab's rubric).
 */
export interface SpecPackLab {
  readonly toolId: SpecPackToolId;
  readonly brief: {
    readonly what: string;
    readonly why: string;
    readonly good: readonly string[];
  };
  /** The task in the workspace, shown above the tool and given to the Guide and the Scorer. */
  readonly turn: {
    readonly heading: string;
    readonly instructions: string;
  };
  /** The Spec Pack output this tool writes, included in what the Guide and Scorer see. */
  readonly output?: keyof SpecPackContent['outputs'];
  readonly rubric: PublicRubric;
  /** The lab's shape; labs without one keep the plain Learn, Workspace, Review and score. */
  readonly format?: LabFormat;
  /** Who the Guide plays in this lab, and how it pushes the learner. */
  readonly persona?: { readonly name: string; readonly voice: string };
  /** Problems to draw from, by level; the tool holds each case's own data. */
  readonly cases?: readonly LabCase[];
  /**
   * Own-project fields to preserve when starting a new case. Lab fields are never listed.
   * An entry ending in `*` keeps every field that starts with the text before it.
   */
  readonly keepFields?: readonly string[];
  /**
   * What is left before the case can be filed (empty once it is finished). The verdict stays off
   * until then: parts the learner has not reached would be scored as wrong.
   */
  readonly unfinished?: (session: Readonly<Record<string, string>> | undefined) => string[];
  /**
   * The tool writes a full summary (every question, with the answer in words) to `result`, and
   * keeps bare option numbers in its other fields. Only the summary is sent: a reader would take
   * `"unused": 0` for a score.
   */
  readonly summaryOnly?: true;
  /**
   * The summary in `result` holds all the learner's work, so the Scorer reads only that. The
   * Guide still reads every field. Only for labs with `unfinished`, which makes sure the summary
   * is there.
   */
  readonly scorerReadsSummary?: true;
  /** Practice cases are scored in the tool itself, never by the lab's Scorer step. */
  readonly localPractice?: true;
  /**
   * On the learner's own project the verdict is the interview's own score (the same rubric and
   * pass that opens the next part), so there is one score, not two.
   */
  readonly ownVerdict?: 'interview';
}

/** Whether a lab keeps this field as own-project work. */
export const keepsField = (lab: Pick<SpecPackLab, 'keepFields'>, field: string): boolean =>
  lab.keepFields?.some((kept) =>
    kept.endsWith('*') ? field.startsWith(kept.slice(0, -1)) : kept === field,
  ) ?? false;

/** The prompting tools share one tabbed component: a prompting lab opens on its own tab. */
export const LAB_PROMPTING_TABS: Partial<Record<SpecPackToolId, PromptingToolTabId>> = {
  'prompt-anatomy': 'phase-four-anatomy',
  'prompt-gauntlet': 'phase-four-gauntlet',
  'rules-file-editor': 'phase-four-rules',
  'prompt-library': 'phase-four-library',
  'agent-gatekeeper': 'phase-four-agent',
  'check-runner': 'phase-four-checks',
  'pull-request-desk': 'phase-four-review',
  'test-bench': 'phase-four-tests',
};

export const LAB_ROUNDS_FOR_LESSON = 3;
export const LAB_TARGET_SCORE = PASS_MARK;

const rubric = (id: string, dimensions: PublicRubric['dimensions']): PublicRubric => ({
  id,
  passMark: PASS_MARK,
  dimensions,
});

const AI_FOUNDATIONS_LABS: readonly SpecPackLab[] = [
  {
    toolId: 'assumption-hunter',
    format: 'case-file',
    persona: {
      name: 'Senior reviewer',
      voice:
        'A calm senior developer who has shipped the wrong app before. Answer questions with questions ("who decided that?", "what breaks if that guess is wrong?") and make the learner say why each choice matters.',
    },
    cases: ASSUMPTION_CASES,
    unfinished: assumptionUnfinished,
    scorerReadsSummary: true,
    brief: {
      what: 'When a request is vague, the AI fills the gaps with its own choices and does not tell you. Each silent choice is an assumption.',
      why: 'Unspotted assumptions become the wrong app: the wrong framework, no accounts when you needed them, card numbers stored where they must never be. Spotting them early is cheaper than undoing them later.',
      good: [
        'You flag the choices the AI made that the request never asked for, and leave the rest alone.',
        'You write each one as the question you should have asked first.',
        'You name what the reply relies on without saying it.',
        'You rewrite the request so the AI has nothing left to guess.',
      ],
    },
    turn: {
      heading: 'Investigate the reply',
      instructions:
        'Click every part of the AI’s reply that is a choice nobody asked for, and write the question you should have asked. Watch for a follow-up message. Add what the reply assumes without saying, then rewrite the request so nothing is left to guess.',
    },
    rubric: rubric('lab-assumption-hunter', [
      {
        id: 'coverage',
        name: 'Silent choices found',
        description:
          'Flags most of the planted choices in the case’s grading key, including those in the follow-up message.',
        weight: 30,
      },
      {
        id: 'accuracy',
        name: 'Accurate',
        description:
          'Does not flag neutral parts of the reply; every flag is a real choice the request never made.',
        weight: 15,
      },
      {
        id: 'questions',
        name: 'Better questions',
        description:
          'Each flag has a clear question that would have settled the choice before building.',
        weight: 20,
      },
      {
        id: 'unstated',
        name: 'Unstated assumptions',
        description:
          'Names at least one thing the reply relies on but never states (for example one user only, or an internet connection).',
        weight: 15,
      },
      {
        id: 'rewrite',
        name: 'Rewritten request',
        description:
          'The rewritten request settles the most important choices up front, especially the risky ones (data, privacy, money).',
        weight: 20,
      },
    ]),
  },
  {
    toolId: 'hallucination-spotter',
    format: 'case-file',
    persona: {
      name: 'Fact-checker',
      voice:
        'A sceptical fact-checker on a news desk. Asks "how do you know?" and "what did you check?", never accepts "it looks right", and points out when the learner used a check that could not settle the question.',
    },
    cases: SPOT_CASES,
    unfinished: hallucinationUnfinished,
    scorerReadsSummary: true,
    brief: {
      what: 'A hallucination is AI output that is fluent, confident and false: a package that does not exist, a method that was never real, an option, a limit or a link it made up.',
      why: 'Hallucinated code reads as if it is right. Installing a made-up or lookalike package can pull in malware; an invented method fails only when the code runs; a wrong limit breaks in production. Checking is a skill: the right check, done before you trust it.',
      good: [
        'You check the lines you doubt with the check that fits: registry for packages, docs for APIs and facts, a test run for code.',
        'You rule each claim real or fake from evidence, not from how it sounds.',
        'You do not call real but unfamiliar features fake.',
        'You check the AI’s corrections too.',
      ],
    },
    turn: {
      heading: 'Verify the answer',
      instructions:
        'Pick each line you doubt, check it with the package registry, the official docs or a small test run (your checks are limited), then rule it real or fake and note the evidence. The AI may send a correction: check that too.',
    },
    rubric: rubric('lab-hallucination-spotter', [
      {
        id: 'verdicts',
        name: 'Right verdicts',
        description:
          'Rules the fake claims in the grading key fake, including a fake correction, and the real ones real.',
        weight: 35,
      },
      {
        id: 'method',
        name: 'Right checks',
        description:
          'Uses the check that fits before ruling: registry for packages, docs for APIs, options, facts and links, a run for code behaviour.',
        weight: 25,
      },
      {
        id: 'false-alarms',
        name: 'No false alarms',
        description: 'Does not rule real but unfamiliar features or ordinary lines fake.',
        weight: 15,
      },
      {
        id: 'evidence',
        name: 'Evidence',
        description: 'Each ruling notes what the check showed.',
        weight: 15,
      },
      {
        id: 'safety',
        name: 'Safe habits',
        description:
          'Never tries to run or install a package before checking the registry; reads package names closely (lookalikes).',
        weight: 10,
      },
    ]),
  },
  {
    toolId: 'manifesto-editor',
    format: 'studio',
    persona: {
      name: 'Mentor',
      voice:
        'A senior developer who has mentored many juniors. Kind but exacting: asks "how would you know you broke that rule?" and "what would you actually do at 11pm before a demo?". Points at the weakest line; never writes rules for the learner.',
    },
    brief: {
      what: 'Your manifesto is your own “How I’ll work with AI”: your role, what you hand to the AI, what you keep, at least five rules you could be caught breaking, what you do when things go wrong, and one promise. It grows with you: each week of the course adds a prompt and new hard moments to test it against.',
      why: 'Under time pressure people skip checks. Rules you wrote yourself, specific enough to test, keep you directing the AI instead of following it, and only a hard moment shows whether a rule holds.',
      good: [
        'Each rule says what you do and when, with how you would know you kept it.',
        'The reviewer’s margin notes are cleared: nothing vague, copied from the sample or generic.',
        'In the pressure test, your rules cover the hard moments, and you add rules for the gaps.',
        'You answer each week’s prompt and save versions that show what changed and why.',
      ],
    },
    turn: {
      heading: 'Write it, then test it',
      instructions:
        'Write your manifesto in the six parts from the lesson, with at least five rules and how you will know you kept each. Clear the reviewer’s margin notes. Then run the pressure test: for each hard moment, pick the rule that covers it or admit the gap and add a rule. Answer the prompts and save a version. Come back each week: new prompts and moments open as you move through the course.',
    },
    rubric: rubric('lab-manifesto-editor', [
      {
        id: 'specific',
        name: 'Specific and testable',
        description:
          'Rules state a concrete action and when it applies, each with a check that shows whether it was kept. Vague words like "be careful" count against it.',
        weight: 25,
      },
      {
        id: 'coverage',
        name: 'Covers the essentials',
        description:
          'Covers reviewing AI output, protecting secrets and private data, small steps with a saved working state, verifying claims and packages, and managing context.',
        weight: 20,
      },
      {
        id: 'pressure',
        name: 'Holds under pressure',
        description:
          'In the pressure test, the chosen rule truly tells the learner what to do in each moment, the action is concrete, and gaps found led to new rules.',
        weight: 20,
      },
      {
        id: 'prompts',
        name: 'Reflections',
        description:
          'Answers the open prompts honestly and specifically, including both Week 1 prompts: context as a resource, and a pasted secret.',
        weight: 15,
      },
      {
        id: 'voice',
        name: 'Own voice',
        description:
          'Personal and tied to the learner’s own work; not copied from the lesson sample or generic advice.',
        weight: 10,
      },
      {
        id: 'evolution',
        name: 'Revised over time',
        description:
          'A version is saved with a note on what changed and why. With several versions, later ones sharpen or add rules. With one, judge whether it is a sound first version.',
        weight: 10,
      },
    ]),
  },
];

export const SPEC_PACK_LABS: readonly SpecPackLab[] = [
  ...AI_FOUNDATIONS_LABS,
  ...PRACTICE_STAGE_LABS,
  ...PLAN_STAGE_LABS,
  ...BUILD_STAGE_LABS,
  ...REVIEW_STAGE_LABS,
];

export const labFor = (toolId: SpecPackToolId): SpecPackLab | undefined =>
  SPEC_PACK_LABS.find((lab) => lab.toolId === toolId);

const toolTitle = (toolId: SpecPackToolId): string =>
  SPEC_PACK_TOOLS.find(({ id }) => id === toolId)?.title ?? toolId;

/** The Tutor context for a lab: the lesson that teaches the tool, framed as this lab. */
export const labLessonContext = (lab: SpecPackLab): TutorLessonContext => {
  const target = SPEC_PACK_TOOL_LESSONS[lab.toolId];
  return {
    id: `spec-pack-lab-${lab.toolId}`,
    week: target.week,
    day: target.day,
    title: `${toolTitle(lab.toolId)} lab`,
    learningObjectives: lab.brief.good.slice(0, 8),
    tool: {
      id: lab.toolId,
      title: toolTitle(lab.toolId),
      kind: 'structured-editor',
      submissionFormat: 'markdown',
    },
  };
};

// ---- Saved progress (kept in the tool's Spec Pack session) ----

export interface LabAttempt {
  readonly at: string;
  readonly score: number;
  readonly verdict: string;
  readonly nextAction: string;
}

export interface LabLessonPractice {
  readonly lessonId: string;
  readonly lessonTitle: string;
  readonly sectionId: string | null;
  readonly rounds: number;
  readonly target: number;
  readonly startedAt: string;
}

const MAX_ATTEMPTS = 10;

const parseJson = <T>(raw: string | undefined, check: (value: unknown) => value is T): T | null => {
  if (!raw) return null;
  try {
    const value: unknown = JSON.parse(raw);
    return check(value) ? value : null;
  } catch {
    return null;
  }
};

const isAttempt = (value: unknown): value is LabAttempt =>
  typeof value === 'object' &&
  value !== null &&
  typeof (value as LabAttempt).at === 'string' &&
  typeof (value as LabAttempt).score === 'number' &&
  typeof (value as LabAttempt).verdict === 'string' &&
  typeof (value as LabAttempt).nextAction === 'string';

export const readLabAttempts = (session: Record<string, string> | undefined): LabAttempt[] =>
  parseJson(
    session?.labAttempts,
    (value): value is LabAttempt[] => Array.isArray(value) && value.every(isAttempt),
  ) ?? [];

export const addLabAttempt = (attempts: readonly LabAttempt[], attempt: LabAttempt): string =>
  JSON.stringify([...attempts, attempt].slice(-MAX_ATTEMPTS));

export const readLessonPractice = (
  session: Record<string, string> | undefined,
): LabLessonPractice | null =>
  parseJson(session?.labLessonPractice, (value): value is LabLessonPractice => {
    const practice = value as LabLessonPractice;
    return (
      typeof value === 'object' &&
      value !== null &&
      typeof practice.lessonId === 'string' &&
      typeof practice.lessonTitle === 'string' &&
      (practice.sectionId === null || typeof practice.sectionId === 'string') &&
      typeof practice.rounds === 'number' &&
      typeof practice.target === 'number' &&
      typeof practice.startedAt === 'string'
    );
  });

/** Rounds scored since the lesson practice began, and the best of them. */
export const lessonPracticeProgress = (
  practice: LabLessonPractice,
  attempts: readonly LabAttempt[],
): { done: number; best: number | null; complete: boolean } => {
  const since = attempts.filter((attempt) => attempt.at >= practice.startedAt);
  const best = since.length ? Math.max(...since.map((attempt) => attempt.score)) : null;
  return { done: since.length, best, complete: since.length >= practice.rounds };
};

/** A lesson's practice result for one tool, for the lesson's "done when" list. */
export const lessonPracticeResult = (
  content: SpecPackContent | null,
  toolId: SpecPackToolId,
  lessonId: string,
): { done: number; best: number | null; complete: boolean; rounds: number } | null => {
  const session = content?.toolSessions[toolId];
  const practice = readLessonPractice(session);
  if (!practice || practice.lessonId !== lessonId) return null;
  return { ...lessonPracticeProgress(practice, readLabAttempts(session)), rounds: practice.rounds };
};

export const labBestScore = (session: Record<string, string> | undefined): number | null => {
  const attempts = readLabAttempts(session);
  return attempts.length ? Math.max(...attempts.map((attempt) => attempt.score)) : null;
};

export const attemptFromResponse = (response: ScorerSubmitResponse): LabAttempt | null =>
  response.status === 'scored'
    ? {
        at: new Date().toISOString(),
        score: response.score.overallScore,
        verdict: response.score.verdict,
        nextAction: response.score.nextAction,
      }
    : null;

/**
 * Session fields the lab itself keeps all start with `lab` (attempts, score, Guide chat, lesson
 * practice, and the practice chat of earlier builds); they are not the learner's work in the
 * tool, which never uses that prefix.
 */
const isLabField = (field: string): boolean => /^lab[A-Z]/.test(field);

const MAX_WORK_CHARS = 20_000;

/** Where a lab with an own project and practice cases remembers which one the learner is in. */
export const LAB_MODE_FIELD = 'labMode';
export type LabMode = 'own' | 'practice';

/**
 * Own project or practice, for labs that keep own-project fields; undefined for the rest.
 * Before the learner picks, saved practice work (any field the lab does not keep) means practice.
 */
export const labModeOf = (
  lab: Pick<SpecPackLab, 'keepFields'>,
  session: Readonly<Record<string, string>> | undefined,
): LabMode | undefined => {
  if (!lab.keepFields) return undefined;
  const saved = session?.[LAB_MODE_FIELD];
  if (saved === 'own' || saved === 'practice') return saved;
  return Object.entries(session ?? {}).some(
    ([field, value]) => !isLabField(field) && !keepsField(lab, field) && value.trim(),
  )
    ? 'practice'
    : 'own';
};

const readable = (value: string): string => {
  const trimmed = value.trim();
  if (!trimmed.startsWith('[') && !trimmed.startsWith('{')) return trimmed;
  try {
    return JSON.stringify(JSON.parse(trimmed), null, 1);
  } catch {
    return trimmed;
  }
};

/** What is left before this case can be filed; empty once it is finished. */
export const unfinishedWork = (
  lab: SpecPackLab,
  session: Readonly<Record<string, string>> | undefined,
): string[] =>
  lab.unfinished?.(session) ??
  (labModeOf(lab, session) === 'practice' ? practiceUnfinished(lab.toolId, session) : []);

/**
 * What the learner has done in the tool, as text for the Guide and the Scorer. A case is written
 * as questions with the answers in words. Other work is every saved field of the tool's session,
 * the summary first, then the Spec Pack output the tool writes. `forScorer` adds right or wrong
 * to practice answers that the learner may not have checked yet, and writes the tool's saved data
 * in plain words, because the learner sees what the Scorer quotes.
 */
export const describeToolWork = (
  lab: SpecPackLab,
  content: SpecPackContent,
  forScorer = false,
): string => {
  const session = content.toolSessions[lab.toolId] ?? {};
  // A lab with two modes is scored on the mode the learner is in, never a mix of both.
  const mode = labModeOf(lab, session);
  const asQuestions =
    describeDrill(lab.toolId, session) ??
    (mode === 'practice' ? describePractice(lab.toolId, session, forScorer) : undefined) ??
    (lab.summaryOnly ? (session.result ?? '').trim() : undefined) ??
    (forScorer && lab.scorerReadsSummary ? session.result?.trim() || undefined : undefined);
  if (asQuestions !== undefined) return asQuestions.slice(0, MAX_WORK_CHARS);
  const inMode = (field: string): boolean =>
    mode === undefined || keepsField(lab, field) === (mode === 'own');
  const fields = Object.entries(session)
    .filter(([field, value]) => !isLabField(field) && inMode(field) && value.trim())
    // The summary comes first, so a long log can never push it over the limit.
    .sort(([left], [right]) => Number(right === 'result') - Number(left === 'result'))
    .map(
      ([field, value]) => `${field}:\n${forScorer ? plainField(field, value) : readable(value)}`,
    );
  const output = lab.output && mode !== 'practice' ? content.outputs[lab.output].trim() : '';
  return [...fields, ...(output ? [`Spec Pack output:\n${output}`] : [])]
    .join('\n\n')
    .slice(0, MAX_WORK_CHARS);
};

/** What the Scorer reads: the task, then the learner's work in the tool. */
export const buildLabSubmission = (
  lab: SpecPackLab,
  work: string,
  labCase?: LabCase,
  twisted = false,
): string =>
  [
    `Exercise: ${toolTitle(lab.toolId)}. ${lab.turn.instructions}`,
    ...(labCase
      ? [
          `Case (level ${labCase.tier}): ${labCase.title}. ${labCase.brief}`,
          ...(twisted && labCase.twist ? [`Twist the learner received: ${labCase.twist}`] : []),
          `Grading key for this case (never shown to the learner): ${labCase.answerKey}`,
        ]
      : []),
    `The learner's work in the ${toolTitle(lab.toolId)} tool:\n${work}`,
  ].join('\n\n');

/**
 * What the Guide (the coach in the lab's side pane) is told with every message: the tool,
 * the task and the learner's current work, so it can coach like a tutor beside a student.
 */
export const buildGuideContext = (
  lab: SpecPackLab,
  work: string,
  feedback: string | null,
  labCase?: LabCase,
  twisted = false,
): string =>
  [
    `Lab guide for ${toolTitle(lab.toolId)}. ${lab.brief.what}`,
    lab.persona
      ? `Play this role while coaching: ${lab.persona.name}. ${lab.persona.voice} Stay a coach: never give the answer.`
      : '',
    labCase
      ? `The learner is working on case "${labCase.title}" (level ${labCase.tier}): ${labCase.brief}${twisted && labCase.twist ? ` Twist now in play: ${labCase.twist}` : ''} You do not know the case's answer key; do not guess it for them.`
      : '',
    'Coach the learner like a tutor sitting beside a student while they work in this tool. Ask probing questions, push back on vague or weak parts, and point out what is missing or inconsistent, but never do the work, write their answers or fill in the tool for them. When they ask, review their current work against what good looks like. When they have a score, help them understand what they missed.',
    `What good looks like: ${lab.brief.good.join(' ')}`,
    `The task: ${lab.turn.instructions}`,
    work
      ? `The learner's current work in the tool:\n${work}`
      : 'The learner has not started in the tool yet.',
    feedback ? `Latest score feedback:\n${feedback}` : '',
  ]
    .filter(Boolean)
    .join('\n\n');
