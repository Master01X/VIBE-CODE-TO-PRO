// @vitest-environment jsdom
import { useState } from 'react';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import type { SpecPackContent } from '@learn-to-vibe-code/shared';
import { ClientInterviewTool } from './ClientInterviewTool.js';
import { clientResult } from './review-own-flows.js';

const content = (session: Record<string, string>): SpecPackContent => ({
  projectName: 'Plant Pal',
  toolSessions: {
    'client-interview': session,
    'tutor-interview': { scoreResponse: '', scoreSubmission: '' },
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
});

let saved: Record<string, string> = {};
const Harness = ({ tutorPassed = false }: { tutorPassed?: boolean }) => {
  const [session, setSession] = useState<Record<string, string>>({});
  saved = session;
  return (
    <ClientInterviewTool
      content={content(session)}
      tutorApi={{} as never}
      tutorPassed={tutorPassed}
      clientDisabledReason="Pass the Tutor interview and make any requested corrections before continuing."
      onChangeToolField={(_toolId, field, value) =>
        setSession((current) => ({ ...current, [field]: value }))
      }
      onChangeOutput={() => undefined}
      onChangeProjectName={() => undefined}
    />
  );
};

afterEach(() => cleanup());

describe('ClientInterviewTool', () => {
  it('disables the profile until Tutor passes and saves plan/result', () => {
    render(<Harness />);
    expect(
      screen
        .getByRole('textbox', { name: 'Client profile for interview simulation' })
        .matches(':disabled'),
    ).toBe(true);
    cleanup();
    render(<Harness tutorPassed />);
    fireEvent.change(
      screen.getByRole('textbox', { name: 'Client profile for interview simulation' }),
      {
        target: { value: 'A cafe owner who handles 200 orders a week.' },
      },
    );
    expect(saved.profile).toBe('A cafe owner who handles 200 orders a week.');
    expect(saved.result).toBe(clientResult({ ...saved }));
  });
});
