// @vitest-environment jsdom

import { renderToStaticMarkup } from 'react-dom/server';
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  IPC_SCHEMA_VERSION,
  SAFE_AI_ERROR_MESSAGES,
  type IpcEventPayload,
  type IpcRequest,
  type IpcResponse,
  type MarkdownLessonContent,
  type TutorMessage,
  type TutorStreamEvent,
} from '@learn-to-vibe-code/shared';
import {
  getTutorPartialReplyLabel,
  shouldCancelTutorResponseOnEscape,
  shouldSubmitTutorQuestionOnEnter,
  TutorMessageContent,
  TutorPanel,
} from './TutorPanel.js';
import type { TutorTestApi } from './tutor-test.js';

type TutorStreamListener = Parameters<TutorTestApi['onTutorStream']>[0];
type TutorAssistantMessage = Omit<TutorMessage, 'role'> & { readonly role: 'assistant' };

const scrollLayoutProperties = ['scrollHeight', 'clientHeight', 'scrollTop'] as const;
const originalScrollLayout = new Map(
  scrollLayoutProperties.map((property) => [
    property,
    Object.getOwnPropertyDescriptor(HTMLElement.prototype, property),
  ]),
);
const scrollTops = new WeakMap<HTMLElement, number>();

const createFakeApi = () => {
  const listeners: TutorStreamListener[] = [];
  const sendTutorMessage = vi.fn(
    async (request: IpcRequest<'tutor:send'>): Promise<IpcResponse<'tutor:send'>> => ({
      schemaVersion: IPC_SCHEMA_VERSION,
      payload: { requestId: request.payload.requestId },
    }),
  );
  const cancelTutorRequest = vi.fn(
    async (request: IpcRequest<'tutor:cancel'>): Promise<IpcResponse<'tutor:cancel'>> => ({
      schemaVersion: IPC_SCHEMA_VERSION,
      payload: { requestId: request.payload.requestId, cancelled: true },
    }),
  );
  const onTutorStream = vi.fn((listener: TutorStreamListener) => {
    listeners.push(listener);
    return () => {
      const index = listeners.indexOf(listener);
      if (index >= 0) listeners.splice(index, 1);
    };
  });
  const api: TutorTestApi = { sendTutorMessage, cancelTutorRequest, onTutorStream };

  return {
    api,
    sendTutorMessage,
    cancelTutorRequest,
    emit: (event: TutorStreamEvent) => {
      const envelope: IpcEventPayload<'tutor:stream'> = {
        schemaVersion: IPC_SCHEMA_VERSION,
        payload: event,
      };
      for (const listener of listeners) listener(envelope);
    },
  };
};

const setTutorLogMetrics = (log: HTMLElement, scrollTop: number): void => {
  Object.defineProperties(log, {
    scrollHeight: { configurable: true, value: 500 },
    clientHeight: { configurable: true, value: 100 },
    scrollTop: { configurable: true, writable: true, value: scrollTop },
  });
};

const currentRequestId = (
  sendTutorMessage: ReturnType<typeof createFakeApi>['sendTutorMessage'],
): string => {
  const request = sendTutorMessage.mock.calls.at(-1)?.[0];
  if (request === undefined) throw new Error('Expected a Tutor request.');
  return request.payload.requestId;
};

const submitAndScrollUp = async (
  harness: ReturnType<typeof createFakeApi>,
  log: HTMLElement,
): Promise<string> => {
  await submitQuestion('Explain path.join.');
  const requestId = currentRequestId(harness.sendTutorMessage);
  setTutorLogMetrics(log, 120);
  fireEvent.scroll(log);
  return requestId;
};

const tutorReply = (requestId: string, content: string): TutorAssistantMessage => ({
  id: requestId,
  role: 'assistant',
  mode: 'coach',
  content,
  createdAt: '2026-12-01T00:00:00.000Z',
});

const submitQuestion = async (content: string): Promise<void> => {
  const textarea = screen.getByRole('textbox', { name: 'Message the Tutor' });
  const form = textarea.closest('form');
  if (form === null) throw new Error('Expected the Tutor question form.');
  fireEvent.change(textarea, { target: { value: content } });
  await act(async () => {
    fireEvent.submit(form);
    await Promise.resolve();
  });
};

beforeEach(() => {
  Object.defineProperties(HTMLElement.prototype, {
    scrollHeight: {
      configurable: true,
      get() {
        return this.classList.contains('tutor-messages') ? 500 : 0;
      },
    },
    clientHeight: {
      configurable: true,
      get() {
        return this.classList.contains('tutor-messages') ? 100 : 0;
      },
    },
    scrollTop: {
      configurable: true,
      get() {
        return scrollTops.get(this) ?? 0;
      },
      set(value: number) {
        scrollTops.set(this, value);
      },
    },
  });
});

afterEach(() => {
  cleanup();
  localStorage.clear();
  for (const property of scrollLayoutProperties) {
    const descriptor = originalScrollLayout.get(property);
    if (descriptor === undefined) {
      Reflect.deleteProperty(HTMLElement.prototype, property);
    } else {
      Object.defineProperty(HTMLElement.prototype, property, descriptor);
    }
  }
});

const unusedApi: TutorTestApi = {
  sendTutorMessage: async () => {
    throw new Error('Unexpected Tutor API call.');
  },
  cancelTutorRequest: async () => {
    throw new Error('Unexpected Tutor API call.');
  },
  onTutorStream: () => () => {},
};

describe('Tutor test panel', () => {
  const selectedLesson: MarkdownLessonContent = {
    id: 'week-5-day-3',
    week: 5,
    day: 3,
    title: 'The Anatomy of an Excellent Prompt',
    estimatedMinutes: 90,
    learningObjectives: ['Write clear, testable prompts.'],
    sections: [
      {
        id: 'main-lesson',
        kind: 'lesson',
        title: 'Prompt anatomy',
        markdown: 'Write a clear prompt.',
      },
    ],
  };

  it('sends on Enter but preserves newlines with Shift+Enter', () => {
    expect(shouldSubmitTutorQuestionOnEnter('Enter', false)).toBe(true);
    expect(shouldSubmitTutorQuestionOnEnter('Enter', true)).toBe(false);
    expect(shouldSubmitTutorQuestionOnEnter('Escape', false)).toBe(false);
  });

  it('cancels a busy Tutor response on Escape only', () => {
    expect(shouldCancelTutorResponseOnEscape('Escape', 'sending')).toBe(true);
    expect(shouldCancelTutorResponseOnEscape('Escape', 'streaming')).toBe(true);
    expect(shouldCancelTutorResponseOnEscape('Escape', 'cancelling')).toBe(false);
    expect(shouldCancelTutorResponseOnEscape('Escape', 'idle')).toBe(false);
    expect(shouldCancelTutorResponseOnEscape('Enter', 'streaming')).toBe(false);
  });

  it('labels cancelled partial replies as stopped', () => {
    expect(getTutorPartialReplyLabel('cancelled')).toBe('Stopped reply (partial)');
    expect(getTutorPartialReplyLabel('streaming')).toBe('Tutor response in progress');
  });

  it('keeps the saved-history note within the Tutor pane layout', () => {
    const markup = renderToStaticMarkup(<TutorPanel api={unusedApi} lesson={selectedLesson} />);
    expect(markup).toContain('class="sm mu tutor-history-note"');
    expect(markup).toContain('This conversation is saved on this device for this lesson.');
  });

  it('sends then done renders the reply and transitions from loading to success', async () => {
    const harness = createFakeApi();
    render(<TutorPanel api={harness.api} lesson={selectedLesson} />);
    const textarea = screen.getByRole('textbox', { name: 'Message the Tutor' });
    textarea.focus();

    await submitQuestion('Explain path.join.');
    const requestId = currentRequestId(harness.sendTutorMessage);
    expect(screen.getByRole('status').textContent).toContain('Sending question');
    expect(document.activeElement).toBe(textarea);

    await act(async () => {
      harness.emit({ type: 'chunk', requestId, chunk: 'It joins path parts.' });
    });
    expect(screen.getByRole('status').textContent).toContain('Tutor is responding');

    await act(async () => {
      harness.emit({
        type: 'done',
        requestId,
        message: tutorReply(requestId, 'It joins path parts.'),
      });
    });
    expect(screen.getByLabelText('Tutor message').textContent).toBe('It joins path parts.');
    expect(screen.getByRole('status').textContent).toBe('Tutor reply complete.');
    expect(document.activeElement).toBe(textarea);
  });

  it('send then error shows an alert, clears partial text, and leaves input enabled without retry', async () => {
    const harness = createFakeApi();
    render(<TutorPanel api={harness.api} lesson={selectedLesson} />);
    const textarea = screen.getByRole('textbox', { name: 'Message the Tutor' });
    await submitQuestion('Explain path.join.');
    const requestId = currentRequestId(harness.sendTutorMessage);

    await act(async () => {
      harness.emit({ type: 'chunk', requestId, chunk: 'Partial reply.' });
    });
    await act(async () => {
      harness.emit({
        type: 'error',
        requestId,
        error: {
          code: 'provider_error',
          message: SAFE_AI_ERROR_MESSAGES.provider_error,
        },
      });
    });

    expect(screen.getByRole('alert').textContent).toBe(SAFE_AI_ERROR_MESSAGES.provider_error);
    expect(screen.queryByLabelText('Tutor response in progress')).toBeNull();
    expect(textarea.hasAttribute('disabled')).toBe(false);
    expect(textarea.hasAttribute('readonly')).toBe(false);
    expect(harness.sendTutorMessage).toHaveBeenCalledTimes(1);
  });

  it('cancel then late chunk does not add text and the partial reply is labelled stopped', async () => {
    const harness = createFakeApi();
    render(<TutorPanel api={harness.api} lesson={selectedLesson} />);
    const textarea = screen.getByRole('textbox', { name: 'Message the Tutor' });
    await submitQuestion('Explain path.join.');
    const requestId = currentRequestId(harness.sendTutorMessage);

    await act(async () => {
      harness.emit({ type: 'chunk', requestId, chunk: 'Partial reply.' });
    });
    await act(async () => {
      fireEvent.keyDown(textarea, { key: 'Escape' });
      await Promise.resolve();
    });

    expect(harness.cancelTutorRequest).toHaveBeenCalledTimes(1);
    expect(screen.getByRole('status').textContent).toBe('Response cancelled.');
    expect(screen.queryByLabelText('Tutor response in progress')).toBeNull();
    expect(screen.getByLabelText('Stopped reply (partial)').textContent).toBe('Partial reply.');
    expect(localStorage.getItem('learn-to-vibe-code:tutor-history:v1:week-5-day-3')).not.toContain(
      'Partial reply.',
    );

    await act(async () => {
      harness.emit({ type: 'chunk', requestId, chunk: 'Late text.' });
    });
    expect(screen.getByLabelText('Stopped reply (partial)').textContent).toBe('Partial reply.');
  });

  it('a new question clears the stopped reply before ignoring old request events', async () => {
    const harness = createFakeApi();
    render(<TutorPanel api={harness.api} lesson={selectedLesson} />);
    const textarea = screen.getByRole('textbox', { name: 'Message the Tutor' });
    await submitQuestion('First question.');
    const firstRequestId = currentRequestId(harness.sendTutorMessage);

    await act(async () => {
      harness.emit({ type: 'chunk', requestId: firstRequestId, chunk: 'Partial reply.' });
      fireEvent.keyDown(textarea, { key: 'Escape' });
      await Promise.resolve();
    });
    await submitQuestion('Second question.');
    const secondRequestId = currentRequestId(harness.sendTutorMessage);

    expect(secondRequestId).not.toBe(firstRequestId);
    expect(screen.queryByLabelText('Stopped reply (partial)')).toBeNull();
    await act(async () => {
      harness.emit({ type: 'chunk', requestId: firstRequestId, chunk: 'Late text.' });
    });
    expect(screen.queryByText('Late text.')).toBeNull();
  });

  it('resolves send after terminal success without changing the completed conversation', async () => {
    const harness = createFakeApi();
    let resolveSend: ((response: IpcResponse<'tutor:send'>) => void) | undefined;
    harness.sendTutorMessage.mockImplementation(
      () =>
        new Promise((resolve) => {
          resolveSend = resolve;
        }),
    );
    render(<TutorPanel api={harness.api} lesson={selectedLesson} />);
    await submitQuestion('Explain path.join.');
    const requestId = currentRequestId(harness.sendTutorMessage);

    await act(async () => {
      harness.emit({ type: 'done', requestId, message: tutorReply(requestId, 'Reply complete.') });
      resolveSend?.({
        schemaVersion: IPC_SCHEMA_VERSION,
        payload: { requestId },
      });
      await Promise.resolve();
    });

    expect(screen.getByLabelText('Tutor message').textContent).toBe('Reply complete.');
    expect(screen.queryByRole('alert')).toBeNull();
  });

  it('scrolls to the bottom on mount with saved history', () => {
    const history = Array.from({ length: 1 }, (_, index) => ({
      id: `saved-${index}`,
      role: 'user' as const,
      mode: 'coach' as const,
      content: `Saved history ${index}`,
      createdAt: '2026-12-01T00:00:00.000Z',
    }));
    localStorage.setItem(
      'learn-to-vibe-code:tutor-history:v1:week-5-day-3',
      JSON.stringify(history),
    );

    render(<TutorPanel api={unusedApi} lesson={selectedLesson} />);
    const log = screen.getByRole('log');

    expect(log.scrollTop).toBe(500);
    expect(log.scrollHeight).toBe(500);
    expect(log.clientHeight).toBe(100);
  });

  it('keeps the scrolled-up position when a reply arrives', async () => {
    const harness = createFakeApi();
    render(<TutorPanel api={harness.api} lesson={selectedLesson} />);
    const log = screen.getByRole('log');
    setTutorLogMetrics(log, 120);
    fireEvent.scroll(log);

    await submitQuestion('Explain path.join.');
    const requestId = currentRequestId(harness.sendTutorMessage);
    setTutorLogMetrics(log, 120);
    fireEvent.scroll(log);

    await act(async () => {
      harness.emit({ type: 'done', requestId, message: tutorReply(requestId, 'Reply complete.') });
    });

    expect(log.scrollTop).toBe(120);
  });

  it('follows replies and streaming chunks while near the bottom', async () => {
    const harness = createFakeApi();
    render(<TutorPanel api={harness.api} lesson={selectedLesson} />);
    const log = screen.getByRole('log');
    setTutorLogMetrics(log, 340);
    fireEvent.scroll(log);

    await submitQuestion('Explain path.join.');
    const requestId = currentRequestId(harness.sendTutorMessage);
    setTutorLogMetrics(log, 340);
    fireEvent.scroll(log);
    await act(async () => {
      harness.emit({ type: 'chunk', requestId, chunk: 'First chunk.' });
    });
    expect(log.scrollTop).toBe(500);

    await act(async () => {
      harness.emit({ type: 'chunk', requestId, chunk: ' Second chunk.' });
    });
    expect(log.scrollTop).toBe(500);
    setTutorLogMetrics(log, 340);
    fireEvent.scroll(log);
    await act(async () => {
      harness.emit({ type: 'done', requestId, message: tutorReply(requestId, 'Reply complete.') });
    });
    expect(log.scrollTop).toBe(500);
  });

  it('scrolls to the bottom on send after the learner has scrolled up', async () => {
    const harness = createFakeApi();
    render(<TutorPanel api={harness.api} lesson={selectedLesson} />);
    const log = screen.getByRole('log');
    setTutorLogMetrics(log, 120);
    fireEvent.scroll(log);

    await submitQuestion('Explain path.join.');

    expect(log.scrollTop).toBe(500);
  });

  it('scrolls to the bottom for a local help response sent while scrolled up', async () => {
    const harness = createFakeApi();
    render(<TutorPanel api={harness.api} lesson={selectedLesson} />);
    const log = screen.getByRole('log');
    setTutorLogMetrics(log, 120);
    fireEvent.scroll(log);

    await submitQuestion('/help');

    expect(log.scrollTop).toBe(500);
    expect(screen.getByText(/Commands:/)).toBeTruthy();
    expect(harness.sendTutorMessage).not.toHaveBeenCalled();
  });

  it('scrolls to the bottom for an unknown local command response', async () => {
    const harness = createFakeApi();
    render(<TutorPanel api={harness.api} lesson={selectedLesson} />);
    const log = screen.getByRole('log');
    setTutorLogMetrics(log, 120);
    fireEvent.scroll(log);

    await submitQuestion('/not-a-command');

    expect(log.scrollTop).toBe(500);
    expect(screen.getByText(/do not recognize that command/)).toBeTruthy();
    expect(harness.sendTutorMessage).not.toHaveBeenCalled();
  });

  it('shows the jump button when a reply arrives while scrolled up', async () => {
    const harness = createFakeApi();
    render(<TutorPanel api={harness.api} lesson={selectedLesson} />);
    const log = screen.getByRole('log');
    expect(screen.queryByRole('button', { name: 'Jump to latest tutor reply' })).toBeNull();
    const requestId = await submitAndScrollUp(harness, log);

    await act(async () => {
      harness.emit({ type: 'done', requestId, message: tutorReply(requestId, 'Reply complete.') });
    });

    expect(log.scrollTop).toBe(120);
    expect(screen.getByRole('button', { name: 'Jump to latest tutor reply' }).textContent).toBe(
      'New reply ↓',
    );
  });

  it('shows one jump button while chunks stream and preserves the same button element', async () => {
    const harness = createFakeApi();
    render(<TutorPanel api={harness.api} lesson={selectedLesson} />);
    const requestId = await submitAndScrollUp(harness, screen.getByRole('log'));

    await act(async () => {
      harness.emit({ type: 'chunk', requestId, chunk: 'First chunk.' });
    });
    const button = screen.getByRole('button', { name: 'Jump to latest tutor reply' });
    await act(async () => {
      harness.emit({ type: 'chunk', requestId, chunk: 'Second chunk.' });
    });

    expect(screen.getAllByRole('button', { name: 'Jump to latest tutor reply' })).toHaveLength(1);
    expect(screen.getByRole('button', { name: 'Jump to latest tutor reply' })).toBe(button);
  });

  it('clicking the jump button scrolls to latest, hides it, and does not steal input focus', async () => {
    const harness = createFakeApi();
    render(<TutorPanel api={harness.api} lesson={selectedLesson} />);
    const log = screen.getByRole('log');
    const textarea = screen.getByRole('textbox', { name: 'Message the Tutor' });
    const requestId = await submitAndScrollUp(harness, log);
    await act(async () => {
      harness.emit({ type: 'done', requestId, message: tutorReply(requestId, 'Reply complete.') });
    });

    const button = screen.getByRole('button', { name: 'Jump to latest tutor reply' });
    expect(button.tagName).toBe('BUTTON');
    expect(button.tabIndex).toBe(0);
    textarea.focus();
    const mouseDown = new MouseEvent('mousedown', { bubbles: true, cancelable: true });
    button.dispatchEvent(mouseDown);
    fireEvent.click(button);

    expect(mouseDown.defaultPrevented).toBe(true);
    expect(log.scrollTop).toBe(500);
    expect(screen.queryByRole('button', { name: 'Jump to latest tutor reply' })).toBeNull();
    expect(document.activeElement).toBe(textarea);
  });

  it.each([
    ['Enter', 'Enter'],
    ['Space', ' '],
  ])('supports keyboard activation with %s', async (_name, key) => {
    const harness = createFakeApi();
    render(<TutorPanel api={harness.api} lesson={selectedLesson} />);
    const log = screen.getByRole('log');
    const requestId = await submitAndScrollUp(harness, log);
    await act(async () => {
      harness.emit({ type: 'done', requestId, message: tutorReply(requestId, 'Reply complete.') });
    });
    const button = screen.getByRole('button', { name: 'Jump to latest tutor reply' });
    const textarea = screen.getByRole('textbox', { name: 'Message the Tutor' });
    button.focus();
    expect(document.activeElement).toBe(button);

    fireEvent.keyDown(button, { key });
    if (key === ' ') fireEvent.keyUp(button, { key });
    fireEvent.click(button);

    expect(log.scrollTop).toBe(500);
    expect(screen.queryByRole('button', { name: 'Jump to latest tutor reply' })).toBeNull();
    expect(document.activeElement).not.toBe(textarea);
  });

  it('hides the jump button when the learner scrolls to the bottom', async () => {
    const harness = createFakeApi();
    render(<TutorPanel api={harness.api} lesson={selectedLesson} />);
    const log = screen.getByRole('log');
    const requestId = await submitAndScrollUp(harness, log);
    await act(async () => {
      harness.emit({ type: 'done', requestId, message: tutorReply(requestId, 'Reply complete.') });
    });
    expect(screen.getByRole('button', { name: 'Jump to latest tutor reply' })).toBeTruthy();

    setTutorLogMetrics(log, 400);
    fireEvent.scroll(log);

    expect(screen.queryByRole('button', { name: 'Jump to latest tutor reply' })).toBeNull();
  });

  it('does not show the jump button when a reply arrives near the bottom', async () => {
    const harness = createFakeApi();
    render(<TutorPanel api={harness.api} lesson={selectedLesson} />);
    const log = screen.getByRole('log');
    await submitQuestion('Explain path.join.');
    const requestId = currentRequestId(harness.sendTutorMessage);
    setTutorLogMetrics(log, 340);
    fireEvent.scroll(log);

    await act(async () => {
      harness.emit({ type: 'done', requestId, message: tutorReply(requestId, 'Reply complete.') });
    });

    expect(log.scrollTop).toBe(500);
    expect(screen.queryByRole('button', { name: 'Jump to latest tutor reply' })).toBeNull();
  });

  it('hides the jump button when the learner sends a new question', async () => {
    const harness = createFakeApi();
    render(<TutorPanel api={harness.api} lesson={selectedLesson} />);
    const log = screen.getByRole('log');
    const firstRequestId = await submitAndScrollUp(harness, log);
    await act(async () => {
      harness.emit({
        type: 'done',
        requestId: firstRequestId,
        message: tutorReply(firstRequestId, 'Reply complete.'),
      });
    });
    expect(screen.getByRole('button', { name: 'Jump to latest tutor reply' })).toBeTruthy();

    await submitQuestion('A follow-up question.');

    expect(screen.queryByRole('button', { name: 'Jump to latest tutor reply' })).toBeNull();
    expect(log.scrollTop).toBe(500);
  });

  it('keeps textarea focus through scrolling and reply updates', async () => {
    const harness = createFakeApi();
    render(<TutorPanel api={harness.api} lesson={selectedLesson} />);
    const textarea = screen.getByRole('textbox', { name: 'Message the Tutor' });
    const log = screen.getByRole('log');
    setTutorLogMetrics(log, 340);
    fireEvent.scroll(log);
    textarea.focus();

    await submitQuestion('Explain path.join.');
    const requestId = currentRequestId(harness.sendTutorMessage);
    await act(async () => {
      harness.emit({ type: 'done', requestId, message: tutorReply(requestId, 'Reply complete.') });
    });

    expect(document.activeElement).toBe(textarea);
  });

  it('writes history in the same format and retains only the latest 100 messages', async () => {
    const history = Array.from({ length: 100 }, (_, index) => ({
      id: `saved-${index}`,
      role: 'user' as const,
      mode: 'coach' as const,
      content: `Saved history ${index}`,
      createdAt: '2026-12-01T00:00:00.000Z',
    }));
    localStorage.setItem(
      'learn-to-vibe-code:tutor-history:v1:week-5-day-3',
      JSON.stringify(history),
    );
    render(<TutorPanel api={unusedApi} lesson={selectedLesson} />);

    await submitQuestion('/help');

    const stored = JSON.parse(
      localStorage.getItem('learn-to-vibe-code:tutor-history:v1:week-5-day-3') ?? 'null',
    ) as TutorMessage[];
    expect(stored).toHaveLength(100);
    expect(stored[0]?.content).toBe('Saved history 2');
    expect(stored.at(-2)?.content).toBe('/help');
    expect(stored.at(-1)?.role).toBe('assistant');
    expect(Object.keys(stored[0] ?? {}).sort()).toEqual([
      'content',
      'createdAt',
      'id',
      'mode',
      'role',
    ]);
  });

  it('renders lesson context, a static command guide, and an accessible conversation region', () => {
    const markup = renderToStaticMarkup(<TutorPanel api={unusedApi} lesson={selectedLesson} />);

    expect(markup).toContain('role="log"');
    expect(markup).toContain('aria-label="Tutor conversation"');
    expect(markup).toContain('Week 9 · Day 3:');
    expect(markup).toContain('The Anatomy of an Excellent Prompt');
    expect(markup).not.toContain('Build a safe file path');
    expect(markup).not.toContain('Ask about this lesson');
    expect(markup).not.toContain('Send question');
    expect(markup).toContain('Press Enter to send');
    expect(markup).toContain('Shift+Enter for a new line');
    expect(markup).toContain('tutor-empty-prompt');
    expect(markup).toContain('placeholder="Ask the Tutor or type / for commands"');
    expect(markup).toContain('role="list" aria-label="Available Tutor commands"');
    expect(markup).toContain('role="listitem"');
    expect(markup).not.toMatch(/<button[^>]*tutor-command/);
    expect(markup).not.toContain('Cancel response');
    expect(markup).not.toContain('tutor-question-actions');
    for (const command of ['/hint', '/example', '/quiz', '/review', '/reset', '/help']) {
      expect(markup).toContain(command);
    }
    expect(markup).not.toContain('rubric');
  });

  it('renders Tutor guidance without exposing prompt-envelope tags or raw Markdown markers', () => {
    const content =
      '<conversation_history role="assistant">Use **path.join** to build `safePath`; use <button> for actions.</conversation_history>';
    const markup = renderToStaticMarkup(<TutorMessageContent content={content} />);

    expect(markup).not.toContain('conversation_history');
    expect(markup).toContain('<strong>path.join</strong>');
    expect(markup).toContain('<code>safePath</code>');
    expect(markup).toContain('&lt;button&gt; for actions.');
  });

  it.each([
    [
      'named entities',
      '&lt;conversation_history role=&quot;assistant&quot;&gt;Save it.&lt;/conversation_history&gt;',
    ],
    [
      'numeric entities',
      '&#60;conversation_history role="assistant"&#62;Save it.&#60;/conversation_history&#62;',
    ],
    ['hex entities', '&#x3C;learner_message&#x3E;Save it.&#x3C;/learner_message&#x3E;'],
  ])('removes prompt-envelope tags the model echoes as %s', (_label, content) => {
    const markup = renderToStaticMarkup(<TutorMessageContent content={content} />);

    expect(markup).not.toMatch(/conversation_history|learner_message/);
    expect(markup).toContain('Save it.');
  });
});
