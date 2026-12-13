// @vitest-environment jsdom
import { useState } from 'react';
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { SchemaMigrationLab, schemaPracticeProgress } from './SchemaMigrationLab.js';
import {
  SCHEMA_CASES,
  SCHEMA_OWN_FIELDS,
  IMPACT_VERDICTS,
  type SchemaCase,
} from './schema-cases.js';
import { CASE_FIELDS } from './lab-engine.js';
import { LabSlotsProvider } from './lab-side-slot.js';
import { keepsField, labFor } from './spec-pack-labs.js';

let saved: Record<string, string> = {};
const Harness = ({ initial = {} }: { initial?: Record<string, string> }) => {
  const [session, setSession] = useState<Record<string, string>>(initial);
  saved = session;
  return (
    <LabSlotsProvider value={{ side: null, float: null }}>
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
const answeredImpact = (c: SchemaCase) =>
  JSON.stringify(Object.fromEntries(c.impact.map((row) => [row.id, row.verdict])));
const answeredSeed = (c: SchemaCase) =>
  JSON.stringify(Object.fromEntries(c.seed.map((row) => [row.id, row.verdict])));
const solvedTo = (c: SchemaCase, to: 'seed' | 'query' | 'decision' | 'twist') => {
  const session: Record<string, string> = {
    labMode: 'practice',
    labCase: c.id,
    practiceImpact: answeredImpact(c),
    practiceImpactChecked: 'true',
  };
  if (to === 'seed') return session;
  Object.assign(session, { practiceSeed: answeredSeed(c), practiceSeedChecked: 'true' });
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

describe('Schema Migration Lab', () => {
  it('uses the case-file lab and keeps only own-project fields', () => {
    const lab = labFor('schema-migration-lab')!;
    expect(lab.format).toBe('case-file');
    expect(lab.cases).toBe(SCHEMA_CASES);
    for (const field of SCHEMA_OWN_FIELDS) expect(keepsField(lab, field)).toBe(true);
    expect(keepsField(lab, 'practiceImpact')).toBe(false);
  });

  it('reveals impact reasons per step and opens seed only after the lines are right', () => {
    render(<Harness initial={{ labMode: 'practice', labCase: item.id }} />);
    const row = screen.getByRole('article', { name: 'Line 1' });
    const wrong = IMPACT_VERDICTS.find((choice) => choice.id !== item.impact[0]!.verdict)!;
    fireEvent.click(within(row).getByRole('button', { name: wrong.label }));
    for (let check = 0; check < 2; check += 1)
      fireEvent.click(screen.getByRole('button', { name: 'Check lines' }));
    expect(within(row).getByText('Look again…')).toBeTruthy();
    expect(within(row).queryByText(item.impact[0]!.why)).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: 'Check lines' }));
    expect(within(row).getByText(item.impact[0]!.why, { exact: false })).toBeTruthy();
    expect(screen.queryByRole('region', { name: 'Judge the seed rows' })).toBeNull();
  });

  it('runs later steps, keeps the twist gated, and completes with a debrief', () => {
    render(<Harness initial={solvedTo(item, 'twist')} />);
    expect(screen.getByRole('region', { name: 'Twist' })).toBeTruthy();
    fireEvent.click(
      within(screen.getByRole('region', { name: 'Twist' })).getByRole('radio', {
        name: item.twistOptions[item.twistAnswer]!,
      }),
    );
    fireEvent.click(screen.getByRole('button', { name: 'Check ruling' }));
    expect(screen.getByRole('status').textContent).toMatch(/Case complete/);
    expect(screen.getByRole('region', { name: 'Case debrief' })).toBeTruthy();
    expect(saved.practiceResult).toBe(schemaPracticeProgress(saved, item).summary);
  });

  it('opens the old migration save on Migration and renders generated SQL', () => {
    render(
      <Harness
        initial={{
          sql: 'ALTER TABLE habits ADD COLUMN reminder_at time;',
          checks: '["up","backup"]',
        }}
      />,
    );
    expect(
      (screen.getByRole('textbox', { name: 'Up migration (SQL)' }) as HTMLTextAreaElement).value,
    ).toBe('ALTER TABLE habits ADD COLUMN reminder_at time;');
    expect(screen.getByRole('list', { name: 'Schema stages' })).toBeTruthy();
  });

  it('shows seed key errors and risk tags', () => {
    render(
      <Harness
        initial={{
          tables:
            'tools: tool_id INTEGER PRIMARY KEY, owner_member_id INTEGER REFERENCES members(member_id), tool_name TEXT',
          members: 'members: member_id INTEGER PRIMARY KEY',
        }}
      />,
    );
    fireEvent.click(
      within(screen.getByRole('list', { name: 'Schema stages' })).getByRole('button', {
        name: /Seed data/,
      }),
    );
    fireEvent.change(screen.getByRole('textbox', { name: 'Seed rows' }), {
      target: {
        value:
          'tools: tool_id=1, owner_member_id=99, tool_name=Drill\ntools: tool_id=1, owner_member_id=1, tool_name=Ladder',
      },
    });
    expect(screen.getByText(/already has tool_id=1/i)).toBeTruthy();
  });
});
