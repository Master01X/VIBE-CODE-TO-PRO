import type { ClientInterviewCase, SummaryLine, TutorInterviewCase } from './interview-cases.js';
import { readCaseLog } from './lab-engine.js';

export interface InterviewPracticeProgress {
  readonly closed: boolean;
  readonly score: number | null;
  readonly attempts: number;
  readonly hintsUsed: number;
  readonly questionsRight: boolean;
  readonly summaryRight: boolean;
  readonly twistRight: boolean;
  readonly followUpsRight: boolean;
  readonly requirementsRight: boolean;
  readonly summary: string;
}

const readObject = (raw: string | undefined): Record<string, unknown> => {
  if (!raw) return {};
  try {
    const value: unknown = JSON.parse(raw);
    return value && typeof value === 'object' && !Array.isArray(value)
      ? (value as Record<string, unknown>)
      : {};
  } catch {
    return {};
  }
};

const readArray = (raw: string | undefined): string[] => {
  if (!raw) return [];
  try {
    const value: unknown = JSON.parse(raw);
    return Array.isArray(value)
      ? value.filter((item): item is string => typeof item === 'string')
      : [];
  } catch {
    return [];
  }
};

const attemptsOf = (session: Readonly<Record<string, string>>): number =>
  Math.max(0, Number.parseInt(session.practiceAttempts ?? '', 10) || 0);

export const interviewPracticeLocalScore = (
  firstChecks: Readonly<Record<string, number>>,
  allRows: number,
  twistRightAtFirstCheck: boolean,
): number =>
  allRows <= 0
    ? 0
    : Math.round(
        (100 *
          (Object.entries(firstChecks).reduce(
            (total, [step, right]) => total + (step === 'twist' ? 0 : right),
            0,
          ) +
            (twistRightAtFirstCheck ? 1 : 0))) /
          (allRows + 1),
      );

export const calculateLocalInterviewScore = interviewPracticeLocalScore;
export const interviewPracticeScore = interviewPracticeLocalScore;

export const buildTutorCorrectedSummary = (lines: readonly SummaryLine[]): string =>
  lines
    .filter((line) => line.label !== 'invented')
    .map((line) => {
      if (line.label === 'assumption') return `- ${line.text} (to check)`;
      if (line.label === 'open') return `- ${line.text} (question)`;
      return `- ${line.text}`;
    })
    .join('\n');

export const buildTutorSummaryText = buildTutorCorrectedSummary;

export const buildClientRequirementsSummary = (
  requirements: readonly { readonly text: string; readonly verdict: string }[],
): string =>
  requirements
    .filter((requirement) => requirement.verdict === 'captured')
    .map((requirement) => `- ${requirement.text}`)
    .join('\n');

export const tutorInterviewPracticeProgress = (
  session: Readonly<Record<string, string>>,
  item: TutorInterviewCase,
): InterviewPracticeProgress => {
  const questions = readObject(session.practiceQuestions);
  const summary = readObject(session.practiceSummary);
  const questionsRight =
    session.practiceQuestionsChecked === 'true' &&
    item.turns.length > 0 &&
    item.turns.every((turn) => questions[turn.id] === turn.verdict);
  const summaryRight =
    session.practiceSummaryChecked === 'true' &&
    item.summary.length > 0 &&
    item.summary.every((line) => summary[line.id] === line.label);
  const twistRight =
    session.practiceTwistChecked === 'true' && session.practiceTwist === String(item.twistAnswer);
  const log = readCaseLog(session);
  const closed = log.some((record) => record.caseId === item.id && record.score !== null);
  const score = log.find((record) => record.caseId === item.id)?.score ?? null;
  const corrected = summaryRight
    ? buildTutorCorrectedSummary(item.summary)
    : 'The corrected summary will appear after the summary is right.';
  return {
    closed,
    score,
    attempts: attemptsOf(session),
    hintsUsed: readArray(session.practiceHints).length,
    questionsRight,
    summaryRight,
    twistRight,
    followUpsRight: false,
    requirementsRight: false,
    summary: `${closed ? 'Case: closed' : 'Case: open'} · Questions: ${
      questionsRight ? 'right' : 'not right'
    } · Summary: ${summaryRight ? 'right' : 'not right'} · Twist: ${
      twistRight ? 'right' : 'not right'
    } · Attempts: ${attemptsOf(session)} · Hints: ${readArray(session.practiceHints).length}${
      score !== null ? ` · Score: ${score}/100` : ''
    }\n${corrected}`,
  };
};

export const tutorPracticeProgress = tutorInterviewPracticeProgress;

export const clientInterviewPracticeProgress = (
  session: Readonly<Record<string, string>>,
  item: ClientInterviewCase,
): InterviewPracticeProgress => {
  const followUps = readObject(session.practiceFollowUps);
  const requirements = readObject(session.practiceRequirements);
  const followUpsRight =
    session.practiceFollowUpsChecked === 'true' &&
    item.followUps.length > 0 &&
    item.followUps.every((followUp) => followUps[followUp.id] === String(followUp.answer));
  const requirementsRight =
    session.practiceRequirementsChecked === 'true' &&
    item.requirements.length > 0 &&
    item.requirements.every((requirement) => requirements[requirement.id] === requirement.verdict);
  const twistRight =
    session.practiceTwistChecked === 'true' && session.practiceTwist === String(item.twistAnswer);
  const log = readCaseLog(session);
  const closed = log.some((record) => record.caseId === item.id && record.score !== null);
  const score = log.find((record) => record.caseId === item.id)?.score ?? null;
  const keep = buildClientRequirementsSummary(item.requirements);
  return {
    closed,
    score,
    attempts: attemptsOf(session),
    hintsUsed: readArray(session.practiceHints).length,
    questionsRight: false,
    summaryRight: false,
    twistRight,
    followUpsRight,
    requirementsRight,
    summary: `${closed ? 'Case: closed' : 'Case: open'} · Follow-ups: ${
      followUpsRight ? 'right' : 'not right'
    } · Requirements: ${requirementsRight ? 'right' : 'not right'} · Twist: ${
      twistRight ? 'right' : 'not right'
    } · Attempts: ${attemptsOf(session)} · Hints: ${readArray(session.practiceHints).length}${
      score !== null ? ` · Score: ${score}/100` : ''
    }\n${keep ? `Requirements to keep:\n${keep}` : ''}`,
  };
};

export const clientPracticeProgress = clientInterviewPracticeProgress;
