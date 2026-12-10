import type { FlowCheck, FlowStage, FlowState, OwnFlow } from './own-flows.js';
import { sensitiveReason } from './sensitive-text.js';

/**
 * The guided Own project flow of the Build Loop Tracker (Week 6 Day 1). One stage per loop
 * step; each stage asks for that part of the lesson's build-loop log, and the learner ticks the
 * step once it is really done. Local and pure: no AI calls, and it never blocks saving.
 *
 * Saved fields: `completed` (JSON list of ticked step indexes, read by Handoff Notes too),
 * `note` (the Repeat stage: next slice and iteration note), `step-1` … `step-7` and `result`.
 */

export const LOOP_STEPS: readonly FlowStage[] = [
  {
    id: 'slice',
    label: 'Pick a slice',
    question: 'Which one small change are you making, and how will you know it works?',
    help: 'One visible outcome, what is in and out of scope, and the check that proves it.',
  },
  {
    id: 'plan',
    label: 'Plan',
    question: 'What did the AI plan, and what did you approve or change?',
    help: 'The files and steps, how you will verify, and your approve or adjust decision.',
  },
  {
    id: 'build',
    label: 'Build',
    question: 'What did the AI change for this slice?',
    help: 'Only the approved slice: no extra features, refactors or tidying.',
  },
  {
    id: 'run',
    label: 'Run it',
    question: 'What did you try, what did you expect, and what happened?',
    help: 'Use safe sample data. Try the case that should work, and one more such as an empty list.',
  },
  {
    id: 'diff',
    label: 'Review diff',
    question: 'Which files changed, and does the diff match the plan?',
    help: 'Name the files, say whether anything is outside the plan, and note any risk.',
  },
  {
    id: 'decide',
    label: 'Fix or accept',
    question: 'Do you accept the change, or what precise feedback do you send?',
    help: 'Accept, or name one issue as expected versus actual and the smallest fix.',
  },
  {
    id: 'commit',
    label: 'Commit',
    question: 'What is your checkpoint message?',
    help: 'One short line that says what now works, such as “Add empty-state message to the list”.',
  },
  {
    id: 'repeat',
    label: 'Repeat',
    question: 'What is the next small slice, and what did this loop teach you?',
    help: 'Name one next slice. If something went wrong, write a blame-free note on what you will do differently.',
  },
];

/** The saved field for a stage's answer. The Repeat stage keeps the tool's original `note`. */
export const loopField = (index: number): string =>
  index === LOOP_STEPS.length - 1 ? 'note' : `step-${index + 1}`;

type Session = Readonly<Record<string, string | undefined>>;

/** Ticked step indexes, sorted, from the saved `completed` field. */
export const completedSteps = (session: Session): number[] => {
  try {
    const parsed: unknown = JSON.parse(session.completed ?? '[]');
    return Array.isArray(parsed)
      ? [
          ...new Set(
            parsed.filter(
              (item): item is number =>
                Number.isInteger(item) && item >= 0 && item < LOOP_STEPS.length,
            ),
          ),
        ].sort((a, b) => a - b)
      : [];
  } catch {
    return [];
  }
};

/** The tool's export: the original tick list and notes, then the loop log when one is written. */
export const buildLoopResult = (session: Session): string => {
  const done = completedSteps(session);
  const ticks = LOOP_STEPS.map(
    (step, index) => `${done.includes(index) ? '[x]' : '[ ]'} ${index + 1} ${step.label}`,
  ).join('\n');
  const log = LOOP_STEPS.slice(0, -1)
    .map((step, index) => [step.label, (session[loopField(index)] ?? '').trim()] as const)
    .filter(([, text]) => text)
    .map(([label, text]) => `${label}: ${text}`);
  return `${ticks}\n\nNotes: ${session.note || '—'}${log.length ? `\n\nLoop log:\n${log.join('\n')}` : ''}`;
};

const has = (pattern: RegExp, text: string) => pattern.test(text);

const TOO_BIG =
  /\b(whole|entire|everything|full app|all (the )?features|rewrite|redesign|overhaul)\b/i;
const ACCEPTANCE = /\b(when|if|shows?|showed|appears?|should|expect\w*|check\w*|works? if)\b/i;
const OUT_OF_SCOPE = /\b(out of scope|not|no|won[’']?t|without|skip|leave|except|only)\b/i;
const FILES = /\.\w{1,5}\b|\bfiles?\b|\bfolders?\b|\bcomponents?\b|\bpages?\b/i;
const STEPS = /\bsteps?\b|^\s*(\d+[.)]|[-*])\s/im;
const DECISION_PLAN =
  /\b(approv\w*|adjust\w*|remov\w*|cut|dropp\w*|kept|keep|chang\w*|narrow\w*|asked .* to)\b/i;
const VERIFY = /\b(verify|verif\w*|test\w*|try|tried|check\w*|run)\b/i;
const EXTRA =
  /\b(also|while (it|i) was|refactor\w*|renam\w*|tid(y|ied)|clean(ed)? ?up|bonus|extra|restyl\w*)\b/i;
const EXPECTED = /\bexpect\w*/i;
const ACTUAL = /\b(actual\w*|saw|see|shows?|showed|happened|got|instead|result\w*)\b/i;
const TWO_CASES = /\b(both|two|second|another|empty|edge|also tried|and then|with and without)\b/i;
const MATCHES =
  /\b(match\w*|outside|unrelated|only|extra|as planned|in scope|out of scope|nothing else|no other)\b/i;
const DECIDED =
  /\b(accept\w*|feedback|fix\w*|reject\w*|revert\w*|shrink|checkpoint|go(ing)? back)\b/i;
const VAGUE_COMMIT = /^(wip|update[sd]?|fix(es|ed)?|changes?|stuff|misc|commit|done|test)\.?$/i;

/** The guided flow: stages, and the checks for the rail, the notes and the side list. */
export const buildLoopFlow = (session: Session): OwnFlow => {
  const done = completedSteps(session);
  const checks: FlowCheck[] = [];

  LOOP_STEPS.forEach((step, index) => {
    const text = (session[loopField(index)] ?? '').trim();
    const written = text !== '';
    const add = (id: string, label: string, ok: boolean, hint: string, todoHint?: string) =>
      checks.push({
        id: `${step.id}-${id}`,
        stage: step.id,
        label,
        state: (written ? (ok ? 'ok' : 'warn') : 'todo') as FlowState,
        hint: written ? hint : (todoHint ?? hint),
      });

    add('written', 'Written', true, '', `Not written yet. ${step.help}`);

    if (step.id === 'slice') {
      add(
        'small',
        'One small change',
        !TOO_BIG.test(text) && (text.match(/\band\b/gi) ?? []).length < 3,
        'This reads like more than one slice. Pick one visible outcome you can test on its own.',
      );
      add(
        'acceptance',
        'An acceptance check',
        has(ACCEPTANCE, text),
        'Say how you will know it works, such as “when the list is empty, the message shows”.',
      );
      add(
        'scope',
        'Out of scope named',
        has(OUT_OF_SCOPE, text),
        'Name at least one thing this slice will not change.',
      );
    }
    if (step.id === 'plan') {
      add(
        'files',
        'Files or steps named',
        has(FILES, text) || has(STEPS, text),
        'Note the files or steps the plan names, so you can hold the diff up against them.',
      );
      add(
        'decision',
        'Your approve or adjust decision',
        has(DECISION_PLAN, text),
        'Say what you approved, and what you removed or changed before any code was written.',
      );
      add(
        'verify',
        'How you will verify',
        has(VERIFY, text),
        'Add how the plan will be checked: the cases you will try.',
      );
    }
    if (step.id === 'build') {
      add(
        'only',
        'Only the approved slice',
        !has(EXTRA, text),
        'Something extra came along. Keep only the approved slice; the rest is another slice.',
      );
    }
    if (step.id === 'run') {
      add(
        'expected',
        'Expected and actual',
        has(EXPECTED, text) && has(ACTUAL, text),
        'Write what you expected and what actually happened.',
      );
      add(
        'cases',
        'More than one case tried',
        has(TWO_CASES, text) || text.split('\n').filter((line) => line.trim()).length > 1,
        'Try a second case too, such as an empty list or the edge of the acceptance check.',
      );
    }
    if (step.id === 'diff') {
      add('files', 'Files named', has(FILES, text), 'List the files the diff changed.');
      add(
        'matches',
        'Matches the plan?',
        has(MATCHES, text),
        'Say whether the diff matches the plan, or what is outside it.',
      );
    }
    if (step.id === 'decide') {
      add(
        'decision',
        'A decision',
        has(DECIDED, text),
        'Say whether you accept it, send feedback, shrink the slice or go back to the checkpoint.',
      );
      if (written && !/\baccept/i.test(text))
        add(
          'precise',
          'Expected versus actual',
          has(EXPECTED, text) && has(ACTUAL, text),
          'Make the feedback precise: what you expected, what happened instead, and the smallest fix.',
        );
    }
    if (step.id === 'commit') {
      const first = text.split('\n')[0]!.trim();
      add(
        'message',
        'A clear checkpoint message',
        first.length >= 10 && first.length <= 72 && !VAGUE_COMMIT.test(first),
        'Write one line of 10 to 72 characters that says what now works.',
      );
    }

    const unsafe = written ? sensitiveReason(text) : null;
    add(
      'safe',
      'No keys or personal data',
      unsafe === null,
      `This ${unsafe ?? ''}. Replace it with a placeholder such as <API_KEY> or user@example.com.`,
      'Keep keys, passwords and personal data out of your notes.',
    );

    const ticked = done.includes(index);
    const earlier = done.filter((item) => item < index).length === index;
    checks.push({
      id: `${step.id}-done`,
      stage: step.id,
      label: 'Step done, in order',
      state: ticked ? (earlier ? 'ok' : 'warn') : 'todo',
      hint: ticked
        ? 'An earlier step is not ticked. The loop runs in order: run it and review the diff before you commit.'
        : 'Tick this step once you have really done it.',
    });
  });

  return { stages: LOOP_STEPS, checks };
};
