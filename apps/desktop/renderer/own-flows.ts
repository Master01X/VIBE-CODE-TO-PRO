import { PROMPT_PARTS, type PromptPart } from './anatomy-cases.js';
import { MISSING_GUESS, checkOwnPrompt } from './anatomy-own-checks.js';
import { GAUNTLET_LEVELS, type GauntletLevel } from './gauntlet-cases.js';
import { GAUNTLET_SIGNALS, checkGauntlet } from './gauntlet-own-checks.js';
import { TEMPLATE_TYPES } from './library-cases.js';
import { checkLibrary, checkLibraryPrompt } from './library-own-checks.js';
import { RULE_SECTIONS, type RuleSection } from './rules-cases.js';
import { MAX_RULES, checkRulesFile } from './rules-own-checks.js';

/**
 * The guided Own project flows of the four Prompting tools, in the Idea to Spec style: a rail of
 * stages, one question at a time, notes on what is still missing, and a checks list. Everything
 * here is local and pure: it reads the saved fields and never changes what the tools save.
 */

/** ok: met; warn: written but needs work; todo: not done yet. */
export type FlowState = 'ok' | 'warn' | 'todo';

export interface FlowStage {
  readonly id: string;
  readonly label: string;
  /** The question at the top of the stage. */
  readonly question: string;
  /** One line under the question: what a good answer holds. */
  readonly help: string;
}

export interface FlowCheck {
  readonly id: string;
  readonly stage: string;
  /** Short, for the checks list. */
  readonly label: string;
  readonly state: FlowState;
  /** The note shown on the stage while the check is not met. */
  readonly hint: string;
}

export interface OwnFlow {
  readonly stages: readonly FlowStage[];
  readonly checks: readonly FlowCheck[];
}

/** A stage is ok when every check is met, warn when any needs work, otherwise todo. */
export const stageState = (checks: readonly FlowCheck[], stage: string): FlowState => {
  const mine = checks.filter((item) => item.stage === stage);
  if (mine.length && mine.every((item) => item.state === 'ok')) return 'ok';
  return mine.some((item) => item.state === 'warn') ? 'warn' : 'todo';
};

/** How many stages are ok, for the "n of N stages ready" tag. */
export const stagesReady = (flow: OwnFlow): number =>
  flow.stages.filter((stage) => stageState(flow.checks, stage.id) === 'ok').length;

type Session = Readonly<Record<string, string | undefined>>;

// ---------------------------------------------------------------- Prompt Anatomy (W5D3)

const ANATOMY_QUESTIONS: Readonly<Record<PromptPart, Omit<FlowStage, 'id' | 'label'>>> = {
  role: {
    question: 'Who should the AI act as, and what outcome do you want?',
    help: 'One line: the role, and the result you want from this change.',
  },
  context: {
    question: 'What does the AI need to know about your project?',
    help: 'Your stack, the files involved, and where the data lives.',
  },
  task: {
    question: 'What one change do you want?',
    help: 'A single, small change you could check in one sitting.',
  },
  constraints: {
    question: 'What must it use, avoid or leave alone?',
    help: 'Files not to touch, libraries not to add, patterns to keep.',
  },
  examples: {
    question: 'What real snippet, path or name shows your style?',
    help: 'Something from your own project, never a secret or real personal data.',
  },
  acceptance: {
    question: 'How will you know it is done?',
    help: 'Checks you could see or test, one per line.',
  },
  format: {
    question: 'How should the answer come back?',
    help: 'For example: a short plan first, then the changes by file.',
  },
};

export const ANATOMY_STAGES: readonly FlowStage[] = PROMPT_PARTS.map((part) => ({
  id: part.id,
  label: part.label,
  ...ANATOMY_QUESTIONS[part.id],
}));

export const anatomyFlow = (session: Session): OwnFlow => {
  const result = checkOwnPrompt(session);
  const checks = result.parts.flatMap((part): FlowCheck[] => {
    const label = PROMPT_PARTS.find((item) => item.id === part.part)!.label;
    const written: FlowCheck = {
      id: `${part.part}-written`,
      stage: part.part,
      label: `${label} written`,
      state: part.status === 'empty' ? 'todo' : 'ok',
      hint: MISSING_GUESS[part.part],
    };
    const clear: FlowCheck = {
      id: `${part.part}-clear`,
      stage: part.part,
      label: `${label} is specific and safe`,
      state: part.status === 'good' ? 'ok' : part.status === 'empty' ? 'todo' : 'warn',
      hint: part.reasons[0] ?? `Write the ${label.toLowerCase()} first.`,
    };
    return [written, clear];
  });
  return { stages: ANATOMY_STAGES, checks };
};

// ---------------------------------------------------------------- Prompt Gauntlet (W5D6)

const GAUNTLET_QUESTIONS: Readonly<Record<GauntletLevel, Omit<FlowStage, 'id' | 'label'>>> = {
  1: {
    question: 'Write the lazy version: a rough idea only.',
    help: 'Pick one feature of your project. A few words, the way you might first type it.',
  },
  2: {
    question: 'Name the goal: what to build, in which app, and where.',
    help: 'Still no files or rules. This level names the feature every later level must keep.',
  },
  3: {
    question: 'Add your project: the stack, the files, and your limits.',
    help: 'Which files to change, which to leave alone, no new libraries.',
  },
  4: {
    question: 'Add the rules and the acceptance checks.',
    help: 'What the feature means exactly, and what you would see when it works.',
  },
  5: {
    question: 'Ask for a reply format, the assumptions, and say you will review it.',
    help: 'A short plan and changes by file, the edge cases it assumed, and your review boundary.',
  },
};

export const GAUNTLET_STAGES: readonly FlowStage[] = GAUNTLET_LEVELS.map((level) => ({
  id: `level-${level.id}`,
  label: level.label,
  ...GAUNTLET_QUESTIONS[level.id],
}));

export const gauntletFlow = (session: Session): OwnFlow => {
  const result = checkGauntlet(session);
  const checks = result.levels.flatMap((level): FlowCheck[] => {
    const stage = `level-${level.level}`;
    const empty = level.status === 'empty';
    const list: FlowCheck[] = [
      {
        id: `${stage}-written`,
        stage,
        label: 'Written',
        state: empty ? 'todo' : 'ok',
        hint:
          level.level === 1
            ? 'Not written yet. A few rough words are enough here.'
            : `Not written yet. Start from your L${level.level - 1} prompt and add one step.`,
      },
    ];
    for (const signal of GAUNTLET_SIGNALS)
      if (signal.from <= level.level)
        list.push({
          id: `${stage}-${signal.id}`,
          stage,
          label: signal.label,
          state: level.signals.find((item) => item.id === signal.id)!.present
            ? 'ok'
            : empty
              ? 'todo'
              : 'warn',
          hint: signal.advice,
        });
    if (level.level < 5)
      list.push({
        id: `${stage}-step`,
        stage,
        label: 'One step up, not more',
        state: empty ? 'todo' : level.ahead ? 'warn' : 'ok',
        hint:
          level.reasons.find((reason) => reason.startsWith('This already has')) ??
          'Keep each level one step up, so the difference shows.',
      });
    if (level.level >= 3)
      list.push({
        id: `${stage}-feature`,
        stage,
        label: 'Same feature as L2',
        state: empty ? 'todo' : level.offFeature ? 'warn' : 'ok',
        hint: 'This shares little with your L2 prompt. Is it the same feature?',
      });
    list.push({
      id: `${stage}-safe`,
      stage,
      label: 'No keys or personal data',
      state: empty ? 'todo' : level.unsafe ? 'warn' : 'ok',
      hint: level.reasons[0] ?? 'Use placeholders such as <API_KEY>.',
    });
    return list;
  });
  return { stages: GAUNTLET_STAGES, checks };
};

// ---------------------------------------------------------------- Rules File Editor (W5D7 §4)

const RULES_QUESTIONS: Readonly<Record<RuleSection, Omit<FlowStage, 'id' | 'label'>>> = {
  overview: {
    question: 'What does your project do, and what is the current goal?',
    help: 'One or two lines. The goal changes; update it when it does.',
  },
  stack: {
    question: 'What is it built with, and where do things live?',
    help: 'Languages, frameworks, key folders and files. Only what is true today.',
  },
  conventions: {
    question: 'Which naming, formatting and patterns should the AI follow?',
    help: 'Rules someone could check, such as "one component per file".',
  },
  constraints: {
    question: 'What must not change, and what must not be added?',
    help: 'Files and formats to keep, libraries and tools not to add.',
  },
  quality: {
    question: 'How is a change checked before it counts as done?',
    help: 'The tests to run or the steps to try by hand.',
  },
  safety: {
    question: 'What must never go into a prompt, a log or the code?',
    help: 'Secrets, real personal data, and the placeholders to use instead.',
  },
  working: {
    question: 'How should the AI work with you?',
    help: 'Plan first for bigger changes, small slices, state assumptions.',
  },
};

export const RULES_FILE_STAGE = 'file';

export const RULES_STAGES: readonly FlowStage[] = [
  ...RULE_SECTIONS.map((section) => ({
    id: section.id,
    label: section.label,
    ...RULES_QUESTIONS[section.id],
  })),
  {
    id: RULES_FILE_STAGE,
    label: 'Whole file',
    question: 'Read the whole file once more.',
    help: 'Short, current and true for your project. Edit anything here directly.',
  },
];

export const rulesFlow = (text: string): OwnFlow => {
  const result = checkRulesFile(text);
  const checks: FlowCheck[] = [];
  for (const section of result.sections) {
    checks.push({
      id: `${section.id}-present`,
      stage: section.id,
      label: `${section.label} has a rule`,
      state: section.present ? 'ok' : 'todo',
      hint: 'No rule here yet. One short, checkable line is enough to start.',
    });
    const flagged = result.flagged.filter((item) => item.sections.includes(section.id));
    checks.push({
      id: `${section.id}-clear`,
      stage: section.id,
      label: 'Every rule is clear, lasting and safe',
      state: !section.present ? 'todo' : flagged.length ? 'warn' : 'ok',
      hint: flagged[0]
        ? `Line ${flagged[0].line}: ${flagged[0].message}`
        : 'Write at least one rule here first.',
    });
  }
  const loose = result.flagged.filter((item) => item.sections.length === 0);
  const empty = !text.trim();
  checks.push(
    {
      id: 'file-concise',
      stage: RULES_FILE_STAGE,
      label: `Concise (${MAX_RULES} rules or fewer)`,
      state: empty ? 'todo' : result.tooLong ? 'warn' : 'ok',
      hint: `Your file has ${result.ruleCount} rules. Keep it short: past ${MAX_RULES} rules it goes stale.`,
    },
    {
      id: 'file-clear',
      stage: RULES_FILE_STAGE,
      label: 'No unclear rules outside a section',
      state: empty ? 'todo' : loose.length ? 'warn' : 'ok',
      hint: loose[0]
        ? `Line ${loose[0].line}: ${loose[0].message}`
        : 'Put each rule under the section it belongs to.',
    },
    {
      id: 'file-safe',
      stage: RULES_FILE_STAGE,
      label: 'No keys or personal data',
      state: empty ? 'todo' : result.unsafe ? 'warn' : 'ok',
      hint: 'Remove keys, passwords, logins, emails and phone numbers; use placeholders such as <API_KEY>.',
    },
  );
  return { stages: RULES_STAGES, checks };
};

// ---------------------------------------------------------------- Prompt Library (W5D5)

export const LIBRARY_STAGES: readonly FlowStage[] = [
  {
    id: 'job',
    label: 'Pick a job',
    question: 'Which job do you ask the AI to do again and again?',
    help: 'Pick the template closest to it. You will make it yours in the next stage.',
  },
  {
    id: 'adapt',
    label: 'Adapt it',
    question: 'Make the template yours.',
    help: 'Fill each part with your project’s real stack, files and limits; keep placeholders for what changes each time.',
  },
  {
    id: 'title',
    label: 'Name it',
    question: 'When will you reach for this prompt?',
    help: 'A title that says the job and when to use it, such as “Bug report: wrong data on a page”.',
  },
  {
    id: 'save',
    label: 'Save and review',
    question: 'Save it, then build up your library.',
    help: 'The lesson asks for at least two saved prompts, for example a bug report and a code review.',
  },
];

export interface SavedPrompt {
  readonly title: string;
  readonly body: string;
}

export const libraryFlow = (draft: SavedPrompt, saved: readonly SavedPrompt[]): OwnFlow => {
  const check = checkLibraryPrompt(draft);
  const started = draft.body.trim() !== '';
  const typeLabel = TEMPLATE_TYPES.find((item) => item.id === check.type)?.label;
  const library = checkLibrary(saved);
  const checks: FlowCheck[] = [
    {
      id: 'job-picked',
      stage: 'job',
      label: 'A job picked',
      state: started ? (check.type ? 'ok' : 'warn') : 'todo',
      hint: started
        ? 'Start the prompt with its job, such as “Bug report”, so you can find it again.'
        : 'Pick a template to start from.',
    },
    ...check.slots.map((slot): FlowCheck => ({
      id: `adapt-${slot.label.toLowerCase().replace(/\W+/g, '-')}`,
      stage: 'adapt',
      label: slot.label,
      state: slot.present ? 'ok' : started ? 'warn' : 'todo',
      hint: `Keep a “${slot.label}:” part${typeLabel ? ` for a ${typeLabel.toLowerCase()}` : ''}.`,
    })),
    {
      id: 'adapt-findings',
      stage: 'adapt',
      label: 'Adapted, specific and safe',
      state: !started
        ? 'todo'
        : check.findings.some((item) => item.kind !== 'title')
          ? 'warn'
          : 'ok',
      hint:
        check.findings.find((item) => item.kind !== 'title')?.message ??
        'Fill the template with your own project first.',
    },
    {
      id: 'title-clear',
      stage: 'title',
      label: 'A clear title',
      state: !draft.title.trim()
        ? 'todo'
        : check.findings.some((item) => item.kind === 'title')
          ? 'warn'
          : 'ok',
      hint:
        check.findings.find((item) => item.kind === 'title')?.message ?? LIBRARY_STAGES[2]!.help,
    },
    {
      id: 'save-enough',
      stage: 'save',
      label: 'At least two prompts saved',
      state: library.enough ? 'ok' : library.count ? 'warn' : 'todo',
      hint: `You have ${library.count} saved. Save at least two.`,
    },
    {
      id: 'save-clean',
      stage: 'save',
      label: 'Saved prompts need no more work',
      state: !library.count ? 'todo' : library.needsWork.length ? 'warn' : 'ok',
      hint: library.needsWork.length
        ? `Needs work: ${library.needsWork.join(', ')}.`
        : 'Save a prompt first.',
    },
  ];
  return { stages: LIBRARY_STAGES, checks };
};
