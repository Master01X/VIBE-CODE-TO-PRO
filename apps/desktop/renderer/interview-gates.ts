import { SPEC_PACK_ARTIFACTS, type SpecPackContent } from '@learn-to-vibe-code/shared';
import { readSavedConversation } from './SpecPackAiConversation.js';
import {
  buildInterviewScoreSubmission,
  CLIENT_INTERVIEW_RUBRIC,
  hasPassingInterviewScore,
  TUTOR_INTERVIEW_RUBRIC,
} from './SpecPackInterviewScoring.js';

export interface InterviewGates {
  readonly tutorSubmission: string;
  readonly clientSubmission: string;
  readonly tutorPassed: boolean;
  readonly clientPassed: boolean;
  readonly canScore: { readonly tutor: boolean; readonly client: boolean };
  readonly clientDisabledReason: string;
  readonly hasReview: boolean;
  readonly hasGeneratedSummary: boolean;
  readonly allOutputsComplete: boolean;
  readonly passedAt: string;
}

export const interviewGates = (content: SpecPackContent): InterviewGates => {
  const tutorSession = content.toolSessions['tutor-interview'];
  const clientSession = content.toolSessions['client-interview'];
  const tutorMessages = readSavedConversation(tutorSession?.conversation);
  const clientMessages = readSavedConversation(clientSession?.conversation);
  const tutorSubmission = buildInterviewScoreSubmission(tutorMessages, 'interviewer');
  const clientProfile = clientSession?.profile ?? '';
  const clientSubmission = buildInterviewScoreSubmission(
    clientMessages,
    'interviewee',
    clientProfile,
  );
  const tutorPassed = hasPassingInterviewScore(
    tutorSession,
    TUTOR_INTERVIEW_RUBRIC,
    tutorSubmission,
  );
  const clientPassed = hasPassingInterviewScore(
    clientSession,
    CLIENT_INTERVIEW_RUBRIC,
    clientSubmission,
  );
  const tutorAnswerCount =
    tutorMessages.findIndex((message) => message.role === 'assistant') < 0
      ? 0
      : tutorMessages
          .slice(tutorMessages.findIndex((message) => message.role === 'assistant') + 1)
          .filter((message) => message.role === 'user').length;
  const canTutorScore = tutorAnswerCount > 0 && tutorMessages.at(-1)?.role === 'assistant';
  const canClientScore =
    tutorPassed &&
    Boolean(clientProfile.trim()) &&
    clientMessages.some((message) => message.role === 'user') &&
    clientMessages.at(-1)?.role === 'assistant';
  const clientDisabledReason = !tutorPassed
    ? 'Pass the Tutor interview and make any requested corrections before continuing.'
    : !clientProfile.trim()
      ? 'Add a client profile before starting the interview.'
      : '';
  const hasReview = readSavedConversation(
    content.toolSessions['spec-pack-review']?.conversation,
  ).some((message) => message.role === 'assistant');
  const hasGeneratedSummary = readSavedConversation(
    content.toolSessions['final-spec-summary']?.conversation,
  ).some((message) => message.role === 'assistant');
  const allOutputsComplete = SPEC_PACK_ARTIFACTS.every(({ id }) =>
    Boolean(content.outputs[id].trim()),
  );

  return {
    tutorSubmission,
    clientSubmission,
    tutorPassed,
    clientPassed,
    canScore: { tutor: canTutorScore, client: canClientScore },
    clientDisabledReason,
    hasReview,
    hasGeneratedSummary,
    allOutputsComplete,
    passedAt: content.toolSessions['spec-pack-review']?.passedAt ?? '',
  };
};
