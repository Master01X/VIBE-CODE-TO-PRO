import { getScheduledLessonPosition } from '@learn-to-vibe-code/shared';

/** The six parts of the manifesto, as the Week 1 Day 7 lesson lays them out. */
export type SectionId = 'role' | 'delegate' | 'keep' | 'wrong' | 'promise';

export interface Rule {
  readonly id: string;
  readonly text: string;
  /** How the learner would know they kept (or broke) the rule. */
  readonly check: string;
}

export interface ManifestoDoc {
  readonly role: string;
  readonly delegate: string;
  readonly keep: string;
  readonly rules: readonly Rule[];
  readonly wrong: string;
  readonly promise: string;
}

const str = (value: unknown) => (typeof value === 'string' ? value : '');
const isObject = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

/** A saved manifesto (the parsed `doc` field), or null when it is not one. */
export const toManifestoDoc = (value: unknown): ManifestoDoc | null => {
  if (!isObject(value)) return null;
  const rules = Array.isArray(value.rules)
    ? value.rules.filter(isObject).map((r) => ({
        id: str(r.id) || 'r0',
        text: str(r.text),
        check: str(r.check),
      }))
    : [];
  return {
    role: str(value.role),
    delegate: str(value.delegate),
    keep: str(value.keep),
    rules,
    wrong: str(value.wrong),
    promise: str(value.promise),
  };
};

export interface SectionInfo {
  readonly id: SectionId;
  readonly title: string;
  readonly hint: string;
}

export const SECTIONS: readonly SectionInfo[] = [
  { id: 'role', title: 'My role', hint: '2 or 3 sentences: who are you, next to the AI?' },
  {
    id: 'delegate',
    title: 'What I’ll hand to the AI',
    hint: 'Which kinds of tasks, and why it is good at them.',
  },
  { id: 'keep', title: 'What I’ll keep for myself', hint: 'Which decisions are yours alone?' },
  {
    id: 'wrong',
    title: 'When things go wrong',
    hint: 'What you will do with an error or bad output.',
  },
  { id: 'promise', title: 'A promise to myself', hint: 'One sentence for the rest of the course.' },
];

export const RULES_TITLE = 'My rules';
export const RULES_HINT =
  'At least five, each one specific enough that you would know if you broke it.';
export const MIN_RULES = 5;
export const WORD_GUIDE = 250;

/** The lesson's sample manifesto, sentence by sentence: a learner's copy of it is flagged. */
export const SAMPLE_SENTENCES: readonly string[] = [
  'I’m the director.',
  'The AI is a fast, literal assistant with no knowledge of my project.',
  'I decide what gets built and why, and I’m responsible for everything I ship.',
  'Boilerplate, standard features, explanations, tests, and brainstorming options.',
  'These are patterns the AI does well, and I’ll still review them.',
  'What the product is for, who it’s for, what’s in version 1, how the parts fit together, and anything involving money, passwords or personal data.',
  'I won’t accept code I can’t explain.',
  'I’ll give the AI context: rules, constraints and examples, before asking for work.',
  'One small change at a time, and the project must work after each.',
  'I’ll verify every unfamiliar function or package in official docs.',
  'I’ll never paste secrets or private data into a chat.',
  'If a result looks too perfect, I’ll test it harder.',
  'Errors are information, not failure.',
  'I’ll read the message, find the line, and ask the AI targeted questions rather than “fix it.”',
  'By Week 12, I’ll be able to explain every line of what I ship.',
];

/**
 * A unit of the course: one of the original twelve topic weeks. Its prompt and pressure
 * situations open once the learner reaches the unit's first lesson.
 */
export interface CourseUnit {
  readonly unit: number;
  readonly topic: string;
  /** The week of the 22-week course where the unit starts. */
  readonly week: number;
}

const TOPICS = [
  'How AI coding tools work',
  'Web and terminal',
  'Git, debugging and data',
  'Specs',
  'Interviewing the AI',
  'The build loop',
  'Front-end components',
  'Databases',
  'Safe AI context',
  'Untangling projects',
  'Environments',
  'Agents with guardrails',
] as const;

export const COURSE_UNITS: readonly CourseUnit[] = TOPICS.map((topic, index) => ({
  unit: index + 1,
  topic,
  week:
    getScheduledLessonPosition(`week-${String(index + 1).padStart(2, '0')}-day-1`)?.week ??
    index + 1,
}));

export interface WeekPrompt {
  readonly id: string;
  readonly unit: number;
  readonly text: string;
}

/** Each unit adds a reflection, always with “what did you change your mind about?” behind it. */
export const WEEK_PROMPTS: readonly WeekPrompt[] = [
  { id: 'context', unit: 1, text: 'Where does “context is a resource” show up in how you work?' },
  { id: 'secret', unit: 1, text: 'What would you do if you noticed a secret had been pasted?' },
  {
    id: 'terminal',
    unit: 2,
    text: 'Which command or request will you never run without understanding it first?',
  },
  {
    id: 'git',
    unit: 3,
    text: 'Git is your undo button. When do you commit, and when do you roll back instead of asking the AI to fix its own fix?',
  },
  { id: 'spec', unit: 4, text: 'What will you decide yourself before the AI builds anything?' },
  {
    id: 'interview',
    unit: 5,
    text: 'What will you ask the AI before you accept its plan?',
  },
  { id: 'loop', unit: 6, text: 'How small is a “small step” for you now? Give a real example.' },
  { id: 'ui', unit: 7, text: 'What do you check in UI code the AI writes before you keep it?' },
  {
    id: 'data',
    unit: 8,
    text: 'Which changes to data will you never let the AI make without reviewing them?',
  },
  { id: 'redact', unit: 9, text: 'What is your routine before you share code or logs with an AI?' },
  {
    id: 'tangle',
    unit: 10,
    text: 'What tells you a project is starting to tangle, and what will you do then?',
  },
  { id: 'prod', unit: 11, text: 'What do you check before anything touches production?' },
  {
    id: 'reread',
    unit: 12,
    text: 'Reread your first version. What changed, and what stayed true?',
  },
];

export const CHANGED_MIND = 'And: what did you change your mind about since your last version?';

export interface PressureCase {
  readonly id: string;
  readonly unit: number;
  readonly situation: string;
}

/** Real moments where a rule either holds or turns out to be missing. */
export const PRESSURE_CASES: readonly PressureCase[] = [
  {
    id: 'demo-night',
    unit: 1,
    situation:
      'It’s 11pm and the demo is tomorrow. The AI offers a 400-line change that “fixes everything”. You understand about half of it.',
  },
  {
    id: 'unknown-package',
    unit: 1,
    situation:
      'The AI says: “Install react-date-magic, it does exactly this.” You have never heard of it.',
  },
  {
    id: 'foggy-chat',
    unit: 1,
    situation:
      'You have been in one chat for three hours. The AI starts undoing a fix it made an hour ago.',
  },
  {
    id: 'pasted-env',
    unit: 1,
    situation: 'To debug a login error, you pasted your whole .env file into the chat.',
  },
  {
    id: 'tests-pass',
    unit: 1,
    situation: 'The AI replies: “Done! All tests pass.” You never saw anything run.',
  },
  {
    id: 'pipe-to-shell',
    unit: 2,
    situation:
      'A setup guide the AI found tells you to run a one-line install that downloads a script and runs it with admin rights.',
  },
  {
    id: 'no-commit',
    unit: 3,
    situation:
      'You are about to ask for a big refactor. Your last commit was yesterday, and today’s work is not saved anywhere.',
  },
  {
    id: 'build-first',
    unit: 4,
    situation: 'The AI starts writing code before you have decided what version 1 includes.',
  },
  {
    id: 'plan-accepted',
    unit: 5,
    situation:
      'The AI proposes a plan with a database, a login and a payment step. You only asked for a to-do list.',
  },
  {
    id: 'side-edits',
    unit: 6,
    situation: 'The AI’s fix for one bug also changed three files that had nothing to do with it.',
  },
  {
    id: 'ui-states',
    unit: 7,
    situation:
      'The new screen looks perfect in the demo data. Nobody has seen it with no data, an error, or a very long name.',
  },
  {
    id: 'drop-column',
    unit: 8,
    situation: 'The AI wrote a migration that drops a column holding real user data.',
  },
  {
    id: 'prod-url',
    unit: 9,
    situation:
      'A teammate asks you to paste the production database URL into the chat “so the AI can see the schema”.',
  },
  {
    id: 'tangle',
    unit: 10,
    situation:
      'Every new feature now breaks an old one, and the AI keeps adding special cases to make the tests pass.',
  },
  {
    id: 'skip-test',
    unit: 11,
    situation:
      'A test is failing and the deploy is waiting. The AI suggests switching the test off “for now”.',
  },
  {
    id: 'agent-push',
    unit: 12,
    situation:
      'An agent asks for permission to run any command and push to main without asking you each time.',
  },
];
