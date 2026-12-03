import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';
import { SpecPackContentSchema } from '@learn-to-vibe-code/shared';
import { PhaseThreeInterviewTools } from './PhaseThreeTools.js';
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
