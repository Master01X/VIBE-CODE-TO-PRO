// @vitest-environment jsdom
import { render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { SpecPackContentSchema } from '@learn-to-vibe-code/shared';
import { InterviewOwnChecks } from './InterviewOwnChecks.js';
import { PhaseThreeInterviewTools } from './PhaseThreeTools.js';
import type { SpecPackToolScreenProps } from './spec-pack-tool-types.js';
import type { TutorTestApi } from './tutor-test.js';
import type { ScorerTestApi } from './scorer-test.js';

const message = (
  id: string,
  role: 'user' | 'assistant',
  content: string,
  mode: 'interviewer' | 'interviewee' | 'summarizer' = 'interviewer',
) => ({
  id,
  role,
  mode,
  content,
  createdAt: '2026-12-08T00:00:00.000Z',
});

const conversation = (messages: readonly ReturnType<typeof message>[]) => JSON.stringify(messages);

describe('Interview own checks', () => {
  it('flags Part B questions and skips the start prompt', () => {
    const raw = conversation([
      message('start', 'user', '', 'interviewee'),
      message('1', 'user', 'Who orders, and how do they pay?', 'interviewee'),
      message('2', 'user', 'Do you want this, right?', 'interviewee'),
      message('3', 'user', 'How often do lost orders happen?', 'interviewee'),
    ]);
    render(<InterviewOwnChecks part="b" conversation={raw} initialPrompt="" />);
    expect(screen.getByText('Who orders, and how do they pay?')).toBeTruthy();
    expect(screen.getByText(/2 in one|Two in one/i)).toBeTruthy();
    expect(screen.getAllByText(/Leading/i).length).toBeGreaterThan(0);
    expect(screen.getByText('1 of 3 questions open and single')).toBeTruthy();
  });

  it('flags short and unsafe Part A answers and always shows limits', () => {
    const fakeKey = ['sk', 'live', 'a1b2c3d4e5f6g7h8'].join('-');
    const raw = conversation([
      message('1', 'user', 'Yes.', 'interviewer'),
      message('2', 'user', `Use my key ${fakeKey} for the API.`, 'interviewer'),
    ]);
    render(
      <InterviewOwnChecks
        part="a"
        conversation={raw}
        initialPrompt="Start by asking me one focused question."
      />,
    );
    expect(screen.getByText('Short')).toBeTruthy();
    expect(screen.getByText('Unsafe')).toBeTruthy();
    expect(
      screen.getByText(/These checks catch keys, passwords, logins, emails and phone numbers/),
    ).toBeTruthy();
  });

  it('skips a matching automatic start prompt in saved answers', () => {
    const raw = conversation([
      message('start', 'user', 'Start by asking me one focused question.', 'interviewer'),
      message('answer', 'user', 'Parents order cakes and lose records.', 'interviewer'),
    ]);
    render(
      <InterviewOwnChecks
        part="a"
        conversation={raw}
        initialPrompt="Start by asking me one focused question."
      />,
    );
    expect(screen.queryByText('Start by asking me one focused question.')).toBeNull();
  });

  it('traces backed, not-found and too-short Part C lines', () => {
    const tutor = conversation([
      message('a', 'user', 'Parents order birthday cakes by phone.', 'interviewer'),
    ]);
    const client = conversation([
      message('c', 'assistant', 'Orders get lost on paper.', 'interviewee'),
    ]);
    const summary = conversation([
      message(
        's',
        'assistant',
        [
          'Parents order birthday cakes.',
          'Orders get lost on paper.',
          'Customers pay a monthly subscription.',
          'Cakes.',
        ].join('\n'),
        'summarizer',
      ),
    ]);
    render(
      <InterviewOwnChecks
        part="c"
        tutorConversation={tutor}
        clientConversation={client}
        summaryConversation={summary}
      />,
    );
    expect(screen.getAllByText(/Backed by the interview/).length).toBe(2);
    expect(screen.getByText(/not found in the interview/)).toBeTruthy();
    expect(screen.getByText('Too short to check')).toBeTruthy();
  });

  it('shows empty states for malformed saved JSON', () => {
    render(<InterviewOwnChecks part="a" conversation="{" initialPrompt="" />);
    expect(screen.getByText('Your answers will be checked here after you send them.')).toBeTruthy();
  });

  it('hides all panels in practice mode and never writes from the panels', () => {
    const props: SpecPackToolScreenProps & {
      onExport: () => void;
      onPass: () => void;
      readyToPass: boolean;
      tutorApi: TutorTestApi;
      scorerApi: ScorerTestApi;
    } = {
      content: SpecPackContentSchema.parse({
        projectName: 'Focus Garden',
        toolSessions: {
          'tutor-interview': { labMode: 'practice' },
          'client-interview': { labMode: 'practice' },
          'final-spec-summary': { labMode: 'practice' },
        },
        outputs: {
          pipelineSheet: '',
          prd: '',
          storiesAndFlow: '',
          mvpList: '',
          schemaSql: '',
          architecture: '',
          wireframes: '',
          interview: '',
        },
      }),
      onChangeToolField: vi.fn(),
      onChangeOutput: vi.fn(),
      onChangeProjectName: vi.fn(),
      onExport: vi.fn(),
      onPass: vi.fn(),
      readyToPass: true,
      tutorApi: {
        sendTutorMessage: vi.fn(),
        cancelTutorRequest: vi.fn(),
        onTutorStream: vi.fn(() => () => {}),
      },
      scorerApi: { submitForScore: vi.fn() },
    };
    const { container } = render(<PhaseThreeInterviewTools {...props} />);
    expect(container.querySelectorAll('.interview-own-checks')).toHaveLength(0);
    expect(props.onChangeToolField).not.toHaveBeenCalled();
  });
});
