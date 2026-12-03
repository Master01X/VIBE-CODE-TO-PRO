import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';
import { SpecPackContentSchema } from '@learn-to-vibe-code/shared';
import {
  buildMvpArtifact,
  buildArchitectureOnePager,
  buildSpecPackPrd,
  parseDataModel,
  buildStoryFlowArtifact,
  PhaseThreeDataTools,
  PhaseThreeInterviewTools,
  PhaseThreePipelineTools,
  PhaseThreeStackTools,
} from './PhaseThreeTools.js';
import type { SpecPackToolScreenProps } from './spec-pack-tool-types.js';
import type { ScorerTestApi } from './scorer-test.js';
import type { TutorTestApi } from './tutor-test.js';

const createProps = (): SpecPackToolScreenProps & {
  tutorApi: TutorTestApi;
  scorerApi: ScorerTestApi;
} => ({
  content: SpecPackContentSchema.parse({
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
  onChangeToolField: vi.fn(),
  onChangeOutput: vi.fn(),
  onChangeProjectName: vi.fn(),
  tutorApi: {
    sendTutorMessage: vi.fn().mockRejectedValue(new Error('Unexpected Tutor API call.')),
    cancelTutorRequest: vi.fn().mockRejectedValue(new Error('Unexpected Tutor API call.')),
    onTutorStream: vi.fn(() => () => {}),
  },
  scorerApi: {
    submitForScore: vi.fn().mockRejectedValue(new Error('Unexpected Scorer API call.')),
  },
});

describe('Phase 3 Spec Pack tools', () => {
  it('renders the pipeline, MVP, and story-flow tools together', () => {
    const markup = renderToStaticMarkup(<PhaseThreePipelineTools {...createProps()} />);
    expect(markup).toContain('Idea to Spec Pipeline');
    expect(markup).toContain('One-page PRD Builder');
    expect(markup).toContain('MVP Cutter');
    expect(markup).toContain('User Stories and Flow Mapper');
    expect(markup).toContain('Output: Pipeline sheet');
    expect(markup).toContain('Features start from the PRD');
    expect(markup).not.toContain('Add habit');
  });

  it('builds a project-specific PRD from the pipeline and checks MVP cuts', () => {
    const prd = buildSpecPackPrd(
      'Focus Garden',
      {},
      {
        problem: 'People forget when to water plants.',
        audience: 'Apartment gardeners with a few plants.',
        coreFeature: 'Track each plant and its watering schedule.',
        scope: 'No social sharing.',
        success: 'A new user adds three plants in two minutes.',
      },
    );
    expect(prd).toContain('# Focus Garden');
    expect(prd).toContain('## User problem\n\nPeople forget when to water plants.');
    expect(prd).toContain('## Explicitly out of scope\n\nNo social sharing.');

    const validMvp = buildMvpArtifact([
      {
        id: 'one',
        name: 'Plant schedule',
        value: 'High',
        effort: 'Medium',
        keep: true,
        reason: '',
      },
      {
        id: 'two',
        name: 'Care articles',
        value: 'Low',
        effort: 'High',
        keep: false,
        reason: 'It is not needed to complete the watering loop.',
      },
    ]);
    expect(validMvp).toContain('Selection check: Ready for review');
    expect(validMvp).toContain('It is not needed to complete the watering loop.');
  });

  it('validates story syntax and reachability in the screen flow', () => {
    const result = buildStoryFlowArtifact(
      'As a gardener, I can record watering so that I know what needs care.',
      'Plant list -> select a plant -> Plant detail\nPlant detail -> mark watered -> Confirmation',
      'Confirmation',
    );
    expect(result).toContain('Every screen is reachable from the first flow screen.');
    expect(result).toContain('Every end screen is explicitly marked.');

    const incomplete = buildStoryFlowArtifact(
      'I want a plant list.',
      'Home -> open -> Settings',
      '',
    );
    expect(incomplete).toContain('1 user stories need the');
    expect(incomplete).toContain('Mark end screens or add a next step: Settings.');
  });

  it('renders the editable data model and wireframe board', () => {
    const props = createProps();
    props.content = SpecPackContentSchema.parse({
      ...props.content,
      toolSessions: {
        'data-modeler': {
          entities:
            'users: id TEXT PRIMARY KEY, email TEXT UNIQUE\nplants: id TEXT PRIMARY KEY, user_id TEXT NOT NULL REFERENCES users(id)',
        },
      },
    });
    const markup = renderToStaticMarkup(<PhaseThreeDataTools {...props} />);
    expect(markup).toContain('Data Modeler');
    expect(markup).toContain('CREATE TABLE users');
    expect(markup).toContain('Wireframe Board');
    expect(markup).toContain('aria-label="Wireframe screen"');
  });

  it('rejects unsafe or broken entity relationships instead of emitting SQL', () => {
    const invalid = parseDataModel(
      'users: id TEXT PRIMARY KEY\nplants: id TEXT PRIMARY KEY, user_id TEXT REFERENCES missing(id)',
    );
    expect(invalid.sql).toBe('');
    expect(invalid.errors).toContain(
      'plants.user_id: reference missing(id) must point to a primary key or unique field.',
    );

    const valid = parseDataModel(
      'users: id TEXT PRIMARY KEY\nplants: id TEXT PRIMARY KEY, user_id TEXT REFERENCES users(id)',
    );
    expect(valid.errors).toEqual([]);
    expect(valid.sql).toContain('REFERENCES users(id)');
  });

  it('renders stack exploration, quick check, and architecture choices', () => {
    const markup = renderToStaticMarkup(<PhaseThreeStackTools {...createProps()} />);
    expect(markup).toContain('Layer cards');
    expect(markup).toContain('Project requirements');
    expect(markup).toContain('Knowledge check');
    expect(markup).toContain('Stack decisions and architecture');
    expect(markup).toContain('Payments');
    expect(markup).not.toContain('Frontend: React');
  });

  it('builds architecture from the selected project stack and its trade-offs', () => {
    const architecture = buildArchitectureOnePager(
      'Focus Garden',
      'Track plant watering schedules.',
      'A gardener marks a plant watered; the UI saves the timestamp to the database.',
      [
        { category: 'Frontend', choice: 'React', why: 'The interface has reusable screens.' },
        { category: 'Database', choice: '', why: '' },
      ],
    );
    expect(architecture).toContain('# Focus Garden');
    expect(architecture).toContain('Track plant watering schedules.');
    expect(architecture).toContain(
      'Why this, not an alternative: The interface has reusable screens.',
    );
    expect(architecture).toContain('Database\nDecision needed.');
    expect(architecture).toContain('marks a plant watered');
  });

  it('shows the interview and milestone layout without invented AI findings or scores', () => {
    const markup = renderToStaticMarkup(
      <PhaseThreeInterviewTools
        {...createProps()}
        onExport={vi.fn()}
        onPass={vi.fn()}
        readyToPass
      />,
    );
    expect(markup).toContain('Part A · The Tutor interviews you');
    expect(markup).toContain('Part B · You interview a client');
    expect(markup).toContain('Part C · Final spec summary');
    expect(markup).toContain('Project readiness review');
    expect(markup).toContain('Live Tutor');
    expect(markup).toContain('Complete Part A first');
    expect(markup).toContain('AI-generated summary');
    expect(markup).toContain('AI cross-artifact review');
    expect(markup).toContain('Client profile for interview simulation');
    expect(markup).not.toContain('Coming later');
    expect(markup).not.toContain('Review coming later');
  });
});
