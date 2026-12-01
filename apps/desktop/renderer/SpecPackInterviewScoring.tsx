import { useState } from 'react';
import {
  IPC_SCHEMA_VERSION,
  PASS_MARK,
  createScorerSubmitResponseSchemaForRubric,
  validateIpcRequest,
  validateIpcResponse,
  type PublicRubric,
  type ScorerSubmitResponse,
  type TutorMessage,
} from '@learn-to-vibe-code/shared';
import { ScorerResult } from './ScorerScreen.js';
import { scorerErrorMessage, scorerPendingMessage, type ScorerTestApi } from './scorer-test.js';
import type { SpecPackToolScreenProps } from './spec-pack-tool-types.js';
import { readSavedConversation } from './SpecPackAiConversation.js';

export const TUTOR_INTERVIEW_RUBRIC = {
  id: 'spec-pack-tutor-interview',
  passMark: PASS_MARK,
  dimensions: [
    {
      id: 'specific-answers',
      name: 'Specific answers',
      description: 'Answers use concrete details rather than vague or general statements.',
      weight: 30,
    },
    {
      id: 'reasoning-and-depth',
      name: 'Reasoning and depth',
      description: 'Answers explain reasons, constraints, examples, or consequences.',
      weight: 25,
    },
    {
      id: 'decision-clarity',
      name: 'Decision clarity',
      description: 'Answers make decisions and unresolved questions explicit.',
      weight: 25,
    },
    {
      id: 'consistency',
      name: 'Consistency',
      description: 'Answers remain consistent with the project requirements.',
      weight: 20,
    },
  ],
} as const satisfies PublicRubric;

export const CLIENT_INTERVIEW_RUBRIC = {
  id: 'spec-pack-client-interview',
  passMark: PASS_MARK,
  dimensions: [
    {
      id: 'goal-discovery',
      name: 'Goal discovery',
      description: 'Questions uncover the client’s actual goals and intended outcomes.',
      weight: 25,
    },
    {
      id: 'constraint-discovery',
      name: 'Constraint discovery',
      description: 'Questions investigate relevant users, constraints, edge cases, and priorities.',
      weight: 25,
    },
    {
      id: 'follow-up-quality',
      name: 'Follow-up quality',
      description: 'Follow-ups clarify ambiguous answers and test assumptions.',
      weight: 25,
    },
    {
      id: 'requirements-captured',
      name: 'Requirements captured',
      description: 'The conversation turns client answers into clear, actionable requirements.',
      weight: 25,
    },
  ],
} as const satisfies PublicRubric;

type InterviewToolId = 'tutor-interview' | 'client-interview';
type InterviewMode = 'interviewer' | 'interviewee';
type SavedScore = {
  response: ScorerSubmitResponse | null;
  submission: string;
  malformed: boolean;
};

const transcriptLabel = (message: TutorMessage, index: number, firstAssistantIndex: number) => {
  if (message.role === 'assistant') return 'AI';
  return index < firstAssistantIndex ? 'Interview setup' : 'Learner';
};

export const buildInterviewScoreSubmission = (
  messages: readonly TutorMessage[],
  mode: InterviewMode,
  clientProfile = '',
): string => {
  const firstAssistantIndex = messages.findIndex((message) => message.role === 'assistant');
  const transcript = messages.map(
    (message, index) =>
      `${mode === 'interviewee' && message.role === 'assistant' ? 'Client' : transcriptLabel(message, index, firstAssistantIndex)}: ${message.content}`,
  );
  return [
    ...(clientProfile.trim() ? [`Client profile:\n${clientProfile.trim()}`, ''] : []),
    `Interview transcript (${mode === 'interviewer' ? 'Tutor asks; learner answers' : 'Learner interviews client'}):`,
    ...transcript,
  ].join('\n\n');
};

const readSavedScore = (
  session: Record<string, string> | undefined,
  rubric: PublicRubric,
): SavedScore => {
  const rawResponse = session?.scoreResponse ?? '';
  if (!rawResponse)
    return { response: null, submission: session?.scoreSubmission ?? '', malformed: false };
  try {
    const response = createScorerSubmitResponseSchemaForRubric(rubric).parse(
      JSON.parse(rawResponse),
    );
    return {
      response,
      submission: session?.scoreSubmission ?? '',
      malformed: false,
    };
  } catch {
    return {
      response: null,
      submission: session?.scoreSubmission ?? '',
      malformed: true,
    };
  }
};

export const hasPassingInterviewScore = (
  session: Record<string, string> | undefined,
  rubric: PublicRubric,
  submission: string,
): boolean => {
  const saved = readSavedScore(session, rubric);
  return (
    saved.submission === submission &&
    saved.response?.status === 'scored' &&
    saved.response.score.verdict === 'pass'
  );
};

export const SpecPackInterviewScoring = ({
  api,
  content,
  onChangeToolField,
  toolId,
  rubric,
  mode,
  submission,
  canScore,
  disabledReason,
  submitLabel,
}: Pick<SpecPackToolScreenProps, 'content' | 'onChangeToolField'> & {
  api: ScorerTestApi;
  toolId: InterviewToolId;
  rubric: PublicRubric;
  mode: InterviewMode;
  submission: string;
  canScore: boolean;
  disabledReason: string;
  submitLabel: string;
}) => {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const session = content.toolSessions[toolId];
  const saved = readSavedScore(session, rubric);
  const scoreIsCurrent = saved.response !== null && saved.submission === submission;
  const passed = hasPassingInterviewScore(session, rubric, submission);
  const scoreHeading = mode === 'interviewer' ? 'Tutor interview score' : 'Client interview score';

  const scoreInterview = async (): Promise<void> => {
    if (busy || !canScore || !submission.trim()) return;
    setBusy(true);
    setError('');
    try {
      const request = validateIpcRequest('scorer:submit', {
        schemaVersion: IPC_SCHEMA_VERSION,
        payload: {
          requestId: crypto.randomUUID(),
          lessonId: rubric.id,
          submission,
          rubric,
          evidence: {
            hintCount: 0,
            timeSpentSeconds: 0,
            toolChecks: [
              {
                id: 'interview-conversation',
                description: `Evaluated ${readSavedConversation(session?.conversation).length} saved interview messages.`,
                status: 'pass',
              },
            ],
          },
        },
      });
      const response = validateIpcResponse(
        'scorer:submit',
        request,
        await api.submitForScore(request),
      ).payload;
      onChangeToolField(toolId, 'scoreResponse', JSON.stringify(response));
      onChangeToolField(toolId, 'scoreSubmission', submission);
      onChangeToolField(
        toolId,
        'result',
        response.status === 'scored'
          ? `Interview score: ${response.score.overallScore}/100 (${response.score.verdict}).\nNext action: ${response.score.nextAction}`
          : `Interview score pending: ${scorerPendingMessage(response.reason)}`,
      );
    } catch (error) {
      setError(scorerErrorMessage(error));
    } finally {
      setBusy(false);
    }
  };

  return (
    <section className="card p3-interview-scoring" aria-label={scoreHeading}>
      <header className="r wr p3-interview-score-heading">
        <h3 className="lbl">{scoreHeading}</h3>
        <span className={`tag${passed ? ' ok' : ' ac'}`}>
          {passed ? 'Passed' : `Pass mark ${PASS_MARK}`}
        </span>
      </header>
      <p className="sm mu">
        The AI reviews the conversation against the interview rubric. A passing score unlocks the
        next step.
      </p>
      <button
        className="bt pr"
        type="button"
        disabled={busy || !canScore}
        onClick={() => void scoreInterview()}
      >
        {busy ? 'Scoring interview…' : submitLabel}
      </button>
      {!canScore && (
        <p className="sm mu" role="status">
          {disabledReason}
        </p>
      )}
      {error && (
        <p className="scorer-error" role="alert">
          {error}
        </p>
      )}
      {saved.malformed && (
        <p className="scorer-error" role="alert">
          The saved score could not be read. Score this interview again.
        </p>
      )}
      {saved.response && !scoreIsCurrent && (
        <p className="msg tu" role="status">
          The interview changed after this score. Score the updated conversation before continuing.
        </p>
      )}
      {saved.response?.status === 'scored' &&
        scoreIsCurrent &&
        saved.response.score.verdict !== 'pass' && (
          <p className="msg tu" role="status">
            Make the correction in the conversation, then score it again to continue.
          </p>
        )}
      {saved.response && <ScorerResult response={saved.response} rubric={rubric} />}
    </section>
  );
};
