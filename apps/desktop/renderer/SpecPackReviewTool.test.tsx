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
  const nextContent = {
    ...content,
    toolSessions: { ...content.toolSessions, 'spec-pack-review': session },
  };
  return (
    <SpecPackReviewTool
      content={nextContent}
      tutorApi={fakeApi}
      onChangeToolField={(_toolId, field, value) =>
        setSession((current) => ({ ...current, [field]: value })) as never
      }
      onChangeOutput={(outputId, value) =>
        setContent((current) => ({
          ...current,
          outputs: { ...current.outputs, [outputId]: value },
        }))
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
      target: {
        value:
          'PRD goal -> Story step -> Wireframe element -> MVP feature -> data fields -> architecture component.',
      },
    });
    fireEvent.click(within(rail).getByRole('button', { name: /Decide/ }));
    fireEvent.change(screen.getByRole('textbox', { name: 'Finding decisions' }), {
      target: {
        value: `Finding 1 (MVP list, row 3): Revise - because the flow needs it.\n${fakeKey}`,
      },
    });
    expect(screen.getByText(/Sensitive text warning/)).toBeTruthy();
  });

  it('edits an output and toggles practice with no rail', () => {
    render(<Harness />);
    expect(screen.getAllByText('8 of 8 drafted').length).toBeGreaterThan(0);
    fireEvent.click(screen.getByText('PRD', { selector: 'summary span' }));
    fireEvent.change(screen.getByRole('textbox', { name: 'PRD' }), { target: { value: '' } });
    expect(screen.getAllByText('7 of 8 drafted').length).toBeGreaterThan(0);
    fireEvent.click(screen.getByRole('button', { name: 'Practice cases' }));
    expect(screen.queryByRole('list', { name: 'Review stages' })).toBeNull();
  });

  const review = JSON.stringify([
    {
      id: 'r1',
      role: 'assistant',
      mode: 'critic',
      content: 'Review found gaps.',
      createdAt: '2026-12-11T00:00:00.000Z',
    },
  ]);
  const openFinish = () =>
    fireEvent.click(
      within(screen.getByRole('list', { name: 'Review stages' })).getByRole('button', {
        name: /Finish/,
      }),
    );
  const passButton = () =>
    screen.getByRole('button', { name: 'Complete project review' }) as HTMLButtonElement;

  it('completes the review only when every existing condition holds', () => {
    const onPass = vi.fn();
    const onExport = vi.fn();
    render(
      <Harness
        onPass={onPass}
        onExport={onExport}
        readyToPass
        hasGeneratedSummary
        initial={{ conversation: review }}
      />,
    );
    openFinish();
    expect(passButton().disabled).toBe(false);
    fireEvent.click(passButton());
    expect(onPass).toHaveBeenCalledTimes(1);
    fireEvent.click(screen.getByRole('button', { name: 'Export Markdown' }));
    expect(onExport).toHaveBeenCalledTimes(1);
  });

  it.each([
    ['no review run', {}, true, true, 'Run the cross-artifact review'],
    ['not saved yet', { conversation: review }, false, true, 'Wait for all changes to save'],
    ['no AI summary', { conversation: review }, true, false, 'Generate the AI summary'],
  ] as const)('keeps the review closed with %s', (_, initial, readyToPass, hasSummary, message) => {
    render(
      <Harness initial={initial} readyToPass={readyToPass} hasGeneratedSummary={hasSummary} />,
    );
    openFinish();
    expect(passButton().disabled).toBe(true);
    expect(screen.getAllByText(new RegExp(message)).length).toBeGreaterThan(0);
  });

  it('keeps the review closed while an output is empty', () => {
    render(<Harness initial={{ conversation: review }} />);
    fireEvent.click(screen.getByText('Schema', { selector: 'summary span' }));
    fireEvent.change(screen.getByRole('textbox', { name: 'Schema' }), { target: { value: ' ' } });
    openFinish();
    expect(passButton().disabled).toBe(true);
    expect(
      screen.getByText('Complete all eight project outputs to finish the review.'),
    ).toBeTruthy();
  });

  it('shows a saved pass and cannot pass twice', () => {
    render(<Harness initial={{ passedAt: 'saved', conversation: review }} />);
    openFinish();
    expect(screen.getByText(/Project review completion is saved/)).toBeTruthy();
    expect(
      (
        screen.getByRole('button', {
          name: 'Project review passed · Next module unlocked',
        }) as HTMLButtonElement
      ).disabled,
    ).toBe(true);
  });
});
