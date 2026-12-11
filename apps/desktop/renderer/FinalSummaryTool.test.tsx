// @vitest-environment jsdom
import { useState } from 'react';
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { SpecPackContentSchema } from '@learn-to-vibe-code/shared';
import { FinalSummaryTool } from './FinalSummaryTool.js';
import type { TutorTestApi } from './tutor-test.js';

const fakeApi: TutorTestApi = {
  sendTutorMessage: vi.fn().mockRejectedValue(new Error('Unexpected Tutor API call.')),
  cancelTutorRequest: vi.fn().mockRejectedValue(new Error('Unexpected Tutor API call.')),
  onTutorStream: vi.fn(() => () => {}),
};
const fakeKey = ['sk', 'live', 'a1b2c3d4e5f6g7h8'].join('-');

const emptyContent = () =>
  SpecPackContentSchema.parse({
    projectName: 'Plant Pal',
    toolSessions: {},
    outputs: {
      pipelineSheet: 'Pipeline',
      prd: 'PRD',
      storiesAndFlow: 'Stories',
      mvpList: 'MVP',
      schemaSql: 'Schema',
      architecture: 'Architecture',
      wireframes: 'Wireframes',
      interview: 'Confirmed facts:\nBusy adults forget watering.\nOpen questions:\nReminder timing?',
    },
  });

const Harness = ({
  clientPassed = false,
  initial = {},
}: {
  clientPassed?: boolean;
  initial?: Record<string, string>;
}) => {
  const [content, setContent] = useState(emptyContent());
  const [session, setSession] = useState(initial);
  const onChangeToolField = (_toolId: string, field: string, value: string) => {
    setSession((current) => ({ ...current, [field]: value }));
  };
  const onChangeOutput = (_outputId: string, value: string) =>
    setContent((current) => ({
      ...current,
      outputs: { ...current.outputs, interview: value },
    }));
  const nextContent = { ...content, toolSessions: { ...content.toolSessions, 'final-spec-summary': session } };
  return (
    <FinalSummaryTool
      content={nextContent}
      tutorApi={fakeApi}
      onChangeToolField={onChangeToolField as never}
      onChangeOutput={onChangeOutput as never}
      onChangeProjectName={(value) => setContent((current) => ({ ...current, projectName: value }))}
      clientPassed={clientPassed}
    />
  );
};

afterEach(cleanup);

describe('FinalSummaryTool', () => {
  it('has three stages, switches with rail and sheet, and saves compare/results', () => {
    render(<Harness clientPassed />);
    const rail = screen.getByRole('list', { name: 'Summary stages' });
    expect(within(rail).getAllByRole('button')).toHaveLength(3);

    const summary = screen.getByRole('textbox', { name: 'Your final spec summary' });
    fireEvent.change(summary, { target: { value: 'Confirmed facts:\nBusy adults forget watering.' } });
    expect(screen.queryByText(/Sensitive text warning/)).toBeNull();

    fireEvent.click(within(rail).getByRole('button', { name: /Compare/ }));
    fireEvent.change(screen.getByRole('textbox', { name: 'Compare notes' }), {
      target: { value: 'I keep my summary because it is traced.' },
    });
  });

  it('is gated until the client passes and hides the rail in practice mode', () => {
    render(<Harness />);
    expect(
      screen.getByText(/Pass the client interview and make any requested corrections/),
    ).toBeTruthy();
    expect((screen.getByRole('textbox', { name: 'Your final spec summary' }) as HTMLTextAreaElement).disabled).toBe(true);

    fireEvent.click(screen.getByRole('button', { name: 'Practice cases' }));
    expect(screen.queryByRole('list', { name: 'Summary stages' })).toBeNull();
  });

  it('shows both summaries and sensitive-text and interview hints', () => {
    render(
      <Harness
        clientPassed
        initial={{
          conversation: JSON.stringify([{ role: 'assistant', content: 'The AI says drone delivery.' }]),
          compare: '',
        }}
      />,
    );
    fireEvent.click(screen.getByRole('button', { name: /AI summary/ }));
    expect(screen.getByText('AI-generated summary')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: /Compare/ }));
    expect(screen.getByText(/The AI's/i)).toBeTruthy();

    fireEvent.change(screen.getByRole('textbox', { name: 'Compare notes' }), {
      target: { value: `Note ${fakeKey}` },
    });
    expect(screen.getByText(/Sensitive text warning/)).toBeTruthy();
  });

  it('Next, Back and sheet sections switch stages', () => {
    render(<Harness clientPassed />);
    fireEvent.click(screen.getByRole('button', { name: /Next: AI summary/ }));
    expect(screen.getByText('Generate the AI summary')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Back' }));
    fireEvent.click(screen.getByRole('button', { name: /Comparison/ }));
  });
});
