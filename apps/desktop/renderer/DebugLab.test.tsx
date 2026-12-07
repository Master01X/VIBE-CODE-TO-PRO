// @vitest-environment jsdom
import { useState } from 'react';
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { DebugLab } from './DebugLab.js';
import { DEBUG_CASES } from './debug-cases.js';

let saved: Record<string, string> = {};

const Harness = ({ initial = {} }: { initial?: Record<string, string> }) => {
  const [session, setSession] = useState<Record<string, string>>(initial);
  saved = session;
  return (
    <DebugLab
      session={session}
      onChangeField={(field, value) => setSession((current) => ({ ...current, [field]: value }))}
    />
  );
};

const click = (name: string) => fireEvent.click(screen.getByRole('button', { name }));
const step = (name: string) =>
  fireEvent.click(
    within(screen.getByLabelText('Debug Lab steps')).getByRole('button', {
      name: new RegExp(name),
    }),
  );
const unlockReproduce = () => {
  const twice = screen.getByText('Click Add one twice').closest('.debug-run') as HTMLElement;
  fireEvent.click(within(twice).getByRole('button', { name: 'Run' }));
  fireEvent.click(within(twice).getByRole('button', { name: 'Pin reproduction' }));
};
const unlockIsolate = () => {
  unlockReproduce();
  step('Isolate');
  fireEvent.click(screen.getByRole('button', { name: /Probe line 3/ }));
  fireEvent.change(screen.getByLabelText('Run to watch'), { target: { value: 'twice' } });
};
const unlockHypothesis = () => {
  unlockIsolate();
  step('Hypothesize');
  click('It sets count to 1 instead of adding 1');
  fireEvent.change(screen.getByLabelText('Hypothesis'), {
    target: {
      value:
        'I think the assignment resets count because it replaces state. If I change it then I expect repeated clicks to add.',
    },
  });
};

afterEach(cleanup);

describe('Debug Lab', () => {
  it('refuses pinning a passing run and pins a failing reported run', () => {
    render(<Harness />);
    const once = screen.getByText('Click Add one once').closest('.debug-run') as HTMLElement;
    fireEvent.click(within(once).getByRole('button', { name: 'Run' }));
    fireEvent.click(within(once).getByRole('button', { name: 'Pin reproduction' }));
    expect(screen.getByText(/This run passes — it does not show the bug/)).toBeTruthy();
    expect(screen.queryByText('Reproduction pinned')).toBeNull();

    const twice = screen.getByText('Click Add one twice').closest('.debug-run') as HTMLElement;
    fireEvent.click(within(twice).getByRole('button', { name: 'Run' }));
    fireEvent.click(within(twice).getByRole('button', { name: 'Pin reproduction' }));
    expect(saved.pinned).toBe('twice');
  });

  it('shows stored probe snapshots and never-ran text', () => {
    render(<Harness />);
    unlockReproduce();
    step('Isolate');
    fireEvent.click(screen.getByRole('button', { name: /Probe line 3/ }));
    fireEvent.change(screen.getByLabelText('Run to watch'), { target: { value: 'twice' } });
    expect(screen.getByRole('table').textContent).toContain('count');
    expect(screen.getByRole('table').textContent).toContain('0');
    expect(screen.getByRole('table').textContent).toContain('1');
  });

  it('requires cause and a formatted hypothesis before Test unlocks', () => {
    render(<Harness />);
    unlockIsolate();
    step('Hypothesize');
    click('It sets count to 1 instead of adding 1');
    fireEvent.change(screen.getByLabelText('Hypothesis'), {
      target: {
        value:
          'I think the assignment resets count because it replaces state. If I change it then I expect repeated clicks to add.',
      },
    });
    expect(screen.getByText(/Hypothesis complete/)).toBeTruthy();
  });

  it('shows missing hypothesis parts case-insensitively', () => {
    render(<Harness />);
    unlockIsolate();
    step('Hypothesize');
    click('It sets count to 1 instead of adding 1');
    fireEvent.change(screen.getByLabelText('Hypothesis'), {
      target: { value: 'if i change it then i expect' },
    });
    expect(screen.getByText(/Missing: I think, because/)).toBeTruthy();
  });

  it('does not load legacy hypothesis text and clears the legacy field', () => {
    render(<Harness initial={{ hypothesis: 'the old streak bug hypothesis' }} />);
    unlockIsolate();
    step('Hypothesize');
    expect((screen.getByLabelText('Hypothesis') as HTMLTextAreaElement).value).toBe('');
    expect(saved.hypothesis).toBe('');
  });

  it('applies one patch, reads stored outcomes, and logs every try', () => {
    render(<Harness />);
    unlockHypothesis();
    step('Test');
    fireEvent.click(screen.getAllByRole('button', { name: 'Apply patch' })[0]!);
    expect(screen.getByText('Applied')).toBeTruthy();
    expect(screen.getAllByText(/"Clicks: 2"/).length).toBeGreaterThan(0);
    expect(saved.tries).toContain('add');
  });

  it('keeps a fix, lands the twist, and shows a failing twist trap', () => {
    render(<Harness />);
    unlockHypothesis();
    step('Test');
    const trap = screen.getByText('Patch: click-tally').closest('.debug-patch') as HTMLElement;
    fireEvent.click(within(trap).getByRole('button', { name: 'Apply patch' }));
    step('Fix');
    fireEvent.click(screen.getByRole('button', { name: 'Keep this fix' }));
    expect(saved.labTwist).toBe('counter-stuck');
    expect(saved.kept).toBeTruthy();
    step('Confirm');
    expect(screen.getByText(/Twist run:/)).toBeTruthy();
  });

  it('fades hints by tier', () => {
    const { rerender } = render(<Harness />);
    expect(screen.getByText(/One click may look fine/)).toBeTruthy();

    const tier2 = DEBUG_CASES.find((item) => item.tier === 2)!;
    rerender(<Harness key="tier2" initial={{ labCase: tier2.id }} />);
    expect(screen.queryByText(tier2.hints?.reproduce ?? '___')).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: 'Hint' }));
    expect(saved.hintsUsed).toBeTruthy();

    const tier3 = DEBUG_CASES.find((item) => item.tier === 3)!;
    rerender(<Harness key="tier3" initial={{ labCase: tier3.id }} />);
    expect(screen.queryByRole('button', { name: 'Hint' })).toBeNull();
  });

  it('never exposes hidden keys before a verdict and clears legacy fields safely', () => {
    render(
      <Harness
        initial={{
          checks: '["Reproduce"]',
          fixApplied: 'true',
          evidence: 'Console',
          tries: '{bad',
          probes: '[bad',
        }}
      />,
    );
    expect(document.body.textContent).not.toContain('set to 1 instead');
    fireEvent.click(screen.getAllByRole('button', { name: 'Run' })[0]!);
    expect(saved.checks).toBe('');
    expect(saved.fixApplied).toBe('');
    expect(saved.evidence).toBe('');
  });

  it('the result summary includes tries and the kept patch', () => {
    render(<Harness />);
    unlockHypothesis();
    step('Test');
    fireEvent.click(screen.getAllByRole('button', { name: 'Apply patch' })[0]!);
    step('Fix');
    fireEvent.click(screen.getByRole('button', { name: 'Keep this fix' }));
    expect(saved.result).toContain('Try log:');
    expect(saved.result).toContain('add');
    expect(saved.result).toContain('Kept patch: add');
  });

  it('confirm shows every run for a non-counter case with the reproduction first', () => {
    const item = DEBUG_CASES.find((candidate) => candidate.id === 'missing-monday')!;
    const pinned = item.scenarios.find((scenario) => scenario.reported)!;
    render(
      <Harness
        initial={{
          labCase: item.id,
          labTwist: item.id,
          pinned: pinned.id,
          ran: JSON.stringify([pinned.id]),
          kept: item.fixes[0]!,
          tries: JSON.stringify([{ patchId: item.fixes[0]!, passCount: item.scenarios.length }]),
        }}
      />,
    );
    step('Confirm');
    expect(screen.getByText(/your reproduction/)).toBeTruthy();
    expect(screen.getByText(/Twist run:/)).toBeTruthy();
    for (const scenario of item.scenarios.filter((candidate) => !candidate.twist)) {
      expect(screen.getByText(scenario.label)).toBeTruthy();
    }
  });
  it('does not tick Confirm when the kept fix fails the twist', () => {
    render(<Harness />);
    unlockHypothesis();
    step('Test');
    const trap = screen.getByText('Patch: click-tally').closest('.debug-patch') as HTMLElement;
    fireEvent.click(within(trap).getByRole('button', { name: 'Apply patch' }));
    step('Fix');
    fireEvent.click(screen.getByRole('button', { name: 'Keep this fix' }));
    expect(screen.getByText('5 / 6')).toBeTruthy();
    expect(saved.result).toContain('(5 of 6)');
    expect(saved.result).toContain('Twist: fail');
    expect(saved.result).toContain('Kept patch passes all runs: no');
  });

  it('writes only the steps really done into the summary, in step with the screen', () => {
    render(<Harness />);
    unlockReproduce();
    expect(saved.result).toContain('Steps done: reproduce (1 of 6)');
    step('Isolate');
    fireEvent.click(screen.getByRole('button', { name: /Probe line 3/ }));
    fireEvent.change(screen.getByLabelText('Run to watch'), { target: { value: 'twice' } });
    expect(saved.result).toContain('Steps done: reproduce, isolate (2 of 6)');
    step('Hypothesize');
    click('It sets count to 1 instead of adding 1');
    fireEvent.change(screen.getByLabelText('Hypothesis'), {
      target: {
        value:
          'I think line 3 resets count because it assigns 1. If I add 1 instead then I expect 2 after two clicks.',
      },
    });
    expect(saved.result).toContain('(3 of 6)');
    step('Test');
    const fix = screen.getByText('Patch: add').closest('.debug-patch') as HTMLElement;
    fireEvent.click(within(fix).getByRole('button', { name: 'Apply patch' }));
    expect(saved.result).toContain('(4 of 6)');
    step('Fix');
    fireEvent.click(screen.getByRole('button', { name: 'Keep this fix' }));
    expect(saved.result).toContain('confirm (6 of 6)');
    expect(saved.result).toContain('Twist: pass');
  });

  it('lists a patch tried twice once in the debrief', () => {
    const item = DEBUG_CASES[0]!;
    render(
      <Harness
        initial={{
          labCase: item.id,
          labCaseLog: JSON.stringify([{ caseId: item.id, tier: 1, score: 80, at: '2026-12-07' }]),
          tries: JSON.stringify([
            { patchId: 'show-plus-1', passCount: 1 },
            { patchId: 'show-plus-1', passCount: 1 },
            { patchId: 'add', passCount: 4 },
          ]),
          kept: 'add',
          pinned: 'twice',
          ran: '["twice"]',
        }}
      />,
    );
    step('Confirm');
    expect(document.querySelectorAll('.debug-debrief-try')).toHaveLength(2);
    expect(screen.getByText(/symptom patch/)).toBeTruthy();
  });
});
