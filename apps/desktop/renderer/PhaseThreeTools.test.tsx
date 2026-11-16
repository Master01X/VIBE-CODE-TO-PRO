import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';
import { SpecPackContentSchema } from '@learn-to-vibe-code/shared';
import {
  PhaseThreeDataTools,
  PhaseThreeInterviewTools,
  PhaseThreePipelineTools,
  PhaseThreeStackTools,
} from './PhaseThreeTools.js';
import type { SpecPackToolScreenProps } from './spec-pack-tool-types.js';

const createProps = (): SpecPackToolScreenProps => ({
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
});

describe('Phase 3 Spec Pack tools', () => {
  it('renders the pipeline, MVP, and story-flow tools together', () => {
    const markup = renderToStaticMarkup(<PhaseThreePipelineTools {...createProps()} />);
    expect(markup).toContain('Idea to Spec Pipeline');
    expect(markup).toContain('MVP Cutter');
    expect(markup).toContain('User Stories and Flow Mapper');
    expect(markup).toContain('Output: Pipeline sheet');
  });

  it('renders the editable data model and wireframe board', () => {
    const markup = renderToStaticMarkup(<PhaseThreeDataTools {...createProps()} />);
    expect(markup).toContain('Data Modeler');
    expect(markup).toContain('CREATE TABLE users');
    expect(markup).toContain('Wireframe Board');
    expect(markup).toContain('aria-label="Wireframe screen"');
  });

  it('renders stack exploration, quick check, and architecture choices', () => {
    const markup = renderToStaticMarkup(<PhaseThreeStackTools {...createProps()} />);
    expect(markup).toContain('Layer cards');
    expect(markup).toContain('Which stack fits?');
    expect(markup).toContain('Quick check to unlock Part B');
    expect(markup).toContain('Part B · Stack Chooser');
  });

  it('shows the interview and milestone layout without invented AI findings or scores', () => {
    const markup = renderToStaticMarkup(
      <PhaseThreeInterviewTools {...createProps()} onExport={vi.fn()} />,
    );
    expect(markup).toContain('Part A · The Tutor interviews you');
    expect(markup).toContain('Part B · You interview a client');
    expect(markup).toContain('Part C · Final spec summary');
    expect(markup).toContain('Week 4 final milestone · Spec Pack');
    expect(markup).toContain('Review coming later');
    expect(markup).not.toContain('Critic found');
    expect(markup).not.toContain('Mastery score');
  });
});
