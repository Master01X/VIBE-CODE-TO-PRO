import { useMemo, type ReactNode } from 'react';
import type { TutorMessage } from '@learn-to-vibe-code/shared';
import { readSavedConversation } from './SpecPackAiConversation.js';
import { checkClientQuestion, checkTutorAnswer, traceSummary } from './interview-own-checks.js';
import './interview-own-checks.css';

interface PartAProps {
  readonly part: 'a';
  readonly conversation: string | undefined;
  readonly initialPrompt: string;
}

interface PartBProps {
  readonly part: 'b';
  readonly conversation: string | undefined;
  readonly initialPrompt: string;
}

interface PartCProps {
  readonly part: 'c';
  readonly tutorConversation: string | undefined;
  readonly clientConversation: string | undefined;
  readonly summaryConversation: string | undefined;
}

type InterviewOwnChecksProps = PartAProps | PartBProps | PartCProps;

const excerpt = (text: string): string =>
  text.trim().length > 90 ? `${text.trim().slice(0, 90)}...` : text.trim();

const answerStatus = (flags: readonly { flag: string; reason: string }[]): ReactNode => {
  if (!flags.length) return <span className="interview-check-status concrete">✓ Concrete</span>;
  const labels: Record<string, string> = { short: 'Short', vague: 'Vague', unsafe: 'Unsafe' };
  return (
    <span className="interview-check-status">
      {flags.map((item) => labels[item.flag] ?? item.flag).join(', ')}
    </span>
  );
};

const questionStatus = (flags: readonly { flag: string; reason: string }[]): ReactNode => {
  if (!flags.length)
    return <span className="interview-check-status concrete">✓ Open question</span>;
  const labels: Record<string, string> = {
    double: 'Two in one',
    leading: 'Leading',
    solution: 'Suggests a solution',
  };
  return (
    <span className="interview-check-status">
      {flags.map((item) => labels[item.flag] ?? item.flag).join(', ')}
    </span>
  );
};

const learnerUserMessages = (
  raw: string | undefined,
  initialPrompt: string,
): readonly TutorMessage[] => {
  const messages = readSavedConversation(raw).filter((message) => message.role === 'user');
  if (initialPrompt && messages[0]?.content.trim() === initialPrompt.trim())
    return messages.slice(1);
  return messages;
};

export const InterviewOwnChecks = (props: InterviewOwnChecksProps) => {
  const answers = useMemo(
    () => (props.part === 'a' ? learnerUserMessages(props.conversation, props.initialPrompt) : []),
    [props],
  );
  const questions = useMemo(
    () => (props.part === 'b' ? learnerUserMessages(props.conversation, props.initialPrompt) : []),
    [props],
  );
  const trace = useMemo(() => {
    if (props.part !== 'c') return [];
    const tutorMessages = readSavedConversation(props.tutorConversation);
    const clientMessages = readSavedConversation(props.clientConversation);
    const summaryMessages = readSavedConversation(props.summaryConversation);
    const said = [
      ...tutorMessages
        .filter((message) => message.role === 'user')
        .map((message) => message.content),
      ...clientMessages
        .filter((message) => message.role === 'assistant')
        .map((message) => message.content),
    ];
    const draft = [...summaryMessages].reverse().find((message) => message.role === 'assistant');
    return draft ? traceSummary(draft.content, said) : null;
  }, [props]);

  if (props.part === 'a') {
    return (
      <details className="interview-own-checks" open>
        <summary>Your answers</summary>
        <div className="interview-own-check-body">
          {answers.length === 0 ? (
            <p className="interview-own-empty">
              Your answers will be checked here after you send them.
            </p>
          ) : (
            answers.map((message, index) => {
              const flags = checkTutorAnswer(message.content);
              return (
                <div className="interview-own-row" key={`${message.id}-${index}`}>
                  <div className="interview-own-row-head">
                    <span className="interview-own-excerpt">{excerpt(message.content)}</span>
                    {answerStatus(flags)}
                  </div>
                  {flags[0] && <p className="interview-own-reason">{flags[0].reason}</p>}
                </div>
              );
            })
          )}
          <p className="interview-own-footer">
            These checks catch keys, passwords, logins, emails and phone numbers. They cannot spot
            every name or private detail.
          </p>
        </div>
      </details>
    );
  }

  if (props.part === 'b') {
    const openCount = questions.filter(
      (message) => checkClientQuestion(message.content).length === 0,
    ).length;
    return (
      <details className="interview-own-checks" open>
        <summary>Your questions</summary>
        <div className="interview-own-check-body">
          {questions.length === 0 ? (
            <p className="interview-own-empty">
              Your questions will be checked here after you ask them.
            </p>
          ) : (
            questions.map((message, index) => {
              const flags = checkClientQuestion(message.content);
              return (
                <div className="interview-own-row" key={`${message.id}-${index}`}>
                  <div className="interview-own-row-head">
                    <span className="interview-own-excerpt">{excerpt(message.content)}</span>
                    {questionStatus(flags)}
                  </div>
                  {flags[0] && <p className="interview-own-reason">{flags[0].reason}</p>}
                </div>
              );
            })
          )}
          {questions.length > 0 && (
            <p className="interview-own-count">
              {openCount} of {questions.length} questions open and single
            </p>
          )}
        </div>
      </details>
    );
  }

  return (
    <details className="interview-own-checks" open>
      <summary>Check the AI&apos;s draft summary</summary>
      <div className="interview-own-check-body">
        {trace === null ? (
          <p className="interview-own-empty">
            Generate the AI summary first; its lines will be checked here.
          </p>
        ) : (
          trace.map((item, index) => (
            <div className="interview-own-row" key={`${item.line}-${index}`}>
              <div className="interview-own-row-head">
                <span className="interview-own-excerpt">{item.line}</span>
                <span className={`interview-check-status ${item.status}`}>
                  {item.status === 'found'
                    ? '✓ Backed by the interview'
                    : item.status === 'not-found'
                      ? 'Check this: not found in the interview'
                      : 'Too short to check'}
                </span>
              </div>
            </div>
          ))
        )}
        {trace !== null && (
          <p className="interview-own-footer">
            A line can be found and still be wrong: read it against the transcript.
          </p>
        )}
      </div>
    </details>
  );
};
