import { describe, expect, it } from 'vitest';
import { SpecPackContentSchema } from '@learn-to-vibe-code/shared';
import { describeToolWork, keepsField, labFor, labModeOf } from './spec-pack-labs.js';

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

describe('labs with an own project and practice cases', () => {
  const lab = { ...labFor('assumption-hunter')!, keepFields: ['notes'] };

  it('reads the saved mode, or infers practice from saved practice work', () => {
    expect(labModeOf(labFor('assumption-hunter')!, { labMode: 'own' })).toBeUndefined();
    expect(labModeOf(lab, {})).toBe('own');
    expect(labModeOf(lab, { notes: 'Mine' })).toBe('own');
    expect(labModeOf(lab, { notes: 'Mine', practiceCore: 'x' })).toBe('practice');
    expect(labModeOf(lab, { practiceCore: 'x', labMode: 'own' })).toBe('own');
    expect(labModeOf(lab, { labMode: 'practice' })).toBe('practice');
  });

  it('scores only the work of the mode the learner is in', () => {
    const session = { notes: 'Own note', practiceCore: 'Practice pick' };
    const own = describeToolWork(lab, withSession({ ...session, labMode: 'own' }));
    expect(own).toContain('Own note');
    expect(own).not.toContain('Practice pick');
    const practice = describeToolWork(lab, withSession({ ...session, labMode: 'practice' }));
    expect(practice).toContain('Practice pick');
    expect(practice).not.toContain('Own note');
    // A lab without modes still sends everything, as before.
    expect(describeToolWork(labFor('assumption-hunter')!, withSession(session))).toContain(
      'Practice pick',
    );
  });

  it('keeps fields named by a prefix ending in *, such as one field per screen', () => {
    const board = { ...labFor('assumption-hunter')!, keepFields: ['screens', 'blocks-*'] };
    expect(keepsField(board, 'screens')).toBe(true);
    expect(keepsField(board, 'blocks-Home')).toBe(true);
    expect(keepsField(board, 'blocks-')).toBe(true);
    expect(keepsField(board, 'blocks')).toBe(false);
    expect(keepsField(board, 'practiceScreens')).toBe(false);
    expect(keepsField(lab, 'notes')).toBe(true);
    expect(keepsField(lab, 'notesExtra')).toBe(false);
    expect(keepsField(labFor('assumption-hunter')!, 'notes')).toBe(false);
    // Own blocks never make the board look like practice, and score only in own mode.
    expect(labModeOf(board, { 'blocks-Home': 'Header' })).toBe('own');
    expect(labModeOf(board, { 'blocks-Home': 'Header', practiceScreens: '{}' })).toBe('practice');
    const session = { 'blocks-Home': 'Header', practiceScreens: '{"s1":"needed"}' };
    expect(describeToolWork(board, withSession({ ...session, labMode: 'own' }))).not.toContain(
      'practiceScreens',
    );
    expect(describeToolWork(board, withSession({ ...session, labMode: 'practice' }))).not.toContain(
      'blocks-Home',
    );
  });
});
