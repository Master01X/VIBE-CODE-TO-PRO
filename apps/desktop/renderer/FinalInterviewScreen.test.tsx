// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { MarkdownLessonCatalogEntry, TutorStreamEvent } from '@learn-to-vibe-code/shared';
import { FinalInterviewScreen } from './FinalInterviewScreen.js';
import { FINAL_INTERVIEW } from './final-interview-rounds.js';
import type { ScorerTestApi } from './scorer-test.js';
import type { TutorTestApi } from './tutor-test.js';
import type { ReplyPlayerOptions, VoiceAudio } from './voice-audio.js';
import type { VoiceChatApi } from './VoiceChat.js';

const round = FINAL_INTERVIEW[2]!;
const envelope = <T,>(payload: T) => ({ schemaVersion: 4 as const, payload });

beforeEach(() => window.localStorage.clear());
afterEach(cleanup);

const setup = (open = true) => {
  const voiceApi = {
    getVoiceChatStatus: vi.fn(async () =>
      envelope({ state: 'ready', downloadedBytes: 0, totalBytes: 1, error: null }),
    ),
    warmVoiceChat: vi.fn(async () => envelope({ ready: true })),
  } as unknown as VoiceChatApi;
  const streaming = vi.fn(async () => () => undefined);
  const said: string[] = [];
  let player: ReplyPlayerOptions | null = null;
  const audio: VoiceAudio = {
    openMicrophone: async () => ({
      start: () => undefined,
      stop: async () => new Float32Array(),
      stream: streaming,
      level: () => 0,
      close: () => undefined,
    }),
    createPlayer: (options) => {
      player = options;
      return {
        say: (text) => {
          said.push(text);
          options.onStart();
        },
        finish: () => undefined,
        stop: () => undefined,
        pause: () => undefined,
        resume: () => undefined,
        soften: () => undefined,
      };
    },
  };
  let listen: Parameters<TutorTestApi['onTutorStream']>[0] = () => undefined;
  const tutorApi = {
    sendTutorMessage: vi.fn<TutorTestApi['sendTutorMessage']>(async ({ payload }) =>
      envelope({ requestId: payload.requestId }),
    ),
    cancelTutorRequest: vi.fn(async () => undefined),
    onTutorStream: (listener: typeof listen) => {
      listen = listener;
      return () => undefined;
    },
  } as unknown as TutorTestApi & {
    sendTutorMessage: ReturnType<typeof vi.fn<TutorTestApi['sendTutorMessage']>>;
  };
  const points = { value: 85 };
  const submitForScore = vi.fn(async (request: Parameters<ScorerTestApi['submitForScore']>[0]) =>
    envelope({
      status: 'scored' as const,
      requestId: request.payload.requestId,
      score: {
        overallScore: points.value,
        dimensions: round.skills.map(({ id }) => ({
          dimensionId: id,
          score: points.value,
          evidence: 'go back to the last good version',
        })),
        strengths: ['Calm.'],
        gaps: ['Say more.'],
        nextAction: 'Practise one test.',
        verdict: points.value >= 70 ? ('pass' as const) : ('revise' as const),
      },
    }),
  );
  const onOpenLesson = vi.fn();
  const element = (
    <FinalInterviewScreen
      voiceApi={voiceApi}
      tutorApi={tutorApi}
      scorerApi={{ submitForScore } as ScorerTestApi}
      catalog={
        [{ id: 'week-3-day-3', title: 'The method' }] as unknown as MarkdownLessonCatalogEntry[]
      }
      audio={audio}
      onOpenLesson={onOpenLesson}
      access={{ open, lessons: { passed: 12, total: 80 }, tests: { passed: 2, total: 22 } }}
    />
  );
  const view = render(element);
  const click = (name: string | RegExp) => fireEvent.click(screen.getByRole('button', { name }));
  const heard = () => act(() => player!.onDone());
  const answer = (text: string) => {
    fireEvent.change(screen.getByLabelText('Your answer'), { target: { value: text } });
    click('Send answer');
  };
  /** Ends the AI's follow-up, or lets it fail. */
  const follow = (content: string | null) => {
    const { requestId } = tutorApi.sendTutorMessage.mock.calls.at(-1)![0].payload;
    const event: TutorStreamEvent =
      content === null
        ? { type: 'error', requestId, error: { code: 'offline', message: 'x' } as never }
        : {
            type: 'done',
            requestId,
            message: {
              id: requestId,
              role: 'assistant',
              mode: 'final-interview',
              content,
              createdAt: '2026-12-16T00:00:00.000Z',
            },
          };
    act(() => listen(envelope(event)));
    heard();
  };
  const begin = async () => {
    await waitFor(() =>
      expect(screen.getByRole<HTMLButtonElement>('button', { name: 'I am ready' }).disabled).toBe(
        false,
      ),
    );
    click('I am ready');
    heard();
  };
  const finishRound = () => {
    click('Type instead');
    for (let question = 0; question < 4; question += 1) {
      answer('I would go back to the last good version.');
      follow(question === 1 ? null : 'Why that one?');
      answer('Because it worked.');
      heard();
    }
  };
  return {
    ...view,
    element,
    click,
    begin,
    answer,
    heard,
    follow,
    finishRound,
    said,
    streaming,
    points,
    submitForScore,
    onOpenLesson,
    tutorApi,
  };
};

const startBroken = (test: ReturnType<typeof setup>) =>
  fireEvent.click(screen.getAllByRole('button', { name: 'Start' })[2]!) && test.begin();

describe('the final interview', () => {
  it('runs a round from the first question to a result with proof', async () => {
    const test = setup();
    await startBroken(test);
    expect(test.said.join(' ')).toContain('What do you do first?');
    test.finishRound();

    // Only the follow-ups come from the AI, and it is told nothing of the skills.
    const requests = test.tutorApi.sendTutorMessage.mock.calls.map(([{ payload }]) => payload);
    expect(requests).toHaveLength(4);
    expect(requests.every(({ mode, spoken }) => mode === 'final-interview' && spoken)).toBe(true);
    // When the AI fails, a written follow-up takes its place.
    expect(test.said).toContain('Can you give me an example of that?');
    expect(screen.queryByRole('alert')).toBeNull();

    test.click('Check my answers');
    const first = screen.getAllByRole<HTMLTextAreaElement>('textbox')[0]!;
    fireEvent.change(first, {
      target: { value: 'I would go back to the last good version, yes.' },
    });
    test.click('Send for marking');
    await screen.findByText('Passed');
    expect(test.submitForScore.mock.calls[0]![0].payload.submission).toContain('version, yes.');
    expect(screen.getAllByText('“go back to the last good version”')).toHaveLength(5);
    expect(screen.getByText(/^1 of 5 rounds passed/)).toBeTruthy();
    expect(screen.queryByText('Ready for real work')).toBeNull();
  });

  it('keeps unmarked answers, and gives new questions after a failed round', async () => {
    const test = setup();
    await startBroken(test);
    test.finishRound();
    test.click('Check my answers');
    test.unmount();

    render(test.element);
    test.click('Check my answers');
    test.points.value = 50;
    test.submitForScore.mockRejectedValueOnce(new Error('gone'));
    test.click('Send for marking');
    expect((await screen.findByRole('alert')).textContent).toContain('Scoring failed');
    test.click('Send for marking');
    await screen.findByText('Not yet');
    fireEvent.click(screen.getAllByRole('button', { name: 'Read “The method”' })[0]!);
    expect(test.onOpenLesson).toHaveBeenCalledWith('week-3-day-3');

    test.said.length = 0;
    test.click('Try again with new questions');
    await test.begin();
    expect(test.said.join(' ')).toContain('tea online');
  });

  it('repeats a question when asked, and asks before losing answers', async () => {
    const test = setup();
    await startBroken(test);
    test.click('Type instead');
    test.said.length = 0;
    test.answer('Can you repeat that?');
    expect(test.said.join(' ')).toContain('What do you do first?');
    expect(test.tutorApi.sendTutorMessage).not.toHaveBeenCalled();
    test.heard();
    test.answer('I look at one wrong booking.');
    test.click('Leave round');
    expect(screen.getByRole('alert').textContent).toContain('will be lost');
    test.click('Leave');
    expect(screen.getAllByRole('button', { name: 'Start' })).toHaveLength(5);
  });

  it('lets the learner ask a client first, then asks about him', async () => {
    const test = setup();
    fireEvent.click(screen.getAllByRole('button', { name: 'Start' })[1]!);
    await test.begin();
    expect(test.said.join(' ')).toContain('I tune pianos');
    expect(screen.queryByRole('button', { name: 'No more questions' })).toBeNull();
    test.click('Type instead');
    test.answer('What is a normal week like?');
    test.follow('I drive from home to home.');
    const { mode, workInProgress } = test.tutorApi.sendTutorMessage.mock.calls[0]![0].payload;
    expect(mode).toBe('client-interview');
    expect(workInProgress).toContain('FACT');
    expect(screen.getByText('Your question 2 of up to 8')).toBeTruthy();

    test.said.length = 0;
    test.click('No more questions');
    expect(test.said.join(' ')).toContain('The client has left');
    test.heard();
    for (let question = 0; question < 2; question += 1) {
      test.answer('He needs his old customers back.');
      test.follow('How do you know?');
      expect(test.tutorApi.sendTutorMessage.mock.calls.at(-1)![0].payload.mode).toBe(
        'final-interview',
      );
      test.answer('He said so.');
      test.heard();
    }
    test.click('Check my answers');
    expect(screen.getAllByRole('textbox')).toHaveLength(5);
    expect(screen.getByText(/Theo: “I drive from home to home.”/)).toBeTruthy();
  });

  it('lets the client go after the last question', async () => {
    const test = setup();
    fireEvent.click(screen.getAllByRole('button', { name: 'Start' })[1]!);
    await test.begin();
    test.click('Type instead');
    for (let question = 0; question < 8; question += 1) {
      test.answer('And then?');
      test.follow('Then I drive on.');
    }
    expect(screen.getByText('That was your last question')).toBeTruthy();
    test.said.length = 0;
    test.answer('One more thing?');
    expect(test.said.join(' ')).toContain('The client has left');
    expect(test.tutorApi.sendTutorMessage).toHaveBeenCalledTimes(8);
  });

  it('repeats the last answer of the client instead of sending him away', async () => {
    const test = setup();
    fireEvent.click(screen.getAllByRole('button', { name: 'Start' })[1]!);
    await test.begin();
    test.click('Type instead');
    for (let question = 0; question < 8; question += 1) {
      test.answer('And then?');
      test.follow('Then I drive on.');
    }
    test.said.length = 0;
    test.answer('Can you repeat that?');
    expect(test.said.join(' ')).toContain('Then I drive on.');
    expect(test.said.join(' ')).not.toContain('The client has left');
  });

  it('keeps the answers when the learner leaves a finished round', async () => {
    const test = setup();
    await startBroken(test);
    test.finishRound();
    test.click('Leave round');
    expect(screen.getByRole('heading', { name: 'Check your answers' })).toBeTruthy();
  });

  it('keeps the result when the learner leaves while it is being marked', async () => {
    const test = setup();
    await startBroken(test);
    test.finishRound();
    test.click('Check my answers');
    let mark = (): void => undefined;
    const marked = test.submitForScore.getMockImplementation()!;
    test.submitForScore.mockImplementationOnce(async (request) => {
      await new Promise<void>((resolve) => (mark = resolve));
      return marked(request);
    });
    test.click('Send for marking');
    test.unmount();

    render(test.element);
    expect(screen.getByRole<HTMLButtonElement>('button', { name: /^Marking/ }).disabled).toBe(true);
    await act(async () => mark());
    expect(await screen.findByText(/^1 of 5 rounds passed/)).toBeTruthy();
    expect(test.submitForScore).toHaveBeenCalledOnce();
  });

  it('can be read, but not started, before the course is complete', () => {
    setup(false);
    const notice = screen.getByRole('region', { name: 'When it opens' }).textContent;
    expect(notice).toContain('passed the whole course');
    expect(notice).toContain('12 of 80');
    expect(notice).toContain('2 of 22');
    expect(screen.getAllByText('Locked')).toHaveLength(5);
    expect(screen.queryByRole('button', { name: 'Start' })).toBeNull();
  });

  it('does not listen before the learner is ready', async () => {
    const test = setup();
    window.localStorage.setItem('vibely.voice-chat.mode', 'free');
    fireEvent.click(screen.getAllByRole('button', { name: 'Start' })[0]!);
    await waitFor(() =>
      expect(screen.getByRole<HTMLButtonElement>('button', { name: 'I am ready' }).disabled).toBe(
        false,
      ),
    );
    expect(test.streaming).not.toHaveBeenCalled();
    await test.begin();
    await waitFor(() => expect(test.streaming).toHaveBeenCalled());
  });
});
