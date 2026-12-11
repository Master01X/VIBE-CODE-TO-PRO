// @vitest-environment jsdom
import { useState } from 'react';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import type { SpecPackContent } from '@learn-to-vibe-code/shared';
import { TutorInterviewTool } from './TutorInterviewTool.js';
import { tutorResult } from './review-own-flows.js';

const content = (session: Record<string, string>): SpecPackContent => ({
  projectName: 'Plant Pal',
  toolSessions: { 'tutor-interview': session },
  outputs: {
    pipelineSheet: '', prd: '', storiesAndFlow: '', mvpList: '', schemaSql: '',
    architecture: '', wireframes: '', interview: '',
  },
});

let saved: Record<string, string> = {};
const Harness = ({ initial = {} }: { initial?: Record<string, string> }) => {
  const [session, setSession] = useState(initial);
  saved = session;
  return (
    <TutorInterviewTool
      content={content(session)}
      tutorApi={{} as never}
      scorerApi={{} as never}
      tutorSubmission=""
      canScore={false}
      onChangeToolField={(_toolId, field, value) => setSession((current) => ({ ...current, [field]: value }))}
      onChangeOutput={() => undefined}
      onChangeProjectName={() => undefined}
    />
  );
};

afterEach(() => cleanup());

describe('TutorInterviewTool', () => {
  it('saves goal notes and result, switches stages, and hides the rail in practice', () => {
    render(<Harness />);
    fireEvent.change(screen.getByRole('textbox', { name: 'Goal and context notes' }), {
      target: { value: 'Goal: clarify who plants for.' },
    });
    expect(saved.goal).toBe('Goal: clarify who plants for.');
    expect(saved.result).toBe(tutorResult({ ...saved }));
    fireEvent.click(screen.getByRole('button', { name: 'Reflect' }));
    expect(screen.getByRole('textbox', { name: 'Reflect notes' })).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Practice cases' }));
    expect(saved.labMode).toBe('practice');
    expect(screen.queryByRole('list', { name: 'Interview stages' })).toBeNull();
  });
});
