import type { LabCase } from './lab-engine.js';
import { LOCKDOWN_CASES } from './account-lockdown-cases.js';
import { GATEKEEPER_CASES } from './agent-gatekeeper-cases.js';
import { ORGANIZER_CASES, settingsOf } from './app-organizer-cases.js';
import { CHECK_CASES } from './check-runner-cases.js';
import { ASSUMPTION_CASES } from './assumption-cases.js';
import { DATA_CASES } from './data-cases.js';
import { taskProgress } from './DataApiLab.js';
import { DEBUG_CASES } from './debug-cases.js';
import { GIT_CASES } from './git-cases.js';
import { SPOT_CASES } from './hallucination-cases.js';
import { HTTP_CASES, missionStatus } from './http-cases.js';
import type { LogEntry } from './http-sim.js';
import { PROJECT_CASES } from './project-cases.js';
import { TERMINAL_CASES } from './terminal-cases.js';
import { FLAW_CASES, markedLines } from './flaw-spotter-cases.js';
import type { CodeReaderCase } from './code-reader-cases.js';
import { CASE_FIELDS, currentCase, readChoices } from './lab-engine.js';
import { PRIVACY_CASES, questionsOf } from './privacy-desk-cases.js';
import { PULL_REQUEST_CASES } from './pull-request-cases.js';
import { BENCH_CASES, SUITE_SIZE, suiteOf } from './test-bench-cases.js';

/*
 * What is still to do before a case can be filed. A verdict is final and scores the whole case,
 * so work the learner has not reached yet must never go to the Scorer: it would count as wrong.
 */

type Session = Readonly<Record<string, string>> | undefined;

const count = (left: number, word: string, plural = `${word}s`): string[] =>
  left > 0 ? [`${left} ${left === 1 ? word : plural}`] : [];

const missing = (items: readonly { readonly id: string }[], saved: string | undefined): number => {
  const choices = readChoices(saved);
  return items.filter(({ id }) => choices[id] === undefined).length;
};

const parse = (raw: string | undefined): unknown => {
  try {
    return JSON.parse(raw || 'null');
  } catch {
    return null;
  }
};

const planEmpty = (raw: string | undefined): boolean => {
  const plan = parse(raw);
  return !Array.isArray(plan) || plan.length === 0;
};

/** Code Reader and Bug Hunt: every round of every snippet in the set. */
export const drillUnfinished =
  (cases: readonly CodeReaderCase[]) =>
  (session: Session): string[] => {
    const saved = parse(session?.answers);
    const answered = new Set(
      Array.isArray(saved) ? saved.map((answer: { id?: unknown } | null) => answer?.id) : [],
    );
    const rounds = currentCase(cases, session)!.snippets.flatMap((snippet) => snippet.rounds);
    return count(rounds.filter(({ id }) => !answered.has(id)).length, 'round');
  };

export const gatekeeperUnfinished = (session: Session): string[] => {
  const item = currentCase(GATEKEEPER_CASES, session)!;
  return [
    ...count(missing(item.setup, session?.setup), 'session check'),
    ...count(missing(item.proposals, session?.answers), 'agent command'),
    ...(planEmpty(session?.plan) ? ['the recovery plan'] : []),
  ];
};

export const lockdownUnfinished = (session: Session): string[] => {
  const item = currentCase(LOCKDOWN_CASES, session)!;
  const ratings = (parse(session?.ratings) ?? {}) as Record<
    string,
    { urgency?: string; fix?: number; note?: string } | undefined
  >;
  const left = item.items.filter(({ id }) => {
    const rating = ratings[id];
    return !rating?.urgency || rating.fix === undefined || !rating.note?.trim();
  });
  return [
    ...count(left.length, 'account').map((text) => `${text} (urgency, fix and what could happen)`),
    ...(planEmpty(session?.plan) ? ['the alert plan'] : []),
  ];
};

export const checkRunnerUnfinished = (session: Session): string[] => {
  const item = currentCase(CHECK_CASES, session)!;
  return [
    ...count(missing(item.findings, session?.fixes), 'finding'),
    ...count(missing(item.changes, session?.calls), 'agent change'),
    ...(session?.request?.trim() ? [] : ['your request to the agent']),
  ];
};

export const pullRequestUnfinished = (session: Session): string[] => {
  const item = currentCase(PULL_REQUEST_CASES, session)!;
  const kinds = readChoices(session?.kinds);
  const lines = readChoices(session?.lines);
  const comments = readChoices(session?.comments);
  const issues = item.files.filter(({ issue }) => issue);
  const files = item.files.filter(
    ({ id, issue }) =>
      kinds[id] === undefined || (issue && (lines[id] === undefined || comments[id] === undefined)),
  );
  return [
    ...count(
      missing(item.expect, session?.expect),
      'question before the diff',
      'questions before the diff',
    ),
    ...count(files.length, 'file to review', 'files to review'),
    ...count(missing(issues, session?.fixes), 'fix to check', 'fixes to check'),
    ...(readChoices(session?.decision).decision === undefined ? ['your decision'] : []),
    ...(session?.message?.trim() ? [] : ['your message']),
  ];
};

export const testBenchUnfinished = (session: Session): string[] => {
  const item = currentCase(BENCH_CASES, session)!;
  const steps = readChoices(session?.steps);
  const picked = readChoices(session?.suite);
  const { own } = suiteOf(item, picked);
  return [
    ...(steps.picked === undefined
      ? [`your ${SUITE_SIZE} tests`]
      : count(missing(own, session?.expected), 'expected result')),
    ...(steps.ran === undefined ? ['the first run'] : []),
    ...(steps.read === undefined ? ['reading the failure'] : []),
    ...(steps.fix === undefined ? ['the fix'] : []),
    ...count(missing(item.breaks, session?.breaks), 'break to predict', 'breaks to predict'),
    ...count(missing(item.agentTests, session?.agentTests), 'agent test'),
    ...(session?.ownTest?.trim() ? [] : ['your own test']),
  ];
};

export const flawSpotterUnfinished = (session: Session): string[] => {
  const item = currentCase(FLAW_CASES, session)!;
  const rulings = readChoices(session?.rulings);
  const attacks = readChoices(session?.attacks);
  const fixes = readChoices(session?.fixes);
  const lines = markedLines(item).filter(
    ({ id, flaw }) =>
      rulings[id] === undefined || (flaw && (attacks[id] === undefined || fixes[id] === undefined)),
  );
  return [
    ...count(lines.length, 'marked line'),
    ...count(
      missing(item.promises, session?.promises),
      'promise of the agent',
      'promises of the agent',
    ),
    ...(session?.request?.trim() ? [] : ['your request to the agent']),
  ];
};

export const privacyDeskUnfinished = (session: Session): string[] => {
  const item = currentCase(PRIVACY_CASES, session)!;
  // A sentence of the policy and its proof are one thing to do.
  const claims = new Set(
    questionsOf(item)
      .filter(
        ({ field, id }) =>
          (field === 'claims' || field === 'proofs') &&
          readChoices(session?.[field])[id] === undefined,
      )
      .map(({ id }) => id),
  );
  return [
    ...count(missing(item.rows, session?.rows), 'row of the data map', 'rows of the data map'),
    ...count(claims.size, 'policy sentence'),
    ...count(missing(item.licences, session?.licences), 'licence'),
    ...count(missing(item.steps, session?.steps), 'inbox decision'),
    ...(session?.reply?.trim() ? [] : ['your written answer']),
  ];
};

export const appOrganizerUnfinished = (session: Session): string[] => {
  const item = currentCase(ORGANIZER_CASES, session)!;
  return [
    ...(missing([item.nav], session?.nav) ? ['the main navigation'] : []),
    ...count(missing(item.features, session?.homes), 'feature'),
    ...count(missing(settingsOf(item), session?.groups), 'setting to group', 'settings to group'),
    ...count(missing(item.labels, session?.labels), 'label or order', 'labels or orders'),
    ...count(
      missing(item.steps, session?.steps),
      'decision on the late request',
      'decisions on the late request',
    ),
    ...(session?.reply?.trim() ? [] : ['your written answer']),
  ];
};

const object = (raw: string | undefined): Readonly<Record<string, unknown>> => {
  const value = parse(raw);
  return value && typeof value === 'object' && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : {};
};

const list = (raw: string | undefined): readonly unknown[] => {
  const value = parse(raw);
  return Array.isArray(value) ? value : [];
};

const twisted = (item: LabCase, session: Session): boolean =>
  session?.[CASE_FIELDS.twist] === item.id;

export const assumptionUnfinished = (session: Session): string[] => {
  const flags = list(session?.flags) as readonly ({ question?: string } | null)[];
  return [
    // The AI answers after the second flag; before that the learner has not met the whole case.
    ...count(
      twisted(currentCase(ASSUMPTION_CASES, session)!, session) ? 0 : 2 - flags.length,
      'more part of the reply to flag',
      'parts of the reply to flag',
    ),
    ...count(
      flags.filter((flag) => !flag?.question?.trim()).length,
      'question to write',
      'questions to write',
    ),
    ...(session?.rewrite?.trim() ? [] : ['your rewritten request']),
  ];
};

export const hallucinationUnfinished = (session: Session): string[] => {
  const rulings = object(session?.rulings);
  if (!twisted(currentCase(SPOT_CASES, session)!, session))
    return count(
      Math.max(1, 2 - Object.keys(rulings).length),
      'more line to rule on',
      'lines to rule on',
    );
  return rulings.c ? [] : ['a ruling on the AI’s correction'];
};

/** Terminal and Git: every mission in play, whose ids the tool saves as they are done. */
const missionsUnfinished =
  <T extends LabCase & Record<'missions' | 'twistMissions', readonly { readonly id: string }[]>>(
    cases: readonly T[],
  ) =>
  (session: Session): string[] => {
    const item = currentCase(cases, session)!;
    const done = new Set(list(session?.done));
    const missions = [...item.missions, ...(twisted(item, session) ? item.twistMissions : [])];
    return count(missions.filter(({ id }) => !done.has(id)).length, 'mission');
  };
export const terminalUnfinished = missionsUnfinished(TERMINAL_CASES);
export const gitUnfinished = missionsUnfinished(GIT_CASES);

export const httpUnfinished = (session: Session): string[] => {
  const item = currentCase(HTTP_CASES, session)!;
  const log = list(session?.log) as readonly LogEntry[];
  const earned = list(session?.missionsDone);
  return count(
    missionStatus(item, log, twisted(item, session), earned).filter(({ done }) => !done).length,
    'mission',
  );
};

export const projectUnfinished = (session: Session): string[] => {
  const item = currentCase(PROJECT_CASES, session)!;
  const answers = object(session?.answers);
  const tickets = [...item.tickets, ...(twisted(item, session) ? [item.key.twist] : [])];
  return count(tickets.filter(({ id }) => !answers[id]).length, 'ticket');
};

export const debugUnfinished = (session: Session): string[] => {
  const item = currentCase(DEBUG_CASES, session)!;
  return [
    ...(session?.pinned ? [] : ['a failing run to pin']),
    ...(list(session?.probes).length ? [] : ['a look inside the code']),
    ...(item.causes.includes(session?.cause ?? '') && session?.theory?.trim()
      ? []
      : ['your hypothesis']),
    ...(list(session?.tries).length ? [] : ['a patch to try']),
    ...(session?.kept ? [] : ['the patch you keep']),
  ];
};

/** The API changes once every first task is right, so those must be right, not only tried. */
export const dataApiUnfinished = (session: Session): string[] => {
  const item = currentCase(DATA_CASES, session)!;
  const progress = taskProgress(
    item,
    object(session?.dataAnswers) as Record<string, string>,
    object(session?.dataAttempts) as Record<string, number>,
    twisted(item, session),
    object(session?.dataChecked ?? session?.dataAnswers) as Record<string, string>,
  );
  return count(
    progress.filter(({ task, passed, attempts }) => (task.twist ? !attempts : !passed)).length,
    'task',
  );
};
