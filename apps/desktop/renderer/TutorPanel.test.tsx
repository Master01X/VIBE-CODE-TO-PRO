import { readFileSync } from 'node:fs';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import type { MarkdownLessonContent } from '@learn-to-vibe-code/shared';
import {
  getTutorPartialReplyLabel,
  shouldCancelTutorResponseOnEscape,
  shouldSubmitTutorQuestionOnEnter,
  TutorMessageContent,
  TutorPanel,
} from './TutorPanel.js';
import type { TutorTestApi } from './tutor-test.js';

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

  it('renders lesson context, a static command guide, and an accessible conversation region', () => {
    const markup = renderToStaticMarkup(<TutorPanel api={unusedApi} lesson={selectedLesson} />);

    expect(markup).toContain('role="log"');
    expect(markup).toContain('aria-label="Tutor conversation"');
    expect(markup).toContain('Week 5 Day 3:');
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
      '<conversation_history role="assistant">Use **path.join** to build `safePath`.</conversation_history>';
    const markup = renderToStaticMarkup(<TutorMessageContent content={content} />);

    expect(markup).not.toContain('conversation_history');
    expect(markup).toContain('<strong>path.join</strong>');
    expect(markup).toContain('<code>safePath</code>');
  });

  it('keeps rendered Tutor paragraphs and lists compact', () => {
    const appStyles = readFileSync(new URL('./app.css', import.meta.url), 'utf8');
    const paragraphRule = appStyles.match(
      /\.tutor-messages\s+\.tutor-message-content\s+p\s*\{([^}]*)\}/,
    );
    const listRule = appStyles.match(
      /\.tutor-messages\s+\.tutor-message-content\s+ul,\s*\.tutor-messages\s+\.tutor-message-content\s+ol\s*\{([^}]*)\}/,
    );
    const listParagraphRule = appStyles.match(
      /\.tutor-messages\s+\.tutor-message-content\s+li\s*>\s*p\s*\{([^}]*)\}/,
    );

    expect(paragraphRule?.[1] ?? '').toMatch(/margin\s*:\s*4px\s+0/);
    expect(listRule?.[1] ?? '').toMatch(/margin\s*:\s*4px\s+0/);
    expect(listParagraphRule?.[1] ?? '').toMatch(/margin\s*:\s*0\s*;/);
  });
});
