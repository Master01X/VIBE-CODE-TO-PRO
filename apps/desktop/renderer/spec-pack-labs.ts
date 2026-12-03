import {
  PASS_MARK,
  SPEC_PACK_TOOLS,
  type PublicRubric,
  type ScorerSubmitResponse,
  type SpecPackContent,
  type SpecPackToolId,
  type TutorLessonContext,
} from '@learn-to-vibe-code/shared';
import { SPEC_PACK_TOOL_UNLOCKS } from './course-resource-unlocks.js';
import { BUILD_STAGE_LABS } from './spec-pack-labs-build.js';
import { PLAN_STAGE_LABS } from './spec-pack-labs-plan.js';
import { PRACTICE_STAGE_LABS } from './spec-pack-labs-practice.js';
import type { PromptingToolTabId } from './ui-memory.js';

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
}

/** The prompting tools share one tabbed component: a prompting lab opens on its own tab. */
export const LAB_PROMPTING_TABS: Partial<Record<SpecPackToolId, PromptingToolTabId>> = {
  'prompt-anatomy': 'phase-four-anatomy',
  'prompt-gauntlet': 'phase-four-gauntlet',
  'rules-file-editor': 'phase-four-rules',
  'prompt-library': 'phase-four-library',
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
    brief: {
      what: 'When a request is vague, the AI fills the gaps with its own choices and does not tell you. Each silent choice is an assumption.',
      why: 'Unspotted assumptions become the wrong app: the wrong framework, no accounts when you needed them, data stored where it cannot stay. Spotting them early is cheaper than undoing them later.',
      good: [
        'You find most of the choices the answer made that you never asked for.',
        'You say why each one matters for your project.',
        'You turn each important one into a question you should have asked first.',
      ],
    },
    turn: {
      heading: 'List the assumptions',
      instructions:
        'Write one assumption per line: what the AI decided, why it matters, and the question you should have asked. Example: "Stored data in the browser, so it is lost on a new phone. Ask: where must the data live?"',
    },
    rubric: rubric('lab-assumption-hunter', [
      {
        id: 'coverage',
        name: 'Assumptions found',
        description:
          'Finds the concrete choices in the AI answer that the request never asked for; most of them, not just one or two.',
        weight: 40,
      },
      {
        id: 'accuracy',
        name: 'Accurate',
        description:
          'Each listed item really is a choice made in the AI answer, not something invented.',
        weight: 20,
      },
      {
        id: 'impact',
        name: 'Why it matters',
        description: 'Explains the risk or consequence of each assumption for the project.',
        weight: 20,
      },
      {
        id: 'questions',
        name: 'Better questions',
        description: 'Turns the important assumptions into clear questions to ask before building.',
        weight: 20,
      },
    ]),
  },
  {
    toolId: 'hallucination-spotter',
    brief: {
      what: 'A hallucination is AI output that is fluent, confident and false: a package that does not exist, a method that was never real, an API it never checked.',
      why: 'Hallucinated code often looks right and even passes a quick read. Installing a made-up package can pull in malware; an invented method fails only when the code runs.',
      good: [
        'You flag every line that needs checking, not just the obvious one.',
        'You say exactly how you would verify each line (official docs, the package registry, running it).',
        'You avoid false alarms on code that is ordinary and correct.',
      ],
    },
    turn: {
      heading: 'Flag what needs checking',
      instructions:
        'Write one line per problem: quote the code, say what may be false, and how you would check it. Example: "fast-date-utils-pro: may not exist. Check the npm registry before installing."',
    },
    rubric: rubric('lab-hallucination-spotter', [
      {
        id: 'found',
        name: 'Problems found',
        description:
          'Identifies the made-up packages, invented methods, fake options or unverified endpoints in the AI code.',
        weight: 40,
      },
      {
        id: 'false-alarms',
        name: 'No false alarms',
        description: 'Does not flag ordinary, correct code as a problem.',
        weight: 20,
      },
      {
        id: 'verification',
        name: 'How to verify',
        description:
          'Names a concrete, reliable check for each flagged item (official docs, package registry, running a small test).',
        weight: 25,
      },
      {
        id: 'clarity',
        name: 'Clear',
        description: 'Quotes the exact code and explains the problem in plain words.',
        weight: 15,
      },
    ]),
  },
  {
    toolId: 'manifesto-editor',
    brief: {
      what: 'Your manifesto is a short list of rules for how you work with AI: what you always check, what you never share, when you stop and restart.',
      why: 'Under time pressure people skip checks. Written rules you can test against keep you directing the AI instead of following it.',
      good: [
        'Each rule is specific enough that you could tell if you broke it.',
        'The rules cover review, safety and secrets, scope, and getting unstuck.',
        'They are short: five to ten rules you will actually use.',
      ],
    },
    turn: {
      heading: 'Write your manifesto',
      instructions:
        'Write five to ten rules, one per line. Make each one specific enough to check, for example: "I commit a working state before every new AI request."',
    },
    rubric: rubric('lab-manifesto-editor', [
      {
        id: 'specific',
        name: 'Specific and testable',
        description:
          'Each rule states a concrete action and when it applies, so breaking it would be noticeable.',
        weight: 35,
      },
      {
        id: 'coverage',
        name: 'Covers the essentials',
        description:
          'Rules cover reviewing AI output, protecting secrets and private data, keeping changes small, and what to do when stuck.',
        weight: 30,
      },
      {
        id: 'director',
        name: 'Learner stays in charge',
        description:
          'Rules keep the learner deciding and verifying rather than accepting AI output by default.',
        weight: 20,
      },
      {
        id: 'concise',
        name: 'Short and usable',
        description: 'Five to ten clear rules without filler.',
        weight: 15,
      },
    ]),
  },
];

export const SPEC_PACK_LABS: readonly SpecPackLab[] = [
  ...AI_FOUNDATIONS_LABS,
  ...PRACTICE_STAGE_LABS,
  ...PLAN_STAGE_LABS,
  ...BUILD_STAGE_LABS,
];

export const labFor = (toolId: SpecPackToolId): SpecPackLab | undefined =>
  SPEC_PACK_LABS.find((lab) => lab.toolId === toolId);

const toolTitle = (toolId: SpecPackToolId): string =>
  SPEC_PACK_TOOLS.find(({ id }) => id === toolId)?.title ?? toolId;

/** The Tutor context for a lab: the lesson that teaches the tool, framed as this lab. */
export const labLessonContext = (lab: SpecPackLab): TutorLessonContext => {
  const target = SPEC_PACK_TOOL_UNLOCKS[lab.toolId];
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

const readable = (value: string): string => {
  const trimmed = value.trim();
  if (!trimmed.startsWith('[') && !trimmed.startsWith('{')) return trimmed;
  try {
    return JSON.stringify(JSON.parse(trimmed), null, 1);
  } catch {
    return trimmed;
  }
};

/**
 * What the learner has done in the tool, as text for the Guide and the Scorer: every saved
 * field of the tool's session, then the Spec Pack output the tool writes.
 */
export const describeToolWork = (lab: SpecPackLab, content: SpecPackContent): string => {
  const session = content.toolSessions[lab.toolId] ?? {};
  const fields = Object.entries(session)
    .filter(([field, value]) => !isLabField(field) && value.trim())
    .map(([field, value]) => `${field}:\n${readable(value)}`);
  const output = lab.output ? content.outputs[lab.output].trim() : '';
  return [...fields, ...(output ? [`Spec Pack output:\n${output}`] : [])]
    .join('\n\n')
    .slice(0, MAX_WORK_CHARS);
};

/** What the Scorer reads: the task, then the learner's work in the tool. */
export const buildLabSubmission = (lab: SpecPackLab, work: string): string =>
  [
    `Exercise: ${toolTitle(lab.toolId)}. ${lab.turn.instructions}`,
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
): string =>
  [
    `Lab guide for ${toolTitle(lab.toolId)}. ${lab.brief.what}`,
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
