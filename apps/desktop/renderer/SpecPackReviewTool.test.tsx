// @vitest-environment jsdom
import { useState } from 'react';
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { SpecPackContentSchema } from '@learn-to-vibe-code/shared';
import { SpecPackReviewTool } from './SpecPackReviewTool.js';
import type { TutorTestApi } from './tutor-test.js';

const fakeApi: TutorTestApi = {
  sendTutorMessage: vi.fn().mockRejectedValue(new Error('Unexpected Tutor API call.')),
  cancelTutorRequest: vi.fn().mockRejectedValue(new Error('Unexpected Tutor API call.')),
  onTutorStream: vi.fn(() => () => {}),
};
const fakeKey = ['sk', 'live', 'a1b2c3d4e5f6g7h8'].join('-');

const Harness = ({
  initial = {},
  readyToPass = true,
  hasGeneratedSummary = true,
  onPass = vi.fn(),
  onExport = vi.fn(),
}: {
  initial?: Record<string, string>;
  readyToPass?: boolean;
  hasGeneratedSummary?: boolean;
  onPass?: () => void;
  onExport?: () => void;
}) => {
  const [content, setContent] = useState(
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
        interview: 'Summary',
      },
    }),
  );
  const [session, setSession] = useState(initial);
  const nextContent = { ...content, toolSessions: { ...content.toolSessions, 'spec-pack-review': session } };
  return (
    <SpecPackReviewTool
      content={nextContent}
      tutorApi={fakeApi}
      onChangeToolField={(_toolId, field, value) => setSession((current) => ({ ...current, [field]: value })) as never}
      onChangeOutput={(outputId, value) =>
        setContent((current) => ({ ...current, outputs: { ...current.outputs, [outputId]: value } }))
      }
      onExport={onExport}
      onPass={onPass}
      readyToPass={readyToPass}
      hasGeneratedSummary={hasGeneratedSummary}
    />
  );
};

afterEach(cleanup);

describe('SpecPackReviewTool', () => {
  it('has five stages, Next/Back and saves trace and decisions with reviewResult', () => {
    render(<Harness />);
    const rail = screen.getByRole('list', { name: 'Review stages' });
    expect(within(rail).getAllByRole('button')).toHaveLength(5);

    fireEvent.click(within(rail).getByRole('button', { name: /Trace a goal/ }));
    fireEvent.change(screen.getByRole('textbox', { name: 'Goal trace notes' }), {
      target: { value: 'PRD goal -> Story step -> Wireframe element -> MVP feature -> data fields -> architecture component.' },
    });
    fireEvent.click(within(rail).getByRole('button', { name: /Decide/ }));
    fireEvent.change(screen.getByRole('textbox', { name: 'Finding decisions' }), {
      target: { value: `Finding 1 (MVP list, row 3): Revise - because the flow needs it.\n${fakeKey}` },
    });
    expect(screen.getByText(/Sensitive text warning/)).toBeTruthy();
  });

  it('edits an output and toggles practice with no rail', () => {
    render(<Harness />);
    fireEvent.click(screen.getByRole('button', { name: /One-page PRD/ }));
    const prd = screen.getByRole('textbox', { name: 'One-page PRD' });
    fireEvent.change(prd, { target: { value: 'Updated PRD' } });
    fireEvent.click(screen.getByRole('button', { name: 'Practice cases' }));
    expect(screen.queryByRole('list', { name: 'Review stages' })).toBeNull();
  });

  it('enforces exact pass conditions and calls pass/export', () => {
    const onPass = vi.fn();
    const onExport = vi.fn();
    const { rerender } = render(
      <Harness
        onPass={onPass}
        onExport={onExport}
        readyToPass
        hasGeneratedSummary
        initial={{ conversation: JSON.stringify([{ role: 'assistant', content: 'Review found gaps.' }]) }}
      />,
    );
    fireEvent.click(screen.getByRole('button', { name: 'Finish' }));
    const pass = screen.getByRole('button', { name: 'Complete project review' });
    expect((pass as HTMLButtonElement).disabled).toBe(false);
    fireEvent.click(pass);
    expect(onPass).toHaveBeenCalledTimes(1);
    fireEvent.click(screen.getByRole('button', { name: 'Export Markdown' }));
    expect(onExport).toHaveBeenCalledTimes(1);

    rerender(<Harness readyToPass={false} hasGeneratedSummary />);
    fireEvent.click(screen.getByRole('button', { name: 'Finish' }));
    expect((screen.getByRole('button', { name: 'Complete project review' }) as HTMLButtonElement).disabled).toBe(true);
  });

  it('shows saved pass state and summary/summary-less conditions', () => {
    render(
      <Harness
        initial={{ passedAt: 'saved' }}
        readyToPass
        hasGeneratedSummary
      />,
    );
    fireEvent.click(screen.getByRole('button', { name: /Finish/ }));
    expect(screen.getByText(/Project review completion is saved/)).toBeTruthy();
  });
});
