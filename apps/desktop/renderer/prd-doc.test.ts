import { describe, expect, it } from 'vitest';
import { readIdeaSpec } from './idea-spec.js';
import {
  buildPrdMarkdown,
  fromPipeline,
  prdChecks,
  prdWordCount,
  readPrdDoc,
  sectionState,
  type PrdDoc,
} from './prd-doc.js';

const strong: PrdDoc = {
  problem: 'A solo student loses track of weekly study priorities scattered across notes.',
  users: 'A solo student who plans their own weekly study tasks',
  summary: 'Choose up to three weekly priorities and review them at the end of the week.',
  mustHave: ['Write the week label', 'List up to three priorities', 'Mark each priority status'],
  niceToHave: ['Colour labels'],
  outOfScope: ['Calendar sync', 'Shared accounts'],
  constraints: [
    { kind: 'constraint', text: 'Planning exercise only' },
    { kind: 'assumption', text: 'Three priorities are enough' },
  ],
  risks: [
    { kind: 'risk', text: 'The review may be too vague' },
    { kind: 'question', text: 'Which status words help most?' },
  ],
  success: ['A tester sets 3 priorities in under 2 minutes'],
};

const noPipeline = readIdeaSpec(undefined);
const state = (doc: PrdDoc, id: string, pipeline = noPipeline) =>
  prdChecks(doc, pipeline).find((item) => item.id === id)!;

describe('PRD checks', () => {
  it('passes a complete, honest one-page PRD', () => {
    expect(prdChecks(strong, noPipeline).every((item) => item.state === 'ok')).toBe(true);
  });

  it('starts every check as to do on a blank page', () => {
    const blank = prdChecks(readPrdDoc(undefined), noPipeline);
    expect(blank.every((item) => item.state === 'todo')).toBe(true);
  });

  it('names the empty sections', () => {
    const complete = state({ ...strong, niceToHave: [], summary: ' ' }, 'complete');
    expect(complete.state).toBe('warn');
    expect(complete.hint).toBe('Still empty: Goal, Nice-to-haves.');
  });

  it('wants few must-haves and a specific user', () => {
    const many = { ...strong, mustHave: ['a', 'b', 'c', 'd', 'e', 'f'] };
    expect(state(many, 'must-haves').state).toBe('warn');
    expect(state({ ...strong, users: 'Everyone' }, 'users').hint).toContain('“Everyone”');
  });

  it('flags an item that is both planned and excluded', () => {
    const doc = { ...strong, niceToHave: ['Calendar sync with Google'] };
    const consistent = state(doc, 'consistent');
    expect(consistent.state).toBe('warn');
    expect(consistent.hint).toContain('“Calendar sync with Google”');
    expect(sectionState(doc, prdChecks(doc, noPipeline), 'outOfScope')).toBe('warn');
  });

  it('flags a must-have the Pipeline sheet put out of scope', () => {
    const pipeline = readIdeaSpec({ scopeOut: JSON.stringify(['Mark each priority status']) });
    expect(state(strong, 'pipeline', pipeline).state).toBe('warn');
  });

  it('needs labelled assumptions, a risk and an open question, and measurable success', () => {
    expect(state({ ...strong, constraints: [strong.constraints[0]!] }, 'assumptions').state).toBe(
      'todo',
    );
    expect(state({ ...strong, risks: [strong.risks[0]!] }, 'risks').state).toBe('warn');
    expect(state({ ...strong, success: ['Students like it'] }, 'success').state).toBe('warn');
  });

  it('holds the page to 500 words', () => {
    const long = { ...strong, problem: 'word '.repeat(520) };
    expect(prdWordCount(long)).toBeGreaterThan(500);
    expect(state(long, 'one-page').hint).toMatch(/^\d+ words over/);
  });
});

describe('PRD storage', () => {
  it('reads free text from earlier builds as items, keeping typed labels', () => {
    const doc = readPrdDoc({
      mustHave: '- Track plants\n2. Mark watered',
      risks: 'Assumption: users know their plants\nOpen question: how often?\nData loss',
    });
    expect(doc.mustHave).toEqual(['Track plants', 'Mark watered']);
    expect(doc.risks).toEqual([
      { kind: 'assumption', text: 'users know their plants' },
      { kind: 'question', text: 'how often?' },
      { kind: 'risk', text: 'Data loss' },
    ]);
  });

  it('brings in only the learner’s own pipeline answers', () => {
    const pipeline = readIdeaSpec({
      coreFeature: 'Show what needs water today',
      scopeIn: JSON.stringify(['Add a plant']),
      constraints: JSON.stringify(['Two weekends']),
      unknowns: JSON.stringify([
        { kind: 'assumption', text: 'A list beats reminders' },
        { kind: 'question', text: 'How many plants?' },
      ]),
    });
    expect(fromPipeline(pipeline, 'mustHave')).toEqual({
      mustHave: ['Show what needs water today', 'Add a plant'],
    });
    expect(fromPipeline(pipeline, 'constraints')).toEqual({
      constraints: [
        { kind: 'constraint', text: 'Two weekends' },
        { kind: 'assumption', text: 'A list beats reminders' },
      ],
    });
    expect(fromPipeline(pipeline, 'risks')).toEqual({
      risks: [{ kind: 'question', text: 'How many plants?' }],
    });
    expect(fromPipeline(pipeline, 'summary')).toBeNull();
    expect(fromPipeline(pipeline, 'problem')).toBeNull();
  });
});

describe('PRD document', () => {
  it('writes every section with labels and the length', () => {
    const prd = buildPrdMarkdown('Study week', strong);
    expect(prd).toContain('# Study week: one-page PRD');
    expect(prd).toContain('## Must-haves\n\n1. Write the week label\n2. List up to three');
    expect(prd).toContain('- Assumption: Three priorities are enough');
    expect(prd).toContain('- Open question: Which status words help most?');
    expect(prd).toMatch(/Length: \d+ of 500 words\./);
  });

  it('marks unwritten sections', () => {
    expect(buildPrdMarkdown('', readPrdDoc(undefined))).toContain(
      '## Explicitly out of scope\n\nNot written yet.',
    );
  });
});
