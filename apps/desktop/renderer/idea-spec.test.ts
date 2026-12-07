import { describe, expect, it } from 'vitest';
import {
  buildPipelineSheet,
  ideaChecks,
  isMeasurableCheck,
  readIdeaSpec,
  stageState,
  type IdeaSpec,
} from './idea-spec.js';

const strong: IdeaSpec = {
  idea: 'An app to help people water plants.',
  problem:
    'People with a few houseplants forget which plant needs water because the plants sit in different rooms.',
  problemBasis: 'evidence',
  audience: 'Busy adults caring for 3 to 10 indoor plants at home',
  contact: 'My roommate',
  coreFeature: 'Show which plants need watering today',
  scopeIn: ['Add a plant with a watering schedule'],
  scopeOut: ['Push notifications', 'Plant identification'],
  constraints: ['Two weekends to build'],
  successChecks: ['A tester can add 3 plants and see what needs water in under 2 minutes'],
  unknowns: [
    { kind: 'assumption', text: 'A checklist helps more than care articles' },
    { kind: 'question', text: 'Every N days, or days of the week?' },
  ],
};

const state = (spec: IdeaSpec, id: string) =>
  ideaChecks(spec).find((item) => item.id === id)?.state;

describe('Idea to Spec checks', () => {
  it('passes a specific, honest first spec', () => {
    expect(ideaChecks(strong).every((item) => item.state === 'ok')).toBe(true);
  });

  it('starts every check as to do', () => {
    const empty = readIdeaSpec(undefined);
    expect(ideaChecks(empty).every((item) => item.state === 'todo')).toBe(true);
    expect(stageState(ideaChecks(empty), 'scope')).toBe('todo');
  });

  it('flags a broad audience and names the word, without suggesting one', () => {
    const spec = { ...strong, audience: 'Everyone who has plants' };
    const audience = ideaChecks(spec).find((item) => item.id === 'audience')!;
    expect(audience.state).toBe('warn');
    expect(audience.hint).toContain('“Everyone”');
    expect(stageState(ideaChecks(spec), 'audience')).toBe('warn');
  });

  it('flags a problem written as the product', () => {
    const spec = {
      ...strong,
      problem: 'I want to build an app that reminds people to water plants.',
    };
    expect(state(spec, 'problem')).toBe('warn');
  });

  it('flags a core feature that lists several features', () => {
    expect(state({ ...strong, coreFeature: 'Reminders, photos, and care tips' }, 'core')).toBe(
      'warn',
    );
    expect(
      state({ ...strong, coreFeature: 'Track watering plus share with friends' }, 'core'),
    ).toBe('warn');
  });

  it('needs two exclusions and measurable success checks', () => {
    expect(state({ ...strong, scopeOut: ['Notifications'] }, 'scope-out')).toBe('warn');
    expect(state({ ...strong, successChecks: ['Users find it easy'] }, 'success')).toBe('warn');
    expect(isMeasurableCheck('Users love it')).toBe(false);
    expect(isMeasurableCheck('3 of 5 testers finish without help')).toBe(true);
    expect(isMeasurableCheck('A tester can add 3 plants and it feels easy')).toBe(false);
  });

  it('wants at least one assumption and one open question', () => {
    const spec = { ...strong, unknowns: [{ kind: 'evidence' as const, text: 'Saw it happen' }] };
    expect(state(spec, 'assumption')).toBe('todo');
    expect(state(spec, 'question')).toBe('todo');
  });
});

describe('Idea to Spec storage', () => {
  it('reads lists saved as JSON and ignores bad shapes', () => {
    const spec = readIdeaSpec({
      scopeIn: JSON.stringify(['One']),
      unknowns: JSON.stringify([{ kind: 'guess', text: 'x' }]),
      problemBasis: 'maybe',
    });
    expect(spec.scopeIn).toEqual(['One']);
    expect(spec.unknowns).toEqual([]);
    expect(spec.problemBasis).toBe('');
  });

  it('reads the free-text scope and success of earlier builds as list items', () => {
    const spec = readIdeaSpec({
      scope: '- Notifications\n- Accounts\n',
      success: '3 testers finish',
    });
    expect(spec.scopeOut).toEqual(['Notifications', 'Accounts']);
    expect(spec.successChecks).toEqual(['3 testers finish']);
  });
});

describe('Pipeline sheet', () => {
  it('writes every stage and the checks met', () => {
    const sheet = buildPipelineSheet('Plant pal', strong);
    expect(sheet).toContain('# Pipeline sheet: Plant pal');
    expect(sheet).toContain('(Evidence: seen it happen)');
    expect(sheet).toContain('One person to ask: My roommate');
    expect(sheet).toContain('Out:\n- Push notifications\n- Plant identification');
    expect(sheet).toContain('Open questions:\n- Every N days, or days of the week?');
    expect(sheet).toContain('Pipeline checks met: 12 of 12');
  });

  it('marks what is not written yet', () => {
    const sheet = buildPipelineSheet('', readIdeaSpec(undefined));
    expect(sheet).toContain('Rough idea: not written yet');
    expect(sheet).toContain('Pipeline checks met: 0 of 12');
  });
});
