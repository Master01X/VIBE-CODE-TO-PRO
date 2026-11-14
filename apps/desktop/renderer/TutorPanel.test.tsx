import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { TutorPanel } from './TutorPanel.js';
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
  it('renders the lesson-scoped coach controls and accessible conversation region', () => {
    const markup = renderToStaticMarkup(<TutorPanel api={unusedApi} />);

    expect(markup).toContain('role="log"');
    expect(markup).toContain('aria-label="Tutor conversation"');
    expect(markup).toContain('Test lesson:');
    expect(markup).toContain('Build a safe file path');
    expect(markup).toContain('Ask about this lesson');
    expect(markup).toContain('Send question');
    expect(markup).toContain('Ctrl+Enter to send');
    expect(markup).not.toContain('rubric');
  });
});
