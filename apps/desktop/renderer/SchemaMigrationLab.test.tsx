// @vitest-environment jsdom
import { useState } from 'react';
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { SchemaMigrationLab, schemaPracticeProgress } from './SchemaMigrationLab.js';
import {
  SCHEMA_CASES,
  SCHEMA_OWN_FIELDS,
  IMPACT_VERDICTS,
  SEED_VERDICTS,
  MIGRATION_DECISIONS,
  type SchemaCase,
} from './schema-cases.js';
import { schemaResult, toggleReview } from './schema-own-checks.js';
import { CASE_FIELDS } from './lab-engine.js';
import { LabSlotsProvider } from './lab-side-slot.js';
import { keepsField, labFor } from './spec-pack-labs.js';

let saved: Record<string, string> = {};
const Harness = ({
  initial = {},
  side = null,
}: {
  initial?: Record<string, string>;
  side?: HTMLElement | null;
}) => {
  const [session, setSession] = useState<Record<string, string>>(initial);
  saved = session;
  return (
    <LabSlotsProvider value={{ side, float: null }}>
      <SchemaMigrationLab
        projectName="Study Timer"
        session={session}
        onChangeField={(field, value) => setSession((current) => ({ ...current, [field]: value }))}
      />
    </LabSlotsProvider>
  );
};

afterEach(() => {
  cleanup();
  saved = {};
});

const item = SCHEMA_CASES[0]!;
const answers = (rows: readonly { id: string; verdict: string }[]) =>
  JSON.stringify(Object.fromEntries(rows.map((row) => [row.id, row.verdict])));
const solvedTo = (c: SchemaCase, to: 'impact' | 'seed' | 'query' | 'decision' | 'twist') => {
  const session: Record<string, string> = { labMode: 'practice', labCase: c.id };
  if (to === 'impact') return session;
  Object.assign(session, { practiceImpact: answers(c.impact), practiceImpactChecked: 'true' });
  if (to === 'seed') return session;
  Object.assign(session, { practiceSeed: answers(c.seed), practiceSeedChecked: 'true' });
  if (to === 'query') return session;
  Object.assign(session, { practiceQuery: String(c.queryAnswer), practiceQueryChecked: 'true' });
  if (to === 'decision') return session;
  return {
    ...session,
    practiceDecision: c.decision,
    practiceDecisionChecked: 'true',
    [CASE_FIELDS.twist]: c.id,
  };
};

const region = (name: string) => within(screen.getByRole('region', { name }));
const wrongImpact = (verdict: string) => IMPACT_VERDICTS.find((choice) => choice.id !== verdict)!;
const wrongQuery = (c: SchemaCase) => (c.queryAnswer + 1) % c.queryOptions.length;
const wrongDecision = (c: SchemaCase) => MIGRATION_DECISIONS.find((d) => d.id !== c.decision)!;
const wrongTwist = (c: SchemaCase) => (c.twistAnswer + 1) % c.twistOptions.length;
const includes = (part: string) => (text: string) => text.includes(part);
const closedLog = (c: SchemaCase) =>
  JSON.stringify([{ caseId: c.id, tier: c.tier, score: 80, at: '2026-12-11T00:00:00.000Z' }]);
const goTo = (label: string) =>
  fireEvent.click(
    within(screen.getByRole('list', { name: 'Schema stages' })).getByRole('button', {
      name: new RegExp(`^${label}\\s?\\(`),
    }),
  );
const tables = item.tables.join('\n');

describe('Schema Migration Lab', () => {
  it('uses the case-file lab and keeps only own-project fields on a new case', () => {
    const lab = labFor('schema-migration-lab')!;
    expect(lab.format).toBe('case-file');
    expect(lab.cases).toBe(SCHEMA_CASES);
    for (const field of SCHEMA_OWN_FIELDS) expect(keepsField(lab, field)).toBe(true);
    for (const field of [
      'practiceImpact',
      'practiceSeed',
      'practiceQuery',
      'practiceDecision',
      'practiceTwist',
      'practiceHints',
      'practiceAttempts',
      'practiceStepTries',
      'practiceResult',
    ])
      expect(keepsField(lab, field)).toBe(false);
  });

  it('saves the mode toggle, and Practice cases shows no rail', () => {
    render(<Harness />);
    expect(screen.getByRole('list', { name: 'Schema stages' })).toBeTruthy();
    expect(screen.getByText('Output: Migration plan')).toBeTruthy();
    expect(screen.getByText(/of 8 stages ready$/)).toBeTruthy();
    const mode = within(screen.getByRole('group', { name: 'Schema Lab mode' }));
    fireEvent.click(mode.getByRole('button', { name: 'Practice cases' }));
    expect(saved.labMode).toBe('practice');
    expect(mode.getByRole('button', { name: 'Practice cases' }).getAttribute('aria-pressed')).toBe(
      'true',
    );
    expect(screen.queryByRole('list', { name: 'Schema stages' })).toBeNull();
    expect(screen.queryByText('Output: Migration plan')).toBeNull();
    fireEvent.click(mode.getByRole('button', { name: 'Own project' }));
    expect(saved.labMode).toBe('own');
    expect(screen.getByRole('list', { name: 'Schema stages' })).toBeTruthy();
  });
});

describe('Schema Migration Lab practice', () => {
  it('shows the case card without repeating the case title, brief or twist', () => {
    render(<Harness initial={solvedTo(item, 'twist')} />);
    const card = region('Case card');
    expect(card.getByText(`Project: ${item.project}`)).toBeTruthy();
    expect(card.getByText(`Need: ${item.need}`)).toBeTruthy();
    expect(card.getByText(includes(item.migration.up[0]!))).toBeTruthy();
    expect(card.getByText(includes(item.migration.down[0]!))).toBeTruthy();
    expect(screen.getByRole('region', { name: 'Twist' })).toBeTruthy();
    expect(screen.queryByText(includes(item.title))).toBeNull();
    expect(screen.queryByText(includes(item.brief))).toBeNull();
    expect(screen.queryByText(includes(item.twist!))).toBeNull();
  });

  it('judges each line right or wrong and opens the seed step only when all are right', () => {
    render(<Harness initial={solvedTo(item, 'impact')} />);
    expect(screen.queryByRole('region', { name: 'Judge the seed rows' })).toBeNull();
    item.impact.forEach((row, index) => {
      const choice =
        index === 0 ? wrongImpact(row.verdict) : IMPACT_VERDICTS.find((v) => v.id === row.verdict)!;
      const article = within(screen.getByRole('article', { name: `Line ${index + 1}` }));
      fireEvent.click(article.getByRole('button', { name: choice.label }));
      expect(article.getByRole('button', { name: choice.label }).getAttribute('aria-pressed')).toBe(
        'true',
      );
    });
    fireEvent.click(screen.getByRole('button', { name: 'Check lines' }));
    expect(
      within(screen.getByRole('article', { name: 'Line 1' })).getByText('Look again…'),
    ).toBeTruthy();
    expect(within(screen.getByRole('article', { name: 'Line 2' })).getByText('Right')).toBeTruthy();
    expect(screen.queryByText('✓ Lines judged')).toBeNull();
    expect(screen.queryByRole('region', { name: 'Judge the seed rows' })).toBeNull();

    const first = within(screen.getByRole('article', { name: 'Line 1' }));
    const right = IMPACT_VERDICTS.find((v) => v.id === item.impact[0]!.verdict)!;
    fireEvent.click(first.getByRole('button', { name: right.label }));
    expect(saved.practiceImpactChecked).toBe('');
    expect(first.queryByText('Look again…')).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: 'Check lines' }));
    expect(screen.getByText('✓ Lines judged')).toBeTruthy();
    expect(screen.queryByRole('button', { name: 'Check lines' })).toBeNull();
    expect(first.getByText(includes(item.impact[0]!.why))).toBeTruthy();
    expect(screen.getByRole('region', { name: 'Judge the seed rows' })).toBeTruthy();
    expect(saved.practiceAttempts).toBe('2');
    expect(saved.practiceResult).toBe(schemaPracticeProgress(saved, item).summary);
  });

  it('reveals a line reason only after three checks of that step, never of other steps', () => {
    const row = item.impact[0]!;
    const wrongAll = JSON.stringify(
      Object.fromEntries(item.impact.map((r) => [r.id, wrongImpact(r.verdict).id])),
    );
    const checked = {
      ...solvedTo(item, 'impact'),
      practiceImpact: wrongAll,
      practiceImpactChecked: 'true',
      practiceAttempts: '9',
    };
    const line = () => within(screen.getByRole('article', { name: 'Line 1' }));
    const { unmount } = render(
      <Harness
        initial={{
          ...checked,
          practiceStepTries: JSON.stringify({
            seed: 3,
            query: 3,
            decision: 3,
            twist: 3,
            impact: 2,
          }),
        }}
      />,
    );
    expect(line().getByText('Look again…')).toBeTruthy();
    expect(line().queryByText(includes(row.why))).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: 'Check lines' }));
    expect(JSON.parse(saved.practiceStepTries!).impact).toBe(3);
    expect(line().getByText(includes(row.why))).toBeTruthy();
    unmount();

    render(<Harness initial={{ ...checked, practiceStepTries: JSON.stringify({ impact: 3 }) }} />);
    expect(line().getByText(includes(row.why))).toBeTruthy();
    // A changed choice hides the answers again until the step is checked once more.
    fireEvent.click(line().getByRole('button', { name: wrongImpact(row.verdict).label }));
    fireEvent.click(
      line().getByRole('button', {
        name: IMPACT_VERDICTS.find(
          (v) => v.id !== row.verdict && v.id !== wrongImpact(row.verdict).id,
        )!.label,
      }),
    );
    expect(line().queryByText(includes(row.why))).toBeNull();
  });

  it('blocks each later step until the one before is right', () => {
    const wrongSeed = JSON.stringify(
      Object.fromEntries(
        item.seed.map((r) => [r.id, SEED_VERDICTS.find((v) => v.id !== r.verdict)!.id]),
      ),
    );
    const cases: [Record<string, string>, string][] = [
      [{ ...solvedTo(item, 'seed'), practiceImpactChecked: '' }, 'Judge the seed rows'],
      [
        { ...solvedTo(item, 'seed'), practiceSeed: wrongSeed, practiceSeedChecked: 'true' },
        'Predict the query',
      ],
      [
        {
          ...solvedTo(item, 'query'),
          practiceQuery: String(wrongQuery(item)),
          practiceQueryChecked: 'true',
        },
        'Decide',
      ],
      [
        {
          ...solvedTo(item, 'decision'),
          practiceDecision: wrongDecision(item).id,
          practiceDecisionChecked: 'true',
          [CASE_FIELDS.twist]: item.id,
        },
        'Twist',
      ],
    ];
    for (const [initial, blocked] of cases) {
      const { unmount } = render(<Harness initial={initial} />);
      expect(screen.queryByRole('region', { name: blocked })).toBeNull();
      unmount();
    }
    render(<Harness initial={solvedTo(item, 'seed')} />);
    const seed = region('Judge the seed rows');
    item.seed.forEach((row, index) => {
      const article = within(seed.getByRole('article', { name: `Seed row ${index + 1}` }));
      expect(article.getByText(`${row.table}: ${row.values}`)).toBeTruthy();
      const verdict = SEED_VERDICTS.find((v) => v.id === row.verdict)!;
      fireEvent.click(article.getByRole('button', { name: verdict.label }));
    });
    expect(screen.queryByRole('region', { name: 'Predict the query' })).toBeNull();
    fireEvent.click(seed.getByRole('button', { name: 'Check seed' }));
    expect(seed.getByText('✓ Seed judged')).toBeTruthy();
    expect(screen.getByRole('region', { name: 'Predict the query' })).toBeTruthy();
  });

  it('marks a wrong query answer and highlights the query rows only once right', () => {
    render(<Harness initial={solvedTo(item, 'query')} />);
    const query = region('Predict the query');
    const highlighted = () =>
      screen
        .getAllByRole('article')
        .filter((article) => article.className.includes('schema-query-highlight'));
    expect(highlighted()).toHaveLength(0);
    expect(screen.queryByText('Returned by the query')).toBeNull();

    fireEvent.click(query.getByRole('radio', { name: item.queryOptions[wrongQuery(item)]! }));
    fireEvent.click(query.getByRole('button', { name: 'Check answer' }));
    expect(query.getByText('Look again…')).toBeTruthy();
    expect(query.queryByText(item.queryWhy)).toBeNull();
    expect(highlighted()).toHaveLength(0);
    expect(screen.queryByRole('region', { name: 'Decide' })).toBeNull();

    fireEvent.click(query.getByRole('radio', { name: item.queryOptions[item.queryAnswer]! }));
    expect(saved.practiceQueryChecked).toBe('');
    fireEvent.click(query.getByRole('button', { name: 'Check answer' }));
    expect(query.getByText('✓ Query answered')).toBeTruthy();
    expect(query.getByText(item.queryWhy)).toBeTruthy();
    const expected = item.seed
      .map((row, index) => (item.queryRows.includes(row.id) ? `Seed row ${index + 1}` : ''))
      .filter(Boolean);
    expect(highlighted().map((article) => article.getAttribute('aria-label'))).toEqual(expected);
    expect(screen.getAllByText('Returned by the query')).toHaveLength(expected.length);
    expect(screen.getByRole('region', { name: 'Decide' })).toBeTruthy();
  });

  it('hides decisionWhy until the decision is right or that step is revealed, and sets the twist', () => {
    const wrong = wrongDecision(item);
    const { unmount } = render(
      <Harness
        initial={{
          ...solvedTo(item, 'decision'),
          practiceDecision: wrong.id,
          practiceDecisionChecked: 'true',
          practiceStepTries: JSON.stringify({ impact: 3, seed: 3, query: 3, decision: 1 }),
        }}
      />,
    );
    const decide = () => region('Decide');
    expect(decide().getByText('Look again…')).toBeTruthy();
    expect(decide().queryByText(item.decisionWhy)).toBeNull();
    fireEvent.click(decide().getByRole('button', { name: 'Check decision' }));
    expect(decide().queryByText(item.decisionWhy)).toBeNull();
    expect(saved[CASE_FIELDS.twist] ?? '').toBe('');
    fireEvent.click(decide().getByRole('button', { name: 'Check decision' }));
    expect(decide().getByText(item.decisionWhy)).toBeTruthy();
    expect(saved[CASE_FIELDS.twist] ?? '').toBe('');
    expect(screen.queryByRole('region', { name: 'Twist' })).toBeNull();
    unmount();

    render(<Harness initial={solvedTo(item, 'decision')} />);
    expect(decide().queryByText(item.decisionWhy)).toBeNull();
    const right = MIGRATION_DECISIONS.find((d) => d.id === item.decision)!;
    fireEvent.click(decide().getByRole('radio', { name: right.label }));
    fireEvent.click(decide().getByRole('button', { name: 'Check decision' }));
    expect(decide().getByText('✓ Decision made')).toBeTruthy();
    expect(decide().getByText(item.decisionWhy)).toBeTruthy();
    expect(saved[CASE_FIELDS.twist]).toBe(item.id);
    expect(screen.getByRole('region', { name: 'Twist' })).toBeTruthy();
  });

  it('shows the twist only when the lab set it for this case and the decision is right', () => {
    const solved = solvedTo(item, 'twist');
    for (const twist of ['', 'another-case']) {
      const { unmount } = render(<Harness initial={{ ...solved, [CASE_FIELDS.twist]: twist }} />);
      expect(screen.getByText('✓ Decision made')).toBeTruthy();
      expect(screen.queryByRole('region', { name: 'Twist' })).toBeNull();
      unmount();
    }
    const unchecked = render(<Harness initial={{ ...solved, practiceDecisionChecked: '' }} />);
    expect(screen.queryByRole('region', { name: 'Twist' })).toBeNull();
    unchecked.unmount();
    render(<Harness initial={solved} />);
    expect(screen.getByRole('region', { name: 'Twist' })).toBeTruthy();
  });

  it('keeps the twist marker on twist choices and clears it when an earlier choice changes', () => {
    const { unmount } = render(<Harness initial={solvedTo(item, 'twist')} />);
    const twist = region('Twist');
    fireEvent.click(twist.getByRole('radio', { name: item.twistOptions[wrongTwist(item)]! }));
    expect(saved[CASE_FIELDS.twist]).toBe(item.id);
    fireEvent.click(twist.getByRole('button', { name: 'Check ruling' }));
    expect(twist.getByText('Look again…')).toBeTruthy();
    expect(twist.queryByText(item.twistWhy)).toBeNull();
    expect(saved[CASE_FIELDS.twist]).toBe(item.id);
    unmount();

    const changes: (() => void)[] = [
      () =>
        fireEvent.click(
          within(screen.getByRole('article', { name: 'Line 1' })).getByRole('button', {
            name: wrongImpact(item.impact[0]!.verdict).label,
          }),
        ),
      () =>
        fireEvent.click(
          within(screen.getByRole('article', { name: 'Seed row 1' })).getByRole('button', {
            name: SEED_VERDICTS.find((v) => v.id !== item.seed[0]!.verdict)!.label,
          }),
        ),
      () =>
        fireEvent.click(
          region('Predict the query').getByRole('radio', {
            name: item.queryOptions[wrongQuery(item)]!,
          }),
        ),
      () =>
        fireEvent.click(region('Decide').getByRole('radio', { name: wrongDecision(item).label })),
    ];
    for (const change of changes) {
      const view = render(<Harness initial={solvedTo(item, 'twist')} />);
      change();
      expect(saved[CASE_FIELDS.twist]).toBe('');
      expect(screen.queryByRole('region', { name: 'Twist' })).toBeNull();
      view.unmount();
    }
  });

  it('shows every done state and ends the twist with a status line before the debrief', () => {
    render(<Harness initial={solvedTo(item, 'twist')} />);
    for (const done of ['✓ Lines judged', '✓ Seed judged', '✓ Query answered', '✓ Decision made'])
      expect(screen.getByText(done)).toBeTruthy();
    for (const check of ['Check lines', 'Check seed', 'Check answer', 'Check decision'])
      expect(screen.queryByRole('button', { name: check })).toBeNull();
    const twist = region('Twist');
    fireEvent.click(twist.getByRole('radio', { name: item.twistOptions[item.twistAnswer]! }));
    fireEvent.click(twist.getByRole('button', { name: 'Check ruling' }));
    expect(twist.getByRole('status').textContent).toBe('Case complete — File my verdict');
    expect(twist.getByText(item.twistWhy)).toBeTruthy();
    expect(twist.queryByRole('button', { name: 'Check ruling' })).toBeNull();
    expect(screen.queryByRole('region', { name: 'Case debrief' })).toBeNull();
    expect(saved.practiceResult).toBe(schemaPracticeProgress(saved, item).summary);
    expect(saved.practiceResult).toContain('Twist: right');
  });

  it('debriefs a closed case with every answer and why', () => {
    render(
      <Harness
        initial={{
          ...solvedTo(item, 'twist'),
          practiceTwist: String(item.twistAnswer),
          practiceTwistChecked: 'true',
          [CASE_FIELDS.log]: closedLog(item),
        }}
      />,
    );
    const debrief = region('Case debrief');
    for (const row of item.impact) {
      const label = IMPACT_VERDICTS.find((v) => v.id === row.verdict)!.label;
      expect(debrief.getAllByText(includes(`Right verdict: ${label}. ${row.why}`)).length).toBe(1);
    }
    for (const row of item.seed) {
      const label = SEED_VERDICTS.find((v) => v.id === row.verdict)!.label;
      expect(debrief.getAllByText(includes(`Right verdict: ${label}. ${row.why}`)).length).toBe(1);
    }
    expect(debrief.getByText(includes(item.queryWhy))).toBeTruthy();
    expect(debrief.getByText(item.decisionWhy)).toBeTruthy();
    expect(debrief.getByText(item.twistWhy)).toBeTruthy();
    expect(debrief.queryAllByText(/Not chosen/)).toHaveLength(0);
    expect(screen.queryByRole('button', { name: /^Check / })).toBeNull();
    expect(screen.queryByRole('region', { name: 'Read the migration' })).toBeNull();
  });

  it('shows hints by tier: tier 1 shown, tier 2 behind a counted button, tier 3 none', () => {
    const rowHint = (c: SchemaCase) => c.impact.find((row) => c.hints?.[row.id]);
    const tierOne = SCHEMA_CASES.find((c) => c.tier === 1 && c.hints?.impact)!;
    const tierTwo = SCHEMA_CASES.find((c) => c.tier === 2 && rowHint(c))!;
    const tierThree = SCHEMA_CASES.find((c) => c.tier === 3 && rowHint(c))!;
    expect([tierOne, tierTwo, tierThree].every(Boolean)).toBe(true);

    const one = render(<Harness initial={solvedTo(tierOne, 'impact')} />);
    expect(region('Read the migration').getByText(`Hint: ${tierOne.hints!.impact!}`)).toBeTruthy();
    expect(screen.queryByRole('button', { name: 'Hint' })).toBeNull();
    one.unmount();

    const two = rowHint(tierTwo)!;
    const index = tierTwo.impact.indexOf(two);
    const view = render(<Harness initial={solvedTo(tierTwo, 'impact')} />);
    const article = () => within(screen.getByRole('article', { name: `Line ${index + 1}` }));
    expect(article().queryByText(`Hint: ${tierTwo.hints![two.id]!}`)).toBeNull();
    fireEvent.click(article().getByRole('button', { name: 'Hint' }));
    expect(article().getByText(`Hint: ${tierTwo.hints![two.id]!}`)).toBeTruthy();
    expect(article().queryByRole('button', { name: 'Hint' })).toBeNull();
    expect(saved.practiceHints).toBe(JSON.stringify([two.id]));
    expect(screen.getByText('1 hints used')).toBeTruthy();
    expect(saved.practiceResult).toBe(schemaPracticeProgress(saved, tierTwo).summary);
    expect(saved.practiceResult).toContain('Hints used: 1');
    view.unmount();

    render(<Harness initial={solvedTo(tierThree, 'twist')} />);
    expect(screen.queryByRole('button', { name: 'Hint' })).toBeNull();
    expect(screen.queryByText(/^Hint:/)).toBeNull();
  });

  it('reads bad saved JSON safely', () => {
    const bad = {
      ...solvedTo(item, 'impact'),
      practiceImpact: '{bad',
      practiceSeed: 'null',
      practiceHints: 'nope',
      practiceAttempts: 'x',
      practiceStepTries: '[',
      [CASE_FIELDS.log]: '{',
    };
    const progress = schemaPracticeProgress(bad, item);
    expect(progress.impactCount).toBe(0);
    expect(progress.seedCount).toBe(0);
    expect(progress.hintsUsed).toBe(0);
    expect(progress.attempts).toBe(0);
    expect(progress.closed).toBe(false);
    render(<Harness initial={bad} />);
    expect(screen.getByText('0 attempts')).toBeTruthy();
    expect(screen.getByText('0 hints used')).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Check lines' })).toBeTruthy();
  });

  it('Start over clears only practice fields, step tries and the twist marker', () => {
    render(
      <Harness
        initial={{
          ...solvedTo(item, 'twist'),
          practiceTwist: '1',
          practiceHints: JSON.stringify(['impact']),
          practiceAttempts: '4',
          practiceStepTries: JSON.stringify({ impact: 2, twist: 1 }),
          practiceResult: 'old summary',
          need: 'Kept own work',
          sql: 'ALTER TABLE tools ADD COLUMN kept TEXT;',
        }}
      />,
    );
    const pane = within(screen.getByRole('complementary', { name: 'Practice progress' }));
    fireEvent.click(pane.getByRole('button', { name: 'Start over' }));
    fireEvent.click(pane.getByRole('button', { name: 'Start over' }));
    const practice = Object.keys(saved).filter((field) => field.startsWith('practice'));
    expect(practice).toContain('practiceStepTries');
    for (const field of practice) expect(saved[field]).toBe('');
    expect(saved[CASE_FIELDS.twist]).toBe('');
    expect(saved.need).toBe('Kept own work');
    expect(saved.sql).toBe('ALTER TABLE tools ADD COLUMN kept TEXT;');
    expect(saved.labMode).toBe('practice');
    expect(saved[CASE_FIELDS.current]).toBe(item.id);
    expect(screen.getByRole('button', { name: 'Check lines' })).toBeTruthy();
  });

  it('renders the progress pane through LabSide', () => {
    const side = document.createElement('div');
    document.body.appendChild(side);
    render(<Harness initial={solvedTo(item, 'seed')} side={side} />);
    expect(within(side).getByRole('complementary', { name: 'Practice progress' })).toBeTruthy();
    expect(within(side).getByText('Lines judged')).toBeTruthy();
    const panel = screen.getByRole('region', { name: 'Study Timer Schema and Migration Lab' });
    expect(within(panel).queryByRole('complementary', { name: 'Practice progress' })).toBeNull();
    side.remove();
  });
});

describe('Schema Migration Lab own project', () => {
  it('shows eight stages in the rail', () => {
    render(<Harness />);
    const rail = within(screen.getByRole('list', { name: 'Schema stages' }));
    expect(rail.getAllByRole('listitem')).toHaveLength(8);
    expect(
      rail.getByRole('button', { name: /^Product need\s?\(/ }).getAttribute('aria-current'),
    ).toBe('step');
  });

  it('saves every editor field and the result built from the next session', () => {
    render(<Harness initial={{ labMode: 'own' }} />);
    const edits: [string, string, string][] = [
      ['Product need', 'Product need', 'need'],
      ['Tables', 'Tables', 'tables'],
      ['Query intent', 'Question', 'queryQuestion'],
      ['Query intent', 'Tables and fields', 'queryFields'],
      ['Query intent', 'Expected result', 'queryExpected'],
      ['Migration', 'Up migration (SQL)', 'sql'],
      ['Migration', 'Down migration (SQL)', 'downSql'],
      ['Migration', 'Why the product needs it', 'migrationWhy'],
      ['Migration', 'Existing data and recovery', 'impact'],
      ['Seed data', 'Seed rows', 'seed'],
      ['Privacy', 'Privacy', 'privacy'],
    ];
    for (const [stage, box, field] of edits) {
      goTo(stage);
      const value = `${field} text ${box}`;
      fireEvent.change(screen.getByRole('textbox', { name: box }), { target: { value } });
      expect(saved[field]).toBe(value);
      expect(saved.result).toBe(schemaResult(saved));
      expect((screen.getByRole('textbox', { name: box }) as HTMLTextAreaElement).value).toBe(value);
    }
    expect(saved.result).toContain('privacy text Privacy');
    goTo('Final check');
    expect(screen.queryByRole('textbox')).toBeNull();
  });

  it('shows the generated CREATE TABLE SQL for tables that parse', () => {
    render(<Harness initial={{ labMode: 'own' }} />);
    goTo('Tables');
    expect(screen.queryByRole('region', { name: 'Generated SQL' })).toBeNull();
    fireEvent.change(screen.getByRole('textbox', { name: 'Tables' }), {
      target: { value: tables },
    });
    const sql = region('Generated SQL');
    expect(sql.getByText(/CREATE TABLE tools/)).toBeTruthy();
  });

  it('lists data loss and broken rows in the risk review', () => {
    render(<Harness initial={{ labMode: 'own', tables }} />);
    goTo('Migration');
    fireEvent.change(screen.getByRole('textbox', { name: 'Up migration (SQL)' }), {
      target: {
        value:
          'ALTER TABLE tools DROP COLUMN condition;\nALTER TABLE tools ADD COLUMN category TEXT NOT NULL;',
      },
    });
    const risks = screen.getByRole('region', { name: 'Risk review' });
    const lineOf = (text: string) => within(risks).getByText(text).parentElement!;
    expect(
      within(lineOf('ALTER TABLE tools DROP COLUMN condition')).getByText('Loses data'),
    ).toBeTruthy();
    expect(
      within(lineOf('ALTER TABLE tools ADD COLUMN category TEXT NOT NULL')).getByText(
        'Breaks rows',
      ),
    ).toBeTruthy();
    expect(within(risks).queryByText('No risky statements found by the local check.')).toBeNull();
    fireEvent.change(screen.getByRole('textbox', { name: 'Up migration (SQL)' }), {
      target: { value: "ALTER TABLE tools ADD COLUMN category TEXT NOT NULL DEFAULT 'None';" },
    });
    expect(
      within(screen.getByRole('region', { name: 'Risk review' })).getByText(
        'No risky statements found by the local check.',
      ),
    ).toBeTruthy();
  });

  it('shows a duplicate key and a missing foreign key in the seed preview', () => {
    render(<Harness initial={{ labMode: 'own', tables }} />);
    goTo('Seed data');
    fireEvent.change(screen.getByRole('textbox', { name: 'Seed rows' }), {
      target: {
        value: [
          'members: member_id=1, display_name=Alex Example',
          'tools: tool_id=1, owner_member_id=99, tool_name=Drill, status=ok',
          'tools: tool_id=1, owner_member_id=1, tool_name=Ladder, status=ok',
        ].join('\n'),
      },
    });
    const preview = region('Seed preview');
    expect(preview.getAllByRole('table')).toHaveLength(2);
    expect(preview.getByText(/owner_member_id=99 points at no members row/)).toBeTruthy();
    expect(preview.getByText(/already has tool_id=1 \(line 2\)/)).toBeTruthy();
    expect(preview.getAllByRole('cell', { name: 'Ladder' })).toHaveLength(1);
  });

  it('the seed preview reads rows against the tables after the up migration', () => {
    render(
      <Harness
        initial={{
          labMode: 'own',
          tables,
          sql: "ALTER TABLE tools ADD COLUMN category TEXT NOT NULL DEFAULT 'Uncategorized';",
        }}
      />,
    );
    goTo('Seed data');
    fireEvent.change(screen.getByRole('textbox', { name: 'Seed rows' }), {
      target: {
        value: [
          'members: member_id=1, display_name=Alex Example',
          'tools: tool_id=1, owner_member_id=1, tool_name=Drill, status=ok, category=Garden',
          'tools: tool_id=2, owner_member_id=1, tool_name=Saw, status=ok, colour=red',
        ].join('\n'),
      },
    });
    const preview = region('Seed preview');
    expect(preview.queryByText(/has no column “category”/)).toBeNull();
    expect(preview.getByText(/has no column “colour”/)).toBeTruthy();
  });

  it('saves review ticks through toggleReview', () => {
    render(<Harness initial={{ labMode: 'own', need: 'Members browse tools by category.' }} />);
    goTo('Safety review');
    const tick = (label: string) => fireEvent.click(screen.getByRole('checkbox', { name: label }));
    let before = saved;
    tick('Backup taken first');
    expect(saved.checks).toBe(toggleReview(before, 'backup', true));
    expect(saved.result).toBe(schemaResult(saved));
    before = saved;
    tick('Up migration written');
    expect(saved.checks).toBe(toggleReview(before, 'up', true));
    expect(JSON.parse(saved.checks!)).toEqual(['backup', 'up']);
    before = saved;
    tick('Backup taken first');
    expect(saved.checks).toBe(toggleReview(before, 'backup', false));
    expect(JSON.parse(saved.checks!)).toEqual(['up']);
    expect(saved.result).toBe(schemaResult(saved));
    expect(
      (screen.getByRole('checkbox', { name: 'Up migration written' }) as HTMLInputElement).checked,
    ).toBe(true);
    expect(
      (screen.getByRole('checkbox', { name: 'Backup taken first' }) as HTMLInputElement).checked,
    ).toBe(false);
    expect(region('Migration plan').getByText('1 of 6 ticked')).toBeTruthy();
  });

  it('opens an old save on the migration stage with its values and no warnings', () => {
    const { container } = render(
      <Harness
        initial={{
          sql: 'ALTER TABLE habits ADD COLUMN reminder_at time;',
          checks: '["up","backup"]',
        }}
      />,
    );
    const rail = within(screen.getByRole('list', { name: 'Schema stages' }));
    expect(rail.getByRole('button', { name: /^Migration\s?\(/ }).getAttribute('aria-current')).toBe(
      'step',
    );
    expect(
      (screen.getByRole('textbox', { name: 'Up migration (SQL)' }) as HTMLTextAreaElement).value,
    ).toBe('ALTER TABLE habits ADD COLUMN reminder_at time;');
    expect(container.querySelectorAll('.warn')).toHaveLength(0);
    goTo('Safety review');
    const checked = (label: string) =>
      (screen.getByRole('checkbox', { name: label }) as HTMLInputElement).checked;
    expect(checked('Up migration written')).toBe(true);
    expect(checked('Backup taken first')).toBe(true);
    expect(checked('Down migration written')).toBe(false);
    expect(container.querySelectorAll('.warn')).toHaveLength(0);
    expect(saved.result).toBeUndefined();
  });

  it('warns about a key pasted into the plan', () => {
    const { container } = render(<Harness initial={{ labMode: 'own' }} />);
    const fake = ['sk', 'live', 'a1b2c3d4e5f6g7h8'].join('-');
    fireEvent.change(screen.getByRole('textbox', { name: 'Product need' }), {
      target: { value: `Members store the key ${fake}` },
    });
    goTo('Final check');
    const notes = within(screen.getByRole('list', { name: 'Notes on this stage' }));
    const note = notes.getByText(/looks like an API key/);
    expect(note.className).toContain('warn');
    expect(container.querySelector('.own-flow-stage.on')!.className).toContain('warn');
  });

  it('switches stages from the sheet sections', () => {
    render(<Harness initial={{ labMode: 'own', seed: 'tools: tool_id=1' }} />);
    const sheet = () => region('Migration plan');
    expect(sheet().getByRole('button', { name: /^Seed data/ }).textContent).toContain(
      'tools: tool_id=1',
    );
    expect(sheet().getByRole('button', { name: /^Privacy/ }).textContent).toContain(
      'Not written yet',
    );
    fireEvent.click(sheet().getByRole('button', { name: /^Seed data/ }));
    expect(screen.getByRole('textbox', { name: 'Seed rows' })).toBeTruthy();
    expect(
      sheet()
        .getByRole('button', { name: /^Seed data/ })
        .getAttribute('aria-current'),
    ).toBe('true');
    fireEvent.click(sheet().getByRole('button', { name: /^Migration/ }));
    expect(screen.getByRole('textbox', { name: 'Up migration (SQL)' })).toBeTruthy();
    expect(
      within(screen.getByRole('list', { name: 'Schema stages' }))
        .getByRole('button', { name: /^Migration\s?\(/ })
        .getAttribute('aria-current'),
    ).toBe('step');
  });
});
