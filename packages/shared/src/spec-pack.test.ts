import { describe, expect, it } from 'vitest';
import {
  MAX_SPEC_PACK_ARTIFACT_CHARS,
  MAX_SPEC_PACK_TOOL_FIELD_CHARS,
  SPEC_PACK_ARTIFACTS,
  SPEC_PACK_PHASES,
  SPEC_PACK_TOOLS,
  SpecPackContentSchema,
  compileSpecPackMarkdown,
  type SpecPackContent,
} from './spec-pack.js';

const emptyPack: SpecPackContent = {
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
};

describe('Spec Pack content', () => {
  it('saves a Spec Pack with a session for every tool, however many tools there are', () => {
    const everyTool = Object.fromEntries(SPEC_PACK_TOOLS.map(({ id }) => [id, { result: 'done' }]));
    expect(SpecPackContentSchema.safeParse({ ...emptyPack, toolSessions: everyTool }).success).toBe(
      true,
    );
    expect(
      SpecPackContentSchema.safeParse({
        ...emptyPack,
        toolSessions: { ...everyTool, 'not-a-tool': { result: 'x' } },
      }).success,
    ).toBe(false);
  });

  it('exports completed artifacts and clearly lists the remaining work', () => {
    const markdown = compileSpecPackMarkdown({
      ...emptyPack,
      projectName: 'Focus Garden\n## injected heading',
      toolSessions: {
        'assumption-hunter': { result: 'Framework selected without asking.' },
      },
      outputs: { ...emptyPack.outputs, prd: 'A focused local-first app.' },
    });

    expect(markdown).toContain('# Spec Pack: Focus Garden ## injected heading');
    expect(markdown).toContain('## One-page PRD');
    expect(markdown).toContain('A focused local-first app.');
    expect(markdown).toContain('## Tool work');
    expect(markdown).toContain('### Assumption Hunter');
    expect(markdown).toContain('Framework selected without asking.');
    expect(markdown).toContain('## Work remaining');
    expect(markdown).toContain('- Pipeline sheet');
    expect(markdown).not.toContain('_Not completed yet._');
    expect(markdown).toContain('API keys and other app credentials are not part of the Spec Pack.');
  });

  it('bounds each artifact and rejects fields outside the export contract', () => {
    expect(SpecPackContentSchema.safeParse(emptyPack).success).toBe(true);
    const legacyPack = { projectName: emptyPack.projectName, outputs: emptyPack.outputs };
    expect(SpecPackContentSchema.parse(legacyPack).toolSessions).toEqual({});
    expect(
      SpecPackContentSchema.safeParse({
        ...emptyPack,
        outputs: {
          ...emptyPack.outputs,
          pipelineSheet: 'x'.repeat(MAX_SPEC_PACK_ARTIFACT_CHARS + 1),
        },
      }).success,
    ).toBe(false);
    expect(
      SpecPackContentSchema.safeParse({
        ...emptyPack,
        toolSessions: { 'unknown-tool': { result: 'invalid id' } },
      }).success,
    ).toBe(false);
    expect(
      SpecPackContentSchema.safeParse({
        ...emptyPack,
        toolSessions: {
          'assumption-hunter': { result: 'x'.repeat(MAX_SPEC_PACK_TOOL_FIELD_CHARS + 1) },
        },
      }).success,
    ).toBe(false);
    expect(
      SpecPackContentSchema.safeParse({ ...emptyPack, apiKey: 'nvapi-should-not-export' }).success,
    ).toBe(false);
    expect(SPEC_PACK_ARTIFACTS).toHaveLength(8);
    expect(SPEC_PACK_TOOLS).toHaveLength(44);
    expect(SPEC_PACK_PHASES).toHaveLength(11);
  });
});
