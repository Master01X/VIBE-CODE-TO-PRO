// @vitest-environment jsdom
import { useState } from 'react';
import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  IPC_SCHEMA_VERSION,
  SpecPackContentSchema,
  type SpecPackContent,
  type SpecPackToolId,
  type TutorStreamEvent,
} from '@learn-to-vibe-code/shared';
import { SpecPackLabPage } from './SpecPackLabPage.js';
import { LabFloat, LabSide } from './lab-side-slot.js';
import { labFor, readLabAttempts, type SpecPackLab } from './spec-pack-labs.js';
import type { ScorerTestApi } from './scorer-test.js';
import type { TutorTestApi } from './tutor-test.js';

const empty = SpecPackContentSchema.parse({
  projectName: '',
  toolSessions: {},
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

const createTutor = () => {
  const listeners = new Set<(event: { payload: TutorStreamEvent }) => void>();
  const api = {
    sendTutorMessage: vi.fn(async (request: { payload: { requestId: string } }) => ({
      schemaVersion: IPC_SCHEMA_VERSION,
      payload: { requestId: request.payload.requestId, accepted: true },
    })),
    cancelTutorRequest: vi.fn(),
    onTutorStream: vi.fn((next: (event: { payload: TutorStreamEvent }) => void) => {
      listeners.add(next);
      return () => listeners.delete(next);
    }),
  };
  const reply = (content: string) => {
    const request = api.sendTutorMessage.mock.calls.at(-1)![0].payload as { requestId: string };
    act(() =>
      listeners.forEach((listener) =>
        listener({
          payload: {
            type: 'done',
            requestId: request.requestId,
            message: {
              id: `${request.requestId}:assistant`,
              role: 'assistant',
              mode: 'coach',
              content,
              createdAt: new Date().toISOString(),
            },
          } as TutorStreamEvent,
        }),
      ),
    );
  };
  return { api: api as unknown as TutorTestApi & typeof api, reply };
};

const scoredBy = (lab: SpecPackLab, score: number) =>
  vi.fn(async (request: { payload: { requestId: string } }) => ({
    schemaVersion: IPC_SCHEMA_VERSION,
    payload: {
      status: 'scored',
      requestId: request.payload.requestId,
      score: {
        overallScore: score,
        dimensions: lab.rubric.dimensions.map((dimension) => ({
          dimensionId: dimension.id,
          score,
          evidence: 'local storage',
        })),
        strengths: ['Found the storage choice.'],
        gaps: ['Missed the styling choice.'],
        nextAction: 'Look for choices about how it looks.',
        verdict: score >= 70 ? 'pass' : 'revise',
      },
    },
  }));

let latest: SpecPackContent = empty;

/** Stands in for a real tool: one field saved to the tool's session, like the playgrounds. */
const FakeTool = ({
  toolId,
  content,
  onChange,
}: {
  toolId: SpecPackToolId;
  content: SpecPackContent;
  onChange: (toolId: SpecPackToolId, field: string, value: string) => void;
}) => (
  <textarea
    aria-label="Tool notes"
    value={content.toolSessions[toolId]?.notes ?? ''}
    onChange={(event) => onChange(toolId, 'notes', event.target.value)}
  />
);

const Harness = ({
  lab,
  tutorApi,
  scorerApi,
  initial = empty,
}: {
  lab: SpecPackLab;
  tutorApi: TutorTestApi;
  scorerApi: ScorerTestApi;
  initial?: SpecPackContent;
}) => {
  const [content, setContent] = useState(initial);
  latest = content;
  const change = (toolId: SpecPackToolId, field: string, value: string) =>
    setContent((current) => ({
      ...current,
      toolSessions: {
        ...current.toolSessions,
        [toolId]: { ...(current.toolSessions[toolId] ?? {}), [field]: value },
      },
    }));
  return (
    <SpecPackLabPage
      lab={lab}
      content={content}
      workspace={<FakeTool toolId={lab.toolId} content={content} onChange={change} />}
      tutorApi={tutorApi}
      scorerApi={scorerApi}
      onChangeToolField={change}
      areaLabel="AI foundations"
      lessonTitle="Exercise: The Assumption Hunter"
      onBackToArea={vi.fn()}
      onOpenTeachingLesson={vi.fn()}
      onReturnToLesson={vi.fn()}
    />
  );
};

afterEach(cleanup);

/** A lab without its format and cases: the plain Learn, Workspace, Review and score. */
const plainLab = (toolId: SpecPackToolId): SpecPackLab => {
  const { toolId: id, brief, turn, output, rubric } = labFor(toolId)!;
  return { toolId: id, brief, turn, rubric, ...(output ? { output } : {}) };
};

const typeInTool = (text: string) =>
  fireEvent.change(screen.getByRole('textbox', { name: 'Tool notes' }), {
    target: { value: text },
  });

describe('Spec Pack lab', () => {
  it('opens on Learn, shows the tool as the workspace, then scores the work in it', async () => {
    const lab = plainLab('assumption-hunter');
    const submitForScore = scoredBy(lab, 82);
    render(
      <Harness lab={lab} tutorApi={createTutor().api} scorerApi={{ submitForScore } as never} />,
    );

    expect(screen.queryByRole('textbox', { name: 'Tool notes' })).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: 'Open the workspace' }));
    const scoreButton = screen.getByRole('button', { name: 'Score my work' });
    expect((scoreButton as HTMLButtonElement).disabled).toBe(true);

    typeInTool('React app, local storage, no login.');
    expect((scoreButton as HTMLButtonElement).disabled).toBe(false);
    fireEvent.click(scoreButton);

    await screen.findByRole('region', { name: 'Review and score' });
    const scored = submitForScore.mock.calls[0]![0].payload as unknown as {
      submission: string;
      rubric: { id: string };
    };
    expect(scored.rubric.id).toBe('lab-assumption-hunter');
    expect(scored.submission).toContain(lab.turn.instructions);
    expect(scored.submission).toContain('notes:\nReact app, local storage, no login.');
    const session = latest.toolSessions['assumption-hunter'];
    expect(readLabAttempts(session).map((a) => a.score)).toEqual([82]);
    expect(document.querySelector('.lesson-player-title')?.textContent).toContain('Best 82');
    // The tool's own result summary is the tool's to write, not the lab's.
    expect(session?.result).toBeUndefined();
    // A fresh score is current until the work changes.
    expect(screen.queryByText(/You changed your work after this score/)).toBeNull();

    fireEvent.click(screen.getByRole('button', { name: 'Back to the workspace' }));
    typeInTool('React app, local storage, no login, Tailwind.');
    fireEvent.click(screen.getByRole('button', { name: /Review and score/ }));
    expect(screen.getByText(/You changed your work after this score/)).toBeTruthy();
  });

  it('shows a score saved with raw tool data in plain words, still as the current score', () => {
    const lab = plainLab('assumption-hunter');
    const notes = 'My work';
    const evidence =
      'flags: [ { "id": "r1", "text": "a one-page site", "question": "Which stack?" }, {';
    const response = {
      status: 'scored',
      requestId: 'c71b8bca-5df3-4f4b-8ad1-097d7aab56b5',
      score: {
        overallScore: 60,
        dimensions: lab.rubric.dimensions.map(({ id }) => ({
          dimensionId: id,
          score: 60,
          evidence,
        })),
        strengths: ['Found the storage choice.'],
        gaps: ['Missed the styling choice.'],
        nextAction: 'Look again.',
        verdict: 'revise',
      },
    };
    render(
      <Harness
        lab={lab}
        tutorApi={createTutor().api}
        scorerApi={{} as never}
        initial={{
          ...empty,
          toolSessions: {
            'assumption-hunter': {
              notes,
              labScoreResponse: JSON.stringify(response),
              labScoredWork: `notes:\n${notes}`,
            },
          },
        }}
      />,
    );
    fireEvent.click(screen.getByRole('button', { name: /Review and score/ }));
    const shown = screen.getByRole('region', { name: 'Score result' }).textContent!;
    expect(shown).toContain('- a one-page site; question: Which stack?');
    expect(shown).not.toMatch(/[[\]{}"]|flags|r1/);
    expect(screen.queryByText(/You changed your work after this score/)).toBeNull();
  });

  it('gives the Guide the work in the tool so it can coach', () => {
    const lab = plainLab('assumption-hunter');
    const tutor = createTutor();
    render(<Harness lab={lab} tutorApi={tutor.api} scorerApi={{} as never} />);
    fireEvent.click(screen.getByRole('button', { name: 'Open the workspace' }));
    typeInTool('Stored data in the browser.');

    const box = screen.getByRole('textbox', { name: 'Message: Guide conversation' });
    fireEvent.change(box, { target: { value: 'What am I missing?' } });
    fireEvent.keyDown(box, { key: 'Enter' });
    const sent = tutor.api.sendTutorMessage.mock.calls[0]![0].payload as Record<string, unknown>;
    expect(sent.mode).toBe('coach');
    expect(String(sent.workInProgress)).toContain('Stored data in the browser.');
    expect(String(sent.workInProgress)).toContain('never do the work');

    tutor.reply('Where must the data live?');
    expect(latest.toolSessions['assumption-hunter']?.labGuideConversation).toContain(
      'Where must the data live?',
    );
  });

  it('shows a tool’s side panels in the brief pane, so the tool uses the whole card', async () => {
    const lab = plainLab('assumption-hunter');
    render(
      <SpecPackLabPage
        lab={lab}
        content={empty}
        workspace={
          <LabSide>
            <p>Mission list</p>
          </LabSide>
        }
        tutorApi={createTutor().api}
        scorerApi={{} as never}
        onChangeToolField={vi.fn()}
        areaLabel="AI foundations"
        lessonTitle={null}
        onBackToArea={vi.fn()}
        onOpenTeachingLesson={vi.fn()}
        onReturnToLesson={vi.fn()}
      />,
    );
    fireEvent.click(screen.getByRole('button', { name: 'Open the workspace' }));
    expect(screen.getByText('Mission list').closest('[aria-label="Lab brief"]')).not.toBeNull();
    expect(screen.getByText('Mission list').closest('.lab-workspace')).toBeNull();
    // The brief compacts so the panel fits: You'll practise folds up.
    const brief = screen.getByRole('complementary', { name: 'Lab brief' });
    await waitFor(() => expect(brief.classList.contains('compact')).toBe(true));
    expect(brief.querySelector('details.lab-practise')?.hasAttribute('open')).toBe(false);
    fireEvent.click(screen.getByRole('button', { name: 'Back' }));
    await waitFor(() => expect(brief.classList.contains('compact')).toBe(false));
  });

  it('floats a tool’s card over the step card, and it collapses', () => {
    render(
      <SpecPackLabPage
        lab={plainLab('assumption-hunter')}
        content={empty}
        workspace={
          <LabFloat label="Your files">
            <p>File tree</p>
          </LabFloat>
        }
        tutorApi={createTutor().api}
        scorerApi={{} as never}
        onChangeToolField={vi.fn()}
        areaLabel="AI foundations"
        lessonTitle={null}
        onBackToArea={vi.fn()}
        onOpenTeachingLesson={vi.fn()}
        onReturnToLesson={vi.fn()}
      />,
    );
    fireEvent.click(screen.getByRole('button', { name: 'Open the workspace' }));
    const card = screen.getByRole('region', { name: 'Your files' });
    expect(card.closest('.lab-float-slot')).not.toBeNull();
    fireEvent.click(screen.getByRole('button', { name: 'Collapse Your files' }));
    expect(screen.queryByText('File tree')).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: 'Expand Your files' }));
    expect(screen.getByText('File tree')).toBeTruthy();
  });

  it('opens straight on the workspace when the tool already has work', () => {
    const lab = plainLab('assumption-hunter');
    const initial: SpecPackContent = {
      ...empty,
      toolSessions: { 'assumption-hunter': { notes: 'Earlier work.' } },
    };
    render(
      <Harness lab={lab} tutorApi={createTutor().api} scorerApi={{} as never} initial={initial} />,
    );
    expect((screen.getByRole('textbox', { name: 'Tool notes' }) as HTMLTextAreaElement).value).toBe(
      'Earlier work.',
    );
  });
});

describe('Spec Pack lab with cases', () => {
  it('scores against the case in play, closes it, then starts a new case clean', async () => {
    const lab = labFor('assumption-hunter')!;
    const submitForScore = scoredBy(lab, 82);
    const tutor = createTutor();
    // Finished apart from the notes: only a finished case can be filed.
    const finished = {
      ...empty,
      toolSessions: {
        'assumption-hunter': {
          flags: '[{"id":"a","question":"Which framework?"},{"id":"b","question":"Which data?"}]',
          rewrite: 'Build a to-do app for one person.',
        },
      },
    };
    render(
      <Harness
        lab={lab}
        tutorApi={tutor.api}
        scorerApi={{ submitForScore } as never}
        initial={finished}
      />,
    );

    // The format names the steps and the persona names the Guide.
    expect(screen.getByRole('button', { name: /Case brief/ })).toBeTruthy();
    expect(screen.getByText('Senior reviewer')).toBeTruthy();
    const bar = screen.getByRole('region', { name: 'Case' });
    expect(bar.textContent).toContain('Build me an app');
    expect((screen.getByRole('button', { name: /Level 2/ }) as HTMLButtonElement).disabled).toBe(
      true,
    );

    typeInTool('Flagged the framework.');
    fireEvent.click(screen.getByRole('button', { name: 'File my verdict' }));
    await screen.findByRole('region', { name: 'Review and score' });
    const scored = submitForScore.mock.calls[0]![0].payload as unknown as { submission: string };
    expect(scored.submission).toContain('Case (level 1): Build me an app.');
    expect(scored.submission).toContain('Grading key for this case');

    // The case is closed: no second verdict, and the pass opened Level 2.
    fireEvent.click(screen.getByRole('button', { name: 'Back to the workspace' }));
    expect(
      (screen.getByRole('button', { name: 'File my verdict' }) as HTMLButtonElement).disabled,
    ).toBe(true);
    expect(screen.getByText(/Case closed: start a new case/)).toBeTruthy();
    expect((screen.getByRole('button', { name: /Level 2/ }) as HTMLButtonElement).disabled).toBe(
      false,
    );

    // A new case asks first while there is work, then clears the work but keeps the record.
    fireEvent.click(screen.getByRole('button', { name: 'New case' }));
    fireEvent.click(screen.getByRole('button', { name: 'Start it' }));
    const session = latest.toolSessions['assumption-hunter']!;
    expect(session.notes).toBe('');
    expect(session.labCase).not.toBe('todo-app');
    expect(JSON.parse(session.labCaseLog!)).toHaveLength(1);
    expect(screen.getByRole('region', { name: 'Case' }).textContent).toContain(
      '1 of 8 cases solved',
    );
  });

  it('reopens a closed case once every case at the level is done, and says it is a retry', () => {
    const lab = labFor('agent-gatekeeper')!;
    const levelOne = lab.cases!.filter(({ tier }) => tier === 1);
    const initial = SpecPackContentSchema.parse({
      ...empty,
      toolSessions: {
        'agent-gatekeeper': {
          labCase: levelOne[1]!.id,
          labCaseLog: JSON.stringify(
            levelOne.map(({ id }) => ({
              caseId: id,
              tier: 1,
              score: 9,
              at: '2026-12-22T00:00:00Z',
            })),
          ),
          result: 'Filed too early.',
        },
      },
    });
    render(
      <Harness lab={lab} initial={initial} tutorApi={createTutor().api} scorerApi={{} as never} />,
    );
    expect(screen.getByText(/Case closed: start a new case/)).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'New case' }));
    expect(screen.getByText(/this is a retry: your new score counts/)).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Start it' }));
    const session = latest.toolSessions['agent-gatekeeper']!;
    expect(session.labCase).toBe(levelOne[0]!.id);
    expect(session.result).toBe('');
    expect(screen.queryByText(/Case closed: start a new case/)).toBeNull();
  });

  it('preserves only keepFields when starting a new case', () => {
    const closedLog = JSON.stringify([
      { caseId: 'todo-app', tier: 1, score: 82, at: '2026-12-08T00:00:00Z' },
    ]);
    const lab = { ...labFor('assumption-hunter')!, keepFields: ['notes'] };
    const initial = SpecPackContentSchema.parse({
      ...empty,
      toolSessions: {
        'assumption-hunter': {
          labCase: 'todo-app',
          labCaseLog: closedLog,
          labTwist: '',
          notes: 'Keep this own note',
          practiceRulings: '{"g1":"evidence"}',
        },
      },
    });
    render(
      <Harness lab={lab} initial={initial} tutorApi={createTutor().api} scorerApi={{} as never} />,
    );
    fireEvent.click(screen.getByRole('button', { name: 'New case' }));
    fireEvent.click(screen.getByRole('button', { name: 'Start it' }));
    const session = latest.toolSessions['assumption-hunter']!;
    expect(session.notes).toBe('Keep this own note');
    expect(session.practiceRulings).toBe('');
    expect(session.labCase).not.toBe('todo-app');
    expect(session.labCaseLog).toBe(closedLog);
  });

  it('shows no case bar or twist while the learner is on their own project', () => {
    const lab = { ...labFor('assumption-hunter')!, keepFields: ['notes'] };
    const at = (labMode: string) =>
      SpecPackContentSchema.parse({
        ...empty,
        toolSessions: {
          'assumption-hunter': {
            labCase: 'todo-app',
            labTwist: 'todo-app',
            labMode,
            notes: 'Mine',
            practiceRulings: '{"g1":"evidence"}',
          },
        },
      });
    const own = render(
      <Harness
        lab={lab}
        initial={at('own')}
        tutorApi={createTutor().api}
        scorerApi={{} as never}
      />,
    );
    expect(screen.queryByRole('button', { name: 'New case' })).toBeNull();
    expect(screen.queryByText('Twist')).toBeNull();
    own.unmount();
    render(
      <Harness
        lab={lab}
        initial={at('practice')}
        tutorApi={createTutor().api}
        scorerApi={{} as never}
      />,
    );
    expect(screen.getByRole('button', { name: 'New case' })).toBeTruthy();
  });

  it('tells the Guide the case but never its grading key', () => {
    const lab = labFor('assumption-hunter')!;
    const tutor = createTutor();
    render(<Harness lab={lab} tutorApi={tutor.api} scorerApi={{} as never} />);
    fireEvent.click(screen.getByRole('button', { name: 'Open the workspace' }));
    const box = screen.getByRole('textbox', { name: 'Message: Guide conversation' });
    fireEvent.change(box, { target: { value: 'hint please' } });
    fireEvent.submit(box.closest('form')!);
    const sent = JSON.stringify(tutor.api.sendTutorMessage.mock.calls[0]![0]);
    expect(sent).toContain('Build me an app');
    expect(sent).toContain('Senior reviewer');
    expect(sent).not.toContain('Planted assumptions');
  });
});
