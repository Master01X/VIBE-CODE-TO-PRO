import { describe, expect, it } from 'vitest';
import { SpecPackContentSchema } from '@learn-to-vibe-code/shared';
import { describeToolWork, labFor } from './spec-pack-labs.js';

const withSession = (session: Record<string, string>) =>
  SpecPackContentSchema.parse({
    projectName: '',
    toolSessions: { 'assumption-hunter': session },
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

describe('describeToolWork', () => {
  it('is empty when the tool only holds lab data, including the old practice chat', () => {
    const lab = labFor('assumption-hunter')!;
    const content = withSession({
      labAttempts: '[]',
      labGuideConversation: '[{"role":"user"}]',
      labConversation: '[{"role":"assistant"}]',
      labOffline: '1',
      labRole: 'literal-model',
      labScoredAnswer: 'old answer',
    });
    expect(describeToolWork(lab, content)).toBe('');
  });

  it('describes the fields the learner filled in the tool', () => {
    const lab = labFor('assumption-hunter')!;
    const work = describeToolWork(
      lab,
      withSession({ labOffline: '1', custom: 'Stored data in the browser.' }),
    );
    expect(work).toBe('custom:\nStored data in the browser.');
  });
});
