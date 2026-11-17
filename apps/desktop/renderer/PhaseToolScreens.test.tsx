import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';
import { SpecPackContentSchema, type SpecPackContent } from '@learn-to-vibe-code/shared';
import { PhaseOneTools } from './PhaseOneTools.js';
import { PhaseTwoDeveloperTools } from './PhaseTwoDeveloperTools.js';
import { PhaseTwoLiteracyTools } from './PhaseTwoLiteracyTools.js';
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
  it('renders the Phase 1 mindset tools as local exercises', () => {
    const markup = renderToStaticMarkup(<PhaseOneTools {...createProps()} />);
    expect(markup).toContain('Assumption Hunter');
    expect(markup).toContain('Hallucination Spotter');
    expect(markup).toContain('Manifesto Editor');
    expect(markup).toContain('This exercise runs without AI.');
  });

  it('renders the Phase 2 literacy tools without running commands or requests', () => {
    const markup = renderToStaticMarkup(<PhaseTwoLiteracyTools {...createProps()} />);
    expect(markup).toContain('Terminal Sandbox');
    expect(markup).toContain('HTTP Explorer');
    expect(markup).toContain('Project Structure Explorer');
    expect(markup).toContain('Code Reader');
    expect(markup).toContain('never executed');
    expect(markup).toContain('no network request is sent');
  });

  it('renders the Phase 2 developer tools as simulations', () => {
    const markup = renderToStaticMarkup(<PhaseTwoDeveloperTools {...createProps()} />);
    expect(markup).toContain('Git Playground');
    expect(markup).toContain('Debug Lab');
    expect(markup).toContain('Data and API Lab');
    expect(markup).toContain('No Git command or network request is made.');
  });

  it('keeps an explicitly cleared debug checklist empty', () => {
    const markup = renderToStaticMarkup(
      <PhaseTwoDeveloperTools {...createProps({ 'debug-lab': { checks: '[]' } })} />,
    );
    expect(markup.match(/checked=""/g) ?? []).toHaveLength(0);
  });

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
