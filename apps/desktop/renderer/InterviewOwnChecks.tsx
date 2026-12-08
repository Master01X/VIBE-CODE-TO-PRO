import { useMemo } from 'react';
import { readSavedConversation } from './SpecPackAiConversation.js';
import {
  checkClientQuestion,
  checkTutorAnswer,
  traceSummary,
  type Flag,
} from './interview-own-checks.js';
import './interview-own-checks.css';

type InterviewOwnChecksProps =
  | {
      readonly part: 'a' | 'b';
      readonly conversation: string | undefined;
      /** The chat's automatic first message, which is not the learner's own words. */
      readonly initialPrompt: string;
    }
  | {
      readonly part: 'c';
      readonly tutorConversation: string | undefined;
      readonly clientConversation: string | undefined;
      readonly summaryConversation: string | undefined;
    };

const ANSWER_LABELS: Readonly<Record<string, string>> = {
  short: 'Short',
  vague: 'Vague',
  unsafe: 'Unsafe',
};
const QUESTION_LABELS: Readonly<Record<string, string>> = {
  double: 'Two in one',
  leading: 'Leading',
  solution: 'Suggests a solution',
};
const TRACE_LABELS = {
  found: '✓ Backed by the interview',
  'not-found': 'Check this: not found in the interview',
  'too-short': 'Too short to check',
} as const;

const excerpt = (text: string): string => {
  const trimmed = text.trim();
  return trimmed.length > 90 ? `${trimmed.slice(0, 90)}…` : trimmed;
};

/** The learner's own messages, without the chat's automatic first message. */
const learnerMessages = (raw: string | undefined, initialPrompt: string): string[] => {
  const messages = readSavedConversation(raw)
    .filter((message) => message.role === 'user')
    .map((message) => message.content);
  return initialPrompt && messages[0]?.trim() === initialPrompt.trim()
    ? messages.slice(1)
    : messages;
};

interface CheckedRow {
  readonly text: string;
  readonly flags: readonly Flag<string>[];
}

const Rows = ({
  rows,
  labels,
  passLabel,
}: {
  rows: readonly CheckedRow[];
  labels: Readonly<Record<string, string>>;
  passLabel: string;
}) =>
  rows.map((row, index) => (
    <div className="interview-own-row" key={index}>
      <div className="interview-own-row-head">
        <span className="interview-own-excerpt">{excerpt(row.text)}</span>
        {row.flags.length === 0 ? (
          <span className="interview-check-status concrete">{passLabel}</span>
        ) : (
          <span className="interview-check-status">
            {row.flags.map((item) => labels[item.flag] ?? item.flag).join(', ')}
          </span>
        )}
      </div>
      {row.flags[0] && <p className="interview-own-reason">{row.flags[0].reason}</p>}
    </div>
  ));

const AnswerChecks = ({
  conversation,
  initialPrompt,
}: {
  conversation: string | undefined;
  initialPrompt: string;
}) => {
  const rows = useMemo(
    () =>
      learnerMessages(conversation, initialPrompt).map((text) => ({
        text,
        flags: checkTutorAnswer(text),
      })),
    [conversation, initialPrompt],
  );
  return (
    <details className="interview-own-checks" open>
      <summary>Your answers</summary>
      <div className="interview-own-check-body">
        {rows.length === 0 ? (
          <p className="interview-own-empty">
            Your answers will be checked here after you send them.
          </p>
        ) : (
          <Rows rows={rows} labels={ANSWER_LABELS} passLabel="✓ Concrete" />
        )}
        <p className="interview-own-footer">
          These checks catch keys, passwords, logins, emails and phone numbers. They cannot spot
          every name or private detail.
        </p>
      </div>
    </details>
  );
};

const QuestionChecks = ({
  conversation,
  initialPrompt,
}: {
  conversation: string | undefined;
  initialPrompt: string;
}) => {
  const rows = useMemo(
    () =>
      learnerMessages(conversation, initialPrompt).map((text) => ({
        text,
        flags: checkClientQuestion(text),
      })),
    [conversation, initialPrompt],
  );
  const open = rows.filter((row) => row.flags.length === 0).length;
  return (
    <details className="interview-own-checks" open>
      <summary>Your questions</summary>
      <div className="interview-own-check-body">
        {rows.length === 0 ? (
          <p className="interview-own-empty">
            Your questions will be checked here after you ask them.
          </p>
        ) : (
          <>
            <Rows rows={rows} labels={QUESTION_LABELS} passLabel="✓ Open question" />
            <p className="interview-own-count">
              {open} of {rows.length} questions open and single
            </p>
          </>
        )}
      </div>
    </details>
  );
};

const SummaryTrace = ({
  tutorConversation,
  clientConversation,
  summaryConversation,
}: {
  tutorConversation: string | undefined;
  clientConversation: string | undefined;
  summaryConversation: string | undefined;
}) => {
  const trace = useMemo(() => {
    const draft = readSavedConversation(summaryConversation)
      .filter((message) => message.role === 'assistant')
      .at(-1);
    if (!draft) return null;
    // What the people said: the learner's answers to the Tutor and the client's replies.
    const said = [
      ...readSavedConversation(tutorConversation)
        .filter((message) => message.role === 'user')
        .map((message) => message.content),
      ...readSavedConversation(clientConversation)
        .filter((message) => message.role === 'assistant')
        .map((message) => message.content),
    ];
    return traceSummary(draft.content, said);
  }, [tutorConversation, clientConversation, summaryConversation]);

  return (
    <details className="interview-own-checks" open>
      <summary>Check the AI&apos;s draft summary</summary>
      <div className="interview-own-check-body">
        {trace === null ? (
          <p className="interview-own-empty">
            Generate the AI summary first; its lines will be checked here.
          </p>
        ) : (
          <>
            {trace.map((item, index) => (
              <div className="interview-own-row" key={index}>
                <div className="interview-own-row-head">
                  <span className="interview-own-excerpt">{item.line}</span>
                  <span className={`interview-check-status ${item.status}`}>
                    {TRACE_LABELS[item.status]}
                  </span>
                </div>
              </div>
            ))}
            <p className="interview-own-footer">
              A line can be found and still be wrong: read it against the transcript.
            </p>
          </>
        )}
      </div>
    </details>
  );
};

/** Read-only local checks shown under the own-project interview chats (Parts A, B and C). */
export const InterviewOwnChecks = (props: InterviewOwnChecksProps) => {
  if (props.part === 'c')
    return (
      <SummaryTrace
        tutorConversation={props.tutorConversation}
        clientConversation={props.clientConversation}
        summaryConversation={props.summaryConversation}
      />
    );
  return props.part === 'a' ? (
    <AnswerChecks conversation={props.conversation} initialPrompt={props.initialPrompt} />
  ) : (
    <QuestionChecks conversation={props.conversation} initialPrompt={props.initialPrompt} />
  );
};
