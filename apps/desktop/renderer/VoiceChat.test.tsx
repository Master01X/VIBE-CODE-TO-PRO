// @vitest-environment jsdom
import { readFileSync } from 'node:fs';
import { act, cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  IPC_SCHEMA_VERSION,
  SAFE_AI_ERROR_MESSAGES,
  type LessonAudioStatus,
  type MarkdownLessonContent,
  type TutorStreamEvent,
} from '@learn-to-vibe-code/shared';
import type { TutorTestApi } from './tutor-test.js';
import type { VoiceMode } from './voice-mode.js';
import { VoiceScreen, type VoiceChatApi, type VoiceSize } from './VoiceChat.js';
import {
  hasSpeech,
  LESSON_READING_EVENT,
  type ReplyPlayerOptions,
  type VoiceAudio,
} from './voice-audio.js';

const lesson = {
  id: 'week-1-day-1',
  week: 1,
  day: 1,
  title: 'First steps',
  learningObjectives: ['Write a goal'],
  sections: [{ id: 'a', kind: 'lesson', title: 'Goals', markdown: 'A goal can be checked.' }],
} as unknown as MarkdownLessonContent;
const envelope = <T,>(payload: T) => ({ schemaVersion: IPC_SCHEMA_VERSION, payload });
const speech = new Float32Array(16_000).fill(0.2);

let now = 0;
beforeEach(() => {
  now = 0;
  vi.spyOn(performance, 'now').mockImplementation(() => now);
  window.localStorage.clear();
});
afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

const setup = (options?: {
  readonly state?: LessonAudioStatus['state'];
  readonly heard?: string;
  readonly samples?: Float32Array<ArrayBuffer>;
  readonly microphone?: Error;
  readonly mode?: VoiceMode;
  readonly lesson?: MarkdownLessonContent;
}) => {
  window.localStorage.setItem('vibely.voice-chat.mode', options?.mode ?? 'hold');
  const modelStatus: LessonAudioStatus = {
    state: options?.state ?? 'ready',
    downloadedBytes: 0,
    totalBytes: 67_000_000,
    error: null,
  };
  const voiceApi = {
    getVoiceChatStatus: vi.fn(async () => envelope(modelStatus)),
    downloadVoiceChat: vi.fn(async () => envelope(modelStatus)),
    cancelVoiceChatDownload: vi.fn(async () => envelope(modelStatus)),
    warmVoiceChat: vi.fn(async () => envelope({ ready: true as const })),
    transcribeSpeech: vi.fn(async () =>
      envelope({ text: options?.heard ?? 'What is a good prompt?' }),
    ),
    // The test sound says how much it is like speech.
    hearSpeech: vi.fn<VoiceChatApi['hearSpeech']>(async ({ payload: { samples } }) =>
      envelope({
        scores: Array.from({ length: samples.length / 512 }, (_, index) => samples[index * 512]!),
      }),
    ),
    hasFinishedSpeaking: vi.fn(async () => envelope({ score: 0.9 })),
    speakReply: vi.fn(async () => envelope({ wav: new Uint8Array() })),
  } satisfies VoiceChatApi;
  let hearSound: ((samples: Float32Array) => void) | null = null;
  const microphone = {
    start: vi.fn(),
    stop: vi.fn(async () => options?.samples ?? speech),
    stream: vi.fn(async (onSound: (samples: Float32Array) => void) => {
      hearSound = onSound;
      return () => {
        hearSound = null;
      };
    }),
    level: () => 0.5,
    close: vi.fn(),
  };
  const players: {
    options: ReplyPlayerOptions;
    said: string[];
    stop: ReturnType<typeof vi.fn>;
    pause: ReturnType<typeof vi.fn>;
    resume: ReturnType<typeof vi.fn>;
  }[] = [];
  const finish = vi.fn();
  const voiceAudio: VoiceAudio = {
    openMicrophone: vi.fn(async () => {
      if (options?.microphone) throw options.microphone;
      return microphone;
    }),
    createPlayer: (playerOptions) => {
      const player = {
        options: playerOptions,
        said: [] as string[],
        stop: vi.fn(),
        pause: vi.fn(),
        resume: vi.fn(),
      };
      players.push(player);
      return {
        say: (text) => {
          player.said.push(text);
          playerOptions.onStart();
          playerOptions.onSentence(text);
        },
        finish,
        stop: player.stop,
        pause: player.pause,
        resume: player.resume,
        soften: () => undefined,
      };
    },
  };
  const listeners = new Set<Parameters<TutorTestApi['onTutorStream']>[0]>();
  const api = {
    sendTutorMessage: vi.fn<TutorTestApi['sendTutorMessage']>(async ({ payload }) =>
      envelope({ requestId: payload.requestId }),
    ),
    cancelTutorRequest: vi.fn<TutorTestApi['cancelTutorRequest']>(async ({ payload }) =>
      envelope({ requestId: payload.requestId, cancelled: true }),
    ),
    onTutorStream: (listener) => {
      listeners.add(listener);
      return () => void listeners.delete(listener);
    },
  } satisfies TutorTestApi;
  const onClose = vi.fn();
  const onResize = vi.fn();
  const onCopyToNotes = vi.fn();
  const element = (open: boolean, size: VoiceSize = 'full') => (
    <VoiceScreen
      open={open}
      size={size}
      onResize={onResize}
      onCopyToNotes={onCopyToNotes}
      api={voiceApi}
      tutorApi={api}
      lesson={options?.lesson ?? lesson}
      audio={voiceAudio}
      onClose={onClose}
    />
  );
  const view = render(element(true));
  const show = (open: boolean, size?: VoiceSize) => view.rerender(element(open, size));
  const emit = (event: TutorStreamEvent) =>
    act(() => listeners.forEach((listener) => listener(envelope(event))));
  /** Speaks for about a second, then is quiet long enough to end the turn. */
  const talkAloud = async (text: string) => {
    voiceApi.transcribeSpeech.mockResolvedValueOnce(envelope({ text }));
    for (const [score, frames] of [
      [1, 30],
      [0, 10],
    ] as const)
      await act(async () => {
        for (let index = 0; index < frames; index += 1)
          hearSound?.(new Float32Array(512).fill(score));
        await new Promise((resolve) => setTimeout(resolve, 5));
      });
  };
  const sentId = (index = 0) => api.sendTutorMessage.mock.calls[index]![0].payload.requestId;
  return {
    ...view,
    show,
    onClose,
    onResize,
    onCopyToNotes,
    voiceApi,
    voiceAudio,
    microphone,
    players,
    finish,
    api,
    emit,
    talkAloud,
    isHearing: () => hearSound !== null,
    sentId,
  };
};

const status = () => screen.getByRole('status').textContent;
const openChat = () => waitFor(() => expect(status()).toBe('Hold to talk'));
const talkButton = () => document.querySelector('.vc-talk')!;
const hold = (milliseconds: number) => {
  fireEvent.pointerDown(talkButton(), { button: 0 });
  now += milliseconds;
  fireEvent.pointerUp(talkButton());
};

describe('voice chat with the Tutor', () => {
  it('sends what was said, and speaks the reply while it arrives', async () => {
    const test = setup();
    await openChat();
    hold(2_000);
    await waitFor(() => expect(test.api.sendTutorMessage).toHaveBeenCalledOnce());
    expect(test.api.sendTutorMessage.mock.calls[0]![0].payload).toMatchObject({
      message: 'What is a good prompt?',
      spoken: true,
    });
    expect(screen.getByText('The Tutor is thinking…')).toBeTruthy();

    const requestId = test.sentId();
    test.emit({ type: 'chunk', requestId, chunk: 'Good question, it has ' });
    expect(test.players[0]!.said).toEqual(['Good question.']);
    expect(screen.getByText('The Tutor is speaking. Hold to interrupt')).toBeTruthy();
    const content = 'Good question, it has one goal. What is yours?';
    test.emit({
      type: 'done',
      requestId,
      message: {
        id: requestId,
        role: 'assistant',
        mode: 'coach',
        content,
        createdAt: '2026-12-16T00:00:00.000Z',
      },
    });
    expect(test.players[0]!.said).toEqual(['Good question.', 'it has one goal.', 'What is yours?']);
    expect(test.finish).toHaveBeenCalledOnce();
    act(() => test.players[0]!.options.onDone());
    expect(status()).toBe('Hold to talk');
  });

  it('stops and cancels the reply when the learner interrupts, then sends the new question', async () => {
    const test = setup();
    await openChat();
    hold(1_000);
    await waitFor(() => expect(test.api.sendTutorMessage).toHaveBeenCalledOnce());
    test.emit({ type: 'chunk', requestId: test.sentId(), chunk: 'Good question. And ' });
    hold(1_000);
    expect(test.players[0]!.stop).toHaveBeenCalled();
    expect(test.api.cancelTutorRequest).toHaveBeenCalledOnce();
    await waitFor(() => expect(test.api.sendTutorMessage).toHaveBeenCalledTimes(2));
  });

  it('records from one tap to the next, and by keyboard', async () => {
    const test = setup();
    await openChat();
    hold(50);
    expect(screen.getByText('Listening… let go to send')).toBeTruthy();
    expect(test.microphone.stop).not.toHaveBeenCalled();
    hold(50);
    await waitFor(() => expect(test.api.sendTutorMessage).toHaveBeenCalledOnce());
    cleanup();

    const again = setup();
    await openChat();
    fireEvent.keyDown(talkButton(), { key: ' ' });
    fireEvent.keyDown(talkButton(), { key: ' ', repeat: true });
    now += 900;
    fireEvent.keyUp(talkButton(), { key: ' ' });
    await waitFor(() => expect(again.api.sendTutorMessage).toHaveBeenCalledOnce());
    expect(again.microphone.start).toHaveBeenCalledOnce();
  });

  it('does not send silence', async () => {
    const test = setup({ samples: new Float32Array(16_000) });
    await openChat();
    hold(1_000);
    expect((await screen.findByRole('alert')).textContent).toContain('did not hear anything');
    expect(test.voiceApi.transcribeSpeech).not.toHaveBeenCalled();
    expect(test.api.sendTutorMessage).not.toHaveBeenCalled();
    expect(hasSpeech(new Float32Array(1_000).fill(0.5))).toBe(false);
    expect(hasSpeech(speech)).toBe(true);
  });

  it('says what went wrong when the Tutor fails, and can go on', async () => {
    const test = setup();
    await openChat();
    hold(1_000);
    await waitFor(() => expect(test.api.sendTutorMessage).toHaveBeenCalledOnce());
    test.emit({
      type: 'error',
      requestId: test.sentId(),
      error: { code: 'offline', message: 'x' } as never,
    });
    act(() => test.players[0]!.options.onDone());
    expect(status()).toBe('Hold to talk');
    expect(screen.getByRole('alert').textContent).toBe(SAFE_AI_ERROR_MESSAGES.offline);
    hold(1_000);
    await waitFor(() => expect(test.api.sendTutorMessage).toHaveBeenCalledTimes(2));
    expect(screen.queryByRole('alert')).toBeNull();
  });

  it('keeps the conversation apart from the message chat, and while the screen is closed', async () => {
    const test = setup();
    await openChat();
    hold(1_000);
    await waitFor(() => expect(test.api.sendTutorMessage).toHaveBeenCalledOnce());
    test.emit({ type: 'chunk', requestId: test.sentId(), chunk: 'Good question. And ' });
    test.show(false);
    expect(test.microphone.close).toHaveBeenCalledOnce();
    expect(test.players[0]!.stop).toHaveBeenCalled();
    expect(test.api.cancelTutorRequest).toHaveBeenCalledOnce();
    expect(window.localStorage.length).toBe(1);

    test.show(true);
    await openChat();
    expect(screen.getByLabelText('You said').textContent).toContain('What is a good prompt?');
    expect(screen.getByLabelText('The Tutor said').textContent).toContain('Good question.');
    expect(test.players).toHaveLength(1);
    hold(1_000);
    await waitFor(() => expect(test.api.sendTutorMessage).toHaveBeenCalledTimes(2));
    expect(test.api.sendTutorMessage.mock.calls[1]![0].payload.history).toMatchObject([
      { role: 'user', content: 'What is a good prompt?' },
      { role: 'assistant', content: 'Good question. And ' },
    ]);
  });

  it('changes size without dropping the microphone, the voice or the words', async () => {
    const test = setup();
    await openChat();
    hold(1_000);
    await waitFor(() => expect(test.api.sendTutorMessage).toHaveBeenCalledOnce());
    const requestId = test.sentId();
    test.emit({ type: 'chunk', requestId, chunk: 'Good question. And ' });
    fireEvent.click(screen.getByRole('button', { name: 'Keep reading' }));
    expect(test.onResize).toHaveBeenCalledExactlyOnceWith('bar');
    test.show(true, 'bar');
    test.emit({ type: 'chunk', requestId, chunk: 'what is yours? ' });

    expect(test.players).toHaveLength(1);
    expect(test.players[0]!.said).toEqual(['Good question.', 'And what is yours?']);
    expect(test.players[0]!.stop).not.toHaveBeenCalled();
    expect(test.microphone.close).not.toHaveBeenCalled();
    expect(test.voiceAudio.openMicrophone).toHaveBeenCalledOnce();
    expect(screen.getByText('And what is yours?')).toBeTruthy();
    fireEvent.keyDown(talkButton(), { key: 'Escape' });
    expect(test.onClose).not.toHaveBeenCalled();

    test.show(true, 'full');
    expect(screen.getByLabelText('You said')).toBeTruthy();
    expect(screen.getByText('The Tutor is speaking. Hold to interrupt')).toBeTruthy();
  });

  it('moves the bar by its handle, keeps it on screen, and puts it back', async () => {
    const test = setup();
    await openChat();
    test.show(true, 'bar');
    const bar = screen.getByLabelText('Voice conversation with the Tutor');
    const area = document.createElement('div');
    Object.defineProperty(bar, 'offsetParent', { value: area });
    area.getBoundingClientRect = () => new DOMRect(0, 0, 1016, 616);
    bar.getBoundingClientRect = () => new DOMRect(208, 408, 500, 100);
    const handle = screen.getByRole('button', { name: 'Move the voice bar' });

    fireEvent.pointerDown(handle, { button: 0, clientX: 220, clientY: 420 });
    fireEvent.pointerMove(window, { clientX: 270, clientY: 170 });
    expect(bar.style.transform).toBe('translate(-50%, -30%)');
    fireEvent.pointerMove(window, { clientX: 5_000, clientY: -5_000 });
    expect(bar.style.transform).toBe('translate(-100%, 0%)');
    fireEvent.pointerUp(window);
    fireEvent.pointerMove(window, { clientX: 220, clientY: 420 });
    expect(bar.style.transform).toBe('translate(-100%, 0%)');

    test.show(true, 'full');
    expect(bar.style.transform).toBe('');
    test.show(true, 'bar');
    expect(bar.style.transform).toBe('translate(-100%, 0%)');
    fireEvent.keyDown(screen.getByRole('button', { name: 'Move the voice bar' }), { key: 'Home' });
    expect(bar.style.transform).toBe('');
    expect(test.microphone.start).not.toHaveBeenCalled();
  });

  it('listens hands-free, and the learner only has to talk', async () => {
    const test = setup({ mode: 'free' });
    await screen.findByText('Go ahead, I’m listening');
    await waitFor(() => expect(test.isHearing()).toBe(true));
    await test.talkAloud('What is a good prompt?');
    expect(test.api.sendTutorMessage.mock.calls[0]![0].payload.message).toBe(
      'What is a good prompt?',
    );
    expect(test.microphone.start).not.toHaveBeenCalled();

    test.emit({ type: 'chunk', requestId: test.sentId(), chunk: 'Good question. It has a goal. ' });
    await test.talkAloud('Mm-hmm.');
    expect(test.players[0]!.pause).toHaveBeenCalledOnce();
    expect(test.players[0]!.resume).toHaveBeenCalledOnce();
    expect(screen.getByText('The Tutor is speaking')).toBeTruthy();
    expect(test.api.cancelTutorRequest).not.toHaveBeenCalled();

    await test.talkAloud('What kind of goal do you mean?');
    expect(test.players[0]!.stop).toHaveBeenCalled();
    expect(test.api.cancelTutorRequest).toHaveBeenCalledOnce();
    expect(test.api.sendTutorMessage).toHaveBeenCalledTimes(2);

    test.emit({ type: 'chunk', requestId: test.sentId(1), chunk: 'One you can check. ' });
    await test.talkAloud('Stop.');
    expect(screen.getByText('Go ahead, I’m listening')).toBeTruthy();
    expect(test.api.sendTutorMessage).toHaveBeenCalledTimes(2);
  });

  it('joins a question that went on after a pause', async () => {
    const test = setup({ mode: 'free' });
    await waitFor(() => expect(test.isHearing()).toBe(true));
    await test.talkAloud('I made a plan.');
    const answerWhileTalking = async () => {
      test.voiceApi.hasFinishedSpeaking.mockImplementationOnce(async () => {
        test.emit({ type: 'chunk', requestId: test.sentId(), chunk: 'Good plan. Now ' });
        return envelope({ score: 0.9 });
      });
      await test.talkAloud('But is it any good?');
    };
    await answerWhileTalking();
    expect(test.api.cancelTutorRequest).toHaveBeenCalledOnce();
    expect(test.api.sendTutorMessage.mock.calls[1]![0].payload).toMatchObject({
      message: 'I made a plan. But is it any good?',
      history: [],
    });
    expect(screen.getAllByLabelText('You said')).toHaveLength(1);
  });

  it('joins the question even when the whole answer came before it was finished', async () => {
    const test = setup({ mode: 'free' });
    await waitFor(() => expect(test.isHearing()).toBe(true));
    await test.talkAloud('I made a plan.');
    test.voiceApi.hasFinishedSpeaking.mockImplementationOnce(async () => {
      const requestId = test.sentId();
      const id = { id: requestId, createdAt: '2026-12-16T00:00:00.000Z' };
      test.emit({
        type: 'done',
        requestId,
        message: { ...id, role: 'assistant', mode: 'coach', content: 'Good plan.' },
      });
      return envelope({ score: 0.9 });
    });
    await test.talkAloud('But is it any good?');
    expect(test.api.sendTutorMessage.mock.calls[1]![0].payload).toMatchObject({
      message: 'I made a plan. But is it any good?',
      history: [],
    });
    expect(screen.queryByLabelText('The Tutor said')).toBeNull();
  });

  it('takes a short answer over the end of the Tutor’s question', async () => {
    const test = setup({ mode: 'free' });
    await waitFor(() => expect(test.isHearing()).toBe(true));
    await test.talkAloud('Quiz me.');
    const requestId = test.sentId();
    const content = 'Good idea. Are you ready?';
    const id = { id: requestId, createdAt: '2026-12-16T00:00:00.000Z' };
    test.emit({
      type: 'done',
      requestId,
      message: { ...id, role: 'assistant', mode: 'coach', content },
    });
    await test.talkAloud('Yes.');
    expect(test.api.sendTutorMessage.mock.calls[1]![0].payload.message).toBe('Yes.');
  });

  it('stops listening over the Tutor once it keeps hearing the Tutor itself', async () => {
    const test = setup({ mode: 'free' });
    await waitFor(() => expect(test.isHearing()).toBe(true));
    await test.talkAloud('Explain it.');
    test.emit({ type: 'chunk', requestId: test.sentId(), chunk: 'Good question. It has a goal. ' });
    await test.talkAloud('it has a goal');
    await test.talkAloud('good question');
    expect(screen.getByText(/talking over it is off/)).toBeTruthy();
    await test.talkAloud('it has a goal');
    expect(test.players[0]!.pause).toHaveBeenCalledTimes(2);
    expect(test.api.sendTutorMessage).toHaveBeenCalledOnce();

    fireEvent.pointerDown(screen.getByRole('button', { name: 'Stop the Tutor' }), { button: 0 });
    expect(test.players[0]!.stop).toHaveBeenCalled();
    expect(screen.getByText('Go ahead, I’m listening')).toBeTruthy();
  });

  it('turns the microphone off by the button, for a lesson read aloud, and in hold mode', async () => {
    const test = setup({ mode: 'free' });
    await waitFor(() => expect(test.isHearing()).toBe(true));
    fireEvent.pointerDown(screen.getByRole('button', { name: 'Turn the microphone off' }), {
      button: 0,
    });
    expect(test.isHearing()).toBe(false);
    expect(screen.getByText('The microphone is off')).toBeTruthy();
    fireEvent.pointerDown(screen.getByRole('button', { name: 'Turn the microphone on' }), {
      button: 0,
    });
    await waitFor(() => expect(test.isHearing()).toBe(true));
    act(() => void window.dispatchEvent(new Event(LESSON_READING_EVENT)));
    expect(test.isHearing()).toBe(false);

    fireEvent.click(screen.getByRole('button', { name: 'Hold to talk' }));
    expect(test.isHearing()).toBe(false);
    expect(window.localStorage.getItem('vibely.voice-chat.mode')).toBe('hold');
  });

  it('lets the learner explain the lesson back, and closes with a review for the notes', async () => {
    const test = setup({ mode: 'free' });
    await waitFor(() => expect(test.isHearing()).toBe(true));
    const reply = (index: number, content: string) => {
      const requestId = test.sentId(index);
      const id = { id: requestId, createdAt: '2026-12-16T00:00:00.000Z' };
      test.emit({
        type: 'done',
        requestId,
        message: { ...id, role: 'assistant', mode: 'explain-back', content },
      });
      act(() => test.players.at(-1)!.options.onDone());
    };
    await test.talkAloud('What is a goal?');
    reply(0, 'Good question, it is a result.');

    fireEvent.click(screen.getByRole('button', { name: /^Explain it back/ }));
    expect(test.players[1]!.said[0]).toBe('Okay, you are the teacher now.');
    expect(test.api.sendTutorMessage).toHaveBeenCalledOnce();
    expect(screen.queryByText('What is a goal?')).toBeNull();
    const finish = () => screen.queryByRole<HTMLButtonElement>('button', { name: 'Finish' });
    expect(finish()).toBeNull();
    act(() => test.players[1]!.options.onDone());

    await test.talkAloud('A goal is something you can check.');
    const sent = test.api.sendTutorMessage.mock.calls[1]![0].payload;
    expect(sent).toMatchObject({ mode: 'explain-back', spoken: true });
    expect(sent.workInProgress).toContain('A goal can be checked.');
    expect(sent.history).toHaveLength(1);
    reply(1, 'Right, you can check it. How?');
    expect(finish()).toBeNull();

    await test.talkAloud("I'm done.");
    expect(test.onResize).toHaveBeenLastCalledWith('full');
    expect(test.api.sendTutorMessage.mock.calls[2]![0].payload.mode).toBe('explain-back-review');
    reply(2, 'Explained well: Goals.\nMissed or unclear: The how.\nTry next: Write one.');
    const review = screen.getByRole('region', { name: 'Your review' });
    expect(review.textContent).toContain('The how.');
    expect(finish()).toBeNull();
    expect(screen.queryByText(/I have finished explaining/)).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: 'Copy to Notes' }));
    expect(test.onCopyToNotes.mock.calls[0]![0]).toContain('\n\nMissed or unclear\nThe how.');
    expect(
      screen.getByRole<HTMLButtonElement>('button', { name: 'Copied to Notes' }).disabled,
    ).toBe(true);

    // After the review the practice is over: no second Finish, said or pressed.
    await test.talkAloud('You check it by trying it.');
    expect(test.api.sendTutorMessage.mock.calls[3]![0].payload.mode).toBe('explain-back');
    reply(3, 'Right. You have explained every step. Press Finish to see how you did.');
    const log = within(screen.getByRole('log', { name: 'Spoken conversation' }));
    expect(log.queryByRole('button', { name: 'Finish' })).toBeNull();
    await test.talkAloud("I'm done.");
    expect(test.api.sendTutorMessage.mock.calls[4]![0].payload.mode).toBe('explain-back');
    expect(screen.getAllByRole('region', { name: 'Your review' })).toHaveLength(1);

    // A second attempt in the same call ends with "all done": no Finish and no second score.
    fireEvent.click(screen.getByRole('button', { name: 'Explain it again' }));
    await test.talkAloud('A goal can be checked.');
    const second = test.api.sendTutorMessage.mock.calls[5]![0].payload;
    expect(second.mode).toBe('explain-back');
    expect(second.workInProgress).toMatch(/^NO FINISH\n/);
    reply(5, 'That is it, all done. Ask me more questions or end the call. Press Finish.');
    expect(
      within(screen.getByRole('log', { name: 'Spoken conversation' })).queryByRole('button', {
        name: 'Finish',
      }),
    ).toBeNull();
    await test.talkAloud("I'm done.");
    expect(test.api.sendTutorMessage.mock.calls[6]![0].payload.mode).toBe('explain-back');

    const spokenSoFar = test.players.length;
    fireEvent.click(screen.getByRole('button', { name: 'Ask instead' }));
    expect(screen.getByText('What is a goal?')).toBeTruthy();
    expect(test.players).toHaveLength(spokenSoFar);
    // The second attempt has no review, so it goes on where it was, without a new opening.
    fireEvent.click(screen.getByRole('button', { name: /^Explain it back/ }));
    expect(screen.queryByRole('region', { name: 'Your review' })).toBeNull();
    expect(test.players).toHaveLength(spokenSoFar);
  });

  it('drops a recording that was still being read when the learner moved on', async () => {
    const test = setup();
    await openChat();
    let hear = (): void => undefined;
    test.voiceApi.transcribeSpeech.mockImplementationOnce(async () => {
      await new Promise<void>((resolve) => (hear = resolve));
      return envelope({ text: 'What is a goal?' });
    });
    hold(2_000);
    await waitFor(() => expect(test.voiceApi.transcribeSpeech).toHaveBeenCalledOnce());
    fireEvent.click(screen.getByRole('button', { name: /^Explain it back/ }));
    await act(async () => hear());
    expect(test.api.sendTutorMessage).not.toHaveBeenCalled();
    expect(screen.queryByText('What is a goal?')).toBeNull();
  });

  it('neither says nor sends back a prompt tag the Tutor copied', async () => {
    const test = setup({ mode: 'free' });
    await waitFor(() => expect(test.isHearing()).toBe(true));
    await test.talkAloud('What is it?');
    const requestId = test.sentId();
    const content =
      '&lt;conversation_history role="assistant"&gt;It is a tool. Try it.&lt;/conversation_history&gt;';
    for (const chunk of content.match(/.{1,9}/g)!) test.emit({ type: 'chunk', requestId, chunk });
    const id = { id: requestId, createdAt: '2026-12-16T00:00:00.000Z' };
    test.emit({
      type: 'done',
      requestId,
      message: { ...id, role: 'assistant', mode: 'coach', content },
    });
    expect(test.players.at(-1)!.said.join(' ')).toBe('It is a tool. Try it.');
    act(() => test.players.at(-1)!.options.onDone());
    await test.talkAloud('And then?');
    expect(
      JSON.stringify(test.api.sendTutorMessage.mock.calls[1]![0].payload.history),
    ).not.toContain('conversation_history');
  });

  it('lets the learner interview a client, then hear what they never asked', async () => {
    const test = setup({ mode: 'free', lesson: { ...lesson, week: 4 } });
    await waitFor(() => expect(test.isHearing()).toBe(true));
    const reply = (index: number, content: string) => {
      const requestId = test.sentId(index);
      const id = { id: requestId, createdAt: '2026-12-16T00:00:00.000Z' };
      test.emit({
        type: 'done',
        requestId,
        message: { ...id, role: 'assistant', mode: 'client-interview', content },
      });
      act(() => test.players.at(-1)!.options.onDone());
    };
    const payload = (index: number) => test.api.sendTutorMessage.mock.calls[index]![0].payload;

    fireEvent.click(screen.getByRole('button', { name: /^Client interview/ }));
    const card = () => screen.getByRole('region', { name: 'Your client' }).textContent;
    expect(card()).toContain('Dan');
    expect(status()).toBe('Dan is speaking');
    for (const name of ['Ravi', 'Victor', 'Yusuf', 'Marcus']) {
      fireEvent.click(screen.getByRole('button', { name: 'Another client' }));
      expect(card()).toContain(name);
    }
    act(() => test.players.at(-1)!.options.onDone());

    for (const index of [0, 1, 2, 3]) {
      await test.talkAloud('How does it work today?');
      expect(payload(index)).toMatchObject({ mode: 'client-interview', spoken: true });
      expect(payload(index).workInProgress!.includes('RIGHT NOW')).toBe(index === 3);
      reply(index, 'Well, it is all in a chat.');
    }
    expect(screen.queryByRole('button', { name: 'Another client' })).toBeNull();
    expect(screen.getAllByLabelText('Marcus said')).toHaveLength(5);
    expect(screen.queryByText('Everything Marcus knew')).toBeNull();

    fireEvent.click(screen.getByRole('button', { name: 'Finish' }));
    expect(payload(4).mode).toBe('client-interview-review');
    expect(status()).toBe('The Tutor is thinking…');
    reply(
      4,
      'You found out: The chat.\nYou never asked: Who.\nBest question: Today.\nAsk differently: Why?',
    );
    expect(screen.getByRole('region', { name: 'Your review' }).textContent).toContain('Who.');
    expect(screen.getByText('Everything Marcus knew')).toBeTruthy();
    expect(screen.queryByText(/Press Finish when you know/)).toBeNull();
    expect(screen.getByRole<HTMLButtonElement>('button', { name: 'Finish' }).disabled).toBe(true);
    fireEvent.click(screen.getByRole('button', { name: 'Copy to Notes' }));
    expect(test.onCopyToNotes.mock.calls[0]![0]).toContain('Client interview: Marcus (');

    await test.talkAloud('What else could I ask?');
    expect(payload(5).mode).toBe('coach');
    reply(5, 'Ask about time.');
    expect(screen.getByLabelText('The Tutor said').textContent).toContain('Ask about time.');

    fireEvent.click(screen.getByRole('button', { name: 'Try another client' }));
    expect(card()).toContain('Henrik');
    expect(screen.queryByLabelText('You said')).toBeNull();
  });

  it('does not offer a client in other lessons', async () => {
    setup();
    await openChat();
    expect(screen.queryByRole('button', { name: /^Client interview/ })).toBeNull();
  });

  it('gives way when a lesson starts reading aloud', async () => {
    const test = setup();
    await openChat();
    hold(1_000);
    await waitFor(() => expect(test.api.sendTutorMessage).toHaveBeenCalledOnce());
    test.emit({ type: 'chunk', requestId: test.sentId(), chunk: 'Good question. And ' });
    act(() => void window.dispatchEvent(new Event(LESSON_READING_EVENT)));
    expect(test.players[0]!.stop).toHaveBeenCalled();
    expect(status()).toBe('Hold to talk');
    expect(test.players[0]!.said).toEqual(['Good question.']);
  });

  it('never styles a part of the screen with the name of a phase', async () => {
    // The screen carries its phase as a class, so such a part would restyle the whole screen.
    setup({ state: 'not_installed' });
    const screenBox = document.querySelector('.vc')!;
    await waitFor(() => expect(screenBox.classList.contains('vc-setup')).toBe(true));
    const css = readFileSync('apps/desktop/renderer/voice-chat.css', 'utf8');
    for (const phase of ['checking', 'setup', 'downloading', 'warming', 'ready', 'failed'])
      expect(css).not.toMatch(new RegExp(`[\\s,>]\\.vc-${phase}\\b`));
  });

  it('asks before downloading, and opens no microphone until then', async () => {
    const test = setup({ state: 'not_installed' });
    fireEvent.click(await screen.findByRole('button', { name: 'Download voice chat' }));
    expect(test.voiceApi.downloadVoiceChat).toHaveBeenCalledOnce();
    // A practice would open a conversation without a voice.
    expect(
      screen.getByRole<HTMLButtonElement>('button', { name: /^Explain it back/ }).disabled,
    ).toBe(true);
    expect(test.voiceAudio.openMicrophone).not.toHaveBeenCalled();
  });

  it('explains a blocked microphone, and releases it when voice chat ends', async () => {
    setup({ microphone: new DOMException('', 'NotAllowedError') });
    expect((await screen.findByRole('alert')).textContent).toContain('Privacy & security');
    cleanup();

    const test = setup();
    await openChat();
    fireEvent.click(screen.getByRole('button', { name: 'End talk' }));
    fireEvent.keyDown(talkButton(), { key: 'Escape' });
    expect(test.onClose).toHaveBeenCalledTimes(2);
    test.unmount();
    expect(test.microphone.close).toHaveBeenCalledOnce();
  });
});
