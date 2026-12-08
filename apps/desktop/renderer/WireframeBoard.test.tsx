// @vitest-environment jsdom
import { useState } from 'react';
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { WireframeBoard, wireframePracticeProgress } from './WireframeBoard.js';
import { SCREEN_KINDS, WIREFRAME_CASES } from './wireframe-cases.js';

let saved: Record<string, string> = {};
const Harness = ({ initial = {} }: { initial?: Record<string, string> }) => {
  const [session, setSession] = useState<Record<string, string>>(initial);
  saved = session;
  return (
    <WireframeBoard
      projectName="Focus Garden"
      flow={'Cake gallery -> view cake -> Order form\nOrder form -> send request -> Confirmation'}
      session={session}
      onChangeField={(field, value) => setSession((current) => ({ ...current, [field]: value }))}
      onChangeOutput={() => {}}
    />
  );
};

afterEach(() => {
  cleanup();
  saved = {};
});

describe('Wireframe Board', () => {
  it('keeps own mode and saves labMode without replacing own fields', () => {
    render(
      <Harness
        initial={{
          screens: 'Cake gallery\nOrder form',
          activeScreen: 'Cake gallery',
          'blocks-Cake gallery': 'Header\nCard',
          result: 'owned',
        }}
      />,
    );
    expect(screen.getByRole('button', { name: 'Cake gallery' }).getAttribute('aria-pressed')).toBe(
      'true',
    );
    fireEvent.click(screen.getByRole('button', { name: 'Practice cases' }));
    expect(saved.labMode).toBe('practice');
  });

  it('checks screens per row and reveals answers only after right or step tries', () => {
    render(<Harness />);
    fireEvent.click(screen.getByRole('button', { name: 'Practice cases' }));
    const item = WIREFRAME_CASES[0]!;
    const screenItem = item.screens[0]!;
    const row = screen.getByRole('article', { name: /Cake gallery/ });
    const wrong = SCREEN_KINDS.find((kind) => kind.id !== screenItem.kind)!;
    fireEvent.click(within(row).getByRole('button', { name: wrong.label }));
    for (let tryNumber = 0; tryNumber < 3; tryNumber += 1) {
      fireEvent.click(screen.getByRole('button', { name: 'Check' }));
    }
    expect(within(row).getByText(/Look again/)).toBeTruthy();
    expect(within(row).getByText(screenItem.why, { exact: false })).toBeTruthy();
    expect(saved.practiceAttempts).toBe('3');
  });

  it('blocks sketch before screen right and updates the live frame in list order', () => {
    render(<Harness />);
    fireEvent.click(screen.getByRole('button', { name: 'Practice cases' }));
    expect(screen.queryByRole('region', { name: 'Sketch the screen' })).toBeNull();
    const item = WIREFRAME_CASES[0]!;
    const screens = Object.fromEntries(
      item.screens.map((screenItem) => [screenItem.id, screenItem.kind]),
    );
    cleanup();
    render(
      <Harness
        initial={{
          labMode: 'practice',
          labCase: item.id,
          practiceScreens: JSON.stringify(screens),
          practiceScreensChecked: 'true',
          practiceStepTries: JSON.stringify({ screens: 1 }),
        }}
      />,
    );
    expect(screen.getByRole('region', { name: 'Sketch the screen' })).toBeTruthy();
    const belongs = item.sketch.blocks.filter((block) => block.kind === 'belongs');
    for (const block of belongs) {
      const row = screen.getByRole('article', { name: block.text });
      fireEvent.click(within(row).getByRole('button', { name: 'Belongs' }));
    }
    const frame = screen.getByLabelText(/Sketch of/);
    const labels = Array.from(frame.querySelectorAll('li')).map((element) => element.textContent);
    expect(labels).toEqual(belongs.map((block) => block.text));
  });

  it('gates twist, completes the status, closes through debrief, and clears only practice fields', () => {
    const item = WIREFRAME_CASES[0]!;
    const screens = Object.fromEntries(
      item.screens.map((screenItem) => [screenItem.id, screenItem.kind]),
    );
    const blocks = Object.fromEntries(item.sketch.blocks.map((block) => [block.id, block.kind]));
    const initial = {
      labMode: 'practice',
      labCase: item.id,
      labTwist: item.id,
      labCaseLog: JSON.stringify([
        { caseId: item.id, tier: item.tier, score: 100, at: '2026-12-08T00:00:00.000Z' },
      ]),
      practiceScreens: JSON.stringify(screens),
      practiceScreensChecked: 'true',
      practiceBlocks: JSON.stringify(blocks),
      practiceBlocksChecked: 'true',
      practiceTwist: String(item.twistAnswer),
      practiceTwistChecked: 'true',
      practiceAttempts: '4',
      screens: 'Own screen',
      'blocks-Own screen': 'Header',
      result: 'owned',
    };
    render(<Harness initial={initial} />);
    expect(screen.getByRole('region', { name: 'Case debrief' })).toBeTruthy();
    expect(wireframePracticeProgress(initial, item).summary).toContain('Case: closed');

    cleanup();
    render(<Harness initial={{ ...initial, labCaseLog: '[]' }} />);
    fireEvent.click(screen.getByRole('radio', { name: item.twistOptions[item.twistAnswer]! }));
    fireEvent.click(screen.getByRole('button', { name: 'Check ruling' }));
    expect(screen.getByRole('status').textContent).toContain('Case complete');

    fireEvent.click(screen.getByRole('button', { name: 'Start over' }));
    fireEvent.click(screen.getByRole('button', { name: 'Start over' }));
    expect(saved.practiceScreens).toBe('');
    expect(saved.practiceAttempts).toBe('');
    expect(saved.screens).toBe('Own screen');
    expect(saved['blocks-Own screen']).toBe('Header');
  });

  it('handles bad saved JSON and tiered hints safely', () => {
    const item = WIREFRAME_CASES[0]!;
    render(
      <Harness
        initial={{
          labMode: 'practice',
          labCase: item.id,
          practiceScreens: '{bad',
          practiceBlocks: '[]',
          practiceAttempts: 'nope',
        }}
      />,
    );
    const progress = wireframePracticeProgress(saved, item);
    expect(progress.screensCount).toBe(0);
    expect(progress.blocksCount).toBe(0);
    expect(progress.attempts).toBe(0);
  });
});
