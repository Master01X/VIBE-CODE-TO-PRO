import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { shouldSubmitTutorQuestionOnEnter, TutorPanel } from './TutorPanel.js';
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
  it('sends on Enter but preserves newlines with Shift+Enter', () => {
    expect(shouldSubmitTutorQuestionOnEnter('Enter', false)).toBe(true);
    expect(shouldSubmitTutorQuestionOnEnter('Enter', true)).toBe(false);
    expect(shouldSubmitTutorQuestionOnEnter('Escape', false)).toBe(false);
  });

  it('renders the lesson-scoped coach controls and accessible conversation region', () => {
    const markup = renderToStaticMarkup(<TutorPanel api={unusedApi} />);

    expect(markup).toContain('role="log"');
    expect(markup).toContain('aria-label="Tutor conversation"');
    expect(markup).toContain('Test lesson:');
    expect(markup).toContain('Build a safe file path');
    expect(markup).toContain('Ask about this lesson');
    expect(markup).not.toContain('Send question');
    expect(markup).toContain('Press Enter to send');
    expect(markup).toContain('Shift+Enter for a new line');
    expect(markup).not.toContain('rubric');
  });
});
