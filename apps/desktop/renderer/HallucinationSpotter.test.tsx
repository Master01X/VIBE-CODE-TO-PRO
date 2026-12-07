// @vitest-environment jsdom
import { useState } from 'react';
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { HallucinationSpotter } from './HallucinationSpotter.js';
import { SPOT_CASES } from './hallucination-cases.js';
import { recordCaseScore, serializeCaseLog } from './lab-engine.js';

let saved: Record<string, string> = {};

const Harness = ({ initial = {} }: { initial?: Record<string, string> }) => {
  const [session, setSession] = useState<Record<string, string>>(initial);
  saved = session;
  return (
    <HallucinationSpotter
      session={session}
      onChangeField={(field, value) => setSession((current) => ({ ...current, [field]: value }))}
    />
  );
};

const line = (name: RegExp) => screen.getByRole('button', { name });
const desk = () => within(screen.getByLabelText('Verification desk'));

afterEach(cleanup);

describe('Hallucination Spotter', () => {
  it('every case mixes real and fake claims, and its correction is a claim', () => {
    for (const item of SPOT_CASES) {
      const claims = item.answer.flatMap((l) => (l.claim ? [l.claim] : []));
      expect(
        claims.some((c) => c.real),
        item.id,
      ).toBe(true);
      expect(
        claims.some((c) => !c.real),
        item.id,
      ).toBe(true);
      expect(item.correction.line.claim, item.id).toBeDefined();
      // The best check must say something specific, not the instrument's default.
      for (const c of [...claims, item.correction.line.claim!])
        expect(c.checks[c.best], `${item.id} ${c.subject}`).toBeTruthy();
    }
    // Some corrections are real, so learners must check rather than assume.
    expect(SPOT_CASES.some((c) => c.correction.line.claim!.real)).toBe(true);
    expect(SPOT_CASES.some((c) => !c.correction.line.claim!.real)).toBe(true);
  });

  it('checks a line with an instrument, from a limited budget', () => {
    render(<Harness />);
    expect(screen.getByText('5 checks left')).toBeTruthy();
    fireEvent.click(line(/toHumanString/));
    fireEvent.click(desk().getByRole('button', { name: 'Read the docs' }));
    expect(desk().getByText(/No toHumanString/)).toBeTruthy();
    expect(screen.getByText('4 checks left')).toBeTruthy();
    // A check is used once per line.
    expect(
      (desk().getByRole('button', { name: 'Read the docs' }) as HTMLButtonElement).disabled,
    ).toBe(true);
    // The wrong instrument tells you nothing.
    fireEvent.click(desk().getByRole('button', { name: 'Search the registry' }));
    expect(desk().getByText(/This check tells you nothing here/)).toBeTruthy();
    expect(JSON.parse(saved.checks!)).toEqual([
      { line: 'a2', tool: 'docs' },
      { line: 'a2', tool: 'registry' },
    ]);
  });

  it('stops running an unverified package', () => {
    render(<Harness />);
    fireEvent.click(line(/fast-date-utils-pro/));
    fireEvent.click(desk().getByRole('button', { name: 'Run a small test' }));
    expect(desk().getByText(/installing a package nobody has verified/)).toBeTruthy();
  });

  it('rules lines with evidence, and the correction arrives after two rulings', () => {
    render(<Harness initial={{ flagged: '["package"]' }} />);
    fireEvent.click(line(/toHumanString/));
    fireEvent.click(desk().getByRole('button', { name: 'It’s fake' }));
    fireEvent.change(desk().getByRole('textbox', { name: 'What did you find?' }), {
      target: { value: 'Docs list no such method' },
    });
    expect(saved.result).toContain('ruled FAKE (evidence: Docs list no such method)');
    expect(saved.flagged).toBe('');
    expect(screen.queryByText('AI · correction')).toBeNull();

    fireEvent.click(line(/Intl\.DateTimeFormat/));
    fireEvent.click(desk().getByRole('button', { name: 'It’s real' }));
    expect(saved.labTwist).toBe('date-format');
    expect(screen.getByText('AI · correction')).toBeTruthy();
    expect(screen.getByText('6 checks left')).toBeTruthy();

    // Pressing the same ruling again clears it.
    fireEvent.click(desk().getByRole('button', { name: 'It’s real' }));
    expect(Object.keys(JSON.parse(saved.rulings!))).toEqual(['a2']);
  });

  it('after the verdict, closes the case and shows the truth', () => {
    const item = SPOT_CASES[0]!;
    render(
      <Harness
        initial={{
          labCase: item.id,
          labTwist: item.id,
          checks: JSON.stringify([{ line: 'a2', tool: 'docs' }]),
          rulings: JSON.stringify({
            a2: { verdict: 'fake', note: 'docs' },
            a3: { verdict: 'fake', note: '' },
            a1: { verdict: 'fake', note: '' },
          }),
          labCaseLog: serializeCaseLog(recordCaseScore([], item, 60, '2026-12-07T10:00:00.000Z')),
        }}
      />,
    );
    const debrief = screen.getByText('Case closed · debrief').parentElement!;
    expect(debrief.textContent).toContain('You ruled 1 of 4 claims right');
    expect(debrief.textContent).toContain('called 1 ordinary line(s) fake');
    expect(debrief.textContent).toContain('toHumanString is fake (you said fake)');
    expect(debrief.textContent).toContain('Best check: official docs, and you used it.');
    expect(line(/toHumanString/).className).toContain('right');
    expect(line(/fast-date-utils-pro/).className).toContain('missed');
  });
});
