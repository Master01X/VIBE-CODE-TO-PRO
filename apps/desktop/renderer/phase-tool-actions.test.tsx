// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  IPC_SCHEMA_VERSION,
  SPEC_PACK_ARTIFACTS,
  SpecPackContentSchema,
  type IpcEventPayload,
  type PublicRubric,
  type TutorMessage,
} from '@learn-to-vibe-code/shared';
import { PhaseOneTools } from './PhaseOneTools.js';
import { PhaseTwoDeveloperTools } from './PhaseTwoDeveloperTools.js';
import { PhaseTwoLiteracyTools } from './PhaseTwoLiteracyTools.js';
import {
  PhaseThreeDataTools,
  PhaseThreeInterviewTools,
  PhaseThreePipelineTools,
  PhaseThreeStackTools,
} from './PhaseThreeTools.js';
import { PhaseFourTools } from './PhaseFourTools.js';
import { PhaseFiveTools } from './PhaseFiveTools.js';
import { PhaseSixTools } from './PhaseSixTools.js';
import type { SpecPackToolScreenProps } from './spec-pack-tool-types.js';
import type { TutorTestApi } from './tutor-test.js';
import type { ScorerTestApi } from './scorer-test.js';
import {
  buildInterviewScoreSubmission,
  CLIENT_INTERVIEW_RUBRIC,
  TUTOR_INTERVIEW_RUBRIC,
} from './SpecPackInterviewScoring.js';
import type { SpecPackContent } from '@learn-to-vibe-code/shared';

afterEach(cleanup);
beforeEach(() => localStorage.clear());

const createProps = (
  content: SpecPackContent = SpecPackContentSchema.parse({
    projectName: 'Focus Garden',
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
  }),
) => {
  const props: SpecPackToolScreenProps = {
    content,
    onChangeToolField: vi.fn(),
    onChangeOutput: vi.fn(),
    onChangeProjectName: vi.fn(),
  };
  return props;
};

const assertToolSaved = (props: SpecPackToolScreenProps, toolIds: readonly string[]): void => {
  const changedTools = new Set(
    vi.mocked(props.onChangeToolField).mock.calls.map(([toolId]) => toolId),
  );
  for (const id of toolIds) expect(changedTools).toContain(id);
};

describe('Spec Pack tool actions', () => {
  it('saves checklist, review, and manifesto changes for every Phase 1 tool', () => {
    const props = createProps();
    render(<PhaseOneTools {...props} />);

    fireEvent.click(screen.getByRole('button', { name: 'I built a to-do app' }));
    fireEvent.click(screen.getByRole('button', { name: /fast-date-utils-pro/ }));
    fireEvent.click(screen.getByRole('button', { name: 'Search the registry' }));
    fireEvent.change(screen.getByRole('textbox', { name: 'Rule 1' }), {
      target: { value: 'I review every change.' },
    });

    assertToolSaved(props, ['assumption-hunter', 'hallucination-spotter', 'manifesto-editor']);
  });

  it('runs every Phase 2 exercise as a saved local simulation', () => {
    const literacy = createProps();
    render(<PhaseTwoLiteracyTools {...literacy} />);
    const terminal = screen.getByRole('textbox', { name: 'Terminal command' });
    fireEvent.change(terminal, { target: { value: 'Get-Location' } });
    fireEvent.submit(terminal);
    fireEvent.click(screen.getByRole('button', { name: 'Send' }));
    fireEvent.click(screen.getByRole('button', { name: 'Open README.md' }));
    fireEvent.click(
      screen.getByRole('button', { name: 'Work out a basket total with tax and print it' }),
    );
    assertToolSaved(literacy, [
      'terminal-sandbox',
      'http-explorer',
      'project-structure-explorer',
      'code-reader',
    ]);

    cleanup();
    const developer = createProps();
    render(<PhaseTwoDeveloperTools {...developer} />);
    const git = screen.getByRole('textbox', { name: 'Git terminal command' });
    fireEvent.change(git, { target: { value: 'git init' } });
    fireEvent.submit(git);
    fireEvent.click(screen.getAllByRole('button', { name: 'Run' })[0]!);
    fireEvent.change(screen.getByLabelText('Your path'), { target: { value: 'data[1].name' } });
    fireEvent.click(screen.getByRole('button', { name: 'Check' }));
    assertToolSaved(developer, ['git-playground', 'debug-lab', 'data-api-lab']);
  });

  it('saves edits and generated work across Phase 3 pipeline, data, and stack tools', () => {
    const pipeline = createProps();
    render(<PhaseThreePipelineTools {...pipeline} />);
    fireEvent.change(screen.getByRole('textbox', { name: 'The problem' }), {
      target: { value: 'Home gardeners forget which plant needs water.' },
    });
    fireEvent.change(screen.getByRole('textbox', { name: 'Goal' }), {
      target: { value: 'Track plant care.' },
    });
    fireEvent.change(screen.getByLabelText('User stories'), {
      target: { value: 'As a gardener, I can track watering so that plants thrive.' },
    });
    fireEvent.change(screen.getByLabelText('New MVP feature'), {
      target: { value: 'Watering reminders' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Add feature' }));
    assertToolSaved(pipeline, ['idea-to-spec', 'prd-builder', 'user-stories-flow', 'mvp-cutter']);

    cleanup();
    const data = createProps();
    render(<PhaseThreeDataTools {...data} />);
    fireEvent.change(screen.getByLabelText('Entity definitions'), {
      target: { value: 'users: id TEXT PRIMARY KEY' },
    });
    fireEvent.change(screen.getByLabelText('New wireframe screen'), {
      target: { value: 'Plant list' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Add screen' }));
    assertToolSaved(data, ['data-modeler', 'wireframe-board']);

    cleanup();
    const stack = createProps();
    render(<PhaseThreeStackTools {...stack} />);
    fireEvent.click(screen.getAllByRole('button', { name: 'Database' })[0]!);
    fireEvent.change(screen.getByLabelText('Frontend choice'), {
      target: { value: 'React' },
    });
    assertToolSaved(stack, ['stack-explorer', 'stack-chooser']);
  });

  it('saves interview notes and uses a fake Tutor provider for the AI interview', async () => {
    const now = '2026-01-01T00:00:00.000Z';
    const tutorConversation: TutorMessage[] = [
      {
        id: 'tutor-question',
        role: 'assistant',
        mode: 'interviewer',
        content: 'Who is your first user?',
        createdAt: now,
      },
      {
        id: 'tutor-answer',
        role: 'user',
        mode: 'interviewer',
        content: 'I am an apartment gardener.',
        createdAt: now,
      },
      {
        id: 'tutor-followup',
        role: 'assistant',
        mode: 'interviewer',
        content: 'What task is difficult?',
        createdAt: now,
      },
    ];
    const clientConversation: TutorMessage[] = [
      {
        id: 'client-question',
        role: 'user',
        mode: 'interviewee',
        content: 'What do you need?',
        createdAt: now,
      },
      {
        id: 'client-answer',
        role: 'assistant',
        mode: 'interviewee',
        content: 'I need help remembering watering days.',
        createdAt: now,
      },
    ];
    const tutorSubmission = buildInterviewScoreSubmission(tutorConversation, 'interviewer');
    const clientSubmission = buildInterviewScoreSubmission(
      clientConversation,
      'interviewee',
      'Apartment gardener',
    );
    const createPassingScore = (rubric: PublicRubric) =>
      JSON.stringify({
        status: 'scored',
        requestId: 'fake-score',
        score: {
          overallScore: 80,
          dimensions: rubric.dimensions.map((dimension) => ({
            dimensionId: dimension.id,
            score: 80,
            evidence: 'gardener',
          })),
          strengths: ['The user and need are clear.'],
          gaps: ['A success measure could be more specific.'],
          nextAction: 'Add a measurable success criterion.',
          verdict: 'pass',
        },
      });
    const props = createProps(
      SpecPackContentSchema.parse({
        projectName: 'Focus Garden',
        toolSessions: {
          'tutor-interview': {
            conversation: JSON.stringify(tutorConversation),
            scoreSubmission: tutorSubmission,
            scoreResponse: createPassingScore(TUTOR_INTERVIEW_RUBRIC),
          },
          'client-interview': {
            profile: 'Apartment gardener',
            conversation: JSON.stringify(clientConversation),
            scoreSubmission: clientSubmission,
            scoreResponse: createPassingScore(CLIENT_INTERVIEW_RUBRIC),
          },
        },
        outputs: Object.fromEntries(SPEC_PACK_ARTIFACTS.map(({ id }) => [id, 'Draft complete.'])),
      }),
    );
    let receiveStream: ((event: IpcEventPayload<'tutor:stream'>) => void) | undefined;
    const tutorApi: TutorTestApi = {
      sendTutorMessage: vi.fn<TutorTestApi['sendTutorMessage']>(async (request) => {
        const requestId = request.payload.requestId;
        const message = {
          id: 'fake-assistant-message',
          role: 'assistant' as const,
          mode: 'interviewer' as const,
          content: 'Who is your first user?',
          createdAt: '2026-01-01T00:00:00.000Z',
        };
        receiveStream?.({
          schemaVersion: IPC_SCHEMA_VERSION,
          payload: { type: 'done', requestId, message },
        });
        return { schemaVersion: IPC_SCHEMA_VERSION, payload: { requestId } };
      }),
      cancelTutorRequest: vi.fn<TutorTestApi['cancelTutorRequest']>(async (request) => ({
        schemaVersion: IPC_SCHEMA_VERSION,
        payload: { requestId: request.payload.requestId, cancelled: true },
      })),
      onTutorStream: vi.fn<TutorTestApi['onTutorStream']>((listener) => {
        receiveStream = listener;
        return () => undefined;
      }),
    };
    const scorerApi: ScorerTestApi = {
      submitForScore: vi.fn<ScorerTestApi['submitForScore']>(),
    };
    render(
      <PhaseThreeInterviewTools
        {...props}
        onExport={vi.fn()}
        onPass={vi.fn()}
        readyToPass={false}
        tutorApi={tutorApi}
        scorerApi={scorerApi}
      />,
    );

    // Each tool is a guided flow: open the stage that holds the work.
    const stage = (tool: string, rail: string, label: RegExp) =>
      fireEvent.click(
        within(
          within(screen.getByRole('region', { name: tool })).getByRole('list', { name: rail }),
        ).getByRole('button', { name: label }),
      );
    stage('Tutor interview', 'Interview stages', /Interview/);
    fireEvent.click(screen.getByRole('button', { name: 'Ask the Tutor' }));
    fireEvent.change(screen.getByLabelText('Client profile for interview simulation'), {
      target: { value: 'Apartment gardener with three plants.' },
    });
    fireEvent.change(screen.getByLabelText('Your final spec summary'), {
      target: { value: 'Help gardeners remember plant care.' },
    });
    stage('Final spec summary', 'Summary stages', /AI summary/);
    fireEvent.click(screen.getByRole('button', { name: 'Generate AI summary' }));
    stage('Project readiness review', 'Review stages', /AI review/);
    fireEvent.click(screen.getByRole('button', { name: 'Run review' }));

    expect(tutorApi.sendTutorMessage).toHaveBeenCalledTimes(3);
    assertToolSaved(props, [
      'tutor-interview',
      'client-interview',
      'final-spec-summary',
      'spec-pack-review',
    ]);
  });

  it('saves each Phase 4 prompt editor and library action locally', () => {
    const props = createProps();
    render(<PhaseFourTools {...props} />);
    fireEvent.change(screen.getByLabelText('Role and goal'), {
      target: { value: 'You are a careful reviewer.' },
    });

    fireEvent.click(screen.getByRole('tab', { name: 'Gauntlet' }));
    fireEvent.change(screen.getByLabelText('L1 Lazy'), {
      target: { value: 'Build a plant tracker.' },
    });

    fireEvent.click(screen.getByRole('tab', { name: 'Rules file' }));
    fireEvent.click(
      within(screen.getByRole('list', { name: 'Rules file sections' })).getByRole('button', {
        name: /^Whole file/,
      }),
    );
    fireEvent.change(screen.getByLabelText('Rules file contents'), {
      target: { value: 'Never expose secrets.' },
    });

    fireEvent.click(screen.getByRole('tab', { name: 'Library' }));
    // Open the job, adapt, title and save stages before saving.
    fireEvent.click(screen.getByRole('button', { name: 'Bug report' }));
    fireEvent.click(screen.getByRole('button', { name: 'Next: Adapt it' }));
    fireEvent.click(screen.getByRole('button', { name: 'Next: Name it' }));
    fireEvent.change(screen.getByLabelText('Prompt title'), {
      target: { value: 'Bug report: wrong list on a page' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Next: Save and review' }));
    fireEvent.click(screen.getByRole('button', { name: '+ Save prompt' }));

    assertToolSaved(props, [
      'prompt-anatomy',
      'prompt-gauntlet',
      'rules-file-editor',
      'prompt-library',
    ]);
  });

  it('saves all Phase 5 workflow decisions and test drafts locally', () => {
    const props = createProps();
    render(<PhaseFiveTools {...props} />);

    fireEvent.click(screen.getByRole('button', { name: /1 Pick a slice/ }));
    fireEvent.change(screen.getByRole('textbox', { name: 'Pick a slice notes' }), {
      target: { value: 'Build loop note' },
    });
    fireEvent.click(screen.getByRole('checkbox', { name: 'I have done this step' }));
    fireEvent.change(screen.getByRole('textbox', { name: 'Planned files' }), {
      target: { value: 'src/list.js' },
    });
    fireEvent.click(
      within(screen.getByRole('list', { name: 'Review stages' })).getByRole('button', {
        name: /Status/,
      }),
    );
    fireEvent.change(screen.getByRole('textbox', { name: 'Status' }), {
      target: { value: ' M src/list.js' },
    });
    fireEvent.click(
      within(screen.getByRole('list', { name: 'Review stages' })).getByRole('button', {
        name: /Decide/,
      }),
    );
    fireEvent.click(screen.getByRole('radio', { name: /Fix forward/ }));
    fireEvent.change(screen.getByRole('textbox', { name: 'Completed work' }), {
      target: { value: 'Committed the plant list (a1b2c3d)' },
    });
    fireEvent.click(
      within(screen.getByRole('list', { name: 'Test stages' })).getByRole('button', {
        name: /Edge cases/,
      }),
    );
    fireEvent.change(screen.getByRole('textbox', { name: 'New Edge cases check' }), {
      target: { value: 'The empty list explains how to add a plant.' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Add check' }));

    assertToolSaved(props, ['build-loop-tracker', 'diff-reviewer', 'handoff-notes', 'test-writer']);
  });

  it('updates all Phase 6 interactive local simulations without real services', () => {
    const props = createProps();
    render(<PhaseSixTools {...props} />);
    fireEvent.click(
      within(screen.getByRole('list', { name: 'Component stages' })).getByRole('button', {
        name: /States/,
      }),
    );
    fireEvent.click(screen.getByRole('button', { name: 'Loading' }));
    fireEvent.change(screen.getByLabelText('Path'), { target: { value: '/api/check-ins' } });
    fireEvent.change(screen.getByLabelText('Product need'), {
      target: { value: 'Members can browse tools by category.' },
    });
    fireEvent.change(screen.getByLabelText('App and purpose'), { target: { value: 'StoryShelf' } });
    fireEvent.change(screen.getByLabelText('What you sell'), {
      target: { value: 'A study pass, 5 GBP, priced on the server' },
    });

    assertToolSaved(props, [
      'component-playground',
      'api-builder',
      'schema-migration-lab',
      'auth-flow-simulator',
      'payment-sandbox',
    ]);
  });
});
