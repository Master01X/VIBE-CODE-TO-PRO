import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';
import { SpecPackContentSchema, type SpecPackContent } from '@learn-to-vibe-code/shared';
import { PhaseFourTools } from './PhaseFourTools.js';
import { PhaseFiveTools } from './PhaseFiveTools.js';
import { PhaseSixTools } from './PhaseSixTools.js';
import type { SpecPackToolScreenProps } from './spec-pack-tool-types.js';

const createProps = (
  toolSessions: SpecPackContent['toolSessions'] = {},
): SpecPackToolScreenProps => ({
  content: SpecPackContentSchema.parse({
    projectName: 'Focus Garden',
    toolSessions,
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

describe('Spec Pack phase tool screens', () => {
  it('shows Phase 4 tool tabs without rendering inactive panels', () => {
    const markup = renderToStaticMarkup(<PhaseFourTools {...createProps()} />);
    expect(markup).toContain('Prompt Anatomy Builder');
    expect(markup).toContain('Gauntlet');
    expect(markup).toContain('Rules file');
    expect(markup).toContain('Library');
    expect(markup).not.toContain('Prompt Gauntlet');
    expect(markup).not.toContain('Rules File Editor');
    expect(markup).not.toContain('Prompt Library');
  });

  it('renders all Phase 5 workflow tools with local-only handoff behavior', () => {
    const markup = renderToStaticMarkup(<PhaseFiveTools {...createProps()} />);
    expect(markup).toContain('Build Loop Tracker');
    expect(markup).toContain('Diff Reviewer');
    expect(markup).toContain('Handoff Notes Generator');
    expect(markup).toContain('Test Writer');
    expect(markup).toContain('No workspace file is written');
  });

  it('renders all Phase 6 tools as deterministic local simulations', () => {
    const markup = renderToStaticMarkup(<PhaseSixTools {...createProps()} />);
    expect(markup).toContain('Component Playground');
    expect(markup).toContain('API Builder and Tester');
    expect(markup).toContain('Schema and Migration Lab');
    expect(markup).toContain('Auth Flow Simulator');
    expect(markup).toContain('Payment Sandbox');
    expect(markup).toContain('No real payment processing');
  });
});
