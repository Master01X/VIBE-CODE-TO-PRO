import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { TutorPanel } from './TutorPanel.js';
import { TUTOR_COMMANDS, TUTOR_TEST_LESSON, type TutorTestApi } from './tutor-test.js';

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
  it('renders lesson-aware modes, commands, hint count, and accessible conversation controls', () => {
    const markup = renderToStaticMarkup(<TutorPanel api={unusedApi} />);

    expect(markup).toContain('role="log"');
    expect(markup).toContain('aria-label="Tutor conversation"');
    expect(markup).toContain('Build a safe file path');
    expect(markup).toContain('Tutor mode');
    expect(markup).toContain('type="radio"');
    expect(markup).toContain('Coach');
    expect(markup).toContain('Interview');
    expect(markup).toContain('Critic');
    expect(markup).toContain('Prompt lab');
    expect(markup).toContain('Hints used');
    expect(markup).toContain('Message the Tutor');
    expect(markup).toContain('Send question');
    expect(markup).toContain('Ctrl+Enter to send');
    for (const command of TUTOR_COMMANDS) {
      expect(markup).toContain(`Insert ${command} command`);
    }
    expect(markup).not.toContain('interviewee');
    expect(markup).not.toContain('rubric');
  });

  it('renders the supplied lesson instead of the test default', () => {
    const lesson = { ...TUTOR_TEST_LESSON, title: 'Inspect a JSON response' };
    const markup = renderToStaticMarkup(<TutorPanel api={unusedApi} lesson={lesson} />);

    expect(markup).toContain('Inspect a JSON response');
    expect(markup).not.toContain('Build a safe file path');
  });
});
