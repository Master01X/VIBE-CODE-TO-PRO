import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';
import { SpecPackContentSchema } from '@learn-to-vibe-code/shared';
import {
  buildSpecPackTutorContext,
  createSpecPackTutorRequest,
  parseSavedConversation,
  readSavedConversation,
  SpecPackAiConversation,
} from './SpecPackAiConversation.js';
import type { TutorTestApi } from './tutor-test.js';

const content = SpecPackContentSchema.parse({
  projectName: 'Focus Garden',
  toolSessions: {},
  outputs: {
    pipelineSheet: 'Help gardeners build a watering habit.',
    prd: '',
    storiesAndFlow: '',
    mvpList: '',
    schemaSql: '',
    architecture: '',
    wireframes: '',
    interview: '',
  },
});

const unusedApi: TutorTestApi = {
  sendTutorMessage: vi.fn().mockRejectedValue(new Error('Unexpected Tutor API call.')),
  cancelTutorRequest: vi.fn().mockRejectedValue(new Error('Unexpected Tutor API call.')),
  onTutorStream: vi.fn(() => () => {}),
};

describe('Spec Pack AI conversations', () => {
  it('creates a validated Tutor request with project artifacts as work context', () => {
    const request = createSpecPackTutorRequest(
      'spec-pack-review-1',
      'critic',
      'Review the project.',
      [],
      buildSpecPackTutorContext(content),
    );

    expect(request.payload.mode).toBe('critic');
    expect(request.payload.lesson.title).toBe('Spec Pack interview and review');
    expect(request.payload.workInProgress).toContain('Focus Garden');
    expect(request.payload.workInProgress).toContain('Help gardeners build a watering habit.');
  });

  it('includes the learner-provided client profile and bounds its context', () => {
    expect(buildSpecPackTutorContext(content, 'A gardening club organizer.')).toContain(
      'A gardening club organizer.',
    );
    expect(buildSpecPackTutorContext(content, 'x'.repeat(100_000))).toHaveLength(80_000);
  });

  it('includes saved discovery and client interviews for the summary request', () => {
    const withInterviews = SpecPackContentSchema.parse({
      ...content,
      toolSessions: {
        'tutor-interview': {
          conversation: JSON.stringify([
            {
              id: 'tutor-message',
              role: 'assistant',
              mode: 'interviewer',
              content: 'Who is the first target user?',
              createdAt: '2026-11-17T10:00:00.000Z',
            },
          ]),
        },
        'client-interview': {
          conversation: JSON.stringify([
            {
              id: 'client-message',
              role: 'user',
              mode: 'interviewee',
              content: 'I care for six plants in a small apartment.',
              createdAt: '2026-11-17T10:01:00.000Z',
            },
          ]),
        },
      },
    });

    const context = buildSpecPackTutorContext(withInterviews);
    expect(context).toContain('Tutor interview transcript');
    expect(context).toContain('Who is the first target user?');
    expect(context).toContain('Client interview transcript');
    expect(context).toContain('I care for six plants in a small apartment.');
  });

  it('loads only valid persisted conversation messages', () => {
    const message = {
      id: 'message-1',
      role: 'assistant',
      mode: 'critic',
      content: 'The PRD and MVP list disagree.',
      createdAt: '2026-11-17T10:00:00.000Z',
    };

    expect(readSavedConversation(JSON.stringify([message, { role: 'system' }]))).toEqual([message]);
    expect(readSavedConversation('{')).toEqual([]);
    expect(parseSavedConversation(JSON.stringify([message, { role: 'system' }]))).toMatchObject({
      messages: [message],
      malformed: true,
    });
    expect(parseSavedConversation('{').malformed).toBe(true);
  });

  it('renders a usable interview form and explains required client context', () => {
    const markup = renderToStaticMarkup(
      <SpecPackAiConversation
        api={unusedApi}
        content={content}
        toolId="client-interview"
        mode="interviewee"
        heading="Client interview"
        submitLabel="Ask the client"
        initialPrompt="Please introduce yourself."
        disabledReason="Add a client profile before starting the interview."
        onChangeToolField={vi.fn()}
      />,
    );

    expect(markup).toContain('aria-label="Client interview message"');
    expect(markup).toContain('Add a client profile before starting the interview.');
    expect(markup).toMatch(/disabled[^>]*>Ask the client/);
    expect(markup).toContain('Clear conversation');
  });

  it('renders saved tool replies with literal HTML tag examples', () => {
    const withReply = SpecPackContentSchema.parse({
      ...content,
      toolSessions: {
        'tutor-interview': {
          conversation: JSON.stringify([
            {
              id: 'reply-1',
              role: 'assistant',
              mode: 'interviewer',
              content: 'Use <button> for actions.',
              createdAt: '2026-12-01T10:00:00.000Z',
            },
          ]),
        },
      },
    });
    const markup = renderToStaticMarkup(
      <SpecPackAiConversation
        api={unusedApi}
        content={withReply}
        toolId="tutor-interview"
        mode="interviewer"
        heading="Tutor interview"
        submitLabel="Ask a question"
        initialPrompt="Start the interview."
        disabledReason=""
        onChangeToolField={vi.fn()}
      />,
    );

    expect(markup).toContain('Use &lt;button&gt; for actions.');
    expect(markup).not.toContain('<button>');
  });
});
