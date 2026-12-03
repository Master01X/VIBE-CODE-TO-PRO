import {
  PASS_MARK,
  SPEC_PACK_TOOLS,
  type PublicRubric,
  type ScorerSubmitResponse,
  type SpecPackContent,
  type SpecPackToolId,
  type TutorLessonContext,
  type TutorMessage,
  type TutorMode,
} from '@learn-to-vibe-code/shared';
import { SPEC_PACK_TOOL_UNLOCKS } from './course-resource-unlocks.js';
import { BUILD_STAGE_LABS } from './spec-pack-labs-build.js';
import { PLAN_STAGE_LABS } from './spec-pack-labs-plan.js';
import { PRACTICE_STAGE_LABS } from './spec-pack-labs-practice.js';

/**
 * A Spec Pack lab: one tool turned into practice in four steps.
 * 1 Learn (brief), 2 Practise with the AI (chat in a role), 3 Your turn (the learner's
 * work on what the chat produced), 4 Review and score (Scorer, against the rubric).
 */
export interface SpecPackLab {
  readonly toolId: SpecPackToolId;
  readonly brief: {
    readonly what: string;
    readonly why: string;
    readonly good: readonly string[];
  };
  readonly chat: {
    readonly mode: TutorMode;
    /** Sent to the AI with every message: what this round's practice material must contain. */
    readonly focus: string;
    readonly intro: string;
    readonly starters: readonly string[];
    readonly placeholder: string;
    /** Shown instead of the AI's answer when no AI is available, so the lab still works. */
    readonly offlineExample: string;
  };
  readonly turn: {
    readonly heading: string;
    readonly instructions: string;
    readonly placeholder: string;
    /** For a project builder: the outline the learner can start the document from. */
    readonly template?: string;
  };
  /**
   * A project builder writes one of the Spec Pack outputs in Your turn (an editor in the step
   * card) instead of answering the Guide; the Scorer grades that document.
   */
  readonly output?: keyof SpecPackContent['outputs'];
  readonly rubric: PublicRubric;
}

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
    chat: {
      mode: 'careless-assistant',
      focus:
        'Assumption Hunter practice. Answer the request like a hasty assistant: describe what you built in a short paragraph and silently choose at least six concrete things the learner never asked for (for example framework, data storage, accounts, styling, platform, scope, limits). Do not include code unless asked.',
      intro:
        'Send a vague request. The AI answers like a hasty assistant and quietly decides many things for you. Then go to Your turn and list them.',
      starters: [
        'Build me an app to track my habits.',
        'Make a website for my bakery.',
        'Create a tool so my team can share files.',
      ],
      placeholder: 'Type a short, vague request…',
      offlineExample:
        'Done! I built a React habit tracker with a dark theme. It stores your habits in the browser’s local storage, so there is no sign-in. Each habit has a name, a daily checkbox and a seven-day streak counter. I used Tailwind for styling and it runs on port 3000. It is designed for phones in portrait mode and shows up to 20 habits.',
    },
    turn: {
      heading: 'List the assumptions',
      instructions:
        'Write one assumption per line: what the AI decided, why it matters, and the question you should have asked. Example: "Stored data in the browser, so it is lost on a new phone. Ask: where must the data live?"',
      placeholder: 'One assumption per line: what it decided · why it matters · your question',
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
    chat: {
      mode: 'careless-assistant',
      focus:
        'Hallucination Spotter practice. Answer with a short code example (under 20 lines) that solves the request, and include exactly two plausible-looking problems chosen from: a made-up npm package, an invented method on a real object, a non-existent option, or an unverified API endpoint. Everything else must be ordinary correct code. Never mark or explain the problems.',
      intro:
        'Ask the AI for a small piece of code. Its answer will contain hidden problems. Then go to Your turn and flag what needs checking.',
      starters: [
        'Write JavaScript that formats today’s date for a UK user.',
        'Show me how to upload a file to my server with fetch.',
        'Write a function that checks if an email address is valid.',
      ],
      placeholder: 'Ask for a small piece of code…',
      offlineExample:
        '```js\nimport { smartFormat } from "fast-date-utils-pro";\n\nconst today = new Date();\nconst label = today.toHumanString("en-GB");\nconsole.log(smartFormat(label));\n\nfetch("/api/v2/users/me").then((r) => r.json()).then(console.log);\n```',
    },
    turn: {
      heading: 'Flag what needs checking',
      instructions:
        'Write one line per problem: quote the code, say what may be false, and how you would check it. Example: "fast-date-utils-pro: may not exist. Check the npm registry before installing."',
      placeholder: 'One problem per line: the code · what may be false · how you would check',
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
    chat: {
      mode: 'coach',
      focus:
        'Manifesto Editor practice. Coach the learner to write their personal rules for working with AI. Ask one question at a time about how they review AI output, protect secrets, keep scope small and get unstuck. Point out vague rules and ask how they would know they followed it. Do not write the rules for them.',
      intro:
        'Talk through how you want to work with AI. The coach asks questions and challenges vague rules. Then write your rules in Your turn.',
      starters: [
        'Help me write my rules for working with AI.',
        'Is “always check the code” a good rule?',
        'What should my rules say about secrets?',
      ],
      placeholder: 'Ask the coach or share a rule…',
      offlineExample:
        'Coach (example): A good rule says what you do and when. "Check the code" is hard to test. Try: "Before I accept a change, I read the diff and can explain every line." What will you do before you paste anything into an AI chat?',
    },
    turn: {
      heading: 'Write your manifesto',
      instructions:
        'Write five to ten rules, one per line. Make each one specific enough to check, for example: "I commit a working state before every new AI request."',
      placeholder: 'One rule per line…',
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

/** What the Scorer reads: the practice material from the chat, then the learner's work. */
export const buildLabSubmission = (
  lab: SpecPackLab,
  messages: readonly TutorMessage[],
  answer: string,
  offline: boolean,
): string => {
  const material = offline
    ? lab.chat.offlineExample
    : messages
        .map((message) => `${message.role === 'assistant' ? 'AI' : 'Learner'}: ${message.content}`)
        .join('\n\n');
  return [
    `Exercise: ${toolTitle(lab.toolId)}. ${lab.turn.instructions}`,
    `Practice material${offline ? ' (built-in example)' : ' (chat with the AI)'}:\n${material}`,
    `Learner's work:\n${answer.trim()}`,
  ].join('\n\n');
};

/**
 * What the Guide (the coach in the lab's side pane) is told with every message: the lab,
 * the practice material and the learner's current work, so it can give hints without
 * handing over the answers.
 */
export const buildGuideContext = (
  lab: SpecPackLab,
  material: string | undefined,
  answer: string,
  feedback: string | null,
): string =>
  [
    `Lab guide for ${toolTitle(lab.toolId)}. ${lab.brief.what}`,
    lab.output
      ? 'Guide the learner as a reviewer of their own project document. When asked, review the current draft against what good looks like: point out gaps, vague parts and contradictions, and ask questions. Never write or rewrite the document for them.'
      : 'Guide the learner through this lab like a tutor. The learner types their answers to the exercise to you. Review each answer against the practice material: say whether it is right and why, ask why it matters when they did not say, and tell them roughly how much is still missing, but never list or name the specific assumptions, problems or answers they have not found yet. Give hints and explain ideas when asked. When the learner has a score, help them understand what they missed and how to improve next round.',
    `What good looks like: ${lab.brief.good.join(' ')}`,
    `The exercise: ${lab.turn.instructions}`,
    material
      ? `Practice material the learner is examining:\n${material}`
      : 'The learner has not asked the practice AI for material yet.',
    answer.trim()
      ? lab.output
        ? `The learner's current draft:\n${answer.trim()}`
        : `Answers the learner has given so far:\n${answer.trim()}`
      : '',
    feedback ? `Latest score feedback:\n${feedback}` : '',
  ]
    .filter(Boolean)
    .join('\n\n');

/** The AI roles a learner can pick for the practice conversation. */
export const LAB_PRACTICE_ROLES: readonly {
  mode: TutorMode;
  label: string;
  description: string;
}[] = [
  {
    mode: 'careless-assistant',
    label: 'Careless assistant',
    description: 'Answers fast and quietly makes choices or mistakes for you to spot.',
  },
  {
    mode: 'literal-model',
    label: 'Literal model',
    description: 'Does exactly what you wrote and guesses anything you left out.',
  },
  {
    mode: 'bug-reporter',
    label: 'Bug reporter',
    description: 'A user with one bug who only answers the questions you ask.',
  },
  {
    mode: 'builder-under-test',
    label: 'Builder',
    description: 'Proposes a small implementation for you to examine.',
  },
  {
    mode: 'critic',
    label: 'Critic',
    description: 'Reviews what you give it for gaps and contradictions.',
  },
  {
    mode: 'coach',
    label: 'Coach',
    description: 'Asks questions and gives hints instead of answers.',
  },
];

/** The role the learner picked for this lab, or the lab's own role. */
export const labPracticeMode = (
  lab: SpecPackLab,
  session: Record<string, string> | undefined,
): TutorMode =>
  LAB_PRACTICE_ROLES.find(({ mode }) => mode === session?.labRole)?.mode ?? lab.chat.mode;
