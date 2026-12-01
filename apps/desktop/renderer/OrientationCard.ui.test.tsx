// @vitest-environment jsdom
import { cleanup, fireEvent, render, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { OrientationCard } from './OrientationCard.js';
import {
  ORIENTATION_STORAGE_KEY,
  loadOrientationProgress,
  parseOrientationProgress,
} from './orientation-progress.js';

beforeEach(() => window.localStorage.clear());
afterEach(cleanup);

describe('Orientation checklist', () => {
  it('opens an item guide, marks it done and keeps that on this PC', () => {
    const { container } = render(<OrientationCard onOpenSettings={vi.fn()} />);
    const card = within(container);

    expect(card.getByText('0 of 4 done')).toBeTruthy();
    fireEvent.click(card.getByRole('button', { name: /Install tools/ }));
    expect(card.getByText(/git --version/)).toBeTruthy();

    fireEvent.click(card.getByRole('button', { name: 'Mark as done' }));
    expect(card.getByText('1 of 4 done')).toBeTruthy();
    expect(loadOrientationProgress().done).toEqual(['install-tools']);

    cleanup();
    const reopened = within(render(<OrientationCard onOpenSettings={vi.fn()} />).container);
    expect(reopened.getByText('1 of 4 done')).toBeTruthy();
  });

  it('saves the baseline prompt and opens Settings from Accounts', () => {
    const onOpenSettings = vi.fn();
    const { container } = render(<OrientationCard onOpenSettings={onOpenSettings} />);
    const card = within(container);

    fireEvent.click(card.getByRole('button', { name: /Baseline challenge/ }));
    fireEvent.change(card.getByRole('textbox', { name: 'Your exact prompt' }), {
      target: { value: 'Build me a reading list app.' },
    });
    expect(loadOrientationProgress().baselinePrompt).toBe('Build me a reading list app.');

    fireEvent.click(card.getByRole('button', { name: /Accounts and workspace/ }));
    fireEvent.click(card.getByRole('button', { name: 'Open Settings' }));
    expect(onOpenSettings).toHaveBeenCalledTimes(1);
  });

  it('ignores unknown or malformed saved data', () => {
    expect(parseOrientationProgress('not json').done).toEqual([]);
    expect(
      parseOrientationProgress(JSON.stringify({ done: ['baseline', 'hack', 'baseline'] })).done,
    ).toEqual(['baseline']);
    window.localStorage.setItem(ORIENTATION_STORAGE_KEY, '{"done":5}');
    expect(loadOrientationProgress().done).toEqual([]);
  });
});
